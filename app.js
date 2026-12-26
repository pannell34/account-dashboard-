/* Net Worth — a personal account monitor. All data is stored locally on the device. */
(() => {
  'use strict';

  // ---------------------------------------------------------------- constants
  const STORE_KEY = 'networth.v1';
  const TYPES = {
    brokerage:  { label: 'Brokerage',   color: '#7C5CFF' },
    retirement: { label: 'Retirement',  color: '#00D4FF' },
    crypto:     { label: 'Crypto',      color: '#FFB020' },
    checking:   { label: 'Checking',    color: '#00E096' },
    savings:    { label: 'Savings',     color: '#4D7CFF' },
    property:   { label: 'Property',    color: '#2EE6D6' },
    other:      { label: 'Other asset', color: '#C64DFF' },
    credit:     { label: 'Credit card',  color: '#FF4D9D', liability: true },
    mortgage:   { label: 'Mortgage',     color: '#FF8A3D', liability: true },
    auto:       { label: 'Auto loan',    color: '#FFC23D', liability: true },
    student:    { label: 'Student loan', color: '#B44DFF', liability: true },
    loan:       { label: 'Other loan',   color: '#FF3B5C', liability: true },
  };
  const SWATCHES = ['#7C5CFF', '#00D4FF', '#00E096', '#FFB020', '#FF4D9D', '#FF6B3D', '#4D7CFF', '#C64DFF', '#2EE6D6', '#FF3B5C'];
  const RANGES = ['1W', '1M', '3M', 'YTD', '1Y', 'ALL'];
  const DAY = 86400000;

  const ICONS = {
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 4.1-5.1M9.9 5.2A9.6 9.6 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>',
    face: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H5a2 2 0 0 0-2 2v2M17 3h2a2 2 0 0 1 2 2v2M7 21H5a2 2 0 0 1-2-2v-2M17 21h2a2 2 0 0 0 2-2v-2M9 9v1.5M15 9v1.5M12 9v4.5h-1M9.2 16.2a4 4 0 0 0 5.6 0"/></svg>',
    bank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18M7 15l4-4 3 3 6-7"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8M5 10v10h14V10"/></svg>',
    sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-2.5 1-2.5 2s.8 1.6 2.5 2 2.5 1 2.5 2-1 2-2.5 2c-1.2 0-2.2-.6-2.6-1.6M12 6.5v11"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 19h16"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M4 19h16"/></svg>',
    table: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
    layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    tiles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="5" height="12" rx="1.5"/><rect x="9.5" y="6" width="5" height="12" rx="1.5"/><rect x="16" y="6" width="5" height="12" rx="1.5"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 13.5h2"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>',
    bars: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    telescope: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l15-9M8 21l4-7 4 7M18 3l3 5"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  };

  // ---------------------------------------------------------------- helpers
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const pad2 = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const today = () => isoDate(new Date());
  const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ms = (s) => parseDate(s).getTime();
  const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); };

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
  const fmtDate = (s, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => parseDate(s).toLocaleDateString('en-US', opts);

  const money = (v) => (state.settings.hide ? '$••••••' : currency.format(v));
  const moneyShort = (v) => (state.settings.hide ? '$•••' : compact.format(v));
  /** Compact signed amount with no cents, for tight spots like folded headers: +$967, −$1.2K. */
  const signedTiny = (v) => (state.settings.hide ? '••••' : (v >= 0 ? '+' : '−') + (Math.abs(v) < 1000 ? '$' + Math.round(Math.abs(v)) : compact.format(Math.abs(v))));
  const signedShort = (v) => (state.settings.hide ? '••••' : (v >= 0 ? '+' : '−') + compact.format(Math.abs(v)));
  const signedMoney = (v) => `${v < 0 ? '−' : ''}${money(Math.abs(v))}`;
  const signed = (v) => (state.settings.hide ? '••••' : (v >= 0 ? '+' : '−') + currency.format(Math.abs(v)));
  const pct = (v) => (isFinite(v) ? (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(2) + '%' : '—');
  const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const parseMoney = (s) => { const n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : NaN; };

  // ---------------------------------------------------------------- state
  let state = load();
  let range = state.settings.range || '3M';
  let reordering = false;

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        s.accounts ||= []; s.settings ||= {}; s.plaid ||= { items: [], lastSync: 0 };
        return s;
      }
    } catch (e) { /* ignore */ }
    return freshState();
  }
  function freshState() { return { accounts: [], settings: { hide: false }, plaid: { items: [], lastSync: 0 } }; }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { toast('Could not save — storage is full or blocked'); }
  }

  const isLiab = (a) => !!TYPES[a.type]?.liability;
  const signedBal = (a, v) => (isLiab(a) ? -Math.abs(v) : v);
  const latest = (a) => a.history[a.history.length - 1];

  /** Balance on a date. Before an account's first entry its first balance counts, so an account added
   *  later doesn't look like it grew from $0 (which would inflate every percentage). */
  function balanceAt(a, date) {
    if (!a.history.length) return null;
    let v = a.history[0].balance;
    for (const h of a.history) { if (h.date <= date) v = h.balance; else break; }
    return v;
  }
  function netAt(date) {
    let sum = 0;
    for (const a of state.accounts) { const v = balanceAt(a, date); if (v != null) sum += signedBal(a, v); }
    return sum;
  }
  function setBalance(a, date, balance) {
    const i = a.history.findIndex((h) => h.date === date);
    if (i >= 0) a.history[i].balance = balance; else a.history.push({ date, balance });
    a.history.sort((x, y) => (x.date < y.date ? -1 : 1));
  }
  function firstDate() {
    let d = null;
    for (const a of state.accounts) if (a.history.length && (!d || a.history[0].date < d)) d = a.history[0].date;
    return d;
  }
  function rangeStart(r) {
    const t = today();
    switch (r) {
      case '1W': return addDays(t, -7);
      case '1M': return addDays(t, -30);
      case '3M': return addDays(t, -91);
      case '6M': return addDays(t, -182);
      case 'YTD': return `${t.slice(0, 4)}-01-01`;
      case '1Y': return addDays(t, -365);
      default: return firstDate() || t;
    }
  }

  /** Net-worth series inside a range, starting with the carried-forward value at range start. */
  function netSeries(r) {
    const start = rangeStart(r), end = today();
    const dates = new Set([end]);
    for (const a of state.accounts) for (const h of a.history) if (h.date >= start && h.date <= end) dates.add(h.date);
    const fd = firstDate();
    if (fd && fd < start) dates.add(start);
    return [...dates].sort().map((d) => ({ d, t: ms(d), v: netAt(d) }));
  }
  function accountSeries(a, r) {
    const start = rangeStart(r), end = today();
    const pts = [];
    const atStart = balanceAt(a, start);
    if (atStart != null && !a.history.some((h) => h.date === start)) pts.push({ d: start, v: atStart });
    for (const h of a.history) if (h.date >= start && h.date <= end) pts.push({ d: h.date, v: h.balance });
    if (pts.length) pts.push({ d: end, v: pts[pts.length - 1].v });
    return pts.map((p) => ({ ...p, t: ms(p.d) }));
  }

  // ---------------------------------------------------------------- charts
  let chartSeq = 0;
  function areaChart(svg, pts, { height = 200, colors = ['#FF4D9D', '#7C5CFF', '#00D4FF'], onScrub, axis = true, labels: axisLabels, extra = [], animate = true } = {}) {
    const W = Math.max(280, Math.round(svg.getBoundingClientRect().width || svg.parentNode.clientWidth || 340));
    const H = height;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('height', H);
    if (!pts.length) { svg.innerHTML = ''; return; }
    if (pts.length === 1) pts = [{ ...pts[0], t: pts[0].t - DAY }, pts[0]];

    const padT = 18, padB = axis ? 24 : 8, padX = 4;
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    const allV = pts.map((p) => p.v).concat(...extra.map((e) => e.pts.map((p) => p.v)));
    let lo = Math.min(...allV), hi = Math.max(...allV);
    if (hi === lo) { hi += Math.abs(hi) * 0.05 || 1; lo -= Math.abs(lo) * 0.05 || 1; }
    const span = hi - lo; lo -= span * 0.1; hi += span * 0.08;
    const x = (t) => padX + ((t - t0) / (t1 - t0 || 1)) * (W - padX * 2);
    const y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
    const xy = pts.map((p) => [x(p.t), y(p.v)]);
    const line = xy.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join('');
    const base = H - padB;
    const area = `${line}L${xy[xy.length - 1][0].toFixed(1)},${base}L${xy[0][0].toFixed(1)},${base}Z`;
    const id = `c${++chartSeq}`;
    const last = xy[xy.length - 1];
    const stops = colors.map((c, i) => `<stop offset="${colors.length > 1 ? i / (colors.length - 1) : 0}" stop-color="${c}"/>`).join('');
    const grid = [0.25, 0.5, 0.75].map((f) => {
      const gy = padT + f * (H - padT - padB);
      return `<line x1="0" x2="${W}" y1="${gy}" y2="${gy}" stroke="rgba(255,255,255,.06)" stroke-dasharray="3 5"/>`;
    }).join('');
    const [lblL, lblR] = axisLabels || [fmtDate(pts[0].d || isoDate(new Date(t0)), { month: 'short', day: 'numeric' }), 'Today'];
    const labels = axis
      ? `<text x="${padX + 10}" y="${H - 6}">${esc(lblL)}</text>
         <text x="${W - padX - 10}" y="${H - 6}" text-anchor="end">${esc(lblR)}</text>`
      : '';
    const extraLines = extra.map((e) => `<path d="${e.pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('')}"
      fill="none" stroke="${e.color}" stroke-width="1.6" stroke-dasharray="${e.dash || '4 4'}"/>`).join('');
    const len = Math.ceil(xy.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - xy[i - 1][0], p[1] - xy[i - 1][1]) : 0), 0));

    svg.innerHTML = `
      <defs>
        <linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">${stops}</linearGradient>
        <linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="${padT}" x2="0" y2="${base}">
          <stop offset="0" stop-color="${colors[Math.floor(colors.length / 2)]}" stop-opacity=".42"/>
          <stop offset="1" stop-color="${colors[colors.length - 1]}" stop-opacity="0"/>
        </linearGradient>
        <filter id="${id}g" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      ${grid}
      ${animate
        ? `<path d="${area}" fill="url(#${id}f)" opacity="0"><animate attributeName="opacity" from="0" to="1" dur=".9s" fill="freeze"/></path>`
        : `<path d="${area}" fill="url(#${id}f)"/>`}
      ${extraLines}
      ${animate
        ? `<path d="${line}" fill="none" stroke="url(#${id}s)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" filter="url(#${id}g)"
        stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" from="${len}" to="0" dur="1s" fill="freeze" calcMode="spline" keySplines=".2 .8 .2 1" keyTimes="0;1"/></path>`
        : `<path d="${line}" fill="none" stroke="url(#${id}s)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" filter="url(#${id}g)"/>`}
      <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="${colors[colors.length - 1]}" class="pulse"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="#fff" stroke="${colors[colors.length - 1]}" stroke-width="2"/>
      ${labels}
      <g class="cursor" style="display:none">
        <line y1="${padT - 8}" y2="${base}" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
        <circle r="6" fill="#fff" stroke="${colors[1] || colors[0]}" stroke-width="3"/>
      </g>`;

    if (!onScrub) return;
    const cursor = svg.querySelector('.cursor');
    const cl = cursor.querySelector('line'), cc = cursor.querySelector('circle');
    const move = (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      let best = 0;
      for (let i = 1; i < xy.length; i++) if (Math.abs(xy[i][0] - px) < Math.abs(xy[best][0] - px)) best = i;
      const [bx, by] = xy[best];
      cursor.style.display = '';
      cl.setAttribute('x1', bx); cl.setAttribute('x2', bx);
      cc.setAttribute('cx', bx); cc.setAttribute('cy', by);
      onScrub(pts[best], pts[0]);
    };
    const end = () => { cursor.style.display = 'none'; onScrub(null); };
    svg.onpointerdown = (e) => { svg.setPointerCapture?.(e.pointerId); move(e); };
    svg.onpointermove = (e) => { if (e.pointerType === 'mouse' || e.buttons || e.pressure) move(e); };
    svg.onpointerup = svg.onpointercancel = svg.onpointerleave = end;
  }

  function sparkline(pts, color) {
    if (pts.length < 2) return `<svg class="acct-spark" viewBox="0 0 64 30"><line x1="2" x2="62" y1="15" y2="15" stroke="${color}" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>`;
    const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    const d = pts.map((p, i) => {
      const x = 2 + ((p.t - t0) / (t1 - t0 || 1)) * 60;
      const y = hi === lo ? 15 : 26 - ((p.v - lo) / (hi - lo)) * 22;
      return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join('');
    return `<svg class="acct-spark" viewBox="0 0 64 30"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 4px ${color})"/></svg>`;
  }

  function donut(svg, segs, centerTop, centerBottom) {
    const R = 66, C = 2 * Math.PI * R, total = segs.reduce((s, x) => s + x.value, 0);
    let off = 0;
    const gap = segs.length > 1 ? 3 : 0;
    const rings = segs.map((s) => {
      const len = (s.value / total) * C;
      const dash = Math.max(len - gap, 0.5);
      const el = `<circle class="seg" cx="90" cy="90" r="${R}" fill="none" stroke="${s.color}" stroke-width="20" stroke-linecap="butt"
        stroke-dasharray="0 ${C}" data-dash="${dash} ${C - dash}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)" style="filter:drop-shadow(0 0 6px ${s.color}88)"/>`;
      off += len;
      return el;
    }).join('');
    svg.innerHTML = `
      <circle cx="90" cy="90" r="${R}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="20"/>
      ${rings}
      <text x="90" y="86" text-anchor="middle" font-size="11" fill="#9a9ab8" style="fill:#9a9ab8">${esc(centerTop)}</text>
      <text x="90" y="106" text-anchor="middle" font-size="18" font-weight="800">${esc(centerBottom)}</text>`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      svg.querySelectorAll('.seg').forEach((c) => c.setAttribute('stroke-dasharray', c.dataset.dash));
    }));
  }

  function barChart(svg, data) {
    const W = Math.max(280, Math.round(svg.getBoundingClientRect().width || 320)), H = 170;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
    const padT = 10, padB = 22;
    const max = Math.max(1, ...data.map((d) => Math.abs(d.v)));
    const hasNeg = data.some((d) => d.v < 0), hasPos = data.some((d) => d.v > 0);
    const zero = hasNeg && hasPos ? padT + (H - padT - padB) / 2 : hasNeg ? padT : H - padB;
    const scale = (hasNeg && hasPos ? (H - padT - padB) / 2 : H - padT - padB) / max;
    const slot = W / data.length, bw = Math.min(26, slot * 0.6);
    const bars = data.map((d, i) => {
      const h = Math.max(2, Math.abs(d.v) * scale);
      const x = i * slot + (slot - bw) / 2;
      const y0 = d.v >= 0 ? zero - h : zero;
      const fill = d.v >= 0 ? 'url(#barUp)' : 'url(#barDown)';
      return `<rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${fill}">
          <animate attributeName="height" from="0" to="${h.toFixed(1)}" dur=".7s" fill="freeze" begin="${i * 0.04}s" calcMode="spline" keySplines=".2 .8 .2 1" keyTimes="0;1"/>
          ${d.v >= 0 ? `<animate attributeName="y" from="${zero}" to="${y0.toFixed(1)}" dur=".7s" fill="freeze" begin="${i * 0.04}s" calcMode="spline" keySplines=".2 .8 .2 1" keyTimes="0;1"/>` : ''}
        </rect>
        <text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${d.label}</text>`;
    }).join('');
    svg.innerHTML = `
      <defs>
        <linearGradient id="barUp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00E096"/><stop offset="1" stop-color="#00D4FF" stop-opacity=".6"/></linearGradient>
        <linearGradient id="barDown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF4D9D" stop-opacity=".6"/><stop offset="1" stop-color="#FF3B5C"/></linearGradient>
      </defs>
      <line x1="0" x2="${W}" y1="${zero}" y2="${zero}" stroke="rgba(255,255,255,.12)"/>
      ${bars}`;
  }

  function monthlyChanges() {
    const fd = firstDate();
    if (!fd) return [];
    const now = new Date();
    const out = [];
    for (let i = 11; i >= 0; i--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const prevEnd = isoDate(new Date(mStart.getTime() - DAY));
      if (prevEnd < fd) continue; // no baseline for this month
      const end = i === 0 ? today() : isoDate(mEnd);
      out.push({ label: mStart.toLocaleDateString('en-US', { month: 'narrow' }), v: netAt(end) - netAt(prevEnd) });
    }
    return out;
  }

  // ---------------------------------------------------------------- render
  let shownTotal = 0;
  let animToken = 0;
  function animateTotal(el, to) {
    const token = ++animToken;
    if (state.settings.hide) { el.textContent = money(to); shownTotal = to; return; }
    const from = shownTotal, t0 = performance.now(), dur = 700;
    const step = (now) => {
      if (token !== animToken) return;
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = currency.format(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    shownTotal = to;
  }

  /** `invert`: for debts, going down is the good direction. */
  function changeHTML(delta, base, label, invert = false) {
    const cls = (invert ? delta <= 0 : delta >= 0) ? 'up' : 'down';
    const p = base ? delta / Math.abs(base) : NaN;
    return `<span class="${cls}">${signed(delta)}</span><span class="badge ${cls}">${pct(p)}</span><span class="muted small">${esc(label)}</span>`;
  }

  /** Everything on the home screen that can be switched off in Settings → Home screen. */
  const HOME_SECTIONS = [
    { key: 'hero', title: 'Overview', sub: 'Net worth chart with Assets / Liabilities views', icon: 'chart', color: '#7C5CFF' },
    { key: 'stats', title: 'Highlights', sub: 'Assets, Liabilities and Top mover tiles', icon: 'tiles', color: '#00c853' },
    { key: 'cash', title: 'Cash check', sub: 'Can checking cover the bills before payday', icon: 'wallet', color: '#ff9f0a' },
    { key: 'biz', title: 'Business', sub: 'Business cash flow forecast, 1 month to 5 years', icon: 'briefcase', color: '#64d2ff' },
    { key: 'bizGoals', title: 'Business goals', sub: 'Goals for the business, kept apart from your own', icon: 'target', color: '#5e5ce6' },
    { key: 'budget', title: 'Goals', sub: 'Short, medium and long term goals to check off', icon: 'target', color: '#30d158' },
    { key: 'growth', title: 'Growth', sub: 'Net worth change over time', icon: 'trend', color: '#00b8d9' },
    { key: 'monthly', title: 'Monthly change', sub: 'Bar chart of the last 12 months', icon: 'bars', color: '#0a84ff' },
    { key: 'forecast', title: 'Growth estimator', sub: 'Forecast 1 to 30 years out', icon: 'telescope', color: '#af52de' },
    { key: 'accounts', title: 'Accounts', sub: 'Your list of assets and liabilities', icon: 'list', color: '#ff375f' },
  ];
  const homeHidden = () => (state.settings.homeHidden ||= {});

  const rangeLabel = (r) => ({ '1W': 'past week', '1M': 'past month', '3M': 'past 3 months', YTD: 'this year', '1Y': 'past year', ALL: 'all time' }[r]);

  function render() {
    state.plaid ||= { items: [], lastSync: 0 };
    const has = state.accounts.length > 0;
    $('#emptyState').hidden = has;
    // each home section shows only when there are accounts and it's switched on in Settings
    const off = homeHidden();
    document.querySelectorAll('main [data-fold]').forEach((sec) => (sec.hidden = !has || !!off[sec.dataset.fold]));
    $('#allHidden').hidden = !has || HOME_SECTIONS.some((x) => !off[x.key]);
    $('#fab').hidden = !has;
    $('#btnHide').innerHTML = state.settings.hide ? ICONS.eyeOff : ICONS.eye;
    renderSyncRow();
    if (!has) return;
    ensureOrder();
    applyFolds();

    // Totals
    let assets = 0, liabs = 0;
    for (const a of state.accounts) { const l = latest(a); if (!l) continue; if (isLiab(a)) liabs += Math.abs(l.balance); else assets += l.balance; }
    const total = netAt(today());
    const start = rangeStart(range);

    // Hero: one chart with a toggle — net-worth line, or the assets / liabilities circle
    const view = state.settings.heroView || 'net';
    $('#viewToggle').querySelectorAll('[data-view]').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === view);
      b.setAttribute('aria-selected', String(b.dataset.view === view));
    });
    $('#mainChart').style.display = view === 'net' ? '' : 'none';
    $('#donutView').hidden = view === 'net';
    if (view === 'net') {
      const series = netSeries(range);
      const first = series[0]?.v ?? total;
      animateTotal($('#netTotal'), total);
      $('#heroLabel').textContent = 'Total net worth';
      $('#netChange').innerHTML = changeHTML(total - first, first, rangeLabel(range));
      const up = total >= first;
      areaChart($('#mainChart'), series, {
        height: 210,
        colors: up ? ['#7C5CFF', '#00D4FF', '#00E096'] : ['#FFB020', '#FF4D9D', '#FF3B5C'],
        onScrub: (p, p0) => {
          if (!p) {
            $('#netTotal').textContent = money(total);
            $('#heroLabel').textContent = 'Total net worth';
            $('#netChange').innerHTML = changeHTML(total - first, first, rangeLabel(range));
            return;
          }
          animToken++;
          $('#netTotal').textContent = money(p.v);
          $('#heroLabel').textContent = fmtDate(p.d);
          $('#netChange').innerHTML = changeHTML(p.v - p0.v, p0.v, `since ${fmtDate(p0.d, { month: 'short', day: 'numeric' })}`);
        },
      });
    } else {
      const liab = view === 'liabs';
      const tot = liab ? liabs : assets;
      const fd = firstDate();
      const from = sideAt(fd && fd > start ? fd : start, liab);
      animateTotal($('#netTotal'), tot);
      $('#heroLabel').textContent = liab ? 'Total liabilities' : 'Total assets';
      $('#netChange').innerHTML = changeHTML(tot - from, from, rangeLabel(range), liab);
      breakdown(state.accounts.filter((a) => isLiab(a) === liab), tot, liab ? 'Owed' : 'Assets',
        liab ? 'No liabilities — nice!' : 'No assets yet', liab ? 'liabs' : 'assets');
    }
    $('#ranges').innerHTML = RANGES.map((r) => `<button data-range="${r}" class="${r === range ? 'active' : ''}">${r}</button>`).join('');

    // Stat tiles (tap Assets / Liabilities for the list, Top mover for that account)
    let best = null;
    for (const a of state.accounts) {
      if (isLiab(a) || !latest(a)) continue;
      const b0 = balanceAt(a, start) ?? a.history[0].balance;
      const g = b0 ? (latest(a).balance - b0) / Math.abs(b0) : 0;
      if (!best || g > best.g) best = { a, g };
    }
    $('#stats').innerHTML = `
      <button class="stat glass" data-open="assets" style="--accent:#00E096"><div class="k">Assets <span class="chev">›</span></div><div class="v">${moneyShort(assets)}</div></button>
      <button class="stat glass" data-open="liabs" style="--accent:#FF4D9D"><div class="k">Liabilities <span class="chev">›</span></div><div class="v">${moneyShort(liabs)}</div></button>
      <button class="stat glass" data-open="mover" data-acct="${best ? best.a.id : ''}" style="--accent:${best ? best.a.color : '#7C5CFF'}"><div class="k">Top mover <span class="chev">›</span></div>
        <div class="v ${best && best.g < 0 ? 'down' : 'up'}" title="${esc(best?.a.name)}">${best ? pct(best.g) : '—'}</div></button>`;

    renderGrowth(total);
    renderForecast(total);
    renderCashMini();
    Object.keys(GOALS).forEach(renderGoals);
    renderBizMini();

    // one-line summaries shown on folded section headers
    {
      const s0 = netSeries(range)[0]?.v ?? total;
      $('#sum-hero').textContent = `${moneyShort(total)} · ${pct(s0 ? (total - s0) / Math.abs(s0) : NaN)} ${range}`;
      $('#sum-stats').textContent = `Assets ${moneyShort(assets)} · Liabilities ${moneyShort(liabs)}`;
      const yr = rangeStart('1Y'), fd = firstDate();
      const from = fd && fd <= yr ? yr : fd;
      const v0 = from ? netAt(from) : 0;
      $('#sum-growth').textContent = from && from < today() && v0
        ? `${fd <= yr ? '1 year' : 'All time'} ${pct((total - v0) / Math.abs(v0))}` : '';
      const n = state.accounts.length;
      $('#sum-accounts').textContent = `${n} account${n === 1 ? '' : 's'}`;
    }

    // Monthly bars
    const months = monthlyChanges();
    $('#bars').style.display = months.length ? '' : 'none';
    $('#barsEmpty').hidden = months.length > 0;
    if (months.length) barChart($('#bars'), months);
    $('#sum-monthly').textContent = months.length ? `This month ${signedTiny(months[months.length - 1].v)}` : '';

    // Account list: collapsible Assets / Liabilities groups, in the user's own order
    $('#btnReorder').textContent = reordering ? 'Done' : 'Reorder';
    $('#btnReorder').classList.toggle('on', reordering);
    $('#accountList').classList.toggle('reordering', reordering);
    $('#accountList').innerHTML =
      groupHTML('assets', 'Assets', state.accounts.filter((a) => !isLiab(a)), money(assets), 'linear-gradient(180deg,#00E096,#00D4FF)') +
      groupHTML('liabilities', 'Liabilities', state.accounts.filter(isLiab), (liabs ? '−' : '') + money(liabs), 'linear-gradient(180deg,#FF4D9D,#FF8A3D)');
  }

  /** Sum of asset (or debt) balances on a date. */
  function sideAt(date, liab) {
    let sum = 0;
    for (const a of state.accounts) {
      if (isLiab(a) !== liab) continue;
      const v = balanceAt(a, date);
      if (v != null) sum += liab ? Math.abs(v) : v;
    }
    return sum;
  }

  /** The circle chart in the hero: breakdown by account type, with a link to the full list. */
  // ---------------------------------------------------------------- Monthly Cash Check
  // Can checking cover the bills still to come out before the next payday?
  //   left over = checking available − Apple Card − mortgage − uncleared recurring bills due before payday
  // Paper checks clear whenever they're deposited: best case after payday, worst case before.
  const CC_TYPES = { auto: 'Auto-draft', check: 'Paper check', card: 'Varies monthly' };
  const cents = (v) => Math.round(v * 100) / 100;
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  /** y/m may overflow (m = 12 → next January); the day is clamped to the month's length. */
  const dateOf = (y, m, d) => {
    const first = new Date(y, m, 1), Y = first.getFullYear(), M = first.getMonth();
    return isoDate(new Date(Y, M, Math.min(d, daysIn(Y, M))));
  };
  const shortDay = (d) => fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' });

  function ccSettings() {
    if (!state.cash) {
      state.cash = {
        items: [
          { id: uid(), name: 'Apple Card payment', type: 'card', amount: null, day: 30, match: 'apple credit card, applecard, apple card' },
          { id: uid(), name: 'Rocket Mortgage', type: 'auto', amount: 2370.27, day: 3, match: 'rocket mortgage' },
          { id: uid(), name: 'Allstate', type: 'auto', amount: 188.40, day: 23, match: 'allstate' },
          { id: uid(), name: 'Car payment to grandma', type: 'check', amount: 150, day: 5, match: '' },
          { id: uid(), name: "Phone bill to Tabitha's mom", type: 'check', amount: 128.91, day: 9, match: '' },
        ],
        paycheck: { amount: 2963.60, next: '2026-12-04', every: 14 },
        cycleStartDay: 10,
        cushion: 0,
        checkingId: null,   // which account is "main checking" ('none' = type the balance in)
        fromId: null,       // where transfers come from
        balance: null,      // { value, date } a typed-in checking balance
        amounts: {},        // { [cycle]: { [itemId]: amount } } for amounts that vary (Apple Card)
        cleared: {},        // { [cycle]: { [itemId]: { by: 'you' | 'plaid', date, name, amount, pending, skip } } }
        lastPay: {},        // { [itemId]: { amount, date, name } } latest matching payment seen in checking
        txAt: 0,
        extras: [],         // one-off or monthly bills and income on top of the regular bills
        v: 3,
      };
    }
    migrateCash(state.cash);
    return state.cash;
  }

  /** Next payday strictly after today, stepping forward from the date you entered. */
  function nextPayday(t = today()) {
    const p = ccSettings().paycheck;
    let d = p.next;
    while (d <= t) d = addDays(d, p.every || 14);
    return d;
  }

  /** A cycle runs from the start day to the day before it next month (e.g. Nov 10 – Dec 9). */
  function cashCycle(t = today()) {
    const sd = Math.min(Math.max(Math.round(+ccSettings().cycleStartDay) || 1, 1), 28);
    const d = parseDate(t);
    const start = dateOf(d.getFullYear(), d.getMonth() - (d.getDate() < sd ? 1 : 0), sd);
    const s = parseDate(start), y = s.getFullYear(), m = s.getMonth();
    return { key: start, start, end: addDays(dateOf(y, m + 1, sd), -1), y, m, sd };
  }
  const dueDate = (cyc, day) => (day >= cyc.sd ? dateOf(cyc.y, cyc.m, day) : dateOf(cyc.y, cyc.m + 1, day));

  function checkingAccount() {
    const cc = ccSettings();
    if (cc.checkingId === 'none') return null;
    let a = state.accounts.find((x) => x.id === cc.checkingId);
    if (!a) {
      // personal checking — never the business account
      const personal = (x) => x.type === 'checking' && x.id !== state.biz?.accountId && !/business/i.test(x.name);
      a = state.accounts.find((x) => personal(x) && x.plaid) || state.accounts.find(personal) || null;
      cc.checkingId = a ? a.id : null;
    }
    return a;
  }

  /** Typed-in balance wins for the day it was typed; otherwise Plaid's available balance, then the latest balance. */
  function checkingBalance() {
    const cc = ccSettings(), a = checkingAccount();
    if (cc.balance && (cc.balance.date === today() || !a)) return { value: cc.balance.value, source: 'typed' };
    if (a) {
      if (a.plaid?.available != null && isFinite(a.plaid.available)) return { value: a.plaid.available, source: 'plaid', account: a };
      const l = latest(a);
      if (l) return { value: l.balance, source: 'app', account: a };
    }
    return null;
  }

  function itemAmount(it, cyc) {
    const cc = ccSettings();
    if (it.type !== 'card') return { value: +it.amount || 0, kind: 'fixed' };
    const entered = cc.amounts[cyc.key]?.[it.id];
    if (entered != null) return { value: entered, kind: 'entered' };
    const lp = cc.lastPay[it.id];
    if (lp) return { value: lp.amount, kind: 'estimate', label: `Estimate - update from Wallet · last payment ${fmtDate(lp.date, { month: 'short', day: 'numeric' })}` };
    const prev = Object.keys(cc.amounts).filter((k) => k < cyc.key).sort().reverse().map((k) => cc.amounts[k][it.id]).find((v) => v != null);
    if (prev != null) return { value: prev, kind: 'estimate', label: "Estimate - update from Wallet · last month's amount" };
    return { value: 0, kind: 'missing', label: "Enter this month's amount from Wallet" };
  }

  // ---- The question this answers: how much has to be in checking at the end of the month to cover the
  // credit card payment and the bills that come out right after it, counting paychecks that arrive first?
  // A "month" is the bill window named after the month it starts in (start day 10 by default), so
  // December = Dec 10 – Jan 9: Allstate Dec 23, Apple Card Dec 30, then Rocket Mortgage Jan 3, checks Jan 5 and 9.
  // Everything is laid out day by day from today's checking balance, so paychecks are counted on the day
  // they land, and bills still to come out from the month before are counted too.

  /** Older versions kept "Additional income" on its own; it's now part of Extras (one-off or monthly bills and income). */
  function migrateCash(cc) {
    if (cc.v >= 3) return;
    const amts = cc.incAmts || {};
    cc.extras ||= [];
    for (const x of cc.income || []) {
      const once = x.when === 'once';
      let amount = +x.amount || 0;
      if (once) {
        // an amount typed on the old screen replaces the usual one; "received" marks are kept under 'once'
        for (const k of Object.keys(amts).sort((a, b) => (a === 'once') - (b === 'once'))) if (amts[k]?.[x.id] != null) amount = amts[k][x.id];
        for (const k of Object.keys(cc.cleared)) {
          const c = cc.cleared[k]?.[x.id];
          if (k !== 'once' && c != null) { (cc.cleared.once ||= {})[x.id] ??= c; delete cc.cleared[k][x.id]; }
        }
      }
      cc.extras.push({ id: x.id, kind: 'in', name: x.name, amount, when: once ? 'once' : 'monthly', date: once ? x.date : null, day: once ? null : (+x.day || 1), match: x.match || '' });
    }
    delete cc.income; delete cc.incAmts; delete cc.incV;
    cc.v = 3;
    save();
  }

  const shortD = (d) => fmtDate(d, { month: 'short', day: 'numeric' });
  /** The month to show first: the one that starts in this calendar month (on Dec 5 that's Dec 10 – Jan 9). */
  function defaultWin(t = today()) {
    const d = parseDate(t);
    return cashCycle(dateOf(d.getFullYear(), d.getMonth(), cashCycle(t).sd));
  }
  const winName = (w) => fmtDate(w.start, { month: 'long' });
  const winRange = (w) => `${shortD(w.start)} – ${shortD(w.end)}`;

  /** Dates for something on a given day of every month, from–to inclusive (the 31st means the last day). */
  function monthlyDates(day, from, to) {
    const out = [], f = parseDate(from);
    for (let i = 0; i < 400; i++) {
      const d = dateOf(f.getFullYear(), f.getMonth() + i, +day || 1);
      if (d > to) break;
      if (d >= from) out.push(d);
    }
    return out;
  }
  /** Paydays after today, up to and including `to`. */
  function paydays(to, t = today()) {
    const out = [], every = ccSettings().paycheck.every || 14;
    for (let d = nextPayday(t); d <= to; d = addDays(d, every)) out.push(d);
    return out;
  }
  /** Where a paid/received mark is kept: the month window that date falls in (one-time extras: 'once'). */
  const occKey = (x, date) => (x.when === 'once' ? 'once' : cashCycle(date).key);
  const markOf = (key, id) => { const c = ccSettings().cleared[key]?.[id]; return c && !c.skip ? c : null; };

  function cashPlan(win = defaultWin()) {
    const cc = ccSettings(), t = today(), from = cashCycle(t).start, to = win.end, events = [];
    const checksFrom = cashCycle(addDays(from, -1)).start; // a paper check from last month may not be cashed yet
    const add = (e) => {
      e.done = markOf(e.key, e.id);
      e.late = !e.done && e.date < t;
      e.when = e.late ? t : e.date;   // a bill that's overdue and hasn't come out is counted today
      // Income whose date has passed isn't counted: if it came in, it's already in the balance.
      e.missed = e.late && e.dir > 0;
      e.counted = !e.done && !e.missed;
      e.inWin = e.date >= win.start;
      events.push(e);
    };
    for (const it of cc.items) {
      for (const d of monthlyDates(it.day, it.type === 'check' ? checksFrom : from, to)) add({ src: 'bill', id: it.id, it, date: d, key: cashCycle(d).key, dir: -1, amt: itemAmount(it, cashCycle(d)) });
    }
    for (const x of cc.extras) {
      const dates = x.when === 'once' ? (x.date && x.date >= from && x.date <= to ? [x.date] : []) : monthlyDates(x.day, from, to);
      for (const d of dates) add({ src: 'extra', id: x.id, it: x, date: d, key: occKey(x, d), dir: x.kind === 'in' ? 1 : -1, amt: { value: +x.amount || 0, kind: 'fixed' } });
    }
    for (const d of paydays(to, t)) events.push({ src: 'pay', id: 'pay', date: d, when: d, dir: 1, amt: { value: +cc.paycheck.amount || 0, kind: 'fixed' }, counted: true, inWin: d >= win.start });
    // by day; money in before money out on the same day
    const order = (a, b) => (a.when < b.when ? -1 : a.when > b.when ? 1 : (b.dir - a.dir) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    events.sort(order);
    const counted = events.filter((e) => e.counted);
    const cushion = Math.max(0, +cc.cushion || 0);
    // "End of the month" = the credit card payment in this window (else the month's last day)
    const card = events.find((e) => e.src === 'bill' && e.it.type === 'card' && e.inWin);
    const endDate = card ? card.date : dateOf(parseDate(win.start).getFullYear(), parseDate(win.start).getMonth(), 31);
    const T = endDate < t ? t : endDate;
    const missing = counted.filter((e) => e.src === 'bill' && e.amt.kind === 'missing' && !e.late); // past ones: mark paid instead
    const plan = { cc, win, t, events, counted, cushion, card, endDate, T, missing, bal: checkingBalance() };
    if (!plan.bal) return plan;

    let run = cents(plan.bal.value), min = run, minDate = t, shortDate = run < cushion ? t : null, acc = 0, need = 0;
    for (const e of counted) {
      run = cents(run + e.dir * e.amt.value); e.bal = run;
      if (run < min) { min = run; minDate = e.when; }
      if (shortDate == null && run < cushion) shortDate = e.when;
      if (e.when >= T) { acc = cents(acc - e.dir * e.amt.value); if (acc > need) need = acc; }
    }
    const balBefore = (d) => cents(plan.bal.value + counted.filter((e) => e.when < d).reduce((s, e) => s + e.dir * e.amt.value, 0));
    const sum = (f) => counted.filter(f).reduce((s, e) => s + e.amt.value, 0);
    return Object.assign(plan, {
      start: cents(plan.bal.value), end: run, min, minDate, shortDate,
      need: cents(need + cushion),     // what has to be in checking on T to get through the window
      atT: balBefore(T),               // what checking should have on T before that day's money moves
      margin: cents(balBefore(T) - need - cushion), // the headline: below 0 = short by that much
      winStart: balBefore(win.start),
      transfer: min < cushion ? cents(cushion - min) : 0,
      spare: min >= cushion ? cents(min - cushion) : 0,
      totals: {
        pay: cents(sum((e) => e.src === 'pay')), payN: counted.filter((e) => e.src === 'pay').length,
        bills: cents(sum((e) => e.src === 'bill')), billN: counted.filter((e) => e.src === 'bill').length,
        xin: cents(sum((e) => e.src === 'extra' && e.dir > 0)), xinN: counted.filter((e) => e.src === 'extra' && e.dir > 0).length,
        xout: cents(sum((e) => e.src === 'extra' && e.dir < 0)), xoutN: counted.filter((e) => e.src === 'extra' && e.dir < 0).length,
      },
    });
  }

  // ---- Plaid transactions: mark bills paid, and estimate the Apple Card payment
  const matchWords = (it) => String(it.match || '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean);
  function txMatches(it, tx) {
    if (!(tx.amount > 0)) return false; // money leaving checking only
    const text = `${tx.name} ${tx.merchant_name}`.toLowerCase();
    if (it.type === 'check') return /\bcheck\b/.test(text) && Math.abs(tx.amount - (+it.amount || 0)) < 0.005;
    return matchWords(it).some((w) => text.includes(w));
  }
  function applyCashTx(txs) {
    const cc = ccSettings(), cyc = cashCycle(), t = today();
    // A payment counts for the bill date it's nearest after (from 10 days early to 25 days late, which
    // covers a paper check cashed a few weeks on), and each payment is used once. Automatic matches in
    // this range are worked out again from the transactions each time; your own marks are kept, and a
    // payment you said was something else (Undo) isn't used again.
    const txKey = (x) => `${x.date}|${Math.abs(x.amount)}|${x.name}`;
    const used = new Set();
    for (const k of Object.keys(cc.cleared)) for (const c of Object.values(cc.cleared[k] || {})) if (c?.skip) used.add(txKey(c));
    const checksFrom = cashCycle(addDays(cyc.start, -1)).start;
    for (const it of cc.items) {
      const hits = txs.filter((tx) => txMatches(it, tx));
      if (it.type === 'card') {
        const newest = [...hits].sort((a, b) => (a.date < b.date ? 1 : -1));
        const last = newest.find((h) => !h.pending) || newest[0];
        if (last) cc.lastPay[it.id] = { amount: last.amount, date: last.date, name: last.name };
      }
      hits.sort((a, b) => (a.date < b.date ? -1 : 1));
      for (const d of monthlyDates(it.day, it.type === 'check' ? checksFrom : cyc.start, addDays(t, 10))) {
        const cl = (cc.cleared[cashCycle(d).key] ||= {});
        if (cl[it.id] && (cl[it.id].by !== 'plaid' || cl[it.id].skip)) continue;
        delete cl[it.id];
        const lo = addDays(d, -10), hi = addDays(d, 25);
        const hit = hits.find((h) => h.date >= lo && h.date <= hi && h.date <= t && !used.has(txKey(h)));
        if (hit) { used.add(txKey(hit)); cl[it.id] = { by: 'plaid', date: hit.date, name: hit.name, amount: hit.amount, pending: hit.pending }; }
      }
    }
    // extras: money in (or out) whose name has one of the match words, from a week before its date
    const soon = addDays(t, 7);
    for (const x of cc.extras) {
      const words = matchWords(x);
      if (!words.length) continue;
      const dates = x.when === 'once' ? (x.date && x.date <= soon ? [x.date] : []) : monthlyDates(x.day, cyc.start, soon);
      for (const d of dates) {
        const xcl = (cc.cleared[occKey(x, d)] ||= {});
        if (xcl[x.id]) continue;
        const from = addDays(d, -7);
        const hit = txs.filter((tx) => (x.kind === 'in' ? tx.amount < 0 : tx.amount > 0) && tx.date >= from && tx.date <= t
          && words.some((w) => `${tx.name} ${tx.merchant_name}`.toLowerCase().includes(w)))
          .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
        if (hit) xcl[x.id] = { by: 'plaid', date: hit.date, name: hit.name, amount: Math.abs(hit.amount), pending: hit.pending };
      }
    }
  }
  let ccLoading = false;
  /** Reads recent checking transactions through your Plaid server (at most every 10 minutes unless forced). */
  async function refreshCashTx({ force = false } = {}) {
    const cc = ccSettings(), a = checkingAccount();
    if (!plaidReady() || !a?.plaid || ccLoading) return 'skip';
    if (!force && Date.now() - (cc.txAt || 0) < 10 * 60 * 1000) return 'fresh';
    const item = state.plaid.items.find((i) => i.id === a.plaid.itemId);
    if (!item) return 'skip';
    ccLoading = true;
    try {
      const { transactions } = await plaidApi('/transactions', { item: item.enc, days: 75, account_id: a.plaid.accountId });
      applyCashTx(transactions || []);
      cc.txAt = Date.now(); cc.txError = null;
      save();
      return 'ok';
    } catch (e) {
      cc.txError = e.message; save();
      return 'error';
    } finally { ccLoading = false; }
  }

  // ---- the answer (home card and full screen)
  function needLine(p) {
    const after = p.counted.filter((e) => e.when >= p.T);
    const outs = after.filter((e) => e.dir < 0).map((e) => esc(e.it.name));
    const ins = after.filter((e) => e.dir > 0);
    if (!outs.length) return `Nothing left to pay through ${shortD(p.win.end)}.`;
    const names = outs.length <= 3 ? outs.join(', ') : `${outs.slice(0, 2).join(', ')} + ${outs.length - 2} more`;
    const inText = !ins.length ? ''
      : ins.length === 1 ? ` · counts the ${shortD(ins[0].date)} ${ins[0].src === 'pay' ? 'paycheck' : esc(ins[0].it.name)}`
      : ` · counts ${ins.length} deposits`;
    return `${names} through ${shortD(p.win.end)}${inText}`;
  }
  function warnHTML(p) {
    const w = [];
    for (const e of p.missing) w.push(`⚠︎ Enter ${winName(cashCycle(e.key))}'s ${esc(e.it.name.replace(/ payment$/i, ''))} amount from Wallet — counted as $0 for now`);
    return w.map((x) => `<div class="cc-warn">${x}</div>`).join('');
  }
  /** Where the answer is measured: the card payment (or the month's end), in words. */
  function pointText(p) {
    const c = p.card, name = c ? esc(c.it.name.replace(/ payment$/i, '')) : '';
    if (c?.done) return `${name} paid ✓ · what's left through ${shortD(p.win.end)}`;
    if (c?.late) return `At the ${name} payment · due ${shortD(c.date)}, not marked paid yet`;
    if (c) return `At the ${name} payment · ${shortDay(c.date)}`;
    return `At the end of ${winName(p.win)} · ${shortDay(p.T)}`;
  }
  /** The headline: margin (or how much you're short) when the card payment comes out, still covering the
   *  bills after it that the paychecks don't. Margin = checking that day − what's needed that day. */
  function answerHTML(p) {
    const now = p.T === p.t, margin = p.margin, short = margin < 0 || p.transfer > 0;
    const early = p.transfer > 0 && p.shortDate < p.T;
    const c = p.card, cardDue = c && c.counted;
    const rest = cents(p.need - p.cushion - (cardDue ? c.amt.value : 0));
    const line = (label, v) => `<div class="cc-ans-row"><span>${label}</span><b>${v}</b></div>`;
    let lines = line(now ? 'Checking now' : `Checking on ${shortD(p.T)} <small>(estimate)</small>`, signedMoney(p.atT));
    if (cardDue && rest >= 0) {
      const tag = c.amt.kind === 'estimate' ? ' <small>(estimate)</small>' : c.amt.kind === 'missing' ? ' <small>(not entered)</small>' : '';
      lines += line(`− ${esc(c.it.name)}${tag}`, `−${money(c.amt.value)}`);
      if (rest > 0) lines += line(`− Bills through ${shortD(p.win.end)} the paychecks don't cover`, `−${money(rest)}`);
    } else if (p.need - p.cushion > 0) lines += line(`− Bills through ${shortD(p.win.end)} <small>(after paychecks)</small>`, `−${money(cents(p.need - p.cushion))}`);
    if (p.cushion) lines += line('− Your cushion', `−${money(p.cushion)}`);
    return `<div class="cc-answer ${short ? 'short' : 'ok'}">
      <div class="cc-k">${winName(p.win)} · ${winRange(p.win)}</div>
      <div class="cc-v">${pointText(p)}</div>
      <div class="cc-big ${margin < 0 ? 'neg' : 'pos'}"><span>${margin < 0 ? 'Short' : 'Margin'}</span><b>${money(Math.abs(margin))}</b></div>
      <div class="cc-lines">${lines}</div>
      <div class="cc-result ${short ? 'short' : 'ok'}">${early
        ? `⚠︎ Checking runs short on ${shortD(p.shortDate)}, before this — transfer ${money(p.transfer)} by then`
        : margin < 0 ? `⚠︎ Transfer ${money(p.transfer)} by ${shortD(p.shortDate)}`
        : '✓ Covered · no transfer needed'}</div>
      <div class="cc-s">${needLine(p)}</div>
    </div>`;
  }
  function renderCashMini() {
    const p = cashPlan();
    const box = $('#ccMini');
    if (!p.bal) {
      box.innerHTML = '<p class="hint">Pick your checking account or type its balance to see how much you need at the end of the month.</p>';
      $('#sum-cash').textContent = 'Set up';
      return;
    }
    box.innerHTML = warnHTML(p) + answerHTML(p);
    const m = fmtDate(p.win.start, { month: 'short' });
    $('#sum-cash').textContent = p.missing.length ? `${m}: enter ${p.missing[0].it.name.replace(/ payment$/i, '')} amount`
      : p.transfer && p.shortDate < p.T ? `${m}: transfer ${money(p.transfer)}`
      : p.margin < 0 ? `${m}: short ${money(-p.margin)}` : p.card ? `${m}: margin ${money(p.margin)}`
      : p.transfer ? `${m}: transfer ${money(p.transfer)}` : `${m}: covered`;
  }

  // ---- the full screen
  let ccView = null; // start date of the month on screen; resets when the app restarts
  function rowHTML(e) {
    const d = parseDate(e.date);
    const isPay = e.src === 'pay', isCard = e.src === 'bill' && e.it.type === 'card', inc = e.dir > 0;
    const name = isPay ? 'Paycheck' : esc(e.it.name);
    const chip = isPay ? '' : e.src === 'extra'
      ? `<span class="cc-type extra ${inc ? 'in' : 'out'}">Extra ${inc ? 'income' : 'bill'}</span>`
      : `<span class="cc-type ${e.it.type}">${CC_TYPES[e.it.type] || ''}</span>`;
    const amount = isCard && !e.done
      ? `<div class="money-input sm"><input data-camt="${e.id}" data-key="${e.key}" inputmode="decimal" placeholder="0.00" value="${e.amt.kind === 'entered' ? e.amt.value.toFixed(2) : ''}" aria-label="${name} amount for ${winName(cashCycle(e.key))}"/></div>`
      : `<div class="cc-amt ${inc ? 'up' : ''}">${inc ? '+' : '−'}${money(e.amt.value)}</div>`;
    const by = e.done
      ? (e.done.by === 'plaid'
        ? `✓ Matched “${esc(e.done.name)}” ${money(e.done.amount)} on ${shortD(e.done.date)}${e.done.pending ? ' (pending)' : ''} — tap Undo if that was something else`
        : `✓ You marked this ${inc ? 'received' : 'paid'}`)
      : '';
    const status = e.done ? `<span class="cc-status ok">${inc ? 'Received' : 'Paid'} · not counted</span>`
      : e.missed ? '<span class="cc-status">Date passed · not counted — if it came in, it’s already in your balance</span>'
      : e.late && e.it.type === 'check' ? '<span class="cc-status warn">Not cashed yet · counted today — mark paid once it is</span>'
      : e.late ? '<span class="cc-status warn">Date passed · counted today — mark paid if it already came out</span>'
      : e.src === 'bill' && e.it.type === 'check' ? '<span class="cc-status check">Counted on this date · mark paid once it’s cashed</span>'
      : isPay ? `<span class="cc-status">${fmtDate(e.date, { weekday: 'long' })}</span>` : '';
    return `<div class="cc-row ${isPay ? 'pay' : ''} ${e.done || e.missed ? 'cleared' : ''} ${e.late && !e.missed ? 'late' : ''}">
      <div class="cc-row-top">
        <div class="cc-date"><b>${d.getDate()}</b><small>${fmtDate(e.date, { month: 'short' })}</small></div>
        ${e.src === 'extra' ? `<button class="cc-name cc-edit" data-xedit="${e.id}">${name}${chip}</button>` : `<div class="cc-name">${name}${chip}</div>`}
        ${amount}
      </div>
      ${isCard && !e.done && e.amt.kind !== 'entered' ? `<div class="cc-est ${e.amt.kind}">${esc(e.amt.label)}${e.amt.kind === 'estimate' ? ` · using ${money(e.amt.value)}` : ''}</div>` : ''}
      <div class="cc-row-sub">${status || '<span></span>'}${e.counted ? `<span class="cc-run">Checking after: <b class="${e.bal < 0 ? 'down' : ''}">${signedMoney(e.bal)}</b></span>` : ''}</div>
      ${by ? `<div class="cc-by">${by}</div>` : ''}
      ${isPay || e.missed ? '' : `<button class="cc-clear ${e.done ? 'undo' : ''}" data-clear="${e.id}" data-key="${e.key}">${e.done ? 'Undo' : inc ? 'Mark received' : 'Mark paid'}</button>`}
    </div>`;
  }
  function dayRowsHTML(p) {
    // before the month starts: what's still to come out, plus anything due from today on that's already
    // marked paid (so it can be undone). Older paid bills from last month stay out of the way.
    const before = p.events.filter((e) => !e.inWin && (e.counted || e.date >= p.t));
    const left = before.filter((e) => e.counted).length;
    const inWin = p.events.filter((e) => e.inWin);
    let html = '';
    if (before.length) {
      html += `<details class="cc-before" ${before.length <= 3 ? 'open' : ''}><summary><span>Before ${shortD(p.win.start)} · ${left ? `${left} still to come` : 'all done'}</span><span class="cc-run">${shortD(p.win.start)}: <b>${signedMoney(p.winStart)}</b></span></summary>
        <div class="cc-rows">${before.map(rowHTML).join('')}</div></details>`;
    }
    html += inWin.length ? inWin.map(rowHTML).join('') : '<p class="hint">No bills in this month yet. Add them under “Bills & paycheck”.</p>';
    return html;
  }

  /** Add or edit an extra: a one-off (or monthly) bill or income that isn't one of the regular bills. */
  function extraSheet(id, kind = 'out') {
    const cc = ccSettings();
    const editing = cc.extras.find((x) => x.id === id);
    const w = cashCycle(ccView || defaultWin().key), t = today();
    const it = editing ? { ...editing } : { kind, name: '', amount: '', when: 'once', day: 15, date: w.start > t ? w.start : t, match: '' };
    const what = () => (pick.kind === 'in' ? 'income' : 'bill');
    const pick = { kind: it.kind, when: it.when };
    openSheet(`
      <button class="back-btn" id="xBack">‹ Cash check</button>
      <h3 id="xTitle"></h3>
      <div class="field"><label>Type</label><div class="chips seg" data-seg="kind"><button type="button" data-v="out" class="${it.kind === 'out' ? 'active' : ''}">Bill (money out)</button><button type="button" data-v="in" class="${it.kind === 'in' ? 'active' : ''}">Income (money in)</button></div></div>
      <div class="field"><label for="xName">Name</label><input id="xName" value="${esc(it.name)}" placeholder="e.g. Car repair, Venmo from roommate" autocomplete="off"/></div>
      <div class="field"><label for="xAmt">Amount</label><div class="money-input"><input id="xAmt" inputmode="decimal" placeholder="0.00" value="${it.amount !== '' && it.amount != null ? it.amount : ''}"/></div></div>
      <div class="field"><label>When</label><div class="chips seg" data-seg="when"><button type="button" data-v="once" class="${it.when === 'once' ? 'active' : ''}">One time</button><button type="button" data-v="monthly" class="${it.when === 'monthly' ? 'active' : ''}">Every month</button></div></div>
      <div class="field" id="xDateF"><label for="xDate">Date</label><input id="xDate" type="date" value="${it.date || ''}"/></div>
      <div class="field" id="xDayF"><label for="xDay">Day of the month</label><input id="xDay" type="number" inputmode="numeric" min="1" max="31" value="${it.day || 15}"/></div>
      <div class="field"><label for="xMatch">Match in checking transactions <span class="muted">(optional)</span></label><input id="xMatch" value="${esc(it.match || '')}" placeholder="e.g. venmo, zelle" autocapitalize="off" autocomplete="off"/>
        <p class="hint">With Plaid, a transaction whose name has one of these words marks it done. Separate options with commas.</p></div>
      <button class="primary-btn" id="xSave"></button>
      ${editing ? '<button class="danger-btn" id="xDel">Delete</button>' : ''}
    `, (root) => {
      const sync = () => {
        $('#xDateF', root).hidden = pick.when !== 'once'; $('#xDayF', root).hidden = pick.when !== 'monthly';
        $('#xTitle', root).textContent = `${editing ? 'Edit' : 'Add'} extra ${what()}`;
        $('#xSave', root).textContent = editing ? 'Save changes' : `Add ${what()}`;
      };
      root.querySelectorAll('[data-seg]').forEach((g) => (g.onclick = (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        pick[g.dataset.seg] = b.dataset.v;
        g.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('active', x === b));
        sync();
      }));
      sync();
      $('#xBack', root).onclick = () => cashSheet();
      if (!editing) setTimeout(() => $('#xName', root).focus(), 350);
      $('#xSave', root).onclick = () => {
        const name = $('#xName', root).value.trim(), amount = parseMoney($('#xAmt', root).value);
        const day = Math.round(+$('#xDay', root).value), date = $('#xDate', root).value;
        if (!name) return toast('Give it a name');
        if (!isFinite(amount) || amount <= 0) return toast('Enter the amount');
        if (pick.when === 'monthly' && !(day >= 1 && day <= 31)) return toast('Pick a day from 1 to 31');
        if (pick.when === 'once' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('Pick the date');
        const fields = { kind: pick.kind, name, amount, when: pick.when, day: pick.when === 'monthly' ? day : null, date: pick.when === 'once' ? date : null, match: $('#xMatch', root).value.trim() };
        if (editing) Object.assign(editing, fields); else cc.extras.push({ id: uid(), ...fields });
        // a one-time extra dated in a later month: show that month
        if (fields.when === 'once' && date > cashCycle(ccView).end) ccView = cashCycle(date).key;
        save(); render(); cashSheet(); toast(editing ? 'Saved' : `${what() === 'income' ? 'Income' : 'Bill'} added`);
      };
      if (editing) $('#xDel', root).onclick = () => {
        if (!confirm(`Delete “${editing.name}”?`)) return;
        cc.extras = cc.extras.filter((x) => x !== editing);
        save(); render(); cashSheet();
      };
    });
  }

  function cashSheet(view = ccView) {
    const cc = ccSettings();
    checkingAccount();
    const first = cashCycle().key;
    ccView = view && view >= first ? cashCycle(view).key : defaultWin().key;
    const assets = state.accounts.filter((a) => !isLiab(a));
    openSheet(`
      <div class="cc-title"><h3>Monthly Cash Check</h3><button class="chip-btn alt" id="ccEdit">Bills &amp; paycheck</button></div>
      <div class="cc-month"><button class="cc-mbtn" id="ccPrev" aria-label="Previous month">‹</button><div class="cc-mname" id="ccMonth"></div><button class="cc-mbtn" id="ccNext" aria-label="Next month">›</button></div>
      <div id="ccWarn"></div>
      <div id="ccAnswer"></div>
      <div class="cc-block">
        <div class="field"><label for="ccAcct">Checking account</label>
          <select id="ccAcct">${assets.map((a) => `<option value="${a.id}">${esc(a.name)}${a.plaid?.mask ? ` ••${esc(a.plaid.mask)}` : ''}</option>`).join('')}<option value="none">None — I'll type the balance</option></select></div>
        <div class="field"><label for="ccBal">Available balance today</label>
          <div class="money-input"><input id="ccBal" inputmode="decimal" autocomplete="off"/></div>
          <p class="hint" id="ccBalHint"></p></div>
      </div>
      <h2 class="cc-h">Day by day</h2>
      <p class="hint" id="ccDayHint"></p>
      <div class="cc-rows" id="ccRows"></div>
      <div class="cc-add"><button class="ghost-btn" data-add="out">+ Extra bill</button><button class="ghost-btn" data-add="in">+ Extra income</button></div>
      <h2 class="cc-h">Transfer</h2>
      <div class="cc-block">
        <div class="field"><label for="ccCushion">Cushion (optional)</label>
          <div class="money-input"><input id="ccCushion" inputmode="decimal" placeholder="0" value="${cc.cushion ? cc.cushion : ''}"/></div>
          <p class="hint">The least you want checking to ever drop to. It's added to what you need.</p></div>
        <div class="field"><label for="ccFrom">Transfer from</label><select id="ccFrom"></select></div>
        <div class="cc-after" id="ccAfter"></div>
      </div>
      <h2 class="cc-h">How it adds up</h2>
      <div class="cc-math" id="ccMath"></div>
      <p class="hint" id="ccTx"></p>
    `, (root) => {
      const r0 = cashPlan(cashCycle(ccView));
      $('#ccAcct', root).value = cc.checkingId === 'none' || !checkingAccount() ? 'none' : cc.checkingId;
      const fill = (rows = true) => updateCash(root, rows);
      $('#ccPrev', root).onclick = () => { const p = cashCycle(addDays(ccView, -1)).key; if (p >= cashCycle().key) { ccView = p; fill(); } };
      $('#ccNext', root).onclick = () => { ccView = cashCycle(addDays(cashCycle(ccView).end, 1)).key; fill(); };
      $('#ccAcct', root).onchange = (e) => {
        cc.checkingId = e.target.value; cc.balance = null; save();
        fill(); render();
        refreshCashTx({ force: true }).then((x) => { if (x === 'ok') { fill(); render(); } });
      };
      $('#ccBal', root).oninput = (e) => {
        const v = parseMoney(e.target.value);
        cc.balance = e.target.value.trim() && isFinite(v) ? { value: v, date: today() } : null;
        save(); fill(false); render();
      };
      $('#ccCushion', root).oninput = (e) => {
        const v = parseMoney(e.target.value); cc.cushion = isFinite(v) ? Math.max(0, v) : 0;
        save(); fill(false); render();
      };
      $('#ccFrom', root).onchange = (e) => { cc.fromId = e.target.value; save(); fill(false); };
      $('#ccEdit', root).onclick = cashEditSheet;
      root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => extraSheet(null, b.dataset.add)));
      const rowsEl = $('#ccRows', root);
      rowsEl.addEventListener('input', (e) => {
        const inp = e.target.closest('[data-camt]'); if (!inp) return;
        const key = inp.dataset.key, v = parseMoney(inp.value);
        cc.amounts[key] ||= {};
        if (inp.value.trim() && isFinite(v)) cc.amounts[key][inp.dataset.camt] = v; else delete cc.amounts[key][inp.dataset.camt];
        save(); fill(false); render();
      });
      // When you leave the amount box, wait for the tap that moved you away to finish before redrawing the
      // rows. Redrawing at once would move or replace the button being tapped, and the tap would be lost.
      rowsEl.addEventListener('change', (e) => {
        if (!e.target.closest('[data-camt]')) return;
        setTimeout(() => { if (rowsEl.isConnected && !rowsEl.contains(document.activeElement)) fill(); }, 400);
      });
      rowsEl.addEventListener('click', (e) => {
        const ed = e.target.closest('[data-xedit]'); if (ed) return extraSheet(ed.dataset.xedit);
        const b = e.target.closest('[data-clear]'); if (!b) return;
        const key = b.dataset.key, id = b.dataset.clear;
        const cl = (cc.cleared[key] ||= {}), c = cl[id];
        if (c && !c.skip) { if (c.by === 'plaid') cl[id] = { ...c, skip: true }; else delete cl[id]; } // skip: don't re-match it
        else cl[id] = { by: 'you', date: today() };
        save(); fill(); render();
      });
      fill();
      if (r0.bal?.source !== 'typed') $('#ccBal', root).value = r0.bal ? r0.bal.value.toFixed(2) : '';
      refreshCashTx().then((x) => { if (x === 'ok' || x === 'error') { fill(); render(); } });
    });
  }

  function updateCash(root, rows = true) {
    const cc = ccSettings(), w = cashCycle(ccView), p = cashPlan(w);
    $('#ccMonth', root).innerHTML = `<b>${winName(w)} ${parseDate(w.start).getFullYear()}</b><small>${winRange(w)}</small>`;
    $('#ccPrev', root).disabled = cashCycle(addDays(w.start, -1)).key < cashCycle().key;
    const balEl = $('#ccBal', root);
    if (document.activeElement !== balEl && p.bal) balEl.value = p.bal.value.toFixed(2);
    const a = checkingAccount();
    $('#ccBalHint', root).innerHTML = !p.bal ? 'Type your checking available balance.'
      : p.bal.source === 'typed' ? (a ? `Typed in for today. <button class="link-inline" id="ccUseSync">Use ${esc(a.name)}'s synced balance</button>` : 'Typed in.')
      : p.bal.source === 'plaid' ? `Available balance from Plaid · updated ${ago(a.plaid.syncedAt || state.plaid.lastSync)}`
      : `Latest balance saved for ${esc(a.name)}`;
    const useSync = $('#ccUseSync', root);
    if (useSync) useSync.onclick = () => { cc.balance = null; save(); updateCash(root); render(); };

    $('#ccWarn', root).innerHTML = warnHTML(p);
    $('#ccAnswer', root).innerHTML = p.bal ? answerHTML(p) : '<p class="hint">Enter a balance to see the answer.</p>';
    $('#ccDayHint', root).innerHTML = `Starts from checking today and counts each paycheck (${money(cc.paycheck.amount)}, next ${shortDay(nextPayday())}) on the day it lands. Mark things paid once they've come out.`;
    if (rows) $('#ccRows', root).innerHTML = p.bal ? dayRowsHTML(p) : '';

    // transfer source
    const from = $('#ccFrom', root);
    const others = state.accounts.filter((x) => !isLiab(x) && x.id !== a?.id);
    if (!cc.fromId || !others.some((x) => x.id === cc.fromId)) cc.fromId = (others.find((x) => x.type === 'savings') || others[0])?.id || null;
    if (from.options.length !== others.length || [...from.options].some((o, i) => o.value !== others[i]?.id)) {
      from.innerHTML = others.length ? others.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('') : '<option value="">No other accounts</option>';
    }
    if (cc.fromId) from.value = cc.fromId;
    const src = others.find((x) => x.id === cc.fromId);
    const after = $('#ccAfter', root);
    if (!p.bal) after.innerHTML = '';
    else {
      const sb = src ? latest(src)?.balance ?? 0 : 0;
      after.innerHTML = p.transfer > 0
        ? `<div class="cc-after-row"><span>Move <b>${money(p.transfer)}</b> by ${shortD(p.shortDate)}</span>${src ? `<span>${esc(src.name)} ${money(sb)} → <b>${money(sb - p.transfer)}</b></span>` : ''}</div>`
        : `<div class="cc-after-row ok">No transfer needed for ${winName(w)}.${src ? ` ${esc(src.name)} stays at ${money(sb)}.` : ''}</div>`;
    }

    // the math
    const m = $('#ccMath', root);
    if (!p.bal) m.innerHTML = '';
    else {
      const li = (label, v, cls = '') => `<div class="cc-line ${cls}"><span>${label}</span><span>${v}</span></div>`;
      const n = (k) => (k ? ` <small>(${k})</small>` : '');
      const tt = p.totals;
      const paid = p.events.filter((e) => e.inWin && e.done).map((e) => `${esc(e.it.name)} (${shortD(e.date)})`);
      m.innerHTML = li('Checking today', money(p.start))
        + (tt.payN ? li(`+ Paychecks${n(tt.payN)}`, `<span class="up">+${money(tt.pay)}</span>`) : '')
        + (tt.xinN ? li(`+ Extra income${n(tt.xinN)}`, `<span class="up">+${money(tt.xin)}</span>`) : '')
        + (tt.billN ? li(`− Bills still to come out${n(tt.billN)}`, `−${money(tt.bills)}`) : '')
        + (tt.xoutN ? li(`− Extra bills${n(tt.xoutN)}`, `−${money(tt.xout)}`) : '')
        + li(`= Checking on ${shortD(w.end)} <small>(estimate)</small>`, signedMoney(p.end), `total ${p.end < 0 ? 'down' : 'up'}`)
        + li(`Lowest point <small>${p.minDate === p.t ? 'today' : shortD(p.minDate)}</small>`, `<span class="${p.min < 0 ? 'down' : ''}">${signedMoney(p.min)}</span>`)
        + li(p.T === p.t ? 'Checking now' : `Checking on ${shortD(p.T)} <small>(estimate)</small>`, signedMoney(p.atT))
        + li(`− Needed ${p.T === p.t ? 'now' : 'then'} <small>(${p.card && !p.card.done ? esc(p.card.it.name.replace(/ payment$/i, '')) + ' + ' : ''}bills through ${shortD(w.end)}${p.cushion ? ' + cushion' : ''})</small>`, `−${money(p.need)}`)
        + li(`= ${p.margin < 0 ? 'Short' : 'Margin'}${p.card && !p.card.done ? ` at the ${esc(p.card.it.name.replace(/ payment$/i, ''))} payment` : ''}`, `<span class="${p.margin < 0 ? 'down' : 'up'}">${signedMoney(p.margin)}</span>`, 'total')
        + (paid.length ? `<div class="cc-skip">Already paid or received, so not counted: ${paid.join(', ')}</div>` : '');
    }

    const tx = $('#ccTx', root);
    tx.textContent = !plaidReady() || !a?.plaid
      ? 'Tip: link checking with Plaid and bills are marked paid automatically when the payment posts.'
      : cc.txError ? `Couldn't read checking transactions: ${cc.txError}`
      : cc.txAt ? `Checked ${a.name} transactions ${ago(cc.txAt)} — matching payments are marked paid automatically.` : 'Reading checking transactions…';
  }

  function cashEditSheet() {
    const cc = ccSettings();
    const itemHTML = (it) => `<div class="ce-item" data-id="${it.id}">
      <div class="ce-top"><input class="ce-name" data-f="name" value="${esc(it.name)}" aria-label="Bill name"/><button class="ce-del" data-del="${it.id}" aria-label="Delete">×</button></div>
      <div class="ce-grid">
        <div class="field"><label>Amount</label>${it.type === 'card'
          ? '<div class="ce-varies">Varies — enter it each month</div>'
          : `<div class="money-input"><input data-f="amount" inputmode="decimal" value="${it.amount ?? ''}"/></div>`}</div>
        <div class="field"><label>Day</label><input data-f="day" type="number" inputmode="numeric" min="1" max="31" value="${it.day}"/></div>
        <div class="field"><label>Type</label><select data-f="type">${Object.entries({ auto: 'Auto-draft', check: 'Paper check', card: 'Varies' }).map(([k, v]) => `<option value="${k}" ${k === it.type ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      </div>
      ${it.type === 'check'
        ? '<p class="hint">Matched automatically: a “Check …” transaction for exactly this amount.</p>'
        : `<div class="field"><label>Match in checking transactions</label><input data-f="match" value="${esc(it.match || '')}" placeholder="e.g. allstate" autocapitalize="off"/><p class="hint">Words to look for in the payment's name. Separate options with commas.</p></div>`}
    </div>`;
    openSheet(`
      <button class="back-btn" id="ceBack">‹ Cash check</button>
      <h3>Bills &amp; paycheck</h3>
      <div class="ce-list" id="ceList">${cc.items.map(itemHTML).join('')}</div>
      <button class="ghost-btn" id="ceAdd">+ Add a bill</button>
      <h2 class="cc-h">Paycheck</h2>
      <div class="cc-block">
        <div class="field"><label for="cePay">Amount</label><div class="money-input"><input id="cePay" inputmode="decimal" value="${cc.paycheck.amount}"/></div></div>
        <div class="field"><label for="ceNext">Next payday</label><input id="ceNext" type="date" value="${nextPayday()}"/></div>
        <div class="field"><label for="ceEvery">How often</label><select id="ceEvery"><option value="14">Every other week</option><option value="7">Every week</option></select></div>
      </div>
      <h2 class="cc-h">Month</h2>
      <div class="field"><label for="ceStart">Each month starts on day</label><input id="ceStart" type="number" inputmode="numeric" min="1" max="28" value="${cc.cycleStartDay}"/>
        <p class="hint">Right now ${winName(defaultWin())} runs ${winRange(defaultWin())}: the card payment at the end of the month plus the bills right after it. Pick the day after your last early-month bill (bills on the 3rd, 5th and 9th → the 10th).</p></div>
    `, (root) => {
      $('#ceEvery', root).value = String(cc.paycheck.every || 14);
      $('#ceBack', root).onclick = () => cashSheet();
      const list = $('#ceList', root);
      list.addEventListener('input', (e) => {
        const f = e.target.dataset.f; if (!f || f === 'type') return;
        const it = cc.items.find((x) => x.id === e.target.closest('.ce-item').dataset.id); if (!it) return;
        if (f === 'amount') { const v = parseMoney(e.target.value); it.amount = isFinite(v) ? v : 0; }
        else if (f === 'day') { const v = Math.round(+e.target.value); if (v >= 1 && v <= 31) it.day = v; }
        else it[f] = e.target.value;
        save(); render();
      });
      list.addEventListener('change', (e) => {
        if (e.target.dataset.f !== 'type') return;
        const it = cc.items.find((x) => x.id === e.target.closest('.ce-item').dataset.id); if (!it) return;
        it.type = e.target.value;
        if (it.type !== 'card' && it.amount == null) it.amount = 0;
        save(); render(); cashEditSheet();
      });
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-del]'); if (!b) return;
        const it = cc.items.find((x) => x.id === b.dataset.del);
        if (!it || !confirm(`Remove “${it.name}”?`)) return;
        cc.items = cc.items.filter((x) => x !== it); save(); render(); cashEditSheet();
      });
      $('#ceAdd', root).onclick = () => {
        cc.items.push({ id: uid(), name: 'New bill', type: 'auto', amount: 0, day: 1, match: '' });
        save(); cashEditSheet();
        setTimeout(() => { const last = [...document.querySelectorAll('.ce-name')].pop(); last?.focus(); last?.select(); }, 350);
      };
      $('#cePay', root).oninput = (e) => { const v = parseMoney(e.target.value); if (isFinite(v)) { cc.paycheck.amount = v; save(); } };
      $('#ceNext', root).onchange = (e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { cc.paycheck.next = e.target.value; save(); render(); } };
      $('#ceEvery', root).onchange = (e) => { cc.paycheck.every = +e.target.value; save(); render(); };
      $('#ceStart', root).oninput = (e) => { const v = Math.round(+e.target.value); if (v >= 1 && v <= 28) { cc.cycleStartDay = v; save(); render(); } };
    });
  }

  // ---------------------------------------------------------------- Goals: short / medium / long term costs
  // Two separate lists that work the same way: personal (state.budget) and business (state.bizGoals).
  // Each item costs something monthly, yearly or once, and belongs to a term. Check items off when
  // they're attained: one-time goals stay done; monthly items reset each month, yearly items each year.
  const BD_FREQ = { monthly: 'Monthly', annual: 'Yearly', once: 'One time' };
  const BD_TERM = {
    short: { label: 'Short term', hint: 'Within a year', color: '#00D4FF' },
    medium: { label: 'Medium term', hint: '1–3 years', color: '#7C5CFF' },
    long: { label: 'Long term', hint: '3+ years', color: '#FF4D9D' },
  };
  const GOALS = {
    budget: { id: 'bd', list: 'goals', add: 'Add a goal', edit: 'Edit goal', eg: 'Car insurance, Vacation, New roof',
      empty: "Add goals you're paying for or saving toward — like car insurance (yearly), a gym membership (monthly), or a vacation or new roof (one time). Check them off as you reach them." },
    bizGoals: { id: 'bg', list: 'business goals', add: 'Add a business goal', edit: 'Edit business goal', shortSum: true, // the longer title leaves less room when folded
      eg: 'New equipment, Business insurance',
      empty: 'Add goals your business is paying for or saving toward — like business insurance (yearly), software (monthly), or new equipment (one time). Check them off as you reach them.' },
  };
  const goalState = (g) => (state[g] ||= { items: [], filter: 'all' });
  const periodKey = (it) => (it.freq === 'monthly' ? today().slice(0, 7) : it.freq === 'annual' ? today().slice(0, 4) : null);
  const bdDone = (it) => (it.freq === 'once' ? !!it.doneAt : it.doneFor === periodKey(it));
  /** What's still needed for the current period (one-time: cost minus saved so far). */
  const bdToGo = (it) => (bdDone(it) ? 0 : it.freq === 'once' ? Math.max(0, (+it.cost || 0) - (+it.saved || 0)) : +it.cost || 0);
  const monthsUntil = (d) => {
    const a = parseDate(today()), b = parseDate(d);
    return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() ? 0 : -1);
  };
  /** For a one-time goal with a target date: how much to put aside each month to make it. */
  function bdPerMonth(it) {
    if (it.freq !== 'once' || !it.target || bdDone(it)) return null;
    const left = bdToGo(it);
    if (left <= 0) return null;
    const m = monthsUntil(it.target);
    return m <= 0 ? { overdue: true, left } : { amount: left / m, months: m };
  }

  function goalTotals(g) {
    const items = goalState(g).items;
    const cost = (f) => items.filter((x) => x.freq === f).reduce((s, x) => s + (+x.cost || 0), 0);
    const monthly = cost('monthly'), annual = cost('annual');
    const once = items.filter((x) => x.freq === 'once');
    return {
      n: items.length,
      done: items.filter(bdDone).length,
      perMonth: monthly + annual / 12,
      perYear: monthly * 12 + annual,
      oneTimeLeft: once.reduce((s, x) => s + bdToGo(x), 0),
      oneTimeTotal: once.reduce((s, x) => s + (+x.cost || 0), 0),
      toGo: items.reduce((s, x) => s + bdToGo(x), 0),
      total: items.reduce((s, x) => s + (+x.cost || 0), 0),
    };
  }

  function bdRowHTML(it) {
    const done = bdDone(it), t = BD_TERM[it.term] || BD_TERM.short;
    const per = bdPerMonth(it);
    const bits = [`${money(+it.cost || 0)}${it.freq === 'monthly' ? '/mo' : it.freq === 'annual' ? '/yr' : ''}`, `<span class="bd-term" style="--t:${t.color}">${t.label.replace(' term', '')}</span>`];
    if (done) bits.push(it.freq === 'once' ? `Attained ${fmtDate(it.doneAt, { month: 'short', day: 'numeric' })}` : it.freq === 'monthly' ? 'Done this month' : 'Done this year');
    else if (it.target) bits.push(`by ${fmtDate(it.target, { month: 'short', year: 'numeric' })}`);
    const prog = it.freq === 'once' && !done && +it.saved > 0 && +it.cost > 0 ? Math.min(100, (+it.saved / +it.cost) * 100) : null;
    return `<div class="bd-row ${done ? 'done' : ''}">
      <button class="bd-check" data-check="${it.id}" aria-pressed="${done}" aria-label="${done ? 'Mark not attained' : 'Mark attained'}: ${esc(it.name)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
      </button>
      <button class="bd-main" data-edit="${it.id}">
        <span class="bd-name">${esc(it.name)}</span>
        <span class="bd-sub">${bits.join(' · ')}</span>
        ${prog != null ? `<span class="bd-prog"><i style="width:${prog.toFixed(1)}%;background:${t.color}"></i></span><span class="bd-sub">${money(+it.saved)} saved of ${money(+it.cost)}</span>` : ''}
        ${per ? `<span class="bd-save ${per.overdue ? 'late' : ''}">${per.overdue ? `Target date passed · ${money(per.left)} to go` : `Save ${money(per.amount)}/mo for ${per.months} month${per.months === 1 ? '' : 's'}`}</span>` : ''}
      </button>
      <span class="bd-togo">${done ? '' : money(bdToGo(it))}</span>
    </div>`;
  }

  function renderGoals(g) {
    const G = GOALS[g], el = (part) => $(`#${G.id}${part}`);
    if (!el('List')) return;
    const b = goalState(g), tot = goalTotals(g);
    $(`#sum-${g}`).textContent = tot.n ? `${G.shortSum ? `${tot.done}/${tot.n}` : `${tot.done} of ${tot.n} attained`} · ${moneyShort(tot.toGo)} to go` : 'Add your first goal';
    el('Totals').innerHTML = tot.n ? `
      <div class="bd-tile"><span>Monthly</span><b>${moneyShort(tot.perMonth)}</b><small>per month</small></div>
      <div class="bd-tile"><span>Yearly</span><b>${moneyShort(tot.perYear)}</b><small>per year</small></div>
      <div class="bd-tile"><span>One-time</span><b>${moneyShort(tot.oneTimeLeft)}</b><small>still to go</small></div>` : '';
    const pctDone = tot.n ? (tot.done / tot.n) * 100 : 0;
    el('Progress').innerHTML = tot.n ? `<div class="bd-bar"><i style="width:${pctDone.toFixed(1)}%"></i></div>
      <div class="bd-progtext"><span><b>${tot.done}</b> of ${tot.n} attained</span><span>${money(tot.toGo)} to go</span></div>` : '';
    el('Filter').hidden = !tot.n;
    el('Filter').innerHTML = [['all', 'All'], ...Object.entries(BD_TERM).map(([k, v]) => [k, v.label.replace(' term', '')])]
      .map(([k, l]) => {
        const c = k === 'all' ? tot.n : b.items.filter((x) => x.term === k).length;
        return `<button data-term="${k}" class="${(b.filter || 'all') === k ? 'active' : ''}">${l}<small>${c}</small></button>`;
      }).join('');
    const list = b.items.filter((x) => (b.filter || 'all') === 'all' || x.term === b.filter);
    // open items first (soonest target first), attained ones at the bottom
    const sorted = [...list].sort((x, y) => (bdDone(x) - bdDone(y)) || ((x.target || '9999') < (y.target || '9999') ? -1 : (x.target || '9999') > (y.target || '9999') ? 1 : 0));
    el('List').innerHTML = !tot.n
      ? `<p class="hint bd-empty">${G.empty}</p>`
      : sorted.length ? sorted.map(bdRowHTML).join('') : '<p class="hint bd-empty">Nothing in this term yet.</p>';
  }

  function toggleGoal(g, id) {
    const it = goalState(g).items.find((x) => x.id === id); if (!it) return;
    const was = bdDone(it);
    if (it.freq === 'once') it.doneAt = was ? null : today();
    else it.doneFor = was ? null : periodKey(it);
    save(); render();
    if (!was) {
      toast(it.freq === 'once' ? `🎉 ${it.name} attained!` : `✓ ${it.name} done for this ${it.freq === 'monthly' ? 'month' : 'year'}`);
      if (it.freq === 'once') celebrate();
    }
  }

  function goalSheet(g, id) {
    const b = goalState(g), G = GOALS[g];
    const editing = b.items.find((x) => x.id === id);
    const it = editing ? { ...editing } : { name: '', cost: '', freq: 'once', term: 'short', target: '', saved: '', note: '' };
    const seg = (name, opts, val) => `<div class="chips seg" data-seg="${name}">${Object.entries(opts).map(([k, v]) =>
      `<button type="button" data-v="${k}" class="${k === val ? 'active' : ''}">${typeof v === 'string' ? v : `${v.label.replace(' term', '')}<small>${v.hint}</small>`}</button>`).join('')}</div>`;
    openSheet(`
      <h3>${editing ? G.edit : G.add}</h3>
      <div class="field"><label for="bdName">What is it?</label><input id="bdName" placeholder="e.g. ${G.eg}" value="${esc(it.name)}" autocomplete="off"/></div>
      <div class="field"><label for="bdCost">Cost</label><div class="money-input"><input id="bdCost" inputmode="decimal" placeholder="0.00" value="${it.cost !== '' && it.cost != null ? it.cost : ''}"/></div></div>
      <div class="field"><label>How often</label>${seg('freq', BD_FREQ, it.freq)}</div>
      <div class="field"><label>Term</label>${seg('term', BD_TERM, it.term)}</div>
      <div class="field"><label for="bdTarget">Target date <span class="muted">(optional)</span></label><input id="bdTarget" type="date" value="${it.target || ''}"/>
        <p class="hint" id="bdTargetHint"></p></div>
      <div class="field" id="bdSavedField"><label for="bdSaved">Saved so far <span class="muted">(optional)</span></label><div class="money-input"><input id="bdSaved" inputmode="decimal" placeholder="0.00" value="${+it.saved ? it.saved : ''}"/></div></div>
      <div class="field"><label for="bdNote">Note <span class="muted">(optional)</span></label><input id="bdNote" value="${esc(it.note || '')}" placeholder="e.g. renews in March" autocomplete="off"/></div>
      <button class="primary-btn" id="bdSave">${editing ? 'Save changes' : 'Add goal'}</button>
      ${editing ? '<button class="danger-btn" id="bdDel">Delete</button>' : ''}
    `, (root) => {
      const pick = { freq: it.freq, term: it.term };
      let termTouched = !!editing;
      const update = () => {
        $('#bdSavedField', root).hidden = pick.freq !== 'once';
        const cost = parseMoney($('#bdCost', root).value), saved = parseMoney($('#bdSaved', root).value) || 0;
        const tgt = $('#bdTarget', root).value;
        let hint = pick.freq === 'monthly' ? 'For a monthly cost, a target date is just a reminder.' : pick.freq === 'annual' ? 'For a yearly cost, use the date it renews.' : '';
        if (pick.freq === 'once' && tgt && isFinite(cost)) {
          const m = monthsUntil(tgt), left = Math.max(0, cost - saved);
          hint = m > 0 ? `Save about ${money(left / m)} a month for ${m} month${m === 1 ? '' : 's'} to reach it.` : 'That date has already passed.';
        }
        $('#bdTargetHint', root).textContent = hint;
      };
      root.querySelectorAll('[data-seg]').forEach((g) => (g.onclick = (e) => {
        const b2 = e.target.closest('[data-v]'); if (!b2) return;
        pick[g.dataset.seg] = b2.dataset.v;
        if (g.dataset.seg === 'term') termTouched = true;
        g.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('active', x === b2));
        update();
      }));
      // a target date suggests the term until you choose one yourself
      $('#bdTarget', root).onchange = () => {
        const tgt = $('#bdTarget', root).value;
        if (tgt && !termTouched) {
          const m = monthsUntil(tgt);
          pick.term = m <= 12 ? 'short' : m <= 36 ? 'medium' : 'long';
          root.querySelectorAll('[data-seg="term"] [data-v]').forEach((x) => x.classList.toggle('active', x.dataset.v === pick.term));
        }
        update();
      };
      $('#bdCost', root).oninput = update;
      $('#bdSaved', root).oninput = update;
      update();
      if (!editing) setTimeout(() => $('#bdName', root).focus(), 350);
      $('#bdSave', root).onclick = () => {
        const name = $('#bdName', root).value.trim();
        const cost = parseMoney($('#bdCost', root).value);
        if (!name) { toast('Give it a name'); return; }
        if (!isFinite(cost) || cost < 0) { toast('Enter the cost'); return; }
        const saved = parseMoney($('#bdSaved', root).value);
        const fields = {
          name, cost, freq: pick.freq, term: pick.term,
          target: $('#bdTarget', root).value || null,
          saved: pick.freq === 'once' && isFinite(saved) ? Math.max(0, saved) : 0,
          note: $('#bdNote', root).value.trim(),
        };
        if (editing) {
          if (editing.freq !== fields.freq) { editing.doneAt = null; editing.doneFor = null; }
          Object.assign(editing, fields);
        } else b.items.push({ id: uid(), ...fields, doneAt: null, doneFor: null, created: today() });
        save(); closeSheet(); render(); toast(editing ? 'Saved' : `Added to your ${G.list}`);
      };
      if (editing) $('#bdDel', root).onclick = () => {
        if (!confirm(`Delete “${editing.name}” from your ${G.list}?`)) return;
        b.items = b.items.filter((x) => x !== editing);
        save(); closeSheet(); render(); toast('Deleted');
      };
    });
  }

  // ---------------------------------------------------------------- Business cash flow
  // Start from the business checking balance, add anticipated income, subtract anticipated expenses,
  // and see where the balance lands 1 month to 5 years out — plus the lowest point along the way.
  const BIZ_FREQ = { weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly', once: 'One time' };
  const BIZ_PER_MONTH = { weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, once: 0 };
  const BIZ_H = [
    { months: 1, short: '1M', label: '1 month' }, { months: 2, short: '2M', label: '2 months' },
    { months: 3, short: '3M', label: '3 months' }, { months: 6, short: '6M', label: '6 months' },
    { months: 12, short: '1Y', label: '1 year' }, { months: 24, short: '2Y', label: '2 years' },
    { months: 60, short: '5Y', label: '5 years' },
  ];
  const bizState = () => (state.biz ||= { accountId: null, balance: null, items: [], minBalance: 0, growthIn: 0, growthOut: 0, horizon: 12, txAvg: null, txAt: 0 });
  // Seasons: one shared growing season (default April–October). Any item can have a growing-season
  // amount and an off-season amount; the forecast picks the right one for each date, every year.
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const bizSeason = () => (bizState().season ||= { start: 4, end: 10 });
  const inSeason = (d) => {
    const { start, end } = bizSeason(), m = +d.slice(5, 7);
    return start <= end ? m >= start && m <= end : m >= start || m <= end;
  };
  const seasonMonths = () => { const { start, end } = bizSeason(); return start <= end ? end - start + 1 : 12 - start + 1 + end; };
  /** "Apr–Oct" for the growing season, "Nov–Mar" for the off-season. */
  const seasonLabel = (growing) => {
    const { start, end } = bizSeason();
    return growing ? `${MONTHS[start - 1]}–${MONTHS[end - 1]}` : `${MONTHS[end % 12]}–${MONTHS[(start + 10) % 12]}`;
  };
  /** The amount an item has on a given date. */
  const amountOn = (it, d) => (it.seasonal ? (inSeason(d) ? +it.seasonAmt || 0 : +it.amount || 0) : +it.amount || 0);
  /** Average amount per occurrence over a year (seasonal items blend both amounts by month count). */
  const avgAmount = (it) => {
    if (!it.seasonal) return +it.amount || 0;
    const n = seasonMonths();
    return ((+it.seasonAmt || 0) * n + (+it.amount || 0) * (12 - n)) / 12;
  };
  const bizPerMonth = (kind) => bizState().items.filter((x) => x.kind === kind).reduce((sum, x) => sum + avgAmount(x) * (BIZ_PER_MONTH[x.freq] || 0), 0);

  const horizonDate = (months) => { const d = parseDate(today()); return dateOf(d.getFullYear(), d.getMonth() + months, d.getDate()); };

  function bizAccount() {
    const bz = bizState();
    if (bz.accountId === 'none') return null;
    let a = state.accounts.find((x) => x.id === bz.accountId);
    if (!a) {
      const isHunt = (x) => /huntington/i.test(`${x.name} ${x.institution}`);
      a = state.accounts.find((x) => isHunt(x) && /business/i.test(x.name) && !isLiab(x))
        || state.accounts.find((x) => isHunt(x) && x.type === 'checking') || null;
      bz.accountId = a ? a.id : null;
    }
    return a;
  }
  function bizBalance() {
    const bz = bizState(), a = bizAccount();
    if (bz.balance && (bz.balance.date === today() || !a)) return { value: bz.balance.value, source: 'typed' };
    if (a) {
      if (a.plaid?.available != null && isFinite(a.plaid.available)) return { value: a.plaid.available, source: 'plaid', account: a };
      const l = latest(a);
      if (l) return { value: l.balance, source: 'app', account: a };
    }
    return null;
  }

  /** Every date an item happens from today through `until` (and its end date, if any). */
  function bizOccurrences(it, until) {
    const out = [], t = today();
    if (!it.start || !(+it.amount || (it.seasonal && +it.seasonAmt))) return out;
    const end = it.end && it.end < until ? it.end : until;
    const keep = (d) => { if (d >= t && d <= end) out.push(d); };
    if (it.freq === 'once') { keep(it.start); return out; }
    if (it.freq === 'weekly' || it.freq === 'biweekly') {
      const step = it.freq === 'weekly' ? 7 : 14;
      let d = it.start;
      if (d < t) d = addDays(d, Math.max(0, Math.floor((ms(t) - ms(d)) / (step * DAY)) - 1) * step); // skip ahead
      for (let n = 0; d <= end && n < 2000; d = addDays(d, step), n++) keep(d);
      return out;
    }
    const s = parseDate(it.start), stepM = it.freq === 'monthly' ? 1 : it.freq === 'quarterly' ? 3 : 12;
    for (let k = 0; k < 2000; k++) {
      const d = dateOf(s.getFullYear(), s.getMonth() + k * stepM, s.getDate());
      if (d > end) break;
      keep(d);
    }
    return out;
  }

  /** Projects the balance: horizon values, the event-by-event path, and lowest points. */
  function bizProject() {
    const bz = bizState(), bal = bizBalance();
    if (!bal) return null;
    const t = today(), last = horizonDate(60);
    const events = [];
    for (const it of bz.items) {
      const g = (it.kind === 'in' ? +bz.growthIn : +bz.growthOut) || 0;
      for (const d of bizOccurrences(it, last)) {
        const yrs = Math.floor((ms(d) - ms(t)) / (365.25 * DAY));     // amounts step up on each anniversary
        const amt = amountOn(it, d) * (1 + g / 100) ** yrs;
        if (!amt) continue; // e.g. a client with nothing in the off-season
        events.push({ d, v: it.kind === 'in' ? amt : -amt, it });
      }
    }
    events.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (b.v - a.v))); // same day: money in first
    const path = [{ d: t, v: bal.value }];
    let run = bal.value;
    for (const e of events) { run += e.v; path.push({ d: e.d, v: run, e }); }
    const at = (date) => { let v = bal.value; for (const p of path) { if (p.d <= date) v = p.v; else break; } return cents(v); };
    const lowest = (date) => {
      let m = { v: bal.value, d: t };
      for (const p of path) { if (p.d > date) break; if (p.v < m.v) m = { v: p.v, d: p.d }; }
      return { v: cents(m.v), d: m.d };
    };
    const firstBelow = (limit, date) => path.find((p) => p.d <= date && p.v < limit) || null;
    const horizons = BIZ_H.map((h) => {
      const date = horizonDate(h.months), value = at(date);
      return { ...h, date, value, change: cents(value - bal.value), low: lowest(date) };
    });
    return { bz, bal, events, path, horizons, firstBelow, inPM: bizPerMonth('in'), outPM: bizPerMonth('out') };
  }

  // ---- Plaid: typical money in / out from the business account's recent transactions
  let bizLoading = false;
  async function refreshBizTx({ force = false } = {}) {
    const bz = bizState(), a = bizAccount();
    if (!plaidReady() || !a?.plaid || bizLoading) return 'skip';
    if (!force && Date.now() - (bz.txAt || 0) < 10 * 60 * 1000) return 'fresh';
    const item = state.plaid.items.find((i) => i.id === a.plaid.itemId);
    if (!item) return 'skip';
    bizLoading = true;
    try {
      const days = 90;
      const { transactions } = await plaidApi('/transactions', { item: item.enc, days, account_id: a.plaid.accountId });
      const posted = (transactions || []).filter((x) => !x.pending);
      const sumIn = posted.filter((x) => x.amount < 0).reduce((sum, x) => sum - x.amount, 0);
      const sumOut = posted.filter((x) => x.amount > 0).reduce((sum, x) => sum + x.amount, 0);
      const k = 30.4375 / days;
      bz.txAvg = { in: cents(sumIn * k), out: cents(sumOut * k), days, n: posted.length, account: a.name };
      bz.txAt = Date.now(); bz.txError = null;
      save();
      return 'ok';
    } catch (e) { bz.txError = e.message; save(); return 'error'; }
    finally { bizLoading = false; }
  }

  // ---- home card
  function bizTilesHTML(r, selectable = false) {
    return `<div class="bz-tiles">${r.horizons.map((h) => `
      <${selectable ? 'button' : 'div'} class="bz-tile ${h.value < 0 ? 'neg' : ''} ${selectable && h.months === +r.bz.horizon ? 'active' : ''}" ${selectable ? `data-h="${h.months}"` : ''}>
        <span>${h.short}</span><b>${state.settings.hide ? '••••' : `${h.value < 0 ? '−' : ''}${compact.format(Math.abs(h.value))}`}</b>
        <small class="${h.change >= 0 ? 'up' : 'down'}">${signedTiny(h.change)}</small>
      </${selectable ? 'button' : 'div'}>`).join('')}</div>`;
  }
  function renderBizMini() {
    const r = bizProject(), box = $('#bzMini');
    if (!r) {
      box.innerHTML = '<p class="hint">Pick your Huntington business checking (or type its balance), then add the income and expenses you expect.</p>';
      $('#sum-biz').textContent = 'Set up';
      return;
    }
    const y1 = r.horizons.find((h) => h.months === 12);
    const minB = +r.bz.minBalance || 0;
    const warn = r.firstBelow(minB, y1.date);
    box.innerHTML = `
      <p class="cc-meta">${esc(r.bal.account?.name || 'Business checking')} · ${money(r.bal.value)} today${r.bz.items.length ? '' : ' · <b>add income and expenses to forecast</b>'}</p>
      ${bizTilesHTML(r)}
      ${warn ? `<div class="cc-warn">⚠︎ Drops below ${minB ? money(minB) : '$0'} on ${fmtDate(warn.d, { month: 'short', day: 'numeric', year: 'numeric' })}</div>`
        : `<p class="cc-meta">Lowest in the next year: <b>${signedMoney(y1.low.v)}</b> on ${fmtDate(y1.low.d, { month: 'short', day: 'numeric' })}</p>`}`;
    $('#sum-biz').textContent = `In 1 year: ${signedMoney(y1.value)}`;
  }

  // ---- full screen
  function bizItemRow(it) {
    const next = bizOccurrences(it, horizonDate(60))[0];
    const pm = avgAmount(it) * (BIZ_PER_MONTH[it.freq] || 0);
    const sign = it.kind === 'in' ? '+' : '−';
    const amtHTML = it.seasonal
      ? `<span class="bz-amt seasonal"><span>${sign}${money(+it.seasonAmt || 0)} <small>${seasonLabel(true)}</small></span><span>${sign}${money(+it.amount || 0)} <small>${seasonLabel(false)}</small></span></span>`
      : `<span class="bz-amt">${sign}${money(+it.amount || 0)}</span>`;
    return `<button class="bz-item ${it.kind}" data-bz="${it.id}">
      <span class="bz-dot"></span>
      <span class="bz-main"><span class="bz-name">${esc(it.name)}</span>
        <span class="bz-sub">${it.seasonal ? '<span class="bz-season">Seasonal</span> · ' : ''}${BIZ_FREQ[it.freq]}${next ? ` · next ${fmtDate(next, { month: 'short', day: 'numeric', year: next.slice(0, 4) !== today().slice(0, 4) ? 'numeric' : undefined })}` : ' · nothing upcoming'}${it.end ? ` · until ${fmtDate(it.end, { month: 'short', year: 'numeric' })}` : ''}${it.freq !== 'once' && (it.freq !== 'monthly' || it.seasonal) ? ` · ≈ ${money(pm)}/mo avg` : ''}</span></span>
      ${amtHTML}
    </button>`;
  }

  function bizSheet() {
    const bz = bizState();
    bizAccount();
    const open = (bz.open ||= { in: true, out: true, assume: false });
    // a drop-down section (same look as Settings)
    const bsec = (key, icon, color, title, inner) => `
      <div class="set-sec bz-sec ${open[key] ? 'open' : ''}" data-bsec="${key}">
        <button class="set-sec-head" data-bsec-toggle aria-expanded="${!!open[key]}">
          <span class="set-ic" style="--ic:${color}">${ICONS[icon]}</span>
          <span class="set-text"><span class="set-title">${title}</span><span class="set-sub" id="bzSum-${key}"></span></span>
          <span class="set-sec-chev">${ICONS.chev}</span>
        </button>
        <div class="set-sec-body"><div class="set-sec-inner bz-sec-inner">${inner}</div></div>
      </div>`;
    const assets = state.accounts.filter((a) => !isLiab(a));
    openSheet(`
      <div class="cc-title"><h3>Business cash flow</h3></div>
      <p class="hint">Where your business balance is headed, from today's balance plus the income and expenses you expect.</p>
      <div class="cc-block">
        <div class="field"><label for="bzAcct">Business account</label>
          <select id="bzAcct">${assets.map((a) => `<option value="${a.id}">${esc(a.name)}${a.plaid?.mask ? ` ••${esc(a.plaid.mask)}` : ''}</option>`).join('')}<option value="none">None — I'll type the balance</option></select></div>
        <div class="field"><label for="bzBal">Balance today</label>
          <div class="money-input"><input id="bzBal" inputmode="decimal" autocomplete="off"/></div>
          <p class="hint" id="bzBalHint"></p></div>
      </div>
      <div class="bz-hero" id="bzHero"></div>
      <div class="fc-chart"><svg id="bzChart" class="chart"></svg></div>
      <div id="bzTiles"></div>
      <div id="bzLow"></div>
      ${bsec('in', 'trend', '#30d158', 'Money in', `<div class="bz-list" id="bzIn"></div><button class="ghost-btn" data-add="in">+ Add income</button>`)}
      ${bsec('out', 'card', '#ff375f', 'Money out', `<div class="bz-list" id="bzOut"></div><button class="ghost-btn" data-add="out">+ Add expense</button>`)}
      <div class="cc-math" id="bzPM"></div>
      <div id="bzAvg"></div>
      ${bsec('assume', 'gear', '#8e8e93', 'Assumptions', `
      <div class="cc-block">
        <div class="field"><label>Growing season</label>
          <div class="ce-grid two">
            <select id="bzSeasonStart" aria-label="Growing season starts">${MONTHS.map((m, i) => `<option value="${i + 1}">From ${m}</option>`).join('')}</select>
            <select id="bzSeasonEnd" aria-label="Growing season ends">${MONTHS.map((m, i) => `<option value="${i + 1}">Through ${m}</option>`).join('')}</select>
          </div>
          <p class="hint" id="bzSeasonHint"></p></div>
        <div class="field"><label for="bzMin">Minimum balance to keep <span class="muted">(optional)</span></label>
          <div class="money-input"><input id="bzMin" inputmode="decimal" placeholder="0" value="${+bz.minBalance ? bz.minBalance : ''}"/></div>
          <p class="hint">You'll get a warning if the forecast dips below this.</p></div>
        <div class="ce-grid two">
          <div class="field"><label for="bzGin">Income growth / yr</label><input id="bzGin" inputmode="decimal" placeholder="0%" value="${+bz.growthIn ? bz.growthIn : ''}"/></div>
          <div class="field"><label for="bzGout">Expense growth / yr</label><input id="bzGout" inputmode="decimal" placeholder="0%" value="${+bz.growthOut ? bz.growthOut : ''}"/></div>
        </div>
        <p class="hint">Amounts step up by these percentages on each anniversary — useful for the 2- and 5-year numbers.</p>
      </div>`)}
      <p class="hint">An estimate from what you enter — actual timing and amounts will vary.</p>
    `, (root) => {
      $('#bzAcct', root).value = bz.accountId === 'none' || !bizAccount() ? 'none' : bz.accountId;
      const fill = () => updateBiz(root);
      $('#bzAcct', root).onchange = (e) => {
        bz.accountId = e.target.value; bz.balance = null; bz.txAvg = null; save(); fill(); render();
        refreshBizTx({ force: true }).then((x) => { if (x === 'ok' || x === 'error') fill(); });
      };
      $('#bzBal', root).oninput = (e) => {
        const v = parseMoney(e.target.value);
        bz.balance = e.target.value.trim() && isFinite(v) ? { value: v, date: today() } : null;
        save(); fill(); render();
      };
      const num = (el, key, min = -Infinity) => (el.oninput = (e) => { const v = parseFloat(String(e.target.value).replace(/[^0-9.\-]/g, '')); bz[key] = isFinite(v) ? Math.max(min, v) : 0; save(); fill(); render(); });
      num($('#bzMin', root), 'minBalance', 0); num($('#bzGin', root), 'growthIn'); num($('#bzGout', root), 'growthOut');
      const ss = $('#bzSeasonStart', root), se = $('#bzSeasonEnd', root);
      ss.value = String(bizSeason().start); se.value = String(bizSeason().end);
      const setSeason = () => {
        const a = +ss.value, b = +se.value;
        if ((b % 12) + 1 === a) { toast('Leave at least one off-season month'); ss.value = String(bizSeason().start); se.value = String(bizSeason().end); return; }
        bz.season = { start: a, end: b }; save(); fill(); render();
      };
      ss.onchange = setSeason; se.onchange = setSeason;
      // listen on this screen's own content (the sheet container itself is reused by every screen)
      root.querySelector('.sheet-body').addEventListener('click', (e) => {
        const tg = e.target.closest('[data-bsec-toggle]');
        if (tg) {
          const sec = tg.closest('[data-bsec]'), key = sec.dataset.bsec;
          open[key] = !sec.classList.contains('open');
          sec.classList.toggle('open', open[key]); tg.setAttribute('aria-expanded', String(open[key]));
          save(); return;
        }
        const add = e.target.closest('[data-add]'); if (add) return bizItemSheet(null, add.dataset.add);
        const it = e.target.closest('[data-bz]'); if (it) return bizItemSheet(it.dataset.bz);
        const h = e.target.closest('[data-h]'); if (h) { bz.horizon = +h.dataset.h; save(); fill(); return; }
        const use = e.target.closest('[data-useavg]');
        if (use && bz.txAvg) {
          const start = addDays(today(), 30);
          if (bz.txAvg.in > 0) bz.items.push({ id: uid(), kind: 'in', name: 'Typical income (avg)', amount: bz.txAvg.in, freq: 'monthly', start, end: null });
          if (bz.txAvg.out > 0) bz.items.push({ id: uid(), kind: 'out', name: 'Typical expenses (avg)', amount: bz.txAvg.out, freq: 'monthly', start, end: null });
          save(); fill(); render(); toast('Added your averages — edit them any time');
        }
      });
      fill();
      refreshBizTx().then((x) => { if (x === 'ok' || x === 'error') fill(); });
    });
  }

  function updateBiz(root) {
    const bz = bizState(), r = bizProject(), a = bizAccount();
    const balEl = $('#bzBal', root);
    if (document.activeElement !== balEl) balEl.value = r ? r.bal.value.toFixed(2) : '';
    $('#bzBalHint', root).innerHTML = !r ? 'Type the business account balance.'
      : r.bal.source === 'typed' ? (a ? `Typed in for today. <button class="link-inline" id="bzUseSync">Use ${esc(a.name)}'s synced balance</button>` : 'Typed in.')
      : r.bal.source === 'plaid' ? `Available balance from Plaid · updated ${ago(a.plaid.syncedAt || state.plaid.lastSync)}`
      : `Latest balance saved for ${esc(a.name)}`;
    const us = $('#bzUseSync', root);
    if (us) us.onclick = () => { bz.balance = null; save(); updateBiz(root); render(); };

    const count = (k) => bz.items.filter((x) => x.kind === k).length;
    $('#bzSum-in', root).innerHTML = count('in') ? `${count('in')} item${count('in') === 1 ? '' : 's'} · <span class="up">+${money(bizPerMonth('in'))}/mo</span>` : 'Nothing added yet';
    $('#bzSum-out', root).innerHTML = count('out') ? `${count('out')} item${count('out') === 1 ? '' : 's'} · <span class="down">−${money(bizPerMonth('out'))}/mo</span>` : 'Nothing added yet';
    const gIn = +bz.growthIn || 0, gOut = +bz.growthOut || 0;
    $('#bzSum-assume', root).textContent = [`Growing season ${seasonLabel(true)}`, +bz.minBalance ? `min ${money(+bz.minBalance)}` : null, gIn || gOut ? `growth ${gIn}% / ${gOut}%` : null].filter(Boolean).join(' · ');
    $('#bzSeasonHint', root).textContent = `Growing season ${seasonLabel(true)} (${seasonMonths()} months) · off-season ${seasonLabel(false)} (${12 - seasonMonths()} months). Items set to "Changes by season" use these months every year.`;
    $('#bzIn', root).innerHTML = bz.items.filter((x) => x.kind === 'in').map(bizItemRow).join('') || '<p class="hint">No income yet — e.g. client payments, retainers, sales.</p>';
    $('#bzOut', root).innerHTML = bz.items.filter((x) => x.kind === 'out').map(bizItemRow).join('') || '<p class="hint">No expenses yet — e.g. payroll, rent, software, quarterly taxes.</p>';

    if (!r) { ['#bzHero', '#bzTiles', '#bzLow', '#bzPM'].forEach((sel) => ($(sel, root).innerHTML = '')); $('#bzChart', root).innerHTML = ''; }
    else {
      const sel = r.horizons.find((h) => h.months === +bz.horizon) || r.horizons[4];
      $('#bzHero', root).innerHTML = `<div class="muted small">In ${sel.label} · ${fmtDate(sel.date, { month: 'short', day: 'numeric', year: 'numeric' })}</div>
        <div class="fc-total ${sel.value < 0 ? 'neg' : ''}">${signedMoney(sel.value)}</div>
        <div class="hero-change"><span class="${sel.change >= 0 ? 'up' : 'down'}">${signed(sel.change)}</span><span class="muted small">from today's ${money(r.bal.value)}</span></div>`;
      const pts = r.path.filter((p) => p.d <= sel.date).map((p) => ({ d: p.d, t: ms(p.d), v: p.v }));
      pts.push({ d: sel.date, t: ms(sel.date), v: sel.value });
      const minB = +bz.minBalance || 0;
      const extra = sel.low.v < Math.max(minB, 0) + 1 || minB ? [{ pts: [{ t: pts[0].t, v: minB }, { t: pts[pts.length - 1].t, v: minB }], color: 'rgba(255,176,32,.7)', dash: '5 4' }] : [];
      areaChart($('#bzChart', root), pts, {
        height: 170, colors: sel.value >= r.bal.value ? ['#64d2ff', '#00D4FF', '#30d158'] : ['#FFB020', '#FF4D9D', '#FF3B5C'],
        labels: ['Today', fmtDate(sel.date, { month: 'short', year: 'numeric' })], extra,
        onScrub: (p) => {
          const head = $('#bzHero', root).querySelector('.muted'), tot = $('#bzHero', root).querySelector('.fc-total');
          if (!p) { head.textContent = `In ${sel.label} · ${fmtDate(sel.date, { month: 'short', day: 'numeric', year: 'numeric' })}`; tot.textContent = signedMoney(sel.value); return; }
          head.textContent = p.d === today() ? 'Today' : fmtDate(p.d, { month: 'short', day: 'numeric', year: 'numeric' });
          tot.textContent = signedMoney(p.v);
        },
      });
      $('#bzTiles', root).innerHTML = bizTilesHTML(r, true);
      const below = r.firstBelow(minB, sel.date);
      $('#bzLow', root).innerHTML = below
        ? `<div class="cc-warn">⚠︎ Drops to ${signedMoney(below.v)} on ${fmtDate(below.d, { month: 'short', day: 'numeric', year: 'numeric' })}${below.e ? ` (after ${esc(below.e.it.name)})` : ''} — below ${minB ? `your ${money(minB)} minimum` : '$0'}. Lowest in ${sel.label}: ${signedMoney(sel.low.v)} on ${fmtDate(sel.low.d, { month: 'short', day: 'numeric', year: 'numeric' })}.</div>`
        : `<p class="cc-meta">Lowest point in ${sel.label}: <b>${signedMoney(sel.low.v)}</b> on ${fmtDate(sel.low.d, { month: 'short', day: 'numeric', year: 'numeric' })}${minB ? ` · stays above your ${money(minB)} minimum` : ''}</p>`;
      const net = r.inPM - r.outPM;
      const once = bz.items.filter((x) => x.freq === 'once');
      $('#bzPM', root).innerHTML = `
        <div class="cc-line"><span>Recurring money in</span><span class="up">+${money(r.inPM)}/mo</span></div>
        <div class="cc-line"><span>Recurring money out</span><span class="down">−${money(r.outPM)}/mo</span></div>
        <div class="cc-line total ${net >= 0 ? 'up' : 'down'}"><span>Net per month</span><span>${signed(net)}/mo</span></div>
        ${once.length ? `<div class="cc-skip">Plus ${once.length} one-time item${once.length === 1 ? '' : 's'}, counted on ${once.length === 1 ? 'its' : 'their'} date${once.length === 1 ? '' : 's'}.</div>` : ''}`;
    }

    const avg = bz.txAvg, box = $('#bzAvg', root);
    box.innerHTML = !plaidReady() || !a?.plaid
      ? '<p class="hint">Tip: connect your Huntington business account with Plaid (+ → Connect automatically → Bank) to see your actual monthly averages here.</p>'
      : bz.txError ? `<p class="hint">Couldn't read transactions: ${esc(bz.txError)}</p>`
      : !avg ? '<p class="hint">Reading recent transactions…</p>'
      : `<div class="bz-avg"><div><b>Last ${avg.days} days in ${esc(avg.account)}</b>
          <span>About <span class="up">+${money(avg.in)}</span> in and <span class="down">−${money(avg.out)}</span> out per month (${avg.n} transactions, including any transfers).</span></div>
          <button class="chip-btn" data-useavg>Use as typical income &amp; expenses</button></div>`;
  }

  function bizItemSheet(id, kind = 'out') {
    const bz = bizState();
    const editing = bz.items.find((x) => x.id === id);
    const it = editing ? { ...editing } : { kind, name: '', amount: '', freq: 'monthly', start: addDays(today(), 1), end: '' };
    openSheet(`
      <button class="back-btn" id="biBack">‹ Business cash flow</button>
      <h3>${editing ? 'Edit' : 'Add'} ${it.kind === 'in' ? 'income' : 'expense'}</h3>
      <div class="chips seg" data-seg="kind"><button type="button" data-v="in" class="${it.kind === 'in' ? 'active' : ''}">Money in</button><button type="button" data-v="out" class="${it.kind === 'out' ? 'active' : ''}">Money out</button></div>
      <div class="field"><label for="biName">Name</label><input id="biName" value="${esc(it.name)}" placeholder="${it.kind === 'in' ? 'e.g. Client retainer' : 'e.g. Payroll, Rent, Quarterly taxes'}" autocomplete="off"/></div>
      <div class="field"><label>Amount</label>
        <div class="chips seg" data-seg="seasonal"><button type="button" data-v="0" class="${!it.seasonal ? 'active' : ''}">Same all year</button><button type="button" data-v="1" class="${it.seasonal ? 'active' : ''}">Changes by season</button></div></div>
      <div class="field" id="biAmtF"><label for="biAmt">Amount</label><div class="money-input"><input id="biAmt" inputmode="decimal" placeholder="0.00" value="${!it.seasonal && it.amount !== '' && it.amount != null ? it.amount : ''}"/></div></div>
      <div class="ce-grid two" id="biSeasonF">
        <div class="field"><label for="biAmtIn">Growing season <span class="muted">${seasonLabel(true)}</span></label><div class="money-input"><input id="biAmtIn" inputmode="decimal" placeholder="0.00" value="${it.seasonal ? it.seasonAmt ?? '' : ''}"/></div></div>
        <div class="field"><label for="biAmtOff">Off-season <span class="muted">${seasonLabel(false)}</span></label><div class="money-input"><input id="biAmtOff" inputmode="decimal" placeholder="0.00" value="${it.seasonal ? it.amount ?? '' : ''}"/></div></div>
      </div>
      <p class="hint" id="biSeasonHint"></p>
      <div class="field"><label>How often</label><div class="chips bz-freq" data-seg="freq">${Object.entries(BIZ_FREQ).map(([k, v]) => `<button type="button" data-v="${k}" class="${k === it.freq ? 'active' : ''}">${v}</button>`).join('')}</div></div>
      <div class="field"><label for="biStart" id="biStartLbl">${it.freq === 'once' ? 'Date' : 'Next date'}</label><input id="biStart" type="date" value="${it.start || ''}"/></div>
      <div class="field" id="biEndF"><label for="biEnd">Ends <span class="muted">(optional)</span></label><input id="biEnd" type="date" value="${it.end || ''}"/><p class="hint">Leave empty if it keeps going.</p></div>
      <button class="primary-btn" id="biSave">${editing ? 'Save changes' : 'Add'}</button>
      ${editing ? '<button class="danger-btn" id="biDel">Delete</button>' : ''}
    `, (root) => {
      const pick = { kind: it.kind, freq: it.freq, seasonal: it.seasonal ? '1' : '0' };
      const sync = () => {
        const seasonal = pick.seasonal === '1';
        $('#biAmtF', root).hidden = seasonal;
        $('#biSeasonF', root).hidden = !seasonal;
        $('#biSeasonHint', root).textContent = seasonal
          ? `Used every year: the growing-season amount for payments in ${seasonLabel(true)}, the off-season amount in ${seasonLabel(false)}. Change the season months under Assumptions.`
          : '';
        $('#biEndF', root).hidden = pick.freq === 'once';
        $('#biStartLbl', root).textContent = pick.freq === 'once' ? 'Date' : 'Next date';
        root.querySelector('h3').textContent = `${editing ? 'Edit' : 'Add'} ${pick.kind === 'in' ? 'income' : 'expense'}`;
      };
      root.querySelectorAll('[data-seg]').forEach((g) => (g.onclick = (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        pick[g.dataset.seg] = b.dataset.v;
        g.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('active', x === b));
        sync();
      }));
      sync();
      $('#biBack', root).onclick = bizSheet;
      if (!editing) setTimeout(() => $('#biName', root).focus(), 350);
      $('#biSave', root).onclick = () => {
        const name = $('#biName', root).value.trim(), start = $('#biStart', root).value;
        const seasonal = pick.seasonal === '1';
        const amount = parseMoney($(seasonal ? '#biAmtOff' : '#biAmt', root).value);
        const seasonAmt = seasonal ? parseMoney($('#biAmtIn', root).value) : null;
        if (!name) return toast('Give it a name');
        if (seasonal) {
          const off = isFinite(amount) ? amount : 0, on = isFinite(seasonAmt) ? seasonAmt : 0;
          if (off < 0 || on < 0 || (off === 0 && on === 0)) return toast('Enter the season amounts');
        } else if (!isFinite(amount) || amount <= 0) return toast('Enter the amount');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return toast('Pick the date');
        const end = pick.freq === 'once' ? null : ($('#biEnd', root).value || null);
        const fields = seasonal
          ? { kind: pick.kind, name, amount: isFinite(amount) ? amount : 0, seasonAmt: isFinite(seasonAmt) ? seasonAmt : 0, seasonal: true, freq: pick.freq, start, end }
          : { kind: pick.kind, name, amount, seasonAmt: null, seasonal: false, freq: pick.freq, start, end };
        if (editing) Object.assign(editing, fields); else bz.items.push({ id: uid(), ...fields });
        save(); render(); bizSheet(); toast(editing ? 'Saved' : 'Added');
      };
      if (editing) $('#biDel', root).onclick = () => {
        if (!confirm(`Delete “${editing.name}”?`)) return;
        bz.items = bz.items.filter((x) => x !== editing); save(); render(); bizSheet();
      };
    });
  }

  // ---------------------------------------------------------------- foldable home sections
  /** Puts every section in the open/closed state the user left it in. */
  function applyFolds() {
    const c = state.settings.collapsed || {};
    document.querySelectorAll('[data-fold]').forEach((sec) => {
      const key = sec.dataset.fold;
      const closed = !!c[`fold:${key}`] && !(key === 'accounts' && reordering);
      sec.classList.toggle('closed', closed);
      sec.querySelector('.fold-head').setAttribute('aria-expanded', String(!closed));
    });
  }
  document.addEventListener('click', (e) => {
    const h = e.target.closest('[data-fold-toggle]');
    if (!h) return;
    const sec = h.closest('[data-fold]'), key = `fold:${sec.dataset.fold}`;
    state.settings.collapsed = { ...(state.settings.collapsed || {}), [key]: !sec.classList.contains('closed') };
    save();
    applyFolds();
  });

  function breakdown(list, total, centerLabel, emptyText, kind) {
    const byType = {};
    for (const a of list) {
      const l = latest(a); if (!l || Math.abs(l.balance) <= 0) continue;
      byType[a.type] = (byType[a.type] || 0) + Math.abs(l.balance);
    }
    const segs = Object.entries(byType).sort((x, y) => y[1] - x[1])
      .map(([t, v]) => ({ label: TYPES[t]?.label || t, value: v, color: TYPES[t]?.color || '#888' }));
    if (segs.length) {
      donut($('#donut'), segs, centerLabel, moneyShort(total));
      $('#legend').innerHTML = segs.map((s) => `<li><span class="dot" style="background:${s.color};color:${s.color}"></span><span class="name">${esc(s.label)}<small>${moneyShort(s.value)}</small></span><span class="pct">${((s.value / total) * 100).toFixed(1)}%</span></li>`).join('')
        + `<li><button class="see-all" data-open="${kind}">See all ${list.length} account${list.length === 1 ? '' : 's'} ›</button></li>`;
    } else {
      donut($('#donut'), [{ value: 1, color: 'rgba(255,255,255,.08)' }], centerLabel, '$0');
      $('#legend').innerHTML = `<li class="muted">${emptyText}</li>`;
    }
  }

  // ---------------------------------------------------------------- growth section
  const GROWTH_PERIODS = [['1M', '1 month'], ['3M', '3 months'], ['6M', '6 months'], ['YTD', 'This year'], ['1Y', '1 year'], ['ALL', 'All time']];

  /** Average monthly change in net worth over the last year (or as much history as there is). */
  function avgMonthly() {
    const fd = firstDate();
    if (!fd) return null;
    const yearAgo = addDays(today(), -365);
    const from = fd > yearAgo ? fd : yearAgo;
    const days = (ms(today()) - ms(from)) / DAY;
    if (days < 28) return null;
    const months = days / 30.4375;
    return { v: (netAt(today()) - netAt(from)) / months, months: Math.max(1, Math.round(months)) };
  }

  function renderGrowth(total) {
    const fd = firstDate();
    const rows = GROWTH_PERIODS.map(([k, label]) => {
      const start = k === 'ALL' ? fd : rangeStart(k);
      if (!fd || start < fd || start >= today()) return { label, none: true };
      const v0 = netAt(start), d = total - v0;
      return { label, d, p: v0 ? d / Math.abs(v0) : NaN };
    });
    // bars are scaled against the biggest move so the periods are easy to compare
    const maxP = Math.max(1e-9, ...rows.filter((r) => !r.none && isFinite(r.p)).map((r) => Math.abs(r.p)));
    $('#growth').innerHTML = rows.map((r) => {
      if (r.none) return `<div class="g-tile none"><div class="g-k">${r.label}</div><div class="g-v">—</div><div class="g-d">not enough history</div></div>`;
      const cls = r.d >= 0 ? 'up' : 'down';
      const w = isFinite(r.p) ? Math.max(4, Math.abs(r.p) / maxP * 100) : 0;
      return `<div class="g-tile"><div class="g-k">${r.label}</div><div class="g-v ${cls}">${pct(r.p)}</div>
        <div class="gr-bar"><span class="${cls}" style="width:${w.toFixed(1)}%"></span></div><div class="g-d">${signedShort(r.d)}</div></div>`;
    }).join('');
    const avg = avgMonthly();
    let line = avg ? `Average change: <b class="${avg.v >= 0 ? 'up' : 'down'}">${signedShort(avg.v)}/month</b> over the last ${avg.months} month${avg.months === 1 ? '' : 's'}` : 'Keep updating your balances to see your average monthly change.';
    if (fd) {
      const days = (ms(today()) - ms(fd)) / DAY, v0 = netAt(fd);
      if (days >= 90 && v0 > 0 && total > 0) line += ` · about <b>${pct((total / v0) ** (365 / days) - 1)}</b> a year`;
    }
    $('#growthAvg').innerHTML = line;
  }

  // ---------------------------------------------------------------- growth estimator
  const FC_YEARS = [1, 5, 10, 15, 20, 25, 30];
  const FC_RATES = [0, 4, 7, 10, 12];
  const fcSettings = () => (state.settings.fc ||= { rate: 7, years: 10, monthly: null });

  /** Month-by-month projection: growth compounds monthly on a positive balance, then the monthly addition. */
  function project(start, monthly, rate, years) {
    const m = (1 + rate / 100) ** (1 / 12) - 1;
    const step = years <= 5 ? 1 : 12;
    const now = new Date();
    const at = (i) => isoDate(new Date(now.getFullYear(), now.getMonth() + i, Math.min(now.getDate(), 28)));
    let v = start, base = start;
    const pts = [{ d: today(), v, base }];
    for (let i = 1; i <= years * 12; i++) {
      v = (v > 0 ? v * (1 + m) : v) + monthly;
      base += monthly;
      if (i % step === 0) pts.push({ d: at(i), v, base });
    }
    return pts.map((p) => ({ ...p, t: ms(p.d) }));
  }

  function renderForecast(total, { animate = true } = {}) {
    if (total == null) total = netAt(today());
    const fc = fcSettings();
    const avg = avgMonthly();
    const avgV = Math.round(avg?.v ?? 0);
    const monthly = fc.monthly ?? avgV;
    const pts = project(total, monthly, fc.rate, fc.years);
    const end = pts[pts.length - 1];
    const added = monthly * 12 * fc.years;
    const growth = end.v - total - added;
    const endYear = new Date().getFullYear() + fc.years;
    $('#sum-forecast').textContent = `${fc.years}Y → ${moneyShort(end.v)}`;
    const head = () => {
      $('#fcLabel').textContent = `Estimated net worth in ${fc.years} year${fc.years === 1 ? '' : 's'} (${endYear})`;
      $('#fcTotal').textContent = money(end.v);
    };
    head();
    $('#fcBreak').innerHTML = `
      <span><i style="background:#7C5CFF"></i>Today ${moneyShort(total)}</span>
      <span><i style="background:#00D4FF"></i>You add ${signedShort(added)}</span>
      <span><i style="background:#00E096"></i>Growth ${signedShort(growth)}</span>`;
    areaChart($('#fcChart'), pts, {
      height: 170, animate,
      colors: ['#7C5CFF', '#00D4FF', '#00E096'],
      labels: ['Now', String(endYear)],
      extra: [{ pts: pts.map((p) => ({ t: p.t, v: p.base })), color: 'rgba(255,255,255,.4)' }],
      onScrub: (p) => {
        if (!p) return head();
        $('#fcLabel').textContent = p.d === today() ? 'Today' : `By ${fmtDate(p.d, { month: 'short', year: 'numeric' })}`;
        $('#fcTotal').textContent = money(p.v);
      },
    });
    // build the chip rows once, then only move the highlight (so a tap is never lost to a redraw)
    if (!$('#fcYears').children.length) $('#fcYears').innerHTML = FC_YEARS.map((y) => `<button data-years="${y}">${y}Y</button>`).join('');
    if (!$('#fcRates').children.length) $('#fcRates').innerHTML = FC_RATES.map((r) => `<button data-rate="${r}">${r}%</button>`).join('');
    $('#fcYears').querySelectorAll('button').forEach((b) => b.classList.toggle('active', +b.dataset.years === fc.years));
    $('#fcRates').querySelectorAll('button').forEach((b) => b.classList.toggle('active', +b.dataset.rate === fc.rate));
    $('#fcRateVal').textContent = `${fc.rate}%`;
    $('#fcRate').value = fc.rate;
    const inp = $('#fcMonthly');
    if (document.activeElement !== inp) inp.value = state.settings.hide ? '' : String(monthly);
    inp.placeholder = state.settings.hide ? '••••' : '0';
    $('#fcHint').innerHTML = (avg ? `Your average is <b>${signedShort(avg.v)}/month</b>.` : 'Not enough history yet for an average — type an amount.')
      + (fc.monthly != null && avg ? ' <button class="link-inline" id="fcUseAvg">Use my average</button>' : '');
    const ua = $('#fcUseAvg');
    if (ua) ua.onclick = () => { fc.monthly = null; save(); renderForecast(); };
  }

  function groupHTML(key, label, list, totalText, accent) {
    if (!list.length) return '';
    const open = reordering || !state.settings.collapsed?.[key];
    return `<div class="group glass ${open ? 'open' : ''}" data-group="${key}">
      <button class="group-head" data-toggle="${key}" aria-expanded="${open}">
        <span class="g-bar" style="background:${accent}"></span>
        <span class="g-title">${label}</span><span class="g-count">${list.length}</span>
        <span class="g-total">${totalText}</span>${ICONS.chev}
      </button>
      <div class="group-body"><div class="group-inner"><div class="group-list" data-list="${key}">${list.map(accountRow).join('')}</div></div></div>
    </div>`;
  }

  /** Accounts are displayed in array order. Older data was shown sorted by balance, so keep that look once. */
  function ensureOrder() {
    if (state.settings.ordered) return;
    state.accounts.sort((a, b) => (latest(b)?.balance || 0) - (latest(a)?.balance || 0));
    state.settings.ordered = true;
    save();
  }

  /** Drag-to-reorder within one group, driven by the grip handle (works with touch, pen and mouse). */
  function startDrag(e, handle) {
    e.preventDefault();
    const row = handle.closest('.acct'), list = row.parentNode;
    const rows = [...list.children];
    const from = rows.indexOf(row);
    const rects = rows.map((r) => r.getBoundingClientRect());
    const gap = rows.length > 1 ? rects[1].top - rects[0].bottom : 0;
    const shift = rects[from].height + gap;
    const minDy = rects[0].top - rects[from].top;
    const maxDy = rects[rects.length - 1].bottom - rects[from].bottom;
    const y0 = e.clientY;
    let to = from;
    row.classList.add('dragging');
    list.classList.add('is-dragging');
    handle.setPointerCapture?.(e.pointerId);

    const move = (ev) => {
      const dy = Math.max(minDy, Math.min(maxDy, ev.clientY - y0));
      row.style.transform = `translateY(${dy}px) scale(1.03)`;
      const center = rects[from].top + rects[from].height / 2 + dy;
      to = rows.filter((r, i) => i !== from && rects[i].top + rects[i].height / 2 < center).length;
      rows.forEach((r, i) => {
        if (i === from) return;
        const s = i < from && i >= to ? shift : i > from && i <= to ? -shift : 0;
        r.style.transform = s ? `translateY(${s}px)` : '';
      });
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      if (to !== from) {
        const ids = rows.map((r) => r.dataset.acct);
        ids.splice(to, 0, ids.splice(from, 1)[0]);
        applyOrder(ids);
        navigator.vibrate?.(8);
      }
      render();
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  function applyOrder(groupIds) {
    const rank = new Map(groupIds.map((id, i) => [id, i]));
    const inGroup = state.accounts.filter((a) => rank.has(a.id)).sort((a, b) => rank.get(a.id) - rank.get(b.id));
    let k = 0;
    state.accounts = state.accounts.map((a) => (rank.has(a.id) ? inGroup[k++] : a));
    save();
  }

  function accountRow(a) {
    const l = latest(a);
    const pts = accountSeries(a, range);
    const b0 = pts[0]?.v ?? l?.balance ?? 0;
    const delta = (l?.balance ?? 0) - b0;
    // For debts, a falling balance is good news.
    const good = isLiab(a) ? delta <= 0 : delta >= 0;
    const sub = [a.institution, a.plaid?.mask ? '••' + a.plaid.mask : TYPES[a.type]?.label].filter(Boolean).join(' · ');
    const bad = a.plaid && state.plaid.items.find((i) => i.id === a.plaid.itemId)?.error;
    const badge = a.plaid ? `<span class="auto ${bad ? 'bad' : ''}" title="${bad ? 'Needs reconnecting' : 'Updates automatically'}">${ICONS.link}</span>` : '';
    return `<div class="acct" role="button" tabindex="0" data-acct="${a.id}">
      <div class="acct-icon" style="background:linear-gradient(135deg, ${a.color}, ${a.color}88);box-shadow:0 4px 16px ${a.color}55">${esc(initials(a.name))}</div>
      <div class="acct-main"><div class="acct-name">${esc(a.name)}</div><div class="acct-sub">${badge}${esc(sub)}</div></div>
      ${reordering ? '' : sparkline(pts, a.color)}
      <div class="acct-right">
        <div class="acct-bal">${isLiab(a) ? '−' : ''}${money(Math.abs(l?.balance ?? 0))}</div>
        <div class="acct-chg ${good ? 'up' : 'down'}">${delta === 0 ? '<span class="muted">no change</span>' : signed(delta)}</div>
      </div>
      ${reordering ? `<span class="grip" aria-label="Drag to reorder">${ICONS.grip}</span>` : ''}
    </div>`;
  }

  // ---------------------------------------------------------------- sheets
  const sheet = $('#sheet'), sheetBody = $('#sheetBody');
  function openSheet(html, onMount) {
    sheetBody.innerHTML = `<div class="sheet-body">${html}</div>`;
    sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
    $('.sheet-panel').scrollTop = 0;
    onMount && onMount(sheetBody);
  }
  const panel = $('.sheet-panel'), backdrop = $('.sheet-backdrop');
  function resetDrag() {
    sheet.classList.remove('dragging');
    panel.style.transform = ''; backdrop.style.opacity = '';
  }
  function closeSheet() {
    resetDrag();
    sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); document.activeElement?.blur();
  }
  let suppressClick = false;
  sheet.addEventListener('click', (e) => {
    if (suppressClick) { suppressClick = false; return; }
    if (e.target.closest('[data-close]')) closeSheet();
  });

  // Swipe down to dismiss, like an iOS sheet: drag the bar at the top, or anywhere on the
  // panel once it is scrolled to the top. Far enough or fast enough closes; otherwise it springs back.
  (() => {
    let start = null; // { y, t, fromBar, scroll }
    let dy = 0, dragging = false, trail = []; // recent [time, dy] samples for flick speed
    const skip = (el) => el.closest('input, select, textarea, .switch, .grip');
    sheet.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || skip(e.target)) { start = null; return; }
      start = { y: e.touches[0].clientY, t: performance.now(), fromBar: !!e.target.closest('.grab-zone'), scroll: panel.scrollTop };
      dy = 0; dragging = false; trail = [];
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (!start) return;
      dy = e.touches[0].clientY - start.y;
      if (!dragging) {
        if (Math.abs(dy) < 6) return;
        // Only start when pulling down, and (from the bar, or the content was already at the top).
        if (dy > 0 && (start.fromBar || (start.scroll <= 0 && panel.scrollTop <= 0))) {
          dragging = true; sheet.classList.add('dragging'); start.y += 6; dy -= 6;
        } else { start = null; return; }
      }
      e.preventDefault(); // stop the page from scrolling while dragging
      const now = performance.now();
      trail.push([now, dy]);
      while (trail.length > 2 && now - trail[0][0] > 100) trail.shift();
      const d = Math.max(0, dy) + Math.min(0, dy) * 0.2; // a little rubber-band when pushed up
      panel.style.transform = `translateY(${d}px)`;
      backdrop.style.opacity = String(Math.max(0, 1 - d / panel.offsetHeight));
    }, { passive: false });
    const end = () => {
      if (!start) return;
      if (dragging) {
        suppressClick = true; setTimeout(() => (suppressClick = false), 400);
        const [t0, d0] = trail[0] || [start.t, 0];
        const v = (dy - d0) / Math.max(1, performance.now() - t0); // speed over the last ~0.1s, px per ms
        sheet.classList.remove('dragging');
        if (dy > Math.min(160, panel.offsetHeight * 0.25) || (v > 0.4 && dy > 24)) closeSheet();
        else { panel.style.transform = ''; backdrop.style.opacity = ''; }
      }
      start = null; dragging = false;
    };
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('touchcancel', end);
  })();

  /** Plays the full-screen 16-bit celebration unless it has been switched off in Settings. */
  function celebrate() {
    if (state.settings.celebrate === false) return;
    setTimeout(() => window.Celebrate?.play(), 250);
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function accountForm(a) {
    const editing = !!a;
    a = a || { name: '', institution: '', type: 'brokerage', color: SWATCHES[state.accounts.length % SWATCHES.length] };
    const typeOpts = Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === a.type ? 'selected' : ''}>${t.label}${t.liability ? ' (debt)' : ''}</option>`).join('');
    openSheet(`
      <h3>${editing ? 'Edit account' : 'Add account'}</h3>
      <div class="field"><label for="fName">Account name</label><input id="fName" placeholder="e.g. Robinhood Individual" value="${esc(a.name)}" autocomplete="off"/></div>
      <div class="field"><label for="fInst">Institution</label><input id="fInst" placeholder="e.g. Robinhood, Chase, Fidelity" value="${esc(a.institution)}" autocomplete="off"/></div>
      <div class="field"><label for="fType">Type</label><select id="fType">${typeOpts}</select></div>
      ${editing ? '' : `<div class="field"><label for="fBal">Current balance</label><div class="money-input"><input id="fBal" inputmode="decimal" placeholder="0.00"/></div>
        <p class="hint">For credit cards and loans, enter the amount you owe.</p></div>`}
      <div class="field"><label>Color</label><div class="swatches" id="fSw">${SWATCHES.map((c) => `<button type="button" class="swatch ${c === a.color ? 'sel' : ''}" data-c="${c}" style="background:${c};color:${c}"></button>`).join('')}</div></div>
      <button class="primary-btn" id="fSave">${editing ? 'Save changes' : 'Add account'}</button>
    `, (root) => {
      let color = a.color;
      $('#fSw', root).onclick = (e) => {
        const b = e.target.closest('.swatch'); if (!b) return;
        color = b.dataset.c; root.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('sel', s === b));
      };
      $('#fSave', root).onclick = () => {
        const name = $('#fName', root).value.trim();
        if (!name) { toast('Give the account a name'); $('#fName', root).focus(); return; }
        const fields = { name, institution: $('#fInst', root).value.trim(), type: $('#fType', root).value, color };
        if (editing) {
          Object.assign(a, fields);
        } else {
          const bal = parseMoney($('#fBal', root).value);
          const acct = { id: uid(), ...fields, history: [] };
          setBalance(acct, today(), isFinite(bal) ? Math.abs(bal) * (TYPES[fields.type].liability ? 1 : Math.sign(bal) || 1) : 0);
          state.accounts.push(acct);
        }
        save(); closeSheet(); render(); toast(editing ? 'Saved' : 'Account added');
        if (!editing) celebrate();
      };
      if (!editing) setTimeout(() => $('#fName', root).focus(), 350);
    });
  }

  /** Full-screen list of every asset (or every liability) with its share of the total. */
  function groupSheet(kind) {
    const liab = kind === 'liabs';
    const list = state.accounts.filter((a) => isLiab(a) === liab && latest(a));
    const total = list.reduce((s, a) => s + Math.abs(latest(a).balance), 0);
    const rows = [...list].sort((a, b) => Math.abs(latest(b).balance) - Math.abs(latest(a).balance)).map((a) => {
      const v = Math.abs(latest(a).balance), share = total ? v / total : 0;
      return `<button class="gs-row" data-acct="${a.id}">
        <div class="acct-icon" style="background:linear-gradient(135deg, ${a.color}, ${a.color}88)">${esc(initials(a.name))}</div>
        <div class="gs-main">
          <div class="gs-top"><span class="gs-name">${esc(a.name)}</span><span class="gs-bal">${liab ? '−' : ''}${money(v)}</span></div>
          <div class="gs-bar"><span style="width:${(share * 100).toFixed(1)}%;background:${a.color}"></span></div>
          <div class="gs-sub"><span>${esc([a.institution, TYPES[a.type]?.label].filter(Boolean).join(' · '))}</span><span>${(share * 100).toFixed(1)}%</span></div>
        </div></button>`;
    }).join('');
    openSheet(`
      <h3>${liab ? 'Liabilities' : 'Assets'}</h3>
      <div class="gs-total ${liab ? 'down' : 'up'}">${liab && total ? '−' : ''}${money(total)}</div>
      <p class="hint">${list.length} account${list.length === 1 ? '' : 's'} · tap one to open it</p>
      <div class="gs-list">${rows || `<p class="muted">No ${liab ? 'liabilities' : 'assets'} yet.</p>`}</div>
      <button class="ghost-btn" id="gsAdd">Add ${liab ? 'a liability' : 'an asset'}</button>
    `, (r) => {
      r.querySelector('.gs-list').onclick = (e) => { const b = e.target.closest('[data-acct]'); if (b) accountDetail(b.dataset.acct); };
      $('#gsAdd', r).onclick = addChooser;
    });
  }

  function accountDetail(id) {
    const a = state.accounts.find((x) => x.id === id); if (!a) return;
    const l = latest(a);
    const hist = [...a.history].reverse();
    openSheet(`
      <div class="detail-top">
        <div class="acct-icon" style="background:linear-gradient(135deg, ${a.color}, ${a.color}88)">${esc(initials(a.name))}</div>
        <div class="acct-main"><div class="acct-name">${esc(a.name)}</div><div class="acct-sub">${esc([a.institution, TYPES[a.type]?.label].filter(Boolean).join(' · '))}</div></div>
      </div>
      <div><div class="detail-bal">${isLiab(a) ? '−' : ''}${money(Math.abs(l?.balance ?? 0))}</div>
        <div class="muted small">Updated ${l ? fmtDate(l.date) : 'never'}</div></div>
      ${a.plaid ? `<div class="linked-note">${ICONS.link}<span>Connected with Plaid${a.plaid.mask ? ` · ••${esc(a.plaid.mask)}` : ''}. Updates automatically — you can still type a balance below.</span></div>` : ''}
      ${a.plaid?.zero ? `<div class="linked-note held">${ICONS.sync}<span>${esc(a.institution || 'The bank')} sent $0 at ${new Date(a.plaid.zero.since).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. Banks often do that during their overnight update, so this is the last real balance. It updates once the bank sends one. If it really is $0, type 0 below.</span></div>` : ''}
      <div class="detail-chart"><svg id="dChart" class="chart"></svg></div>
      <div class="field"><label for="dBal">New balance</label><div class="money-input"><input id="dBal" inputmode="decimal" placeholder="${l ? l.balance.toFixed(2) : '0.00'}"/></div></div>
      <div class="field"><label for="dDate">As of</label><input id="dDate" type="date" value="${today()}" max="${today()}"/></div>
      <button class="primary-btn" id="dSave">Update balance</button>
      <h2 style="margin-top:6px">History</h2>
      <ul class="history">${hist.map((h) => `<li><span>${fmtDate(h.date)}</span><span><span class="h-val">${money(h.balance)}</span><button class="del" data-del="${h.date}" aria-label="Delete entry">×</button></span></li>`).join('')}</ul>
      ${a.plaid ? '<button class="ghost-btn" id="dUnlink">Stop automatic updates</button>' : ''}
      <div class="btn-row"><button class="ghost-btn" id="dEdit">Edit</button><button class="danger-btn" id="dDelete">Delete</button></div>
    `, (root) => {
      if (a.plaid) $('#dUnlink', root).onclick = () => {
        if (!confirm(`Stop updating “${a.name}” automatically? It stays as a manual account with its history.`)) return;
        delete a.plaid; save(); render(); accountDetail(a.id); toast('Now a manual account');
      };
      requestAnimationFrame(() => areaChart($('#dChart', root), accountSeries(a, 'ALL'), { height: 150, colors: [a.color + 'aa', a.color, a.color], axis: true }));
      $('#dSave', root).onclick = () => {
        const v = parseMoney($('#dBal', root).value);
        if (!isFinite(v)) { toast('Enter a balance'); return; }
        const d = $('#dDate', root).value || today();
        setBalance(a, d, isLiab(a) ? Math.abs(v) : v);
        save(); render(); accountDetail(a.id); toast('Balance updated');
        celebrate();
      };
      root.querySelector('.history').onclick = (e) => {
        const b = e.target.closest('[data-del]'); if (!b) return;
        if (a.history.length === 1) { toast('An account needs at least one balance'); return; }
        a.history = a.history.filter((h) => h.date !== b.dataset.del);
        save(); render(); accountDetail(a.id);
      };
      $('#dEdit', root).onclick = () => accountForm(a);
      $('#dDelete', root).onclick = () => {
        if (!confirm(`Delete “${a.name}” and all of its history?`)) return;
        state.accounts = state.accounts.filter((x) => x.id !== a.id);
        save(); closeSheet(); render(); toast('Account deleted');
      };
    });
  }

  function quickUpdate() {
    const rows = state.accounts.map((a) => `
      <div class="quick-row">
        <div class="acct-icon" style="background:linear-gradient(135deg, ${a.color}, ${a.color}88)">${esc(initials(a.name))}</div>
        <div class="q-name">${esc(a.name)}<div class="acct-sub">${esc(a.institution || TYPES[a.type]?.label)}</div></div>
        <div class="money-input"><input data-q="${a.id}" inputmode="decimal" value="${latest(a) ? latest(a).balance.toFixed(2) : ''}"/></div>
      </div>`).join('');
    openSheet(`
      <h3>Update balances</h3>
      <p class="hint">Open Robinhood (and your other apps), then type in today’s totals. Only changed values are recorded.</p>
      <div class="field"><label for="qDate">As of</label><input id="qDate" type="date" value="${today()}" max="${today()}"/></div>
      ${rows}
      <button class="primary-btn" id="qSave">Save all</button>
    `, (root) => {
      root.querySelectorAll('[data-q]').forEach((inp) => inp.addEventListener('focus', () => inp.select()));
      $('#qSave', root).onclick = () => {
        const d = $('#qDate', root).value || today();
        let n = 0;
        root.querySelectorAll('[data-q]').forEach((inp) => {
          const a = state.accounts.find((x) => x.id === inp.dataset.q);
          const v = parseMoney(inp.value);
          if (!a || !isFinite(v)) return;
          const cur = balanceAt(a, d);
          const nv = isLiab(a) ? Math.abs(v) : v;
          if (cur == null || Math.abs(cur - nv) > 0.004) { setBalance(a, d, nv); n++; }
        });
        save(); closeSheet(); render();
        toast(n ? `Updated ${n} account${n > 1 ? 's' : ''}` : 'No changes');
        if (n) celebrate();
      };
    });
  }

  function settingsSheet() {
    const on = !!state.settings.faceId;
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const banks = state.plaid.items.length;
    const bankSub = !plaidReady() ? 'Not set up — update balances automatically'
      : banks ? `${banks} connected · updated ${ago(state.plaid.lastSync)}` : 'Ready — connect your first account';
    const bad = state.plaid.items.some((i) => i.error);
    // one row of an iOS-style grouped list
    const row = ({ id = '', icon, color, title, sub = '', right = '', tag = 'div', cls = '' }) => `
      <${tag} class="set-row ${cls}" ${id ? `id="${id}"` : ''}>
        <span class="set-ic" style="--ic:${color}">${ICONS[icon]}</span>
        <span class="set-text"><span class="set-title">${title}</span>${sub ? `<span class="set-sub" ${id ? `id="${id}Sub"` : ''}>${sub}</span>` : ''}</span>
        ${right}
      </${tag}>`;
    const toggle = (id, checked, label) => `<label class="switch"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''} aria-label="${label}"/><span></span></label>`;
    const chevron = `<span class="set-chev">${ICONS.chev}</span>`;
    const opened = (state.settings.setOpen ||= {});
    const homeSummary = () => {
      const shown = HOME_SECTIONS.filter((x) => !homeHidden()[x.key]).length;
      return shown === HOME_SECTIONS.length ? 'All sections shown' : `${shown} of ${HOME_SECTIONS.length} sections shown`;
    };
    const secSummary = () => `Face ID ${state.settings.faceId ? 'on' : 'off'} · Balances ${state.settings.hide ? 'hidden' : 'shown'}`;
    const partySummary = () => (state.settings.celebrate !== false ? 'On · 4 animations take turns' : 'Off');
    // a drop-down section: a header row with a summary, and a body that slides open
    const section = (key, icon, color, title, summary, inner) => `
      <div class="set-sec ${opened[key] ? 'open' : ''}" data-sec="${key}">
        <button class="set-sec-head" aria-expanded="${!!opened[key]}">
          <span class="set-ic" style="--ic:${color}">${ICONS[icon]}</span>
          <span class="set-text"><span class="set-title">${title}</span><span class="set-sub" id="ssum-${key}">${summary}</span></span>
          <span class="set-sec-chev">${ICONS.chev}</span>
        </button>
        <div class="set-sec-body"><div class="set-sec-inner">${inner}</div></div>
      </div>`;

    openSheet(`
      <h3>Settings</h3>

      ${section('security', 'shield', '#34c759', 'Security &amp; privacy', secSummary(), `
        ${row({ id: 'fid', icon: 'face', color: '#34c759', title: 'Face ID lock', sub: 'Ask for Face ID when the app opens', right: toggle('sFace', on, 'Face ID lock') })}
        ${row({ icon: 'eyeOff', color: '#5e5ce6', title: 'Hide balances', sub: 'Show •••• instead of amounts', right: toggle('sHide', state.settings.hide, 'Hide balances') })}`)}

      ${section('home', 'layout', '#5e5ce6', 'Home screen', homeSummary(), `
        ${HOME_SECTIONS.map((x) => row({ icon: x.icon, color: x.color, title: x.title, sub: x.sub, right: toggle(`home-${x.key}`, !homeHidden()[x.key], `Show ${x.title}`) })).join('')}
        <div class="set-row set-actions"><button class="chip-btn alt" id="homeAll">Show all</button></div>`)}

      ${section('accounts', 'bank', '#00b8d9', 'Accounts', bad ? '<span class="down">A bank needs reconnecting</span>' : bankSub, `
        ${row({ id: 'sPlaid', tag: 'button', icon: 'bank', color: '#00b8d9', title: 'Bank connections', sub: 'Plaid server, connected banks, reconnect', right: chevron })}`)}

      ${section('party', 'coin', '#ffb020', 'Celebrations', partySummary(), `
        ${row({ icon: 'coin', color: '#ffb020', title: 'Play celebrations', sub: 'When you add or update an account', right: toggle('sParty', state.settings.celebrate !== false, 'Celebrations') })}
        <div class="set-row set-previews">
          <span class="set-ic" style="--ic:#ff4d9d">${ICONS.play}</span>
          <span class="set-text"><span class="set-title">Preview</span>
            <span class="party-chips">
              <button data-party="coins"><b>💰</b>Coins</button>
              <button data-party="god"><b>⚡</b>Thunder</button>
              <button data-party="rocket"><b>🚀</b>Rocket</button>
              <button data-party="sumo"><b>🤼</b>Sumo</button>
            </span>
          </span>
        </div>
        <p class="set-note">The four animations take turns. Sound plays when your ringer is on.</p>`)}

      ${section('data', 'download', '#0a84ff', 'Data &amp; backup', 'Back up, restore, import, demo data', `
        ${row({ id: 'sExport', tag: 'button', icon: 'download', color: '#0a84ff', title: 'Back up data', sub: 'Save a copy to Files or iCloud Drive', right: chevron })}
        ${row({ id: 'sImport', tag: 'button', icon: 'upload', color: '#0a84ff', title: 'Restore from backup', sub: 'Replace everything with a saved copy', right: chevron })}
        ${row({ id: 'sCsv', tag: 'button', icon: 'table', color: '#30b0c7', title: 'Import from a spreadsheet', sub: 'CSV file with dates and balances', right: chevron })}
        ${row({ id: 'sDemo', tag: 'button', icon: 'spark', color: '#af52de', title: 'Load demo data', sub: 'Try the app with sample accounts', right: chevron })}
        <p class="set-note">Spreadsheet columns: <code>date, account, balance</code>, plus an optional type (brokerage, retirement, crypto, checking, savings, credit, loan…). Dates look like 2026-11-17.</p>`)}

      ${standalone ? '' : section('app', 'phone', '#8e8e93', 'App', 'Add to your Home Screen', `
        ${row({ icon: 'phone', color: '#8e8e93', title: 'Add to Home Screen', sub: 'In Safari: Share → Add to Home Screen' })}`)}

      <div class="set-group set-gap">
        <button class="set-row danger" id="sClear"><span class="set-ic" style="--ic:#ff3b5c">${ICONS.trash}</span><span class="set-text"><span class="set-title">Erase all data</span></span></button>
      </div>
      <p class="set-foot center">Net Worth keeps your data on this device only.</p>

      <input type="file" id="sFile" accept=".json,application/json" hidden/>
      <input type="file" id="sCsvFile" accept=".csv,text/csv,text/plain" hidden/>
    `, (root) => {
      HOME_SECTIONS.forEach((x) => {
        $(`#home-${x.key}`, root).onchange = (e) => {
          const off = homeHidden();
          if (e.target.checked) delete off[x.key]; else off[x.key] = true;
          save(); render();
          $('#ssum-home', root).textContent = homeSummary();
        };
      });
      $('#homeAll', root).onclick = () => {
        state.settings.homeHidden = {};
        HOME_SECTIONS.forEach((x) => { $(`#home-${x.key}`, root).checked = true; });
        save(); render();
        $('#ssum-home', root).textContent = homeSummary();
        toast('All home sections shown');
      };
      root.querySelectorAll('.set-sec-head').forEach((h) => (h.onclick = () => {
        const sec = h.closest('.set-sec'), key = sec.dataset.sec;
        opened[key] = !sec.classList.contains('open');
        sec.classList.toggle('open', opened[key]);
        h.setAttribute('aria-expanded', String(opened[key]));
        save();
      }));
      const refreshSummaries = () => {
        $('#ssum-security', root).textContent = secSummary();
        $('#ssum-party', root).textContent = partySummary();
      };
      $('#sHide', root).onchange = (e) => { state.settings.hide = e.target.checked; save(); render(); refreshSummaries(); };
      $('#sParty', root).onchange = (e) => { state.settings.celebrate = e.target.checked; save(); refreshSummaries(); };
      root.querySelectorAll('[data-party]').forEach((b) => (b.onclick = () => { closeSheet(); window.Celebrate?.play(b.dataset.party); }));
      const sw = $('#sFace', root);
      faceIdAvailable().then((ok) => {
        if (ok || state.settings.faceId) return;
        sw.disabled = true;
        $('#fidSub', root).textContent = 'Available when opened from your Home Screen (iOS 16+)';
      });
      sw.onchange = async () => {
        sw.disabled = true;
        try {
          if (sw.checked) { await enableFaceId(); toast('Face ID lock is on'); }
          else { await verifyFaceId(); state.settings.faceId = null; save(); toast('Face ID lock is off'); }
        } catch (e) {
          sw.checked = !sw.checked;
          if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') toast("Couldn't set up Face ID");
        } finally { sw.disabled = false; refreshSummaries(); }
      };
      $('#sPlaid', root).onclick = () => plaidSettings(true);
      $('#sExport', root).onclick = exportData;
      $('#sImport', root).onclick = () => $('#sFile', root).click();
      $('#sCsv', root).onclick = () => $('#sCsvFile', root).click();
      $('#sFile', root).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const data = JSON.parse(await f.text());
          if (!Array.isArray(data.accounts)) throw new Error('bad file');
          if (!confirm('Replace all current data with this backup?')) return;
          const keep = { faceId: state.settings.faceId, plaidUrl: state.settings.plaidUrl, plaidCode: state.settings.plaidCode };
          state = {
            accounts: data.accounts,
            settings: { ...state.settings, ...(data.settings || {}), ...keep },
            plaid: data.plaid?.items ? { items: data.plaid.items, lastSync: 0 } : state.plaid,
            cash: data.cash || state.cash,
            budget: data.budget || state.budget,
            bizGoals: data.bizGoals || state.bizGoals,
            biz: data.biz || state.biz,
          };
          save(); closeSheet(); render(); toast('Backup restored');
        } catch { toast('That file is not a valid backup'); }
      };
      $('#sCsvFile', root).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        const n = importCSV(await f.text());
        save(); closeSheet(); render(); toast(n ? `Imported ${n} balance${n > 1 ? 's' : ''}` : 'Nothing imported');
      };
      $('#sDemo', root).onclick = () => {
        if (state.accounts.length && !confirm('Replace your data with demo data?')) return;
        loadDemo(); closeSheet();
      };
      $('#sClear', root).onclick = () => {
        if (!confirm('Erase all accounts and history from this device?')) return;
        eraseAll(); closeSheet(); render(); toast('All data erased');
      };
    });
  }

  async function exportData() {
    const json = JSON.stringify({ app: 'networth', version: 1, exported: new Date().toISOString(), ...state,
      settings: { ...state.settings, plaidCode: undefined, faceId: undefined } }, null, 2);
    const name = `networth-backup-${today()}.json`;
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Net Worth backup' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(file);
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function importCSV(text) {
    let n = 0;
    for (const raw of text.split(/\r?\n/)) {
      const cols = raw.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length < 3 || !/^\d{4}-\d{2}-\d{2}$/.test(cols[0])) continue; // skips header + junk
      const [date, name, balStr, typeStr] = cols;
      const bal = parseMoney(balStr);
      if (!name || !isFinite(bal)) continue;
      let a = state.accounts.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!a) {
        const type = TYPES[typeStr?.toLowerCase()] ? typeStr.toLowerCase() : 'other';
        a = { id: uid(), name, institution: '', type, color: SWATCHES[state.accounts.length % SWATCHES.length], history: [] };
        state.accounts.push(a);
      }
      setBalance(a, date, isLiab(a) ? Math.abs(bal) : bal);
      n++;
    }
    return n;
  }

  function loadDemo() {
    const defs = [
      ['Robinhood Individual', 'Robinhood', 'brokerage', '#00E096', 24500, 0.004, 0.025],
      ['Robinhood Roth IRA', 'Robinhood', 'retirement', '#00D4FF', 18200, 0.003, 0.018],
      ['Crypto', 'Robinhood', 'crypto', '#FFB020', 4200, 0.004, 0.07],
      ['Checking', 'Chase', 'checking', '#4D7CFF', 6800, 0, 0.05],
      ['High-Yield Savings', 'Ally', 'savings', '#C64DFF', 15000, 0.0008, 0.002],
      ['Sapphire Card', 'Chase', 'credit', '#FF4D9D', 1900, 0, 0.18],
      ['Car Loan', 'Ally', 'auto', '#FFC23D', 18500, -0.006, 0],
    ];
    const t = today();
    state.accounts = defs.map(([name, institution, type, color, startBal, drift, vol]) => {
      const a = { id: uid(), name, institution, type, color, history: [] };
      let v = startBal;
      for (let d = 400; d >= 0; d -= 7) {
        const shock = (Math.random() - 0.5) * 2 * vol;
        v = Math.max(50, v * (1 + drift + shock));
        if (type === 'savings') v += 120;
        setBalance(a, addDays(t, -d), Math.round(v * 100) / 100);
      }
      return a;
    });
    state.settings.ordered = true;
    save(); render(); toast('Demo data loaded');
  }

  // ---------------------------------------------------------------- events
  $('#btnSettings').innerHTML = ICONS.gear;
  $('#btnSettings').onclick = settingsSheet;
  $('#btnHide').onclick = () => { state.settings.hide = !state.settings.hide; save(); render(); };
  $('#fab').onclick = addChooser;
  $('#btnFirst').onclick = addChooser;
  $('#syncRow').onclick = () => syncPlaid({ force: true, quiet: false });
  $('#btnDemo').onclick = loadDemo;
  $('#btnQuick').onclick = quickUpdate;
  $('#viewToggle').onclick = (e) => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    state.settings.heroView = b.dataset.view; save(); render();
  };
  const openFromTile = (e) => {
    const b = e.target.closest('[data-open]'); if (!b) return;
    if (b.dataset.open === 'mover') { if (b.dataset.acct) accountDetail(b.dataset.acct); }
    else groupSheet(b.dataset.open);
  };
  $('#stats').onclick = openFromTile;
  $('#btnCash').onclick = () => cashSheet();
  $('#btnBiz').onclick = () => bizSheet();
  for (const [g, { id }] of Object.entries(GOALS)) {
    if (!$(`#${id}List`)) continue;
    $(`#${id}Add`).onclick = () => goalSheet(g);
    $(`#${id}Filter`).onclick = (e) => {
      const b = e.target.closest('[data-term]'); if (!b) return;
      goalState(g).filter = b.dataset.term; save(); renderGoals(g);
    };
    $(`#${id}List`).onclick = (e) => {
      const chk = e.target.closest('[data-check]');
      if (chk) return toggleGoal(g, chk.dataset.check);
      const ed = e.target.closest('[data-edit]');
      if (ed) goalSheet(g, ed.dataset.edit);
    };
  }
  $('#btnAllHidden').onclick = () => { state.settings.setOpen = { ...(state.settings.setOpen || {}), home: true }; save(); settingsSheet(); };
  $('#donutView').onclick = openFromTile;
  $('#fcYears').onclick = (e) => {
    const b = e.target.closest('[data-years]'); if (!b) return;
    fcSettings().years = +b.dataset.years; save(); renderForecast();
  };
  $('#fcRates').onclick = (e) => {
    const b = e.target.closest('[data-rate]'); if (!b) return;
    fcSettings().rate = +b.dataset.rate; save(); renderForecast();
  };
  $('#fcRate').oninput = (e) => { fcSettings().rate = +e.target.value; renderForecast(undefined, { animate: false }); };
  $('#fcRate').onchange = () => save();
  $('#fcMonthly').oninput = (e) => {
    const v = parseMoney(e.target.value);
    fcSettings().monthly = e.target.value.trim() === '' || !isFinite(v) ? null : v;
    save(); renderForecast(undefined, { animate: false });
  };
  $('#ranges').onclick = (e) => {
    const b = e.target.closest('[data-range]'); if (!b) return;
    range = b.dataset.range; state.settings.range = range; save(); render();
  };
  $('#btnReorder').onclick = () => { reordering = !reordering; render(); if (reordering) toast('Drag ⋮⋮ to move accounts'); };
  $('#accountList').onclick = (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) {
      if (reordering) return;
      const key = t.dataset.toggle;
      state.settings.collapsed = { ...(state.settings.collapsed || {}), [key]: !state.settings.collapsed?.[key] };
      save();
      const g = t.closest('.group');
      g.classList.toggle('open', !state.settings.collapsed[key]);
      t.setAttribute('aria-expanded', String(!state.settings.collapsed[key]));
      return;
    }
    if (reordering) return;
    const b = e.target.closest('[data-acct]'); if (b) accountDetail(b.dataset.acct);
  };
  $('#accountList').addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.grip');
    if (h && reordering) startDrag(e, h);
  });
  $('#accountList').addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-acct]');
    if (b && (e.key === 'Enter' || e.key === ' ') && !reordering) { e.preventDefault(); accountDetail(b.dataset.acct); }
  });

  let resizeT;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(render, 200); });
  // Re-render when returning to the app (e.g. the next day, so "Today" stays current).
  // ---------------------------------------------------------------- Plaid (automatic balances)
  // The app talks to your own small server (worker/), which holds the Plaid keys.
  const SYNC_EVERY_MS = 30 * 60 * 1000;
  const plaidReady = () => !!(state.settings.plaidUrl && state.settings.plaidCode);
  const KINDS = {
    bank: { icon: 'card', title: 'Bank account or credit card', text: 'Checking, savings and credit cards' },
    investments: { icon: 'chart', title: 'Investments', text: 'Robinhood, brokerage, 401(k), IRA, crypto' },
    loans: { icon: 'home', title: 'Loans', text: 'Mortgage, student and auto loans' },
  };

  async function plaidApi(path, body, cfg = state.settings) {
    let res;
    try {
      res = await fetch(cfg.plaidUrl.replace(/\/+$/, '') + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.plaidCode },
        body: JSON.stringify(body || {}),
      });
    } catch { throw new Error("Can't reach your Plaid server — check the address"); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || `Server error (${res.status})`), { code: data.code });
    return data;
  }

  let plaidScript = null;
  function loadPlaidLink() {
    if (window.Plaid) return Promise.resolve();
    return (plaidScript ||= new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
      s.onload = ok;
      s.onerror = () => { plaidScript = null; s.remove(); fail(new Error("Couldn't load Plaid — check your connection")); };
      document.head.appendChild(s);
    }));
  }

  /** Opens Plaid Link. Resolves with {public_token, metadata}, or null if the user closed it. */
  function openLink(token) {
    return new Promise((resolve, reject) => {
      let h;
      h = window.Plaid.create({
        token,
        onSuccess: (public_token, metadata) => { resolve({ public_token, metadata }); h?.destroy?.(); },
        onExit: (err) => {
          h?.destroy?.();
          err ? reject(Object.assign(new Error(err.display_message || err.error_message || 'Plaid was closed'), { code: err.error_code })) : resolve(null);
        },
      });
      h.open();
    });
  }

  function mapPlaidType({ type, subtype }) {
    const st = String(subtype || '').toLowerCase();
    if (type === 'credit') return 'credit';
    if (type === 'loan') return /mortgage|home equity/.test(st) ? 'mortgage' : st === 'auto' ? 'auto' : st === 'student' ? 'student' : 'loan';
    if (type === 'investment' || type === 'brokerage') {
      if (/crypto/.test(st)) return 'crypto';
      if (/401|403|457|ira|roth|retirement|pension|keogh|sep|simple|thrift|profit sharing|rrsp|tfsa|rrif|lira/.test(st)) return 'retirement';
      return 'brokerage';
    }
    if (type === 'depository') return /checking|paypal|prepaid|cash management/.test(st) ? 'checking' : 'savings';
    return 'other';
  }

  // Some banks report $0 while they run their overnight update (First Financial, early in the morning).
  // Plaid keeps that $0 until it next checks the bank, later in the day. So when an account that had
  // money (not a card or loan) suddenly comes back as exactly $0, keep its last balance. Take the $0
  // only once it has lasted 12 hours. A gap of more than 16 hours between looks starts the count over,
  // because the balance may have been fine in between. A balance typed by hand always wins.
  const ZERO_HOLD_MS = 12 * 3600e3, ZERO_GAP_MS = 16 * 3600e3;
  const isZero = (x) => x != null && Math.abs(x) < 0.005;
  /** The balance and available amount to use, or {held: true} to keep the last ones for now. */
  function plaidValues(a, pa) {
    const num = (x) => (x != null && isFinite(x) ? +x : null);
    const cur = num(pa.current), av = num(pa.available);
    if (isLiab(a)) return { bal: cur ?? av, av }; // cards and loans: $0 is normal (paid off)
    const curNone = cur == null || isZero(cur), avNone = av == null || isZero(av);
    if (curNone && avNone) {
      const prev = latest(a)?.balance, p = a.plaid;
      if ((isZero(cur) || isZero(av)) && prev != null && Math.abs(prev) >= 1) {
        const now = Date.now();
        if (!p.zero || now - p.zero.last > ZERO_GAP_MS) p.zero = { since: now, last: now };
        else p.zero.last = now;
        if (p.zero.last - p.zero.since < ZERO_HOLD_MS) return { held: true };
      }
      delete p.zero;
      return { bal: cur ?? av, av };
    }
    delete a.plaid.zero;
    if (curNone) return { bal: av, av };   // no balance but real money available: use that
    return { bal: cur, av: avNone ? null : av }; // $0 available next to real money: not trusted
  }

  /** Writes today's Plaid balances into matching accounts; optionally creates new ones. Returns # created. */
  function applyPlaidAccounts(item, accounts, addNew) {
    let created = 0;
    for (const pa of accounts) {
      let a = state.accounts.find((x) => x.plaid?.accountId === pa.id);
      if (!a && !addNew) continue;
      if (!a) {
        a = {
          id: uid(), name: pa.name || pa.official_name || 'Account', institution: item.institution,
          type: mapPlaidType(pa), color: SWATCHES[state.accounts.length % SWATCHES.length], history: [],
          plaid: { itemId: item.id, accountId: pa.id, mask: pa.mask || '' },
        };
        state.accounts.push(a);
        created++;
      }
      if (!a.plaid) continue;
      const pv = plaidValues(a, pa);
      if (pv.held) continue;
      a.plaid.available = pv.av; a.plaid.syncedAt = Date.now();
      const v = pv.bal;
      if (v == null) continue;
      setBalance(a, today(), isLiab(a) ? Math.abs(v) : v);
    }
    return created;
  }

  async function connectPlaid(kind) {
    closeSheet();
    try {
      toast('Opening Plaid…');
      const [{ link_token }] = await Promise.all([plaidApi('/link-token', { kind }), loadPlaidLink()]);
      const r = await openLink(link_token);
      if (!r) return;
      toast('Connecting…');
      const { item, accounts } = await plaidApi('/exchange', { public_token: r.public_token });
      const rec = { id: item.id, enc: item.enc, institution: r.metadata?.institution?.name || 'Bank', kind, error: null };
      state.plaid.items = state.plaid.items.filter((i) => i.id !== rec.id).concat(rec);
      const n = applyPlaidAccounts(rec, accounts, true);
      state.plaid.lastSync = Date.now();
      save(); render();
      toast(n ? `Added ${n} account${n === 1 ? '' : 's'} from ${rec.institution}` : `${rec.institution} is connected`);
      celebrate();
      refreshCashTx({ force: true }).then((x) => { if (x === 'ok') render(); });
    } catch (e) { toast(e.message || 'Plaid connection failed'); }
  }

  async function reconnectPlaid(item) {
    try {
      const [{ link_token }] = await Promise.all([plaidApi('/link-token', { item: item.enc }), loadPlaidLink()]);
      const r = await openLink(link_token);
      if (!r) return;
      item.error = null; save();
      await syncPlaid({ force: true, quiet: false });
    } catch (e) { toast(e.message); }
  }

  async function removePlaid(item) {
    if (!confirm(`Disconnect ${item.institution}? Its accounts stay in the app as manual accounts.`)) return;
    try { await plaidApi('/remove', { item: item.enc }); }
    catch (e) { if (!confirm(`${e.message}\n\nRemove it from this app anyway?`)) return; }
    state.plaid.items = state.plaid.items.filter((i) => i !== item);
    for (const a of state.accounts) if (a.plaid?.itemId === item.id) delete a.plaid;
    save(); render(); toast(`${item.institution} disconnected`);
  }

  let syncing = false;
  async function syncPlaid({ force = false, quiet = true } = {}) {
    if (!plaidReady() || !state.plaid.items.length || syncing) return;
    if (!force && Date.now() - (state.plaid.lastSync || 0) < SYNC_EVERY_MS) return;
    syncing = true; renderSyncRow();
    try {
      const { results } = await plaidApi('/accounts', { items: state.plaid.items.map((i) => i.enc) });
      results.forEach((r, i) => {
        const item = state.plaid.items[i];
        if (!item) return;
        if (r.ok) { item.error = null; applyPlaidAccounts(item, r.accounts, false); }
        else item.error = r.error;
      });
      state.plaid.lastSync = Date.now();
      save();
      refreshCashTx().then((r) => { if (r === 'ok' && !isLocked()) render(); });
      const bad = state.plaid.items.filter((i) => i.error);
      if (bad.length) toast(`${bad[0].institution} needs to be reconnected — see Settings`);
      else if (!quiet) toast('Balances updated');
    } catch (e) { if (!quiet) toast(e.message); }
    finally { syncing = false; if (!isLocked()) render(); else renderSyncRow(); }
  }

  function ago(ts) {
    const m = Math.round((Date.now() - ts) / 60000);
    if (!ts) return 'never';
    if (m < 1) return 'just now';
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    return h < 24 ? `${h} hr ago` : `${Math.round(h / 24)} d ago`;
  }

  function renderSyncRow() {
    const row = $('#syncRow');
    row.hidden = !(plaidReady() && state.plaid.items.length);
    if (row.hidden) return;
    const bad = state.plaid.items.some((i) => i.error);
    row.classList.toggle('spinning', syncing);
    row.classList.toggle('bad', bad);
    const held = [...new Set(state.accounts.filter((a) => a.plaid?.zero).map((a) => a.institution || a.name))];
    const heldNote = held.length ? ` · ${esc(held.join(', '))} sent $0, kept last balance` : '';
    row.innerHTML = `${ICONS.sync}<span>${syncing ? 'Updating balances…' : bad ? 'A bank needs reconnecting — open Settings' : `Bank balances updated ${ago(state.plaid.lastSync)}${heldNote}`}</span>${syncing || bad ? '' : '<b>Refresh</b>'}`;
  }

  function addChooser() {
    openSheet(`
      <h3>Add account</h3>
      <button class="choice" id="cPlaid"><span class="choice-icon" style="--c1:#00E096;--c2:#00D4FF">${ICONS.bank}</span>
        <span><b>Connect automatically</b><span>Link a bank, card, loan or brokerage with Plaid. Balances update on their own.</span></span></button>
      <button class="choice" id="cManual"><span class="choice-icon" style="--c1:#7C5CFF;--c2:#FF4D9D">${ICONS.pencil}</span>
        <span><b>Add manually</b><span>Type in a balance and update it whenever you like.</span></span></button>
    `, (r) => {
      $('#cManual', r).onclick = () => accountForm();
      $('#cPlaid', r).onclick = () => (plaidReady() ? kindChooser() : plaidSettings(false));
    });
  }

  function kindChooser() {
    openSheet(`
      <h3>What are you connecting?</h3>
      ${Object.entries(KINDS).map(([k, v]) => `<button class="choice" data-kind="${k}"><span class="choice-icon">${ICONS[v.icon]}</span>
        <span><b>${v.title}</b><span>${v.text}</span></span></button>`).join('')}
      <p class="hint">Plaid opens in a secure window. You sign in to your bank there — this app never sees your password.</p>
    `, (r) => r.querySelectorAll('[data-kind]').forEach((b) => (b.onclick = () => connectPlaid(b.dataset.kind))));
  }

  /** `back`: show a "‹ Settings" button (when opened from Settings); remembered across redraws. */
  function plaidSettings(back = plaidSettings.back) {
    plaidSettings.back = back;
    const items = state.plaid.items;
    openSheet(`
      ${back ? '<button class="back-btn" id="pBack">‹ Settings</button>' : ''}
      <h3>Bank connections</h3>
      <p class="hint">Plaid links your accounts so balances update automatically. It needs your own small Plaid server — the README in your GitHub repo walks you through setting it up.</p>
      <div class="field"><label for="pUrl">Server address</label><input id="pUrl" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://networth-plaid.yourname.workers.dev" value="${esc(state.settings.plaidUrl || '')}"/></div>
      <div class="field"><label for="pCode">Access code</label><input id="pCode" type="password" autocomplete="off" placeholder="The APP_TOKEN you chose" value="${esc(state.settings.plaidCode || '')}"/></div>
      <button class="primary-btn" id="pSave">Save &amp; test</button>
      <p class="hint" id="pStatus"></p>
      ${items.length ? `<h2 style="margin-top:4px">Connected</h2>
        <ul class="conns">${items.map((it, i) => `<li>
          <span class="choice-icon small">${ICONS[KINDS[it.kind]?.icon || 'bank']}</span>
          <span class="c-main"><b>${esc(it.institution)}</b><span class="${it.error ? 'down' : 'muted'}">${it.error ? esc(it.error.message || 'Needs attention') : `${state.accounts.filter((a) => a.plaid?.itemId === it.id).length} accounts`}</span></span>
          ${it.error ? `<button class="chip-btn" data-fix="${i}">Reconnect</button>` : ''}
          <button class="chip-btn alt" data-rm="${i}">Remove</button></li>`).join('')}</ul>
        <button class="ghost-btn" id="pSync">${ICONS.sync} Refresh balances now</button>` : ''}
      ${plaidReady() ? '<button class="primary-btn" id="pAdd">Connect an account</button>' : ''}
    `, (r) => {
      if ($('#pBack', r)) $('#pBack', r).onclick = settingsSheet;
      $('#pSave', r).onclick = async () => {
        const cfg = { plaidUrl: $('#pUrl', r).value.trim(), plaidCode: $('#pCode', r).value.trim() };
        const st = $('#pStatus', r);
        if (!/^https:\/\/.+/i.test(cfg.plaidUrl)) { st.className = 'hint down'; st.textContent = 'Enter the full https:// address of your server.'; return; }
        if (!cfg.plaidCode) { st.className = 'hint down'; st.textContent = 'Enter your access code.'; return; }
        st.className = 'hint'; st.textContent = 'Testing…';
        try {
          const res = await plaidApi('/ping', {}, cfg);
          Object.assign(state.settings, cfg); save();
          toast(`Connected to your Plaid server (${res.env})`);
          plaidSettings();
        } catch (e) { st.className = 'hint down'; st.textContent = e.message; }
      };
      r.querySelectorAll('[data-fix]').forEach((b) => (b.onclick = () => { closeSheet(); reconnectPlaid(items[+b.dataset.fix]); }));
      r.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => { await removePlaid(items[+b.dataset.rm]); plaidSettings(); }));
      if ($('#pSync', r)) $('#pSync', r).onclick = () => { closeSheet(); syncPlaid({ force: true, quiet: false }); };
      if ($('#pAdd', r)) $('#pAdd', r).onclick = kindChooser;
    });
  }

  /** Wipes local data; also asks the server to disconnect banks so Plaid stops billing for them. */
  function eraseAll() {
    if (plaidReady()) for (const it of state.plaid.items) plaidApi('/remove', { item: it.enc }).catch(() => {});
    const keep = { plaidUrl: state.settings.plaidUrl, plaidCode: state.settings.plaidCode };
    state = freshState();
    Object.assign(state.settings, keep);
    save();
  }

  // ---------------------------------------------------------------- Face ID lock
  // Uses a passkey (WebAuthn) stored on this iPhone; iOS asks for Face ID (or the passcode) to use it.
  const LOCK_GRACE_MS = 60 * 1000; // re-lock after the app has been in the background this long
  const root = document.documentElement;
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const b64u = {
    enc: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    dec: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)),
  };

  async function faceIdAvailable() {
    try {
      return !!(window.isSecureContext && window.PublicKeyCredential &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch { return false; }
  }

  async function enableFaceId() {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: rand(32),
        rp: { name: 'Net Worth', id: location.hostname },
        user: { id: rand(16), name: 'Net Worth app lock', displayName: 'Net Worth' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        attestation: 'none',
        timeout: 60000,
      },
    });
    state.settings.faceId = { id: b64u.enc(cred.rawId) };
    state.settings.faceIdOffered = true;
    save();
  }

  async function verifyFaceId(signal) {
    const fid = state.settings.faceId;
    if (!fid) return true;
    const a = await navigator.credentials.get({
      signal,
      publicKey: {
        challenge: rand(32),
        rpId: location.hostname,
        allowCredentials: [{ type: 'public-key', id: b64u.dec(fid.id), transports: ['internal'] }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    // Byte 32 of authenticatorData holds the flags; 0x04 = user verified (Face ID / passcode).
    if (!(new Uint8Array(a.response.authenticatorData)[32] & 0x04)) throw new Error('Not verified');
    return true;
  }

  const isLocked = () => root.classList.contains('locked');
  function lock() {
    if (!state.settings.faceId) return;
    closeSheet();
    $('#lockMsg').textContent = '';
    $('#lockHelp').hidden = true;
    root.classList.add('locked');
  }
  function unlock() { root.classList.remove('locked', 'shield'); render(); }

  let pending = null; // AbortController of the Face ID request in flight
  async function tryUnlock() {
    if (!isLocked()) return;
    pending?.abort(); // a tap replaces any prompt that is still waiting
    const ctl = pending = new AbortController();
    $('#lockMsg').textContent = '';
    try {
      await verifyFaceId(ctl.signal);
      if (ctl === pending) unlock();
    } catch (e) {
      if (ctl !== pending || e.name === 'AbortError') return;
      $('#lockMsg').textContent = e.name === 'NotAllowedError' ? 'Tap the button to try again.' : "Couldn't verify — try again.";
    } finally { if (ctl === pending) pending = null; }
  }

  function offerFaceId() {
    state.settings.faceIdOffered = true; save();
    openSheet(`
      <div class="sheet-body offer">
        <div class="empty-icon">${ICONS.face}</div>
        <h3 style="margin:6px 0 0">Lock with Face ID?</h3>
        <p class="muted" style="margin:0">Require Face ID each time you open Net Worth, so nobody else can see your balances. You can change this any time in Settings.</p>
        <button class="primary-btn face-btn" id="oOn">${ICONS.face}<span>Turn on Face ID</span></button>
        <button class="ghost-btn" id="oLater">Not now</button>
      </div>`, (r) => {
      $('#oLater', r).onclick = closeSheet;
      $('#oOn', r).onclick = async () => {
        try { await enableFaceId(); closeSheet(); toast('Face ID lock is on'); }
        catch (e) { if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') toast("Couldn't set up Face ID"); }
      };
    });
  }

  $('#btnUnlock').onclick = tryUnlock;
  $('#btnLockHelp').onclick = () => { $('#lockHelp').hidden = !$('#lockHelp').hidden; };
  $('#btnLockReset').onclick = () => {
    if (!confirm('Erase all accounts and history on this device and turn off the Face ID lock?')) return;
    eraseAll(); unlock(); toast('Data erased — restore a backup from Settings');
  };

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      if (state.settings.faceId && !isLocked()) root.classList.add('shield'); // blur the app-switcher snapshot
      return;
    }
    root.classList.remove('shield');
    if (state.settings.faceId && !isLocked() && Date.now() - hiddenAt > LOCK_GRACE_MS) { lock(); tryUnlock(); return; }
    if (!isLocked()) render();
    syncPlaid();
  });

  render();
  syncPlaid();
  if (state.settings.faceId) { lock(); tryUnlock(); }
  else if (!state.settings.faceIdOffered && state.accounts.length) {
    faceIdAvailable().then((ok) => { if (ok) offerFaceId(); });
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
