// Contact sheet for the supporting cast: compare with the character sheet.
EPISODE({ captions: false, shots: [{ start: 0, end: 2, env: 'sheet', setup(s) {
  s.camera.handheld(0); const o = { y: 860, s: .42, breathe: 0, sway: 0, blink: false }; ['detective', 'reporter', 'bystander', 'manager'].forEach((n, i) => { const a = s.actor(n, { ...o, x: 145 + i * 265 }); if (n === 'reporter') a.hold('R', 'mic').play('hold', -1, 9, { x: 30, y: -210 }); });
  [['detective', 'point'], ['reporter', 'surprise'], ['bystander', 'gasp'], ['patrick-jane', 'shh']].forEach(([n, k], i) => s.actor(n, { ...o, y: 1700, x: 145 + i * 265 }).play(k, -1, 4)); } },
  { start: 2, end: 4, env: 'office', setup(s) { s.actor('patrick-jane', { x: 290, y: SEAT_Y }); s.actor('bystander', { x: 762, y: SEAT_Y }).play('cupEar', 1, 4); } },
  { start: 4, end: 6, env: 'office', envOpts: { table: false, doorOpen: () => 1 }, setup(s) { s.actor('patrick-jane', { x: 290, s: .6 }); s.actor('reporter', { x: 720, s: .6 }); } },
] });
