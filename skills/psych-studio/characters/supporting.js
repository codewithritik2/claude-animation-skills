// Supporting cast from Ash's second character sheet: detective, reporter, bystander, manager.
// Measured from the sheet (head half-width = 180 sheet pixels at 4x, 1 pixel = 1.31 units), fitted to the studio skeleton so every clip works on them.
const SUPPORT = { headRx: 236, headRy: 206, headUp: 250, neckR: 46, shoulder: 172, hip: 78, stance: 78, thighR: 76, kneeR: 68, ankleR: 62, ankle: 64, thigh: 200, shin: 193, handR: 35, wristR: 36, armR: 44, elbowR: 41 };
const Extra = {
  ears(c, C) { for (const s of [-1, 1]) { circle(c, s * 228, 26, 27); c.fillStyle = C.colors.skin[s < 0 ? 0 : 1]; c.fill(); } },
  // side-parted short hair with a raised crown
  shortHair(c, C, p) {
    const t = p.turn * 26, w = p.hairSway * .25, K = C.colors; Extra.ears(c, C);
    twoToneSplit(c, () => { c.beginPath(); c.moveTo(-226, 26); c.bezierCurveTo(-242, -70, -216, -132, -168 + w, -158); c.bezierCurveTo(-140 + w, -208, -66 + w, -226, w, -226); c.bezierCurveTo(74 + w, -226, 140 + w, -206, 166 + w, -158); c.bezierCurveTo(216, -132, 242, -70, 226, 26); c.quadraticCurveTo(164 + t * .6, -14, 140 + t, -92); c.quadraticCurveTo(t, -84, -146 + t, -94); c.quadraticCurveTo(-160 + t * .6, -16, -226, 26); c.closePath(); }, K.hair, t);
    c.beginPath(); c.moveTo(-138 + t + w, -166); c.quadraticCurveTo(-110 + t + w, -190, -62 + t + w, -196); stroke(c, K.shine, 15);
  },
  tie(c, col, y0, len) { poly(c, [[-20, y0], [20, y0], [13, y0 + 34], [-13, y0 + 34]]); c.fillStyle = col[0]; c.fill(); twoToneSplit(c, () => poly(c, [[-13, y0 + 32], [13, y0 + 32], [27, y0 + len - 30], [0, y0 + len], [-27, y0 + len - 30]]), col, 0); },
  collar(c, K) { for (const s of [-1, 1]) { poly(c, [[s * 64, -440], [s * 20, -432], [0, -408], [s * 44, -366]]); c.fillStyle = K.collar[s < 0 ? 0 : 1]; c.fill(); } },
};
CHARACTER('detective', {
  id: 'CHR-006', title: 'Detective',
  colors: { skin: ['#fdc78f', '#f2b67c'], eye: '#141113', mouth: '#8a3f17', mouthOpen: ['#843819', '#6b2c12'], hair: ['#232222', '#191818'], shine: '#4a4949', shirt: ['#f6f6f8', '#e4e4ea'], collar: ['#ffffff', '#ececf1'], tie: ['#26447e', '#1b3364'], jacket: ['#23283a', '#1b1f2e'], sleeve: ['#252a3d', '#1c2030'], lapel: '#151927', gold: ['#fbc33a', '#e8a92a'], leg: ['#232838', '#1c202d'], shoe: ['#17161a', '#101013'] },
  body: SUPPORT, face: { eyeX: 88, eyeY: 50, eyeR: 24, mouthY: 127, mouthW: 46, mouthLine: 12 },
  rest: { smile: .35, smirk: 0, shL: .1, elL: .02, shR: .1, elR: .02 },
  draw: {
    hair: Extra.shortHair, pelvis: Wear.trousersTop, torso: Wear.shirt,
    clothing(c, C) { const K = C.colors; Extra.tie(c, K.tie, -424, 250); twoToneSplit(c, () => poly(c, mirrorPts([[0, -178], [-76, -436], [-108, -432], [-170, -398], [-172, 18], [0, 18]])), K.jacket, 0); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 78, -434); c.lineTo(s * 112, -350); c.lineTo(s * 88, -334); c.lineTo(s * 104, -316); c.lineTo(0, -178); stroke(c, K.lapel, 5); } line(c, 0, -176, 0, 16, K.lapel, 5); Extra.collar(c, K); },
    accessories(c, C) { const K = C.colors.gold; c.save(); c.translate(96, -254); const p = () => poly(c, [[-36, -44], [36, -44], [36, 20], [0, 50], [-36, 20]]); twoToneSplit(c, p, K, 0); poly(c, [[0, -20], [17, 0], [0, 20], [-17, 0]]); c.fillStyle = '#ffe49a'; c.fill(); c.restore(); },
    shoe: Wear.shoe,
  },
});
CHARACTER('manager', {
  id: 'CHR-007', title: 'Manager',
  colors: { skin: ['#fdc78f', '#f2b67c'], eye: '#141113', mouth: '#8a3f17', mouthOpen: ['#843819', '#6b2c12'], hair: ['#9a9a9a', '#868686'], shine: '#c9c9c9', tache: ['#8b8b8b', '#7a7a7a'], shirt: ['#ececee', '#d9d9dc'], sleeve: ['#d2d2d4', '#bfbfc2'], collar: ['#ffffff', '#ececf1'], tie: ['#6f5a80', '#58466a'], vest: ['#414144', '#343437'], button: '#232325', pocket: '#2a2a2d', leg: ['#3d3d40', '#323235'], shoe: ['#17161a', '#101013'] },
  body: SUPPORT, face: { eyeX: 88, eyeY: 42, eyeR: 24, mouthY: 136, mouthW: 40, mouthLine: 12 },
  rest: { smile: .2, smirk: 0, shL: .1, elL: .02, shR: .1, elR: .02 },
  draw: {
    faceTop(c, C, p) { const x = p.turn * C.body.headRx * .22, y = 112 + p.nod * 22 - p.open * 8, u = Math.max(0, p.smile) * 8; twoToneSplit(c, () => { c.beginPath(); c.moveTo(x - 78, y + 26 - u); c.bezierCurveTo(x - 72, y - 26, x - 26, y - 30, x, y - 14); c.bezierCurveTo(x + 26, y - 30, x + 72, y - 26, x + 78, y + 26 - u); c.quadraticCurveTo(x + 36, y + 10, x, y + 12); c.quadraticCurveTo(x - 36, y + 10, x - 78, y + 26 - u); c.closePath(); }, C.colors.tache, x); },
    hair: Extra.shortHair, pelvis: Wear.trousersTop, torso: Wear.shirt,
    clothing(c, C) { const K = C.colors; Extra.tie(c, K.tie, -424, 156); Wear.waistcoat(c, C, { vee: -262, neck: 68, neckY: -434, shoulder: 158, shoulderY: -400, hem: [[-162, 14], [0, 14]], buttons: [-200, -140, -80] }); rrect(c, 62, -300, 66, 36, 4); stroke(c, K.pocket, 6); Extra.collar(c, K); },
    shoe: Wear.shoe,
  },
});
const BY_CURLS = [[-226, 70, 44], [226, 70, 44], [-238, 0, 48], [238, 0, 48], [-224, -74, 54], [224, -74, 54], [-184, -140, 58], [184, -140, 58], [-122, -192, 60], [122, -192, 60], [-44, -222, 60], [44, -222, 60], [0, -150, 120], [-110, -116, 88], [110, -116, 88], [-176, -62, 50], [176, -62, 50], [-130, -62, 40], [130, -62, 40], [-62, -66, 46], [62, -66, 46], [0, -74, 44]];
CHARACTER('bystander', {
  id: 'CHR-008', title: 'Bystander',
  colors: { skin: ['#fdc78f', '#f2b67c'], eye: '#141113', mouth: '#8a3f17', mouthOpen: ['#843819', '#6b2c12'], hair: ['#4f2d1d', '#412417'], shine: '#7a5745', glass: '#26282e', knit: ['#3f5f41', '#345037'], sleeve: ['#416243', '#375439'], rib: ['#2f4833', '#273d2b'], leg: ['#3c4557', '#323a4a'], shoe: ['#17161a', '#101013'] },
  body: { ...SUPPORT, headRx: 222 }, face: { eyeX: 82, eyeY: 42, eyeR: 22, mouthY: 120, mouthW: 44, mouthLine: 12 },
  rest: { smile: .35, smirk: 0, shL: .1, elL: .02, shR: .1, elR: .02 },
  draw: {
    faceTop(c, C, p) {                                     // round-square glasses travel with the face
      const x = p.turn * C.body.headRx * .22, y = C.face.eyeY + p.nod * 22, k = 1 - Math.abs(p.turn) * .12, col = C.colors.glass;
      for (const s of [-1, 1]) { rrect(c, x + s * 82 * k - 56 * k, y - 49, 112 * k, 98, 40); c.fillStyle = 'rgba(255,255,255,.13)'; c.fill(); stroke(c, col, 11); line(c, x + s * 138 * k, y - 20, x * .3 + s * 206, y - 26, col, 10); } line(c, x - 27 * k, y - 10, x + 27 * k, y - 10, col, 10);
    },
    hair(c, C, p) { const K = C.colors, t = p.turn * 22, w = p.hairSway; twoToneSplit(c, () => { c.beginPath(); for (const [x, y, r] of BY_CURLS) { const q = clamp((60 - y) / 280), dx = t * (y > -100 && Math.abs(x) < 150 ? 1 : .3) + w * q * .5; c.moveTo(x + dx + r, y); c.arc(x + dx, y, r, 0, TAU); } }, K.hair, t); for (const [x, y] of [[-176, -166], [-96, -226]]) { c.beginPath(); c.arc(x + w * .4, y + 8, 30, Math.PI * 1.1, Math.PI * 1.55); stroke(c, K.shine, 11); } },
    pelvis: Wear.trousersTop,
    torso(c, C) { const K = C.colors; twoToneSplit(c, () => poly(c, mirrorPts([[-60, -438], [-112, -434], [-168, -396], [-170, 22]])), K.knit, 0); twoToneSplit(c, () => c.beginPath() || c.rect(-170, -4, 340, 26), K.rib, 0); ellipse(c, 0, -438, 62, 30); c.save(); c.clip(); c.fillStyle = K.skin[0]; c.fillRect(-70, -480, 70, 90); c.fillStyle = K.skin[1]; c.fillRect(0, -480, 70, 90); c.restore(); c.beginPath(); c.ellipse(0, -438, 66, 34, 0, 0, Math.PI); stroke(c, K.rib[0], 11); },
    shoe: Wear.shoe,
  },
});
CHARACTER('reporter', {
  id: 'CHR-009', title: 'Reporter',
  colors: { skin: ['#fdc78f', '#f2b67c'], eye: '#141113', mouth: '#8a3f17', mouthOpen: ['#843819', '#6b2c12'], hair: ['#6b4029', '#573320'], back: ['#57331f', '#472918'], shine: '#a17f6a', coat: ['#dfc39a', '#d0b389'], sleeve: ['#dcbf95', '#cbad82'], seam: '#b3966b', top: ['#2e4057', '#253549'], skirt: ['#2b2b2f', '#222226'], leg: ['#fdc78f', '#f2b67c'], shoe: ['#4b2b1d', '#3c2116'] },
  body: { handsInFront: true, headRx: 208, headRy: 196, headUp: 232, neckR: 42, shoulder: 158, armR: 40, elbowR: 38, wristR: 35, handR: 34, hip: 62, stance: 66, thighR: 40, kneeR: 38, ankleR: 35, ankle: 58, thigh: 202, shin: 197 },
  face: { eyeX: 80, eyeY: 50, eyeR: 24, mouthY: 120, mouthW: 42, mouthLine: 12 },
  rest: { smile: .5, smirk: 0, shL: .1, elL: .03, shR: .1, elR: .03 },
  draw: {
    hairBack(c, C, p) { const w = p.hairSway; twoToneSplit(c, () => { c.beginPath(); for (const [x, y, r] of [[-176, 20, 66], [-188, 110, 62], [-178, 196, 74], [176, 20, 66], [188, 110, 62], [178, 196, 74]]) { const q = w * clamp(y / 200) * 1.1; c.moveTo(x + q + r, y); c.arc(x + q, y, r, 0, TAU); } c.moveTo(-170, 0); c.lineTo(170, 0); c.lineTo(150, 240); c.lineTo(-150, 240); c.closePath(); }, C.colors.back, 0); },
    hair(c, C, p) {
      const K = C.colors, t = p.turn * 24, w = p.hairSway; twoToneSplit(c, () => { c.beginPath(); c.moveTo(t * .6 + 10, -118); c.bezierCurveTo(-76 + t, -112, -96 + t, -10, -138 + t * .6, 26); c.lineTo(-140 + t * .3, 110); c.quadraticCurveTo(-178 + w * .4, 120, -214 + w * .4, 92); c.bezierCurveTo(-240, -60, -200, -222, 4, -226); c.bezierCurveTo(200, -222, 240, -60, 214 + w * .4, 92); c.quadraticCurveTo(178 + w * .4, 120, 140 + t * .3, 110); c.lineTo(138 + t * .6, 26); c.bezierCurveTo(96 + t, -10, 82 + t, -112, t * .6 + 10, -118); c.closePath(); }, K.hair, t);
      c.beginPath(); c.moveTo(-132 + t, -124); c.quadraticCurveTo(-106 + t, -172, -56 + t, -186); stroke(c, K.shine, 14); line(c, 50 + t, -208, 44 + t * .8, -122, K.back[0], 5);
    },
    torso(c, C) { const K = C.colors; twoToneSplit(c, () => poly(c, mirrorPts([[-90, 120], [-118, 262]])), K.skirt, 0); twoToneSplit(c, () => c.beginPath() || c.rect(-90, -430, 180, 460), K.top, 0); c.fillStyle = K.skirt[0]; c.fillRect(-70, -10, 140, 140); poly(c, [[-46, -440], [46, -440], [0, -396]]); c.fillStyle = K.skin[0]; c.fill(); },
    clothing(c, C, p) { const K = C.colors, w = p.clothSway * .5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 44, -436); c.lineTo(s * 108, -430); c.lineTo(s * 156, -396); c.quadraticCurveTo(s * 158, -100, s * 168 + w, 150); c.lineTo(s * 34 + w, 150); c.lineTo(s * 30, -290); c.closePath(); c.fillStyle = K.coat[s < 0 ? 0 : 1]; c.fill(); c.beginPath(); c.moveTo(s * 46, -434); c.lineTo(s * 104, -350); c.lineTo(s * 78, -336); c.lineTo(s * 92, -318); c.lineTo(s * 32, -250); stroke(c, K.seam, 5); } },
    shoe(c, C, p, s) { CHARACTERS.mia.draw.shoe(c, C, p, s); },
  },
});
PROP('mic', { draw(c, A) { const [x, y] = palm(A, 34); c.translate(x, y); rrect(c, -13, -30, 26, 104, 12); c.fillStyle = '#1b1b20'; c.fill(); rrect(c, -36, -152, 72, 84, 30); c.fillStyle = '#20232e'; c.fill(); for (let i = 0; i < 3; i++) line(c, -24, -136 + i * 18, 24, -136 + i * 18, 'rgba(255,255,255,.1)', 4); twoToneSplit(c, () => rrect(c, -46, -84, 92, 62, 7), ['#d6383d', '#b92d33'], 0); rrect(c, -10, -70, 20, 34, 4); c.fillStyle = '#ffffff'; c.fill(); } });
