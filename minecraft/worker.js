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

// hl: a biome id to show on its own (the others are greyed out), or -1.
// y: the height in blocks to read biomes at (cave biomes), or null for the surface.
function tile({ scale, tx, tz, size, dim, hl = -1, y = null }) {
  const n = size * size;
  const paint = (id) => {
    const c = id >= 0 && id < 256 ? palette[id] : 0xff000000;
    return hl < 0 || id === hl ? c : grey(c);
  };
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
        out[k] = shade(paint(ids[bj * bw + bi] & 255), hs[k]);
      }
    }
    return out;
  }
  if (y == null) E.sm_biomes(scale, tx * size, tz * size, size, size, p);
  else E.sm_biomes_y(scale, tx * size, tz * size, size, size, scale === 1 ? y : Math.floor(y / 4), p);
  const ids = I32();
  const o = p / 4;
  for (let k = 0; k < n; k++) out[k] = paint(ids[o + k]);
  return out;
}

// A dark grey with a hint of the biome's colour, for "show only this biome".
function grey(c) {
  const r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
  const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const m = (v) => Math.round(22 + 0.18 * l + 0.06 * v);
  return (0xff << 24 | m(b) << 16 | m(g) << 8 | m(r)) >>> 0;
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

// Biomes on a 1:16 grid (one cell = 16 x 16 blocks), read lazily in blocks of
// 32 x 32 cells. y is the height in blocks for cave biomes, or null for the surface.
function biomeGrid(biome, y) {
  const B = 32, blocks = new Map();
  const y4 = y == null ? null : Math.floor(y / 4);
  return function at(i, j) {
    const bi = Math.floor(i / B), bj = Math.floor(j / B), key = bi + ',' + bj;
    let b = blocks.get(key);
    if (!b) {
      const p = buf(B * B * 4);
      if (y4 == null) E.sm_biomes(16, bi * B, bj * B, B, B, p);
      else E.sm_biomes_y(16, bi * B, bj * B, B, B, y4, p);
      const v = I32(), o = p / 4;
      b = new Uint8Array(B * B);
      for (let k = 0; k < B * B; k++) b[k] = v[o + k] === biome ? 1 : 0;
      blocks.set(key, b);
    }
    return b[(j - bj * B) * B + (i - bi * B)];
  };
}

// Nearest separate patches of a biome around (x, z): rings of 512-block
// squares outwards, then each patch is filled in to see how big it is.
// Returns [{ x, z, d, y, y0, y1, cells, big }] nearest first.
function findBiome({ biome, x, z, y = null, maxR = 16000, count = 5 }, progress) {
  const at = biomeGrid(biome, y);
  const S = 16, B = 32 * S;
  const cx = Math.floor(x / B), cz = Math.floor(z / B);
  const hits = [];
  let reach = 0, first = Infinity;
  for (let r = 0; ; r++) {
    for (let bj = cz - r; bj <= cz + r; bj++) for (let bi = cx - r; bi <= cx + r; bi++) {
      if (Math.max(Math.abs(bi - cx), Math.abs(bj - cz)) !== r) continue;
      for (let j = bj * 32; j < bj * 32 + 32; j++) for (let i = bi * 32; i < bi * 32 + 32; i++) {
        if (!at(i, j)) continue;
        const d = Math.hypot(i * S + 8 - x, j * S + 8 - z);
        hits.push([i, j, d]);
        if (d < first) first = d;
      }
    }
    // nothing outside the scanned square is nearer than this
    reach = Math.min(x - (cx - r) * B, (cx + r + 1) * B - x, z - (cz - r) * B, (cz + r + 1) * B - z);
    // once the nearest is found, look a little further for a few more patches
    const want = first === Infinity ? maxR : first + Math.max(1024, Math.min(2048, first / 4));
    if (reach >= Math.min(want, maxR)) break;
    if (progress) progress(Math.round(reach));
  }
  hits.sort((a, b) => a[2] - b[2]);
  // fill in each patch (8 neighbours), within the scanned square plus a margin
  const lim = { i0: (cx - Math.ceil(reach / B) - 2) * 32, i1: (cx + Math.ceil(reach / B) + 3) * 32,
    j0: (cz - Math.ceil(reach / B) - 2) * 32, j1: (cz + Math.ceil(reach / B) + 3) * 32 };
  const seen = new Set(), patches = [], tiny = [];
  const MAXCELLS = 20000;
  for (const h of hits) {
    if (h[2] > reach) break;
    const k0 = h[0] + ',' + h[1];
    if (seen.has(k0)) continue;
    let cells = 0, big = false, best = h;
    const stack = [[h[0], h[1]]];
    seen.add(k0);
    while (stack.length) {
      const [i, j] = stack.pop();
      cells++;
      const d = Math.hypot(i * S + 8 - x, j * S + 8 - z);
      if (d < best[2]) best = [i, j, d];
      if (cells >= MAXCELLS) { big = true; break; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ni = i + di, nj = j + dj, nk = ni + ',' + nj;
        if (seen.has(nk)) continue;
        if (ni < lim.i0 || ni >= lim.i1 || nj < lim.j0 || nj >= lim.j1) { big = true; continue; }
        if (!at(ni, nj)) continue;
        seen.add(nk);
        stack.push([ni, nj]);
      }
    }
    // pieces of one patch can be cut apart on the grid: skip ones right next to a patch already listed
    if ([...patches, ...tiny].some((p) => Math.hypot(p.ci - best[0], p.cj - best[1]) * S < 320)) continue;
    // a patch seen at one grid point only may be a sliver: list it only if nothing bigger is found
    (cells < 2 ? tiny : patches).push({ ci: best[0], cj: best[1], d: best[2], cells, big });
    if (patches.length >= count) break;
  }
  const list = patches.length ? patches : tiny.slice(0, count);
  return list.map((p) => {
    const spot = refine(biome, y, p.ci * S + 8, p.cj * S + 8, x, z);
    const out = { x: spot[0], z: spot[1], d: Math.round(Math.hypot(spot[0] - x, spot[1] - z)), cells: p.cells, big: p.big };
    const top = E.sm_height(spot[0], spot[1]);
    out.top = top === -9999 ? null : top;
    if (y == null) out.y = out.top;
    else {
      // the heights this cave biome spans right here
      let y0 = null, y1 = null;
      const hi = Math.min(320, out.top == null ? 120 : out.top);
      for (let yy = -64; yy <= hi; yy += 4) {
        if (E.sm_biome3d(spot[0], yy, spot[1]) !== biome) continue;
        if (y0 == null) y0 = yy;
        y1 = yy + 3;
      }
      out.y0 = y0; out.y1 = y1 == null ? null : Math.min(y1, hi);
      out.y = y1 == null ? y : out.y1;
    }
    return out;
  });
}

// The point of the biome nearest to (x, z) close to (px, pz), at 1:4.
function refine(biome, y, px, pz, x, z) {
  const fx = Math.floor(px / 4) - 6, fz = Math.floor(pz / 4) - 6;
  const p = buf(13 * 13 * 4);
  if (y == null) E.sm_biomes(4, fx, fz, 13, 13, p);
  else E.sm_biomes_y(4, fx, fz, 13, 13, Math.floor(y / 4), p);
  const v = I32(), o = p / 4;
  let fine = null;
  for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) {
    if (v[o + j * 13 + i] !== biome) continue;
    const ax = (fx + i) * 4 + 2, az = (fz + j) * 4 + 2, d = Math.hypot(ax - x, az - z);
    if (!fine || d < fine[2]) fine = [ax, az, d];
  }
  return fine || [px, pz];
}

