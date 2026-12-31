// props.js: things characters hold (hand frame: origin = wrist, level with the floor) and symbols for frames and cards.
const PROP = (n, d) => { PROPS[n] = typeof d === 'function' ? { draw: d } : d; };
const palm = (A, r = 34) => [A.s * Math.sin(A.a) * r * .85, Math.cos(A.a) * r * .85];        // centre of the round hand
PROP('tray', { draw(c, A, p) {                                // measured from the line-up sheet
  const [x, y] = palm(A, 37); c.translate(x + 3, y - 45);
  const tip = clamp((p ? p.chainSway : 0) / 45, -1, 1) * 9;                          // the drinks lag behind the tray
  for (const [gx, col] of [[-48, '#fcc419'], [45, '#d5484f']]) { poly(c, [[gx - 24, -122], [gx + 24, -122], [gx + 17, -12], [gx - 17, -12]]); c.fillStyle = '#f3f3f3'; c.fill(); poly(c, [[gx - 20, -94 - tip], [gx + 20, -94 + tip], [gx + 15, -14], [gx - 15, -14]]); c.fillStyle = col; c.fill(); }
  twoToneSplit(c, () => ellipse(c, 0, 0, 163, 19), ['#dbd9d9', '#c8c8c7'], 0); ellipse(c, 0, -5, 150, 11); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
} });
PROP('teacup', { draw(c, A, p) {                           // the cup and saucer from the reference video
  const [x, y] = palm(A); c.translate(x, y - 34); poly(c, [[-92, -10], [92, -10], [70, 8], [-70, 8]]); c.fillStyle = '#e9e7ea'; c.fill();
  for (const [a, b] of [[-96, -84], [-48, -36]]) { c.fillStyle = '#e3e1e4'; c.fillRect(56, a, 26, b - a); } c.fillRect(72, -96, 11, 60);
  twoToneSplit(c, () => poly(c, [[-66, -132], [66, -132], [50, -10], [-50, -10]]), ['#f4f3f4', '#d9d7da'], 0); c.fillStyle = '#6b3d20'; c.fillRect(-64, -132, 128, 14);
  if (p.time != null) for (const [x0, ph] of [[-22, 0], [18, 1.9]]) {                  // steam: two ribbons that rise, bend and thin out
    for (let i = 0; i < 15; i++) { const q = i / 15, r = q + 1 / 15, X = v => x0 + Math.sin(v * 7 - p.time * 3.1 + ph) * (6 + v * 20) - v * p.chainSway * .5, Y = v => -140 - v * 175; line(c, X(q), Y(q), X(r), Y(r), `rgba(240,244,250,${.5 * Math.sin(Math.PI * Math.min(1, q * 1.05 + .08))})`, 11 - q * 5); }
  }
} });
PROP('card', { draw(c, A) { const [x, y] = palm(A); c.translate(x, y - 74); rrect(c, -44, -62, 88, 124, 10); c.fillStyle = '#f6f1e4'; c.fill(); c.scale(.32, .32); SYMBOLS.triangle(c, '#4fd06d'); } });

// Symbols sit in a box of about 200 x 200 around the origin.
const starPts = (r, k = .42, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
SYMBOLS.star = (c, k) => { poly(c, starPts(96)); c.fillStyle = k; c.fill(); };
SYMBOLS.triangle = (c, k) => { poly(c, [[0, -70], [76, 60], [-76, 60]]); stroke(c, k, 18); };
SYMBOLS.eye = (c, k) => { c.beginPath(); c.moveTo(-88, 0); c.quadraticCurveTo(0, -84, 88, 0); c.quadraticCurveTo(0, 84, -88, 0); c.closePath(); stroke(c, k, 10); circle(c, 0, 0, 27); c.fillStyle = k; c.fill(); circle(c, -8, -8, 8); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); };
SYMBOLS.psi = (c, k) => { c.beginPath(); c.moveTo(-58, -58); c.bezierCurveTo(-56, 20, -40, 32, 0, 32); c.bezierCurveTo(40, 32, 56, 20, 58, -58); stroke(c, k, 15); line(c, 0, -76, 0, 78, k, 15); };
SYMBOLS.spiral = (c, k) => { c.beginPath(); for (let a = 0; a < TAU * 3.2; a += .12) c.lineTo(Math.cos(a) * a * 3.7, Math.sin(a) * a * 3.7); stroke(c, k, 9); };
SYMBOLS.echo = (c, k) => { for (const x of [-50, -5, 40]) { c.beginPath(); c.moveTo(x - 14, -56); c.quadraticCurveTo(x + 38, 0, x - 14, 56); stroke(c, k, 15); } };
function framedSymbol(c, f) {                              // {x, y, w, h | r, symbol, ink}: gold frame, dark mat
  c.save(); c.translate(f.x, f.y); const o = f.r ? () => circle(c, 0, 0, f.r) : () => rrect(c, -f.w / 2, -f.h / 2, f.w, f.h, 10), t = f.line || 15;
  c.save(); c.translate(6, 14); o(); c.fillStyle = 'rgba(2,6,14,.35)'; c.fill(); c.restore(); o(); c.fillStyle = '#0d1522'; c.fill();
  c.beginPath(); f.r ? c.arc(0, 0, f.r - t / 2, 0, TAU) : c.roundRect(-f.w / 2 + t / 2, -f.h / 2 + t / 2, f.w - t, f.h - t, 5); c.strokeStyle = '#b5843a'; c.lineWidth = t; c.stroke();
  const k = (f.scale || .5) * (f.r ? f.r / 100 : Math.min(f.w, f.h) / 200); c.scale(k, k); need(SYMBOLS, f.symbol, 'symbol')(c, f.ink); c.restore();
}
SYMBOLS.tag = (c, k) => { rrect(c, -84, -56, 168, 112, 18); stroke(c, k, 14); c.fillStyle = k; c.fillRect(-84, -56, 168, 38); line(c, -44, 20, 44, 20, k, 16); };   // name tag
