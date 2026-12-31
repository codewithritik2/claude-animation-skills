// core.js: maths, easing, deterministic randomness, shapes, two-tone shading, registries.
// Every visual is a pure function of time, so any frame can be rendered on its own and in any order.
// Several helpers are adapted from skills/stick-figure/engine/template/web/lib.js (MIT, Artem Novitckii).
const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
const SAFE = { top: 250, bottom: H - 420, left: 90, right: W - 150 };          // Instagram Reels interface

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const Ease = {
  linear: t => t,
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  sine: t => .5 - .5 * Math.cos(Math.PI * t),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  outExpo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
  back: (t, c = 1.4) => 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2),
};
function kf(t, keys, fn = Ease.sine) {                    // [[time, value, easing?], ...], value = number or array
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b, e] = keys[i + 1];
    if (t <= t1) { const k = (e || fn)(inv(t0, t1, t)); return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], k)) : lerp(a, b, k); }
  }
  return keys[keys.length - 1][1];
}
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
const drift = (t, seed = 0) => Math.sin(t * .83 + seed) * .55 + Math.sin(t * 1.37 + seed * 2.1) * .3 + Math.sin(t * 2.11 + seed * .7) * .15;
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// ---- registries: files in /characters, /animations, /environments ... add themselves here
const CHARACTERS = {}, CLIPS = {}, ENVIRONMENTS = {}, PROPS = {}, TRANSITIONS = {}, SYMBOLS = {};
const need = (reg, name, kind) => { if (!reg[name]) throw new Error(`unknown ${kind} "${name}". Available: ${Object.keys(reg).join(', ')}`); return reg[name]; };

// ---- shapes
const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(.01, r), 0, TAU); };
const ellipse = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), a, 0, TAU); };
const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
const stroke = (c, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const line = (c, x1, y1, x2, y2, col, w) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); stroke(c, col, w); };
function capsule(c, x1, y1, r1, x2, y2, r2) {             // tapered limb segment
  const a = Math.atan2(y2 - y1, x2 - x1), d = Math.hypot(x2 - x1, y2 - y1), k = Math.acos(clamp((r1 - r2) / (d || 1), -1, 1));
  c.beginPath(); c.arc(x1, y1, r1, a + k, a - k + TAU); c.arc(x2, y2, r2, a - k, a + k); c.closePath();
}
// Two-tone shading. `split`: hard vertical line at x. `shift`: lit copy pushed left, leaves a shaded right edge.
function twoToneSplit(c, draw, [lit, dark], x, slant = 0) {
  draw(); c.fillStyle = lit; c.fill();
  c.save(); draw(); c.clip(); c.fillStyle = dark; poly(c, [[x + slant, -4000], [4000, -4000], [4000, 4000], [x - slant, 4000]]); c.fill(); c.restore();
}
function twoToneShift(c, draw, [lit, dark], dx, dy = 0) {
  draw(); c.fillStyle = dark; c.fill();
  c.save(); draw(); c.clip(); c.translate(-dx, -dy); draw(); c.fillStyle = lit; c.fill(); c.restore();
}
const mkCanvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
function fontText(c, s, x, y, size, col, align = 'center', font = 'Studio') { c.font = `italic 900 ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y); }

// Two-bone IK. Angles: 0 = straight down, positive = away from the body on that side. bend: which way the joint folds.
function ik(side, sx, sy, tx, ty, l1, l2, bend = 1) {
  const vx = tx - sx, vy = ty - sy, d = clamp(Math.hypot(vx, vy), Math.abs(l1 - l2) + .01, (l1 + l2) * .999999);
  const at = Math.atan2(side * vx, vy);
  const al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const be = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return [at - bend * al, bend * (Math.PI - be)];
}
// Damped spring that chases signal(time). Returns how far it trails behind: this is what drives hair, chain and skirt.
function springLag(signal, t, freq = 2.2, damp = .28, window = 1.2) {
  const n = 72, h = window / n, w = TAU * freq; let x = signal(t - window), v = 0;
  for (let i = 1; i <= n; i++) { const s = signal(t - window + i * h); v += (w * w * (s - x) - 2 * damp * w * v) * h; x += v * h; }
  return x - signal(t);
}
