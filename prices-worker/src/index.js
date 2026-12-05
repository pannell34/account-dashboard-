/**
 * Magic Trip price server (Cloudflare Worker).
 *
 * The app sends its trip details; this server asks Claude to search the web for today's prices
 * and sends them back. The Anthropic API key stays here, never on the phone. Nothing is stored.
 *
 *   GET  /        health check
 *   POST /ping    checks the access code (no search, no cost)
 *   POST /prices  searches; answers with one JSON object per line:
 *                 {"t":"progress","msg":…} while it works, then {"t":"result","data":…} or {"t":"error","error":…}
 *
 * Secrets (set by the GitHub workflow): ANTHROPIC_API_KEY, APP_TOKEN (the access code typed into the app)
 * Vars (wrangler.toml): ALLOWED_ORIGIN = comma-separated sites allowed to call this server
 */
import Anthropic from '@anthropic-ai/sdk';
import { REPORT_TOOL, SYSTEM, buildPrompt, checkTrip, cleanReport, progressFrom } from './report.js';

const MODEL = 'claude-opus-5-5';
const MAX_ROUNDS = 6;        // requests per search: resumes of a long search, plus one reminder
const MAX_BODY = 20000;      // bytes the app may send

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
    const originOk = !origin || allowed.length === 0 || allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': origin && originOk ? origin : allowed[0] || '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const json = (body, status = 200) => new Response(JSON.stringify(body), {
      status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/') return json({ ok: true, service: 'magictrip-prices' });
    if (request.method !== 'POST') return json({ error: 'Not found' }, 404);
    if (!originOk) return json({ error: 'This app is not allowed to use the server' }, 403);
    if (!env.APP_TOKEN || !(await safeEqual(bearer(request), env.APP_TOKEN))) return json({ error: 'Wrong access code' }, 401);

    if (pathname === '/ping') return json({ ok: true, search: !!env.ANTHROPIC_API_KEY });
    if (pathname !== '/prices') return json({ error: 'Not found' }, 404);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'The price server has no Anthropic API key yet. Add ANTHROPIC_API_KEY in GitHub Secrets and deploy again.' }, 500);

    let trip;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY) throw new Error('The request is too big.');
      trip = checkTrip(JSON.parse(raw));
    } catch (e) {
      return json({ error: e instanceof SyntaxError ? 'The request could not be read.' : e.message }, 400);
    }

    // Stream progress lines back while the search runs
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const enc = new TextEncoder();
    const stop = new AbortController();
    let open = true;
    const send = async (obj) => {
      if (!open) return;
      try { await writer.write(enc.encode(JSON.stringify(obj) + '\n')); } catch { open = false; stop.abort(); } // the app went away: stop searching
    };
    const keepAlive = setInterval(() => send({ t: 'tick' }), 15000);

    const work = (async () => {
      try {
        await send({ t: 'progress', msg: 'Searching the web for today\'s prices' });
        const data = await search(env, trip, send, stop.signal);
        await send({ t: 'result', data });
      } catch (e) {
        await send({ t: 'error', error: friendly(e) });
      } finally {
        clearInterval(keepAlive);
        open = false;
        try { await writer.close(); } catch { /* already closed */ }
      }
    })();
    ctx.waitUntil(work);

    return new Response(readable, {
      headers: { ...cors, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  },
};

async function search(env, trip, send, signal) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2 });
  const tools = [
    { type: 'web_search_20260318', name: 'web_search', max_uses: 12, user_location: { type: 'approximate', country: 'US' } },
    { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 6, max_content_tokens: 30000, use_cache: false },
    REPORT_TOOL,
  ];
  const messages = [{ role: 'user', content: buildPrompt(trip) }];
  let container = null, reminded = false;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    // Not streamed from Anthropic: one answer per round keeps the work small enough for Cloudflare's free plan.
    // The server-side search loop runs inside each request; a long one comes back as pause_turn and is resumed.
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: 'medium' },
      tools,
      messages,
      cache_control: { type: 'ephemeral' },
      ...(container ? { container } : {}),
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    }, { signal, timeout: 300000 });

    if (res.container && res.container.id) container = res.container.id;
    for (const msg of progressFrom(res.content)) await send({ t: 'progress', msg });

    if (res.stop_reason === 'refusal') throw new Error('REFUSED');
    const report = (res.content || []).find((b) => b.type === 'tool_use' && b.name === 'report_prices');
    if (report) {
      if (res.stop_reason === 'max_tokens') throw new Error('CUT_OFF');
      return cleanReport(report.input);
    }
    messages.push({ role: 'assistant', content: res.content });
    if (res.stop_reason === 'pause_turn') continue; // the search is still going: send it back unchanged
    if (reminded) break;
    reminded = true;
    messages.push({ role: 'user', content: 'Please call report_prices now with what you found. Use -1 for anything you could not find.' });
  }
  throw new Error('NO_REPORT');
}

function friendly(e) {
  const m = (e && e.message) || '';
  if (m === 'REFUSED') return 'The search was declined. Try again later.';
  if (m === 'CUT_OFF' || m === 'NO_REPORT') return 'The search ran long and stopped before it finished. Try again.';
  if (e instanceof Anthropic.AuthenticationError) return 'The Anthropic API key on the price server is wrong or was removed.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'Your Anthropic account can\'t use this model or web search. Check the Anthropic Console.';
  if (e instanceof Anthropic.RateLimitError) return 'Too many searches right now, or your Anthropic spend limit was reached. Try again later.';
  if (e instanceof Anthropic.BadRequestError && /credit|billing|balance/i.test(m)) return 'Your Anthropic account is out of credit. Add credit in the Anthropic Console.';
  if (e instanceof Anthropic.BadRequestError) return 'The price server sent a request Anthropic didn\'t accept. ' + m.slice(0, 160);
  if (e instanceof Anthropic.InternalServerError || (e && e.status === 529)) return 'Anthropic is busy right now. Try again in a few minutes.';
  if (e instanceof Anthropic.APIConnectionError) return 'The price server couldn\'t reach Anthropic. Try again.';
  return 'The search failed. Try again.';
}

function bearer(request) {
  const h = request.headers.get('Authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

// Compares the access code without revealing how much of it matched
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}
