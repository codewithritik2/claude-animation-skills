// graphics.js: motion graphics for explainers. Every function draws from time alone.
// Convention: g.name(ctx, t, {x, y, at, out, ...}) appears at `at`, leaves at `out`. Coordinates are whatever space the caller is in:
// inside `props(c, S)` they are scene coordinates and follow the camera, inside `front(c, S)` they are screen pixels.
const INK = { green: ['#5fdb78', '#46c162'], blue: ['#58b9ec', '#3f9fd6'], yellow: ['#f7c93a', '#e5b02a'], red: ['#ec4550', '#cf3340'], pink: ['#f0508f', '#d63c7a'], cream: ['#fbf6ea', '#efe6d2'], navy: ['#12233c', '#0c1a2f'], purple: ['#a978ee', '#8f5fd6'], gold: ['#d8a340', '#b8842c'], orange: ['#ff9a3c', '#e88327'] };
const popK = (t, at = 0, out = 1e9, d = .36, over = 2.1) => t <= at ? 0 : Ease.back(clamp((t - at) / d), over) * (t > out ? 1 - Ease.in(clamp((t - out) / .2)) : 1);
const wobble = (t, at, amp = .12, f = 13, k = 6) => t < at ? 0 : Math.sin((t - at) * f) * Math.exp(-(t - at) * k) * amp;
const put = (c, x, y, k, a, fn) => { if (k <= .002) return; c.save(); c.translate(x, y); c.rotate(a || 0); c.scale(k, k); fn(); c.restore(); };
const softShadow = (c, path, dy = 10, a = .28) => { c.save(); c.translate(0, dy); path(); c.fillStyle = `rgba(5,8,20,${a})`; c.fill(); c.restore(); };
const drawOn = (c, pts, k, col, w) => {                    // a polyline drawn progressively, k = 0..1
  if (k <= 0) return; let L = 0; const seg = pts.slice(1).map((p, i) => { const d = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += d; return d; }); let left = L * clamp(k);
  c.beginPath(); c.moveTo(...pts[0]); seg.forEach((d, i) => { if (left <= 0) return; const q = Math.min(1, left / d); c.lineTo(lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)); left -= d; }); stroke(c, col, w);
};
function twoToneText(c, s, x, y, size, [lit, dark], split = 0) { fontText(c, s, x, y, size, lit); c.save(); c.beginPath(); c.rect(x + split, y - size * 1.4, size * 20, size * 2.2); c.clip(); fontText(c, s, x, y, size, dark); c.restore(); }
const heartPath = c => { c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(-62, -8, -40, -52, -14, -42); c.quadraticCurveTo(-3, -38, 0, -24); c.quadraticCurveTo(3, -38, 14, -42); c.bezierCurveTo(40, -52, 62, -8, 0, 34); c.closePath(); };

