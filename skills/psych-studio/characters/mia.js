// CHAR-002 Mia. Measured from the line-up sheet (centre x = 768, floor y = 1001, 1 sheet pixel = 1.5 units).
CHARACTER('mia', {
  id: 'CHAR-002', title: 'Mia',
  colors: {
    skin: ['#fad1a8', '#eec096'], eye: '#1d1919', mouth: '#7e3d19', mouthOpen: ['#843819', '#6b2c12'], hair: ['#2b2728', '#232021'],
    sleeve: ['#fad2ab', '#eec096'], leg: ['#f6cba2', '#edbf95'], dress: ['#0d79c5', '#065f9c'], shoe: ['#95161b', '#770f14'],
  },
  body: { handsInFront: true, headRx: 209, neckR: 44, shoulder: 166, armR: 27, elbowR: 23, wristR: 21, handR: 33, upperArm: 158, foreArm: 178, hip: 62, stance: 62, thighR: 33, kneeR: 32, ankleR: 30, ankle: 62, thigh: 200, shin: 196 },
  face: { eyeX: 73.5, eyeY: 61, eyeR: 19.5, mouthY: 128, mouthW: 46, mouthLine: 12 },
  rest: { smile: .55, shL: .06, elL: .03, shR: .06, elR: .03 },
  draw: {
    hair(c, C, p) {                                        // close cap that follows the skull; the hairline slides with the head turn
      const B = C.body, t = p.turn * 26; twoToneSplit(c, () => { c.beginPath(); c.moveTo(-B.headRx, 10); c.ellipse(0, 0, B.headRx + .8, B.headRy + .8, 0, Math.PI - .03, TAU + .03); c.bezierCurveTo(B.headRx - 22, -66, 88 + t, -109, t, -109); c.bezierCurveTo(-88 + t, -109, -B.headRx + 22, -66, -B.headRx, 10); c.closePath(); }, C.colors.hair, t * .9);
    },
    torso(c, C) { twoToneSplit(c, () => poly(c, mirrorPts([[-44, -440], [-86, -424], [-150, -398], [-140, -300]])), C.colors.skin, 0); },
    clothing(c, C, p) { const w = p.clothSway; twoToneSplit(c, () => { c.beginPath(); c.moveTo(0, -359); c.lineTo(-86, -426); c.lineTo(-144, -399); c.quadraticCurveTo(-158 + w * .1, -100, -199 + w, 155); c.quadraticCurveTo(w, 155 + Math.abs(w) * .12, 196 + w, 155); c.quadraticCurveTo(158 + w * .1, -100, 139, -399); c.lineTo(83, -426); c.closePath(); }, C.colors.dress, 0); },
    shoe(c, C, p, s) { const d = p.stride > .3 ? Math.sign(p.turn || 1) : s; c.scale(d, 1); c.beginPath(); c.moveTo(-41, 63); c.lineTo(-41, 40); c.quadraticCurveTo(-40, 14, -29, 0); c.lineTo(26, 0); c.bezierCurveTo(50, 4, 67, 26, 67, 63); c.closePath(); c.fillStyle = C.colors.shoe[s < 0 ? 0 : 1]; c.fill(); },
  },
});
