// Every clip in the acting library, one small performer per clip. Use it to check changes to the rig.
const SHOW = ['smile', 'grin', 'wink', 'headTilt', 'nod', 'shakeHead', 'lookAround', 'listen', 'surprise', 'confusion', 'confidence', 'nervous', 'laugh', 'raiseFinger', 'point', 'explain', 'present', 'wave', 'shrug', 'think', 'hold', 'offer', 'walk', 'popIn'];
EPISODE({ captions: false, shots: ['patrick-jane', 'mia', 'waiter'].map((who, k) => ({ start: k * 2.4, end: k * 2.4 + 2.4, env: 'sheet', setup(s) {
  s.camera.handheld(0); SHOW.forEach((n, i) => { const a = s.actor(who, { x: 135 + (i % 4) * 270, y: 300 + Math.floor(i / 4) * 312, s: .175, seed: i + 1 }); a.play(n, .2, 2, n === 'walk' ? { dx: 60 } : {}); if (n === 'hold') a.hold('R', who === 'waiter' ? 'tray' : 'teacup'); });
}, front(c) { SHOW.forEach((n, i) => fontText(c, n, 135 + (i % 4) * 270, 334 + Math.floor(i / 4) * 312, 24, '#1d2a3d')); } })) });
