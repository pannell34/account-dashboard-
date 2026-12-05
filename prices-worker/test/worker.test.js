import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const env = { APP_TOKEN: 'secret-code', ANTHROPIC_API_KEY: 'sk-test', ALLOWED_ORIGIN: 'https://pannell34.github.io' };
const ctx = { waits: [], waitUntil(p) { this.waits.push(p); } };
const trip = {
  sections: ['tix', 'hotel'], today: '2026-12-05', arrive: '2027-05-09', depart: '2027-05-14', nights: 5,
  destination: { name: 'Walt Disney World', place: 'Orlando, Florida', airport: 'MCO', local_currency: 'USD', parks: [] },
  party: { adults: 2, kids: 2, babies: 0, adult_ages: '10+', kid_ages: '3–9', baby_ages: 'Under 3' },
  tickets: { park_days: 4, ticket: '1 park a day', ticket_detail: 'One park a day', line_skip_daily: 'Lightning Lane Multi Pass', line_skip_single: 'Lightning Lane Single Pass' },
  hotel: { name: 'Pop Century', room: 'Standard room', rooms: 1 }, off_property: {}, travel: {}, dining: {}, restaurants: [],
};
const req = (path, body, token = 'secret-code') => new Request(`https://x.workers.dev${path}`, {
  method: 'POST', headers: { Authorization: `Bearer ${token}`, Origin: 'https://pannell34.github.io', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const msg = (content, stop_reason, extra = {}) => ({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content, stop_reason, usage: { input_tokens: 1, output_tokens: 1 }, ...extra });

async function readLines(res) {
  const text = await res.text();
  return text.trim().split('\n').map((l) => JSON.parse(l));
}

test('wrong access code is refused, ping reports search ready', async () => {
  assert.equal((await worker.fetch(req('/ping', {}, 'nope'), env, ctx)).status, 401);
  const ok = await worker.fetch(req('/ping', {}), env, ctx);
  assert.deepEqual(await ok.json(), { ok: true, search: true });
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), 'https://pannell34.github.io');
});

test('a search resumes after pause_turn and returns the cleaned report', async () => {
  const calls = [];
  const replies = [
    msg([{ type: 'server_tool_use', id: 'srvtoolu_1', name: 'web_search', input: { query: 'Disney World ticket prices May 2027' } }], 'pause_turn', { container: { id: 'cont_1' } }),
    msg([{ type: 'text', text: 'Done.' }, { type: 'tool_use', id: 'toolu_1', name: 'report_prices', input: {
      summary: 'Found it.', season_note: '', currency_note: '',
      tickets: { adult: 588, child: 560, line_skip_per_person_per_day: 29, line_skip_per_ride: -1, park_parking_per_day: 35, note: '' },
      hotel: { nightly_before_tax: 231, tax_percent: 12.5, fees_per_night: 0, parking_per_night: 0, note: '' },
      off_property: { nightly_before_tax: -1, fees_per_night: -1, parking_per_night: -1, note: '' },
      flights: { adult_round_trip: -1, child_round_trip: -1, checked_bag_each_way: -1, transfer_round_trip: -1, note: '' },
      drive: { miles_one_way: -1, gas_per_gallon: -1, tolls_round_trip: -1, note: '' },
      dining: { plan_adult_per_night: -1, plan_child_per_night: -1, everyday_adult_per_day: -1, everyday_child_per_day: -1, note: '' },
      restaurants: [], notes: ['Prices rise closer to the date.'], sources: [{ title: 'Disney', url: 'https://disneyworld.disney.go.com/' }],
    } }], 'tool_use'),
  ];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body) });
    return new Response(JSON.stringify(replies.shift()), { status: 200, headers: { 'content-type': 'application/json', 'request-id': 'req_1' } });
  };
  try {
    const res = await worker.fetch(req('/prices', trip), env, ctx);
    assert.equal(res.headers.get('Content-Type'), 'application/x-ndjson; charset=utf-8');
    const lines = await readLines(res);
    const result = lines.find((l) => l.t === 'result');
    assert.ok(result, JSON.stringify(lines));
    assert.equal(result.data.tickets.adult, 588);
    assert.equal(result.data.tickets.line_skip_per_ride, null);
    assert.equal(result.data.hotel.tax_percent, 12.5);
    assert.ok(lines.some((l) => l.t === 'progress' && /Searched: Disney World ticket prices/.test(l.msg)));

    assert.equal(calls.length, 2);
    const [first, second] = calls;
    assert.match(first.url, /\/v1\/messages(\?beta=true)?$/);
    assert.equal(first.headers.get('anthropic-beta'), 'server-side-fallback-2026-07-01');
    assert.equal(first.body.model, 'claude-opus-5-5');
    assert.equal(first.body.fallbacks, 'default');
    assert.deepEqual(first.body.output_config, { effort: 'medium' });
    assert.equal(first.body.stream, undefined);
    assert.deepEqual(first.body.tools.map((t) => t.name), ['web_search', 'web_fetch', 'report_prices']);
    assert.equal(first.body.betas, undefined);
    // The paused turn is sent back unchanged, with the container, and no extra user message
    assert.equal(second.body.container, 'cont_1');
    assert.equal(second.body.messages.length, 2);
    assert.equal(second.body.messages[1].role, 'assistant');
    assert.equal(second.body.messages[1].content[0].type, 'server_tool_use');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a refusal comes back as a plain error line', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(msg([], 'refusal')), { status: 200, headers: { 'content-type': 'application/json' } });
  try {
    const lines = await readLines(await worker.fetch(req('/prices', trip), env, ctx));
    assert.deepEqual(lines.at(-1), { t: 'error', error: 'The search was declined. Try again later.' });
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a bad request is refused before any search', async () => {
  const res = await worker.fetch(req('/prices', { ...trip, sections: [] }), env, ctx);
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'Nothing to look up.');
});
