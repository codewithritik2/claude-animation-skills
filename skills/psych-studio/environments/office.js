// office.js: an after-hours office with a city window (Episode 03). Same lamp, table and depths as the interview room.
// envOpts: day (working hours: pale sky, flat light) | table: false (standing set with floor; adds a door on the right) | doorOpen: t => 0..1 | clock: t => hours turned | onTable(c, S)
const OFFICE_DOOR = { x: 810, y: 622, w: 250, h: 824 };
ENVIRONMENT('office', { floorY: 1485,
  back(c, S) {
    const { cam, o, t } = S, navy = ENVIRONMENTS['navy-room'], day = o.day, stand = o.table === false; c.fillStyle = day ? '#31536c' : '#13253d'; c.fillRect(0, 0, W, H);
    atDepth(c, cam, .8, () => {
      c.fillStyle = day ? '#3a607a' : '#142a45'; c.fillRect(-700, -700, 2500, 2700); for (let i = -4; i < 12; i++) { c.fillStyle = day ? 'rgba(255,255,255,.03)' : 'rgba(120,160,200,.035)'; c.fillRect(i * 170, -700, 85, 2200); }
      c.fillStyle = day ? '#2b4a60' : '#0e1e33'; c.fillRect(-700, 1040, 2500, 900); c.fillStyle = '#97743a'; c.fillRect(-700, 1028, 2500, 12); c.fillStyle = '#b8924c'; c.fillRect(-700, 1028, 2500, 4);
      this.window(c, t, day); if (stand) this.door(c, o.doorOpen ? o.doorOpen(S.T) : 0); else this.shelf(c, t); if (o.wallClock !== false) ENVIRONMENTS['interview-room'].clock(c, 560, 600, 70, o.clock ? o.clock(S.T) : S.T / 60);
      if (!day) glow(c, 540, 820, 780, '170,140,84', .25); else glow(c, 120, 640, 900, '170,210,240', .22);
    });
    if (!day) navy.lampLight(c, S); if (stand) navy.stage(c, S); atDepth(c, cam, .97, () => dust(c, t, [250, 260, 580, 900], 20)); navy.lampBody(c, S);
  },
  window(c, t, day) {
    const x = -110, y = 400, w = 470, h = 470; rrect(c, x - 16, y - 16, w + 32, h + 32, 10); c.fillStyle = '#b5843a'; c.fill(); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    const q = c.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, day ? '#9fd0ee' : '#101c40'); q.addColorStop(1, day ? '#dff1f8' : '#4a3a68'); c.fillStyle = q; c.fillRect(x, y, w, h); if (day) { for (const [a, b, s] of [[40, 90, 1], [300, 150, .8]]) { const cx = x + (a + t * 6) % (w + 120) - 60; for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 24], [-34, 8, 22]]) { circle(c, cx + dx * s, y + b + dy * s, r * s); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); } } } else { circle(c, x + 380, y + 86, 34); c.fillStyle = '#fdf0bd'; c.fill(); glow(c, x + 380, y + 86, 150, '250,230,170', .35); }
    const R = rng(21); let bx = x - 10; while (bx < x + w) { const bw = 54 + R() * 46, bh = 120 + R() * 190; c.fillStyle = day ? '#7ba3bb' : '#0c1530'; c.fillRect(bx, y + h - bh, bw - 5, bh); for (let r = 0; r < bh / 34 - 1; r++) for (let k = 0; k < 3; k++) { const on = R(); c.fillStyle = day ? 'rgba(255,255,255,.28)' : on > .48 ? `rgba(255,208,110,${.55 + .25 * Math.sin(t * .6 + on * 40)})` : 'rgba(90,110,160,.16)'; c.fillRect(bx + 9 + k * (bw - 18) / 3, y + h - bh + 14 + r * 34, 9, 14); } bx += bw; } c.restore();
    line(c, x + w / 2, y, x + w / 2, y + h, '#b5843a', 11); line(c, x, y + h * .42, x + w, y + h * .42, '#b5843a', 11); rrect(c, x - 30, y + h + 12, w + 60, 20, 5); c.fillStyle = '#94692b'; c.fill();
  },
  shelf(c, t) {
    for (const [y, seed] of [[560, 3], [742, 8]]) { rrect(c, 790, y + 104, 420, 17, 4); c.fillStyle = '#8a5532'; c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(796, y + 121, 408, 7); const R = rng(seed), cols = ['#a63b43', '#3f7fb0', '#d8a340', '#4b8a62', '#7a5fb0', '#d9d2bd']; let x = 806; while (x < 1010) { const w = 20 + R() * 16, h = 66 + R() * 34; c.fillStyle = cols[Math.floor(R() * 6)]; c.fillRect(x, y + 104 - h, w, h); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w * .55, y + 104 - h, w * .45, h); x += w + 3; } }
    c.save(); c.translate(1060, 664); for (let i = 0; i < 5; i++) { c.save(); c.rotate((i - 2) * .42 + Math.sin(t * .9 + i) * .025); ellipse(c, 0, -74, 15, 44); c.fillStyle = i % 2 ? '#3f8a5a' : '#357a4f'; c.fill(); c.restore(); } twoToneSplit(c, () => poly(c, [[-31, -40], [31, -40], [22, 0], [-22, 0]]), ['#d9793f', '#bd6330'], 0); c.restore();
  },
  door(c, k) {
    const q = OFFICE_DOOR; rrect(c, q.x - 18, q.y - 18, q.w + 36, q.h + 20, 6); c.fillStyle = '#94692b'; c.fill(); c.fillStyle = '#f3d79a'; c.fillRect(q.x, q.y, q.w, q.h); glow(c, q.x + q.w / 2, q.y + q.h / 2, 420, '255,214,140', .5 * k); const w = q.w * (1 - .72 * k); c.fillStyle = '#6b4029'; c.fillRect(q.x + q.w - w, q.y, w, q.h); c.fillStyle = '#5b3521'; for (const y of [50, 430]) { rrect(c, q.x + q.w - w + w * .15, q.y + y, w * .7, 320, 8); c.fill(); } circle(c, q.x + q.w - w + 24, q.y + 410, 12); c.fillStyle = '#f7c93a'; c.fill();
    rrect(c, q.x + 60, q.y - 92, 130, 54, 8); c.fillStyle = '#1f7a4c'; c.fill(); fontText(c, 'EXIT', q.x + 123, q.y - 51, 42, '#eafff0');
  },
  light(c, S) { if (!S.o.day) return ENVIRONMENTS['navy-room'].light(c, S); atDepth(c, S.cam, 1, () => { c.fillStyle = 'rgba(70,110,140,.13)'; c.fillRect(-900, -600, 2900, 2800); }); },
  front(c, S) { if (S.o.table !== false) ENVIRONMENTS['interview-room'].front(c, S); },
});
