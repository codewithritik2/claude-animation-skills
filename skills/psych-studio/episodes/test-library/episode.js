// Contact sheets for the cast and the acting clips added in Episode 01.
EPISODE({ captions: false, shots: [
  { start: 0, end: 2, env: 'sheet', setup(s) { s.camera.handheld(0); const o = { y: 900, s: .37, breathe: 0, sway: 0, blink: false }; s.actor('guard', { ...o, x: 140 }); s.actor('waiter', { ...o, x: 405 }).hold('R', 'tray').play('hold', -1, 9, { x: 120 }); s.actor('suspect', { ...o, x: 675 }).play('nervous', -1.2, 3); s.actor('mia', { ...o, x: 930 });
    s.actor('guard', { ...o, x: 270, y: 1650, s: .43 }).play('grin', -1, 9); s.actor('suspect', { ...o, x: 800, y: 1650, s: .43 }).play('grin', -1, 9); } },
  { start: 2, end: 4, env: 'sheet', setup(s) { s.camera.handheld(0); const L = ['raiseTwo', 'raiseThree', 'stern', 'closeEyes', 'stare', 'recoil', 'relax', 'warmSmile', 'curious', 'chuckle', 'chatter', 'place']; s.L = L;
    L.forEach((n, i) => s.actor(['patrick-jane', 'mia'][i % 4 > 1 ? 1 : 0], { x: 135 + i % 4 * 270, y: 480 + Math.floor(i / 4) * 480, s: .28, seed: i + 1 }).play(n, .2, 1.7)); }, front(c, S) { S.shot.L.forEach((n, i) => fontText(c, n, 135 + i % 4 * 270, 520 + Math.floor(i / 4) * 480, 28, '#1d2a3d')); } },
] });
