// interview-room.js: the interview room (Episode 02) and the evidence wall. Same lamp, palette and depths as the navy room.
// Actors stand behind the table and read as seated: use s.actor(name, { y: SEAT_Y }). envOpts:
//   onTable(c, S): draws on the table top, in scene coordinates, in front of the actors.   clock: t => hours turned (default: real slow time)
const SEAT_Y = 1600, TABLE = { back: 1196, front: 1262, x0: -564, x1: 1644 };
let _tiles = null;
ENVIRONMENT('interview-room', { floorY: 1485,
  back(c, S) {
    const { cam, o, t } = S, navy = ENVIRONMENTS['navy-room']; c.fillStyle = '#10272e'; c.fillRect(0, 0, W, H);
    if (!_tiles) { _tiles = new Path2D(); for (let r = 0; r < 14; r++) for (let q = -5; q < 12; q++) _tiles.roundRect(q * 190 + (r & 1 ? 95 : 0) + 5, -260 + r * 96 + 5, 180, 86, 6); }
    atDepth(c, cam, .8, () => {
      c.fillStyle = '#0f252c'; c.fillRect(-700, -700, 2500, 2700); c.fillStyle = 'rgba(96,140,140,.085)'; c.fill(_tiles);
      c.fillStyle = '#0c1c25'; c.fillRect(-700, 1040, 2500, 900); c.fillStyle = '#97743a'; c.fillRect(-700, 1028, 2500, 12); c.fillStyle = '#b8924c'; c.fillRect(-700, 1028, 2500, 4);
      this.blinds(c, t); this.chart(c); if (o.wallClock !== false) this.clock(c, 540, 640, 74, o.clock ? o.clock(S.T) : S.T / 60);
      glow(c, 540, 820, 780, '150,140,84', .24);
    });
    navy.lampLight(c, S); atDepth(c, cam, .97, () => dust(c, t, [250, 260, 580, 900], 22)); navy.lampBody(c, S);
  },
  blinds(c, t) {                                           // window blinds with street light behind the slats
    rrect(c, -70, 430, 300, 420, 8); c.fillStyle = '#b5843a'; c.fill(); c.fillStyle = '#0a1420'; c.fillRect(-56, 444, 272, 392);
    for (let i = 0; i < 11; i++) { const y = 452 + i * 35; c.fillStyle = `rgba(110,170,215,${.34 + .05 * Math.sin(t * .8 + i * .5)})`; c.fillRect(-56, y, 272, 9); c.fillStyle = '#1d3645'; c.fillRect(-56, y + 9, 272, 24); }
    line(c, 186, 446, 186, 700, 'rgba(230,225,205,.5)', 3); circle(c, 186, 704, 7); c.fillStyle = '#d9d2bd'; c.fill();
  },
  chart(c) { for (let i = 0; i < 7; i++) { const y = 470 + i * 66; line(c, 846, y, i % 2 ? 1000 : 1140, y, 'rgba(220,226,214,.2)', i % 2 ? 3 : 6); } },   // height lines
  clock(c, x, y, r, h) {
    c.save(); c.translate(x, y); circle(c, 5, 12, r); c.fillStyle = 'rgba(2,6,14,.4)'; c.fill(); circle(c, 0, 0, r); c.fillStyle = '#b5843a'; c.fill(); twoToneSplit(c, () => circle(c, 0, 0, r * .84), ['#efe6d2', '#d9ceb6'], 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, Math.sin(a) * r * .66, -Math.cos(a) * r * .66, Math.sin(a) * r * .74, -Math.cos(a) * r * .74, '#4a3a2a', i % 3 ? 3 : 6); }
    const hand = (a, l, w, col) => line(c, 0, 0, Math.sin(a * TAU) * r * l, -Math.cos(a * TAU) * r * l, col, w); hand(.78 + h / 12, .4, 8, '#2a2230'); hand(h, .58, 6, '#2a2230'); const s = Math.floor(h * 60 * 1.0001), f = clamp((h * 60 - s) / .14); hand((s - 1 + Ease.back(f, 2)) / 60, .66, 3, '#d63c4a'); circle(c, 0, 0, 6); c.fillStyle = '#2a2230'; c.fill(); c.restore();
  },
  light(c, S) { ENVIRONMENTS['navy-room'].light(c, S); },
  front(c, S) {
    const { cam, o } = S, q = TABLE; atDepth(c, cam, 1, () => {
      let g0 = c.createLinearGradient(0, q.front, 0, 1720); g0.addColorStop(0, '#5a3320'); g0.addColorStop(1, '#25130d'); c.fillStyle = g0; c.fillRect(q.x0 + 30, q.front, q.x1 - q.x0 - 60, 900);
      for (let i = 0; i < 8; i++) { rrect(c, q.x0 + 74 + i * 262, q.front + 62, 226, 330, 12); stroke(c, 'rgba(20,9,5,.38)', 6); }
      c.fillStyle = 'rgba(10,4,2,.35)'; c.fillRect(q.x0 + 30, q.front + 20, q.x1 - q.x0 - 60, 16);
      poly(c, [[q.x0 + 46, q.back], [q.x1 - 46, q.back], [q.x1, q.front], [q.x0, q.front]]); c.fillStyle = '#8a5532'; c.fill(); c.save(); c.clip(); c.save(); c.translate(540, 1230); c.scale(1, .1); c.fillStyle = radial(c, 0, 0, 560, [[0, 'rgba(255,196,120,.55)'], [1, 'rgba(255,190,110,0)']]); c.fillRect(-700, -700, 1400, 1400); c.restore();
      for (let i = 0; i < 5; i++) line(c, q.x0, q.back + 9 + i * 14, q.x1, q.back + 9 + i * 14, 'rgba(62,32,16,.16)', 2); c.restore(); c.fillStyle = '#6b3d24'; c.fillRect(q.x0, q.front, q.x1 - q.x0, 22); c.fillStyle = '#a56a40'; c.fillRect(q.x0, q.front, q.x1 - q.x0, 4);
      if (o.onTable) o.onTable(c, S);
    });
  },
});
// evidence wall: a framed cork board in the navy room. Pin cards in the shot's back(c, S), in scene coordinates.
const CORK = { x: 70, y: 268, w: 890, h: 780 };
ENVIRONMENT('evidence', { floorY: 1485,
  back(c, S) {
    const navy = ENVIRONMENTS['navy-room'], q = CORK; navy.back(c, { ...S, o: { ...S.o, frames: [] } }); atDepth(c, S.cam, 1, () => {
      rrect(c, q.x - 14, q.y + 4, q.w + 44, q.h + 44, 16); c.fillStyle = 'rgba(2,6,14,.45)'; c.fill(); twoToneSplit(c, () => rrect(c, q.x - 20, q.y - 20, q.w + 40, q.h + 40, 16), ['#b5843a', '#94692b'], 515); twoToneSplit(c, () => c.beginPath() || c.rect(q.x, q.y, q.w, q.h), ['#8a5f3a', '#7a5231'], 515);
      const R = rng(9); c.save(); c.beginPath(); c.rect(q.x, q.y, q.w, q.h); c.clip(); for (let i = 0; i < 260; i++) { circle(c, q.x + R() * q.w, q.y + R() * q.h, 1.5 + R() * 3.5); c.fillStyle = i % 2 ? 'rgba(50,26,12,.2)' : 'rgba(255,214,160,.11)'; c.fill(); } c.restore(); glow(c, 515, 480, 620, '255,190,110', .3); });
  },
  light(c, S) { ENVIRONMENTS['navy-room'].light(c, S); },
});
