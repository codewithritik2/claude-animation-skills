// navy-room.js: the dark navy demonstration room, laid out from the reference video's opening shot (its pixels x 1.5).
// Depths: wall .8, stage 1 at the performers' feet, lamp .94, foreground 1.6.
const ENVIRONMENT = (n, d) => { ENVIRONMENTS[n] = d; };
const NAVY = { floorY: 1485, wallPar: .8, lampPar: .94, wallY: 1436, edgeY: 1528, lamp: { x: 540, y: 190 } };
const NAVY_FRAMES = [{ x: 48, y: 580, w: 276, h: 270, symbol: 'eye', ink: '#6ec6ee', scale: .5 }, { x: 990, y: 532, r: 118, symbol: 'star', ink: '#cf9a45', scale: .56 }];
let _paper = null, _fg = null;
function wallpaperPath() {                                 // columns of slim diamonds, two sizes, offset by half a step
  const d = new Path2D(), dia = (x, y, w, h) => { d.moveTo(x, y - h); d.lineTo(x + w, y); d.lineTo(x, y + h); d.lineTo(x - w, y); d.closePath(); };
  for (let i = -5; i < 16; i++) for (let j = -6; j < 13; j++) { const x = i * 106 + 10, y = j * 118 + (i & 1 ? 59 : 0); dia(x, y, 17, 43); }
  return d;
}
ENVIRONMENT('navy-room', {
  floorY: NAVY.floorY,
  back(c, S) {
    const { cam, o } = S, N = NAVY; _paper = _paper || wallpaperPath();
    c.fillStyle = '#12283b'; c.fillRect(0, 0, W, H);
    atDepth(c, cam, N.wallPar, () => {
      c.fillStyle = '#10243a'; c.fillRect(-600, -600, 2280, 2200); c.fillStyle = 'rgba(88,116,124,.19)'; c.fill(_paper);
      c.fillStyle = '#0d1f34'; c.fillRect(-600, 1146, 2280, 500);                                    // wainscot
      for (let i = -3; i < 9; i++) { rrect(c, i * 187 + 22, 1182, 142, 224, 12); stroke(c, '#0a192a', 5); rrect(c, i * 187 + 24, 1185, 142, 224, 12); stroke(c, 'rgba(70,104,134,.17)', 3); }
      c.fillStyle = 'rgba(2,8,16,.4)'; c.fillRect(-600, 1146, 2280, 12); c.fillStyle = '#97743a'; c.fillRect(-600, 1133, 2280, 13); c.fillStyle = '#b8924c'; c.fillRect(-600, 1133, 2280, 4);
      (o.frames || NAVY_FRAMES).forEach(f => framedSymbol(c, f));
      glow(c, 540, 800, 760, '150,140,84', .24);                                                    // lamplight on the wallpaper
    });
    if (o.party && ENVIRONMENTS.navyParty) ENVIRONMENTS.navyParty(c, S);
    this.lampLight(c, S); this.stage(c, S); atDepth(c, cam, .97, () => dust(c, S.t, [250, 260, 580, 1150], 24)); this.lampBody(c, S);   // dust stays behind the performers, so no specks on faces
  },
  stage(c, S) {                                            // wooden stage: lit top, dark front. The back edge moves with the wall.
    const { cam } = S, N = NAVY, P = (x, y, par) => project(cam, x, y, par), bp = lerp(N.wallPar, 1, .75), top = [P(-900, N.wallY, bp), P(1980, N.wallY, bp), P(1980, N.edgeY, 1.02), P(-900, N.edgeY, 1.02)];
    poly(c, top); c.fillStyle = '#7d4d2f'; c.fill(); c.save(); poly(c, top); c.clip();
    const R = rng(4); for (let i = 0; i < 9; i++) { const k = (i + .5) / 9, y = lerp(N.wallY, N.edgeY, k), par = lerp(bp, 1.02, k); line(c, ...P(-900, y, par), ...P(1980, y, par), 'rgba(62,32,16,.2)', 2 + R() * 2); }
    atDepth(c, cam, 1, () => { ellipse(c, 540, N.floorY - 2, 490, 42); c.fillStyle = 'rgba(226,160,96,.3)'; c.fill(); }); c.restore();
    line(c, ...top[0], ...top[1], '#3c2215', 5);
    const f = [P(-900, N.edgeY, 1.02), P(1980, N.edgeY, 1.02), P(1980, 2600, 1.02), P(-900, 2600, 1.02)], g = c.createLinearGradient(0, f[0][1], 0, f[0][1] + 460 * cam.z); g.addColorStop(0, '#5c3421'); g.addColorStop(1, '#2c1810'); poly(c, f); c.fillStyle = g; c.fill();
    c.save(); poly(c, f); c.clip(); atDepth(c, cam, 1.02, () => { const Q = rng(12); for (let i = 0; i < 34; i++) { const y = N.edgeY + 14 + i * 15, x = -500 + Q() * 1500, w = 200 + Q() * 700; line(c, x, y, x + w, y + (Q() - .5) * 4, 'rgba(24,10,5,.16)', 3); } glow(c, 540, N.edgeY, 520, '220,130,70', .16); }); c.restore(); line(c, ...f[0], ...f[1], '#8e5b38', 4);
  },
  swing: S => Math.sin(S.t * 1.3) * .008 * (S.o.lampSwing ?? 1),
  hang(c, S, fn) { const { x } = NAVY.lamp; atDepth(c, S.cam, NAVY.lampPar, () => { c.translate(x, -700); c.rotate(this.swing(S)); c.translate(-x, 700); fn(); }); },
  lampLight(c, S) {
    const { x, y } = NAVY.lamp; this.hang(c, S, () => {     // the visible beam: crisp edges as in the reference, with a softer core
      for (const [k, a] of [[1, .27], [.72, .1]]) { const g = c.createLinearGradient(0, y, 0, 1500); g.addColorStop(0, `rgba(170,170,118,${a * 1.35})`); g.addColorStop(.6, `rgba(140,146,104,${a})`); g.addColorStop(1, `rgba(120,120,90,${a * .3})`); poly(c, [[x - 128 * k, y], [x + 128 * k, y], [x + 505 * k, 1500], [x - 505 * k, 1500]]); c.fillStyle = g; c.fill(); }
    });
  },
  lampBody(c, S) {
    const { x, y } = NAVY.lamp; this.hang(c, S, () => {
      line(c, x, -900, x, y - 88, '#0a1220', 8); twoToneSplit(c, () => poly(c, [[x - 82, y - 90], [x + 82, y - 90], [x + 134, y], [x - 134, y]]), ['#e3982f', '#c07a22'], x);
      line(c, x - 133, y - 1, x + 133, y - 1, '#7e4d14', 3); ellipse(c, x, y + 1, 82, 17); c.fillStyle = '#fdf0bd'; c.fill(); glow(c, x, y + 8, 240, '255,220,140', .5);
    });
  },
  light(c, S) {                                            // painted on the characters only: warm from above, cool towards the floor
    atDepth(c, S.cam, 1, () => {
      const { x, y } = NAVY.lamp; let g = c.createLinearGradient(0, 480, 0, 1500); g.addColorStop(0, 'rgba(14,22,44,.03)'); g.addColorStop(.5, 'rgba(14,22,44,.1)'); g.addColorStop(1, 'rgba(14,22,44,.38)'); c.fillStyle = g; c.fillRect(-900, -600, 2900, 2800);
      c.fillStyle = radial(c, x, y, 820, [[0, 'rgba(255,196,96,.3)'], [.6, 'rgba(255,190,100,.08)'], [1, 'rgba(255,190,100,0)']]); c.fillRect(-900, -600, 2900, 2800);
      g = c.createLinearGradient(x - 640, 0, x + 640, 0); g.addColorStop(0, 'rgba(8,14,32,.55)'); g.addColorStop(.32, 'rgba(8,14,32,0)'); g.addColorStop(.68, 'rgba(8,14,32,0)'); g.addColorStop(1, 'rgba(8,14,32,.55)'); c.fillStyle = g; c.fillRect(-900, -600, 2900, 2800);
    });
  },
  front(c, S) {
    if (!S.o.foreground) return;                            // optional out-of-focus plant for parallax-heavy shots
    if (!_fg) { _fg = mkCanvas(700, 700); const k = _fg.getContext('2d'); k.filter = 'blur(9px)'; k.fillStyle = '#060b16'; k.translate(350, 660); for (const [a, l, w] of [[-1.05, 330, 46], [-.62, 440, 50], [-.2, 500, 48], [.2, 470, 46], [.58, 400, 50], [1, 320, 44]]) { k.save(); k.rotate(a); k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(w * 1.5, -l * .55, 0, -l); k.quadraticCurveTo(-w * 1.5, -l * .55, 0, 0); k.fill(); k.restore(); } }
    atDepth(c, S.cam, 1.6, () => { c.translate(-60, 1500); c.rotate(Math.sin(S.t * .7) * .008); c.drawImage(_fg, -330, 0, 620, 620); });
  },
});
ENVIRONMENT('sheet', { plain: true, floorY: 1485, back(c) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); } });   // blank set for character sheets
