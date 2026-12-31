// transitions.js: u runs 0..1, the cut happens at .5. a = outgoing picture, b = incoming (only with needsBoth).
TRANSITIONS.whip = { dur: .4, draw(o, live, _, u) { const p = u < .5 ? Ease.in(u * 2) : 1 - Ease.out(u * 2 - 1); smear(o, live, p * 300, (u < .5 ? -1 : 1) * p * 420); } };
TRANSITIONS.fade = { dur: .5, needsBoth: true, draw(o, a, b, u) { o.save(); reset(o); o.drawImage(a, 0, 0); o.globalAlpha = Ease.sine(u); o.drawImage(b, 0, 0); o.restore(); } };
TRANSITIONS.punch = { dur: .3, draw(o, live, _, u) { const k = 1 + (u < .5 ? Ease.in(u * 2) * .25 : (1 - Ease.out(u * 2 - 1)) * .12); o.save(); reset(o); o.translate(540, 900); o.scale(k, k); o.drawImage(live, -540, -900); o.restore(); } };
// a dark shape passes close to the lens and hides the cut
TRANSITIONS.foreground = { dur: .7, needsBoth: true, draw(o, a, b, u) { const x = lerp(-900, 1980, u); o.save(); reset(o); o.drawImage(a, 0, 0); o.beginPath(); o.rect(0, 0, x, H); o.clip(); o.drawImage(b, 0, 0); o.restore(); o.save(); reset(o); const g = o.createLinearGradient(x - 420, 0, x + 420, 0); g.addColorStop(0, 'rgba(7,9,22,0)'); g.addColorStop(.25, '#070916'); g.addColorStop(.75, '#070916'); g.addColorStop(1, 'rgba(7,9,22,0)'); o.fillStyle = g; o.fillRect(x - 420, 0, 840, H); o.restore(); } };
// match cut: iris closing/opening on a shared point, e.g. an eye to a clock
TRANSITIONS.iris = { dur: .7, needsBoth: true, draw(o, a, b, u) { o.save(); reset(o); o.drawImage(a, 0, 0); circle(o, 540, 820, Ease.inOut(u) * 1300); o.clip(); o.drawImage(b, 0, 0); o.restore(); } };
// a coloured disc grows from a point and the next scene follows inside it. trOpts: {color, x, y}
TRANSITIONS.wipe = { dur: .62, needsBoth: true, draw(o, a, b, u, q) {
  const x = q.x ?? 540, y = q.y ?? 860, R = 1560, lead = Ease.inOut(clamp(u * 1.45)) * R, trail = Ease.inOut(clamp(u * 1.45 - .45)) * R; o.save(); reset(o); o.drawImage(a, 0, 0);
  circle(o, x, y, lead); o.fillStyle = q.color || '#3aa7e8'; o.fill(); circle(o, x, y, lerp(trail, lead, .55)); o.fillStyle = q.color2 || '#bfe6fb'; o.fill();
  if (trail > 1) { circle(o, x, y, trail); o.clip(); o.drawImage(b, 0, 0); } o.restore(); } };
// fly through the outgoing picture into the next one
TRANSITIONS.zoom = { dur: .34, draw(o, live, _, u, q) {
  const k = u < .5 ? 1 + Ease.in(u * 2) * 1.5 : lerp(.72, 1, Ease.out(u * 2 - 1)), n = 9, x = q.x ?? 540, y = q.y ?? 860; o.save(); reset(o); if (k < 1) { o.drawImage(live, 0, 0); }
  for (let i = 0; i < n; i++) { const z = k * (1 + (i / (n - 1) - .5) * .1 * Math.sin(Math.PI * u)); o.setTransform(z, 0, 0, z, x - x * z, y - y * z); o.globalAlpha = 1 / (i + 1); o.drawImage(live, 0, 0); } o.restore(); } };
// a burst of light covers the cut. trOpts: {rgb}
TRANSITIONS.flash = { dur: .5, draw(o, live, _, u, q) {
  const k = u < .5 ? Ease.in(u * 2) : 1 - Ease.sine(u * 2 - 1), rgb = q.rgb || '255,206,84'; o.save(); reset(o); o.drawImage(live, 0, 0); o.fillStyle = `rgba(${rgb},${k * .55})`; o.fillRect(0, 0, W, H);
  o.fillStyle = radial(o, 540, 860, 300 + k * 1300, [[0, `rgba(255,250,226,${k})`], [.55, `rgba(${rgb},${k * .9})`], [1, `rgba(${rgb},0)`]]); o.fillRect(0, 0, W, H); o.restore(); } };
