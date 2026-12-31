// sets.js: party dressing for the navy room, sunburst backgrounds, and a clean navy board for recaps.
const PARTY = ['#f2c530', '#58b9ec', '#5fd07a', '#ec4a86'];
ENVIRONMENTS.navyParty = (c, S) => {                       // envOpts.party = 0..1: how far the decorations have dropped in
  const t = S.t, k = Ease.back(clamp(S.o.party === true ? 1 : typeof S.o.party === 'function' ? S.o.party(t) : S.o.party), 1.1);
  atDepth(c, S.cam, .8, () => { glow(c, 540, 700, 980, '255,166,84', .2 * clamp(k)); });
  for (const [par, y0, sag, n, seed] of [[.82, 452, 74, 15, 0], [.88, 372, 100, 13, 2]]) atDepth(c, S.cam, par, () => {
    c.translate(0, (k - 1) * 460); const X = u => lerp(-170, 1250, u), Y = u => y0 + Math.sin(Math.PI * ((u * 2.15) % 1)) * sag + Math.sin(t * 1.1 + u * 7 + seed) * 5;
    c.beginPath(); for (let i = 0; i <= 90; i++) c.lineTo(X(i / 90), Y(i / 90)); stroke(c, '#d9d2bd', 3.5);
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = Math.sin(t * 2 + i * 1.3 + seed) * .13; c.save(); c.translate(X(u), Y(u)); c.rotate(a); poly(c, [[-25, 0], [25, 0], [0, 52]]); c.fillStyle = PARTY[(i + seed) % 4]; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(10,16,40,.17)'; c.fillRect(0, 0, 30, 60); c.restore(); c.restore(); }
  });
  atDepth(c, S.cam, .9, () => { for (const [x, y, r, col, q] of [[96, 800, 58, '#ec4a86', 0], [34, 690, 52, '#f2c530', 1.4], [1010, 700, 58, '#58b9ec', 2.2], [938, 812, 48, '#a978ee', 3.6]]) {
    const b = Math.sin(t * 1.25 + q) * 12, sx = Math.sin(t * .9 + q) * 9, yy = y + b + (1 - k) * 900; c.beginPath(); c.moveTo(x + sx, yy + r); c.quadraticCurveTo(x - sx * 2, yy + r + 170, x, yy + r + 330); stroke(c, 'rgba(232,228,214,.55)', 3);
    poly(c, [[x + sx - 9, yy + r * 1.16 + 9], [x + sx + 9, yy + r * 1.16 + 9], [x + sx, yy + r]]); c.fillStyle = col; c.fill(); twoToneSplit(c, () => ellipse(c, x + sx, yy, r * .92, r * 1.14, sx * .008), [col, mixCol(col, '#0a1230', .2)], x + sx); ellipse(c, x + sx - r * .36, yy - r * .5, r * .13, r * .25, .5); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
  } });
};
function mixCol(a, b, k) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); }

// sunburst: envOpts {base, ray, core, floor, spin, plain}. Rays turn slowly and open out when the shot starts.
ENVIRONMENT('burst', { floorY: 1660,
  back(c, S) {
    const { cam, t } = S, o = { base: '#17335c', ray: '#24508a', core: '90,150,220', floor: true, spin: .1, cy: 860, ...S.o }; c.fillStyle = o.base; c.fillRect(0, 0, W, H);
    atDepth(c, cam, .7, () => { c.save(); c.translate(540, o.cy); c.rotate(t * o.spin); const n = 14, open = lerp(.25, .5, Ease.out(clamp(t / .35))); c.fillStyle = o.ray; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = TAU / n * open / 2; poly(c, [[0, 0], [Math.cos(a - d) * 2600, Math.sin(a - d) * 2600], [Math.cos(a + d) * 2600, Math.sin(a + d) * 2600]]); c.fill(); } c.restore();
      c.save(); c.globalCompositeOperation = o.light ? 'source-over' : 'screen'; c.fillStyle = radial(c, 540, o.cy, 900, [[0, `rgba(${o.core},${o.light ? .9 : .5})`], [1, `rgba(${o.core},0)`]]); c.fillRect(-700, -700, 2600, 3400); c.restore(); });
    if (o.floor) atDepth(c, cam, 1, () => { ellipse(c, 540, this.floorY + 2, 470, 60); c.fillStyle = `rgba(${o.core},.22)`; c.fill(); });
    if (!o.light) atDepth(c, cam, .9, () => dust(c, t, [60, 200, 960, 1500], 26, 8, o.dust || '255,222,150'));
  },
});
const BURSTS = {
  blue: { base: '#12305a', ray: '#1d4a83', core: '92,160,236' }, burgundy: { base: '#4a1128', ray: '#6d1c3a', core: '226,96,120' },
  amber: { base: '#54300b', ray: '#7d4a10', core: '240,170,70' }, cream: { base: '#f3e7cf', ray: '#e8d5b0', core: '255,250,236', light: true, floor: false, spin: .14 },
};
// navy board: slow diamonds and a soft centre glow, for cards and icons
let _board = null;
ENVIRONMENT('board', { floorY: 1500,
  back(c, S) { const { cam, t } = S, o = { base: '#0f2136', glow: '86,140,200', ...S.o }; _board = _board || wallpaperPath(); c.fillStyle = o.base; c.fillRect(0, 0, W, H);
    atDepth(c, cam, .75, () => { c.save(); c.translate(((t * 14) % 212) - 106, ((t * 9) % 118) - 118); c.scale(1, 1.6); c.translate(0, -300); c.fillStyle = 'rgba(120,150,180,.09)'; c.fill(_board); c.restore(); glow(c, 540, 820, 900, o.glow, .3); });
    atDepth(c, cam, .9, () => dust(c, t, [60, 200, 960, 1500], 30, 9, '190,215,255')); },
});
