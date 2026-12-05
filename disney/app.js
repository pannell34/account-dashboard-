/* Magic Trip: estimate a Disney vacation on your phone.
 *
 * Plain JavaScript, no build step. Built-in prices live in data.js. Today's prices come from your
 * own price server (prices-worker/), which searches the web for your exact trip. It runs on its own:
 * when you open the app and the prices are older than 12 hours, and a few seconds after you change
 * the trip (only the parts that changed are searched again).
 * Which number wins: what you type > today's price from the search > the built-in estimate.
 */
(() => {
  'use strict';
  const { DEST, SM, OFFM, CAT, rooms, STYLES, REST, seasonOf, addDays } = window.MT_DATA;

  const KEY = 'magictrip.v1';        // your trips
  const SKEY = 'magictrip.server';   // price server address, access code, daily search count
  const FRESH = 12 * 3600e3;         // search again when prices are older than this
  const WAIT = 3000;                 // after a change, wait this long before searching
  const SEASONS = ['Value', 'Regular', 'Peak', 'Holiday'];
  const MEAL = { b: 'Breakfast', l: 'Lunch', d: 'Dinner', s: 'Snacks' };
  const GAS = { wdw: 3.2, dl: 4.9, dlp: 7.2, tdr: 4.4, hkdl: 11, shdr: 4.3 }; // built-in $/gallon
  const PARTS = [
    ['tickets', 'Tickets', '#ffcf4a'], ['travel', 'Travel', '#3fe0d0'], ['hotel', 'Hotel', '#ff6fb5'],
    ['dining', 'Food', '#a98dff'], ['extras', 'Extras', '#62adff'],
  ];
  const SEC_NAME = { tix: 'tickets', hotel: 'Disney hotel', off: 'nearby hotels', fly: 'flights', drive: 'driving', dine: 'food', rest: 'restaurants' };

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const num = (x, d = 0) => (x === null || x === undefined || x === '' || !Number.isFinite(+x) ? d : +x);
  const r2 = (x) => Math.round(x * 100) / 100;
  const money = (x) => (x < -0.5 ? '−' : '') + '$' + Math.round(Math.abs(x)).toLocaleString('en-US');
  const money2 = (x) => '$' + (Math.round(x * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const uid = () => Math.random().toString(36).slice(2, 9);
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const dayDiff = (a, b) => Math.round((b - a) / 864e5);
  const fmtDate = (d, o = { month: 'short', day: 'numeric' }) => d.toLocaleDateString('en-US', o);
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, Math.round(num(x, a))));
  const val = (x) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);
  const getP = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  function setP(o, path, v) {
    const ks = path.split('.'), last = ks.pop();
    const t = ks.reduce((a, k) => (a[k] == null || typeof a[k] !== 'object' ? (a[k] = {}) : a[k]), o);
    t[last] = v;
  }
  function ago(t) {
    const s = (Date.now() - t) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return plural(Math.round(s / 3600), 'hour') + ' ago';
    return plural(Math.round(s / 86400), 'day') + ' ago';
  }

  // ---------- trips ----------
  function defaults() {
    let s = addDays(today(), 150);
    s = addDays(s, (7 - s.getDay()) % 7);
    return {
      id: uid(), name: 'My Disney trip', dest: 'wdw', start: ymd(s), nights: 5, adults: 2, kids: 2, babies: 0,
      season: 'auto', saved: null, from: '', airport: '',
      tickets: { type: 'base', days: 4, priceA: null, priceK: null, llDays: 0, llPrice: null, sp: 0, spPrice: null, photo: false, photoPrice: null },
      travel: {
        mode: 'drive',
        drive: { miles: null, mpg: 25, gas: null, cars: 1, tolls: null, stops: 0, stopRate: 130, food: null, wear: false },
        fly: { fareA: null, fareK: null, bags: 2, bagFee: null, homePark: false, homeRate: 20, to: {}, toCost: null },
      },
      hotel: { where: 'disney', resort: {}, room: 'std', rooms: 1, rate: null, off: { kind: 'mid', rate: null, fee: null, park: null, clean: null, rooms: 1 } },
      dining: { mode: 'own', plan: {}, planA: null, planK: null, style: 'typical', ev: { a: [null, null, null, null], k: [null, null, null, null] }, meals: [] },
      extras: { souv: null, items: [] },
      live: {},
    };
  }
  function merge(d, v) {
    if (Array.isArray(d)) return Array.isArray(v) ? v : d;
    if (d && typeof d === 'object') {
      const o = { ...(v && typeof v === 'object' && !Array.isArray(v) ? v : {}) };
      for (const k in d) o[k] = merge(d[k], o[k]);
      return o;
    }
    return v === undefined ? d : v;
  }
  function normalize(raw) {
    const p = merge(defaults(), raw);
    if (!DEST[p.dest]) p.dest = 'wdw';
    const d = DEST[p.dest];
    if (!parseYmd(p.start)) p.start = defaults().start;
    p.name = String(p.name || 'My Disney trip').slice(0, 60);
    p.from = String(p.from || '').slice(0, 80);
    p.airport = String(p.airport || '').slice(0, 40);
    p.nights = clamp(p.nights, 1, 30);
    p.adults = clamp(p.adults, 1, 12);
    p.kids = clamp(p.kids, 0, 12);
    p.babies = clamp(p.babies, 0, 6);
    if (!['auto', 'value', 'regular', 'peak', 'holiday'].includes(p.season)) p.season = 'auto';
    const t = p.tickets;
    t.days = clamp(t.days, 0, Math.min(d.tickets.maxDays, p.nights + 1));
    if (!d.tickets.types.some((x) => x.id === t.type)) t.type = 'base';
    t.llDays = d.ll.multi ? clamp(t.llDays, 0, t.days) : 0;
    t.sp = clamp(t.sp, 0, 30);
    if (!['drive', 'fly'].includes(p.travel.mode)) p.travel.mode = 'drive';
    p.travel.drive.cars = clamp(p.travel.drive.cars, 1, 4);
    p.travel.drive.stops = clamp(p.travel.drive.stops, 0, 6);
    p.travel.fly.bags = clamp(p.travel.fly.bags, 0, 20);
    if (!d.transfers.some((x) => x.id === p.travel.fly.to[p.dest])) p.travel.fly.to[p.dest] = d.transfers[0].id;
    const h = p.hotel;
    if (!['disney', 'off'].includes(h.where)) h.where = 'disney';
    if (!d.hotels.some((x) => x.id === h.resort[p.dest])) h.resort[p.dest] = p.dest === 'wdw' ? 'pop' : d.hotels[0].id;
    if (!rooms(resortOf(p)).some((r) => r.id === h.room)) h.room = 'std';
    h.rooms = clamp(h.rooms, 1, 6);
    h.off.rooms = clamp(h.off.rooms, 1, 6);
    if (!d.off.some((o) => o.id === h.off.kind)) h.off.kind = 'mid';
    const f = p.dining;
    if (!d.plans.length || !['own', 'plan'].includes(f.mode)) f.mode = 'own';
    if (d.plans.length && !d.plans.some((x) => x.id === f.plan[p.dest])) f.plan[p.dest] = d.plans[Math.min(1, d.plans.length - 1)].id;
    if (!STYLES.some((s) => s[0] === f.style)) f.style = 'typical';
    for (const k of ['a', 'k']) f.ev[k] = [0, 1, 2, 3].map((i) => (Array.isArray(f.ev[k]) && f.ev[k][i] != null ? f.ev[k][i] : null));
    f.meals = f.meals.filter((m) => m && REST.some((r) => r.id === m.r) && 'bld'.includes(m.m) && m.m.length === 1);
    p.extras.items = p.extras.items.filter((x) => x && typeof x === 'object');
    if (!p.live || typeof p.live !== 'object' || Array.isArray(p.live)) p.live = {};
    return p;
  }
  const newPlan = (name) => normalize({ ...defaults(), name: name || 'My Disney trip' });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1 && Array.isArray(s.plans) && s.plans.length) {
        s.plans = s.plans.map(normalize);
        if (!s.plans.some((p) => p.id === s.cur)) s.cur = s.plans[0].id;
        if (!['trip', 'tickets', 'travel', 'hotel', 'dining'].includes(s.tab)) s.tab = 'trip';
        return s;
      }
    } catch { /* start fresh */ }
    const p = newPlan();
    return { v: 1, plans: [p], cur: p.id, tab: 'trip' };
  }
  let S = null; // loaded at start-up, below
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full */ } };
  const P = () => S.plans.find((p) => p.id === S.cur) || S.plans[0];
  function fix() { // re-check the current trip after a change
    const i = S.plans.findIndex((p) => p.id === S.cur);
    S.plans[i] = normalize(S.plans[i]);
  }

  function loadServer() {
    const base = { url: '', code: '', cap: 15, day: '', n: 0 };
    try { return { ...base, ...JSON.parse(localStorage.getItem(SKEY) || '{}') }; } catch { return base; }
  }
  let SV = loadServer();
  const saveServer = () => { try { localStorage.setItem(SKEY, JSON.stringify(SV)); } catch { /* ignore */ } };
  const hasServer = () => !!(SV.url && SV.code);

  // ---------- lookups ----------
  const who = (p) => ({ A: p.adults, K: p.kids, B: p.babies, N: p.adults + p.kids + p.babies, AK: p.adults + p.kids });
  const resortOf = (p) => DEST[p.dest].hotels.find((h) => h.id === p.hotel.resort[p.dest]) || DEST[p.dest].hotels[0];
  const roomOf = (p) => { const rs = rooms(resortOf(p)); return rs.find((r) => r.id === p.hotel.room) || rs[0]; };
  const offOf = (p) => DEST[p.dest].off.find((o) => o.id === p.hotel.off.kind) || DEST[p.dest].off[1];
  const transferOf = (p) => DEST[p.dest].transfers.find((t) => t.id === p.travel.fly.to[p.dest]) || DEST[p.dest].transfers[0];
  const planOf = (p) => DEST[p.dest].plans.find((x) => x.id === p.dining.plan[p.dest]) || DEST[p.dest].plans[0] || null;
  const typeOf = (p) => DEST[p.dest].tickets.types.find((t) => t.id === p.tickets.type) || DEST[p.dest].tickets.types[0];
  const hasCar = (p) => p.travel.mode === 'drive' || transferOf(p).k === 'rental';
  const mealsFor = (p) => p.dining.meals.map((m, i) => ({ m, i, R: REST.find((r) => r.id === m.r) }))
    .filter((x) => x.R && (x.R.dest === p.dest || x.R.dest === 'all'));

  function season(p) {
    if (p.season !== 'auto') return { i: SEASONS.findIndex((s) => s.toLowerCase() === p.season), why: 'you picked it', auto: false };
    const [i, why] = seasonOf(parseYmd(p.start), p.dest);
    return { i, why, auto: true };
  }
  // Average built-in price per night across the stay: each night's season, plus 10% on Friday and Saturday nights
  function nightly(p, base, mult) {
    const forced = p.season === 'auto' ? null : season(p).i, s = parseYmd(p.start);
    let sum = 0;
    for (let n = 0; n < p.nights; n++) {
      const d = addDays(s, n), i = forced ?? seasonOf(d, p.dest)[0];
      sum += base * mult[i] * (d.getDay() === 5 || d.getDay() === 6 ? 1.1 : 1);
    }
    return sum / p.nights;
  }

  // ---------- today's prices: what each search result depends on ----------
  // A result is used only while the trip details it was searched for still match.
  function sigOf(p, sec) {
    const t = p.tickets, h = p.hotel, home = (p.airport || p.from).trim().toLowerCase();
    switch (sec) {
      case 'tix': return [p.dest, p.start, t.days, t.type].join('|');
      case 'hotel': return [p.dest, h.resort[p.dest], h.room, h.rooms, p.start, p.nights].join('|');
      case 'off': return [p.dest, h.off.kind, p.start, p.nights].join('|');
      case 'fly': return [p.dest, home, p.start, p.nights, p.travel.fly.to[p.dest], p.adults, p.kids, p.babies].join('|');
      case 'drive': return [p.dest, p.from.trim().toLowerCase(), p.start.slice(0, 7)].join('|');
      case 'dine': return [p.dest, p.start.slice(0, 7), p.dining.plan[p.dest] || ''].join('|');
      case 'rest': return [p.dest, p.start].join('|');
      default: return '';
    }
  }
  function liveOf(p, sec) {
    const L = p.live[sec];
    return L && L.sig === sigOf(p, sec) && L.data && typeof L.data === 'object' ? L.data : {};
  }
  // pick(what you typed, today's price, built-in estimate) → { v, s: 'you' | 'live' | 'est', alt }
  function pick(user, lv, est) {
    const alt = val(lv) != null ? { v: lv, s: 'live' } : { v: est, s: 'est' };
    const u = user === null || user === undefined || user === '' ? NaN : +user;
    return Number.isFinite(u) ? { v: u, s: 'you', alt } : { v: alt.v, s: alt.s, alt };
  }
  const srcTxt = (pk) => (pk.s === 'live' ? "today's price" : pk.s === 'you' ? 'your price' : 'estimate');

  // ---------- the math ----------
  function Lines() {
    const ls = [];
    let total = 0;
    return {
      ls,
      add(l, m, n = '', cls = '') { if (!m || !Number.isFinite(m)) return; m = r2(m); ls.push({ l, m, n, cls }); total += m; },
      get total() { return r2(total); },
    };
  }

  function calcTickets(p) {
    const d = DEST[p.dest], T = d.tickets, t = p.tickets, n = t.days, { A, K, AK } = who(p), L = liveOf(p, 'tix'), ty = typeOf(p);
    let est = 0;
    if (n) {
      const si = season(p).i;
      const base = T.perDay ? T.base[1][si] * n : (T.base[n] || T.base[T.maxDays])[si];
      est = Math.round((base + ((ty.add && ty.add[n]) || 0)) * (1 + T.tax));
    }
    const a = pick(t.priceA, L.adult, est);
    const k = pick(t.priceK, L.child, Math.round(a.v * T.kidF));
    const mp = d.ll.multi ? pick(t.llPrice, L.line_skip_per_person_per_day, d.ll.multi.p) : null;
    const sp = pick(t.spPrice, L.line_skip_per_ride, d.ll.single.p);
    const ph = d.photo ? pick(t.photoPrice, null, d.photo.p) : null;
    const out = Lines();
    if (n) {
      out.add(`Adults × ${A}`, A * a.v, `${n}-day ${ty.n} · ${money(a.v)} each · ${srcTxt(a)}`);
      out.add(`Kids ${d.ages.kid} × ${K}`, K * k.v, `${money(k.v)} each · ${srcTxt(k)}`);
    }
    if (mp && t.llDays) out.add(d.ll.multi.n, AK * t.llDays * mp.v, `${AK} people × ${plural(t.llDays, 'day')} × ${money2(mp.v)} · ${srcTxt(mp)}`);
    if (t.sp) out.add(d.ll.single.n, AK * t.sp * sp.v, `${AK} people × ${plural(t.sp, 'ride')} × ${money2(sp.v)} · ${srcTxt(sp)}`);
    if (ph && t.photo) out.add(d.photo.n, ph.v, 'For the whole family');
    return { total: out.total, lines: out.ls, a, k, mp, sp, ph, est, n };
  }

  function calcDrive(p) {
    const d = DEST[p.dest], v = p.travel.drive, L = liveOf(p, 'drive'), { A, K, AK } = who(p);
    const miles = pick(v.miles, L.miles_one_way, null);
    const gas = pick(v.gas, L.gas_per_gallon, GAS[p.dest] || 3.5);
    const tolls = pick(v.tolls, L.tolls_round_trip, 0);
    const food = pick(v.food, null, Math.round((A * 15 + K * 9) * 2 * (2 + v.stops)));
    const mpg = Math.max(5, num(v.mpg, 25)), cars = v.cars, nRooms = Math.ceil(AK / 4);
    const out = Lines();
    if (miles.v) out.add('Gas', (miles.v * 2) / mpg * gas.v * cars, `${Math.round(miles.v * 2).toLocaleString('en-US')} miles round trip · ${mpg} mpg · ${money2(gas.v)} a gallon${cars > 1 ? ` · ${cars} cars` : ''}`);
    out.add('Tolls', tolls.v * cars, srcTxt(tolls));
    if (v.stops) out.add(`Hotel on the way × ${plural(v.stops, 'night')}`, v.stops * num(v.stopRate, 130) * nRooms * 1.12, `${plural(nRooms, 'room')} · with tax`);
    out.add('Meals on the road', food.v, srcTxt(food));
    if (v.wear && miles.v) out.add('Car wear and tear', miles.v * 2 * 0.12 * cars, '12¢ a mile');
    return { total: out.total, lines: out.ls, miles, gas, tolls, food, noMiles: !miles.v };
  }

  function transferCost(t, p) {
    const { A, K, N } = who(p);
    switch (t.k) {
      case 'pp_rt': return r2(t.a * A + (t.kid ?? t.a) * K);
      case 'pp_ow': return r2((t.a * A + (t.kid ?? t.a) * K) * 2);
      case 'car_ow': return t.a * 2 * Math.ceil(N / 5);
      case 'flat_rt': return t.a + (t.per || 0) * Math.max(0, N - (t.upTo || 4));
      case 'rental': return (t.a + 10) * p.nights; // about $10 a day of gas
      default: return 0;
    }
  }
  function calcFly(p) {
    const d = DEST[p.dest], f = p.travel.fly, L = liveOf(p, 'fly'), { A, K } = who(p), tr = transferOf(p);
    const fa = pick(f.fareA, L.adult_round_trip, d.fare);
    const fk = pick(f.fareK, L.child_round_trip, fa.v);
    const bag = pick(f.bagFee, L.checked_bag_each_way, d.bagFee);
    const to = pick(f.toCost, L.transfer_round_trip, transferCost(tr, p));
    const out = Lines();
    out.add(`Flights: adults × ${A}`, A * fa.v, `${money(fa.v)} round trip each · ${srcTxt(fa)}`);
    out.add(`Flights: kids × ${K}`, K * fk.v, `${money(fk.v)} round trip each · ${srcTxt(fk)}`);
    out.add(`Checked bags × ${f.bags}`, f.bags * 2 * bag.v, `${money2(bag.v)} each way · ${srcTxt(bag)}`);
    out.add(tr.n, to.v, tr.k === 'rental' ? `${plural(p.nights, 'day')}, gas included · ${srcTxt(to)}` : `Round trip for everyone · ${srcTxt(to)}`);
    if (f.homePark) out.add('Parking at your home airport', num(f.homeRate, 20) * (p.nights + 1), `${plural(p.nights + 1, 'day')} × ${money2(num(f.homeRate, 20))}`);
    return { total: out.total, lines: out.ls, fa, fk, bag, to, tr };
  }

  function calcStay(p, where) {
    const d = DEST[p.dest], n = p.nights, { AK, N } = who(p), car = hasCar(p);
    const cars = p.travel.mode === 'drive' ? p.travel.drive.cars : 1, days = p.tickets.days, out = Lines();
    if (where === 'disney') {
      const h = resortOf(p), r = roomOf(p), L = liveOf(p, 'hotel'), rm = p.hotel.rooms;
      const est = Math.round(nightly(p, h.r * r.f, SM[h.c]));
      const rate = pick(p.hotel.rate, L.nightly_before_tax, est);
      const tax = val(L.tax_percent) ?? d.hotelTax;
      const fee = val(L.fees_per_night) ?? h.fee ?? 0;
      const park = val(L.parking_per_night) ?? h.park ?? 0;
      out.add(`${r.n}, ${plural(n, 'night')}${rm > 1 ? ` × ${rm} rooms` : ''}`, rate.v * n * rm, `${h.n} · ${money(rate.v)} a night · ${srcTxt(rate)}`);
      out.add('Hotel tax', (rate.v * n * rm * tax) / 100, `${tax}%`, 'sub');
      out.add('Resort fee', fee * n * rm, `${money(fee)} a night`, 'sub');
      if (car) out.add('Hotel parking', park * n * cars, `${money(park)} a night`, 'sub');
      return { total: out.total, lines: out.ls, rate, tax, h, r, est };
    }
    const o = offOf(p), v = p.hotel.off, L = liveOf(p, 'off'), rm = v.rooms;
    const est = Math.round(nightly(p, o.r, OFFM));
    const rate = pick(v.rate, L.nightly_before_tax, est);
    const fee = pick(v.fee, L.fees_per_night, o.fee);
    const park = pick(v.park, L.parking_per_night, o.park);
    const clean = o.clean ? pick(v.clean, null, o.clean) : null;
    const tax = d.hotelTax;
    const rooms_ = rate.v * n * rm + (clean ? clean.v : 0);
    out.add(`${o.n}, ${plural(n, 'night')}${rm > 1 ? ` × ${rm}` : ''}`, rate.v * n * rm, `${money(rate.v)} a night · ${srcTxt(rate)}`);
    if (clean) out.add('Cleaning fee', clean.v, 'Once per stay', 'sub');
    out.add('Hotel tax', (rooms_ * tax) / 100, `${tax}%`, 'sub');
    out.add('Resort fee', fee.v * n * rm, `${money(fee.v)} a night`, 'sub');
    if (car) out.add('Hotel parking', park.v * n * cars, `${money(park.v)} a night`, 'sub');
    const pp = pick(null, liveOf(p, 'tix').park_parking_per_day, d.parkParking);
    if (days) {
      if (o.parks === 'drive' && car) out.add('Theme park parking', pp.v * days * cars, `${plural(days, 'day')} × ${money(pp.v)} · ${srcTxt(pp)}`);
      else if (o.parks === 'drive') out.add('Rides to the parks', d.ride * days * Math.ceil(N / 5), `Uber or Lyft, about ${money(d.ride)} a day`);
      else if (o.parks === 'train' && d.train) out.add('Train to the parks', d.train * AK * days, `About ${money2(d.train)} a person a day`);
    }
    return { total: out.total, lines: out.ls, rate, fee, park, clean, o, est, pp };
  }

  function calcFood(p, mode) {
    const d = DEST[p.dest], { A, K } = who(p), n = p.nights, days = n + 1, L = liveOf(p, 'dine'), f = p.dining;
    const tax = d.foodTax / 100, tip = d.tip / 100, out = Lines();
    if (mode === 'plan') {
      const pl = planOf(p);
      if (!pl) return null;
      const ys = Object.keys(pl.y).map(Number), y = Math.min(Math.max(parseYmd(p.start).getFullYear(), Math.min(...ys)), Math.max(...ys));
      const pa = pick(f.planA, L.plan_adult_per_night, pl.y[y][0]);
      const pk = pick(f.planK, L.plan_child_per_night, pl.y[y][1]);
      const base = (pa.v * A + pk.v * K) * n;
      const extra = (pl.extra[0] * A + pl.extra[1] * K) * days;
      out.add(`${pl.n}, ${plural(n, 'night')}`, base, `${money2(pa.v)} adult${K ? ` · ${money2(pk.v)} kid` : ''} a night · ${srcTxt(pa)}`);
      out.add("Meals the plan doesn't cover", extra, `About ${money(pl.extra[0])} an adult${K ? `, ${money(pl.extra[1])} a kid` : ''} a day`);
      out.add('Food tax', (base + extra) * tax, `${d.foodTax}%`, 'sub');
      if (pl.ts && tip) out.add('Tips at sit-down meals', pl.ts * n * (A * 60 + K * 25) * tip, `${d.tip}%, not included in the plan`, 'sub');
      return { total: out.total, lines: out.ls, pl, pa, pk };
    }
    const st = STYLES.find((s) => s[0] === f.style) || STYLES[1], sum = (a) => a.reduce((x, y) => x + y, 0);
    const la = val(L.everyday_adult_per_day), lk = val(L.everyday_child_per_day);
    const meal = (base, live, typed) => base.map((b, i) => pick(typed[i], live ? Math.round(b * (live / sum(base)) * st[2]) : null, Math.round(b * st[2])));
    const mealA = meal(d.food.a, la, f.ev.a), mealK = meal(d.food.k, lk, f.ev.k);
    const dayA = sum(mealA.map((x) => x.v)), dayK = sum(mealK.map((x) => x.v));
    const LR = p.live.rest && p.live.rest.sig === sigOf(p, 'rest') && p.live.rest.data ? p.live.rest.data : {};
    let everyday = (dayA * A + dayK * K) * days, rest = 0;
    const items = [];
    for (const { m, i, R } of mealsFor(p)) {
      const slot = 'bld'.indexOf(m.m), a = Math.min(A, num(m.a, A)), k = Math.min(K, num(m.k, K));
      const lv = R.id === 'custom' ? {} : LR[`${R.id}:${m.m}`] || {};
      const base = R.m[m.m] || [40, 20];
      const pa = pick(m.pa, lv.adult, base[0]), pk = pick(m.pk, lv.child, base[1]);
      const cost = pa.v * a + pk.v * k;
      everyday -= mealA[slot].v * a + mealK[slot].v * k;
      rest += cost;
      items.push({ m, i, R, pa, pk, cost, a, k });
    }
    everyday = Math.max(0, everyday);
    out.add(`Everyday food, ${plural(days, 'day')}`, everyday, `${money(dayA)} an adult${K ? `, ${money(dayK)} a kid` : ''} a day · ${la ? "today's prices" : 'estimate'}`);
    for (const it of items) {
      out.add(it.R.id === 'custom' ? it.m.name || 'Other restaurant' : it.R.n, it.cost,
        `${MEAL[it.m.m]} · ${plural(it.a, 'adult')}${it.k ? `, ${plural(it.k, 'kid')}` : ''} · ${srcTxt(it.pa)}`);
    }
    out.add('Food tax', (everyday + rest) * tax, `${d.foodTax}%`, 'sub');
    out.add('Tips at sit-down meals', rest * tip, `${d.tip}%`, 'sub');
    return { total: out.total, lines: out.ls, mealA, mealK, items, dayA, dayK, days, liveEv: !!la };
  }

  function calcExtras(p) {
    const out = Lines(), souv = pick(p.extras.souv, null, who(p).AK * 60);
    out.add('Souvenirs and treats', souv.v, srcTxt(souv));
    for (const it of p.extras.items) out.add(it.n || 'Something else', num(it.a));
    return { total: out.total, lines: out.ls, souv };
  }

  function calc(p) {
    const tickets = calcTickets(p), drive = calcDrive(p), fly = calcFly(p);
    const dis = calcStay(p, 'disney'), off = calcStay(p, 'off');
    const plan = calcFood(p, 'plan'), own = calcFood(p, 'own'), extras = calcExtras(p);
    const travel = p.travel.mode === 'fly' ? fly : drive;
    const hotel = p.hotel.where === 'off' ? off : dis;
    const dining = p.dining.mode === 'plan' && plan ? plan : own;
    const parts = { tickets, travel, hotel, dining, extras };
    const total = r2(PARTS.reduce((a, [k]) => a + parts[k].total, 0));
    return { ...parts, drive, fly, dis, off, plan, own, total, per: total / who(p).AK };
  }

  // ---------- small UI builders ----------
  let CUR = null;   // the numbers on screen
  let FIELDS = [];  // price boxes to update as numbers change: [path, get, options]
  const fid = (path) => 'f-' + path.replace(/\./g, '-');
  const fmtV = (v, o) => (v == null ? '' : o.cents ? String(Math.round(v * 100) / 100) : Math.round(v).toLocaleString('en-US'));
  function noteHTML(path, pk, o) {
    const alt = pk.alt, pre = o.pre ?? '$', checking = LIVE.busy && LIVE.pid === S.cur && o.sec && LIVE.secs.includes(o.sec);
    if (pk.s === 'you') {
      return `<button class="reset" data-reset="${path}">Use ${alt.s === 'live' ? "today's price" : 'the estimate'}${alt.v != null ? ` (${pre}${fmtV(alt.v, o)}${o.suf ? ' ' + o.suf : ''})` : ''}</button>`;
    }
    if (alt.v == null) return checking ? '<span class="est-tag">Checking…</span>' : o.empty || '';
    if (alt.s === 'live') return '<span class="est-tag live">✦ Today\'s price</span>';
    return `<span class="est-tag">${checking ? "Estimate · checking today's price…" : 'Estimate'}</span>`;
  }
  function priceBox(path, label, get, o = {}) {
    FIELDS.push([path, get, o]);
    const user = getP(P(), path), pk = get(CUR), pre = o.pre ?? '$';
    return `<div class="fld"><label for="${fid(path)}">${label}</label><div class="fld-in">${pre ? `<span class="pre">${pre}</span>` : ''}<input id="${fid(path)}" data-k="${path}" data-num inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${user == null ? '' : esc(user)}" placeholder="${esc(fmtV(pk.alt.v, o))}">${o.suf ? `<span class="suf">${o.suf}</span>` : ''}</div><div class="fld-note" data-note="${path}">${noteHTML(path, pk, o)}</div></div>`;
  }
  function miniBox(path, get, label) {
    FIELDS.push([path, get, { mini: true }]);
    const user = getP(P(), path), pk = get(CUR);
    return `<div class="fld-in"><span class="pre">$</span><input data-k="${path}" data-num inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="${esc(label)}" value="${user == null ? '' : esc(user)}" placeholder="${esc(fmtV(pk.alt.v, {}))}"></div>`;
  }
  function numBox(path, label, o = {}) {
    const v = getP(P(), path);
    return `<div class="fld"><label for="${fid(path)}">${label}</label><div class="fld-in">${o.pre ? `<span class="pre">${o.pre}</span>` : ''}<input id="${fid(path)}" data-k="${path}" data-num inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${v == null ? '' : esc(v)}" placeholder="${esc(o.ph || '')}">${o.suf ? `<span class="suf">${o.suf}</span>` : ''}</div></div>`;
  }
  function textBox(path, label, ph, o = {}) {
    const v = getP(P(), path);
    return `<div class="fld"><label for="${fid(path)}">${label}</label><div class="fld-in"><input id="${fid(path)}" data-k="${path}" ${o.later ? 'data-later' : ''} value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="done" ${o.attrs || ''}></div>${o.note ? `<div class="fld-note">${o.note}</div>` : ''}</div>`;
  }
  function stepRow(path, label, sub, min, max, o = {}) {
    const v = o.v ?? getP(P(), path);
    return `<div class="row"><div class="row-l"><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div><div class="stepper"><button data-step="${path}" data-d="-1" data-min="${min}" data-max="${max}" data-def="${o.v ?? ''}" aria-label="Fewer: ${esc(label)}" ${v <= min ? 'disabled' : ''}>−</button><b>${v}</b><button data-step="${path}" data-d="1" data-min="${min}" data-max="${max}" data-def="${o.v ?? ''}" aria-label="More: ${esc(label)}" ${v >= max ? 'disabled' : ''}>+</button></div></div>`;
  }
  function togRow(path, label, sub) {
    const on = !!getP(P(), path);
    return `<div class="row"><div class="row-l"><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div><button class="sw ${on ? 'on' : ''}" data-tog="${path}" role="switch" aria-checked="${on}" aria-label="${esc(label)}"></button></div>`;
  }
  function chips(path, list) {
    const cur = String(getP(P(), path));
    return `<div class="chips">${list.map(([v, l]) => `<button class="chip ${cur === String(v) ? 'on' : ''}" data-set="${path}" data-v="${esc(v)}">${l}</button>`).join('')}</div>`;
  }
  const opt = (path, v, title, sub, right, on) =>
    `<button class="opt ${on ? 'on' : ''}" data-set="${path}" data-v="${esc(v)}"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}${right ? `<em>${right}</em>` : ''}</button>`;
  function vsHTML(title, path, items, note) {
    const cur = getP(P(), path);
    return `<div class="vs-wrap"><h3>${title}</h3><div class="vs">${items.map(([v, l, t, sub]) =>
      `<button class="${cur === v ? 'on' : ''}" data-set="${path}" data-v="${v}"><small>${l}</small><b>${t}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`).join('')}</div>${note ? `<p class="vs-note">${note}</p>` : ''}</div>`;
  }
  const saves = (a, b, la, lb) => { const d = Math.round(Math.abs(a - b)); return d < 1 ? 'About the same' : `${a < b ? la : lb} saves ${money(d)}`; };
  const linesHTML = (part, tot = 'Total') => (part.lines.length
    ? part.lines.map((x) => `<div class="ln ${x.cls}"><span>${esc(x.l)}${x.n ? `<small>${esc(x.n)}</small>` : ''}</span><b>${money(x.m)}</b></div>`).join('') +
      `<div class="ln tot"><span>${tot}</span><b>${money(part.total)}</b></div>`
    : '<p class="empty">Nothing here yet.</p>');
  function head(title, key, sub) {
    return `<div class="tab-head"><div><h1>${title}</h1><p>${esc(sub)}</p></div><b data-out="t-${key}"></b></div><p class="tab-live" data-html="tabLive"></p>`;
  }

  // ---------- the pixel night sky ----------
  function heroSVG() {
    const star = (x, y, dl) => `<rect class="tw" x="${x}" y="${y}" width="1" height="1" style="animation-delay:${dl}s"/>`;
    const burst = (cx, cy, col, dl, r = 9) => {
      const dots = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        dots.push(`<rect x="${Math.round(cx + Math.cos(a) * r)}" y="${Math.round(cy + Math.sin(a) * r)}" width="2" height="2"/>`);
        if (i % 2 === 0) dots.push(`<rect x="${Math.round(cx + Math.cos(a) * r * 0.55)}" y="${Math.round(cy + Math.sin(a) * r * 0.55)}" width="1" height="1"/>`);
      }
      return `<g class="fw" fill="${col}" style="animation-delay:${dl}s">${dots.join('')}</g>`;
    };
    return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true">
      <defs><linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1c86"/><stop offset=".7" stop-color="#16124f"/><stop offset="1" stop-color="#0b0f2e"/></linearGradient>
      <linearGradient id="hgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset="1" stop-color="#ffb52e"/></linearGradient></defs>
      <rect width="200" height="120" fill="url(#hsky)"/>
      <g fill="#fff">${star(14, 12, 0)}${star(40, 30, 0.7)}${star(70, 8, 1.4)}${star(96, 40, 2.1)}${star(118, 14, 0.4)}${star(186, 20, 1.1)}${star(8, 52, 1.8)}${star(60, 58, 2.4)}${star(192, 64, 0.9)}${star(132, 44, 1.6)}</g>
      ${burst(150, 28, '#ff6fb5', 0)}${burst(108, 22, '#3fe0d0', 1.2, 7)}${burst(184, 46, '#ffcf4a', 2.4, 8)}
      <g fill="url(#hgold)">
        <rect x="128" y="80" width="52" height="30"/><rect x="146" y="54" width="16" height="30"/><polygon points="144,56 154,28 164,56"/>
        <rect x="133" y="68" width="10" height="16"/><polygon points="131,70 138,52 145,70"/>
        <rect x="165" y="68" width="10" height="16"/><polygon points="163,70 170,52 177,70"/>
        <rect x="120" y="84" width="9" height="26"/><polygon points="118,86 124.5,70 131,86"/>
        <rect x="179" y="84" width="9" height="26"/><polygon points="177,86 183.5,70 190,86"/>
        <rect x="128" y="76" width="4" height="4"/><rect x="140" y="76" width="4" height="4"/><rect x="164" y="76" width="4" height="4"/><rect x="176" y="76" width="4" height="4"/>
      </g>
      <rect x="153" y="22" width="1" height="7" fill="#ffe7a0"/><rect x="154" y="22" width="6" height="3" fill="#ff6fb5"/>
      <g fill="#2a1a6e"><rect x="150" y="96" width="8" height="14"/><rect x="152" y="94" width="4" height="2"/><rect x="152" y="62" width="4" height="6"/>
        <rect x="136" y="74" width="4" height="5"/><rect x="168" y="74" width="4" height="5"/><rect x="123" y="92" width="3" height="5"/><rect x="182" y="92" width="3" height="5"/></g>
      <path d="M0 110 Q100 100 200 110 V120 H0 Z" fill="#0b0f2e"/>
    </svg>`;
  }

  // ---------- tabs ----------
  function tripTab(p, c) {
    const d = DEST[p.dest];
    return `
    <section class="hero">${heroSVG()}<div class="hero-copy"><div class="count"><b data-out="count"></b><span data-out="countLbl"></span></div><p class="hero-sub" data-out="heroSub"></p></div></section>
    <button class="stub" data-act="fw" aria-label="Trip total"><div class="stub-l"><small>Estimated trip total</small><b data-out="total2"></b><span data-out="stubSub"></span></div><div class="stub-r"><div><b data-out="perShort"></b>PER<br>PERSON</div></div></button>
    <div data-html="live"></div>
    <div class="card"><h2>Where to?</h2><div class="opts">${Object.entries(DEST).map(([id, x]) => opt('dest', id, x.name, x.place, '', p.dest === id)).join('')}</div></div>
    <div class="card"><h2>When</h2>
      <div class="grid2"><div class="fld"><label for="f-start">Arrive</label><div class="fld-in"><input id="f-start" type="date" data-k="start" value="${p.start}"></div></div>
      <div class="fld"><label>Leave</label><div class="out-box" data-out="leave"></div></div></div>
      ${stepRow('nights', 'Nights', '', 1, 30)}
      <p class="lbl">Crowd and price season</p>${chips('season', [['auto', 'Auto'], ...SEASONS.map((x) => [x.toLowerCase(), x])])}
      <p class="note" data-out="seasonNote"></p>
    </div>
    <div class="card"><h2>Who's going</h2>
      ${stepRow('adults', 'Adults', `Ages ${d.ages.adult}`, 1, 12)}${stepRow('kids', 'Kids', `Ages ${d.ages.kid}`, 0, 12)}${stepRow('babies', 'Babies', `${d.ages.baby}: free park tickets`, 0, 6)}
      ${d.ageNote ? `<p class="note">${esc(d.ageNote)}</p>` : ''}
    </div>
    <div class="card"><h2>Leaving from</h2>
      <div class="grid2">${textBox('from', 'Home city', 'Atlanta, GA', { later: true })}${textBox('airport', 'Home airport', 'ATL', { later: true, attrs: 'autocapitalize="characters"' })}</div>
      <p class="note">Used to look up today's flights, driving miles and gas prices.</p>
    </div>
    <div class="card"><h2>Where the money goes</h2><div data-html="breakdown"></div></div>
    <div class="card"><h2>Extras</h2>${priceBox('extras.souv', 'Souvenirs and treats, whole trip', (c) => c.extras.souv)}
      ${p.extras.items.map((it, i) => `<div class="item">${textBox(`extras.items.${i}.n`, 'What', 'Stroller rental')}${numBox(`extras.items.${i}.a`, 'Cost', { pre: '$', ph: '0' })}<button class="x" data-act="delItem" data-i="${i}" aria-label="Remove">×</button></div>`).join('')}
      <button class="btn" data-act="addItem">+ Add something else</button>
      <div class="mt" data-html="lines-extras"></div></div>
    <div class="card"><h2>Saving for it</h2>${numBox('saved', 'Saved so far', { pre: '$', ph: '0' })}<div data-html="save"></div></div>
    <button class="btn gold" data-act="share">Share this estimate</button>
    <button class="btn" data-act="server">${hasServer() ? 'Price server settings' : 'Turn on live prices'}</button>
    <p class="fine">Magic Trip is a personal estimator. It isn't made by or connected with Disney. Prices change often, so check before you book.</p>`;
  }

  function ticketsTab(p) {
    const d = DEST[p.dest], T = d.tickets, t = p.tickets, max = Math.min(T.maxDays, p.nights + 1);
    return `${head('Tickets', 'tickets', d.parks.join(' · '))}
    <div class="card"><h2>Park days</h2>${stepRow('tickets.days', 'Days in the parks', `Up to ${max} for this trip`, 0, max)}
      ${T.types.length > 1
    ? `<p class="lbl">Ticket type</p><div class="opts">${T.types.map((x) => opt('tickets.type', x.id, x.n, x.d, x.add && t.days && x.add[t.days] ? `+${money(Math.round((x.add[t.days] || 0) * (1 + T.tax)))}<small>a ticket</small>` : '', t.type === x.id)).join('')}</div>`
    : `<p class="note">${esc(T.types[0].d)}</p>`}
    </div>
    ${t.days ? `<div class="card"><h2>Ticket prices</h2><div class="grid2">${priceBox('tickets.priceA', `Adult (${d.ages.adult})`, (c) => c.tickets.a, { sec: 'tix' })}${p.kids ? priceBox('tickets.priceK', `Kid (${d.ages.kid})`, (c) => c.tickets.k, { sec: 'tix' }) : ''}</div>
      <p class="note">For the whole ${t.days}-day ticket, tax included. ${esc(d.ages.baby)}: free.</p><div data-html="note:tix"></div></div>` : ''}
    <div class="card"><h2>Skip the lines</h2>
      ${d.ll.multi ? stepRow('tickets.llDays', d.ll.multi.n, `${esc(d.ll.multi.d)} Days you'll buy it.`, 0, t.days) : ''}
      ${d.ll.multi && t.llDays ? priceBox('tickets.llPrice', 'Price per person per day', (c) => c.tickets.mp, { sec: 'tix', cents: true }) : ''}
      ${stepRow('tickets.sp', d.ll.single.n, `${esc(d.ll.single.d)} Rides per person, whole trip.`, 0, 30)}
      ${t.sp ? priceBox('tickets.spPrice', 'Average price per ride', (c) => c.tickets.sp, { sec: 'tix', cents: true }) : ''}
    </div>
    ${d.photo ? `<div class="card"><h2>Photos</h2>${togRow('tickets.photo', d.photo.n, 'Every ride photo and PhotoPass picture for the trip')}${t.photo ? priceBox('tickets.photoPrice', 'Price', (c) => c.tickets.ph) : ''}</div>` : ''}
    <div class="card"><h2>Tickets total</h2><div data-html="lines-tickets"></div></div>`;
  }

  function travelTab(p) {
    const d = DEST[p.dest];
    return `${head('Travel', 'travel', `Getting to ${d.place} and back`)}
    <div data-html="vs-travel"></div>
    ${p.travel.mode === 'drive' ? driveCards(p) : flyCards(p)}
    <div class="card"><h2>${p.travel.mode === 'drive' ? 'Driving' : 'Flying'} total</h2><div data-html="lines-travel"></div></div>
    <p class="note">Parking and rides to the parks are counted under Hotel, because they depend on where you stay.</p>`;
  }
  function driveCards(p) {
    const v = p.travel.drive;
    return `<div class="card"><h2>The drive</h2>
      ${p.from.trim() ? `<p class="note">From ${esc(p.from)} to ${esc(DEST[p.dest].place)}.</p>` : '<p class="warn">Add your home city on the Trip tab, or type the miles, to work out gas.</p>'}
      <div class="grid2">${priceBox('travel.drive.miles', 'Miles one way', (c) => c.drive.miles, { pre: '', suf: 'mi', sec: 'drive', empty: 'Type the miles' })}${numBox('travel.drive.mpg', 'Your car\'s mpg', { ph: '25', suf: 'mpg' })}</div>
      <div class="grid2">${priceBox('travel.drive.gas', 'Gas per gallon', (c) => c.drive.gas, { cents: true, sec: 'drive' })}${priceBox('travel.drive.tolls', 'Tolls, round trip', (c) => c.drive.tolls, { sec: 'drive' })}</div>
      ${stepRow('travel.drive.cars', 'Cars', 'Taking more than one car?', 1, 4)}
      <div data-html="note:drive"></div></div>
    <div class="card"><h2>On the road</h2>
      ${stepRow('travel.drive.stops', 'Hotel nights on the way', 'Count both directions', 0, 6)}
      ${v.stops ? numBox('travel.drive.stopRate', 'Hotel price per night', { pre: '$', ph: '130' }) : ''}
      ${priceBox('travel.drive.food', 'Meals on the road', (c) => c.drive.food)}
      ${togRow('travel.drive.wear', 'Count wear and tear', 'Oil, tires and upkeep: about 12¢ a mile')}
    </div>`;
  }
  function flyCards(p) {
    const d = DEST[p.dest], f = p.travel.fly, tr = transferOf(p), home = (p.airport || p.from).trim();
    return `<div class="card"><h2>Flights</h2>
      ${home ? `<p class="note">${esc(home)} to ${esc(d.airport)}, round trip, economy.</p>` : '<p class="warn">Add your home airport on the Trip tab to look up today\'s fares.</p>'}
      <div class="grid2">${priceBox('travel.fly.fareA', 'Adult fare', (c) => c.fly.fa, { sec: 'fly' })}${p.kids ? priceBox('travel.fly.fareK', 'Kid fare', (c) => c.fly.fk, { sec: 'fly' }) : ''}</div>
      ${p.babies ? '<p class="note">Babies under 2 can usually fly on a lap: free on US flights, about 10% of a fare on international ones.</p>' : ''}
      ${stepRow('travel.fly.bags', 'Checked bags', 'For the whole group, each way', 0, 20)}
      ${f.bags ? priceBox('travel.fly.bagFee', 'Bag fee, each way', (c) => c.fly.bag, { sec: 'fly' }) : ''}
      ${togRow('travel.fly.homePark', 'Park at your home airport', plural(p.nights + 1, 'day'))}
      ${f.homePark ? numBox('travel.fly.homeRate', 'Airport parking per day', { pre: '$', ph: '20' }) : ''}
      <div data-html="note:fly"></div></div>
    <div class="card"><h2>Airport to hotel</h2><div class="opts">${d.transfers.map((t) => opt(`travel.fly.to.${p.dest}`, t.id, t.n, t.d, t.k === 'free' ? 'Free' : money(transferCost(t, p)), t.id === tr.id)).join('')}</div>
      <div class="mt">${priceBox('travel.fly.toCost', tr.k === 'rental' ? 'Rental car, whole trip' : 'Round trip for everyone', (c) => c.fly.to, { sec: 'fly' })}</div></div>`;
  }

  function hotelTab(p) {
    const d = DEST[p.dest];
    return `${head('Hotel', 'hotel', `${plural(p.nights, 'night')} in ${d.place}`)}
    <div data-html="vs-hotel"></div>
    ${p.hotel.where === 'disney' ? disneyCards(p) : offCards(p)}
    <div class="card"><h2>Hotel total</h2><div data-html="lines-hotel"></div></div>`;
  }
  function disneyCards(p) {
    const d = DEST[p.dest], h = resortOf(p), r = roomOf(p), sleeps = r.s || h.sleeps, { AK } = who(p);
    const perks = h.c === 'partner' && d.perks.partner ? d.perks.partner : [...d.perks.all, ...((h.c === 'deluxe' || h.c === 'villa') && d.perks.deluxe ? d.perks.deluxe : [])];
    const order = ['value', 'moderate', 'camp', 'deluxe', 'villa', 'partner'];
    const groups = order.map((cat) => [cat, d.hotels.filter((x) => x.c === cat)]).filter(([, hs]) => hs.length);
    return `<div class="card sel-resort c-${h.c}"><span class="r-cat">${CAT[h.c]}</span><h2>${esc(h.n)}</h2><p class="r-tag">${esc(h.t)} · ${r.n} sleeps ${sleeps}</p><ul class="perks">${perks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h2>Room</h2><div class="opts">${rooms(h).map((x) => opt('hotel.room', x.id, x.n, x.s ? `Sleeps ${x.s}` : `Sleeps ${h.sleeps}`, x.f === 1 ? '' : `+${Math.round((x.f - 1) * 100)}%`, x.id === r.id)).join('')}</div>
      ${stepRow('hotel.rooms', 'Rooms', `${AK} people need ${Math.ceil(AK / sleeps)}`, 1, 6)}
      <div data-html="roomWarn"></div>
      <div class="mt">${priceBox('hotel.rate', 'Price per night, before tax', (c) => c.dis.rate, { sec: 'hotel' })}</div>
      <p class="note">Average of your ${plural(p.nights, 'night')}. Weekends and holidays cost more.</p><div data-html="note:hotel"></div></div>
    <div class="card"><h2>Pick a resort</h2><p class="note">Built-in prices per night for your dates, standard room. Pick one and the app checks today's price.</p>
      ${groups.map(([cat, hs]) => `<p class="grp c-${cat}"><span class="r-cat">${CAT[cat]}</span></p><div class="resorts">${hs.map((x) => `<button class="resort ${x.id === h.id ? 'on' : ''}" data-resort="${x.id}"><b>${esc(x.n)}</b><small>${esc(x.t)}</small><em>${money(Math.round(nightly(p, x.r, SM[x.c])))}<small>a night</small></em></button>`).join('')}</div>`).join('')}
    </div>`;
  }
  function offCards(p) {
    const d = DEST[p.dest], o = offOf(p), car = hasCar(p);
    const parks = { drive: car ? `You'll pay about ${money(d.parkParking)} a day to park at the theme parks.` : `Without a car, rides to the parks cost about ${money(d.ride)} a day.`, walk: 'You can walk to the parks.', shuttle: 'A free shuttle bus runs to the parks.', train: d.train ? `The train to the parks costs about ${money2(d.train)} a person a day.` : 'Take the train to the parks.' }[o.parks];
    return `<div class="card"><h2>What kind of place?</h2><div class="opts">${d.off.map((x) => opt('hotel.off.kind', x.id, x.n, x.d, `${money(Math.round(nightly(p, x.r, OFFM)))}<small>a night</small>`, x.id === o.id)).join('')}</div></div>
    <div class="card"><h2>Price</h2>
      <div class="grid2">${priceBox('hotel.off.rate', 'Per night, before tax', (c) => c.off.rate, { sec: 'off' })}${priceBox('hotel.off.fee', 'Resort fee per night', (c) => c.off.fee, { sec: 'off' })}</div>
      ${car || o.clean ? `<div class="grid2">${car ? priceBox('hotel.off.park', 'Parking per night', (c) => c.off.park, { sec: 'off' }) : ''}${o.clean ? priceBox('hotel.off.clean', 'Cleaning fee', (c) => c.off.clean) : ''}</div>` : ''}
      ${stepRow('hotel.off.rooms', o.id === 'home' ? 'Homes' : 'Rooms', '', 1, 6)}
      <p class="note">${esc(parks)}</p><div data-html="note:off"></div></div>`;
  }

  function diningTab(p) {
    const d = DEST[p.dest], mode = d.plans.length ? p.dining.mode : 'own';
    return `${head('Food', 'dining', `${plural(p.nights + 1, 'day')} of eating`)}
    ${d.plans.length ? '<div data-html="vs-dining"></div>' : `<p class="note">${esc(d.planNote)}</p>`}
    ${mode === 'plan' ? planCards(p) : ownCards(p)}
    <div class="card"><h2>Food total</h2><div data-html="lines-dining"></div></div>`;
  }
  function planCards(p) {
    const d = DEST[p.dest], pl = planOf(p);
    return `<div class="card"><h2>Which plan?</h2><div class="opts">${d.plans.map((x) => opt(`dining.plan.${p.dest}`, x.id, x.n, x.d, '', x.id === pl.id)).join('')}</div><p class="note">${esc(d.planNote)}</p></div>
    <div class="card"><h2>Plan price</h2><div class="grid2">${priceBox('dining.planA', `Adult (${d.ages.adult}), a night`, (c) => c.plan.pa, { sec: 'dine', cents: true })}${p.kids ? priceBox('dining.planK', `Kid (${d.ages.kid}), a night`, (c) => c.plan.pk, { sec: 'dine', cents: true }) : ''}</div>
      <p class="note">Character meals and sit-down restaurants use the plan's table-service credits.</p><div data-html="note:dine"></div></div>`;
  }
  function ownCards(p) {
    const ms = mealsFor(p);
    return `<div class="card"><h2>Everyday eating</h2>${chips('dining.style', STYLES.map((s) => [s[0], s[1]]))}
      <div class="evgrid"><span class="h"></span><span class="h">Adult</span><span class="h">${p.kids ? 'Kid' : ''}</span>
      ${['b', 'l', 'd', 's'].map((m, i) => `<span class="rl">${MEAL[m]}</span>${miniBox(`dining.ev.a.${i}`, (c) => c.own.mealA[i], `${MEAL[m]}, adult`)}${p.kids ? miniBox(`dining.ev.k.${i}`, (c) => c.own.mealK[i], `${MEAL[m]}, kid`) : '<span></span>'}`).join('')}</div>
      <p class="note">Per person per day at counter-service spots. <span data-out="evNote"></span></p><div data-html="note:dine"></div></div>
    <div class="card"><h2>Restaurants</h2><p class="note">Character meals and sit-down restaurants you plan to book. Each one takes the place of that day's everyday meal.</p>
      ${ms.map(({ m, i, R }) => `<div class="meal"><div class="meal-h"><div><b>${esc(R.id === 'custom' ? m.name || 'Other restaurant' : R.n)}</b><small>${MEAL[m.m]} · ${esc(R.w)}</small></div><button class="x" data-act="delMeal" data-i="${i}" aria-label="Remove">×</button></div>
        ${R.id === 'custom' ? `${textBox(`dining.meals.${i}.name`, 'Restaurant name', 'Name')}<div class="mt">${chips(`dining.meals.${i}.m`, [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner']])}</div>` : ''}
        <div class="grid2 mt">${priceBox(`dining.meals.${i}.pa`, 'Adult price', (c) => itemOf(c, i).pa, { sec: 'rest' })}${p.kids ? priceBox(`dining.meals.${i}.pk`, 'Kid price', (c) => itemOf(c, i).pk, { sec: 'rest' }) : ''}</div>
        ${stepRow(`dining.meals.${i}.a`, 'Adults eating', '', 0, p.adults, { v: Math.min(p.adults, num(m.a, p.adults)) })}${p.kids ? stepRow(`dining.meals.${i}.k`, 'Kids eating', '', 0, p.kids, { v: Math.min(p.kids, num(m.k, p.kids)) }) : ''}</div>`).join('')}
      <button class="btn gold" data-act="addRest">+ Add a restaurant</button></div>`;
  }
  const itemOf = (c, i) => c.own.items.find((x) => x.i === i) || { pa: pick(null, null, 0), pk: pick(null, null, 0) };

  // ---------- parts of the screen that update as you type ----------
  const TAB_SEC = (p) => ({ tickets: 'tix', travel: p.travel.mode === 'fly' ? 'fly' : 'drive', hotel: p.hotel.where === 'off' ? 'off' : 'hotel', dining: 'dine' }[S.tab]);
  const elapsed = () => Math.round((Date.now() - LIVE.started) / 1000);
  function stageMsg() {
    const words = { tix: 'Looking up ticket prices', hotel: 'Checking Disney hotel rates', off: 'Checking hotels nearby', fly: 'Checking flights', drive: 'Checking miles and gas prices', dine: 'Checking food prices', rest: 'Checking restaurant prices' };
    const list = LIVE.secs.map((s) => words[s]).filter(Boolean);
    return (list[Math.floor(elapsed() / 8) % Math.max(1, list.length)] || 'Searching the web') + '…';
  }
  const HTML = {
    live(p) {
      if (!hasServer()) {
        return `<div class="card live-card"><div class="live-h"><span class="dot"></span><b>Built-in prices</b></div><p class="note">These are typical prices from December 2026. Turn on live prices and the app looks up today's prices for your exact trip on its own.</p><button class="btn gold" data-act="server">Turn on live prices</button></div>`;
      }
      if (LIVE.busy && LIVE.pid === p.id) {
        const msg = LIVE.msgs.length ? LIVE.msgs[LIVE.msgs.length - 1] : stageMsg();
        return `<div class="card live-card busy"><div class="live-h"><span class="dot"></span><b>Checking today's prices…</b><em>${elapsed()}s</em></div><div class="prog run"><i style="width:${Math.min(94, 6 + elapsed() * 0.9)}%"></i></div><p class="note">${esc(msg)}</p><p class="note">Looking up ${LIVE.secs.map((s) => SEC_NAME[s]).join(', ')}. This usually takes 1–2 minutes, and you can keep planning.</p></div>`;
      }
      const m = p.live.meta, need = needed(p);
      if (LIVE.err && LIVE.errPid === p.id) {
        return `<div class="card live-card bad"><div class="live-h"><span class="dot"></span><b>The price search didn't finish</b></div><p class="note">${esc(LIVE.err)}</p><p class="note">${m ? `Showing prices from ${ago(m.at)} where they still match your trip, and estimates for the rest.` : 'Showing built-in estimates for now.'}</p><button class="btn" data-act="search">Try again</button></div>`;
      }
      if (LIVE.capped && need.length) {
        return `<div class="card live-card bad"><div class="live-h"><span class="dot"></span><b>Daily search limit reached</b></div><p class="note">The app already ran ${SV.cap} automatic searches today. ${need.map((s) => SEC_NAME[s]).join(', ')} ${need.length === 1 ? 'shows' : 'show'} estimates until tomorrow, or search now.</p><button class="btn" data-act="search">Search now</button></div>`;
      }
      if (!m) return '<div class="card live-card"><div class="live-h"><span class="dot"></span><b>Getting today\'s prices…</b></div><p class="note">The search starts in a moment.</p></div>';
      return `<div class="card live-card ok"><div class="live-h"><span class="dot"></span><b>Today's prices</b><em>checked ${ago(m.at)}</em></div>${m.summary ? `<p class="note">${esc(m.summary)}</p>` : ''}${need.length ? `<p class="note"><b>Your trip changed.</b> Updating ${need.map((s) => SEC_NAME[s]).join(', ')} in a moment…</p>` : ''}<div class="grid2"><button class="btn" data-act="sources">What it found</button><button class="btn" data-act="search">Check again</button></div></div>`;
    },
    tabLive(p) {
      if (!hasServer()) return '<span class="est-tag">Built-in estimates</span> · <button class="reset" data-act="server">Turn on live prices</button>';
      const sec = TAB_SEC(p), L = sec && p.live[sec];
      if (LIVE.busy && LIVE.pid === p.id && LIVE.secs.includes(sec)) return `<span class="spark"></span>Checking today's prices… ${elapsed()}s`;
      if (L && L.sig === sigOf(p, sec) && Object.values(L.data || {}).some((x) => val(x) != null)) return `<span class="est-tag live">✦ Today's prices</span> · checked ${ago(L.at)}`;
      if (LIVE.err && LIVE.errPid === p.id) return '<span class="est-tag">Estimates</span> · the price search failed · <button class="reset" data-act="search">Try again</button>';
      return '<span class="est-tag">Estimates</span> · today\'s prices load in a moment';
    },
    breakdown(p, c) {
      const parts = PARTS.map(([k, l, col]) => [k, l, col, c[k].total]), tot = c.total || 1;
      const sub = {
        tickets: c.tickets.n ? `${c.tickets.n}-day ${typeOf(p).n}` : 'No park days',
        travel: p.travel.mode === 'fly' ? `Flying from ${(p.airport || p.from || 'home').trim()}` : `Driving${p.from.trim() ? ` from ${p.from.trim()}` : ''}`,
        hotel: p.hotel.where === 'off' ? offOf(p).n : resortOf(p).n,
        dining: p.dining.mode === 'plan' && c.plan ? c.plan.pl.n : 'Pay as you go',
        extras: 'Souvenirs and more',
      };
      return `<div class="bar">${parts.map(([, , col, t]) => (t > 0 ? `<i style="width:${((t / tot) * 100).toFixed(2)}%;background:${col}"></i>` : '')).join('')}</div>` +
        parts.map(([k, l, col, t]) => `<button class="bk" ${k === 'extras' ? '' : `data-tab="${k}"`}><i style="background:${col}"></i><span><b>${l}</b><small>${esc(sub[k])}</small></span><em>${money(t)}<small>${Math.round((t / tot) * 100)}%</small></em></button>`).join('') +
        `<div class="ln tot"><span>Total</span><b>${money(c.total)}</b></div><p class="note">About <b>${money(c.per)}</b> per person${p.babies ? ', not counting babies' : ''}.</p>`;
    },
    save(p, c) {
      const saved = num(p.saved), left = Math.max(0, c.total - saved), pct = c.total ? Math.min(100, (saved / c.total) * 100) : 0;
      const days = dayDiff(today(), parseYmd(p.start)), months = Math.max(1, Math.floor(days / 30.44));
      return `<div class="prog"><i style="width:${pct.toFixed(1)}%"></i></div><p class="note"><b>${Math.round(pct)}%</b> saved · ${money(left)} to go</p>${left > 0 && days > 0 ? `<p class="big-save">${money(left / months)}<small> a month for ${plural(months, 'month')}</small></p>` : ''}`;
    },
    'lines-tickets': (p, c) => linesHTML(c.tickets),
    'lines-travel': (p, c) => (p.travel.mode === 'drive' && c.drive.noMiles ? '<p class="warn">Gas isn\'t counted yet: add your home city or the miles.</p>' : '') + linesHTML(c.travel),
    'lines-hotel': (p, c) => linesHTML(c.hotel),
    'lines-dining': (p, c) => linesHTML(c.dining),
    'lines-extras': (p, c) => linesHTML(c.extras, 'Extras total'),
    'vs-travel': (p, c) => vsHTML('Drive or fly?', 'travel.mode', [
      ['drive', 'Drive', c.drive.noMiles ? '—' : money(c.drive.total), c.drive.noMiles ? 'Add your home city' : 'Gas, tolls, stops'],
      ['fly', 'Fly', money(c.fly.total), 'Flights, bags, airport rides'],
    ], c.drive.noMiles ? '' : saves(c.drive.total, c.fly.total, 'Driving', 'Flying')),
    'vs-hotel': (p, c) => vsHTML('Disney hotel or nearby?', 'hotel.where', [
      ['disney', 'Disney hotel', money(c.dis.total), resortOf(p).n], ['off', 'Off property', money(c.off.total), offOf(p).n],
    ], saves(c.dis.total, c.off.total, 'Disney', 'Staying off property') + (p.hotel.where === 'disney' ? '' : '. Includes parking or rides to the parks.')),
    'vs-dining': (p, c) => (c.plan ? vsHTML('Dining plan or pay as you go?', 'dining.mode', [
      ['plan', 'Dining plan', money(c.plan.total), c.plan.pl.n], ['own', 'Pay as you go', money(c.own.total), 'Everyday food and restaurants'],
    ], saves(c.plan.total, c.own.total, 'The plan', 'Paying as you go')) : ''),
    roomWarn(p) {
      const r = roomOf(p), sleeps = r.s || resortOf(p).sleeps, need = Math.ceil(who(p).AK / sleeps);
      return p.hotel.rooms < need ? `<p class="warn">A ${esc(r.n.toLowerCase())} sleeps ${sleeps}. ${who(p).AK} people need ${plural(need, 'room')}.</p>` : '';
    },
    note(p, c, sec) {
      const L = liveOf(p, sec);
      return L.note ? `<p class="note live-note">✦ ${esc(L.note)}</p>` : '';
    },
  };
  function outputs(p, c) {
    const d = DEST[p.dest], s = parseYmd(p.start), end = addDays(s, p.nights), days = dayDiff(today(), s), se = season(p), { AK } = who(p);
    const t = (k) => money(c[k].total);
    return {
      total: money(c.total), total2: money(c.total),
      topLbl: LIVE.busy ? 'Updating prices…' : 'Trip total',
      count: days > 0 ? String(days) : days > -p.nights ? 'Now!' : '—',
      countLbl: days > 0 ? `${days === 1 ? 'day' : 'days'} until ${d.short}` : days > -p.nights ? `Enjoy ${d.short}!` : 'Pick new dates',
      heroSub: `${fmtDate(s)} – ${fmtDate(end)} · ${plural(p.nights, 'night')}`,
      stubSub: `${plural(AK, 'person', 'people')}${p.babies ? ` + ${plural(p.babies, 'baby', 'babies')}` : ''} · ${d.short}`,
      perShort: c.per >= 10000 ? '$' + (c.per / 1000).toFixed(1) + 'k' : money(c.per),
      leave: fmtDate(end, { weekday: 'short', month: 'short', day: 'numeric' }),
      seasonNote: `${SEASONS[se.i]} season: ${se.why}. ${['Lower prices and smaller crowds.', 'Typical prices and crowds.', 'Higher prices and bigger crowds.', 'The highest prices and biggest crowds of the year.'][se.i]}${hasServer() ? " This only changes the built-in estimates: today's prices already match your dates." : ''}`,
      't-tickets': t('tickets'), 't-travel': t('travel'), 't-hotel': t('hotel'), 't-dining': t('dining'),
      evNote: c.own.liveEv ? "✦ Based on today's prices." : 'Built-in estimates.',
    };
  }
  const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  function refresh(c = calc(P())) {
    CUR = c;
    const p = P(), outs = outputs(p, c);
    $('#planName').textContent = p.name;
    $$('[data-out]').forEach((el) => { const v = outs[el.dataset.out]; if (v !== undefined && el.textContent !== v) el.textContent = v; });
    $$('[data-html]').forEach((el) => { const [k, arg] = el.dataset.html.split(':'); if (HTML[k]) setHTML(el, HTML[k](p, c, arg)); });
    for (const [path, get, o] of FIELDS) {
      let pk;
      try { pk = get(c); } catch { continue; }
      const el = $(`[data-k="${path}"]`);
      if (!el || !pk) continue;
      const ph = fmtV(pk.alt.v, o);
      if (el.placeholder !== ph) el.placeholder = ph;
      const note = !o.mini && $(`[data-note="${path}"]`);
      if (note) setHTML(note, noteHTML(path, pk, o));
    }
  }
  function refreshLive() { // only the parts that show search progress, so taps elsewhere are never lost
    const p = P();
    $$('[data-html="live"],[data-html="tabLive"]').forEach((el) => setHTML(el, HTML[el.dataset.html](p, CUR)));
    const lbl = $('[data-out="topLbl"]'), want = LIVE.busy ? 'Updating prices…' : 'Trip total';
    if (lbl.textContent !== want) lbl.textContent = want;
    for (const [path, get, o] of FIELDS) {
      const note = !o.mini && $(`[data-note="${path}"]`);
      if (!note) continue;
      try { setHTML(note, noteHTML(path, get(CUR), o)); } catch { /* the field is gone */ }
    }
  }
  function render() {
    const p = P();
    CUR = calc(p);
    FIELDS = [];
    $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === S.tab));
    const tabs = { trip: tripTab, tickets: ticketsTab, travel: travelTab, hotel: hotelTab, dining: diningTab };
    $('#view').innerHTML = (tabs[S.tab] || tripTab)(p, CUR);
    refresh(CUR);
  }

  // ---------- changes ----------
  const PRICED = ['tickets.priceA', 'tickets.priceK', 'tickets.llPrice', 'tickets.spPrice', 'tickets.photoPrice', 'travel.drive.miles', 'travel.drive.gas',
    'travel.drive.tolls', 'travel.fly.fareA', 'travel.fly.fareK', 'travel.fly.bagFee', 'travel.fly.toCost', 'hotel.rate', 'hotel.off.rate', 'hotel.off.fee',
    'hotel.off.park', 'hotel.off.clean', 'dining.planA', 'dining.planK'];
  // When one choice changes, prices you typed for the old choice no longer fit
  const RESETS = [
    [(k) => k === 'tickets.days' || k === 'tickets.type', ['tickets.priceA', 'tickets.priceK']],
    [(k) => k === 'hotel.room', ['hotel.rate']],
    [(k) => k === 'hotel.off.kind', ['hotel.off.rate', 'hotel.off.fee', 'hotel.off.park', 'hotel.off.clean']],
    [(k) => k.startsWith('travel.fly.to.'), ['travel.fly.toCost']],
    [(k) => k.startsWith('dining.plan.'), ['dining.planA', 'dining.planK']],
  ];
  function setVal(p, path, raw) {
    const cur = getP(p, path), v = typeof cur === 'number' ? +raw : raw;
    if (cur === v) return false;
    setP(p, path, v);
    if (path === 'dest') {
      PRICED.forEach((k) => setP(p, k, null));
      p.dining.ev = { a: [null, null, null, null], k: [null, null, null, null] };
      if (!['wdw', 'dl'].includes(v)) p.travel.mode = 'fly';
    }
    for (const [match, list] of RESETS) if (match(path)) list.forEach((k) => setP(p, k, null));
    return true;
  }
  function done() {
    fix();
    save();
    render();
    schedule();
  }
  function go(tab) {
    S.tab = tab;
    save();
    render();
    window.scrollTo(0, 0);
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-tab],[data-set],[data-step],[data-tog],[data-reset],[data-resort],[data-act]');
    if (!el) return;
    const p = P(), ds = el.dataset;
    if (ds.act) return act(ds.act, el, e);
    if (ds.tab) return go(ds.tab);
    if (ds.set) { if (setVal(p, ds.set, ds.v)) done(); return; }
    if (ds.step) {
      const cur = num(getP(p, ds.step), num(ds.def));
      setP(p, ds.step, Math.min(+ds.max, Math.max(+ds.min, cur + +ds.d)));
      return done();
    }
    if (ds.tog) { setP(p, ds.tog, !getP(p, ds.tog)); return done(); }
    if (ds.reset) { setP(p, ds.reset, null); return done(); }
    if (ds.resort) {
      if (p.hotel.resort[p.dest] !== ds.resort) {
        p.hotel.resort[p.dest] = ds.resort;
        p.hotel.room = 'std';
        p.hotel.rate = null;
        fireworks(1, e.clientX, e.clientY);
        done();
      }
    }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset || !el.dataset.k || el.type === 'date') return;
    let v = el.value;
    if ('num' in el.dataset) {
      const t = v.replace(/[^0-9.]/g, '');
      v = t === '' || t === '.' ? null : +t;
      if (v !== null && !Number.isFinite(v)) v = null;
    }
    setP(P(), el.dataset.k, v);
    save();
    refresh();
    if (!('later' in el.dataset)) schedule();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.dataset || !el.dataset.k) return;
    if (el.type === 'date') {
      if (parseYmd(el.value)) { P().start = el.value; done(); } else el.value = P().start;
      return;
    }
    if ('later' in el.dataset) { fix(); save(); schedule(800); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); schedule(800); } });

  let delArmed = false;
  function act(a, el, e) {
    const p = P();
    switch (a) {
      case 'plans': delArmed = false; return plansSheet();
      case 'closeSheet': return closeSheet();
      case 'fw': return fireworks(5);
      case 'addItem': p.extras.items.push({ n: '', a: null }); return done();
      case 'delItem': p.extras.items.splice(+el.dataset.i, 1); return done();
      case 'addRest': return restSheet();
      case 'pickRest': {
        const R = REST.find((r) => r.id === el.dataset.r);
        p.dining.meals.push({ id: uid(), r: el.dataset.r, m: el.dataset.m, a: null, k: null, pa: null, pk: null, name: '' });
        closeSheet();
        done();
        toast(`Added ${R ? R.n : 'a restaurant'}`);
        fireworks(1, e.clientX, e.clientY);
        return;
      }
      case 'delMeal': p.dining.meals.splice(+el.dataset.i, 1); return done();
      case 'pickPlan': S.cur = el.dataset.id; save(); closeSheet(); render(); schedule(600); return;
      case 'newPlan': {
        const n = newPlan(`Trip ${S.plans.length + 1}`);
        S.plans.push(n); S.cur = n.id; save(); closeSheet(); go('trip'); schedule(600); toast('New trip started');
        return;
      }
      case 'copyPlan': {
        const n = normalize(JSON.parse(JSON.stringify(p)));
        n.id = uid(); n.name = `${p.name} (copy)`.slice(0, 60);
        S.plans.push(n); S.cur = n.id; save(); closeSheet(); render(); toast('Copied. Change anything to compare.');
        return;
      }
      case 'delPlan':
        if (!delArmed) { delArmed = true; return plansSheet(); }
        S.plans = S.plans.filter((x) => x.id !== p.id); S.cur = S.plans[0].id; delArmed = false;
        save(); closeSheet(); go('trip'); toast('Trip deleted');
        return;
      case 'share': return share();
      case 'server': return serverSheet();
      case 'search': return startSearch(true);
      case 'sources': return sourcesSheet();
      default:
    }
  }

  // ---------- sheets ----------
  function openSheet(html, mount) {
    const w = $('#sheet'), body = $('.sheet-body', w);
    body.innerHTML = html;
    w.hidden = false;
    document.body.style.overflow = 'hidden';
    if (mount) mount(body);
  }
  function closeSheet() {
    $('#sheet').hidden = true;
    document.body.style.overflow = '';
    delArmed = false;
  }
  let toastT = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function plansSheet() {
    const p = P();
    openSheet(`<h2>Your trips</h2>
      <div class="fld"><label for="f-name">Trip name</label><div class="fld-in"><input id="f-name" data-k="name" value="${esc(p.name)}" autocomplete="off" enterkeyhint="done"></div></div>
      <div class="plans">${S.plans.map((x) => `<button class="plan ${x.id === p.id ? 'on' : ''}" data-act="pickPlan" data-id="${x.id}"><span><b>${esc(x.name)}</b><small>${esc(DEST[x.dest].short)} · ${fmtDate(parseYmd(x.start))} · ${plural(x.nights, 'night')}</small></span><em>${money(calc(x).total)}</em></button>`).join('')}</div>
      <div class="grid2"><button class="btn" data-act="copyPlan">Copy this trip</button><button class="btn" data-act="newPlan">New trip</button></div>
      ${S.plans.length > 1 ? `<button class="btn danger" data-act="delPlan">${delArmed ? 'Tap again to delete' : 'Delete this trip'}</button>` : ''}`);
  }

  function restSheet() {
    const p = P(), list = REST.filter((r) => r.dest === p.dest || r.dest === 'all');
    const groups = [['char', 'Character dining'], ['theme', 'Themed and sit-down'], ['sig', 'Signature dining'], ['custom', 'Somewhere else']];
    const draw = (q) => {
      q = q.trim().toLowerCase();
      return groups.map(([t, l]) => {
        const rs = list.filter((r) => r.type === t && (!q || `${r.n} ${r.w}`.toLowerCase().includes(q)));
        return rs.length ? `<p class="grp">${l}</p>` + rs.map((r) => `<div class="rest"><b>${esc(r.n)}</b><small>${esc(r.w)}</small><div class="chips">${Object.entries(r.m).map(([m, [a]]) => `<button class="chip" data-act="pickRest" data-r="${r.id}" data-m="${m}">${MEAL[m]} <span>${r.id === 'custom' ? '' : money(a)}</span></button>`).join('')}</div></div>`).join('') : '';
      }).join('') || '<p class="empty">No matches.</p>';
    };
    openSheet(`<h2>Add a restaurant</h2><p class="note">Built-in adult prices with a drink, before tax and tip. The app checks today's prices after you add one.</p>
      <div class="fld mt"><div class="fld-in"><input id="rq" placeholder="Search restaurants" autocomplete="off" aria-label="Search restaurants"></div></div><div id="rlist">${draw('')}</div>`,
    (body) => { $('#rq', body).addEventListener('input', (ev) => { $('#rlist', body).innerHTML = draw(ev.target.value); }); });
  }

  function serverSheet(msg = '') {
    let url = SV.url, code = SV.code;
    if (!url) { // Same phone and browser as Net Worth? Offer its server name as a starting point.
      try {
        const nw = JSON.parse(localStorage.getItem('networth.v1') || '{}').settings || {};
        if (nw.plaidUrl) url = String(nw.plaidUrl).replace('networth-plaid', 'magictrip-prices');
        if (nw.plaidCode && !code) code = String(nw.plaidCode);
      } catch { /* ignore */ }
    }
    const day = SV.day === ymd(today()) ? SV.n : 0;
    openSheet(`<h2>Live prices</h2>
      <p class="note">Your price server looks up today's prices on the web for your exact trip. It uses Claude with web search, billed to your Anthropic account: about $0.30–$1 for a full search, less when only one part of your trip changed.</p>
      <div class="fld mt"><label for="sUrl">Price server address</label><div class="fld-in"><input id="sUrl" type="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://magictrip-prices.yourname.workers.dev" value="${esc(url)}"></div></div>
      <div class="fld mt"><label for="sCode">Access code</label><div class="fld-in"><input id="sCode" type="password" autocomplete="off" placeholder="Your APP_TOKEN" value="${esc(code)}"></div></div>
      <p class="fld-note" id="sMsg" role="status">${esc(msg)}</p>
      <button class="btn gold" id="sSave">Save &amp; test</button>
      <div class="row mt"><div class="row-l"><span>Automatic searches a day</span><small>Today: ${day}. Searches you start yourself don't count.</small></div><div class="stepper"><button id="capM" aria-label="Fewer">−</button><b id="capV">${SV.cap}</b><button id="capP" aria-label="More">+</button></div></div>
      ${hasServer() ? '<button class="btn danger" id="sOff">Turn off live prices</button>' : ''}`,
    (body) => {
      const say = (t) => { $('#sMsg', body).textContent = t; };
      $('#capM', body).onclick = () => { SV.cap = Math.max(1, SV.cap - 1); saveServer(); $('#capV', body).textContent = SV.cap; };
      $('#capP', body).onclick = () => { SV.cap = Math.min(60, SV.cap + 1); saveServer(); $('#capV', body).textContent = SV.cap; };
      const off = $('#sOff', body);
      if (off) off.onclick = () => { SV.url = ''; SV.code = ''; saveServer(); closeSheet(); render(); toast('Live prices are off'); };
      $('#sSave', body).onclick = async () => {
        const u = $('#sUrl', body).value.trim().replace(/\/+$/, ''), k = $('#sCode', body).value.trim();
        if (!/^https:\/\/[^\s/]+/i.test(u)) return say('Enter the full https:// address of your price server.');
        if (!k) return say('Enter your access code.');
        say('Testing…');
        try {
          const res = await fetch(`${u}/ping`, { method: 'POST', headers: { Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' }, body: '{}' });
          const j = await res.json().catch(() => ({}));
          if (!res.ok) return say(res.status === 401 ? 'The access code is wrong.' : j.error || `The server answered with error ${res.status}.`);
          if (!j.search) return say('The server works, but it has no Anthropic API key yet. Add ANTHROPIC_API_KEY in GitHub Secrets and deploy again.');
          SV.url = u; SV.code = k; saveServer();
          LIVE.err = ''; LIVE.fail = null; LIVE.capped = false;
          closeSheet(); render(); toast('Live prices are on ✨'); schedule(300);
        } catch {
          say("Couldn't reach that address. Check it, and that you're online.");
        }
      };
    });
  }

  function sourcesSheet() {
    const p = P(), m = p.live.meta;
    const secs = Object.keys(SEC_NAME).filter((s) => p.live[s] && p.live[s].sig === sigOf(p, s));
    const safe = (u) => (/^https?:\/\//i.test(u) ? u : '#');
    openSheet(`<h2>What the search found</h2>${m ? `
      ${m.summary ? `<p>${esc(m.summary)}</p>` : ''}
      ${m.season ? `<p class="note"><b>Dates:</b> ${esc(m.season)}</p>` : ''}${m.currency ? `<p class="note"><b>Money:</b> ${esc(m.currency)}</p>` : ''}
      <p class="grp">Checked</p>${secs.map((s) => `<div class="ln"><span>${esc(SEC_NAME[s][0].toUpperCase() + SEC_NAME[s].slice(1))}</span><b>${ago(p.live[s].at)}</b></div>`).join('') || '<p class="empty">Nothing matches your trip right now.</p>'}
      ${m.notes && m.notes.length ? `<p class="grp">Good to know</p><ul class="perks">${m.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${m.sources && m.sources.length ? `<p class="grp">Sources</p><ul class="srcs">${m.sources.map((x) => `<li><a href="${esc(safe(x.url))}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></li>`).join('')}</ul>` : ''}
      <p class="note mt">Prices from the web can be out of date or wrong. Check before you book.</p>` : '<p class="empty">No search yet.</p>'}`);
  }

  async function share() {
    const p = P(), c = calc(p), d = DEST[p.dest], s = parseYmd(p.start), long = { month: 'long', day: 'numeric', year: 'numeric' };
    const text = [
      `${p.name}: ${d.name}`,
      `${fmtDate(s, long)} – ${fmtDate(addDays(s, p.nights), long)} (${plural(p.nights, 'night')})`,
      `${plural(p.adults, 'adult')}${p.kids ? `, ${plural(p.kids, 'kid')}` : ''}${p.babies ? `, ${plural(p.babies, 'baby', 'babies')}` : ''}`,
      '',
      ...PARTS.map(([k, l]) => `${l}: ${money(c[k].total)}`),
      '',
      `Total: ${money(c.total)} (about ${money(c.per)} per person)`,
      p.live.meta ? `Prices checked ${new Date(p.live.meta.at).toLocaleDateString('en-US', long)}` : 'Built-in price estimates',
    ].join('\n');
    try {
      if (navigator.share) { await navigator.share({ title: p.name, text }); return; }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch {
      openSheet(`<h2>Share</h2><textarea class="share-text" readonly aria-label="Trip summary">${esc(text)}</textarea>`);
    }
  }

  // ---------- 16-bit fireworks ----------
  const FX = { parts: [], raf: 0 };
  function fireworks(n = 4, x0 = null, y0 = null) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('#fx'), W = Math.ceil(innerWidth / 4), H = Math.ceil(innerHeight / 4);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const cols = ['#ffcf4a', '#ff6fb5', '#3fe0d0', '#a98dff', '#ffffff', '#62adff'];
    for (let b = 0; b < n; b++) {
      const cx = x0 != null ? x0 / 4 + (b ? (Math.random() - 0.5) * 24 : 0) : W * (0.18 + Math.random() * 0.64);
      const cy = y0 != null ? y0 / 4 + (b ? (Math.random() - 0.5) * 16 : 0) : H * (0.12 + Math.random() * 0.36);
      const col = cols[(Math.random() * cols.length) | 0], k = 20 + ((Math.random() * 10) | 0), big = x0 == null ? 1 : 0.6;
      for (let i = 0; i < k; i++) {
        const a = (i / k) * Math.PI * 2, sp = (0.8 + Math.random() * 0.8) * big;
        FX.parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 40 + Math.random() * 20, delay: b * 10, col });
      }
    }
    if (!FX.raf) FX.raf = requestAnimationFrame(fxStep);
  }
  function fxStep() {
    const cv = $('#fx'), g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    FX.parts = FX.parts.filter((q) => q.life > 0);
    for (const q of FX.parts) {
      if (q.delay > 0) { q.delay--; continue; }
      q.x += q.vx; q.y += q.vy; q.vy += 0.03; q.vx *= 0.98; q.life--;
      g.globalAlpha = Math.min(1, q.life / 18);
      g.fillStyle = q.col;
      g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
    }
    g.globalAlpha = 1;
    FX.raf = FX.parts.length ? requestAnimationFrame(fxStep) : 0;
  }

  // ---------- today's prices: searching ----------
  const LIVE = { busy: false, pid: '', secs: [], msgs: [], started: 0, err: '', errPid: '', capped: false, again: false, fail: null };
  let autoT = 0, tickT = 0;
  function schedule(delay = WAIT) {
    clearTimeout(autoT);
    if (hasServer()) autoT = setTimeout(() => startSearch(false), delay);
  }
  function restAsks(p) {
    const seen = new Set(), out = [];
    for (const { m, R } of mealsFor(p)) {
      if (R.id === 'custom') continue;
      const key = `${R.id}:${m.m}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ key, name: R.n, where: R.w, meal: m.m });
    }
    return out;
  }
  // Parts of the trip that need prices
  function relevant(p) {
    const out = [], home = (p.airport || p.from).trim();
    if (p.tickets.days) out.push('tix');
    out.push('hotel', 'off');
    if (home) out.push('fly');
    if (p.from.trim() && (p.travel.mode === 'drive' || ['wdw', 'dl', 'dlp'].includes(p.dest))) out.push('drive');
    out.push('dine');
    if (p.dining.mode === 'own' && restAsks(p).length) out.push('rest');
    return out;
  }
  // ...of those, the ones never searched, searched for different details, or older than 12 hours
  function needed(p) {
    const now = Date.now();
    return relevant(p).filter((sec) => {
      const L = p.live[sec];
      if (!L || L.sig !== sigOf(p, sec) || now - (L.at || 0) > FRESH) return true;
      return sec === 'rest' && restAsks(p).some((q) => !(q.key in (L.data || {})));
    });
  }
  function startSearch(manual) {
    const p = P();
    if (!hasServer()) { if (manual) serverSheet(); return; }
    if (LIVE.busy) { LIVE.again = true; if (manual) toast('Already searching'); return; }
    if (!manual && document.hidden) return;
    const secs = manual ? relevant(p) : needed(p);
    if (!secs.length) return;
    const key = p.id + '#' + secs.map((s) => sigOf(p, s)).join('#');
    if (!manual && LIVE.fail && LIVE.fail.key === key && Date.now() - LIVE.fail.at < 15 * 60e3) return; // don't retry a failed search over and over
    const day = ymd(today());
    if (SV.day !== day) { SV.day = day; SV.n = 0; }
    if (!manual) {
      if (SV.n >= SV.cap) { LIVE.capped = true; refreshLive(); return; }
      SV.n++;
      saveServer();
    }
    LIVE.capped = false;
    runSearch(p, secs, key);
  }
  function request(p, secs, asks) {
    const d = DEST[p.dest], h = resortOf(p), r = roomOf(p), o = offOf(p), tr = transferOf(p), pl = planOf(p), ty = typeOf(p);
    return {
      sections: secs, today: ymd(today()),
      destination: { id: p.dest, name: d.name, place: d.place, parks: d.parks, airport: d.airport, local_currency: d.currency },
      arrive: p.start, depart: ymd(addDays(parseYmd(p.start), p.nights)), nights: p.nights,
      party: { adults: p.adults, kids: p.kids, babies: p.babies, adult_ages: d.ages.adult, kid_ages: d.ages.kid, baby_ages: d.ages.baby },
      tickets: { park_days: p.tickets.days, ticket: ty.n, ticket_detail: ty.d, line_skip_daily: d.ll.multi ? d.ll.multi.n : null, line_skip_single: d.ll.single.n },
      hotel: { name: h.n, category: CAT[h.c], room: r.n, rooms: p.hotel.rooms },
      off_property: { kind: o.n, area: o.d },
      travel: { home_city: p.from.trim(), home_airport: p.airport.trim(), airport_transfer: tr.n, airport_transfer_detail: tr.d },
      dining: { plan: pl ? pl.n : null, plan_detail: pl ? pl.d : null },
      restaurants: asks.map((q) => ({ name: q.name, where: q.where, meal: q.meal })),
    };
  }
  async function runSearch(p, secs, key) {
    const pid = p.id, sigs = Object.fromEntries(secs.map((s) => [s, sigOf(p, s)])), asks = secs.includes('rest') ? restAsks(p) : [];
    Object.assign(LIVE, { busy: true, pid, secs, msgs: [], started: Date.now(), err: '', again: false });
    clearInterval(tickT);
    tickT = setInterval(refreshLive, 1000);
    refreshLive();
    try {
      const res = await fetch(`${SV.url}/prices`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${SV.code}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(request(p, secs, asks)),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(res.status === 401 ? 'The access code is wrong. Fix it in Price server settings on the Trip tab.' : j.error || `The price server answered with error ${res.status}.`);
      }
      const data = await readStream(res);
      apply(pid, secs, sigs, asks, data);
      LIVE.fail = null;
      if (S.cur === pid) { toast("Today's prices are in ✨"); fireworks(2); }
    } catch (err) {
      LIVE.err = err instanceof TypeError ? "Couldn't reach the price server. Check that you're online." : String((err && err.message) || 'Something went wrong.').slice(0, 300);
      LIVE.errPid = pid;
      LIVE.fail = { key, at: Date.now() };
    } finally {
      LIVE.busy = false;
      clearInterval(tickT);
      refresh();
      if (LIVE.again) { LIVE.again = false; schedule(800); }
    }
  }
  async function readStream(res) {
    const rd = res.body.getReader(), dec = new TextDecoder();
    let buf = '', out = null;
    const handle = (line) => {
      if (!line.trim()) return;
      let m;
      try { m = JSON.parse(line); } catch { return; }
      if (m.t === 'progress' && m.msg) { LIVE.msgs.push(String(m.msg).slice(0, 160)); refreshLive(); } else if (m.t === 'result') out = m.data;
      else if (m.t === 'error') throw new Error(m.error || 'The search failed.');
    };
    for (;;) {
      const { done: end, value } = await rd.read();
      if (end) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 1); }
    }
    handle(buf + dec.decode());
    if (!out || typeof out !== 'object') throw new Error('The search stopped before it finished. Try again.');
    return out;
  }
  const str = (x, n = 400) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
  const flat = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const sameName = (a, b) => { a = flat(a); b = flat(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };
  function apply(pid, secs, sigs, asks, r) {
    const p = S.plans.find((x) => x.id === pid);
    if (!p) return;
    const at = Date.now(), O = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
    const parts = { tix: O(r.tickets), hotel: O(r.hotel), off: O(r.off_property), fly: O(r.flights), drive: O(r.drive), dine: O(r.dining) };
    for (const s of secs) {
      if (s === 'rest') {
        const prev = p.live.rest && p.live.rest.sig === sigs.rest ? O(p.live.rest.data) : {}, data = { ...prev };
        const got = Array.isArray(r.restaurants) ? r.restaurants : [];
        for (const q of asks) {
          const f = got.find((x) => x && x.meal === q.meal && sameName(x.name, q.name)) || {};
          data[q.key] = { adult: val(f.adult), child: val(f.child) };
        }
        p.live.rest = { sig: sigs.rest, at, data };
      } else {
        p.live[s] = { sig: sigs[s], at, data: parts[s] };
      }
    }
    const old = O(p.live.meta), seen = new Set(), sources = [];
    for (const x of [...(Array.isArray(r.sources) ? r.sources : []), ...(Array.isArray(old.sources) ? old.sources : [])]) {
      if (!x || !/^https?:\/\//i.test(x.url) || seen.has(x.url)) continue;
      seen.add(x.url);
      sources.push({ title: str(x.title, 140) || x.url, url: String(x.url).slice(0, 500) });
    }
    p.live.meta = {
      at, summary: str(r.summary), season: str(r.season_note), currency: str(r.currency_note),
      notes: (Array.isArray(r.notes) ? r.notes : []).map((x) => str(x, 240)).filter(Boolean).slice(0, 12),
      sources: sources.slice(0, 30),
    };
    save();
  }

  // ---------- start ----------
  S = load();
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  schedule(1200);
  setInterval(() => { if (!LIVE.busy && !document.hidden) refreshLive(); }, 60e3); // keeps "checked 5 min ago" current

  // For tests: the math, without the screen
  window.MT = { calc, normalize, needed, relevant, sigOf, request, apply, get state() { return S; } };
})();