const g = {
  dim(c, a, rgb = '4,8,22') { if (a <= 0) return; c.save(); reset(c); c.fillStyle = `rgba(${rgb},${a})`; c.fillRect(0, 0, W, H); c.restore(); },
  edge(c, a, rgb = '224,30,44') { if (a <= 0) return; c.save(); reset(c); const q = c.createRadialGradient(540, 900, 430, 540, 940, 1080); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(1, `rgba(${rgb},${a})`); c.fillStyle = q; c.fillRect(0, 0, W, H); c.restore(); },
  warm(c, a, x = 540, y = 800, r = 1000, rgb = '255,176,84') { if (a > 0) glow(c, x, y, r, rgb, a); },

  header(c, t, o) {                                        // chapter pill, screen space. {n, title, ink, at, out, big}
    const k = Ease.back(clamp((t - o.at) / .45), 1.5), e = o.out == null ? 0 : Ease.in(clamp((t - o.out) / .28)); if (t < o.at || e >= 1) return;
    const [lit, dark] = INK[o.ink], w = 760, h = 96, y = 306 - (1 - k) * 360 - e * 420, open = Ease.out(clamp((t - o.at - .16) / .4)), ww = lerp(h, w, open); c.save(); c.translate(540, y); c.rotate(wobble(t, o.at + .25, .012, 16, 5)); if (o.big) c.scale(1 + .05 * Math.max(0, wobble(t, o.at + .3, 1, 12, 5)), 1 + .05 * Math.max(0, wobble(t, o.at + .3, 1, 12, 5)));
    const pill = () => rrect(c, -ww / 2, -h / 2, ww, h, h / 2); softShadow(c, pill, 9, .4); pill(); c.fillStyle = '#0c1424'; c.fill(); pill(); stroke(c, lit, 7);
    c.save(); pill(); c.clip(); const s = (t - o.at - .5) / .55; if (s > 0 && s < 1) { c.fillStyle = 'rgba(255,255,255,.2)'; poly(c, [[-480 + s * 980, -60], [-400 + s * 980, -60], [-450 + s * 980, 60], [-530 + s * 980, 60]]); c.fill(); }
    c.globalAlpha = clamp((open - .5) * 2.4); fontText(c, o.title, 34, 18, 50, '#ffffff'); c.restore();
    const nk = 1 + Math.max(0, wobble(t, o.at + .3, .35, 11, 6)); c.translate(-ww / 2 + h / 2, 0); c.scale(nk, nk); twoToneSplit(c, () => circle(c, 0, 0, 35), [lit, dark], 0); fontText(c, String(o.n), -1, 18, 50, '#0c1424'); c.restore();
  },
  heart(c, x, y, s = 1, a = 0, ink = 'red') { put(c, x, y, s, a, () => twoToneSplit(c, () => heartPath(c), INK[ink], 0)); },
  hearts(c, t, o) {                                        // {at, out, spots: [[x, y, scale, ink?]], gap, rise}
    o.spots.forEach(([x, y, s = 1, ink = 'red'], i) => { const a = o.at + i * (o.gap ?? .07), k = popK(t, a, o.out, .34, 2.6), q = t - a; if (k > 0) g.heart(c, x + Math.sin(q * 2.2 + i * 2) * 8, y - q * (o.rise ?? 26) + Math.sin(q * 3 + i) * 4, s * k * (1 + .05 * Math.sin(q * 9 + i)), Math.sin(q * 2.6 + i * 1.7) * .16, ink); });
  },
  sparkle(c, x, y, r, a = 0, col = '#ffe08a') { if (r <= .3) return; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (let i = 0; i < 4; i++) { const b = i * Math.PI / 2; c.lineTo(Math.cos(b) * r, Math.sin(b) * r); c.quadraticCurveTo(0, 0, Math.cos(b + Math.PI / 2) * r, Math.sin(b + Math.PI / 2) * r); } c.closePath(); c.fillStyle = col; c.fill(); c.restore(); },
  sparkles(c, t, o) {                                      // {x, y, r, at, out, n, every} twinkles on a ring
    if (t < o.at || t > (o.out ?? 1e9) + .2) return; const n = o.n || 8, R = rng(o.seed || 3); for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .6, d = o.r * (.85 + R() * .4), ph = R() * 1.1, u = ((t - o.at) * (o.speed || .9) + 1.1 - ph) % 1.1, q = t - o.at < ph * .35 ? 0 : Math.sin(Math.PI * clamp(u / .8)); g.sparkle(c, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * (o.flat || 1), q * (o.size || 26) * (.6 + R() * .7), t * .8 + i, i % 3 ? '#ffe08a' : '#ffffff'); }
  },
  burst(c, t, o) {                                         // one-shot radial pop: lines and dots {x, y, r, at, ink, n}
    const u = (t - o.at) / (o.d || .5); if (u <= 0 || u >= 1) return; const n = o.n || 12, [a, b] = INK[o.ink || 'yellow'], e = Ease.out(u); for (let i = 0; i < n; i++) { const q = i / n * TAU + (o.a || 0), r0 = o.r * lerp(.75, 1.3, e), r1 = r0 + o.r * .3 * Math.sin(Math.PI * u); if (i % 2) line(c, o.x + Math.cos(q) * r0, o.y + Math.sin(q) * r0, o.x + Math.cos(q) * r1, o.y + Math.sin(q) * r1, a, 9 * (1 - u)); else { circle(c, o.x + Math.cos(q) * r1, o.y + Math.sin(q) * r1, 9 * (1 - u)); c.fillStyle = b; c.fill(); } }
  },
  stars(c, t, o) { o.spots.forEach(([x, y, s = 1], i) => { const a = o.at + i * .06; put(c, x, y - (t - a) * 10, s * .34 * popK(t, a, o.out, .4, 2.4), wobble(t, a, .9, 9, 3) + Math.sin(t * 1.4 + i) * .12, () => { twoToneSplit(c, () => poly(c, starPts(100, .46)), INK.yellow, 0); }); }); },

  stopwatch(c, t, o) {                                     // {x, y, r, at, out, label, turns, spin: seconds, done}
    const k = popK(t, o.at, o.out, .42, 2.3); if (k <= 0) return; const r = o.r, u = Ease.inOut(clamp((t - o.at - .12) / (o.spin || .8))), done = o.done != null && t > o.done, dk = done ? Ease.back(clamp((t - o.done) / .3), 2) : 0, ringing = o.done != null ? wobble(t, o.done, .1, 40, 6) : 0;
    put(c, o.x, o.y, k, wobble(t, o.at + .1, .16, 14, 5) + ringing, () => {
      softShadow(c, () => circle(c, 0, 0, r * 1.1), r * .12, .35); rrect(c, -r * .15, -r * 1.42, r * .3, r * .36, 6); c.fillStyle = '#a87729'; c.fill(); twoToneSplit(c, () => rrect(c, -r * .25, -r * 1.55, r * .5, r * .22, r * .09), INK.gold, 0);
      for (const s of [-1, 1]) { c.save(); c.rotate(s * .72); rrect(c, -r * .08, -r * 1.28, r * .16, r * .22, 5); c.fillStyle = '#a87729'; c.fill(); c.restore(); }
      twoToneSplit(c, () => circle(c, 0, 0, r * 1.1), INK.gold, 0); twoToneSplit(c, () => circle(c, 0, 0, r * .93), INK.cream, 0);
      if (!done) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * .9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(.9999, u)); c.closePath(); c.fillStyle = 'rgba(240,80,143,.36)'; c.fill(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 ? .82 : .76; line(c, Math.sin(a) * r * l, -Math.cos(a) * r * l, Math.sin(a) * r * .88, -Math.cos(a) * r * .88, '#4a3a2a', i % 3 ? r * .028 : r * .05); }
      if (dk > 0) { put(c, 0, 0, dk, 0, () => { twoToneSplit(c, () => circle(c, 0, 0, r * .7), INK.yellow, 0); drawOn(c, [[-r * .32, r * .02], [-r * .08, r * .27], [r * .36, -r * .26]], (t - o.done) / .24, '#ffffff', r * .17); }); }
      else { const a = u * TAU * (o.turns || 3); c.save(); c.rotate(a); line(c, 0, r * .16, 0, -r * .7, '#d63c4a', r * .055); c.restore(); circle(c, 0, 0, r * .08); c.fillStyle = '#2a2230'; c.fill(); if (o.label) { rrect(c, -r * .52, r * .16, r * 1.04, r * .46, r * .14); c.fillStyle = '#171c2c'; c.fill(); fontText(c, o.label, -r * .02, r * .53, r * .42, '#ffffff'); } }
    });
  },
  question(c, t, o) {                                      // flat but dimensional: an extruded side and a two-tone face
    const q = t - o.at, k = popK(t, o.at, o.out, .3, 2.8); if (k <= 0) return; const s = o.size, sq = wobble(t, o.at + .16, .2, 17, 5.5);
    c.save(); c.translate(o.x, o.y + s * .42); if (o.floor !== false) { ellipse(c, 0, s * .06, s * .3 * k * (1 + sq), s * .05); c.fillStyle = 'rgba(120,80,40,.22)'; c.fill(); } c.scale(k * (1 + sq), k * (1 - sq)); c.rotate(Math.sin(q * 3) * .035); c.translate(0, -s * .06);
    for (let i = 7; i > 0; i--) fontText(c, '?', i * s * .009, i * s * .007, s, '#8d1e2c'); twoToneText(c, '?', 0, 0, s, INK.red, 0); c.restore();
  },
  numberCard(c, t, o) {                                    // {x, y, w, h, n, ink, symbol, label, at, out, rot}
    const k = popK(t, o.at, o.out, .34, 1.9); if (k <= 0) return; const q = clamp((t - o.at) / .34);
    put(c, o.x, o.y + (1 - Ease.out(q)) * 260, 1, (o.rot || 0) + (1 - Ease.out(q)) * .5 + wobble(t, o.at + .2, .08, 15, 5) + Math.sin(t * 1.8 + o.n) * .012, () => { c.scale(k, k); const { w, h } = o, box = () => rrect(c, -w / 2, -h / 2, w, h, 30);
      softShadow(c, box, 16, .22); box(); c.fillStyle = '#ffffff'; c.fill(); twoToneSplit(c, () => rrect(c, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 21), INK[o.ink], 0);
      circle(c, 0, -h * .13, w * .32); c.fillStyle = '#ffffff'; c.fill(); fontText(c, String(o.n), -3, -h * .13 + w * .175, w * .49, INK[o.ink][1]); c.save(); c.translate(0, h * .29); c.scale(w / 560, w / 560); SYMBOLS[o.symbol](c, '#ffffff'); c.restore(); });
  },
  reticle(c, t, o) {                                       // {x, y, r, at, out, ink}
    const k = lerp(2.6, 1, Ease.out(clamp((t - o.at) / .28))), a = clamp((t - o.at) / .12) * (1 - clamp((t - (o.out ?? 1e9)) / .15)); if (a <= 0) return; c.save(); c.globalAlpha = a; c.translate(o.x, o.y); c.scale(k, k); const r = o.r * (1 + .035 * Math.sin(t * 7)), col = INK[o.ink || 'red'][0];
    circle(c, 0, 0, r); stroke(c, col, 9); c.rotate(t * .7); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); line(c, r * .8, 0, r * 1.32, 0, col, 9); } c.restore();
  },
  cross(c, t, o) { const k = popK(t, o.at, o.out, .25, 2.2), s = o.r; put(c, o.x, o.y, k, wobble(t, o.at, .3, 18, 7), () => { twoToneSplit(c, () => circle(c, 0, 0, s), INK.red, 0); circle(c, 0, 0, s - 5); stroke(c, '#ffffff', 7); for (const d of [-1, 1]) line(c, -s * .38 * d, -s * .38, s * .38 * d, s * .38, '#ffffff', s * .24); }); },
  check(c, t, o) { const k = popK(t, o.at, o.out, .3, 2.2), s = o.r; put(c, o.x, o.y, k, 0, () => { twoToneSplit(c, () => circle(c, 0, 0, s), INK[o.ink || 'green'], 0); circle(c, 0, 0, s - 5); stroke(c, '#ffffff', 7); drawOn(c, [[-s * .42, s * .04], [-s * .1, s * .36], [s * .46, -s * .32]], (t - o.at - .1) / .22, '#ffffff', s * .22); }); },
  strike(c, t, o) { drawOn(c, [[o.x0, o.y0], [o.x1, o.y1]], Ease.out(clamp((t - o.at) / .2)), INK.red[0], o.w || 22); },

  // eye-contact triangle. pts = [eye1, eye2, mouth] in the current space; s = path travelled in sides (0..3 = one full loop).
  gaze(c, t, pts, s, o = {}) {
    const col = INK.green[0], z = o.z || 1, loop = pts.concat([pts[0]]), n = Math.max(0, s), side = Math.floor(n) % 3, f = n - Math.floor(n), done = Math.min(n, 3), P = (i, q) => [lerp(loop[i][0], loop[i + 1][0], q), lerp(loop[i][1], loop[i + 1][1], q)];
    if (done >= 3) { poly(c, pts); c.fillStyle = `rgba(95,219,120,${.13 + .05 * Math.sin(t * 5)})`; c.fill(); }
    for (let i = 0; i < Math.ceil(done); i++) { const e = i < Math.floor(done) ? loop[i + 1] : P(i, done - i); line(c, ...loop[i], ...e, 'rgba(6,40,20,.35)', 14 * z); line(c, ...loop[i], ...e, col, 8 * z); }
    if (n > 3) for (let i = 1; i < 9; i++) { const q = n - i * .045, a = P(((Math.floor(q) % 3) + 3) % 3, q - Math.floor(q)); circle(c, ...a, (13 - i) * z); c.fillStyle = `rgba(190,255,205,${.4 - i * .045})`; c.fill(); }
    const d = P(side, f), r = (o.pop ?? 1) * z; if (r > .01) { glow(c, d[0], d[1], 90 * r, '120,255,150', .85); circle(c, ...d, 21 * r); c.fillStyle = '#ffffff'; c.fill(); circle(c, ...d, 15 * r); c.fillStyle = col; c.fill(); }
  },

  // speech bubble {x, y (centre), w, h, tail: [x, y], at, out, alpha, fill, segs: [[text, highlightInk?, time?], ...], size}
  bubble(c, t, o) {
    const k = popK(t, o.at, o.out, .32, 1.8); if (k <= 0) return; const { w, h } = o, [tx, ty] = o.tail || [0, h], fill = o.fill || ['#ffffff', '#f0eef0']; c.save(); c.globalAlpha *= o.alpha ?? 1;
    c.translate(o.x + tx, o.y + ty); c.rotate(wobble(t, o.at + .1, .07, 15, 6) + Math.sin(t * 1.6 + o.x) * .008); c.scale(k, k); c.translate(-tx, -ty);
    const up = ty < 0 ? -1 : 1, bx = clamp(tx * .85, -w / 2 + 50, w / 2 - 50), shape = () => { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, o.r || 46)); if (o.tail !== null) { c.moveTo(bx - 30, up * (h / 2 - 4)); c.lineTo(tx, ty); c.lineTo(bx + 30, up * (h / 2 - 4)); c.closePath(); } };
    if ((o.alpha ?? 1) > .9) softShadow(c, shape, 10, .3); shape(); c.fillStyle = fill[0]; c.fill('nonzero'); c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(h / 2, o.r || 46)); c.clip(); c.fillStyle = fill[1]; c.fillRect(-w / 2, h / 2 - 14, w, 14); c.restore();
    if (o.segs) g.segs(c, t, o.segs, 0, 0, o.size || 54, '#141c2e', w - 50); if (o.draw) o.draw(c); c.restore();
  },
  segs(c, t, segs, x, y, size, col, maxW = 1e9) {          // a line of text whose words arrive on time; highlighted words sit on a marker stroke
    c.font = `italic 900 ${size}px Studio`; const gap = size * .28, ws = segs.map(s => c.measureText(s[0]).width), full = ws.reduce((a, b) => a + b, 0) + gap * (segs.length - 1), f = Math.min(1, maxW / full); c.save(); c.translate(x, y); c.scale(f, f); let q = -full / 2;
    segs.forEach(([s, ink, at = -9], i) => { const k = popK(t, at, 1e9, .24, 2.4); if (k > 0) put(c, q + ws[i] / 2, 0, k, 0, () => { if (ink) { const m = Ease.out(clamp((t - at - .06) / .22)); c.save(); c.transform(1, 0, -.14, 1, 0, 0); rrect(c, -ws[i] / 2 - 12, -size * .5, (ws[i] + 24) * m, size, 12); c.fillStyle = INK[ink][0]; c.fill(); c.restore(); } fontText(c, s, 0, size * .34, size, col); }); q += ws[i] + gap; }); c.restore();
  },
  chatLines(c, t, seed = 0, w = 120, col = '#8fa3bd') { const R = rng(seed + 5); for (let r = 0; r < 2; r++) { let x = -w / 2; const y = (r - .5) * 26; while (x < w / 2 - 14) { const l = Math.min(w / 2 - x, 22 + R() * 34); line(c, x + 5, y, x + l - 5, y, col, 11); x += l + 13; } } },
  dots(c, t, col = '#58b9ec', r = 11) { for (let i = 0; i < 3; i++) { circle(c, (i - 1) * r * 3, -Math.max(0, Math.sin(t * 8 - i * .8)) * r * .9, r); c.fillStyle = col; c.fill(); } },
  rings(c, t, o) { for (let i = 0; i < (o.n || 3); i++) { const u = (t - o.at - i * .17) / (o.d || .95); if (u <= 0 || u >= 1) continue; circle(c, o.x, o.y, lerp(o.r0 || 60, o.r || 420, Ease.out(u))); stroke(c, `rgba(${o.rgb || '110,200,245'},${(1 - u) * .75})`, 10 * (1 - u) + 2); } },

  nameTag(c, o = {}) {                                     // 420 x 280 around the origin. {name, glow, letters: [0..1 visibility per letter]}
    const name = o.name || 'MIA'; if (o.glow) glow(c, 0, 0, 420, '255,206,96', o.glow); const box = () => rrect(c, -210, -140, 420, 280, 30); if (o.shadow !== false) softShadow(c, box, 14, .3);
    c.save(); box(); c.clip(); c.fillStyle = '#ffffff'; c.fillRect(-210, -140, 210, 280); c.fillStyle = '#f0eeee'; c.fillRect(0, -140, 210, 280); c.fillStyle = INK.red[0]; c.fillRect(-210, -140, 210, 112); c.fillStyle = INK.red[1]; c.fillRect(0, -140, 210, 112); c.fillRect(-210, 122, 420, 18); c.restore(); fontText(c, 'HELLO', 0, -60, 70, '#ffffff'); fontText(c, name, 0, 86, 142, '#171c2c');
  },
  tagPin: (o = {}) => (c, q, p) => put(c, o.x ?? 66, o.y ?? -262, (o.s ?? .33) * popK(q, 0, 1e9, .35, 2), .04 + wobble(q, .1, .3, 14, 5) + (p.chainSway || 0) * .004, () => g.nameTag(c, { shadow: false, glow: typeof o.glow === 'function' ? o.glow(q) : o.glow })),
  letters(c, t, o) {                                       // floating name; each letter falls and fades at its time in `lost`
    const s = o.size, n = o.text.length; c.font = `italic 900 ${s}px Studio`; const ws = [...o.text].map(l => c.measureText(l).width + s * .06), full = ws.reduce((a, b) => a + b, 0); let x = o.x - full / 2;
    [...o.text].forEach((l, i) => { const k = popK(t, o.at + i * .07, 1e9, .32, 2.4), u = clamp((t - (o.lost?.[i] ?? 1e9)) / .75), cx = x + ws[i] / 2; x += ws[i]; if (k <= 0 || u >= 1) return; c.save(); c.globalAlpha = 1 - Ease.in(u); c.translate(cx + u * (i - (n - 1) / 2) * 34, o.y + Math.sin(t * 3 + i) * 5 + Ease.in(u) * 150); c.rotate(u * (i - 1.2) * .7); c.scale(k * (1 - u * .35), k * (1 - u * .35)); c.lineJoin = 'round'; c.font = `italic 900 ${s}px Studio`; c.textAlign = 'center'; c.strokeStyle = '#10131c'; c.lineWidth = s * .16; c.strokeText(l, 0, s * .34); fontText(c, l, 0, s * .34, s, INK[o.ink || 'yellow'][0]); c.restore(); });
  },
  badge(c, t, o) { const k = popK(t, o.at, o.out, .42, 2.4), r = o.r; put(c, o.x, o.y, k, wobble(t, o.at + .1, .3, 12, 4.5), () => { softShadow(c, () => circle(c, 0, 0, r), r * .1, .35); const e = Array.from({ length: 32 }, (_, i) => { const a = i / 32 * TAU + t * .12, q = i % 2 ? r * .92 : r * 1.06; return [Math.cos(a) * q, Math.sin(a) * q]; }); twoToneSplit(c, () => poly(c, e), INK.yellow, 0); circle(c, 0, 0, r * .78); stroke(c, '#fff3c4', r * .05); twoToneText(c, o.text, 0, r * .3, r * .86, ['#2a1d08', '#1a1206'], 0); }); },
  counter(c, t, o) {                                       // {x, y, at, out, hits: [t1, t2, t3], done}: three pips and n/3
    const k = popK(t, o.at, o.out, .35, 1.8), n = o.hits.filter(h => t >= h).length, last = o.hits[n - 1] ?? -9; if (k <= 0) return;
    put(c, o.x, o.y, k, wobble(t, last, .05, 18, 7), () => { const box = () => rrect(c, -170, -46, 340, 92, 46); softShadow(c, box, 9, .4); box(); c.fillStyle = '#0c1424'; c.fill(); box(); stroke(c, INK.yellow[0], 6); const fin = o.done != null && t >= o.done;
      for (let i = 0; i < 3; i++) { circle(c, -122 + i * 48, 0, 16); c.fillStyle = '#2b3852'; c.fill(); const f = popK(t, o.hits[i], 1e9, .3, 3); if (f > 0) { circle(c, -122 + i * 48, 0, 18 * f); c.fillStyle = INK.yellow[0]; c.fill(); } } if (!fin) put(c, 88, 0, 1 + Math.max(0, wobble(t, last, .5, 12, 7)), 0, () => fontText(c, `${n}/3`, 0, 20, 58, '#ffffff')); else g.check(c, t, { x: 98, y: 0, r: 38, at: o.done, ink: 'yellow' }); });
  },
  bulb(c, t, o) {                                          // {x, y, s, at, on, out}
    const k = popK(t, o.at, o.out, .32, 2.4) * (o.s || 1), lit = clamp((t - (o.on ?? o.at + .1)) / .08); if (k <= 0) return; if (lit) glow(c, o.x, o.y - 10, 210 * k, '255,220,110', .75 * lit * (.9 + .1 * Math.sin(t * 11)));
    put(c, o.x, o.y, k, wobble(t, o.at, .25, 14, 5), () => { const p = () => { c.beginPath(); c.arc(0, -16, 52, Math.PI * .75, Math.PI * 2.25); c.quadraticCurveTo(26, 34, 24, 52); c.lineTo(-24, 52); c.quadraticCurveTo(-26, 34, -37, 21); c.closePath(); }; twoToneSplit(c, p, lit ? ['#ffe27a', '#f9c93c'] : ['#8d97a8', '#7a8496'], 0); c.beginPath(); c.moveTo(-15, 48); c.lineTo(-17, 4); c.lineTo(0, 18); c.lineTo(17, 4); c.lineTo(15, 48); stroke(c, lit ? '#fff8d8' : '#c4cbd6', 6); for (const [y, w] of [[56, 24], [68, 21], [80, 13]]) { rrect(c, -w, y, 2 * w, 9, 4); c.fillStyle = '#7f8897'; c.fill(); }
      if (lit) for (let i = 0; i < 7; i++) { const a = -Math.PI + i / 6 * Math.PI, l = 18 + 7 * Math.sin(t * 12 + i); line(c, Math.cos(a) * 74, -16 + Math.sin(a) * 74, Math.cos(a) * (74 + l), -16 + Math.sin(a) * (74 + l), '#ffdf6e', 8); } });
  },
  ideaCard(c, t, o) {                                      // horizontal card with an icon: {x, y, w, h, ink, at, out, title, icon(c, t), from}
    const u = clamp((t - o.at) / .42), e = Ease.back(u, 1.25); if (u <= 0) return; const out = Ease.in(clamp((t - (o.out ?? 1e9)) / .25)); c.save(); c.globalAlpha = 1 - out; c.translate(o.x + (1 - e) * 1000 * (o.from || -1), o.y); c.rotate((1 - e) * -.12 * (o.from || -1) + wobble(t, o.at + .3, .02, 15, 5)); const sq = wobble(t, o.at + .28, .05, 18, 6); c.scale((1 + sq) * (o.k || 1), (1 - sq) * (o.k || 1));
    const box = () => rrect(c, -o.w / 2, -o.h / 2, o.w, o.h, o.h * .28); softShadow(c, box, 14, .4); twoToneSplit(c, box, INK[o.ink], 0); c.save(); rrect(c, -o.w / 2 + 16, -o.h / 2 + 14, o.w - 32, 10, 5); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(); c.restore();
    circle(c, -o.w / 2 + o.h * .56, 0, o.h * .37); c.fillStyle = o.disc || '#0c1a2f'; c.fill(); c.save(); c.translate(-o.w / 2 + o.h * .56, 0); o.icon(c, t - o.at); c.restore(); c.font = `italic 900 ${o.size || 84}px Studio`; const room = o.w - o.h * 1.14, tw = c.measureText(o.title).width, f = Math.min(1, room / tw); put(c, -o.w / 2 + o.h * 1.0 + room / 2, 0, f, 0, () => fontText(c, o.title, 0, (o.size || 84) * .35, o.size || 84, o.text || '#0c1a2f')); c.restore();
  },
  bookmark(c, t, o) {                                      // {x, y, s, at, fill, out}: outline first, colour rises at `fill`
    const k = popK(t, o.at, o.out, .4, 2.2) * (o.s || 1), p = () => poly(c, [[-80, -130], [80, -130], [80, 130], [0, 62], [-80, 130]]), f = Ease.inOut(clamp((t - o.fill) / .5)); put(c, o.x, o.y, k, wobble(t, o.at + .1, .2, 13, 5) + wobble(t, o.fill + .45, .12, 16, 5), () => { softShadow(c, p, 14, .4); p(); c.fillStyle = '#16243c'; c.fill(); c.save(); p(); c.clip(); const y = 130 - f * 270; if (f > 0) { c.beginPath(); c.moveTo(-90, 140); for (let x = -90; x <= 90; x += 10) c.lineTo(x, y + Math.sin(x * .06 + t * 12) * 9 * (1 - f)); c.lineTo(90, 140); c.closePath(); c.save(); c.clip(); c.fillStyle = INK.yellow[0]; c.fillRect(-90, -140, 90, 290); c.fillStyle = INK.yellow[1]; c.fillRect(0, -140, 90, 290); c.restore(); } c.restore(); p(); stroke(c, '#ffffff', 13); });
  },
  commentBar(c, t, o) {                                    // {x, y, w, at, out, text, times: [...], sent}
    const k = Ease.back(clamp((t - o.at) / .4), 1.3), e = Ease.in(clamp((t - (o.out ?? 1e9)) / .25)); if (t < o.at || e >= 1) return; const w = o.w, h = 118, n = o.times.filter(q => t >= q).length; c.save(); c.translate(o.x, o.y); c.scale(lerp(.2, 1, k) * (1 - e), k * (1 - e)); const box = () => rrect(c, -w / 2, -h / 2, w, h, h / 2); softShadow(c, box, 10, .4); box(); c.fillStyle = '#ffffff'; c.fill(); box(); stroke(c, n === o.text.length ? INK.yellow[0] : '#cdd6e2', 7);
    c.save(); c.translate(-w / 2 + h / 2 + 4, 0); twoToneSplit(c, () => circle(c, 0, 0, 41), INK.purple, 0); circle(c, 0, -9, 14); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(0, 31, 26, Math.PI, TAU); c.fill(); c.restore();
    if (!n) fontText(c, 'Add a comment…', -w / 2 + 122, 15, 44, '#93a0b2', 'left'); else { fontText(c, o.text.slice(0, n), -w / 2 + 122, 23, 66, '#141c2e', 'left'); }
    if (t % .6 < .36 || (n && n < o.text.length)) { c.font = 'italic 900 66px Studio'; const x = -w / 2 + 130 + (n ? c.measureText(o.text.slice(0, n)).width : -4); line(c, x, -28, x, 28, INK.blue[0], 6); }
    const s = popK(t, o.sent ?? o.times[o.times.length - 1] + .08, 1e9, .3, 2.4); put(c, w / 2 - h / 2 - 2, 0, .75 + .25 * s, 0, () => { twoToneSplit(c, () => circle(c, 0, 0, 41), s > 0 ? INK.blue : ['#c6d0dc', '#b7c2d0'], 0); poly(c, [[-17, -19], [24, 0], [-17, 19], [-8, 0]]); c.fillStyle = '#fff'; c.fill(); }); c.restore();
  },
  tile(c, t, o) { const k = popK(t, o.at, o.out, .3, 2.6), b = Math.sin(t * 2.4 + o.i * .9) * 5; put(c, o.x, o.y + b, k * (o.s || 1), (o.rot || 0) + wobble(t, o.at, .35, 15, 6), () => { const box = () => rrect(c, -66, -80, 132, 160, 22); softShadow(c, box, 11, .4); twoToneSplit(c, box, INK.cream, 0); rrect(c, -66, 62, 132, 18, 9); c.fillStyle = INK[o.ink][1]; c.fill(); fontText(c, o.l, -3, 34, 112, INK[o.ink][1]); }); },
  book(c, t, o) {                                          // guidebook, 300 x 400 around the origin
    const k = popK(t, o.at, o.out, .42, 1.9) * (o.s || 1); put(c, o.x, o.y, k, (o.rot || 0) + wobble(t, o.at + .1, .2, 12, 4.5), () => { const box = () => rrect(c, -150, -200, 300, 400, 16); softShadow(c, box, 18, .4); rrect(c, -138, -190, 304, 396, 14); c.fillStyle = '#e9dfc8'; c.fill(); for (let i = 0; i < 4; i++) line(c, 154, -176 + i * 3, 154 + i * 2.5, 192, 'rgba(120,100,70,.3)', 1.5); twoToneSplit(c, box, ['#1f7a63', '#186450'], 0); c.fillStyle = '#12503f'; c.fillRect(-150, -200, 26, 400);
      rrect(c, -108, -178, 238, 356, 10); stroke(c, INK.gold[0], 6); fontText(c, 'REMEMBER', 11, -108, 41, '#fff6dc'); fontText(c, 'EVERY', 11, -58, 46, '#fff6dc'); fontText(c, 'NAME', 11, 14, 72, INK.yellow[0]); c.save(); c.translate(11, 104); c.scale(.36, .36); c.rotate(-.05); g.nameTag(c, { name: 'YOU', shadow: false }); c.restore();
      const f = popK(t, o.free ?? o.at + .3, 1e9, .32, 2.6); put(c, -92, -200, f, -.14 + wobble(t, o.free ?? 0, .3, 14, 5), () => { const p = () => rrect(c, -78, -36, 156, 72, 36); softShadow(c, p, 7, .35); twoToneSplit(c, p, INK.green, 0); fontText(c, 'FREE', 0, 17, 48, '#0b2a17'); }); });
  },
};
