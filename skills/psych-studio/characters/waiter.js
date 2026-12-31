// CHAR-003 Waiter. Measured from the line-up sheet (centre x = 1232.5, floor y = 1001, 1 sheet pixel = 1.5 units).
CHARACTER('waiter', {
  id: 'CHAR-003', title: 'Waiter',
  colors: {
    skin: ['#e3aa79', '#d29967'], eye: '#191717', mouth: '#7e3d19', mouthOpen: ['#7a3517', '#5f2810'], hair: ['#222222', '#191a19'], shine: '#454544',
    shirt: ['#ffffff', '#ececec'], sleeve: ['#efefef', '#e6e6e6'], vest: ['#292929', '#1a1a1a'], button: '#4b4b4b', bow: ['#262626', '#1a1a1a'], leg: ['#272727', '#212120'], shoe: ['#121212', '#0d0d0d'],
  },
  body: { headRx: 230, headRy: 208, headUp: 258, neckR: 46, shoulder: 176, hip: 80, stance: 78, thighR: 77, kneeR: 69, ankleR: 62, ankle: 66, thigh: 199, shin: 193, handR: 37, wristR: 32 },
  face: { eyeX: 78, eyeY: 59, eyeR: 20, mouthY: 129, mouthW: 55, mouthLine: 13 },
  rest: { smile: 1.15, shL: .1, elL: .04, shR: .1, elR: .04 },
  draw: {
    hair(c, C, p) {
      const B = C.body, t = p.turn * 26, K = C.colors;
      twoToneSplit(c, () => { c.beginPath(); c.moveTo(-B.headRx, 28); c.ellipse(0, 0, B.headRx + .8, B.headRy + .8, 0, Math.PI - .13, TAU + .13); c.quadraticCurveTo(220, -32, 191 + t * .5, -67); c.bezierCurveTo(120 + t, -122, 20 + t, -138, -55 + t, -125); c.lineTo(-76 + t, -71); c.lineTo(-115 + t, -122); c.bezierCurveTo(-170 + t * .5, -88, -212, -40, -B.headRx + 2, 28); c.closePath(); }, K.hair, t);
      c.beginPath(); c.moveTo(17 + t, -178); c.quadraticCurveTo(95 + t, -188, 154 + t, -150); stroke(c, K.shine, 13);
    },
    pelvis: Wear.trousersTop, torso: Wear.shirt,
    clothing(c, C) { twoToneSplit(c, () => poly(c, [[-60, -458], [60, -458], [40, -380], [0, -285], [-40, -380]]), C.colors.shirt, 0); poly(c, [[-46, -462], [46, -462], [46, -446], [0, -436], [-46, -446]]); c.fillStyle = C.colors.skin[0]; c.save(); c.clip(); c.fillRect(-60, -470, 60, 60); c.fillStyle = C.colors.skin[1]; c.fillRect(0, -470, 60, 60); c.restore(); Wear.waistcoat(c, C, { vee: -287, neck: 58, neckY: -458, shoulder: 168, shoulderY: -422, hem: [[-168, 8], [0, 8]], buttons: [-218, -144, -69], buttonR: 9 }); },
    accessories: Wear.bowTie, shoe: Wear.shoe,
  },
});
