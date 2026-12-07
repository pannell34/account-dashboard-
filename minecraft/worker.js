// Seed Scout engine worker: runs engine.wasm off the main thread.
// Messages in:  { id, op, world, ...args }   world = { mc, lo, hi, dim, be }
// Messages out: { id, ok, result } or { id, ok: false, error }, plus { id, progress } for long jobs.
'use strict';

let E = null;          // wasm exports
let scratch = 0;       // scratch buffer pointer
let scratchSize = 0;   // in bytes
let worldKey = '';
let world = null;
let cache = {};        // per-world results (strongholds, spawn)
let palette = null;    // Uint32Array(256) of ABGR colors
let voidColor = 0xff1a1420;

const ready = (async () => {
  const env = { sin: Math.sin, cos: Math.cos, tan: Math.tan, atan: Math.atan, atan2: Math.atan2, exp: Math.exp, log: Math.log, pow: Math.pow };
  const res = await fetch('engine.wasm', { cache: 'no-cache' });
  const bytes = await res.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, { env });
  E = instance.exports;
})();

function buf(bytes) {
  if (bytes > scratchSize) {
    if (scratch) E.sm_free(scratch);
    scratchSize = Math.max(bytes, 1 << 20);
    scratch = E.sm_malloc(scratchSize);
    if (!scratch) throw new Error('out of memory');
  }
  return scratch;
}
const I32 = () => new Int32Array(E.memory.buffer);
const F32 = () => new Float32Array(E.memory.buffer);
const U8 = () => new Uint8Array(E.memory.buffer);

function setWorld(w) {
  const key = `${w.mc}:${w.lo}:${w.hi}:${w.dim}:${w.be}`;
  if (key === worldKey) return;
  E.sm_init(w.mc, w.lo >>> 0, w.hi >>> 0, w.dim, w.be ? 1 : 0);
  worldKey = key;
  world = w;
  cache = {};
}

// ---------- biome tiles ----------

function tile({ scale, tx, tz, size, dim }) {
  const n = size * size;
  const p = buf(n * 4 * 2);
  const out = new Uint32Array(n);
  if (dim === 1 && scale <= 8) {
    // The End up close: islands from the terrain height, coloured by biome.
    const err = E.sm_end_heights(scale, tx * size, tz * size, size, size, p);
    const hs = F32().slice(p / 4, p / 4 + n);
    // End biomes only change every chunk, so 1:16 is enough for colour
    const f = scale / 16;
    const bx0 = Math.floor(tx * size * f), bz0 = Math.floor(tz * size * f);
    const bw = Math.ceil(size * f) + 1;
    const p2 = buf(bw * bw * 4 * 4);
    E.sm_biomes(16, bx0, bz0, bw, bw, p2);
    const ids = I32().slice(p2 / 4, p2 / 4 + bw * bw);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const k = j * size + i;
        if (err || !(hs[k] > 0)) { out[k] = voidColor; continue; }
        const bi = Math.min(bw - 1, Math.floor((tx * size + i) * f) - bx0);
        const bj = Math.min(bw - 1, Math.floor((tz * size + j) * f) - bz0);
        out[k] = shade(palette[ids[bj * bw + bi] & 255], hs[k]);
      }
    }
    return out;
  }
  E.sm_biomes(scale, tx * size, tz * size, size, size, p);
  const ids = I32();
  const o = p / 4;
  for (let k = 0; k < n; k++) {
    const id = ids[o + k];
    out[k] = id >= 0 && id < 256 ? palette[id] : 0xff000000;
  }
  return out;
}

// Slightly lighter on high End islands, so their shape reads.
function shade(c, h) {
  const t = Math.max(-0.15, Math.min(0.15, (h - 60) / 200));
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + t))));
  return (0xff << 24 | ch(c >> 16 & 255) << 16 | ch(c >> 8 & 255) << 8 | ch(c & 255)) >>> 0;
}

// ---------- structures ----------

function structs({ type, x0, z0, x1, z1, max = 4000 }) {
  if (type === 100) return strongholds().filter((s) => s[0] >= x0 && s[0] <= x1 && s[1] >= z0 && s[1] <= z1);
  if (type === 101) { const s = spawn(); return s && s[0] >= x0 && s[0] <= x1 && s[1] >= z0 && s[1] <= z1 ? [s] : []; }
  const p = buf(max * 16);
  const n = E.sm_structures(type, x0, z0, x1, z1, p, max);
  if (n < 0) return null; // not in this world
  const v = I32(), o = p / 4, res = [];
  for (let i = 0; i < n; i++) res.push([v[o + 4 * i], v[o + 4 * i + 1], v[o + 4 * i + 2], v[o + 4 * i + 3]]);
  return res;
}

function strongholds() {
  if (cache.sh) return cache.sh;
  const p = buf(128 * 8);
  const n = E.sm_strongholds(p, 128);
  const v = I32(), o = p / 4, res = [];
  for (let i = 0; i < n; i++) res.push([v[o + 2 * i], v[o + 2 * i + 1], -1, 0]);
  return (cache.sh = res);
}

