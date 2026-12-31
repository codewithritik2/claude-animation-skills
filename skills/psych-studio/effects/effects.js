// effects.js: light, glow, dust, texture and the final grade.
const _grain = [0, 1, 2, 3].map(k => { const g = mkCanvas(256, 256), c = g.getContext('2d'), d = c.createImageData(256, 256), R = rng(k + 11); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (R() - .5) * 130; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); return g; });
function radial(c, x, y, r, stops) { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; }
function glow(c, x, y, r, rgb, a) { c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = radial(c, x, y, r, [[0, `rgba(${rgb},${a})`], [.35, `rgba(${rgb},${a * .42})`], [1, `rgba(${rgb},0)`]]); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }
function dust(c, t, box, n = 26, seed = 5, rgb = '255,222,150') {
  const R = rng(seed), [x, y, w, h] = box; c.save(); c.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const a = R(), b = R(), sp = .3 + R(), r = 1.4 + R() * 2.6, px = x + ((a * w + Math.sin(t * .5 * sp + i) * 26) % w), py = y + ((b * h - t * 13 * sp) % h + h) % h, edge = Math.sin(Math.PI * (py - y) / h); circle(c, px, py, r); c.fillStyle = `rgba(${rgb},${(.18 + .3 * R()) * edge * (.6 + .4 * Math.sin(t * 1.7 * sp + i * 2))})`; c.fill(); }
  c.restore();
}
function grade(c, f) {
  c.save(); reset(c);
  c.fillStyle = (() => { const g = c.createRadialGradient(540, 880, 480, 540, 960, 1240); g.addColorStop(0, 'rgba(4,6,20,0)'); g.addColorStop(1, 'rgba(4,6,20,.5)'); return g; })(); c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'overlay';
  const tile = (k, a, ox, oy) => { c.save(); c.globalAlpha = a; c.fillStyle = c.createPattern(_grain[k], 'repeat'); c.translate(ox, oy); c.fillRect(-ox, -oy, W, H); c.restore(); };
  tile(0, .045, 0, 0);                                     // fixed paper texture
  tile(f % 4, .04, (f * 37) % 256, (f * 91) % 256);        // light moving film grain
  c.restore();
}
