// Checks the Commands page (commands-data.js) so kids don't copy a typo.
//
//   node minecraft/tools/check-commands.mjs <path to minecraft-data's data folder>
//
// minecraft-data (MIT, PrismarineJS, on npm) has each Java version's real
// command tree and its item, block, mob, effect, sound and particle names.
// This script:
//  - lines up every example with one of its "how to type it" patterns,
//    and makes sure every part of a pattern has help text;
//  - parses every Java example against Java 26.1's command tree, and the
//    "Java 1.21.6 and older" spellings against 1.21.6's;
//  - checks names (items, blocks, mobs, effects...) against those versions'
//    lists, and Bedrock examples' names against Bedrock's lists.
// It prints problems and exits with 1 if there are any.
import fs from 'fs';
import path from 'path';
import vm from 'vm';

const DATA = process.argv[2];
if (!DATA) { console.error('usage: node check-commands.mjs <minecraft-data/data>'); process.exit(2); }
const here = path.dirname(new URL(import.meta.url).pathname);
const win = {};
for (const f of ['commands-data.js', 'commands.js']) vm.runInNewContext(fs.readFileSync(path.join(here, '..', f), 'utf8'), { window: win });
const C = win.SS_CMDS, { tokens, parsePat, fit, get, helpFor } = win.SS_CMD_TOOLS;
const load = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), 'utf8'));

const problems = [], notes = [];
const bad = (m) => problems.push(m);