function spawn() {
  if ('spawn' in cache) return cache.spawn;
  const p = buf(8);
  cache.spawn = E.sm_spawn(p) ? [I32()[p / 4], I32()[p / 4 + 1], -1, 0] : null;
  return cache.spawn;
}

// Nearest `count` structures of a type to (x, z): search a growing square,
// keeping only results inside the circle that square guarantees.
function nearest({ type, x, z, count = 5, maxR = 30000 }, progress) {
  if (type === 100 || type === 101) {
    const all = type === 100 ? strongholds() : (spawn() ? [spawn()] : []);
    if (type === 100 && !all.length) return null;
    return all.map((s) => [...s, Math.hypot(s[0] - x, s[1] - z)]).sort((a, b) => a[4] - b[4]).slice(0, count);
  }
  const region = E.sm_region_size(type);
  if (!region) return null;
  let r = Math.max(512, region * 2);
  for (;;) {
    const found = structs({ type, x0: x - r, z0: z - r, x1: x + r, z1: z + r, max: 20000 });
    if (found === null) return null;
    const sure = found.map((s) => [...s, Math.hypot(s[0] - x, s[1] - z)])
      .filter((s) => s[4] <= r).sort((a, b) => a[4] - b[4]);
    if (sure.length >= count || r >= maxR) return sure.slice(0, count);
    r = Math.min(maxR, r * 2);
    progress && progress(r);
  }
}

// ---------- biomes ----------

function biomeAt({ x, z, dim }) {
  const id = E.sm_biome_at(x, z);
  const y = E.sm_height(x, z);
  return { id, y: y === -9999 ? null : y };
}

function heights({ pts }) {
  return pts.map(([x, z]) => { const y = E.sm_height(x, z); return y === -9999 ? null : y; });
}

// Nearest spot of a biome: scan square rings at 1:16 (1:4 when close by).
function findBiome({ biome, x, z, maxR = 16000 }, progress) {
  const s = 16, step = 1024;
  let best = null;
  const scan = (bx, bz, w, h) => {
    if (w <= 0 || h <= 0) return;
    const p = buf(w * h * 4);
    E.sm_biomes(s, bx, bz, w, h, p);
    const v = I32(), o = p / 4;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if (v[o + j * w + i] !== biome) continue;
      const cx = (bx + i) * s + s / 2, cz = (bz + j) * s + s / 2;
      const d = Math.hypot(cx - x, cz - z);
      if (!best || d < best[2]) best = [cx, cz, d];
    }
  };
  const c = (v) => Math.floor(v / s);
  let r0 = 0;
  for (let r = step; r <= maxR; r += step) {
    // the square ring between r0 and r, as four strips (in 1:16 cells)
    const ax0 = c(x - r), ax1 = c(x + r), az0 = c(z - r), az1 = c(z + r);
    if (r0 === 0) scan(ax0, az0, ax1 - ax0 + 1, az1 - az0 + 1);
    else {
      const ix0 = c(x - r0), ix1 = c(x + r0), iz0 = c(z - r0), iz1 = c(z + r0);
      scan(ax0, az0, ax1 - ax0 + 1, iz0 - az0);             // top
      scan(ax0, iz1 + 1, ax1 - ax0 + 1, az1 - iz1);         // bottom
      scan(ax0, iz0, ix0 - ax0, iz1 - iz0 + 1);             // left
      scan(ix1 + 1, iz0, ax1 - ix1, iz1 - iz0 + 1);         // right
    }
    r0 = r;
    if (best && best[2] <= r - s) break;
    progress && progress(r);
  }
  if (!best) return null;
  // refine at 1:4 around the hit so the spot is inside the biome
  const fx = Math.floor(best[0] / 4) - 6, fz = Math.floor(best[1] / 4) - 6;
  const p = buf(13 * 13 * 4);
  E.sm_biomes(4, fx, fz, 13, 13, p);
  const v = I32(), o = p / 4;
  let fine = null;
  for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) {
    if (v[o + j * 13 + i] !== biome) continue;
    const cx = (fx + i) * 4 + 2, cz = (fz + j) * 4 + 2, d = Math.hypot(cx - x, cz - z);
    if (!fine || d < fine[2]) fine = [cx, cz, d];
  }
  const res = fine || best;
  const y = E.sm_height(res[0], res[1]);
  return { x: res[0], z: res[1], d: res[2], y: y === -9999 ? null : y };
}

function slime({ cx0, cz0, w, h }) {
  const p = buf(w * h);
  if (E.sm_slime(cx0, cz0, w, h, p) < 0) return null;
  return U8().slice(p, p + w * h);
}

// Which structure kinds exist in this world (edition, version, dimension),
// with their region size in blocks.
function avail() {
  const res = {};
  for (let id = 1; id <= 24; id++) {
    if (id === 21 || id === 22) continue; // End gateways and islands aren't shown
    const r = E.sm_region_size(id);
    if (r > 0) res[id] = r;
  }
  if (!world.be && world.dim === 0) { res[100] = 1; res[101] = 1; }
  return res;
}

