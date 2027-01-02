// Checks the Episode 04 additions against Ash's pictures: street, sedan, photo, cafe.
EPISODE({ captions: false, shots: [
  { start: 0, end: 1, env: 'ristorante', envOpts: { car: () => ({ x: 540, lights: 0 }) } },
  { start: 1, end: 2, env: 'sheet', setup(s) { s.camera.handheld(0); }, front(c) { c.save(); c.translate(540, 700); c.scale(.58, .58); drawSedan(c); c.restore(); c.save(); c.translate(290, 1300); g.photo(c, { w: 440 }); c.translate(500, 0); g.photo(c, { w: 440, flip: 0 }); c.restore(); } },
  { start: 2, end: 3, env: 'cafe', setup(s) { s.actor('patrick-jane', { x: 290, y: SEAT_Y }); s.actor('mia', { x: 770, y: SEAT_Y }); } },
  { start: 3, end: 4, env: 'ristorante', envOpts: { car: () => ({ x: 560 }) }, setup(s) { s.actor('mia', { x: 540, s: .3 }); s.actor('patrick-jane', { x: 250, y: 1640, s: .66 }); } },
] });
