// Seed Scout: ore spots for Java 1.18 and newer.
// These are predictions from the seed that haven't been checked in the game
// (see engine/ores.c). The app says so everywhere it shows them.
(function () {
  'use strict';
  const A = window.SeedScout;
  if (!A) return;

  const ORE_COL = { diamond: '#36c6d3', gold: '#f2c230', iron: '#e2c3a8', copper: '#e07b45', coal: '#1c1c1c', redstone: '#ff3434', lapis: '#3d6cff' };
  const SRC = {
    1: { name: 'Diamond blob', note: 'A small diamond blob. Diamonds touching air are often removed, so some may be missing.' },
    2: { name: 'Diamond blob (medium)', note: 'A medium diamond blob. Diamonds touching air are often removed, so some may be missing.' },
    3: { name: 'Diamond blob (big)', note: 'A big diamond blob. Diamonds touching air are often removed, so some may be missing.' },
    4: { name: 'Buried diamonds', note: 'A buried diamond blob: only the diamonds with no air next to them are kept, so dig in, don\'t look for it in a cave.' },
    5: { name: 'Gold blob', note: 'A gold blob. Gold touching air is often removed.' },
    6: { name: 'Gold blob (deep)', note: 'A deep gold blob. Gold touching air is often removed.' },
    7: { name: 'Iron blob', note: 'An iron blob.' },
    8: { name: 'Iron blob (small)', note: 'A small iron blob.' },
    9: { name: 'Copper blob', note: 'A copper blob.' },
    10: { name: 'Copper blob (big)', note: 'A big copper blob, in a dripstone cave.' },
    11: { name: 'Iron blob (high up)', note: 'An iron blob high up inside a mountain.' },
    12: { name: 'Coal blob (high up)', note: 'A coal blob high up inside a mountain.' },
    13: { name: 'Coal blob', note: 'A coal blob. Coal touching air is sometimes removed.' },
    14: { name: 'Redstone blob', note: 'A redstone blob.' },
    15: { name: 'Redstone blob (deep)', note: 'A deep redstone blob, near the bottom of the world.' },
    16: { name: 'Lapis blob', note: 'A lapis blob.' },
    17: { name: 'Buried lapis', note: 'A buried lapis blob: only the lapis with no air next to it is kept, so dig in, don\'t look for it in a cave.' },
  };
  const WARN = '⚠️ <b>Predicted, not yet checked in the game.</b> Seed Scout works these out from how Minecraft is understood to place ores. Try one spot first: if the ore is there, the others should be right too. Caves, lakes and other ores can take a spot\'s place.';

  const available = (w) => w && w.ed === 'java' && A.mcOf(w) >= A.D.mc['1.18'];
  const versionNote = (w) => (w.ver === '1.20' ? ' For 1.20, this assumes 1.20.2 or newer (1.20 and 1.20.1 place diamonds a little differently).' : '');

  function blobItem(o, r) {
    const s = SRC[r[3]] || { name: o.name, note: '' };
    return {
      ore: true, kind: o.k, name: `${s.name} · up to ${r[4]}`, icon: o.icon, col: o.col,
      x: r[0], y: r[1], z: r[2], yRaw: r[1],
      yNote: 'the block in the middle of the blob',
      oreNote: `${s.note} Up to ${r[4]} ore blocks around here.<br>${WARN}`,
    };
  }
  function veinItem(o, r) {
    const rock = o.k === 'iron' ? 'tuff' : 'granite';
    const raw = r[6] ? `, with ${r[6]} raw ${o.k} block${r[6] > 1 ? 's' : ''}` : '';
    return {
      ore: true, kind: o.k, name: `Big ${o.k} vein · ${r[4]} ore`, icon: '⛏️', col: o.col,
      x: r[0], y: r[1], z: r[2], yRaw: r[1],
      yNote: `the vein winds between Y ${A.fmt(r[7])} and ${A.fmt(r[8])} here`,
      oreNote: `A big ${o.k} vein: about ${r[4]} ${o.k} ore in this chunk${raw}, in a long ribbon of ${rock}. This is its nearest block to your spot. Follow the ${rock} to find the rest.<br>${WARN}`,
    };
  }

  let token = 0;
  // Called when an ore button is tapped. Returns false to show only the guide.
  window.findOre = function (w, o) {
    if (!available(w) || o.dim !== 0 || !o.spots) return false;
    const sp = A.spotOf(w, 0);
    const my = ++token;
    A.S.oreLayer = o.k; A.save(); A.draw();
    const base = {
      title: `${o.icon} Nearest ${o.name.toLowerCase()}`, st: null, items: [],
      note: WARN + versionNote(w),
      footer: A.guideHTML(w, o, A.guideFor(w, o.k)),
    };
    A.showPanel('results', { ...base, loading: 'Searching…' });
    const live = () => my === token && A.panelState().kind === 'results' && A.panelState().title === base.title;
    A.finder.call('oreNearest', { world: A.worldMsg(w, 0), kind: o.k, x: sp.x, y: sp.y, z: sp.z },
      (r) => { if (live()) { A.panelState().loading = `Searching… ${A.fmt(r)} blocks out`; A.renderResults(); } })
      .then((res) => {
        if (!live()) return;
        if (!res) { A.showPanel('results', { ...base, note: '', items: [] }); return; }
        const items = [...res.veins.map((r) => veinItem(o, r)), ...res.blobs.map((r) => blobItem(o, r))];
        const isVein = (it) => it.icon === '⛏️';
        // nearest first, but keep veins on top: they hold far more ore
        items.sort((a, b) => (isVein(b) - isVein(a)) || (dist(a, sp) - dist(b, sp)));
        A.showPanel('results', { ...base, items, empty: items.length ? '' : `No ${o.name.toLowerCase()} spots found nearby.` });
      })
      .catch(() => { if (live()) A.showPanel('results', { ...base, items: [], empty: 'Something went wrong. Try again.' }); });
    return true;
  };
  const dist = (it, sp) => Math.hypot(it.x - sp.x, it.y - sp.y, it.z - sp.z);

  // ---------- on the map ----------
  const BLOCK = 8; // chunks per request, each way
  const cache = new Map();
  const MAX_BPP = 1.2; // only when zoomed in

  window.drawOres = function (w) {
    const k = A.S.oreLayer;
    if (!k || !available(w) || A.view.dim !== 0 || A.view.bpp > MAX_BPP) return;
    const o = A.ORES.find((x) => x.k === k);
    if (!o || !o.spots) return;
    const ctx = A.ctx, DPR = A.DPR, bpp = A.view.bpp;
    const [x0, z0] = A.toWorld(0, 0), [x1, z1] = A.toWorld(A.W, A.H);
    const span = 16 * BLOCK;
    const col = ORE_COL[k];
    const wk = `${w.ed}|${w.ver}|${w.seed}|${k}`;
    for (let bz = Math.floor(z0 / span); bz <= Math.floor(z1 / span); bz++) {
      for (let bx = Math.floor(x0 / span); bx <= Math.floor(x1 / span); bx++) {
        const key = `${wk}|${bx}|${bz}`;
        const got = cache.get(key);
        if (got === undefined) {
          cache.set(key, 'pending');
          if (cache.size > 300) cache.delete(cache.keys().next().value);
          A.tileEngines[(bx + bz) & 1].call('oreArea', { world: A.worldMsg(w, 0), kind: k, cx0: bx * BLOCK, cz0: bz * BLOCK, w: BLOCK, h: BLOCK })
            .then((r) => { cache.set(key, r || { blobs: new Int32Array(0), veins: new Int32Array(0) }); A.draw(); })
            .catch(() => cache.delete(key));
          continue;
        }
        if (got === 'pending') continue;
        // vein blocks: little squares, raw blocks brighter
        const vs = Math.max(2, 1 / bpp);
        for (let i = 0; i < got.veins.length; i += 4) {
          const [sx, sy] = A.toScreen(got.veins[i], got.veins[i + 1]);
          ctx.fillStyle = got.veins[i + 3] === 21 ? '#ffffff' : col;
          ctx.globalAlpha = 0.75;
          ctx.fillRect(Math.round(sx * DPR), Math.round(sy * DPR), Math.ceil(vs * DPR), Math.ceil(vs * DPR));
        }
        ctx.globalAlpha = 1;
        // blobs: diamonds shapes with a dark outline
        for (let i = 0; i < got.blobs.length; i += 5) {
          const bx0 = got.blobs[i], by0 = got.blobs[i + 1], bz0 = got.blobs[i + 2];
          const [sx, sy] = A.toScreen(bx0 + 0.5, bz0 + 0.5);
          const r = Math.max(4, Math.min(7, 2.5 / bpp)) * DPR;
          const X = sx * DPR, Y = sy * DPR;
          ctx.beginPath();
          ctx.moveTo(X, Y - r); ctx.lineTo(X + r, Y); ctx.lineTo(X, Y + r); ctx.lineTo(X - r, Y); ctx.closePath();
          ctx.fillStyle = col; ctx.fill();
          ctx.lineWidth = 1.5 * DPR; ctx.strokeStyle = k === 'coal' ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.7)'; ctx.stroke();
          const row = [bx0, by0, bz0, got.blobs[i + 3], got.blobs[i + 4]];
          A.addHit({ it: blobItem(o, row), sx, sy, r: 10 });
        }
      }
    }
  };

  // ---------- the "On the map" sheet ----------
  window.oreLayerRow = function (w) {
    if (A.view.dim !== 0) return '';
    if (!available(w)) return '';
    const cur = A.S.oreLayer || '';
    const opts = [['', 'Off'], ...A.ORES.filter((o) => o.dim === 0 && o.spots).map((o) => [o.k, `${o.icon} ${o.name}`])];
    return `<label class="lrow"><span class="ti" style="background:#36c6d3">💎</span><span>Ore spots<small>Predicted, not checked in the game · zoom in close</small></span>
      <select id="lOre" class="orepick">${opts.map(([v, t]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  };
  window.oreLayerMount = function () {
    const s = document.getElementById('lOre');
    if (!s) return;
    s.onchange = () => {
      A.S.oreLayer = s.value; A.save(); A.draw();
      if (s.value && A.view.bpp > MAX_BPP) A.toast('Zoom in close to see ore spots');
    };
  };
})();