// ---------- ores (Java 1.18+, predictions: see engine/ores.c) ----------

const ORE_KIND = { diamond: 1, gold: 2, iron: 3, copper: 4 };
let oreKey = '', oreOk = false;
function oreReady() {
  if (oreKey !== worldKey) {
    oreOk = world.dim === 0 && !world.be && E.sm_ore_init(world.mc, world.lo >>> 0, world.hi >>> 0) === 1;
    oreKey = worldKey;
  }
  return oreOk;
}

// Spots in one chunk as rows of [x, y, z, src, blocks].
function oreChunk(kind, cx, cz) {
  const max = 3000;
  const p = buf(max * 20);
  const n = E.sm_ore_chunk(kind, cx, cz, p, max);
  return n > 0 ? I32().slice(p / 4, p / 4 + n * 5) : null;
}

// For the map: every spot in a block of chunks.
function oreArea({ kind, cx0, cz0, w, h }) {
  if (!oreReady()) return null;
  const k = ORE_KIND[kind], blobs = [], veins = [];
  for (let cz = cz0; cz < cz0 + h; cz++) for (let cx = cx0; cx < cx0 + w; cx++) {
    const a = oreChunk(k, cx, cz);
    if (!a) continue;
    for (let i = 0; i < a.length; i += 5) {
      if (a[i + 3] < 20) blobs.push(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4]);
      else veins.push(a[i], a[i + 2], a[i + 1], a[i + 3]);
    }
  }
  return { blobs: new Int32Array(blobs), veins: new Int32Array(veins) };
}

// Nearest spots to (x, y, z): blobs, and big veins (one per vein, at its
// block nearest to you). Searches chunk rings outwards.
function oreNearest({ kind, x, y, z, nBlobs = 5, nVeins = 3, blobR = 400, veinR = 1200 }, progress) {
  if (!oreReady()) return null;
  const k = ORE_KIND[kind], hasVeins = k === 3 || k === 4;
  const pcx = Math.floor(x / 16), pcz = Math.floor(z / 16);
  const blobs = [], veins = [];
  const dist = (a, b, c) => Math.hypot(a - x, b - y, c - z);
  const pickVeins = () => {
    // one entry per vein: skip pieces close to a nearer one already picked
    const out = [];
    for (const v of veins.slice().sort((a, b) => a[5] - b[5])) {
      if (out.some((o) => Math.hypot(o[0] - v[0], o[2] - v[2]) < 48)) continue;
      out.push(v);
      if (out.length >= nVeins) break;
    }
    return out;
  };
  let lastTick = 0;
  for (let r = 0; ; r++) {
    for (let cz = pcz - r; cz <= pcz + r; cz++) {
      for (let cx = pcx - r; cx <= pcx + r; cx++) {
        if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) !== r) continue;
        const a = oreChunk(k, cx, cz);
        if (!a) continue;
        let cnt = 0, raw = 0, best = null, y0 = 999, y1 = -999;
        for (let i = 0; i < a.length; i += 5) {
          const d = dist(a[i], a[i + 1], a[i + 2]);
          if (a[i + 3] < 20) { blobs.push([a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], d]); continue; }
          cnt++;
          if (a[i + 3] === 21) raw++;
          y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]);
          if (!best || d < best[5]) best = [a[i], a[i + 1], a[i + 2], 20, 0, d];
        }
        // a few stray blocks aren't worth the trip
        if (best && cnt >= 8) { best[4] = cnt; best.push(raw, y0, y1); veins.push(best); }
      }
    }
    const reach = r * 16; // nothing unseen is closer than this
    blobs.sort((a, b) => a[5] - b[5]);
    const blobsDone = blobs.length >= nBlobs ? blobs[nBlobs - 1][5] <= reach : reach >= blobR;
    let veinsDone = !hasVeins;
    if (hasVeins) {
      const v = pickVeins();
      veinsDone = (v.length >= nVeins && v[v.length - 1][5] <= reach) || reach >= veinR;
    }
    if (blobsDone && veinsDone) break;
    if (progress && reach - lastTick >= 128) { lastTick = reach; progress(reach); }
  }
  return { blobs: blobs.slice(0, nBlobs), veins: hasVeins ? pickVeins() : [] };
}

// ---------- dispatch ----------

const OPS = { avail, tile, structs, nearest, biomeAt, heights, findBiome, slime, oreArea, oreNearest };

self.onmessage = async (ev) => {
  const m = ev.data;
  if (m.op === 'palette') { palette = new Uint32Array(m.colors); voidColor = m.voidColor >>> 0; return; }
  try {
    await ready;
    if (m.world) setWorld(m.world);
    const progress = (v) => self.postMessage({ id: m.id, progress: v });
    const result = OPS[m.op](m, progress);
    if (result instanceof Uint32Array) self.postMessage({ id: m.id, ok: true, result }, [result.buffer]);
    else self.postMessage({ id: m.id, ok: true, result });
  } catch (err) {
    worldKey = ''; // re-initialise after a crash
    self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err) });
  }
};
