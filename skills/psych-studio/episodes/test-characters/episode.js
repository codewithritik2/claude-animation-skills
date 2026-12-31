// The three characters on a blank sheet, in the same poses as the reference images.
EPISODE({ captions: false, shots: [{ start: 0, end: 2, env: 'sheet', setup(s) {
  const o = { y: 1100, s: .43, breathe: 0, sway: 0, blink: false };
  s.camera.handheld(0); s.actor('patrick-jane', { ...o, x: 190 }).play('raiseFinger', -1, 9, { over: 0 }).play('grin', -1, 9);
  s.actor('mia', { ...o, x: 540 }); s.actor('waiter', { ...o, x: 880 }).hold('R', 'tray').play('hold', -1, 9);
} }, { start: 2, end: 4, env: 'sheet', setup(s) { s.camera.handheld(0); s.actor('patrick-jane', { x: 540, y: 1700, s: 1, breathe: 0, sway: 0, blink: false }); } }] });
