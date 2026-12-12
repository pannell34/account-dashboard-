// Seed Scout: the Commands page. Every Minecraft command, how to type it and
// what it does, written for kids. The commands are in commands-data.js.
(function () {
  'use strict';

  // ---------- helpers (also used by tools/check-commands.mjs) ----------
  // Splits a command into its parts at spaces, keeping "quotes", [lists] and
  // {data} together.
  function tokens(s) {
    const out = [];
    let cur = '', depth = 0, q = false;
    for (const ch of s) {
      if (q) { cur += ch; if (ch === '"') q = false; continue; }
      if (ch === '"') { q = true; cur += ch; continue; }
      if (ch === '[' || ch === '{') depth++;
      if (ch === ']' || ch === '}') depth--;
      if (ch === ' ' && depth === 0) { if (cur) out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  // A pattern like "/give {who} {item} [amount]" as a list of parts.
  function parsePat(p) {
    return tokens(p).map((t) => {
      const m = t.match(/^([{[])(.+)[}\]]$/);
      if (!m) return { lit: t };
      let name = m[2], n = 1, rest = false;
      const star = name.match(/^(.+)\*(\d)$/);
      if (star) { name = star[1]; n = +star[2]; }
      if (name.endsWith('...')) { name = name.slice(0, -3); rest = true; }
      return { slot: name, n, rest, opt: m[1] === '[' };
    });
  }
  // Lines an example up with a pattern: [{t, slot}] or null if it doesn't fit.
  function align(ex, pat) {
    const et = tokens(ex), pt = parsePat(pat), out = [];
    let i = 0;
    for (let k = 0; k < pt.length; k++) {
      const p = pt[k];
      if (i >= et.length) return pt.slice(k).every((x) => x.opt) ? out : null;
      if (p.lit !== undefined) {
        if (et[i] !== p.lit) return null;
        out.push({ t: et[i] }); i++;
        continue;
      }
      if (p.rest) { out.push({ t: et.slice(i).join(' '), slot: p }); i = et.length; continue; }
      if (i + p.n > et.length) return null;
      out.push({ t: et.slice(i, i + p.n).join(' '), slot: p }); i += p.n;
    }
    return i === et.length ? out : null;
  }
  // The pattern an example fits best: the one that matches the most plain words
  // (so "/effect @s clear" lines up with "/effect {who} clear", not with {effect}).
  function fit(ex, pats) {
    let best = null, score = -1;
    for (const p of pats) {
      const a = align(ex, p);
      if (!a) continue;
      const s = a.filter((x) => !x.slot).length;
      if (s > score) { best = a; score = s; }
    }
    return best;
  }
  // A field for one game: c.exj for Java if there is one, else c.ex.
  const get = (c, k, e) => (c[k + e] !== undefined ? c[k + e] : c[k]);
  // Help for each part: this game's (wj / wb) on top of both games' (w).
  const helpFor = (c, e) => Object.assign({}, c.w, c['w' + e]);
  window.SS_CMD_TOOLS = { tokens, parsePat, align, fit, get, helpFor };

  const A = window.SeedScout, C = window.SS_CMDS;
  if (!A || !C || typeof document === 'undefined') return;
  const esc = A.esc;
  const ED = { j: 'Java', b: 'Bedrock' };
  const CAT = Object.fromEntries(C.cats.map((c) => [c[0], c]));
  const strip = (h) => h.replace(/<[^>]+>/g, '');
  const first = (h) => { const t = strip(h); const m = t.match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : t; };

  // ---------- the page ----------
  const page = document.createElement('section');
  page.id = 'cmds';
  page.className = 'cmds';
  page.hidden = true;
  page.innerHTML = `
    <header class="cmds-top">
      <div class="cmds-row">
        <button id="cmdBack" class="cmds-back">‹ Map</button>
        <b id="cmdTitle" class="cmds-title">📜 Commands</b>
      </div>
      <div class="seg cmd-ed" role="tablist" aria-label="Which Minecraft">
        <button data-ed="j" role="tab">Java<small>computer</small></button>
        <button data-ed="b" role="tab">Bedrock<small>phone, tablet, console</small></button>
      </div>
      <div id="cmdFind">
        <input id="cmdQ" type="search" placeholder="Find a command: fly, night, diamonds…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
        <div id="cmdCats" class="cmd-cats"></div>
      </div>
    </header>
    <div id="cmdBody" class="cmds-body"></div>`;
  document.body.appendChild(page);
  const $ = (s) => page.querySelector(s);
  const body = $('#cmdBody'), qIn = $('#cmdQ');

  const st = { ed: 'j', cat: 'star', q: '', view: 'list', n: null, scroll: 0 };
  const inEd = (c, e) => c.ed.includes(e);
  const byName = (n) => C.list.find((c) => c.n === n);

  function render() {
    page.querySelectorAll('.cmd-ed button').forEach((b) => b.classList.toggle('on', b.dataset.ed === st.ed));
    const list = st.view === 'list';
    $('#cmdFind').hidden = !list;
    $('#cmdBack').textContent = list ? '‹ Map' : '‹ Commands';
    $('#cmdTitle').textContent = st.view === 'guide' ? '📖 How to type commands' : '📜 Commands';
    if (list) renderList();
    else if (st.view === 'guide') renderGuide();
    else renderDetail(byName(st.n));
  }

  // ---------- list ----------
  function matches(c, q) {
    const n = c.n, al = [...(c.al || []), ...(c.alj || []), ...(c.alb || [])];
    if (n === q || al.includes(q)) return 10;
    if (n.startsWith(q)) return 8;
    if (al.some((a) => a.startsWith(q))) return 7;
    if (n.includes(q)) return 6;
    const words = (c.kw || '').split(' ');
    if (words.some((w) => w === q)) return 5;
    if (words.some((w) => w.startsWith(q))) return 4;
    if (q.length > 2 && strip(c.d).toLowerCase().includes(q)) return 2;
    return 0;
  }
  function itemHTML(c, other) {
    const al = get(c, 'al', st.ed) || [];
    const tags = [
      c.warn ? '<i class="tag warn">⚠️ Careful</i>' : '',
      c.free ? '<i class="tag free">No cheats needed</i>' : '',
      c.edu ? '<i class="tag">Education</i>' : '',
      other ? `<i class="tag">Only in ${ED[other]}</i>` : '',
    ].join('');
    return `<button class="cmd-item${other ? ' other' : ''}" data-n="${c.n}" ${other ? `data-ed="${other}"` : ''}>
      <code>/${esc(c.n)}${al.length ? `<small> or /${al.map(esc).join(', /')}</small>` : ''}</code>
      <span>${esc(first(get(c, 'd', st.ed)))}</span>${tags ? `<span class="tags">${tags}</span>` : ''}</button>`;
  }
  function renderList() {
    const q = st.q.trim().toLowerCase().replace(/^\//, '');
    $('#cmdCats').innerHTML = C.cats.map(([k, ic, t]) => `<button data-cat="${k}" class="${!q && k === st.cat ? 'on' : ''}">${ic} ${esc(t)}</button>`).join('');
    let html = oldJavaNote() + `<button class="cmd-guide" data-guide="1">📖 <b>How to type commands</b><span>Turning on cheats, the chat, @s, ~ ~ ~ and more</span></button>`;
    if (q) {
      const here = [], there = [];
      for (const c of C.list) {
        const s = matches(c, q);
        if (!s) continue;
        (inEd(c, st.ed) ? here : there).push([s, c]);
      }
      const sort = (a) => a.sort((x, y) => y[0] - x[0] || x[1].n.localeCompare(y[1].n)).map((x) => x[1]);
      html += sort(here).map((c) => itemHTML(c)).join('');
      const other = st.ed === 'j' ? 'b' : 'j';
      const far = sort(there);
      if (far.length) html += `<h3>Only in ${ED[other]}</h3>` + far.map((c) => itemHTML(c, other)).join('');
      if (!here.length && !far.length) html += `<p class="muted cmd-none">No command matches “${esc(st.q.trim())}”. Try another word, like <b>day</b>, <b>fly</b> or <b>pig</b>.</p>`;
    } else {
      let cs = C.list.filter((c) => inEd(c, st.ed) && (st.cat === 'all' || (st.cat === 'star' ? c.star : c.cat === st.cat)));
      if (st.cat === 'all') cs = cs.slice().sort((a, b) => a.n.localeCompare(b.n));
      const [, ic, t] = CAT[st.cat];
      html += `<h3>${ic} ${esc(t)} <span class="muted">· ${cs.length} in ${ED[st.ed]}</span></h3>` + cs.map((c) => itemHTML(c)).join('');
      if (st.cat === 'adv' || st.cat === 'server') html += '<p class="muted small cmd-none">These are for grown-ups, map makers and people who run servers.</p>';
    }
    body.innerHTML = html;
  }
  function oldJavaNote() {
    const w = A.cur();
    if (st.ed !== 'j' || !w || w.ed !== 'java' || A.mcOf(w) >= A.D.mc['1.13']) return '';
    return '<p class="note">Your world is Java 1.12. Commands changed a lot in Java 1.13, so many of these are typed a bit differently in 1.12.</p>';
  }

  // ---------- how to type commands ----------
  function renderGuide() {
    const rows = [...C.guide[st.ed], ...C.guide.both];
    body.innerHTML = `<p class="muted">For ${ED[st.ed]} Edition${st.ed === 'j' ? ' (on a computer)' : ' (phones, tablets, consoles and Windows)'}.</p>` +
      rows.map(([h, t]) => `<div class="cmd-card"><b>${esc(h)}</b><p>${t}</p></div>`).join('');
    body.scrollTop = 0;
  }

  // ---------- one command ----------
  // Java versions each world setting covers, newest first (see JAVA_VERS in app.js).
  const UPTO = { '1.12': '1.12.2', '1.13': '1.13.2', '1.14': '1.14.4', '1.15': '1.15.2', '1.16': '1.16.5', '1.17': '1.17.1', '1.18': '1.18.2',
    '1.19.2': '1.19.2', '1.19': '1.19.4', '1.20': '1.20.6', '1.21.1': '1.21.1', '1.21.3': '1.21.3' };
  const cmpVer = (a, b) => {
    const x = a.split('.').map(Number), y = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  };
  function versionNote(c) {
    const s = st.ed === 'j' && c.since && c.since.j;
    if (!s) return '';
    if (s === 'new') return 'Only in the newest Java versions.';
    let t = `Added in Java ${s}.`;
    const w = A.cur(), upto = w && w.ed === 'java' && UPTO[w.ver];
    if (upto && cmpVer(upto, s) < 0) t += ` Your world is set to an older Java (${esc(w.ver)}), so it won’t work there.`;
    return t;
  }
  const label = (s) => s.slot.replace(/-/g, ' ');
  const sub = (s) => (s.n === 3 && s.slot !== 'turn' ? 'x y z' : s.n === 2 && s.slot !== 'turn' ? 'x z' : '');
  function patHTML(p) {
    return `<div class="pat">${parsePat(p).map((x) => (x.lit !== undefined ? `<code class="lit">${esc(x.lit)}</code>`
      : `<span class="slot${x.opt ? ' opt' : ''}">${esc(label(x))}${sub(x) ? `<small>${sub(x)}</small>` : ''}</span>`)).join('')}</div>`;
  }
  function exCmdHTML(cmd, pats) {
    const parts = fit(cmd, pats) || tokens(cmd).map((t) => ({ t }));
    return `<div class="ex-cmd">${parts.map((x) => `<span class="tk${x.slot ? ' s' : ''}"><code>${esc(x.t)}</code><small>${x.slot ? esc(label(x.slot)) : ''}</small></span>`).join('')}</div>`;
  }
  function renderDetail(c) {
    if (!c) { st.view = 'list'; render(); return; }
    const e = st.ed;
    if (!inEd(c, e)) {
      const other = e === 'j' ? 'b' : 'j';
      const alt = c.alt && c.alt[e];
      body.innerHTML = `<div class="cmd-head"><code class="cmd-big">/${esc(c.n)}</code></div>
        <p class="note">/${esc(c.n)} is only in <b>${ED[other]}</b>, not ${ED[e]}.${alt ? ` ${esc(alt)}` : ''}</p>
        <button class="btn ghost" data-ed="${other}">Show it for ${ED[other]}</button>`;
      body.scrollTop = 0;
      return;
    }
    const pats = get(c, 'p', e), exs = get(c, 'ex', e) || [];
    const al = get(c, 'al', e) || [];
    const help = helpFor(c, e);
    const slots = [];
    for (const p of pats) for (const x of parsePat(p)) if (x.slot && !slots.some((s) => s.slot === x.slot)) slots.push(x);
    const notes = [c['n' + e], c.note, versionNote(c)].filter(Boolean);
    const speak = 'speechSynthesis' in window;
    body.innerHTML = `
      <div class="cmd-head">
        <code class="cmd-big">/${esc(c.n)}</code>
        ${al.length ? `<div class="muted">Also works: ${al.map((a) => `<code>/${esc(a)}</code>`).join(' ')}</div>` : ''}
        ${speak ? `<div class="cmd-acts"><button class="btn ghost" data-say="1">🔊 Read it to me</button><button class="btn ghost" data-spell="1">🔤 Spell it</button></div>` : ''}
      </div>
      <p class="cmd-d">${get(c, 'd', e)}</p>
      ${c.warn ? `<p class="note warn">⚠️ ${c.warn}</p>` : ''}
      <h3>How to type it</h3>
      ${pats.map(patHTML).join('')}
      <p class="muted small">Type the <b class="k-lit">white</b> words just as they are. Swap the <b class="k-slot">purple</b> words for your own. <b class="k-opt">Dashed</b> words are extra: you can leave them out.</p>
      ${slots.length ? `<dl class="slots">${slots.map((s) => `<dt>${esc(label(s))}</dt><dd>${help[s.slot] || C.slots[s.slot] || ''}</dd>`).join('')}</dl>` : ''}
      ${exs.length ? `<h3>Try these</h3>${exs.map(([cmd, t, o], i) => `
        <div class="ex">
          ${exCmdHTML(cmd, pats)}
          <p>${esc(t)}</p>
          <div class="ex-acts"><button class="btn ghost" data-copy="${esc(cmd)}">Copy</button>${speak ? `<button class="btn ghost" data-sayex="${i}" aria-label="Read it to me">🔊</button>` : ''}</div>
          ${o && o.old ? `<div class="ex-old"><span class="muted">Java 1.21.6 and older:</span> <code>${esc(o.old)}</code> <button class="btn ghost" data-copy="${esc(o.old)}">Copy</button></div>` : ''}
        </div>`).join('')}` : '<p class="muted">This one is for experts, so there’s no simple example.</p>'}
      ${notes.map((t) => `<p class="note">💡 ${t}</p>`).join('')}
      <p class="muted small">${c.free ? '✅ This one works without cheats.' : '🔓 Needs cheats on (or operator powers on a server).'}</p>`;
    body.scrollTop = 0;
  }

  // ---------- reading aloud ----------
  const SAY = { '/': 'slash', '@': 'at', '~': 'tilde', '^': 'caret', '_': 'underscore', '.': 'dot', ':': 'colon', '[': 'open square bracket',
    ']': 'close square bracket', '{': 'open curly bracket', '}': 'close curly bracket', '=': 'equals', ',': 'comma', '"': 'quote',
    '#': 'hashtag', '*': 'star', '?': 'question mark', '-': 'dash' };
  const sayPart = (t) => t.replace(/-(?=\d)/g, ' minus ').replace(/[/@~^_.:[\]{}=,"#*?-]/g, (m) => ` ${SAY[m]} `).replace(/!/g, '').replace(/\s+/g, ' ').trim();
  const sayCmd = (cmd) => tokens(cmd).map(sayPart).join(', space, ');
  function speak(text) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9; u.lang = 'en-US';
      speechSynthesis.speak(u);
    } catch (err) { A.toast('Your device can’t read aloud here.'); }
  }

  // ---------- taps ----------
  page.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !page.contains(b)) return;
    const c = st.n && byName(st.n);
    if (b.id === 'cmdBack') {
      if (st.view === 'list') close();
      else { st.view = 'list'; render(); body.scrollTop = st.scroll; }
    } else if (b.dataset.ed && !b.dataset.n) {
      // Java / Bedrock switch, or "Show it for Java". (A command from the other
      // game's list opens below and says it's not in this game, with a tip.)
      st.ed = b.dataset.ed;
      render();
    } else if (b.dataset.cat) {
      st.cat = b.dataset.cat; st.q = ''; qIn.value = ''; render(); body.scrollTop = 0;
    } else if (b.dataset.guide) {
      st.scroll = body.scrollTop; st.view = 'guide'; render();
    } else if (b.dataset.n) {
      st.scroll = body.scrollTop; st.n = b.dataset.n; st.view = 'cmd'; render();
    } else if (b.dataset.copy) {
      A.copyText(b.dataset.copy);
    } else if (b.dataset.say && c) {
      const ex = (get(c, 'ex', st.ed) || [])[0];
      speak(`Slash ${sayPart(c.n)}. ${strip(get(c, 'd', st.ed))}${ex ? ` For example, type: ${sayCmd(ex[0])}. ${ex[1]}` : ''}`);
    } else if (b.dataset.spell && c) {
      speak(`${sayPart(c.n)}. Slash, ${[...c.n].map((ch) => SAY[ch] || ch).join(', ')}.`);
    } else if (b.dataset.sayex !== undefined && c) {
      const ex = get(c, 'ex', st.ed)[+b.dataset.sayex];
      speak(`Type: ${sayCmd(ex[0])}. ${ex[1]}`);
    }
  });
  qIn.addEventListener('input', () => { st.q = qIn.value; renderList(); body.scrollTop = 0; });
  qIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') qIn.blur(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !page.hidden) $('#cmdBack').click(); });
  window.addEventListener('popstate', () => { if (!page.hidden) close(true); });

  function open(n) {
    const w = A.cur();
    st.ed = w && w.ed === 'bedrock' ? 'b' : 'j';
    const c = n && byName(n);
    if (c) {
      if (!inEd(c, st.ed)) st.ed = c.ed[0];
      st.n = n; st.view = 'cmd';
    } else st.view = 'list';
    page.hidden = false;
    if (!history.state || !history.state.cmds) history.pushState({ cmds: 1 }, '');
    render();
  }
  function close(fromHistory) {
    page.hidden = true;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (!fromHistory && history.state && history.state.cmds) history.back();
  }
  window.openCommands = open;

  // Suggestions for the map's search box: "/give" or "gamemode" opens it.
  window.cmdSuggest = function (t) {
    const q = t.trim().toLowerCase();
    const out = [];
    if (q.length >= 3 && 'commands'.startsWith(q)) out.push({ label: '📜 Minecraft commands', run: () => open() });
    const bare = q.replace(/^\//, '');
    if (bare.length < 2 || (!q.startsWith('/') && bare.length < 4)) return out;
    for (const c of C.list) {
      const al = [...(c.al || []), ...(c.alj || []), ...(c.alb || [])];
      if (c.n.startsWith(bare) || al.some((a) => a.startsWith(bare))) out.push({ label: `📜 /${c.n}: how to type it`, run: () => open(c.n) });
      if (out.length >= 3) break;
    }
    return out;
  };
  document.getElementById('btnCmds').onclick = () => open();
})();
