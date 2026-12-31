// CHR-004 Guard. Measured from the second line-up sheet (centre x = 289, floor y = 800, 1 sheet pixel = 1.81 units).
const UNIFORM = { headRx: 230, headRy: 208, headUp: 258, neckR: 46, shoulder: 176, hip: 80, stance: 78, thighR: 77, kneeR: 69, ankleR: 62, ankle: 66, thigh: 199, shin: 193, handR: 34, wristR: 34, armR: 42, elbowR: 38 };
const uniformTop = [[-60, -434], [-114, -432], [-172, -396], [-172, 20]];
CHARACTER('guard', {
  id: 'CHR-004', title: 'Guard',
  colors: {
    skin: ['#9a5529', '#85441f'], eye: '#17151a', mouth: '#6b3215', mouthOpen: ['#5c2510', '#481b0a'], tache: '#141216',
    shirt: ['#4a6cb5', '#3c5593'], sleeve: ['#4467b0', '#38508c'], belt: ['#1b1b22', '#131318'], gold: ['#fbc33a', '#e8a92a'], pocket: '#2f4680', cap: ['#26407c', '#1c3064'], band: ['#1f3568', '#162750'],
    leg: ['#2f2f43', '#27273a'], shoe: ['#101014', '#0b0b0e'],
  },
  body: UNIFORM, face: { eyeX: 78, eyeY: 52, eyeR: 21, mouthY: 134, mouthW: 47, mouthLine: 12 },
  rest: { smile: -.15, smirk: 0, shL: .09, elL: .02, shR: .09, elR: .02 },
  draw: {
    faceTop(c, C, p) {                                     // small moustache above the lip; the corners lift with a smile
      const x = p.turn * C.body.headRx * .22, y = C.face.mouthY - 25 + p.nod * 22 - p.open * 6, u = Math.max(0, p.smile) * 7; c.beginPath(); c.moveTo(x - 71, y + 14 - u); c.quadraticCurveTo(x - 40, y - 16, x, y - 14); c.quadraticCurveTo(x + 40, y - 16, x + 71, y + 14 - u); c.quadraticCurveTo(x, y + 13, x - 71, y + 14 - u); c.closePath(); c.fillStyle = C.colors.tache; c.fill();
    },
    hair(c, C, p) {                                        // the cap
      const K = C.colors, t = p.turn * 30, lift = -Math.abs(p.hairSway) * .08; c.translate(0, lift);
      twoToneSplit(c, () => { c.beginPath(); c.moveTo(-205, -124); c.lineTo(-216, -150); c.lineTo(-166, -221); c.quadraticCurveTo(-80, -262, t * .4, -282); c.quadraticCurveTo(80, -262, 170, -221); c.lineTo(216, -150); c.lineTo(205, -124); c.closePath(); }, K.cap, t);
      twoToneSplit(c, () => rrect(c, -208, -126, 416, 66, 10), K.band, t); c.fillStyle = 'rgba(8,14,34,.35)'; c.fillRect(-207, -98, 414, 7);
      poly(c, [[t, -242], [t + 31, -205], [t, -167], [t - 31, -205]]); c.fillStyle = K.gold[0]; c.fill(); c.save(); c.clip(); c.fillStyle = K.gold[1]; c.fillRect(t, -260, 60, 120); c.restore();
    },
    pelvis: Wear.trousersTop,
    torso(c, C) {
      const K = C.colors; twoToneSplit(c, () => poly(c, mirrorPts(uniformTop)), K.shirt, 0);
      poly(c, [[-46, -436], [46, -436], [0, -392]]); c.save(); c.clip(); c.fillStyle = K.skin[0]; c.fillRect(-60, -440, 60, 60); c.fillStyle = K.skin[1]; c.fillRect(0, -440, 60, 60); c.restore();
      rrect(c, 44, -318, 76, 62, 4); stroke(c, K.pocket, 6);
      poly(c, [[-117, -318], [-65, -318], [-65, -258], [-91, -236], [-117, -258]]); c.fillStyle = K.gold[0]; c.fill(); c.save(); c.clip(); c.fillStyle = K.gold[1]; c.fillRect(-91, -330, 40, 110); c.restore();
      twoToneSplit(c, () => c.beginPath() || c.rect(-170, -26, 340, 46), K.belt, 0); twoToneSplit(c, () => rrect(c, -29, -27, 58, 47, 4), K.gold, 0);
    },
    shoe: Wear.shoe,
  },
});