function slime({ cx0, cz0, w, h }) {
  const p = buf(w * h);
  if (E.sm_slime(cx0, cz0, w, h, p) < 0) return null;
  return U8().slice(p, p + w * h);
}

// Slime chunks near (x, z): the nearest ones, and the best spots for a farm
// (the most slime chunks whose middle is within `radius` blocks: mobs spawn up
// to 128 blocks from the player in Java, 44 in Bedrock). Looks `reach` blocks out.
function slimeFind({ x, z, n = 5, farms = 3, reach = 1024, radius = 128 }) {
  const pcx = Math.floor(x / 16), pcz = Math.floor(z / 16);
  const A = Math.ceil(reach / 16), R = Math.ceil(radius / 16) + 1;
  const N = 2 * (A + R) + 1, cx0 = pcx - A - R, cz0 = pcz - A - R;
  const p = buf(N * N);
  if (E.sm_slime(cx0, cz0, N, N, p) < 0) return null;
  const g = U8().slice(p, p + N * N);
  const at = (cx, cz) => g[(cz - cz0) * N + (cx - cx0)];
  const near = [];
  for (let cz = pcz - A; cz <= pcz + A; cz++) for (let cx = pcx - A; cx <= pcx + A; cx++) {
    if (at(cx, cz)) near.push([cx, cz, Math.round(Math.hypot(cx * 16 + 8 - x, cz * 16 + 8 - z))]);
  }
  near.sort((a, b) => a[2] - b[2]);
  // farm spots: every chunk corner and middle (an 8-block grid)
  const r2 = radius * radius, cand = [];
  const qx0 = (pcx - A) * 2, qx1 = (pcx + A) * 2 + 1, qz0 = (pcz - A) * 2, qz1 = (pcz + A) * 2 + 1;
  for (let qz = qz0; qz <= qz1; qz++) for (let qx = qx0; qx <= qx1; qx++) {
    const px = qx * 8, pz = qz * 8;
    if (Math.hypot(px - x, pz - z) > reach) continue;
    const ccx = Math.floor(px / 16), ccz = Math.floor(pz / 16);
    let cnt = 0;
    for (let dz = -R; dz <= R; dz++) {
      const mz = (ccz + dz) * 16 + 8 - pz;
      for (let dx = -R; dx <= R; dx++) {
        const mx = (ccx + dx) * 16 + 8 - px;
        if (mx * mx + mz * mz <= r2 && at(ccx + dx, ccz + dz)) cnt++;
      }
    }
    cand.push([px, pz, cnt, Math.round(Math.hypot(px - x, pz - z))]);
  }
  cand.sort((a, b) => b[2] - a[2] || a[3] - b[3]);
  const best = [];
  for (const c of cand) {
    if (best.some((b) => Math.hypot(b[0] - c[0], b[1] - c[1]) < Math.max(160, radius * 2))) continue;
    best.push(c);
    if (best.length >= farms) break;
  }
  // what an ordinary spot gets: a tenth of the chunks in range
  const usual = Math.round(Math.PI * r2 / 256 / 10);
  return { near: near.slice(0, n), farms: best, usual };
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

const ORE_KIND = { diamond: 1, gold: 2, iron: 3, copper: 4, coal: 5, redstone: 6, lapis: 7 };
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
  if (!oreReady() || !ORE_KIND[kind]) return null;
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
  if (!oreReady() || !ORE_KIND[kind]) return null;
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

const OPS = { avail, tile, structs, nearest, biomeAt, heights, findBiome, slime, slimeFind, oreArea, oreNearest };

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
