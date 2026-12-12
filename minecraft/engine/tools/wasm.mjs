// Same as native.c, but runs ../../engine.wasm in Node.
import { readFileSync } from 'node:fs';
const wasm = readFileSync(new URL('../../engine.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(wasm, { env: { sin: Math.sin, cos: Math.cos, tan: Math.tan, atan: Math.atan, atan2: Math.atan2, exp: Math.exp, log: Math.log, pow: Math.pow } });
const e = instance.exports;
const [mc, seedS, dim, be, type, a, b, c, d] = process.argv.slice(2);
const seed = BigInt.asUintN(64, BigInt(seedS));
e.sm_init(+mc, Number(seed & 0xffffffffn), Number(seed >> 32n), +dim, +be);
const max = 100000, out = e.sm_malloc(16 * max);
const I = () => new Int32Array(e.memory.buffer);
if (+type === 100) { const n = e.sm_strongholds(out, 128); const v = I(); for (let i = 0; i < n; i++) console.log(`${v[out/4+2*i]},${v[out/4+2*i+1]}`); }
else if (+type === 101) { e.sm_spawn(out); const v = I(); console.log(`${v[out/4]},${v[out/4+1]}`); }
else if (+type === 200) { const w = 64, h = 64; e.sm_biomes(+a, +b, +c, w, h, out); const v = I(); let s = 0n; for (let i = 0; i < w*h; i++) s = BigInt.asIntN(64, s * 31n + BigInt(v[out/4+i])); console.log(`${s} ${v[out/4]} ${v[out/4+w*h-1]}`); }
else if (+type === 201) { console.log(e.sm_height(+a, +b)); }
else { const n = e.sm_structures(+type, +a, +b, +c, +d, out, max); const v = I(); for (let i = 0; i < n; i++) console.log(`${v[out/4+4*i]},${v[out/4+4*i+1]},${v[out/4+4*i+2]},${v[out/4+4*i+3]}`); }
