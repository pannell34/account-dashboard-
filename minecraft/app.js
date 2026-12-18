// Seed Scout: a free seed map for Minecraft (Java and Bedrock), for iPhone.
// Everything is worked out on the phone by engine.wasm (see engine/), run in
// Web Workers (worker.js). Worlds are saved in localStorage.
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.SM_DATA;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('en-US');
  const plain = (n) => String(Math.round(n));

  // ---------- what can be found ----------
  // y: how the height is shown (see yInfo). minBpp: per-chunk kinds only show up close.
  const ST = [
    { id: 5, k: 'village', name: 'Village', icon: '🏘️', col: '#d9a441', dim: 0, y: 'surface', on: true },
    { id: 10, k: 'outpost', name: 'Pillager outpost', short: 'Outpost', icon: '🏹', col: '#7d5a3c', dim: 0, y: 'surface', on: true },
    { id: 1, k: 'desert_temple', name: 'Desert temple', icon: '🏜️', col: '#e3b85c', dim: 0, y: 'surface', on: true },
    { id: 2, k: 'jungle_temple', name: 'Jungle temple', icon: '🗿', col: '#4f8a36', dim: 0, y: 'surface', on: true },
    { id: 3, k: 'witch_hut', name: 'Witch hut', icon: '🧙', col: '#6d4c93', dim: 0, y: 'surface', on: true },
    { id: 4, k: 'igloo', name: 'Igloo', icon: '⛄', col: '#a9d8ea', dim: 0, y: 'surface', on: true },
    { id: 9, k: 'mansion', name: 'Woodland mansion', short: 'Mansion', icon: '🏚️', col: '#6b4a2a', dim: 0, y: 'surface', on: true },
    { id: 8, k: 'monument', name: 'Ocean monument', short: 'Monument', icon: '🔱', col: '#2fae9e', dim: 0, y: 'ocean', on: true },
    { id: 7, k: 'shipwreck', name: 'Shipwreck', icon: '⛵', col: '#9c7046', dim: 0, y: 'ocean', on: false },
    { id: 6, k: 'ocean_ruin', name: 'Ocean ruins', icon: '🏛️', col: '#6f9fb3', dim: 0, y: 'ocean', on: false },
    { id: 14, k: 'treasure', name: 'Buried treasure', short: 'Treasure', icon: '💰', col: '#e0b93a', dim: 0, y: 'buried', on: false, maxBpp: 4 },
    { id: 11, k: 'ruined_portal', name: 'Ruined portal', icon: '🌀', col: '#7f46c9', dim: 0, y: 'surface', on: false },
    { id: 23, k: 'trail_ruins', name: 'Trail ruins', icon: '🏺', col: '#b0674a', dim: 0, y: 'buried', on: true },
    { id: 13, k: 'ancient_city', name: 'Ancient city', icon: '💀', col: '#17505e', dim: 0, y: 'ancient', on: true },
    { id: 24, k: 'trial_chambers', name: 'Trial chambers', short: 'Trial chambers', icon: '🗝️', col: '#c27a2c', dim: 0, y: 'trial', on: true },
    { id: 100, k: 'stronghold', name: 'Stronghold', icon: '👁️', col: '#3f6b48', dim: 0, y: 'stronghold', on: true },
    { id: 15, k: 'mineshaft', name: 'Mineshaft', icon: '⛏️', col: '#8a6a40', dim: 0, y: 'mineshaft', on: false, maxBpp: 4 },
    { id: 17, k: 'geode', name: 'Amethyst geode', short: 'Geode', icon: '💜', col: '#9659cf', dim: 0, y: 'geode', on: false, maxBpp: 2, maxR: 8000 },
    { id: 16, k: 'desert_well', name: 'Desert well', icon: '🪣', col: '#d2b06a', dim: 0, y: 'surface', on: false, maxBpp: 8, maxR: 8000 },
    { id: 101, k: 'spawn', name: 'World spawn', short: 'Spawn', icon: '⭐', col: '#e8c32e', dim: 0, y: 'surface', on: true },
    { id: 18, k: 'fortress', name: 'Nether fortress', short: 'Fortress', icon: '🔥', col: '#7a2626', dim: -1, y: 'fortress', on: true },
    { id: 19, k: 'bastion', name: 'Bastion remnant', short: 'Bastion', icon: '🐷', col: '#34343c', dim: -1, y: 'bastion', on: true },
    { id: 12, k: 'ruined_portal_n', name: 'Ruined portal', icon: '🌀', col: '#7f46c9', dim: -1, y: 'nether', on: false },
    { id: 20, k: 'end_city', name: 'End city', icon: '🏙️', col: '#b89ad6', dim: 1, y: 'surface', on: true },
  ];
  const ST_BY_ID = Object.fromEntries(ST.map((s) => [s.id, s]));
  const NOT_FINDABLE = 'Dungeons (monster spawners), fossils and nether fossils, ravines and caves are made while the land is built, so no seed map can show them.';

  const DIMS = { 0: 'Overworld', '-1': 'Nether', 1: 'End' };

  const JAVA_VERS = [['1.21.4', '1.21.4 or newer'], ['1.21.3', '1.21.2 – 1.21.3'], ['1.21.1', '1.21 – 1.21.1'], ['1.20', '1.20 – 1.20.6'],
    ['1.19', '1.19.3 – 1.19.4'], ['1.19.2', '1.19 – 1.19.2'], ['1.18', '1.18'], ['1.17', '1.17'], ['1.16', '1.16'],
    ['1.15', '1.15'], ['1.14', '1.14'], ['1.13', '1.13'], ['1.12', '1.12']];
  const BEDROCK_VERS = [['1.21.4', '1.21.50 or newer'], ['1.21.3', '1.21 – 1.21.44'], ['1.20', '1.20'], ['1.19', '1.19'], ['1.18', '1.18']];
  const verLabel = (w) => ((w.ed === 'bedrock' ? BEDROCK_VERS : JAVA_VERS).find((v) => v[0] === w.ver) || [0, w.ver])[1];

  // ---------- biomes ----------
  const BIOME_NAME_FIX = { the_end: 'The End (main island)', small_end_islands: 'Small End islands', nether_wastes: 'Nether wastes', mushroom_fields: 'Mushroom island' };
  const biomeName = (id) => {
    const b = D.biomes[id];
    if (!b) return 'Unknown';
    const n = (mcOf(cur()) >= D.mc['1.18'] ? b[0] : b[1]) || b[0];
    return BIOME_NAME_FIX[n] || n.charAt(0).toUpperCase() + n.slice(1).replace(/_/g, ' ');
  };
  const MODERN = ['plains', 'sunflower_plains', 'meadow', 'cherry_grove', 'forest', 'flower_forest', 'birch_forest', 'old_growth_birch_forest',
    'dark_forest', 'pale_garden', 'taiga', 'old_growth_pine_taiga', 'old_growth_spruce_taiga', 'snowy_taiga', 'snowy_plains', 'ice_spikes',
    'grove', 'snowy_slopes', 'frozen_peaks', 'jagged_peaks', 'stony_peaks', 'windswept_hills', 'windswept_gravelly_hills', 'windswept_forest',
    'savanna', 'savanna_plateau', 'windswept_savanna', 'desert', 'badlands', 'eroded_badlands', 'wooded_badlands', 'jungle', 'sparse_jungle',
    'bamboo_jungle', 'swamp', 'mangrove_swamp', 'mushroom_fields', 'river', 'frozen_river', 'beach', 'snowy_beach', 'stony_shore',
    'warm_ocean', 'lukewarm_ocean', 'deep_lukewarm_ocean', 'ocean', 'deep_ocean', 'cold_ocean', 'deep_cold_ocean', 'frozen_ocean', 'deep_frozen_ocean'];
  const NETHER_B = ['nether_wastes', 'soul_sand_valley', 'crimson_forest', 'warped_forest', 'basalt_deltas'];
  const END_B = ['the_end', 'end_highlands', 'end_midlands', 'end_barrens', 'small_end_islands'];
  // Cave biomes (1.18+) are underground: searched at the height where each is most common.
  const CAVE_Y = { lush_caves: 0, dripstone_caves: 0, deep_dark: -52 };
  const idOf = (name) => +Object.keys(D.biomes).find((id) => D.biomes[id][0] === name || D.biomes[id][1] === name);
  function biomeList(dim) {
    const w = cur(), mc = mcOf(w);
    let names;
    if (dim === -1) names = mc >= D.mc['1.16'] ? NETHER_B : ['nether_wastes'];
    else if (dim === 1) names = END_B;
    else if (mc >= D.mc['1.18']) {
      names = [...MODERN, ...Object.keys(CAVE_Y)].filter((n) => !(n === 'mangrove_swamp' && mc < D.mc['1.19.2']) && !(n === 'cherry_grove' && mc < D.mc['1.20'])
        && !(n === 'pale_garden' && mc < D.mc['1.21.4']) && !(n === 'deep_dark' && mc < D.mc['1.19.2']));
    } else {
      const skip = new Set(['the_void', 'dripstone_caves', 'lush_caves', 'deep_dark', 'meadow', 'grove', 'snowy_slopes', 'jagged_peaks',
        'frozen_peaks', 'stony_peaks', 'mangrove_swamp', 'cherry_grove', 'pale_garden', 'seasonal_forest', 'rainforest', 'shrubland',
        'deep_warm_ocean', 'mountain_edge', ...NETHER_B, ...END_B]);
      names = Object.values(D.biomes).map((b) => b[1]).filter((n) => n && !skip.has(n) && !(n.startsWith('bamboo') && mc < D.mc['1.14']));
    }
    return names.map((n) => ({ id: idOf(n), name: n })).filter((b) => b.id >= 0).map((b) => ({ id: b.id, label: biomeName(b.id) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  // Map colours: natural, easy-to-read colours for the common biomes; cubiomes' table for the rest.
  const NICE = {
    ocean: '#2d5ea6', deep_ocean: '#1f4a8a', warm_ocean: '#2fa3c7', lukewarm_ocean: '#2b84b8', deep_lukewarm_ocean: '#226aa0',
    cold_ocean: '#2c5596', deep_cold_ocean: '#223f7c', frozen_ocean: '#6c8cc6', deep_frozen_ocean: '#4f6aa8', river: '#3a7ad8',
    frozen_river: '#9db6ea', beach: '#efe0a0', snowy_beach: '#f3efe2', stony_shore: '#8e9294',
    plains: '#8fbf5a', sunflower_plains: '#a7c94f', meadow: '#a0d06a', forest: '#3f8f3a', flower_forest: '#5aa548',
    birch_forest: '#6fae58', old_growth_birch_forest: '#5e9e55', dark_forest: '#2b5a24', pale_garden: '#a3a7a4',
    taiga: '#3e7a60', old_growth_pine_taiga: '#4c6a52', old_growth_spruce_taiga: '#45634c', snowy_taiga: '#7d9e94',
    snowy_plains: '#eef4f6', ice_spikes: '#bfe6ee', grove: '#97b9ae', snowy_slopes: '#dde6ec', frozen_peaks: '#c6d4ea',
    jagged_peaks: '#e8eaee', stony_peaks: '#94998f', windswept_hills: '#7c8d78', windswept_gravelly_hills: '#8f8f8f',
    windswept_forest: '#5b7f56', savanna: '#c2b45a', savanna_plateau: '#ab9f4c', windswept_savanna: '#b9ad68',
    desert: '#ead486', badlands: '#cf6c35', eroded_badlands: '#e2793c', wooded_badlands: '#b16d3d', jungle: '#2c9a25',
    sparse_jungle: '#58a83a', bamboo_jungle: '#70b62a', swamp: '#4c6a3a', mangrove_swamp: '#3a6e40', mushroom_fields: '#b57abf',
    cherry_grove: '#f3a8cf', nether_wastes: '#8a3030', soul_sand_valley: '#5e4a3c', crimson_forest: '#b02828',
    warped_forest: '#24877f', basalt_deltas: '#5c5a62', the_end: '#d8d39a', end_highlands: '#cfc98c', end_midlands: '#bdb67c',
    end_barrens: '#a29c6c', small_end_islands: '#2a2236',
  };
  const VOID = '#1a1420';
  function abgr(hex) {
    const v = parseInt(hex.slice(1), 16);
    return (0xff000000 | (v & 255) << 16 | (v >> 8 & 255) << 8 | (v >> 16 & 255)) >>> 0;
  }
  const PALETTE = new Uint32Array(256);
  for (const id in D.biomes) {
    const [n, o, c] = D.biomes[id];
    PALETTE[id] = abgr(NICE[n] || NICE[o] || c);
  }

  // ---------- saved state ----------
  const KEY = 'seedscout.v1';
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { S = null; }
  if (!S || S.v !== 1) S = { v: 1, worlds: [], cur: null, layers: {}, slime: false, grid: true, panelMini: false };
  for (const st of ST) if (!(st.k in S.layers)) S.layers[st.k] = st.on;
  let saveTimer = 0;
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(S)), 250); };
  const cur = () => S.worlds.find((w) => w.id === S.cur) || null;
  const mcOf = (w) => (w ? D.mc[w.ver] : D.mc['1.21.4']);

  // Seeds: whole numbers are used as they are; anything else is turned into a
  // number the way Minecraft does it (Java's String.hashCode).
  function parseSeed(str) {
    const s = String(str || '').trim();
    if (!s) return null;
    if (/^[+-]?\d+$/.test(s)) {
      const v = BigInt(s);
      if (v >= -(1n << 63n) && v < (1n << 63n)) return v;
    }
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    return BigInt(h);
  }
  const isTextSeed = (s) => !/^[+-]?\d+$/.test(String(s).trim());

  function worldMsg(w, dim) {
    const v = BigInt.asUintN(64, parseSeed(w.seed));
    return { mc: D.mc[w.ver], lo: Number(v & 0xffffffffn), hi: Number(v >> 32n), dim, be: w.ed === 'bedrock' ? 1 : 0 };
  }
  const worldKey = (w, dim) => `${w.ed}|${w.ver}|${w.seed}|${dim}`;

  // ---------- workers ----------
  class Engine {
    constructor() {
      this.w = new Worker('worker.js');
      this.w.postMessage({ op: 'palette', colors: PALETTE, voidColor: abgr(VOID) });
      this.seq = 0;
      this.jobs = new Map();
      this.w.onmessage = (ev) => {
        const m = ev.data, j = this.jobs.get(m.id);
        if (!j) return;
        if ('progress' in m) { j.onProgress && j.onProgress(m.progress); return; }
        this.jobs.delete(m.id);
        m.ok ? j.resolve(m.result) : j.reject(new Error(m.error));
      };
      this.w.onerror = (e) => { for (const j of this.jobs.values()) j.reject(new Error(e.message || 'engine error')); this.jobs.clear(); };
    }
    call(op, args, onProgress) {
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        this.jobs.set(id, { resolve, reject, onProgress });
        this.w.postMessage({ id, op, ...args });
      });
    }
    get busy() { return this.jobs.size; }
  }
  const tileEngines = [new Engine(), new Engine()];
  const finder = new Engine();

  // ---------- map view ----------
  const canvas = $('#map');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const view = { x: 0, z: 0, bpp: 4, dim: 0 }; // bpp = blocks per CSS pixel
  const MIN_BPP = 1 / 8, MAX_BPP = 64;
  let dirty = true;
  const draw = () => { dirty = true; };

  function resize() {
    DPR = Math.min(3, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    draw();
  }
  window.addEventListener('resize', resize);

  const toScreen = (x, z) => [W / 2 + (x - view.x) / view.bpp, H / 2 + (z - view.z) / view.bpp];
  const toWorld = (sx, sy) => [view.x + (sx - W / 2) * view.bpp, view.z + (sy - H / 2) * view.bpp];

  // ---------- biome tiles ----------
  const TILE = 128;
  const tiles = new Map(); // key -> { c: canvas | null, t: last used }
  let queue = [];
  const inflight = new Map(); // key -> engine index
  const scaleFor = (bpp) => (bpp <= 0.75 ? 1 : bpp <= 3 ? 4 : bpp <= 12 ? 16 : bpp <= 40 ? 64 : 256);

  function tileKey(w, dim, s, tx, tz, tag = hlTag(w)) { return `${worldKey(w, dim)}|${s}|${tx}|${tz}|${tag}`; }

  function wantTiles(w) {
    const s = scaleFor(view.bpp), span = TILE * s;
    const [x0, z0] = toWorld(0, 0), [x1, z1] = toWorld(W, H);
    const tx0 = Math.floor(x0 / span) - 1, tx1 = Math.floor(x1 / span) + 1;
    const tz0 = Math.floor(z0 / span) - 1, tz1 = Math.floor(z1 / span) + 1;
    const list = [];
    for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) {
      const cx = (tx + 0.5) * span, cz = (tz + 0.5) * span;
      list.push({ s, tx, tz, d: Math.hypot(cx - view.x, cz - view.z), key: tileKey(w, view.dim, s, tx, tz) });
    }
    return list;
  }

  function pump(w) {
    for (let i = 0; i < tileEngines.length; i++) {
      const e = tileEngines[i];
      while (e.busy < 2 && queue.length) {
        const job = queue.shift();
        if (tiles.has(job.key) || inflight.has(job.key)) continue;
        inflight.set(job.key, i);
        const dim = view.dim, h = hlOn(w);
        e.call('tile', { world: worldMsg(w, dim), scale: job.s, tx: job.tx, tz: job.tz, size: TILE, dim, hl: h ? h.id : -1, y: h ? h.y : null }).then((px) => {
          const c = document.createElement('canvas');
          c.width = TILE; c.height = TILE;
          c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), TILE, TILE), 0, 0);
          tiles.set(job.key, { c, t: performance.now() });
          inflight.delete(job.key);
          trimTiles();
          draw();
          pump(w);
        }).catch(() => { inflight.delete(job.key); });
      }
    }
  }

  function trimTiles() {
    if (tiles.size < 500) return;
    const arr = [...tiles.entries()].sort((a, b) => a[1].t - b[1].t);
    for (let i = 0; i < arr.length - 400; i++) tiles.delete(arr[i][0]);
  }

  let lastTag = '';
  function drawTiles(w) {
    const list = wantTiles(w);
    const tagNow = hlTag(w);
    if (tagNow) lastTag = tagNow;
    const now = performance.now();
    const missing = [];
    ctx.imageSmoothingEnabled = false;
    for (const t of list) {
      const span = TILE * t.s;
      const [sx0, sy0] = toScreen(t.tx * span, t.tz * span);
      const [sx1, sy1] = toScreen((t.tx + 1) * span, (t.tz + 1) * span);
      const X0 = Math.round(sx0 * DPR), Y0 = Math.round(sy0 * DPR), X1 = Math.round(sx1 * DPR), Y1 = Math.round(sy1 * DPR);
      const got = tiles.get(t.key);
      if (got) { got.t = now; ctx.drawImage(got.c, X0, Y0, X1 - X0, Y1 - Y0); continue; }
      missing.push(t);
      // stand-in while it loads: a cached tile from another zoom level
      const tag = hlTag(w);
      for (const [s2, tag2] of [[t.s * 4, tag], [t.s / 4, tag], [t.s * 16, tag], [t.s, tag ? '' : lastTag], [t.s * 4, tag ? '' : lastTag]]) {
        if (s2 < 1 || s2 > 256) continue;
        const span2 = TILE * s2;
        const tx2 = Math.floor(t.tx * span / span2), tz2 = Math.floor(t.tz * span / span2);
        const other = tiles.get(tileKey(w, view.dim, s2, tx2, tz2, tag2));
        if (!other || s2 < t.s) continue;
        const f = TILE / (span2 / span);
        const ox = ((t.tx * span - tx2 * span2) / span2) * TILE, oz = ((t.tz * span - tz2 * span2) / span2) * TILE;
        ctx.drawImage(other.c, ox, oz, f, f, X0, Y0, X1 - X0, Y1 - Y0);
        break;
      }
    }
    queue = missing.filter((t) => !inflight.has(t.key)).sort((a, b) => a.d - b.d);
    pump(w);
    return missing.length;
  }

  // ---------- structures on the map ----------
  const avail = {}; // worldKey(dim) -> { typeId: regionSizeBlocks }
  const stCache = new Map(); // key -> array | 'pending'
  const availFor = (w, dim) => avail[worldKey(w, dim)] || null;
  function stAvailable(w, dim, st) {
    const a = availFor(w, dim);
    return !!(a && a[st.id]);
  }
  function stMaxBpp(w, st) {
    const a = availFor(w, st.dim);
    const region = a && a[st.id] || 0;
    if (st.id === 100 || st.id === 101) return MAX_BPP;
    return Math.max(st.maxBpp || 0, region / 20);
  }

  function stChunk(w, st) {
    const region = (availFor(w, st.dim) || {})[st.id] || 512;
    return Math.max(2048, region * 8);
  }

  function visibleStructures(w) {
    const res = [];
    const [x0, z0] = toWorld(-30, -30), [x1, z1] = toWorld(W + 30, H + 30);
    for (const st of ST) {
      if (st.dim !== view.dim || !S.layers[st.k] || !stAvailable(w, view.dim, st)) continue;
      if (view.bpp > stMaxBpp(w, st) && !(sel && sel.st === st)) continue;
      const span = stChunk(w, st);
      for (let cz = Math.floor(z0 / span); cz <= Math.floor(z1 / span); cz++) {
        for (let cx = Math.floor(x0 / span); cx <= Math.floor(x1 / span); cx++) {
          const key = `${worldKey(w, view.dim)}|${st.id}|${span}|${cx}|${cz}`;
          const got = stCache.get(key);
          if (got === undefined) {
            stCache.set(key, 'pending');
            const e = tileEngines[(cx + cz) & 1];
            e.call('structs', { world: worldMsg(w, view.dim), type: st.id, x0: cx * span, z0: cz * span, x1: (cx + 1) * span - 1, z1: (cz + 1) * span - 1, max: 20000 })
              .then((r) => { stCache.set(key, r || []); draw(); })
              .catch(() => stCache.delete(key));
            continue;
          }
          if (got === 'pending') continue;
          for (const s of got) if (s[0] >= x0 && s[0] <= x1 && s[1] >= z0 && s[1] <= z1) res.push({ st, x: s[0], z: s[1], biome: s[2], flags: s[3] });
        }
      }
    }
    return res;
  }

  // Icon sprites
  const sprites = {};
  function sprite(st, big) {
    const k = st.k + (big ? '!' : '');
    if (sprites[k]) return sprites[k];
    const r = big ? 19 : 13, pad = 4, size = (r + pad) * 2;
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(size * DPR);
    const g = c.getContext('2d');
    g.scale(DPR, DPR);
    g.beginPath(); g.arc(size / 2, size / 2 + 1, r, 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill();
    g.beginPath(); g.arc(size / 2, size / 2, r, 0, Math.PI * 2); g.fillStyle = st.col; g.fill();
    g.lineWidth = big ? 3 : 2; g.strokeStyle = big ? '#ffe066' : '#fff'; g.stroke();
    g.font = `${Math.round(r * 1.15)}px -apple-system, "Apple Color Emoji", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(st.icon, size / 2, size / 2 + 1);
    return (sprites[k] = { c, size });
  }

  let hits = []; // for tapping icons
  let sel = null; // selected { st, x, z, ... } or { point: true, x, z }
  let pulse = 0;

  function drawStructures(w) {
    const list = visibleStructures(w);
    for (const it of list) {
      const [sx, sy] = toScreen(it.x, it.z);
      const isSel = sel && sel.st === it.st && sel.x === it.x && sel.z === it.z;
      if (isSel) continue;
      const sp = sprite(it.st, false);
      ctx.drawImage(sp.c, Math.round((sx - sp.size / 2) * DPR), Math.round((sy - sp.size / 2) * DPR), sp.c.width, sp.c.height);
      hits.push({ it, sx, sy, r: 16 });
    }
    if (sel && sel.st) {
      const [sx, sy] = toScreen(sel.x, sel.z);
      const t = (performance.now() % 1400) / 1400;
      ctx.beginPath();
      ctx.arc(sx * DPR, sy * DPR, (22 + t * 18) * DPR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,224,102,${1 - t})`; ctx.lineWidth = 3 * DPR; ctx.stroke();
      const sp = sprite(sel.st, true);
      ctx.drawImage(sp.c, Math.round((sx - sp.size / 2) * DPR), Math.round((sy - sp.size / 2) * DPR), sp.c.width, sp.c.height);
      hits.push({ it: sel, sx, sy, r: 22 });
      pulse = 1;
    } else pulse = 0;
  }

  // Slime chunks
  const slimeCache = new Map();
  function drawSlime(w) {
    if (!S.slime || view.dim !== 0 || view.bpp > 2) return;
    const [x0, z0] = toWorld(0, 0), [x1, z1] = toWorld(W, H);
    const CH = 32; // chunks per cached block
    ctx.fillStyle = 'rgba(90, 220, 90, 0.42)';
    ctx.strokeStyle = 'rgba(20, 110, 30, 0.85)';
    ctx.lineWidth = Math.max(1, DPR);
    const outline = 16 / view.bpp >= 6;
    for (let bz = Math.floor(z0 / 16 / CH); bz <= Math.floor(z1 / 16 / CH); bz++) {
      for (let bx = Math.floor(x0 / 16 / CH); bx <= Math.floor(x1 / 16 / CH); bx++) {
        const key = `${worldKey(w, 0)}|${bx}|${bz}`;
        const got = slimeCache.get(key);
        if (got === undefined) {
          slimeCache.set(key, 'pending');
          tileEngines[0].call('slime', { world: worldMsg(w, 0), cx0: bx * CH, cz0: bz * CH, w: CH, h: CH })
            .then((r) => { slimeCache.set(key, r); draw(); }).catch(() => slimeCache.delete(key));
          continue;
        }
        if (got === 'pending' || !got) continue;
        for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
          if (!got[j * CH + i]) continue;
          const [sx, sy] = toScreen((bx * CH + i) * 16, (bz * CH + j) * 16);
          const sz = 16 / view.bpp;
          ctx.fillRect(Math.round(sx * DPR), Math.round(sy * DPR), Math.ceil(sz * DPR), Math.ceil(sz * DPR));
          if (outline) ctx.strokeRect(Math.round(sx * DPR) + 0.5, Math.round(sy * DPR) + 0.5, Math.ceil(sz * DPR) - 1, Math.ceil(sz * DPR) - 1);
        }
      }
    }
  }

  function drawGrid() {
    if (!S.grid) return;
    // chunk lines up close, then every 256 / 1024 / 4096 blocks
    const step = view.bpp <= 0.6 ? 16 : view.bpp <= 3 ? 256 : view.bpp <= 12 ? 1024 : 4096;
    const [x0, z0] = toWorld(0, 0), [x1, z1] = toWorld(W, H);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath();
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const sx = Math.round(toScreen(x, 0)[0] * DPR) + 0.5; ctx.moveTo(sx, 0); ctx.lineTo(sx, H * DPR); }
    for (let z = Math.ceil(z0 / step) * step; z <= z1; z += step) { const sy = Math.round(toScreen(0, z)[1] * DPR) + 0.5; ctx.moveTo(0, sy); ctx.lineTo(W * DPR, sy); }
    ctx.stroke();
    // the 0,0 lines a bit stronger
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath();
    const [ox, oy] = toScreen(0, 0);
    ctx.moveTo(Math.round(ox * DPR) + 0.5, 0); ctx.lineTo(Math.round(ox * DPR) + 0.5, H * DPR);
    ctx.moveTo(0, Math.round(oy * DPR) + 0.5); ctx.lineTo(W * DPR, Math.round(oy * DPR) + 0.5);
    ctx.stroke();
    // labels along the top and left edges
    ctx.font = `${11 * DPR}px -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 3 * DPR;
    const lstep = step === 16 ? 64 : step;
    const top = topInset() + 4;
    for (let x = Math.ceil(x0 / lstep) * lstep; x <= x1; x += lstep) {
      const sx = toScreen(x, 0)[0];
      if (sx < 30 || sx > W - 30 || Math.abs(sx - W / 2) < 80) continue;
      ctx.textAlign = 'center';
      ctx.fillText(fmt(x), sx * DPR, (top + 10) * DPR);
    }
    for (let z = Math.ceil(z0 / lstep) * lstep; z <= z1; z += lstep) {
      const sy = toScreen(0, z)[1];
      if (sy < top + 24 || sy > H - panelHeight() - 10) continue;
      ctx.textAlign = 'left';
      ctx.fillText(fmt(z), 4 * DPR, (sy + 4) * DPR);
    }
    ctx.shadowBlur = 0;
  }
  const topInset = () => $('.top').getBoundingClientRect().bottom;
  const panelHeight = () => H - $('#panel').getBoundingClientRect().top;
  // The middle of the map you can see, between the top bar and the panel.
  const midY = () => (topInset() + H - panelHeight()) / 2;
  // Keep the map buttons and the readout next to the panel and the top bar.
  const root = document.documentElement;
  new ResizeObserver(() => {
    root.style.setProperty('--head-h', topInset() + 'px');
    root.style.setProperty('--panel-h', panelHeight() + 'px');
    draw();
  }).observe($('#panel'));
  new ResizeObserver(() => { root.style.setProperty('--head-h', topInset() + 'px'); draw(); }).observe($('.top'));

  function drawCenter() {
    const X = W / 2 * DPR, Y = midY() * DPR, r = 7 * DPR;
    ctx.lineWidth = 2 * DPR; ctx.strokeStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.moveTo(X - r, Y); ctx.lineTo(X + r, Y); ctx.moveTo(X, Y - r); ctx.lineTo(X, Y + r); ctx.stroke();
    ctx.lineWidth = 1 * DPR; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
  }

  function drawSpot(w) {
    if (view.dim === 1 && !(w.spot && w.spot[1])) return;
    const p = spotOf(w, view.dim);
    if (p.unset) return;
    const [sx, sy] = toScreen(p.x, p.z);
    const X = sx * DPR, Y = sy * DPR, r = 9 * DPR;
    ctx.save();
    ctx.beginPath(); ctx.arc(X, Y, r * 2.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,70,70,.18)'; ctx.fill();
    // a little pin
    ctx.beginPath();
    ctx.moveTo(X, Y);
    ctx.bezierCurveTo(X - r * 1.2, Y - r * 1.4, X - r, Y - r * 2.6, X, Y - r * 2.6);
    ctx.bezierCurveTo(X + r, Y - r * 2.6, X + r * 1.2, Y - r * 1.4, X, Y);
    ctx.fillStyle = '#ff4646'; ctx.fill();
    ctx.lineWidth = 2 * DPR; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(X, Y - r * 1.75, r * 0.4, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
    hits.push({ it: { spot: true, x: p.x, z: p.z }, sx, sy: sy - 14, r: 16 });
  }

  function drawPointMark() {
    if (!sel || sel.st || !('x' in sel)) return;
    const [sx, sy] = toScreen(sel.x, sel.z);
    const X = sx * DPR, Y = sy * DPR;
    if (sel.slime === 'chunk') {
      const [ax, ay] = toScreen(sel.cx * 16, sel.cz * 16), sz = 16 / view.bpp * DPR;
      ctx.lineWidth = 3 * DPR; ctx.strokeStyle = '#f5c542';
      ctx.strokeRect(ax * DPR, ay * DPR, Math.max(sz, 6 * DPR), Math.max(sz, 6 * DPR));
    } else if (sel.slime === 'farm') {
      ctx.lineWidth = 2 * DPR; ctx.strokeStyle = '#f5c542'; ctx.setLineDash([8 * DPR, 6 * DPR]);
      ctx.beginPath(); ctx.arc(X, Y, sel.radius / view.bpp * DPR, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.lineWidth = 2 * DPR; ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.arc(X, Y, 8 * DPR, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X - 13 * DPR, Y); ctx.lineTo(X + 13 * DPR, Y); ctx.moveTo(X, Y - 13 * DPR); ctx.lineTo(X, Y + 13 * DPR); ctx.stroke();
  }

  function frame() {
    requestAnimationFrame(frame);
    animate();
    if (!dirty && !pulse) return;
    dirty = false;
    const w = cur();
    ctx.fillStyle = view.dim === 1 ? VOID : '#0b0c10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!w) return;
    hits = [];
    const missing = drawTiles(w);
    drawSlime(w);
    if (typeof drawOres === 'function') drawOres(w);
    drawGrid();
    drawStructures(w);
    drawSpot(w);
    drawPointMark();
    drawCenter();
    $('#busy').hidden = !missing;
    updateCoords();
  }

  // ---------- fly-to ----------
  let anim = null;
  function flyTo(x, z, bpp) {
    anim = { from: { ...view }, to: { x, z, bpp: bpp || Math.min(view.bpp, 2) }, t0: performance.now(), dur: 550 };
  }
  function animate() {
    if (!anim) return;
    const t = Math.min(1, (performance.now() - anim.t0) / anim.dur);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const lb0 = Math.log(anim.from.bpp), lb1 = Math.log(anim.to.bpp);
    view.bpp = Math.exp(lb0 + (lb1 - lb0) * e);
    // aim for the middle of the map area between the top bar and the panel
    const tz = anim.to.z + (panelHeight() - topInset()) / 2 * anim.to.bpp;
    view.x = anim.from.x + (anim.to.x - anim.from.x) * e;
    view.z = anim.from.z + (tz - anim.from.z) * e;
    draw();
    if (t >= 1) { anim = null; rememberView(); }
  }
  function rememberView() {
    const w = cur();
    if (!w) return;
    w.view = { dim: view.dim, x: Math.round(view.x), z: Math.round(view.z), bpp: view.bpp };
    save();
  }

  // ---------- touch ----------
  const pts = new Map();
  let gesture = null, lastTap = 0;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    anim = null;
    if (pts.size === 1) gesture = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vz: view.z, moved: false, t: performance.now() };
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      gesture = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, bpp: view.bpp, vx: view.x, vz: view.z, moved: true };
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gesture) return;
    if (gesture.kind === 'pan' && pts.size === 1) {
      const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
      if (Math.abs(dx) + Math.abs(dy) > 6) gesture.moved = true;
      if (!gesture.moved) return;
      view.x = gesture.vx - dx * view.bpp;
      view.z = gesture.vz - dy * view.bpp;
      draw();
    } else if (gesture.kind === 'pinch' && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const bpp = clampBpp(gesture.bpp * gesture.d / Math.max(10, d));
      // keep the world point under the fingers' first midpoint under the current midpoint
      const wx = gesture.vx + (gesture.mx - W / 2) * gesture.bpp, wz = gesture.vz + (gesture.my - H / 2) * gesture.bpp;
      view.bpp = bpp;
      view.x = wx - (mx - W / 2) * bpp;
      view.z = wz - (my - H / 2) * bpp;
      draw();
    }
  });
  const endPointer = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (gesture && gesture.kind === 'pan' && !gesture.moved && pts.size === 0) {
      const now = performance.now();
      if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY, 0.5); lastTap = 0; }
      else { lastTap = now; tapAt(e.clientX, e.clientY); }
    }
    if (pts.size === 0) { gesture = null; rememberView(); }
    else if (pts.size === 1) {
      const [p] = [...pts.values()];
      gesture = { kind: 'pan', sx: p.x, sy: p.y, vx: view.x, vz: view.z, moved: true };
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * 0.0015)); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  const clampBpp = (b) => Math.max(MIN_BPP, Math.min(MAX_BPP, b));
  function zoomAt(sx, sy, f) {
    const [wx, wz] = toWorld(sx, sy);
    view.bpp = clampBpp(view.bpp * f);
    view.x = wx - (sx - W / 2) * view.bpp;
    view.z = wz - (sy - H / 2) * view.bpp;
    draw();
    rememberView();
  }
  $('#btnZoomIn').onclick = () => zoomAt(W / 2, midY(), 0.5);
  $('#btnZoomOut').onclick = () => zoomAt(W / 2, midY(), 2);
  $('#btnMe').onclick = () => {
    const w = cur();
    const p = w && spotOf(w, view.dim);
    if (p && !p.unset) flyTo(p.x, p.z, Math.min(view.bpp, 2));
    else { toast('Set your spot first (bottom panel)'); }
  };

  function tapAt(sx, sy) {
    let best = null, bd = 1e9;
    for (const h of hits) {
      const d = Math.hypot(h.sx - sx, h.sy - sy);
      if (d <= h.r + 6 && d < bd) { best = h; bd = d; }
    }
    if (best && best.it.spot) { showPanel('home'); return; }
    if (best) { select(best.it); return; }
    const [x, z] = toWorld(sx, sy);
    select({ point: true, x: Math.round(x), z: Math.round(z) });
  }

  // ---------- coordinates readout ----------
  let coordTimer = 0, lastCoordKey = '';
  function updateCoords() {
    const mid = toWorld(W / 2, midY());
    const k = `${Math.round(mid[0])}|${Math.round(mid[1])}|${view.dim}`;
    if (k === lastCoordKey) return;
    lastCoordKey = k;
    const el = $('#coords');
    el.innerHTML = `<b>X ${fmt(mid[0])} · Z ${fmt(mid[1])}</b><span id="cbiome"></span>`;
    clearTimeout(coordTimer);
    coordTimer = setTimeout(async () => {
      const w = cur();
      if (!w) return;
      try {
        const r = await finder.call('biomeAt', { world: worldMsg(w, view.dim), x: Math.round(mid[0]), z: Math.round(mid[1]) });
        const b = $('#cbiome');
        if (b) b.textContent = biomeName(r.id);
      } catch (e) { /* ignore */ }
    }, 250);
  }

  // ---------- directions and heights ----------
  const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function dirInfo(dx, dz) {
    const d = Math.hypot(dx, dz);
    const bearing = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360; // 0 = north (−Z)
    return { d, bearing, name: d < 1 ? 'right here' : DIRS[Math.round(bearing / 45) % 8] };
  }
  const arrow = (bearing) => `<span class="arrow" style="transform:rotate(${bearing.toFixed(0)}deg)">↑</span>`;

  // y: number from the height map, or null
  function yInfo(st, y) {
    switch (st && st.y) {
      case 'surface': return y == null ? { v: null, t: 'ground level' } : { v: y, t: 'ground level' };
      case 'ocean': return { v: y, t: 'under water, on the sea floor' };
      case 'buried': return { v: y == null ? null : y - 3, t: 'buried: dig down a few blocks' };
      case 'ancient': return { v: -51, t: 'deep underground (the city floor)' };
      case 'trial': return { v: -30, t: 'underground, somewhere between Y −40 and −20' };
      case 'stronghold': return { v: null, t: 'underground: follow an Eye of Ender, then dig down' };
      case 'mineshaft': return { v: null, t: 'underground tunnels' };
      case 'geode': return { v: null, t: 'underground, between Y −58 and 30' };
      case 'fortress': return { v: 64, t: 'usually between Y 48 and 70' };
      case 'bastion': return { v: 40, t: 'starts around Y 33 and goes up' };
      case 'nether': return { v: null, t: 'any height' };
      default: return { v: y, t: '' };
    }
  }
  const needsHeight = (st) => ['surface', 'ocean', 'buried'].includes(st.y);

  function placeName(st, biome, flags) {
    if (st.id === 5 && biome >= 0) {
      const kind = { 1: 'Plains', 2: 'Desert', 35: 'Savanna', 5: 'Taiga', 12: 'Snowy', 177: 'Plains', 30: 'Snowy taiga' }[biome];
      return (flags & 1 ? 'Zombie village (abandoned)' : (kind ? `${kind} village` : 'Village'));
    }
    if (st.id === 20 && flags & 2) return 'End city with a ship (elytra!)';
    if ((st.id === 11 || st.id === 12) && flags & 4) return 'Giant ruined portal';
    return st.name;
  }

  function coordLine(x, y, z, exact) {
    return `X ${fmt(x)} · Y ${y == null ? '?' : (exact ? '' : '≈ ') + fmt(y)} · Z ${fmt(z)}`;
  }

  // ---------- panel ----------
  const panel = $('#panel'), body = $('#panelBody');
  let panelState = { kind: 'home' };

  function showPanel(kind, data) {
    panelState = { kind, ...data };
    renderPanel();
    body.scrollTop = 0;
  }
  panel.querySelector('.grab').onclick = () => { S.panelMini = !S.panelMini; save(); renderPanel(); };

  // My spot for a dimension. If you haven't typed one there, the Nether follows
  // your Overworld spot (X and Z ÷ 8, like a portal) and the Overworld follows
  // your Nether spot (× 8). Typing a spot in a dimension makes it its own.
  function spotOf(w, dim) {
    w.spot = w.spot || {};
    const own = w.spot[dim];
    if (own && !own.unset && !own.auto) return own;
    const od = dim === 0 ? -1 : dim === -1 ? 0 : null;
    const o = od === null ? null : w.spot[od];
    if (o && !o.unset && !o.auto) {
      w.spot[dim] = dim === -1
        ? { x: Math.floor(o.x / 8), y: 64, z: Math.floor(o.z / 8), auto: true }
        : { x: o.x * 8, y: 64, z: o.z * 8, auto: true };
    } else if (!own || own.auto) w.spot[dim] = { x: 0, y: 64, z: 0, unset: true };
    return w.spot[dim];
  }
  // Called when you type or pick a spot: it's now yours in this dimension.
  const mine = (p) => { p.unset = false; p.auto = false; return p; };

  function renderPanel() {
    const w = cur();
    panel.classList.toggle('mini', !!S.panelMini && panelState.kind === 'home');
    if (!w) {
      body.innerHTML = `<div class="welcome"><h2>Welcome to Seed Scout</h2>
        <p>Type in a Minecraft seed and Seed Scout shows the world's map, and finds the nearest village, temple, stronghold or other structure from where you're standing.</p>
        <button class="btn big" id="pAdd">Add your world</button></div>`;
      $('#pAdd').onclick = () => worldForm();
      draw();
      return;
    }
    if (panelState.kind === 'results') return renderResults();
    if (panelState.kind === 'info') return renderInfo();
    renderHome(w);
    draw();
  }

  function renderHome(w) {
    const dim = view.dim, sp = spotOf(w, dim);
    const types = ST.filter((st) => st.dim === dim && stAvailable(w, dim, st));
    const tabs = [['st', '🏰 Structures'], ['bi', '🌳 Biomes'], ...(dim !== 1 ? [['ore', '💎 Ores']] : [])];
    let tab = S.homeTab || 'st';
    if (!tabs.some((t) => t[0] === tab)) tab = 'st';
    const field = (a, v, ph) => `<div class="xf"><span>${a}</span><div class="xin">
      <button type="button" class="neg${String(v).startsWith('-') ? ' on' : ''}" data-for="sp${a}" aria-label="Plus or minus for ${a}">+/−</button>
      <input id="sp${a}" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" value="${v}" placeholder="${ph}"></div></div>`;
    let content;
    if (tab === 'bi') content = biomeTabHTML(dim);
    else if (tab === 'ore') content = `<div class="grid">${oreButtons(w, dim)}</div>
      <p class="muted small">${dim === 0 ? 'Tap an ore for the best level to dig' + (w.ed === 'java' && mcOf(w) >= D.mc['1.18'] ? ' and the nearest predicted ore spots (all but emeralds).' : '.') : 'Tap for the best level to dig.'}</p>`;
    else content = `<div class="grid">${types.map((st) => `<button class="tbtn" data-t="${st.id}"><span class="ti" style="background:${st.col}">${st.icon}</span><span>${esc(st.short || st.name)}</span></button>`).join('')}
        ${dim === 0 ? `<button class="tbtn" data-slime="1"><span class="ti" style="background:#4caf50">🟩</span><span>Slime chunks</span></button>` : ''}
        ${dim === 0 && w.ed === 'bedrock' ? `<button class="tbtn dim" data-why="sh"><span class="ti" style="background:#3f6b48">👁️</span><span>Stronghold</span></button>` : ''}
      </div>
      <p class="muted small">${esc(NOT_FINDABLE)}</p>`;
    body.innerHTML = `
      <div class="spot">
        <div class="spot-h"><b>📍 My spot</b><span class="muted">${DIMS[dim]}${sp.unset ? ' · type where you are' : ''}</span></div>
        ${sp.auto ? `<p class="spot-auto">${dim === -1 ? 'Worked out from your Overworld spot (÷ 8), where a portal there would take you. Walked somewhere else in the Nether? Type where you are now.'
          : 'Worked out from your Nether spot (× 8). Type where you are in the Overworld if it’s somewhere else.'}</p>` : ''}
        <div class="xyz">${field('X', sp.unset ? '' : sp.x, '0')}${field('Y', sp.unset ? '' : sp.y, '64')}${field('Z', sp.unset ? '' : sp.z, '0')}</div>
        ${dim !== 1 ? `<div class="portal muted">${dim === 0 ? 'In the Nether this is' : 'In the Overworld this is'} <b id="portalXZ"></b></div>` : ''}
      </div>
      <div class="seg tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="tabbody">${content}</div>`;
    const upd = () => {
      const x = parseInt($('#spX').value, 10), y = parseInt($('#spY').value, 10), z = parseInt($('#spZ').value, 10);
      const p = spotOf(w, dim);
      p.x = isFinite(x) ? x : 0; p.y = isFinite(y) ? y : 64; p.z = isFinite(z) ? z : 0;
      p.auto = false;
      p.unset = !(isFinite(x) || isFinite(z));
      const note = $('.spot-auto', body);
      if (note) note.remove();
      save(); draw(); portalText();
    };
    const portalText = () => {
      const el = $('#portalXZ');
      if (!el) return;
      const p = spotOf(w, dim);
      el.textContent = dim === 0 ? `X ${fmt(Math.floor(p.x / 8))}, Z ${fmt(Math.floor(p.z / 8))}` : `X ${fmt(p.x * 8)}, Z ${fmt(p.z * 8)}`;
    };
    portalText();
    // whole numbers only; a minus sign (typed, pasted or from the +/− button) stays in front
    const clean = (el) => {
      const v = el.value.replace(/[−–—]/g, '-');
      const c = (v.trim().startsWith('-') ? '-' : '') + v.replace(/\D/g, '').slice(0, 9);
      if (c !== el.value) el.value = c;
      const b = $(`.neg[data-for="${el.id}"]`, body);
      if (b) b.classList.toggle('on', c.startsWith('-'));
    };
    ['#spX', '#spY', '#spZ'].forEach((id) => $(id).addEventListener('input', (e) => { clean(e.target); upd(); }));
    $$('.neg', body).forEach((b) => {
      b.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the keyboard open
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.onclick = () => {
        const el = $('#' + b.dataset.for);
        el.value = el.value.startsWith('-') ? el.value.slice(1) : '-' + el.value;
        clean(el); upd();
        if (document.activeElement !== el && el.value === '-') el.focus();
      };
    });
    $$('.tabs button', body).forEach((b) => { b.onclick = () => { S.homeTab = b.dataset.tab; save(); renderHome(w); }; });
    $$('.tbtn[data-t]', body).forEach((b) => { b.onclick = () => findNearest(ST_BY_ID[+b.dataset.t]); });
    $$('.tbtn[data-ore]', body).forEach((b) => { b.onclick = () => openOre(b.dataset.ore); });
    const sl = $('.tbtn[data-slime]', body);
    if (sl) sl.onclick = () => findSlime();
    const sh = $('.tbtn[data-why]', body);
    if (sh) sh.onclick = () => openSheet(`<h2>👁️ Strongholds in Bedrock</h2>
      <p>Bedrock places strongholds with its own rules, which haven't been published or checked against the game, so Seed Scout doesn't guess.</p>
      <p><b>Easy way:</b> throw an Eye of Ender and follow it. When it falls straight down, dig down there.</p>
      <p>In Java, Seed Scout shows every stronghold.</p>`);
    if (tab === 'bi') mountBiomeTab();
  }

  // ---------- finding ----------
  let searchToken = 0;
  async function findNearest(st) {
    const w = cur();
    if (!w) return;
    const sp = spotOf(w, view.dim);
    if (!S.layers[st.k]) { S.layers[st.k] = true; save(); }
    const token = ++searchToken;
    showPanel('results', { title: `Nearest ${st.name.toLowerCase()}${st.name.endsWith('s') ? '' : 's'}`, st, loading: 'Searching…', items: [] });
    try {
      const res = await finder.call('nearest', { world: worldMsg(w, view.dim), type: st.id, x: sp.x, z: sp.z, count: 5, maxR: st.maxR || 40000 },
        (r) => { if (token === searchToken && panelState.kind === 'results') { panelState.loading = `Searching… ${fmt(r)} blocks out`; renderResults(); } });
      if (token !== searchToken) return;
      if (!res) { showPanel('results', { title: st.name, st, items: [], empty: `${st.name}s don't exist in this version.` }); return; }
      let items = res.map((r) => ({ st, x: st.id === 14 && w.ed === 'java' ? r[0] + 9 : r[0], z: st.id === 14 && w.ed === 'java' ? r[1] + 9 : r[1], biome: r[2], flags: r[3] }));
      if (needsHeight(st) && items.length) {
        const ys = await finder.call('heights', { world: worldMsg(w, view.dim), pts: items.map((i) => [i.x, i.z]) });
        items.forEach((it, i) => { it.yRaw = ys[i]; });
      }
      showPanel('results', { title: `Nearest ${st.name.toLowerCase()}${st.name.endsWith('s') ? '' : 's'}`, st, items,
        empty: items.length ? '' : `No ${st.name.toLowerCase()} within ${fmt(st.maxR || 40000)} blocks.` });
      if (items[0]) { select(items[0], true); }
    } catch (e) {
      if (token === searchToken) showPanel('results', { title: st.name, st, items: [], empty: 'Something went wrong. Try again.' });
    }
  }

  function itemHTML(it, i, w) {
    const sp = spotOf(w, view.dim);
    const di = dirInfo(it.x - sp.x, it.z - sp.z);
    const yi = it.st ? yInfo(it.st, it.yRaw) : { v: it.yRaw };
    const name = it.st ? placeName(it.st, it.biome, it.flags) : it.name;
    return `<button class="ritem" data-i="${i}">
      <span class="ti" style="background:${it.st ? it.st.col : it.col}">${it.st ? it.st.icon : it.icon}</span>
      <span class="rtext"><b>${esc(name)}</b>
        <span class="xyzline">${it.xyzText || coordLine(it.x, yi.v, it.z, it.ore)}</span>
        <span class="muted">${fmt(di.d)} blocks ${di.name} ${di.d >= 1 ? arrow(di.bearing) : ''}${it.extra ? ` · ${esc(it.extra)}` : ''}${it.ore && !sp.unset ? (it.y < sp.y - 2 ? ` · ${fmt(sp.y - it.y)} down` : it.y > sp.y + 2 ? ` · ${fmt(it.y - sp.y)} up` : '') : ''}</span></span>
    </button>`;
  }

  function renderResults() {
    const w = cur(), p = panelState;
    body.innerHTML = `<div class="rhead"><button class="back" id="pBack">‹ Back</button><b>${esc(p.title)}</b></div>
      ${p.loading && !p.items.length ? `<div class="loading"><span class="spin"></span>${esc(p.loading)}</div>` : ''}
      ${p.empty ? `<p class="muted">${esc(p.empty)}</p>` : ''}
      ${p.note ? `<p class="note">${p.note}</p>` : ''}
      <div class="rlist">${p.items.map((it, i) => (it.head ? `<h4 class="rsub">${esc(it.head)}</h4>` : '') + itemHTML(it, i, w)).join('')}</div>
      ${p.footer || ''}
      ${p.items.length ? `<p class="muted small">Distances are from your spot (${DIMS[view.dim]}). North is −Z, east is +X.</p>` : ''}`;
    $('#pBack').onclick = () => { sel = null; showPanel('home'); };
    $$('.ritem', body).forEach((b) => { b.onclick = () => select(p.items[+b.dataset.i], true, true); });
    if (p.onRender) p.onRender();
  }

  // ---------- selection / info card ----------
  async function select(it, fly, fromList) {
    sel = it;
    const w = cur();
    if (fly) flyTo(it.x, it.z, it.ore ? Math.min(view.bpp, 0.75) : it.slime ? Math.min(view.bpp, it.slime === 'farm' ? it.radius / 90 : 0.75)
      : Math.min(view.bpp, it.st && it.st.id === 100 ? 4 : 2));
    draw();
    showPanel('info', { it, back: panelState.kind === 'results' ? { ...panelState } : (panelState.kind === 'info' ? panelState.back : null) });
    // fill in height and biome
    try {
      if (it.point || (it.st && needsHeight(it.st) && it.yRaw === undefined)) {
        const r = await finder.call('biomeAt', { world: worldMsg(w, view.dim), x: it.x, z: it.z });
        it.yRaw = r.y;
        if (it.point) it.biomeName = biomeName(r.id);
        if (sel === it && panelState.kind === 'info') renderInfo();
      }
    } catch (e) { /* ignore */ }
  }

  function renderInfo() {
    const w = cur(), it = panelState.it, sp = spotOf(w, view.dim);
    const di = dirInfo(it.x - sp.x, it.z - sp.z);
    let title, icon, col, yi;
    if (it.point) { title = it.biomeName || 'This spot'; icon = '📌'; col = '#555'; yi = { v: it.yRaw, t: it.yRaw == null ? '' : 'ground level (approximate)' }; }
    else if (it.ore) { title = it.name; icon = it.icon; col = it.col; yi = { v: it.y, t: it.yNote }; }
    else if (it.slime) { title = it.name; icon = it.icon; col = it.col; yi = { v: 39, t: it.yNote }; }
    else if (it.biomeSpot) {
      title = it.name; icon = it.icon || '🌳'; col = it.col || '#3f8f3a';
      yi = { v: it.yRaw, t: !it.cave ? 'ground level (approximate)' : it.y0 == null ? 'approximate'
        : `the top of the ${it.name.toLowerCase()} here (approximate). It goes down to about Y ${fmt(it.y0)}${it.top != null ? `; the ground is at about Y ${fmt(it.top)}` : ''}.` };
    }
    else { title = placeName(it.st, it.biome, it.flags); icon = it.st.icon; col = it.st.col; yi = yInfo(it.st, it.yRaw); }
    const yTxt = yi.v == null ? '' : plain(yi.v);
    const copy = `${plain(it.x)} ${yTxt || '~'} ${plain(it.z)}`;
    const other = view.dim === 0 ? `Nether: X ${fmt(Math.floor(it.x / 8))}, Z ${fmt(Math.floor(it.z / 8))}` : view.dim === -1 ? `Overworld: X ${fmt(it.x * 8)}, Z ${fmt(it.z * 8)}` : '';
    const back = panelState.back;
    body.innerHTML = `<div class="rhead"><button class="back" id="pBack">‹ ${back ? 'List' : 'Back'}</button></div>
      <div class="info">
        <div class="ihead"><span class="ti big" style="background:${col}">${icon}</span><div><h2>${esc(title)}</h2>
          ${it.st && it.biome >= 0 && it.st.id !== 5 ? `<span class="muted">${esc(biomeName(it.biome))}</span>` : ''}</div></div>
        <div class="bigxyz"><span><small>X</small>${fmt(it.x)}</span><span><small>Y</small>${it.yShow || (yi.v == null ? '?' : (it.ore ? '' : '≈') + fmt(yi.v))}</span><span><small>Z</small>${fmt(it.z)}</span></div>
        ${yi.t ? `<p class="muted">Y: ${esc(yi.t)}</p>` : ''}
        <p class="dir">${sp.unset ? 'Set your spot to see how far it is.' : `${fmt(di.d)} blocks ${di.name} of your spot ${di.d >= 1 ? arrow(di.bearing) : ''}`}
          ${!sp.unset && yi.v != null && di.d >= 1 ? `<br><span class="muted">${yi.v > sp.y + 2 ? `${fmt(yi.v - sp.y)} blocks up` : yi.v < sp.y - 2 ? `${fmt(sp.y - yi.v)} blocks down` : 'about your height'}</span>` : ''}</p>
        ${it.size ? `<p class="muted">Size: ${esc(it.size)}</p>` : ''}
        ${it.info ? `<p>${it.info}</p>` : ''}
        ${it.slimeNote ? `<p class="note">${it.slimeNote}</p>` : ''}
        ${other ? `<p class="muted">${other}</p>` : ''}
        ${it.ore ? `<p class="note">${it.oreNote}</p>` : ''}
        <div class="row">
          <button class="btn" id="iCopy">Copy X Y Z</button>
          <button class="btn ghost" id="iTp">Copy /tp</button>
          <button class="btn ghost" id="iSpot">Make this my spot</button>
        </div>
      </div>`;
    $('#pBack').onclick = () => {
      sel = null;
      if (back) { panelState = back; renderPanel(); } else showPanel('home');
      draw();
    };
    $('#iCopy').onclick = () => copyText(copy);
    // underground spots: /tp lands on the ground above, not inside the rock
    const tpY = (it.cave || it.slime) ? (it.top != null ? plain(it.top + 1) : '~') : yTxt || '~';
    $('#iTp').onclick = () => copyText(`/tp @s ${plain(it.x)} ${tpY} ${plain(it.z)}`);
    $('#iSpot').onclick = () => {
      const p = mine(spotOf(w, view.dim));
      p.x = Math.round(it.x); p.z = Math.round(it.z); if (yi.v != null) p.y = Math.round(yi.v);
      save(); sel = null; showPanel('home'); toast('Your spot moved here');
    };
  }

  function copyText(t) {
    const done = () => toast(`Copied: ${t}`);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => fallbackCopy(t, done));
    else fallbackCopy(t, done);
  }
  function fallbackCopy(t, done) {
    const ta = document.createElement('textarea');
    ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast(t); }
    ta.remove();
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  // ---------- biome search ----------
  const cssColor = (id) => { const v = PALETTE[id]; return `rgb(${v & 255},${v >> 8 & 255},${v >> 16 & 255})`; };
  const BGROUPS = [
    ['⛏️ Underground (caves)', /caves$|deep_dark/],
    ['🌊 Oceans, rivers and beaches', /ocean|river|beach|shore/],
    ['⛰️ Mountains', /peaks|windswept|gravelly|mountain|slopes/],
    ['❄️ Snowy and icy', /^grove$|snow|ice_|frozen/],
    ['🏜️ Deserts, savannas and badlands', /desert|savanna|badlands|mesa/],
    ['🌴 Jungles and swamps', /jungle|bamboo|swamp/],
    ['🌲 Forests and taiga', /forest|taiga|birch|cherry|pale_garden|wooded/],
    ['🌾 Plains, meadows and islands', /plains|meadow|mushroom|sunflower/],
  ];
  const BICON = { cherry_grove: '🌸', mushroom_fields: '🍄', lush_caves: '🌿', dripstone_caves: '🪨', deep_dark: '🌑', ice_spikes: '🧊',
    pale_garden: '🤍', bamboo_jungle: '🎋', desert: '🏜️', badlands: '🏜️', eroded_badlands: '🏜️', wooded_badlands: '🏜️', jungle: '🌴',
    meadow: '🌼', flower_forest: '🌷', sunflower_plains: '🌻', dark_forest: '🌲', swamp: '🐸', mangrove_swamp: '🐸',
    warm_ocean: '🐠', frozen_ocean: '🧊', deep_frozen_ocean: '🧊', jagged_peaks: '🏔️', frozen_peaks: '🏔️', stony_peaks: '⛰️',
    nether_wastes: '🔥', crimson_forest: '🍄', warped_forest: '🌀', soul_sand_valley: '💀', basalt_deltas: '🌋',
    the_end: '🌌', end_highlands: '🌌', end_midlands: '🌌', end_barrens: '🌌', small_end_islands: '🌌' };
  const keyName = (id) => { const b = D.biomes[id]; return (mcOf(cur()) >= D.mc['1.18'] ? b[0] : b[1]) || b[0]; };
  function biomeMeta(id) {
    const n = keyName(id), d = view.dim;
    const cave = d === 0 && mcOf(cur()) >= D.mc['1.18'] && n in CAVE_Y;
    return { id, n, label: biomeName(id), icon: BICON[n] || BICON[D.biomes[id][0]] || (d === -1 ? '🔥' : d === 1 ? '🌌' : '🌳'), y: cave ? CAVE_Y[n] : null };
  }
  function biomeTabHTML(dim) {
    const list = biomeList(dim);
    const btn = (b) => `<button class="bitem" data-id="${b.id}"><span class="swatch" style="background:${cssColor(b.id)}"></span><span>${esc(b.label)}</span></button>`;
    let groups;
    if (dim !== 0) groups = [[dim === -1 ? '🔥 Nether biomes' : '🌌 End biomes', list]];
    else {
      groups = BGROUPS.map(([t]) => [t, []]);
      groups.push(['More', []]);
      for (const b of list) {
        const n = keyName(b.id);
        const gi = BGROUPS.findIndex(([, re]) => re.test(n));
        groups[gi < 0 ? groups.length - 1 : gi][1].push(b);
      }
      groups = groups.filter((g) => g[1].length);
    }
    return `<input id="bq" type="search" placeholder="Type a biome, like cherry or lush" autocomplete="off" enterkeyhint="search">
      <p class="muted small bhint">Tap a biome to find the 5 nearest places with it.</p>
      ${groups.map(([t, items]) => `<section class="bgroup"><h4>${esc(t)}</h4>
        ${/Underground/.test(t) ? '<p class="muted small">Under the ground. Seed Scout tells you how deep to dig.</p>' : ''}
        <div class="bgrid">${items.map(btn).join('')}</div></section>`).join('')}
      <p class="muted small bnone" hidden>No biome with that name here. Check the dimension at the top.</p>`;
  }
  function mountBiomeTab() {
    const q = $('#bq', body);
    const apply = () => {
      const v = q.value.trim().toLowerCase();
      let any = false;
      $$('.bgroup', body).forEach((g) => {
        let n = 0;
        $$('.bitem', g).forEach((b) => { const ok = !v || b.textContent.toLowerCase().includes(v); b.hidden = !ok; n += ok; });
        g.hidden = !n; any = any || n > 0;
      });
      $('.bnone', body).hidden = any;
    };
    q.addEventListener('input', apply);
    q.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const b = $$('.bitem', body).find((x) => !x.hidden);
      if (b) { q.blur(); findBiome(+b.dataset.id); }
    });
    $$('.bitem', body).forEach((b) => { b.onclick = () => findBiome(+b.dataset.id); });
  }

  // How big a patch is, from its 1:16 cells.
  function sizeText(r) {
    const across = Math.sqrt(r.cells * 256);
    const n = across < 100 ? Math.max(20, Math.round(across / 10) * 10) : across < 1000 ? Math.round(across / 50) * 50 : Math.round(across / 100) * 100;
    if (r.big) return `huge, over ${fmt(n)} blocks across`;
    return `${across < 60 ? 'small, ' : ''}about ${fmt(n)} blocks across`;
  }

  async function findBiome(id) {
    const w = cur(), sp = spotOf(w, view.dim);
    const token = ++searchToken;
    const b = biomeMeta(id);
    const title = `${b.icon} ${b.label}`;
    setHighlight(id, b.y);
    showPanel('results', { title, items: [], loading: 'Searching…' });
    try {
      const res = await finder.call('findBiome', { world: worldMsg(w, view.dim), biome: id, x: sp.x, z: sp.z, y: b.y, maxR: 16000, count: 5 },
        (d) => { if (token === searchToken && panelState.kind === 'results') { panelState.loading = `Searching… ${fmt(d)} blocks out`; renderResults(); } });
      if (token !== searchToken) return;
      const items = (res || []).map((r) => ({ biomeSpot: true, bid: id, name: b.label, icon: b.icon, col: cssColor(id), x: r.x, z: r.z,
        yRaw: r.y, y0: r.y0, y1: r.y1, top: r.top, cave: b.y != null, size: sizeText(r), extra: sizeText(r) }));
      const note = b.y != null ? `These spots are underground. Each Y is the top of the ${esc(b.label.toLowerCase())} there: dig down from the surface to reach it.` : '';
      showPanel('results', { title, items, note, empty: items.length ? '' : `No ${b.label} within 16,000 blocks of your spot.`,
        footer: highlightButton(id), onRender: mountHighlightButton });
      if (items[0]) select(items[0], true);
    } catch (e) {
      if (token === searchToken) showPanel('results', { title, items: [], empty: 'Something went wrong. Try again.' });
    }
  }

  // "Show only this biome": the map greys out every other biome.
  const hlOn = (w) => {
    const h = S.hl;
    return h && w && h.wid === w.id && h.dim === view.dim && biomeList(view.dim).some((b) => b.id === h.id) ? h : null;
  };
  const hlTag = (w) => { const h = hlOn(w); return h ? `hl${h.id}@${h.y == null ? 's' : h.y}` : ''; };
  function setHighlight(id, y) {
    const w = cur();
    S.hl = id == null || !w ? null : { wid: w.id, dim: view.dim, id, y: y == null ? null : y };
    save(); queue = []; draw(); updateHlChip();
  }
  function updateHlChip() {
    const el = $('#hlChip'), h = hlOn(cur());
    el.hidden = !h;
    if (h) {
      el.innerHTML = `<span class="t"><small>Only showing${h.y != null ? ` · Y ${fmt(h.y)}` : ''}</small><b>${esc(biomeName(h.id))}</b></span><span class="x" aria-hidden="true">✕</span>`;
      el.setAttribute('aria-label', `Showing only ${biomeName(h.id)} on the map. Tap to show all biomes.`);
    }
  }
  $('#hlChip').onclick = () => {
    setHighlight(null);
    if (panelState.kind === 'results' && panelState.onRender === mountHighlightButton) { panelState.footer = highlightButton(panelState.items[0] && panelState.items[0].bid); renderResults(); }
  };
  function highlightButton(id) {
    if (id == null) return '';
    const h = hlOn(cur());
    return `<button class="btn wide hlbtn" id="hlBtn" data-id="${id}">🔦 ${h && h.id === id ? 'Show all biomes on the map' : `Show only ${esc(biomeName(id))} on the map`}</button>`;
  }
  function mountHighlightButton() {
    const el = $('#hlBtn', body);
    if (!el) return;
    el.onclick = () => {
      const id = +el.dataset.id, h = hlOn(cur());
      if (h && h.id === id) setHighlight(null);
      else setHighlight(id, biomeMeta(id).y);
      panelState.footer = highlightButton(id);
      renderResults();
    };
  }

  // ---------- slime chunks ----------
  async function findSlime() {
    const w = cur();
    if (!w || view.dim !== 0) return;
    const sp = spotOf(w, 0), be = w.ed === 'bedrock';
    const token = ++searchToken;
    // mobs spawn up to 128 blocks from the player in Java, 44 in Bedrock
    const radius = be ? 44 : 128;
    if (!S.slime) { S.slime = true; save(); draw(); }
    const title = '🟩 Slime chunks';
    const note = `Slimes spawn in slime chunks <b>below Y 40</b>, in any light. Dig out a big, flat room there and wait nearby.${be ? ' In Bedrock, slime chunks are the same in every world.' : ''} Slime chunks are now shown in green on the map when you zoom in.`;
    showPanel('results', { title, items: [], loading: 'Searching…' });
    try {
      const r = await finder.call('slimeFind', { world: worldMsg(w, 0), x: sp.x, z: sp.z, n: 5, farms: 3, reach: 1000, radius });
      if (token !== searchToken) return;
      if (!r) { showPanel('results', { title, items: [], empty: 'Slime chunks are only in the Overworld.' }); return; }
      const span = (a) => `${fmt(a * 16)} to ${fmt(a * 16 + 15)}`;
      const base = { icon: '🟩', col: '#4caf50', yShow: '< 40', yNote: 'slimes spawn anywhere below Y 40 in a slime chunk' };
      const near = r.near.map(([cx, cz], i) => ({ ...base, slime: 'chunk', name: 'Slime chunk', cx, cz, x: cx * 16 + 8, z: cz * 16 + 8,
        head: i === 0 ? 'Nearest slime chunks' : '', xyzText: `X ${span(cx)} · Z ${span(cz)}`,
        info: `<b>The whole chunk:</b> X ${span(cx)}, Z ${span(cz)} (chunk ${fmt(cx)}, ${fmt(cz)}).` }));
      const farms = r.farms.map(([x, z, cnt], i) => ({ ...base, slime: 'farm', icon: '⭐', name: `Farm spot · ${cnt} slime chunks`, x, z, radius,
        head: i === 0 ? `Best spots for a slime farm (within ${fmt(1000)} blocks)` : '', extra: `${cnt} within ${radius} blocks`,
        xyzText: `X ${fmt(x)} · Y below 40 · Z ${fmt(z)}`,
        yNote: 'slimes spawn below Y 40 in the slime chunks around this spot',
        slimeNote: `<b>${cnt} slime chunks</b> have their middle within ${radius} blocks of this spot (a usual spot has about ${r.usual}). Slimes spawn at least 24 blocks from you and up to ${radius} blocks away${be ? ' (Bedrock)' : ''}, so dig out the slime chunks in that circle below Y 40 and wait here.` }));
      const items = [...near, ...farms];
      if (items.length) {
        const ys = await finder.call('heights', { world: worldMsg(w, 0), pts: items.map((it) => [it.x, it.z]) }).catch(() => []);
        items.forEach((it, i) => { it.top = ys[i] == null ? null : ys[i]; });
      }
      if (token !== searchToken) return;
      showPanel('results', { title, items, note, empty: items.length ? '' : 'No slime chunks nearby.' });
      if (items[0]) select(items[0], true);
    } catch (e) {
      if (token === searchToken) showPanel('results', { title, items: [], empty: 'Something went wrong. Try again.' });
    }
  }

  // ---------- ores ----------
  // Every ore in the game. spots: Seed Scout can predict where they are
  // (Java 1.18 and newer, see ores.js); the rest get the mining guide only.
  const ORES = [
    { k: 'diamond', name: 'Diamonds', icon: '💎', col: '#36c6d3', dim: 0, spots: true },
    { k: 'iron', name: 'Iron', icon: '🔩', col: '#c9a58a', dim: 0, spots: true },
    { k: 'gold', name: 'Gold', icon: '🪙', col: '#e8c030', dim: 0, spots: true },
    { k: 'copper', name: 'Copper', icon: '🟧', col: '#d27a4a', dim: 0, spots: true },
    { k: 'coal', name: 'Coal', icon: '⚫', col: '#8d8d8d', dim: 0, spots: true },
    { k: 'redstone', name: 'Redstone', icon: '🔴', col: '#8f2a2a', dim: 0, spots: true },
    { k: 'lapis', name: 'Lapis lazuli', icon: '🔵', col: '#3459c4', dim: 0, spots: true },
    { k: 'emerald', name: 'Emeralds', one: 'emerald', icon: '🟢', col: '#1f8f4e', dim: 0 },
    { k: 'debris', name: 'Ancient debris', icon: '🟫', col: '#6b4a3a', dim: -1 },
    { k: 'quartz', name: 'Nether quartz', icon: '⚪', col: '#8b3a32', dim: -1 },
    { k: 'nether_gold', name: 'Nether gold', icon: '🟡', col: '#a0522d', dim: -1 },
  ];
  function oreButtons(w, dim) {
    return ORES.filter((o) => o.dim === dim && !k_unavailable(w, o)).map((o) => `<button class="tbtn" data-ore="${o.k}"><span class="ti" style="background:${o.col}">${o.icon}</span><span>${esc(o.name)}</span></button>`).join('');
  }
  // The mining guide (both editions). Heights are from Minecraft's ore rules.
  const GUIDE_NEW = {
    diamond: { best: -59, range: 'Y −64 to 16', tips: ['Most diamonds are near the bottom of the world: dig a tunnel at <b>Y −59</b>.', 'Diamonds next to air are often removed, so tunnels through solid stone find more than caves do.', 'Bring a bucket of water: lava is common down there.'] },
    iron: { best: 16, range: 'Y −64 to 72, and high mountains up to 320', tips: ['Dig at <b>Y 16</b> for regular iron.', 'Mountain peaks have lots of iron near <b>Y 232</b>.', 'Big iron veins (raw iron blocks in tuff) run between Y −60 and −8.'] },
    gold: { best: -16, range: 'Y −64 to 32 (badlands: up to 256)', tips: ['Dig at <b>Y −16</b>.', 'Badlands (mesa) biomes have extra gold from Y 32 up to 256, often right in the walls.'] },
    copper: { best: 48, range: 'Y −16 to 112', tips: ['Dig at <b>Y 48</b>.', 'Dripstone caves have extra copper.', 'Big copper veins (raw copper blocks in granite) run between Y 0 and 50.'] },
    coal: { best: 96, range: 'Y 0 to 320', tips: ['Dig at <b>Y 96</b>, or anywhere above Y 136 inside a mountain: mountains are full of coal.', 'Coal is the most common ore, so look along cliffs and cave walls before you dig.', 'There is almost none below Y 0.'] },
    redstone: { best: -59, range: 'Y −64 to 15', tips: ['Dig at <b>Y −59</b>: the deeper you go, the more redstone there is.', 'Diamonds are at the same level, so you can look for both.'] },
    lapis: { best: 0, range: 'Y −64 to 64', tips: ['Dig at <b>Y 0</b>.', 'A lot of lapis is buried: it only forms where nothing next to it is air, so tunnels through solid stone find more than caves do.'] },
    emerald: { best: 232, range: 'Y −16 to 320, in mountain biomes only', tips: ['Emeralds only form in mountain biomes: meadows, groves, snowy slopes, the peaks, windswept hills and cherry groves. The 🌳 Biomes tab finds the nearest one.', 'The higher you go, up to <b>Y 232</b>, the more emeralds there are: dig into the tallest peak you can find.', 'Emerald ore comes one or two blocks at a time.', 'Villagers trade emeralds too.'] },
    debris: { best: 15, range: 'Y 8 to 119 in the Nether', tips: ['Dig at <b>Y 15</b> in the Nether.', 'Bed explosions or TNT clear lots of netherrack fast (beds explode in the Nether, so stand back).', 'Ancient debris never generates touching air, so tunnels find more than caves do.'] },
    quartz: { best: 15, range: 'Y 10 to 117 in the Nether', tips: ['Quartz is all through the Nether\'s netherrack: every level from Y 10 to 117 has the same amount.', 'Basalt deltas have twice as much.', 'At <b>Y 15</b> you can look for ancient debris at the same time.'] },
    nether_gold: { best: 15, range: 'Y 10 to 117 in the Nether', tips: ['Nether gold is all through the netherrack: every level from Y 10 to 117 has the same amount.', 'Basalt deltas have twice as much.', 'It drops gold nuggets (nine make a gold ingot).', 'Piglins that see you mine it get angry, even if you wear gold.'] },
  };
  const GUIDE_OLD = {
    diamond: { best: 11, range: 'Y 1 to 16', tips: ['Dig at <b>Y 11</b>, just above the lava lakes at Y 10.'] },
    iron: { best: 40, range: 'Y 1 to 63', tips: ['Iron is common anywhere below Y 64; around <b>Y 40</b> is good.'] },
    gold: { best: 20, range: 'Y 1 to 32 (badlands: up to 79)', tips: ['Dig between Y 5 and <b>Y 29</b>.', 'Badlands have extra gold up to Y 79.'] },
    copper: { best: 48, range: 'Y 0 to 96 (1.17)', tips: ['Copper was added in 1.17; dig at <b>Y 48</b>.'] },
    coal: { best: 45, range: 'Y 0 to 127', tips: ['Coal is at every level up to Y 127; around <b>Y 45</b> there is plenty of stone to dig through.', 'Look along cliffs and cave walls before you dig.'] },
    redstone: { best: 11, range: 'Y 1 to 15', tips: ['Dig at <b>Y 11</b>, just above the lava lakes at Y 10, where you can find diamonds too.'] },
    lapis: { best: 15, range: 'Y 0 to 30', tips: ['Dig at <b>Y 15</b>: lapis gets rarer the further you are from it.'] },
    emerald: { best: 16, range: 'Y 4 to 31, in mountain biomes only', tips: ['Emeralds only form in mountain (extreme hills) biomes, one block at a time.', 'Every level from Y 4 to 31 has the same amount, so <b>Y 16</b> is as good as any.', 'Villagers trade emeralds too.'] },
    debris: { best: 15, range: 'Y 8 to 119 in the Nether', tips: ['Dig at <b>Y 15</b> in the Nether.'] },
    quartz: { best: 15, range: 'Y 10 to 117 in the Nether', tips: ['Quartz is all through the Nether\'s netherrack: every level from Y 10 to 117 has the same amount.'] },
    nether_gold: { best: 15, range: 'Y 10 to 117 in the Nether', tips: ['Nether gold is all through the netherrack: every level from Y 10 to 117 has the same amount.', 'It drops gold nuggets (nine make a gold ingot).', 'Piglins that see you mine it get angry, even if you wear gold.'] },
  };
  function guideFor(w, k) { return (mcOf(w) >= D.mc['1.18'] ? GUIDE_NEW : GUIDE_OLD)[k]; }

  function openOre(k) {
    const w = cur(), o = ORES.find((x) => x.k === k);
    if (typeof findOre === 'function' && findOre(w, o)) return;
    const g = guideFor(w, k);
    showPanel('results', { title: `${o.icon} ${o.name}`, items: [], footer: guideHTML(w, o, g) });
  }
  function guideHTML(w, o, g) {
    if (k_unavailable(w, o)) return `<p class="muted">${o.name} isn't in Minecraft ${esc(verLabel(w))}.</p>`;
    const noSpots = w.ed === 'java' && mcOf(w) >= D.mc['1.18'] && o.dim === 0 && !o.spots;
    return `<div class="guide"><div class="gbest"><small>Best level to dig</small><b>Y ${fmt(g.best)}</b><span class="muted">Found ${esc(g.range)}</span></div>
      <ul>${g.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
      ${noSpots ? `<p class="muted small">Seed Scout can't point at exact ${esc(o.one || o.name.toLowerCase())} spots yet, only the best level.</p>` : ''}
      ${w.ed === 'bedrock' && o.k !== 'debris' ? '<p class="muted small">Bedrock places each ore with its own hidden random numbers, so no app can point at the exact blocks. These levels are the same in Java and Bedrock.</p>' : ''}</div>`;
  }
  const k_unavailable = (w, o) => o.k === 'copper' && mcOf(w) < D.mc['1.17'] || (o.k === 'debris' || o.k === 'nether_gold') && mcOf(w) < D.mc['1.16'];

  // ---------- search box ----------
  const q = $('#q'), sugg = $('#sugg');
  function suggestions(text) {
    const w = cur();
    const t = text.trim().toLowerCase();
    if (!w || !t) return [];
    const out = [];
    const m = t.match(/^(-?\d+)[\s,]+(-?\d+)(?:[\s,]+(-?\d+))?$/);
    if (m) {
      const [x, a, b] = [+m[1], +m[2], m[3] != null ? +m[3] : null];
      const X = x, Z = b == null ? a : b, Y = b == null ? null : a;
      out.push({ label: `🧭 Go to X ${fmt(X)}, Z ${fmt(Z)}`, run: () => { flyTo(X, Z, Math.min(view.bpp, 2)); select({ point: true, x: X, z: Z }); } });
      out.push({ label: `📍 Make X ${fmt(X)}${Y == null ? '' : `, Y ${fmt(Y)}`}, Z ${fmt(Z)} my spot`, run: () => {
        const p = mine(spotOf(w, view.dim)); p.x = X; p.z = Z; if (Y != null) p.y = Y; save(); showPanel('home'); flyTo(X, Z);
      } });
      return out;
    }
    for (const st of ST) {
      if (st.dim !== view.dim || !stAvailable(w, view.dim, st)) continue;
      if (st.name.toLowerCase().includes(t) || st.k.includes(t.replace(/\s+/g, '_')) || (t.length > 2 && t.endsWith('s') && st.name.toLowerCase().includes(t.slice(0, -1))))
        out.push({ label: `${st.icon} Nearest ${st.name.toLowerCase()}`, run: () => findNearest(st) });
    }
    if (view.dim === 0 && ('slime chunks'.includes(t) || t.startsWith('slime'))) out.push({ label: '🟩 Slime chunks', run: () => findSlime() });
    if (typeof cmdSuggest === 'function') {
      const cs = cmdSuggest(text);
      if (t.startsWith('/')) out.unshift(...cs); else out.push(...cs);
    }
    for (const o of ORES) {
      if (o.dim !== view.dim || k_unavailable(w, o)) continue;
      if (o.name.toLowerCase().includes(t) || (t.length > 2 && o.name.toLowerCase().startsWith(t.slice(0, 4))))
        out.push({ label: `${o.icon} ${o.name}`, run: () => openOre(o.k) });
    }
    for (const b of biomeList(view.dim)) {
      if (b.label.toLowerCase().includes(t)) out.push({ label: `🌳 Nearest ${b.label}`, run: () => findBiome(b.id) });
    }
    return out.slice(0, 8);
  }
  let suggList = [];
  q.addEventListener('input', () => {
    suggList = suggestions(q.value);
    sugg.innerHTML = suggList.map((s, i) => `<button data-i="${i}">${esc(s.label)}</button>`).join('') ||
      (q.value.trim() ? '<div class="muted pad">Try “village”, “diamonds”, a biome, or coordinates like 120 -340</div>' : '');
    sugg.hidden = !q.value.trim();
    $$('button', sugg).forEach((b) => { b.onclick = () => runSugg(+b.dataset.i); });
  });
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && suggList[0]) runSugg(0); });
  q.addEventListener('blur', () => setTimeout(() => { sugg.hidden = true; }, 200));
  function runSugg(i) {
    const s = suggList[i];
    q.value = ''; sugg.hidden = true; q.blur();
    if (s) s.run();
  }

  // ---------- sheets ----------
  const sheet = $('#sheet'), sheetBody = $('.sheet-body', sheet);
  function openSheet(html, onMount) {
    sheetBody.innerHTML = `<button class="close" aria-label="Close">✕</button>${html}`;
    sheet.hidden = false;
    $('.close', sheetBody).onclick = closeSheet;
    if (onMount) onMount();
  }
  function closeSheet() { sheet.hidden = true; sheetBody.innerHTML = ''; }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });

  // ---------- worlds ----------
  $('#btnWorld').onclick = () => (S.worlds.length ? worldList() : worldForm());
  function worldList() {
    openSheet(`<h2>Worlds</h2>
      <div class="wlist">${S.worlds.map((w) => `<div class="witem ${w.id === S.cur ? 'on' : ''}">
        <button class="wpick" data-id="${w.id}"><b>${esc(w.name)}</b><small>${w.ed === 'bedrock' ? 'Bedrock' : 'Java'} ${esc(verLabel(w))} · seed ${esc(w.seed)}</small></button>
        <button class="wedit" data-id="${w.id}" aria-label="Edit">✎</button></div>`).join('')}</div>
      <button class="btn wide" id="wAdd">+ Add a world</button>`, () => {
      $$('.wpick').forEach((b) => { b.onclick = () => { useWorld(b.dataset.id); closeSheet(); }; });
      $$('.wedit').forEach((b) => { b.onclick = () => worldForm(S.worlds.find((w) => w.id === b.dataset.id)); });
      $('#wAdd').onclick = () => worldForm();
    });
  }

  function worldForm(w) {
    const isNew = !w;
    const f = w ? { ...w } : { name: '', seed: '', ed: 'java', ver: '1.21.4' };
    const vers = () => (f.ed === 'bedrock' ? BEDROCK_VERS : JAVA_VERS);
    openSheet(`<h2>${isNew ? 'Add a world' : 'Edit world'}</h2>
      <label class="field">Name<input id="fName" value="${esc(f.name)}" placeholder="Our survival world" maxlength="40"></label>
      <label class="field">Seed<input id="fSeed" value="${esc(f.seed)}" placeholder="e.g. -4172144997902289642" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <p class="muted small" id="fSeedHint">Java: type <b>/seed</b> in chat. Bedrock: Settings → Game → Seed (or the world's settings).</p>
      <div class="field">Edition<div class="seg" id="fEd"><button data-v="java">Java (PC/Mac)</button><button data-v="bedrock">Bedrock (phone, tablet, console, Windows)</button></div></div>
      <label class="field">Version<select id="fVer"></select></label>
      <p class="muted small" id="fEdNote"></p>
      <div class="row"><button class="btn" id="fSave">${isNew ? 'Add world' : 'Save'}</button>
      ${isNew ? '' : '<button class="btn danger ghost" id="fDel">Delete</button>'}</div>`, () => {
      const fill = () => {
        $$('#fEd button').forEach((b) => b.classList.toggle('on', b.dataset.v === f.ed));
        if (!vers().some((v) => v[0] === f.ver)) f.ver = vers()[0][0];
        $('#fVer').innerHTML = vers().map((v) => `<option value="${v[0]}" ${v[0] === f.ver ? 'selected' : ''}>${esc(v[1])}${v === vers()[0] ? ' (newest)' : ''}</option>`).join('');
        $('#fEdNote').textContent = f.ed === 'bedrock'
          ? 'Bedrock: biomes match the game. Structure spots were checked against the real game for villages, temples, igloos, witch huts and trial chambers; the others follow the same rules.'
          : 'Java: biomes and structures use the same open-source world generator many seed maps use.';
      };
      fill();
      $$('#fEd button').forEach((b) => { b.onclick = () => { f.ed = b.dataset.v; fill(); }; });
      $('#fVer').onchange = (e) => { f.ver = e.target.value; };
      $('#fSeed').addEventListener('input', () => {
        const s = $('#fSeed').value.trim();
        $('#fSeedHint').innerHTML = s && isTextSeed(s)
          ? `Text seeds become the number <b>${parseSeed(s)}</b> (the way Java does it). If the game shows a different number, type that number instead.`
          : 'Java: type <b>/seed</b> in chat. Bedrock: Settings → Game → Seed (or the world’s settings).';
      });
      $('#fSave').onclick = () => {
        const seed = $('#fSeed').value.trim();
        if (!seed) { toast('Type the seed first'); $('#fSeed').focus(); return; }
        f.name = $('#fName').value.trim() || `Seed ${seed}`;
        f.seed = seed;
        if (isNew) {
          const nw = { id: Math.random().toString(36).slice(2, 10), name: f.name, seed, ed: f.ed, ver: f.ver, spot: {}, view: { dim: 0, x: 0, z: 0, bpp: 4 } };
          S.worlds.push(nw);
          save(); useWorld(nw.id);
        } else {
          Object.assign(w, { name: f.name, seed, ed: f.ed, ver: f.ver });
          save(); useWorld(w.id);
        }
        closeSheet();
      };
      const del = $('#fDel');
      if (del) del.onclick = () => {
        if (!confirm(`Delete “${w.name}”? Its saved spots go too.`)) return;
        S.worlds = S.worlds.filter((x) => x !== w);
        if (S.cur === w.id) S.cur = S.worlds[0] ? S.worlds[0].id : null;
        save(); closeSheet(); useWorld(S.cur);
      };
    });
  }

  async function useWorld(id) {
    S.cur = id; save();
    const w = cur();
    sel = null;
    tiles.clear(); stCache.clear(); slimeCache.clear(); queue = [];
    if (w) {
      const v = w.view || { dim: 0, x: 0, z: 0, bpp: 4 };
      Object.assign(view, { dim: v.dim, x: v.x, z: v.z, bpp: clampBpp(v.bpp || 4) });
      $('#worldName').textContent = w.name;
      $('#worldSub').textContent = `${w.ed === 'bedrock' ? 'Bedrock' : 'Java'} ${verLabel(w)} · seed ${w.seed}`;
      for (const dim of [0, -1, 1]) {
        const k = worldKey(w, dim);
        if (!avail[k]) avail[k] = await finder.call('avail', { world: worldMsg(w, dim) });
      }
    } else {
      $('#worldName').textContent = 'No world yet';
      $('#worldSub').textContent = 'Tap to add your seed';
    }
    setDimButtons();
    updateHlChip();
    showPanel('home');
    draw();
  }

  // ---------- dimensions ----------
  function setDimButtons() { $$('.dims button').forEach((b) => b.classList.toggle('on', +b.dataset.dim === view.dim)); }
  $$('.dims button').forEach((b) => {
    b.onclick = () => {
      const dim = +b.dataset.dim;
      if (dim === view.dim) return;
      const w = cur();
      // keep looking at the same place: Nether coordinates are 1/8 of the Overworld's
      let x = view.x, z = view.z, bpp = view.bpp;
      if (view.dim === 0 && dim === -1) { x /= 8; z /= 8; bpp = Math.max(MIN_BPP, bpp / 8); }
      else if (view.dim === -1 && dim === 0) { x *= 8; z *= 8; bpp = Math.min(MAX_BPP, bpp * 8); }
      else if (dim === 1) { x = 0; z = 0; bpp = 8; }
      else if (view.dim === 1) { const p = w && spotOf(w, dim); x = p && !p.unset ? p.x : 0; z = p && !p.unset ? p.z : 0; bpp = 4; }
      Object.assign(view, { dim, x, z, bpp });
      sel = null; queue = [];
      setDimButtons(); updateHlChip(); rememberView(); showPanel('home'); draw();
    };
  });

  // ---------- layers ----------
  $('#btnLayers').onclick = () => {
    const w = cur();
    if (!w) return;
    const types = ST.filter((st) => st.dim === view.dim && stAvailable(w, view.dim, st));
    openSheet(`<h2>On the map</h2>
      <div class="layers">${types.map((st) => `<label class="lrow"><span class="ti" style="background:${st.col}">${st.icon}</span><span>${esc(st.name)}${st.maxBpp ? '<small>shows up when zoomed in</small>' : ''}</span><input type="checkbox" data-k="${st.k}" ${S.layers[st.k] ? 'checked' : ''}></label>`).join('')}
      ${view.dim === 0 ? `<label class="lrow"><span class="ti" style="background:#4caf50">🟩</span><span>Slime chunks<small>shows up when zoomed in</small></span><input type="checkbox" id="lSlime" ${S.slime ? 'checked' : ''}></label>` : ''}
      ${typeof oreLayerRow === 'function' ? oreLayerRow(w) : ''}
      <label class="lrow"><span class="ti" style="background:#333">#</span><span>Grid and coordinates</span><input type="checkbox" id="lGrid" ${S.grid ? 'checked' : ''}></label></div>
      <p class="muted small">${esc(NOT_FINDABLE)}</p>`, () => {
      $$('.layers input[data-k]').forEach((c) => { c.onchange = () => { S.layers[c.dataset.k] = c.checked; save(); draw(); }; });
      const sl = $('#lSlime'); if (sl) sl.onchange = () => { S.slime = sl.checked; save(); draw(); if (S.slime && view.bpp > 2) toast('Zoom in to see slime chunks'); };
      $('#lGrid').onchange = (e) => { S.grid = e.target.checked; save(); draw(); };
      if (typeof oreLayerMount === 'function') oreLayerMount(w);
    });
  };

  // ---------- help ----------
  $('#btnHelp').onclick = () => openSheet(`<h2>How to use Seed Scout</h2>
    <ol class="steps">
      <li><b>Add your world:</b> tap the world name at the top and type the seed. Pick Java or Bedrock and your version.</li>
      <li><b>Type your spot:</b> the X Y Z from the game, in the panel at the bottom. Java: press F3 (or fn+F3). Bedrock: turn on <i>Show coordinates</i> in the world settings.</li>
      <li><b>Find:</b> tap a structure, like Village. Seed Scout lists the nearest ones with their X Y Z, how far, and which way. The <b>Biomes</b> and <b>Ores</b> tabs work the same way.</li>
      <li><b>Slime chunks:</b> in the Structures tab. Seed Scout lists the nearest ones and the best spots for a slime farm, and shows them all in green on the map.</li>
      <li><b>Negative numbers:</b> the iPhone number pad has no minus key, so tap <b>+/−</b> next to X, Y or Z.</li>
      <li><b>Commands:</b> tap <b>/</b> at the top for every Minecraft command: what it does, how to spell it, and examples to copy. It can read them out loud too.</li>
      <li><b>Explore the map:</b> drag to move, pinch to zoom, tap anything for details. Use the search box for a structure, a biome, an ore, or coordinates.</li>
    </ol>
    <h3>Which way is which?</h3>
    <p>North is −Z, south is +Z, east is +X and west is −X. The sun rises in the east.</p>
    <h3>How exact is it?</h3>
    <ul>
      <li>Structures are where the game puts them. A few spots on biome borders can fail in the game.</li>
      <li>Y heights are estimates (marked ≈). Structures underground show their usual depth.</li>
      <li>Biomes are checked every 16 blocks, so the edges of a biome can be a few blocks off, and very small patches can be missed. Cave biomes (lush caves, dripstone caves, deep dark) are underground, and Seed Scout gives the depth.</li>
      <li>Bedrock: villages, temples, igloos, witch huts and trial chambers have been checked against the real game. The Nether and End follow the same rules but haven't been checked yet.</li>
      <li>Ores (Java 1.18 and newer): ore spots and big iron and copper veins are worked out from the seed, but <b>haven't been checked in the game yet</b>. Dig at one spot first. Bedrock hides where ores go, so it gets the best levels to dig instead.</li>
      <li>Newest versions: Seed Scout uses the 1.21.4 rules for newer updates. If an update changes how worlds are made, some answers may be off.</li>
    </ul>
    <h3>Nether portals</h3>
    <p>One block in the Nether is 8 in the Overworld. Your spot's matching Nether (or Overworld) X and Z are shown under it, so portals line up.</p>
    <p class="muted small">Seed Scout runs entirely on your phone. It's free, needs no account and sends your seeds nowhere. It works offline after the first visit.</p>
    <p class="muted small">Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. World generation by cubiomes (MIT licence, Cubitect).</p>`);

  // ---------- start ----------
  resize();
  requestAnimationFrame(frame);
  useWorld(S.cur);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  // exposed for the ore module and tests
  window.SeedScout = { cur, view, mcOf, D, ST, ORES, worldMsg, finder, tileEngines, draw, showPanel, select, spotOf, fmt, esc, toWorld, toScreen,
    get ctx() { return ctx; }, get DPR() { return DPR; }, get W() { return W; }, get H() { return H; }, guideFor, guideHTML, panelState: () => panelState, renderResults, S, save, toast, copyText,
    addHit: (h) => hits.push(h), midY: () => midY(), get sel() { return sel; } };
})();
