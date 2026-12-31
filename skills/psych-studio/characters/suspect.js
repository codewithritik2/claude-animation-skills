// CHR-005 Suspect. Measured from the second line-up sheet (centre x = 1089, floor y = 800, 1 sheet pixel = 1.81 units).
const SPIKES = [[-233, 0], [-219, -177], [-163, -152], [-128, -243], [-65, -206], [-11, -272], [45, -206], [96, -268], [134, -192], [196, -224], [232, -46]];
CHARACTER('suspect', {
  id: 'CHR-005', title: 'Suspect',
  colors: {
    skin: ['#fbc79e', '#eeb68b'], eye: '#17151a', mouth: '#6e3216', mouthOpen: ['#843819', '#6b2c12'], hair: ['#503a2d', '#463226'], stubble: '#b97c55',
    suit: ['#f98a1f', '#dc6f15'], sleeve: ['#f6861d', '#e87c1a'], leg: ['#f98a22', '#f58220'], shoe: ['#17161c', '#111015'],
  },
  body: UNIFORM, face: { eyeX: 78, eyeY: 54, eyeR: 21, mouthY: 136, mouthW: 54, mouthLine: 13 },
  rest: { smile: -.1, smirk: 0, shL: .09, elL: .02, shR: .09, elR: .02 },
  draw: {
    faceTop(c, C, p) { const x = p.turn * C.body.headRx * .22, y = p.nod * 22; c.fillStyle = C.colors.stubble; for (const [a, b] of [[-78, 138], [-56, 165], [-19, 180], [24, 180], [60, 165], [90, 145], [105, 118], [-98, 116]]) { circle(c, x + a, y + b + p.open * 14 * (Math.abs(a) < 70 ? 1 : 0), 6); c.fill(); } },
    hair(c, C, p) {                                        // spikes bend with the head's momentum, tips more than roots
      const w = p.hairSway, t = p.turn * 24, q = ([x, y]) => [x + t * .6 + w * clamp(-(y + 120) / 150) * .8, y];
      twoToneSplit(c, () => poly(c, [...SPIKES.map(q), [136 + t, -138], [-122 + t, -118]]), C.colors.hair, t);
    },
    pelvis: Wear.trousersTop,
    torso(c, C) {
      const K = C.colors; twoToneSplit(c, () => poly(c, mirrorPts([[-60, -434], [-114, -432], [-172, -396], [-172, 16]])), K.suit, 0);
      poly(c, [[-46, -436], [46, -436], [0, -404]]); c.save(); c.clip(); c.fillStyle = K.skin[0]; c.fillRect(-60, -440, 60, 60); c.fillStyle = K.skin[1]; c.fillRect(0, -440, 60, 60); c.restore();
      twoToneSplit(c, () => rrect(c, -62, -308, 124, 84, 10), ['#ffffff', '#efeceb'], 0); fontText(c, '0417', 0, -247, 52, '#16151a');
    },
    shoe: Wear.shoe,
  },
});