// ---------- names ----------
const snake = (s) => s.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
function javaNames(v) {
  const n = (f, k = 'name') => new Set(load(`pc/${v}/${f}.json`).map((x) => x[k]));
  return {
    items: n('items'), blocks: n('blocks'), entities: n('entities'), particles: n('particles'), sounds: n('sounds'),
    biomes: n('biomes'), enchantments: n('enchantments'), attributes: new Set([...n('attributes', 'resource')].map((x) => x.replace(/^minecraft:/, ''))),
    effects: new Set(load(`pc/${v}/effects.json`).map((x) => snake(x.name))),
  };
}
const J = { '26.1': javaNames('26.1') };
const B = {
  items: new Set(load('bedrock/1.26.60/items.json').map((x) => x.name)),
  blocks: new Set(load('bedrock/1.26.60/blocks.json').map((x) => x.name)),
  entities: new Set(load('bedrock/1.21.80/entities.json').map((x) => x.name)),
  biomes: new Set(load('bedrock/1.21.60/biomes.json').map((x) => x.name)),
  enchantments: new Set(load('bedrock/1.19.1/enchantments.json').map((x) => x.name)),
  effects: J['26.1'].effects,
};
const bare = (s) => s.replace(/^minecraft:/, '').replace(/[[{].*$/, '');
const COLORS = new Set('black dark_blue dark_green dark_aqua dark_red dark_purple gold gray dark_gray blue green aqua red light_purple yellow white reset'.split(' '));
const MODES = new Set(['survival', 'creative', 'adventure', 'spectator']);
// mob types inside selectors, like @e[type=zombie]
function selectorTypes(t, list, where) {
  for (const m of t.matchAll(/type=!?([a-z0-9_:]+)/g)) if (!list.has(bare(m[1]))) bad(`${where}: no mob called "${m[1]}"`);
}

// ---------- Java: walk the real command tree ----------
const trees = { '26.1': load('pc/26.1/commands.json'), '1.21.6': load('pc/1.21.6/commands.json') };
const NUM = /^-?(\d+\.?\d*|\.\d+)$/;
const COORD = /^([~^](-?(\d+\.?\d*|\.\d+))?|-?(\d+\.?\d*|\.\d+))$/;
const ID = /^#?[a-z0-9_.-]+(:[a-z0-9_./-]+)?(\[.*\]|\{.*\})*$/;
function argSpans(p, toks, i) {
  const par = (p.parser || '').replace(/^(minecraft|brigadier):/, ''), mod = p.modifier || {};
  const t = toks[i];
  const n = (k, re) => (i + k <= toks.length && toks.slice(i, i + k).every((x) => re.test(x)) ? [i + k] : []);
  switch (par) {
    case 'bool': return t === 'true' || t === 'false' ? [i + 1] : [];
    case 'integer': return /^-?\d+$/.test(t) ? [i + 1] : [];
    case 'float': case 'double': return NUM.test(t) ? [i + 1] : [];
    case 'block_pos': case 'vec3': return n(3, COORD);
    case 'vec2': case 'column_pos': case 'rotation': return n(2, COORD);
    case 'time': return /^\d+(\.\d+)?[dst]?$/.test(t) ? [i + 1] : [];
    case 'int_range': case 'float_range': return /^-?\d*(\.\.)?-?\d*$/.test(t) && t !== '..' ? [i + 1] : [];
    case 'message': return [toks.length];
    case 'string': return mod.type === 'greedy' ? [toks.length] : [i + 1];
    case 'entity': case 'game_profile': case 'score_holder':
      return /^(@[aenprs](\[.*\])?|[A-Za-z0-9_]{1,16}|\*)$/.test(t) ? [i + 1] : [];
    case 'gamemode': return MODES.has(t) ? [i + 1] : [];
    case 'color': return COLORS.has(t) ? [i + 1] : [];
    case 'component': {
      try { JSON.parse(t); return [i + 1]; } catch (e) { return []; }
    }
    case 'nbt_compound_tag': return /^\{.*\}$/.test(t) ? [i + 1] : [];
    case 'objective_criteria': return /^[A-Za-z0-9_.:-]+$/.test(t) ? [i + 1] : [];
    case 'nbt_path': case 'nbt_tag': case 'objective': case 'team': case 'uuid': case 'hex_color': return [i + 1];
    default: return ID.test(t) || t === '*' ? [i + 1] : [];
  }
}
// all ways the tokens can be read; each is a list of [parser, modifier, text]
function walk(tree, node, toks, i, path, out) {
  if (out.length > 20) return;
  if (i === toks.length) { if (node.executable) out.push(path); return; }
  let kids = node.children || [];
  if (node.redirects && node.redirects.length) kids = tree.root.children.find((c) => c.name === node.redirects[0]).children;
  else if (!kids.length && node.name === 'run') kids = tree.root.children;
  for (const k of kids) {
    if (k.type === 'literal') { if (toks[i] === k.name) walk(tree, k, toks, i + 1, path, out); continue; }
    for (const j of argSpans(k.parser || {}, toks, i)) walk(tree, k, toks, j, [...path, [k.parser || {}, toks.slice(i, j).join(' ')]], out);
  }
}
function checkJava(cmd, ver, names, where) {
  const toks = tokens(cmd);
  toks[0] = toks[0].slice(1);
  const tree = trees[ver];
  const root = tree.root.children.find((c) => c.name === toks[0]);
  if (!root) { bad(`${where}: Java ${ver} has no /${toks[0]}`); return false; }
  const reads = [];
  walk(tree, root, toks, 1, [], reads);
  if (!reads.length) { bad(`${where}: Java ${ver} can't read "${cmd}"`); return false; }
  if (!names) return true;
  // the first reading that uses only real names
  const issues = reads.map((r) => nameIssues(r, names));
  const ok = issues.find((x) => !x.length);
  if (!ok) for (const m of issues[0]) bad(`${where}: ${m}`);
  return true;
}
function nameIssues(read, N) {
  const out = [];
  for (const [p, text] of read) {
    const par = (p.parser || '').replace(/^minecraft:/, ''), reg = (p.modifier || {}).registry || '';
    const v = bare(text);
    const need = (set, what) => { if (!set.has(v)) out.push(`no ${what} called "${text}"`); };
    if (par === 'item_stack' || par === 'item_predicate') need(N.items, 'item');
    else if (par === 'block_state' || par === 'block_predicate') need(N.blocks, 'block');
    else if (par === 'particle') need(N.particles, 'particle');
    else if (reg.endsWith('entity_type')) need(N.entities, 'mob');
    else if (reg.endsWith('mob_effect')) need(N.effects, 'effect');
    else if (reg.endsWith('enchantment')) need(N.enchantments, 'enchantment');
    else if (reg.endsWith('attribute')) need(N.attributes, 'attribute');
    else if (reg.endsWith('worldgen/biome') && !text.startsWith('#')) need(N.biomes, 'biome');
    else if (par === 'entity') for (const m of text.matchAll(/type=!?([a-z0-9_:]+)/g)) if (!N.entities.has(bare(m[1]))) out.push(`no mob called "${m[1]}"`);
    if (par === 'resource_location' && /^(entity|block|ui|item|ambient|music|weather)\./.test(text) && !N.sounds.has(text)) out.push(`no sound called "${text}"`);
  }
  return out;
}

// ---------- every command ----------
const cats = new Set(C.cats.map((c) => c[0]));
const seen = new Set();
let exCount = 0;
for (const c of C.list) {
  const id = `/${c.n}`;
  if (seen.has(c.n)) bad(`${id}: listed twice`);
  seen.add(c.n);
  if (!/^[jb]+$/.test(c.ed)) bad(`${id}: ed should be j, b or jb`);
  if (!cats.has(c.cat) || c.cat === 'star' || c.cat === 'all') bad(`${id}: unknown group ${c.cat}`);
  for (const e of c.ed) {
    const where = `${id} (${e === 'j' ? 'Java' : 'Bedrock'})`;
    if (!get(c, 'd', e)) bad(`${where}: no description`);
    const pats = get(c, 'p', e) || [];
    if (!pats.length) bad(`${where}: no pattern`);
    const help = helpFor(c, e);
    for (const p of pats) {
      const pp = parsePat(p);
      if (pp[0].lit !== id) bad(`${where}: pattern "${p}" doesn't start with ${id}`);
      pp.forEach((x, k) => {
        if (x.slot && !(help[x.slot] || C.slots[x.slot])) bad(`${where}: no help for "${x.slot}"`);
        if (x.opt && pp.slice(k + 1).some((y) => !y.opt)) bad(`${where}: "${x.slot}" can be left out but isn't at the end of "${p}"`);
      });
      if (e === 'j' && !/^\/[a-z-]+$/.test(p)) {
        // a pattern's plain words must exist in the real command too
        const lits = pp.filter((x) => x.lit !== undefined).map((x) => x.lit.replace(/^\//, ''));
        const roots = trees['26.1'].root.children;
        let tree = roots.find((x) => x.name === c.n);
        if (tree && tree.redirects && tree.redirects.length) tree = roots.find((x) => x.name === tree.redirects[0]);
        if (!tree && !(c.since && c.since.j === 'old')) bad(`${where}: Java 26.1 has no /${c.n}`);
        else if (tree) {
          const words = new Set(JSON.stringify(tree).match(/"name": ?"[^"]+"/g).map((m) => m.split('"')[3]));
          for (const l of lits.slice(1)) if (!words.has(l)) bad(`${where}: /${c.n} has no word "${l}"`);
        }
      }
    }
    for (const [cmd, text, o] of get(c, 'ex', e) || []) {
      exCount++;
      if (!text) bad(`${where}: "${cmd}" has no explanation`);
      const variants = [[cmd, '26.1']];
      if (o && o.old) variants.push([o.old, '1.21.6']);
      for (const [x, ver] of variants) {
        const fits = fit(x, pats);
        if (!fits) bad(`${where}: "${x}" doesn't fit any pattern`);
        if (e === 'j') {
          checkJava(x, ver, ver === '26.1' ? J['26.1'] : null, where);
          // also in older Java (1.21.6), unless it's newer than that or has its own older spelling
          const s = c.since && c.since.j;
          if (ver === '26.1' && !(o && o.old) && s !== 'new' && !(s && s > '1.21.6') && trees['1.21.6'].root.children.some((r) => r.name === c.n)) {
            const before = problems.length;
            checkJava(x, '1.21.6', null, where);
            if (problems.length > before) notes.push(...problems.splice(before).map((m) => `${m} (only 26.1 works)`));
          }
        } else if (fits) {
          for (const part of fits) {
            if (!part.slot) { continue; }
            const v = bare(part.t);
            const sl = part.slot.slot;
            const list = { item: B.items, block: B.blocks, mob: B.entities, biome: B.biomes, effect: B.effects, enchantment: B.enchantments }[sl];
            if (list && !list.has(v)) bad(`${where}: Bedrock has no ${sl} called "${part.t}"`);
            selectorTypes(part.t, B.entities, where);
          }
        }
      }
    }
  }
}
// every Java command in 26.1 is on the page (as itself or another name)
const names = new Set(C.list.flatMap((c) => [c.n, ...(c.al || []), ...(c.alj || [])]));
for (const r of trees['26.1'].root.children) if (!names.has(r.name)) bad(`Java 26.1 has /${r.name}, but the page doesn't`);

console.log(`${C.list.length} commands, ${exCount} examples checked.`);
for (const n of notes) console.log('note:', n);
if (problems.length) { console.log(`${problems.length} problem(s):`); for (const p of problems) console.log(' -', p); process.exit(1); }
console.log('All good.');
