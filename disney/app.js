/* Magic Trip: estimate a Disney vacation on your phone.
 *
 * Plain JavaScript, no build step, and nothing to pay for. Built-in prices live in data.js.
 * Disney prices change by date, so each tab has "Check today's prices" links that open the real
 * price pages (official Disney sites, Google, Booking.com, Airbnb) with the trip filled in.
 * Which number wins: what you type > the built-in estimate.
 */
(() => {
  'use strict';
  const { DEST, SM, OFFM, CAT, rooms, STYLES, REST, seasonOf, addDays } = window.MT_DATA;

  const KEY = 'magictrip.v1';        // your trips
  const SEASONS = ['Value', 'Regular', 'Peak', 'Holiday'];
  const MEAL = { b: 'Breakfast', l: 'Lunch', d: 'Dinner', s: 'Snacks' };
  const GAS = { wdw: 3.2, dl: 4.9, dlp: 7.2, tdr: 4.4, hkdl: 11, shdr: 4.3 }; // built-in $/gallon
  const PARTS = [
    ['tickets', 'Tickets', '#ffcf4a'], ['travel', 'Travel', '#3fe0d0'], ['hotel', 'Hotel', '#ff6fb5'],
    ['dining', 'Food', '#a98dff'], ['extras', 'Extras', '#62adff'],
  ];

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
  const getP = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  function setP(o, path, v) {
    const ks = path.split('.'), last = ks.pop();
    const t = ks.reduce((a, k) => (a[k] == null || typeof a[k] !== 'object' ? (a[k] = {}) : a[k]), o);
    t[last] = v;
  }

  // ---------- trips ----------
  function defaults() {
    let s = addDays(today(), 150);
    s = addDays(s, (7 - s.getDay()) % 7);
    return {
      id: uid(), name: 'My Disney trip', dest: 'wdw', start: ymd(s), nights: 5, adults: 2, kids: 2, babies: 0,
      season: 'auto', saved: null, from: '', airport: '',
      tickets: { type: 'base', days: 4, adults: null, kids: null, priceA: null, priceK: null, llDays: 0, llPrice: null, sp: 0, spPrice: null, photo: false, photoPrice: null, party: {}, partyPrice: {} },
      travel: {
        mode: 'drive',
        drive: { miles: null, mpg: 25, gas: null, cars: 1, tolls: null, stops: 0, stopRate: 130, food: null, wear: false },
        fly: { fareA: null, fareK: null, bags: 2, bagFee: null, homePark: false, homeRate: 20, to: {}, toCost: null },
      },
      hotel: { where: 'disney', resort: {}, room: 'std', rooms: 1, nights: null, rate: null, off: { kind: 'mid', rate: null, fee: null, park: null, clean: null, rooms: 1 } },
      dining: { mode: 'own', days: null, plan: {}, planA: null, planK: null, style: 'typical', ev: { a: [null, null, null, null], k: [null, null, null, null] }, meals: [] },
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
    for (const k of ['adults', 'kids']) {
      t[k] = t[k] == null ? null : clamp(t[k], 0, p[k]);
      if (t[k] === p[k]) t[k] = null; // null = everyone going gets a ticket, and it follows Who's going
    }
    t.days = clamp(t.days, 0, Math.min(d.tickets.maxDays, p.nights + 1));
    if (!d.tickets.types.some((x) => x.id === t.type)) t.type = 'base';
    t.llDays = d.ll.multi ? clamp(t.llDays, 0, t.days) : 0;
    t.sp = clamp(t.sp, 0, 30);
    for (const k of ['party', 'partyPrice']) if (!t[k] || typeof t[k] !== 'object' || Array.isArray(t[k])) t[k] = {};
    for (const pt of d.parties || []) if (t.party[pt.id] != null) t.party[pt.id] = clamp(t.party[pt.id], 0, partyDays(p, pt).length); // nights going, up to the trip's nights in party season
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
    h.nights = h.nights == null ? null : clamp(h.nights, 1, p.nights);
    if (h.nights === p.nights) h.nights = null; // null = every night of the trip, and it follows the trip's length
    if (!d.off.some((o) => o.id === h.off.kind)) h.off.kind = 'mid';
    const f = p.dining;
    if (!d.plans.length || !['own', 'plan'].includes(f.mode)) f.mode = 'own';
    f.days = f.days == null ? null : clamp(f.days, 1, p.nights + 1);
    if (f.days === p.nights + 1) f.days = null; // null = every day of the trip, and it follows the trip's length
    if (d.plans.length && !d.plans.some((x) => x.id === f.plan[p.dest])) f.plan[p.dest] = d.plans[Math.min(1, d.plans.length - 1)].id;
    if (!STYLES.some((s) => s[0] === f.style)) f.style = 'typical';
    for (const k of ['a', 'k']) f.ev[k] = [0, 1, 2, 3].map((i) => (Array.isArray(f.ev[k]) && f.ev[k][i] != null ? f.ev[k][i] : null));
    f.meals = f.meals.filter((m) => m && REST.some((r) => r.id === m.r) && 'bld'.includes(m.m) && m.m.length === 1);
    p.extras.items = p.extras.items.filter((x) => x && typeof x === 'object');
    delete p.live; // left over from the test version that searched for prices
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


  // ---------- lookups ----------
  const who = (p) => ({ A: p.adults, K: p.kids, B: p.babies, N: p.adults + p.kids + p.babies, AK: p.adults + p.kids });
  const resortOf = (p) => DEST[p.dest].hotels.find((h) => h.id === p.hotel.resort[p.dest]) || DEST[p.dest].hotels[0];
  const roomOf = (p) => { const rs = rooms(resortOf(p)); return rs.find((r) => r.id === p.hotel.room) || rs[0]; };
  const offOf = (p) => DEST[p.dest].off.find((o) => o.id === p.hotel.off.kind) || DEST[p.dest].off[1];
  const transferOf = (p) => DEST[p.dest].transfers.find((t) => t.id === p.travel.fly.to[p.dest]) || DEST[p.dest].transfers[0];
  const planOf = (p) => DEST[p.dest].plans.find((x) => x.id === p.dining.plan[p.dest]) || DEST[p.dest].plans[0] || null;
  const typeOf = (p) => DEST[p.dest].tickets.types.find((t) => t.id === p.tickets.type) || DEST[p.dest].tickets.types[0];
  const hotelNights = (p) => p.hotel.nights ?? p.nights; // nights the hotel estimate covers, from the night you arrive
  const foodDays = (p) => p.dining.days ?? p.nights + 1;  // days the food estimate covers, from the day you arrive
  const tixWho = (p) => { const A = p.tickets.adults ?? p.adults, K = p.tickets.kids ?? p.kids; return { A, K, AK: A + K }; }; // people who need park tickets
  const planNights = (p) => Math.max(1, foodDays(p) - 1);  // dining plans are priced per night: 6 days of eating = 5 nights
  // Special parties: the nights of this trip (from the night you arrive) that fall in a party's season
  const mdOf = (x) => (x.getMonth() + 1) * 100 + x.getDate();
  const inWin = (x, [a, b]) => (a <= b ? x >= a && x <= b : x >= a || x <= b); // the season can wrap past New Year
  function partyDays(p, pt) {
    const s = parseYmd(p.start), out = [];
    for (let i = 0; i < p.nights; i++) { const x = addDays(s, i); if (inWin(mdOf(x), pt.win)) out.push(x); }
    return out;
  }
  // Built-in adult price per night, before tax: the middle of the range, or for holiday parties, higher the closer to the holiday
  function partyEst(pt, days) {
    const [lo, hi] = pt.p;
    if (!pt.rise || !days.length) return Math.round((lo + hi) / 2);
    const x = days[Math.floor((days.length - 1) / 2)], w = (v) => new Date(x.getFullYear(), Math.floor(v / 100) - 1, v % 100);
    const f = Math.min(1, Math.max(0, dayDiff(w(pt.win[0]), x) / Math.max(1, dayDiff(w(pt.win[0]), w(pt.win[1])))));
    return Math.round(lo + (hi - lo) * f);
  }
  const hasCar = (p) => p.travel.mode === 'drive' || transferOf(p).k === 'rental';
  const mealsFor = (p) => p.dining.meals.map((m, i) => ({ m, i, R: REST.find((r) => r.id === m.r) }))
    .filter((x) => x.R && (x.R.dest === p.dest || x.R.dest === 'all'));

  function season(p) {
    if (p.season !== 'auto') return { i: SEASONS.findIndex((s) => s.toLowerCase() === p.season), why: 'you picked it', auto: false };
    const [i, why] = seasonOf(parseYmd(p.start), p.dest);
    return { i, why, auto: true };
  }
  // Average built-in price per night across the hotel stay: each night's season, plus 10% on Friday and Saturday nights
  function nightly(p, base, mult) {
    const forced = p.season === 'auto' ? null : season(p).i, s = parseYmd(p.start), nights = hotelNights(p);
    let sum = 0;
    for (let n = 0; n < nights; n++) {
      const d = addDays(s, n), i = forced ?? seasonOf(d, p.dest)[0];
      sum += base * mult[i] * (d.getDay() === 5 || d.getDay() === 6 ? 1.1 : 1);
    }
    return sum / nights;
  }


  // pick(what you typed, built-in estimate) → { v, s: 'you' | 'est', alt }
  function pick(user, est) {
    const alt = { v: est, s: 'est' };
    const u = user === null || user === undefined || user === '' ? NaN : +user;
    return Number.isFinite(u) ? { v: u, s: 'you', alt } : { v: est, s: 'est', alt };
  }
  const srcTxt = (pk) => (pk.s === 'you' ? 'your price' : 'estimate');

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
    const d = DEST[p.dest], T = d.tickets, t = p.tickets, n = t.days, { A, K, AK } = tixWho(p), ty = typeOf(p);
    let est = 0;
    if (n) {
      const si = season(p).i;
      const base = T.perDay ? T.base[1][si] * n : (T.base[n] || T.base[T.maxDays])[si];
      est = Math.round((base + ((ty.add && ty.add[n]) || 0)) * (1 + T.tax));
    }
    const a = pick(t.priceA, est);
    const k = pick(t.priceK, Math.round(a.v * T.kidF));
    const mp = d.ll.multi ? pick(t.llPrice, d.ll.multi.p) : null;
    const sp = pick(t.spPrice, d.ll.single.p);
    const ph = d.photo ? pick(t.photoPrice, d.photo.p) : null;
    const out = Lines();
    if (n) {
      out.add(`Adults × ${A}`, A * a.v, `${n}-day ${ty.n} · ${money(a.v)} each · ${srcTxt(a)}`);
      out.add(`Kids ${d.ages.kid} × ${K}`, K * k.v, `${money(k.v)} each · ${srcTxt(k)}`);
    }
    if (mp && t.llDays) out.add(d.ll.multi.n, AK * t.llDays * mp.v, `${plural(AK, 'person', 'people')} × ${plural(t.llDays, 'day')} × ${money2(mp.v)} · ${srcTxt(mp)}`);
    if (t.sp) out.add(d.ll.single.n, AK * t.sp * sp.v, `${plural(AK, 'person', 'people')} × ${plural(t.sp, 'ride')} × ${money2(sp.v)} · ${srcTxt(sp)}`);
    const W = who(p), party = {}; // party tickets are for everyone going; babies are free
    for (const pt of d.parties || []) {
      const days = partyDays(p, pt), pn = Math.min(days.length, num(t.party[pt.id]));
      const pa = pick(t.partyPrice[pt.id], partyEst(pt, days)), pk = Math.max(0, pa.v - (pt.kidOff || 0));
      party[pt.id] = { a: pa, kid: pk, n: pn, avail: days.length };
      if (pn) out.add(`${pt.n} × ${plural(pn, 'night')}`, pn * (W.A * pa.v + W.K * pk) * (1 + T.tax), `${plural(W.A, 'adult')} at ${money(pa.v)}${W.K ? ` · ${plural(W.K, 'kid')} at ${money(pk)}` : ''}${T.tax ? ' · plus tax' : ''} · ${srcTxt(pa)}`);
    }
    if (ph && t.photo) out.add(d.photo.n, ph.v, 'For the whole family');
    return { total: out.total, lines: out.ls, a, k, mp, sp, ph, est, n, party };
  }

  function calcDrive(p) {
    const d = DEST[p.dest], v = p.travel.drive, { A, K, AK } = who(p);
    const miles = pick(v.miles, null);
    const gas = pick(v.gas, GAS[p.dest] || 3.5);
    const tolls = pick(v.tolls, 0);
    const food = pick(v.food, Math.round((A * 15 + K * 9) * 2 * (2 + v.stops)));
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
    const d = DEST[p.dest], f = p.travel.fly, { A, K } = who(p), tr = transferOf(p);
    const fa = pick(f.fareA, d.fare);
    const fk = pick(f.fareK, fa.v);
    const bag = pick(f.bagFee, d.bagFee);
    const to = pick(f.toCost, transferCost(tr, p));
    const out = Lines();
    out.add(`Flights: adults × ${A}`, A * fa.v, `${money(fa.v)} round trip each · ${srcTxt(fa)}`);
    out.add(`Flights: kids × ${K}`, K * fk.v, `${money(fk.v)} round trip each · ${srcTxt(fk)}`);
    out.add(`Checked bags × ${f.bags}`, f.bags * 2 * bag.v, `${money2(bag.v)} each way · ${srcTxt(bag)}`);
    out.add(tr.n, to.v, tr.k === 'rental' ? `${plural(p.nights, 'day')}, gas included · ${srcTxt(to)}` : `Round trip for everyone · ${srcTxt(to)}`);
    if (f.homePark) out.add('Parking at your home airport', num(f.homeRate, 20) * (p.nights + 1), `${plural(p.nights + 1, 'day')} × ${money2(num(f.homeRate, 20))}`);
    return { total: out.total, lines: out.ls, fa, fk, bag, to, tr };
  }

  function calcStay(p, where) {
    const d = DEST[p.dest], n = hotelNights(p), { AK, N } = who(p), car = hasCar(p);
    const cars = p.travel.mode === 'drive' ? p.travel.drive.cars : 1, days = p.tickets.days, out = Lines();
    if (where === 'disney') {
      const h = resortOf(p), r = roomOf(p), rm = p.hotel.rooms;
      const est = Math.round(nightly(p, h.r * r.f, SM[h.c]));
      const rate = pick(p.hotel.rate, est);
      const tax = d.hotelTax, fee = h.fee ?? 0, park = h.park ?? 0;
      out.add(`${r.n}, ${plural(n, 'night')}${rm > 1 ? ` × ${rm} rooms` : ''}`, rate.v * n * rm, `${h.n} · ${money(rate.v)} a night · ${srcTxt(rate)}`);
      out.add('Hotel tax', (rate.v * n * rm * tax) / 100, `${tax}%`, 'sub');
      out.add('Resort fee', fee * n * rm, `${money(fee)} a night`, 'sub');
      if (car) out.add('Hotel parking', park * n * cars, `${money(park)} a night`, 'sub');
      return { total: out.total, lines: out.ls, rate, tax, h, r, est };
    }
    const o = offOf(p), v = p.hotel.off, rm = v.rooms;
    const est = Math.round(nightly(p, o.r, OFFM));
    const rate = pick(v.rate, est);
    const fee = pick(v.fee, o.fee);
    const park = pick(v.park, o.park);
    const clean = o.clean ? pick(v.clean, o.clean) : null;
    const tax = d.hotelTax;
    const rooms_ = rate.v * n * rm + (clean ? clean.v : 0);
    out.add(`${o.n}, ${plural(n, 'night')}${rm > 1 ? ` × ${rm}` : ''}`, rate.v * n * rm, `${money(rate.v)} a night · ${srcTxt(rate)}`);
    if (clean) out.add('Cleaning fee', clean.v, 'Once per stay', 'sub');
    out.add('Hotel tax', (rooms_ * tax) / 100, `${tax}%`, 'sub');
    out.add('Resort fee', fee.v * n * rm, `${money(fee.v)} a night`, 'sub');
    if (car) out.add('Hotel parking', park.v * n * cars, `${money(park.v)} a night`, 'sub');
    const pp = pick(null, d.parkParking);
    if (days) {
      if (o.parks === 'drive' && car) out.add('Theme park parking', pp.v * days * cars, `${plural(days, 'day')} × ${money(pp.v)} · ${srcTxt(pp)}`);
      else if (o.parks === 'drive') out.add('Rides to the parks', d.ride * days * Math.ceil(N / 5), `Uber or Lyft, about ${money(d.ride)} a day`);
      else if (o.parks === 'train' && d.train) out.add('Train to the parks', d.train * AK * days, `About ${money2(d.train)} a person a day`);
    }
    return { total: out.total, lines: out.ls, rate, fee, park, clean, o, est, pp };
  }

  function calcFood(p, mode) {
    const d = DEST[p.dest], { A, K } = who(p), days = foodDays(p), n = planNights(p), f = p.dining;
    const tax = d.foodTax / 100, tip = d.tip / 100, out = Lines();
    if (mode === 'plan') {
      const pl = planOf(p);
      if (!pl) return null;
      const ys = Object.keys(pl.y).map(Number), y = Math.min(Math.max(parseYmd(p.start).getFullYear(), Math.min(...ys)), Math.max(...ys));
      const pa = pick(f.planA, pl.y[y][0]);
      const pk = pick(f.planK, pl.y[y][1]);
      const base = (pa.v * A + pk.v * K) * n;
      const extra = (pl.extra[0] * A + pl.extra[1] * K) * days;
      out.add(`${pl.n}, ${plural(n, 'night')}`, base, `${money2(pa.v)} adult${K ? ` · ${money2(pk.v)} kid` : ''} a night · ${srcTxt(pa)}`);
      out.add("Meals the plan doesn't cover", extra, `About ${money(pl.extra[0])} an adult${K ? `, ${money(pl.extra[1])} a kid` : ''} a day`);
      out.add('Food tax', (base + extra) * tax, `${d.foodTax}%`, 'sub');
      if (pl.ts && tip) out.add('Tips at sit-down meals', pl.ts * n * (A * 60 + K * 25) * tip, `${d.tip}%, not included in the plan`, 'sub');
      return { total: out.total, lines: out.ls, pl, pa, pk };
    }
    const st = STYLES.find((s) => s[0] === f.style) || STYLES[1], sum = (a) => a.reduce((x, y) => x + y, 0);
    const meal = (base, typed) => base.map((b, i) => pick(typed[i], Math.round(b * st[2])));
    const mealA = meal(d.food.a, f.ev.a), mealK = meal(d.food.k, f.ev.k);
    const dayA = sum(mealA.map((x) => x.v)), dayK = sum(mealK.map((x) => x.v));
    let everyday = (dayA * A + dayK * K) * days, rest = 0;
    const items = [];
    for (const { m, i, R } of mealsFor(p)) {
      const slot = 'bld'.indexOf(m.m), a = Math.min(A, num(m.a, A)), k = Math.min(K, num(m.k, K));
      const base = R.m[m.m] || [40, 20];
      const pa = pick(m.pa, base[0]), pk = pick(m.pk, base[1]);
      const cost = pa.v * a + pk.v * k;
      everyday -= mealA[slot].v * a + mealK[slot].v * k;
      rest += cost;
      items.push({ m, i, R, pa, pk, cost, a, k });
    }
    everyday = Math.max(0, everyday);
    out.add(`Everyday food, ${plural(days, 'day')}`, everyday, `${money(dayA)} an adult${K ? `, ${money(dayK)} a kid` : ''} a day · ${[...mealA, ...mealK].some((x) => x.s === 'you') ? 'your prices' : 'estimate'}`);
    for (const it of items) {
      out.add(it.R.id === 'custom' ? it.m.name || 'Other restaurant' : it.R.n, it.cost,
        `${MEAL[it.m.m]} · ${plural(it.a, 'adult')}${it.k ? `, ${plural(it.k, 'kid')}` : ''} · ${srcTxt(it.pa)}`);
    }
    out.add('Food tax', (everyday + rest) * tax, `${d.foodTax}%`, 'sub');
    out.add('Tips at sit-down meals', rest * tip, `${d.tip}%`, 'sub');
    return { total: out.total, lines: out.ls, mealA, mealK, items, dayA, dayK, days };
  }

  function calcExtras(p) {
    const out = Lines(), souv = pick(p.extras.souv, who(p).AK * 60);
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
    const alt = pk.alt, pre = o.pre ?? '$';
    if (pk.s === 'you') {
      return `<span class="mine">✓ Your price</span> · <button class="reset" data-reset="${path}">Use the estimate${alt.v != null ? ` (${pre}${fmtV(alt.v, o)}${o.suf ? ' ' + o.suf : ''})` : ''}</button>`;
    }
    if (alt.v == null) return o.empty || '';
    return '<span class="est-tag">Estimate</span>';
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
    return `<div class="fld"><label for="${fid(path)}">${label}</label><div class="fld-in"><input id="${fid(path)}" data-k="${path}" value="${esc(v || '')}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="done" ${o.attrs || ''}></div>${o.note ? `<div class="fld-note">${o.note}</div>` : ''}</div>`;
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
    return `<div class="tab-head"><div><h1>${title}</h1><p>${esc(sub)}</p></div><b data-out="t-${key}"></b></div>`;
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
    <div data-html="about"></div>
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
      <div class="grid2">${textBox('from', 'Home city', 'Atlanta, GA')}${textBox('airport', 'Home airport', 'ATL', { attrs: 'autocapitalize="characters"' })}</div>
      <p class="note">Fills in the driving directions and flight search on the Travel tab.</p>
    </div>
    <div class="card"><h2>Where the money goes</h2><div data-html="breakdown"></div></div>
    <div class="card"><h2>Extras</h2>${priceBox('extras.souv', 'Souvenirs and treats, whole trip', (c) => c.extras.souv)}
      ${p.extras.items.map((it, i) => `<div class="item">${textBox(`extras.items.${i}.n`, 'What', 'Stroller rental')}${numBox(`extras.items.${i}.a`, 'Cost', { pre: '$', ph: '0' })}<button class="x" data-act="delItem" data-i="${i}" aria-label="Remove">×</button></div>`).join('')}
      <button class="btn" data-act="addItem">+ Add something else</button>
      <div class="mt" data-html="lines-extras"></div></div>
    <div class="card"><h2>Saving for it</h2>${numBox('saved', 'Saved so far', { pre: '$', ph: '0' })}<div data-html="save"></div></div>
    <button class="btn gold" data-act="share">Share this estimate</button>
    <p class="fine">Magic Trip is a personal estimator. It isn't made by or connected with Disney. Prices change often, so check before you book.</p>`;
  }

  function ticketsTab(p) {
    const d = DEST[p.dest], T = d.tickets, t = p.tickets, max = Math.min(T.maxDays, p.nights + 1), tw = tixWho(p), all = who(p).AK;
    return `${head('Tickets', 'tickets', d.parks.join(' · '))}
    <div class="card"><h2>Who needs tickets</h2>
      ${stepRow('tickets.adults', 'Adults', `Ages ${d.ages.adult} · ${p.adults} going`, 0, p.adults, { v: tw.A })}${p.kids ? stepRow('tickets.kids', 'Kids', `Ages ${d.ages.kid} · ${p.kids} going`, 0, p.kids, { v: tw.K }) : ''}
      <p class="note">${tw.AK < all ? `${plural(tw.AK, 'ticket')} for the ${plural(all, 'person', 'people')} going.` : 'A ticket for everyone going.'} Tap − for anyone who won't need one, like an annual passholder. To add people, change Who's going on the Trip tab.</p>
    </div>
    <div data-html="check"></div>
    <div class="card"><h2>Park days</h2>${stepRow('tickets.days', 'Days in the parks', `Up to ${max} for this trip`, 0, max)}
      ${T.types.length > 1
    ? `<p class="lbl">Ticket type</p><div class="opts">${T.types.map((x) => opt('tickets.type', x.id, x.n, x.d, x.add && t.days && x.add[t.days] ? `+${money(Math.round((x.add[t.days] || 0) * (1 + T.tax)))}<small>a ticket</small>` : '', t.type === x.id)).join('')}</div>`
    : `<p class="note">${esc(T.types[0].d)}</p>`}
    </div>
    ${t.days && tw.AK ? `<div class="card"><h2>Ticket prices</h2><div class="grid2">${tw.A ? priceBox('tickets.priceA', `Adult (${d.ages.adult})`, (c) => c.tickets.a) : ''}${tw.K ? priceBox('tickets.priceK', `Kid (${d.ages.kid})`, (c) => c.tickets.k) : ''}</div>
      <p class="note">For the whole ${t.days}-day ticket, tax included. ${esc(d.ages.baby)}: free.</p></div>` : ''}
    <div class="card"><h2>Skip the lines</h2>
      ${d.ll.multi ? stepRow('tickets.llDays', d.ll.multi.n, `${esc(d.ll.multi.d)} Days you'll buy it.`, 0, t.days) : ''}
      ${d.ll.multi && t.llDays ? priceBox('tickets.llPrice', 'Price per person per day', (c) => c.tickets.mp, { cents: true }) : ''}
      ${stepRow('tickets.sp', d.ll.single.n, `${esc(d.ll.single.d)} Rides per person, whole trip.`, 0, 30)}
      ${t.sp ? priceBox('tickets.spPrice', 'Average price per ride', (c) => c.tickets.sp, { cents: true }) : ''}
    </div>
    ${partiesCard(p)}
    ${d.photo ? `<div class="card"><h2>Photos</h2>${togRow('tickets.photo', d.photo.n, 'Every ride photo and PhotoPass picture for the trip')}${t.photo ? priceBox('tickets.photoPrice', 'Price', (c) => c.tickets.ph) : ''}</div>` : ''}
    <div class="card"><h2>Tickets total</h2><div data-html="lines-tickets"></div></div>`;
  }

  function travelTab(p) {
    const d = DEST[p.dest];
    return `${head('Travel', 'travel', `Getting to ${d.place} and back`)}
    <div data-html="vs-travel"></div>
    <div data-html="check"></div>
    ${p.travel.mode === 'drive' ? driveCards(p) : flyCards(p)}
    <div class="card"><h2>${p.travel.mode === 'drive' ? 'Driving' : 'Flying'} total</h2><div data-html="lines-travel"></div></div>
    <p class="note">Parking and rides to the parks are counted under Hotel, because they depend on where you stay.</p>`;
  }
  function driveCards(p) {
    const v = p.travel.drive;
    return `<div class="card"><h2>The drive</h2>
      ${p.from.trim() ? `<p class="note">From ${esc(p.from)} to ${esc(DEST[p.dest].place)}.</p>` : '<p class="warn">Add your home city on the Trip tab, or type the miles, to work out gas.</p>'}
      <div class="grid2">${priceBox('travel.drive.miles', 'Miles one way', (c) => c.drive.miles, { pre: '', suf: 'mi', empty: 'Type the miles' })}${numBox('travel.drive.mpg', 'Your car\'s mpg', { ph: '25', suf: 'mpg' })}</div>
      <div class="grid2">${priceBox('travel.drive.gas', 'Gas per gallon', (c) => c.drive.gas, { cents: true })}${priceBox('travel.drive.tolls', 'Tolls, round trip', (c) => c.drive.tolls)}</div>
      ${stepRow('travel.drive.cars', 'Cars', 'Taking more than one car?', 1, 4)}</div>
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
      ${home ? `<p class="note">${esc(home)} to ${esc(d.airport)}, round trip, economy.</p>` : '<p class="warn">Add your home airport on the Trip tab.</p>'}
      <div class="grid2">${priceBox('travel.fly.fareA', 'Adult fare', (c) => c.fly.fa)}${p.kids ? priceBox('travel.fly.fareK', 'Kid fare', (c) => c.fly.fk) : ''}</div>
      ${p.babies ? '<p class="note">Babies under 2 can usually fly on a lap: free on US flights, about 10% of a fare on international ones.</p>' : ''}
      ${stepRow('travel.fly.bags', 'Checked bags', 'For the whole group, each way', 0, 20)}
      ${f.bags ? priceBox('travel.fly.bagFee', 'Bag fee, each way', (c) => c.fly.bag) : ''}
      ${togRow('travel.fly.homePark', 'Park at your home airport', plural(p.nights + 1, 'day'))}
      ${f.homePark ? numBox('travel.fly.homeRate', 'Airport parking per day', { pre: '$', ph: '20' }) : ''}</div>
    <div class="card"><h2>Airport to hotel</h2><div class="opts">${d.transfers.map((t) => opt(`travel.fly.to.${p.dest}`, t.id, t.n, t.d, t.k === 'free' ? 'Free' : money(transferCost(t, p)), t.id === tr.id)).join('')}</div>
      <div class="mt">${priceBox('travel.fly.toCost', tr.k === 'rental' ? 'Rental car, whole trip' : 'Round trip for everyone', (c) => c.fly.to)}</div></div>`;
  }

  function partiesCard(p) {
    const d = DEST[p.dest], T = d.tickets, list = d.parties || [], { A, K, B } = who(p);
    if (!list.length) return `<div class="card"><h2>Special parties</h2><p class="note">${esc(d.partyNote || 'No separate party tickets here.')}</p></div>`;
    const md = (v) => fmtDate(new Date(2001, Math.floor(v / 100) - 1, v % 100)), span = (pt) => `${md(pt.win[0])} – ${md(pt.win[1])}`;
    const now = list.map((pt) => [pt, partyDays(p, pt).length]).filter(([, av]) => av), later = list.filter((pt) => !partyDays(p, pt).length);
    const party = (pt, av) => {
      const n = Math.min(av, num(p.tickets.party[pt.id]));
      return `<div class="meal party"><div class="meal-h"><div><b>${esc(pt.n)}</b><small>${esc(pt.park)} · ${esc(pt.hrs)}</small>
        <small>Select nights, ${span(pt)}. Usually ${money(pt.p[0])}–${money(pt.p[1])} a person${T.tax ? ' plus tax' : ''}${pt.kidOff && K ? `; kids ${d.ages.kid} pay ${money(pt.kidOff)} less` : ''}.</small>
        <a class="chk" href="${esc(pt.url)}" target="_blank" rel="noopener noreferrer">Dates and prices ↗</a></div></div>
        ${stepRow(`tickets.party.${pt.id}`, 'Nights going', `${plural(av, 'night')} of your trip ${av === 1 ? 'is' : 'are'} in its season. It runs only on some nights.`, 0, av, { v: n })}
        ${n ? `<div class="mt">${priceBox(`tickets.partyPrice.${pt.id}`, `Adult ticket, one night${T.tax ? ', before tax' : ''}`, (c) => c.tickets.party[pt.id].a)}</div>` : ''}</div>`;
    };
    return `<div class="card"><h2>Special parties</h2>
      <p class="note">Evening events with their own ticket, apart from park tickets. Counted for everyone going: ${plural(A, 'adult')}${K ? ` and ${plural(K, 'kid')}` : ''}${B ? ` (${d.ages.baby.toLowerCase()}: free)` : ''}.</p>
      ${now.length ? `<div class="mt">${now.map(([pt, av]) => party(pt, av)).join('')}</div>` : '<p class="note"><b>None during your dates.</b></p>'}
      ${later.length ? `<p class="lbl">${now.length ? 'Other times of year' : 'When they run'}</p><ul class="perks">${later.map((pt) => `<li><b>${esc(pt.n)}</b> · ${span(pt)}</li>`).join('')}</ul>` : ''}
      <p class="note">Built-in prices are Disney's 2026 prices, which usually go up a little each year. Parties often sell out, so buy early.</p>
    </div>`;
  }

  function hotelTab(p) {
    const d = DEST[p.dest], hn = hotelNights(p), s = parseYmd(p.start), left = p.nights - hn;
    const sub = left
      ? `${fmtDate(s)} – ${fmtDate(addDays(s, hn))}. Your trip is ${plural(p.nights, 'night')}, so ${plural(left, 'night')} ${left === 1 ? "isn't" : "aren't"} counted here.`
      : `Your whole trip: ${fmtDate(s)} – ${fmtDate(addDays(s, hn))}. To stay longer, add nights on the Trip tab.`;
    return `${head('Hotel', 'hotel', `${plural(hn, 'night')} in ${d.place}`)}
    <div class="card"><h2>How long</h2>${stepRow('hotel.nights', 'Nights at the hotel', sub, 1, p.nights, { v: hn })}</div>
    <div data-html="vs-hotel"></div>
    <div data-html="check"></div>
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
      <div class="mt">${priceBox('hotel.rate', 'Price per night, before tax', (c) => c.dis.rate)}</div>
      <p class="note">Average of your ${plural(hotelNights(p), 'night')}. Weekends and holidays cost more.</p></div>
    <div class="card"><h2>Pick a resort</h2><p class="note">Built-in prices per night for your dates, standard room.</p>
      ${groups.map(([cat, hs]) => `<p class="grp c-${cat}"><span class="r-cat">${CAT[cat]}</span></p><div class="resorts">${hs.map((x) => `<button class="resort ${x.id === h.id ? 'on' : ''}" data-resort="${x.id}"><b>${esc(x.n)}</b><small>${esc(x.t)}</small><em>${money(Math.round(nightly(p, x.r, SM[x.c])))}<small>a night</small></em></button>`).join('')}</div>`).join('')}
    </div>`;
  }
  function offCards(p) {
    const d = DEST[p.dest], o = offOf(p), car = hasCar(p);
    const parks = { drive: car ? `You'll pay about ${money(d.parkParking)} a day to park at the theme parks.` : `Without a car, rides to the parks cost about ${money(d.ride)} a day.`, walk: 'You can walk to the parks.', shuttle: 'A free shuttle bus runs to the parks.', train: d.train ? `The train to the parks costs about ${money2(d.train)} a person a day.` : 'Take the train to the parks.' }[o.parks];
    return `<div class="card"><h2>What kind of place?</h2><div class="opts">${d.off.map((x) => opt('hotel.off.kind', x.id, x.n, x.d, `${money(Math.round(nightly(p, x.r, OFFM)))}<small>a night</small>`, x.id === o.id)).join('')}</div></div>
    <div class="card"><h2>Price</h2>
      <div class="grid2">${priceBox('hotel.off.rate', 'Per night, before tax', (c) => c.off.rate)}${priceBox('hotel.off.fee', 'Resort fee per night', (c) => c.off.fee)}</div>
      ${car || o.clean ? `<div class="grid2">${car ? priceBox('hotel.off.park', 'Parking per night', (c) => c.off.park) : ''}${o.clean ? priceBox('hotel.off.clean', 'Cleaning fee', (c) => c.off.clean) : ''}</div>` : ''}
      ${stepRow('hotel.off.rooms', o.id === 'home' ? 'Homes' : 'Rooms', '', 1, 6)}
      <p class="note">${esc(parks)}</p></div>`;
  }

  function diningTab(p) {
    const d = DEST[p.dest], mode = d.plans.length ? p.dining.mode : 'own';
    const fd = foodDays(p), all = p.nights + 1, left = all - fd, s = parseYmd(p.start);
    const sub = left
      ? `${fd === 1 ? fmtDate(s) : `${fmtDate(s)} – ${fmtDate(addDays(s, fd - 1))}`}. Your trip has ${plural(all, 'day')}, so ${plural(left, 'day')} ${left === 1 ? "isn't" : "aren't"} counted here.`
      : `Your whole trip: ${fmtDate(s)} – ${fmtDate(addDays(s, fd - 1))}, counting the days you arrive and leave. To eat for more days, add nights on the Trip tab.`;
    return `${head('Food', 'dining', `${plural(fd, 'day')} of eating`)}
    <div class="card"><h2>How long</h2>${stepRow('dining.days', 'Days of eating', sub, 1, all, { v: fd })}</div>
    ${d.plans.length ? '<div data-html="vs-dining"></div>' : `<p class="note">${esc(d.planNote)}</p>`}
    <div data-html="check"></div>
    ${mode === 'plan' ? planCards(p) : ownCards(p)}
    <div class="card"><h2>Food total</h2><div data-html="lines-dining"></div></div>`;
  }
  function planCards(p) {
    const d = DEST[p.dest], pl = planOf(p);
    return `<div class="card"><h2>Which plan?</h2><div class="opts">${d.plans.map((x) => opt(`dining.plan.${p.dest}`, x.id, x.n, x.d, '', x.id === pl.id)).join('')}</div><p class="note">${esc(d.planNote)}</p></div>
    <div class="card"><h2>Plan price</h2><div class="grid2">${priceBox('dining.planA', `Adult (${d.ages.adult}), a night`, (c) => c.plan.pa, { cents: true })}${p.kids ? priceBox('dining.planK', `Kid (${d.ages.kid}), a night`, (c) => c.plan.pk, { cents: true }) : ''}</div>
      <p class="note">Plans are priced per night: ${plural(foodDays(p), 'day')} of eating counts as ${plural(planNights(p), 'night')}. Character meals and sit-down restaurants use the plan's table-service credits.</p></div>`;
  }
  function ownCards(p) {
    const ms = mealsFor(p);
    return `<div class="card"><h2>Everyday eating</h2>${chips('dining.style', STYLES.map((s) => [s[0], s[1]]))}
      <div class="evgrid"><span class="h"></span><span class="h">Adult</span><span class="h">${p.kids ? 'Kid' : ''}</span>
      ${['b', 'l', 'd', 's'].map((m, i) => `<span class="rl">${MEAL[m]}</span>${miniBox(`dining.ev.a.${i}`, (c) => c.own.mealA[i], `${MEAL[m]}, adult`)}${p.kids ? miniBox(`dining.ev.k.${i}`, (c) => c.own.mealK[i], `${MEAL[m]}, kid`) : '<span></span>'}`).join('')}</div>
      <p class="note">Per person per day at counter-service spots.</p></div>
    <div class="card"><h2>Restaurants</h2><p class="note">Character meals and sit-down restaurants you plan to book. Each one takes the place of that day's everyday meal.</p>
      ${ms.map(({ m, i, R }) => `<div class="meal"><div class="meal-h"><div><b>${esc(R.id === 'custom' ? m.name || 'Other restaurant' : R.n)}</b><small>${MEAL[m.m]} · ${esc(R.w)}</small>${R.id === 'custom' ? '' : `<a class="chk" href="${esc(G(`${R.n} ${DEST[p.dest].short} menu prices`))}" target="_blank" rel="noopener noreferrer">Menu and prices ↗</a>`}</div><button class="x" data-act="delMeal" data-i="${i}" aria-label="Remove">×</button></div>
        ${R.id === 'custom' ? `${textBox(`dining.meals.${i}.name`, 'Restaurant name', 'Name')}<div class="mt">${chips(`dining.meals.${i}.m`, [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner']])}</div>` : ''}
        <div class="grid2 mt">${priceBox(`dining.meals.${i}.pa`, 'Adult price', (c) => itemOf(c, i).pa)}${p.kids ? priceBox(`dining.meals.${i}.pk`, 'Kid price', (c) => itemOf(c, i).pk) : ''}</div>
        ${stepRow(`dining.meals.${i}.a`, 'Adults eating', '', 0, p.adults, { v: Math.min(p.adults, num(m.a, p.adults)) })}${p.kids ? stepRow(`dining.meals.${i}.k`, 'Kids eating', '', 0, p.kids, { v: Math.min(p.kids, num(m.k, p.kids)) }) : ''}</div>`).join('')}
      <button class="btn gold" data-act="addRest">+ Add a restaurant</button></div>`;
  }
  const itemOf = (c, i) => c.own.items.find((x) => x.i === i) || { pa: pick(null, 0), pk: pick(null, 0) };

  // ---------- parts of the screen that update as you type ----------
  const HTML = {
    about() {
      return `<div class="card about"><h2>Where the prices come from</h2><p class="note">Built-in estimates from December 2026, adjusted for your dates and season. Disney changes prices by date and demand, so before you book, open each tab and use <b>Check today's prices</b>. Type in what you find and it replaces the estimate everywhere.</p></div>`;
    },
    check(p) {
      const L = links(p, S.tab);
      return L.length ? `<div class="card check"><h2>Check today's prices</h2><p class="note">Opens the real price pages for your trip. Type what you find into the boxes below.</p><div class="links">${L.map(([t, u]) => `<a class="btn link" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span>${esc(t)}</span><span aria-hidden="true">↗</span></a>`).join('')}</div></div>` : '';
    },
    breakdown(p, c) {
      const parts = PARTS.map(([k, l, col]) => [k, l, col, c[k].total]), tot = c.total || 1;
      const sub = {
        tickets: (c.tickets.n ? `${c.tickets.n}-day ${typeOf(p).n}` : 'No park days') + (tixWho(p).AK < who(p).AK ? ` · ${plural(tixWho(p).AK, 'ticket')}` : '') + ((np) => (np ? ` · ${plural(np, 'party', 'parties')}` : ''))((DEST[p.dest].parties || []).filter((pt) => c.tickets.party[pt.id]?.n).length),
        travel: p.travel.mode === 'fly' ? `Flying from ${(p.airport || p.from || 'home').trim()}` : `Driving${p.from.trim() ? ` from ${p.from.trim()}` : ''}`,
        hotel: (p.hotel.where === 'off' ? offOf(p).n : resortOf(p).n) + (hotelNights(p) < p.nights ? ` · ${plural(hotelNights(p), 'night')}` : ''),
        dining: (p.dining.mode === 'plan' && c.plan ? c.plan.pl.n : 'Pay as you go') + (foodDays(p) < p.nights + 1 ? ` · ${plural(foodDays(p), 'day')}` : ''),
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
  };
  function outputs(p, c) {
    const d = DEST[p.dest], s = parseYmd(p.start), end = addDays(s, p.nights), days = dayDiff(today(), s), se = season(p), { AK } = who(p);
    const t = (k) => money(c[k].total);
    return {
      total: money(c.total), total2: money(c.total),
      count: days > 0 ? String(days) : days > -p.nights ? 'Now!' : '—',
      countLbl: days > 0 ? `${days === 1 ? 'day' : 'days'} until ${d.short}` : days > -p.nights ? `Enjoy ${d.short}!` : 'Pick new dates',
      heroSub: `${fmtDate(s)} – ${fmtDate(end)} · ${plural(p.nights, 'night')}`,
      stubSub: `${plural(AK, 'person', 'people')}${p.babies ? ` + ${plural(p.babies, 'baby', 'babies')}` : ''} · ${d.short}`,
      perShort: c.per >= 10000 ? '$' + (c.per / 1000).toFixed(1) + 'k' : money(c.per),
      leave: fmtDate(end, { weekday: 'short', month: 'short', day: 'numeric' }),
      seasonNote: `${SEASONS[se.i]} season: ${se.why}. ${['Lower prices and smaller crowds.', 'Typical prices and crowds.', 'Higher prices and bigger crowds.', 'The highest prices and biggest crowds of the year.'][se.i]} This changes the built-in estimates.`,
      't-tickets': t('tickets'), 't-travel': t('travel'), 't-hotel': t('hotel'), 't-dining': t('dining'),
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
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.dataset || !el.dataset.k) return;
    if (el.type === 'date') {
      if (parseYmd(el.value)) { P().start = el.value; done(); } else el.value = P().start;
      return;
    }
    fix(); save();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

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
      case 'pickPlan': S.cur = el.dataset.id; save(); closeSheet(); render(); return;
      case 'newPlan': {
        const n = newPlan(`Trip ${S.plans.length + 1}`);
        S.plans.push(n); S.cur = n.id; save(); closeSheet(); go('trip'); toast('New trip started');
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
    openSheet(`<h2>Add a restaurant</h2><p class="note">Built-in adult prices with a drink, before tax and tip. Each one you add has a link to its menu and prices.</p>
      <div class="fld mt"><div class="fld-in"><input id="rq" placeholder="Search restaurants" autocomplete="off" aria-label="Search restaurants"></div></div><div id="rlist">${draw('')}</div>`,
    (body) => { $('#rq', body).addEventListener('input', (ev) => { $('#rlist', body).innerHTML = draw(ev.target.value); }); });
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
      'Estimates from Magic Trip, with any prices I checked myself.',
    ].join('\n');
    try {
      if (navigator.share) { await navigator.share({ title: p.name, text }); return; }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch {
      openSheet(`<h2>Share</h2><textarea class="share-text" readonly aria-label="Trip summary">${esc(text)}</textarea>`);
    }
  }

  // ---------- checking today's prices, for free ----------
  // Each link opens a real price page with this trip's dates and party filled in where the site allows it.
  const G = (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q);
  const TIX_URL = {
    wdw: 'https://disneyworld.disney.go.com/admission/tickets/',
    dl: 'https://disneyland.disney.go.com/admission/tickets/',
    dlp: 'https://www.disneylandparis.com/en-usd/faq/tickets-and-vacation-packages/purchase-park-tickets',
    tdr: 'https://www.tokyodisneyresort.jp/en/ticket/index.html',
    shdr: 'https://www.shanghaidisneyresort.com/en/tickets/',
  };
  const FLY_TO = { dl: 'Los Angeles', tdr: 'Tokyo' }; // more than one airport
  function links(p, tab) {
    const d = DEST[p.dest], s = parseYmd(p.start), e = addDays(s, p.nights), { A, K, B } = who(p), enc = encodeURIComponent;
    const long = (x) => fmtDate(x, { month: 'short', day: 'numeric', year: 'numeric' });
    const dates = `${long(s)} to ${long(e)}`, month = fmtDate(s, { month: 'long', year: 'numeric' }), home = (p.airport || p.from).trim();
    switch (tab) {
      case 'tickets': {
        const ll = d.ll.multi || d.ll.single;
        return [
          [`${d.short} ticket prices`, TIX_URL[p.dest] || G(`${d.name} official ticket price ${month}`)],
          [`${ll.n} prices`, G(`${d.short} ${ll.n.replace(/^Disney /, '')} price ${month}`)],
        ];
      }
      case 'travel':
        if (p.travel.mode === 'drive') {
          return [
            ['Driving directions and miles', `https://www.google.com/maps/dir/?api=1${p.from.trim() ? `&origin=${enc(p.from.trim())}` : ''}&destination=${enc(d.name)}&travelmode=driving`],
            ['Gas prices', ['wdw', 'dl'].includes(p.dest) ? 'https://gasprices.aaa.com/' : G(`gas prices ${d.place}`)],
          ];
        }
        const tr = transferOf(p), out = [[`Flights${home ? ` from ${home}` : ''}, your dates`, G(`flights ${home ? `from ${home} ` : ''}to ${FLY_TO[p.dest] || d.airport} ${dates}`)]];
        if (tr.k !== 'free') out.push([`${tr.n}: prices`, G(`${tr.n} from ${d.airport.split(' or ')[0]} to ${d.name} price`)]);
        return out;
      case 'hotel': {
        const out = addDays(s, hotelNights(p)), stay = `${long(s)} to ${long(out)}`;
        if (p.hotel.where === 'disney') {
          if (p.dest === 'wdw') return [['Disney World resorts: official prices', 'https://disneyworld.disney.go.com/resorts/']];
          const h = resortOf(p);
          return [[`${h.n}, your dates`, G(`${h.n} ${d.name} ${stay}`)]];
        }
        const o = offOf(p), ss = enc(d.name);
        if (o.id === 'home') return [[`${o.n}s, your dates`, `https://www.airbnb.com/s/${ss}/homes?checkin=${ymd(s)}&checkout=${ymd(out)}&adults=${A}&children=${K}&infants=${B}`]];
        return [['Hotels nearby, your dates', `https://www.booking.com/searchresults.html?ss=${ss}&checkin=${ymd(s)}&checkout=${ymd(out)}&group_adults=${A}&group_children=${K}${'&age=8'.repeat(K)}&no_rooms=${p.hotel.off.rooms}`]];
      }
      case 'dining': {
        const pl = planOf(p), plan = d.plans.length && p.dining.mode === 'plan' && pl;
        if (p.dest === 'wdw') {
          return plan
            ? [['Disney World dining plans: official prices', 'https://disneyworld.disney.go.com/dining/plans/']]
            : [['Disney World restaurants and menus', 'https://disneyworld.disney.go.com/dining/']];
        }
        if (plan) return [[`${pl.n} prices`, G(`${pl.n} price ${s.getFullYear()}`)]];
        return [[`${d.short} restaurant menus`, G(`${d.name} restaurant menus prices`)]];
      }
      default: return [];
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

  // ---------- start ----------
  S = load();
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  // For tests: the math, without the screen
  window.MT = { calc, normalize, links, get state() { return S; } };
})();
