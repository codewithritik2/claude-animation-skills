// CHAR-001 Patrick Jane. Traced by measurement from the full-body reference sheet (centre x = 512, floor y = 1497).
// Hair = overlapping curls [x, y, radius, tone (0 rim, 1 front), swing]. Order matters: later curls sit on top.
const PJ_CURLS = [
  [-4, -245, 107, 0, .5], [-136, -190, 112, 0, .5], [122, -183, 109, 0, .5], [-200, -69, 118, 0, .55], [204, -97, 97, 0, .55], [-235, 25, 60, 0, .95], [233, -16, 56, 0, .95],
  [-46, -97, 98, 0, .15], [70, -97, 85, 0, .15],
  [4, -236, 102, 1, .46], [-4, -205, 100, 1, .42], [-107, -200, 101, 1, .42], [128, -190, 100, 1, .42], [-192, -105, 100, 1, .48], [211, -93, 73, 1, .5], [-218, -10, 65, 1, .85], [0, -178, 130, 1, .1], [-90, -130, 90, 1, .1],
  [-46, -110, 97, 1, .15], [70, -110, 84, 1, .15], [130, -190, 98, 1, .3], [-132, -72, 50, 0, .25], [-138, -84, 48, 1, .25],
  [164, -54, 60, 0, .3], [164, -65, 58, 1, .3], [120, -120, 80, 1, .15],
];
const PJ_SHINE = [[-170, -240, -137, -278, -80, -277, .45], [-37, -306, 18, -340, 77, -302, .5], [114, -255, 163, -264, 186, -226, .45], [-275, -88, -271, -135, -232, -155, .5], [-161, -99, -147, -126, -112, -126, .25]];
CHARACTER('patrick-jane', {
  id: 'CHAR-001', title: 'Patrick Jane',
  colors: {
    skin: ['#f7c89e', '#e4b58b'], eye: '#1d1919', mouth: '#743616', mouthOpen: ['#843819', '#6b2c12'],
    hair: ['#e3af45', '#cd9b35'], hairRim: ['#ce9930', '#b68422'], shine: ['#fdebbd', '#f3e0ad'],
    shirt: ['#f4f3f4', '#dfddde'], sleeve: ['#f0efef', '#e4e2e3'], collar: ['#f8f7f8', '#e8e6e7'],
    vest: ['#3f3c4b', '#312f38'], pocket: '#26252c', button: '#1a1a1d', leg: ['#3d3944', '#312f38'], shoe: ['#714220', '#63391b'], sole: ['#4c2a11', '#432510'],
  },
  rest: { smile: .5, smirk: .72, shL: .075, elL: .03, shR: .075, elR: .03 },
  draw: {
    hair(c, C, p) {
      const K = C.colors, w = p.hairSway, t = p.turn * 20, tr = q => [q * w + t * (.6 + q), Math.abs(w) * .1 * q];
      for (const tone of [0, 1]) { const all = PJ_CURLS.map((k, i) => ({ k, i })).filter(({ k, i }) => tone === 0 ? k[3] === 0 && i < 9 : i >= 9);
        if (tone === 0) twoToneSplit(c, () => { c.beginPath(); all.forEach(({ k: [x, y, r, , q] }) => { const [dx, dy] = tr(q); c.moveTo(x + dx + r, y + dy); c.arc(x + dx, y + dy, r, 0, TAU); }); }, K.hairRim, t);
        else for (const { k: [x, y, r, f, q] } of all) { const [dx, dy] = tr(q); twoToneSplit(c, () => circle(c, x + dx, y + dy, r), f ? K.hair : K.hairRim, t); } }
      for (const [x0, y0, cx, cy, x1, y1, q] of PJ_SHINE) { const [dx, dy] = tr(q); c.beginPath(); c.moveTo(x0 + dx, y0 + dy); c.quadraticCurveTo(cx + dx, cy + dy, x1 + dx, y1 + dy); stroke(c, K.shine[(x0 + x1) / 2 < 20 ? 0 : 1], 15); }
    },
    pelvis: Wear.trousersTop, torso: Wear.shirt,
    clothing(c, C) { Wear.waistcoat(c, C, { vee: -263, lapel: [-38, -390], neck: 73, neckY: -432, shoulder: 149, shoulderY: -400, hem: [[-152, -4], [-79, 13], [-52, -8]], buttons: [-232, -180, -129, -77], pockets: [[-81, -194], [80, -194], [-81, -80], [80, -80]] }); Wear.openCollar(c, C); },
    accessories: Wear.watchChain, shoe: Wear.shoe,
  },
});
