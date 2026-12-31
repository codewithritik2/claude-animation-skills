// _wardrobe.js: the shared skeleton measurements and garments. All numbers are read off the reference sheet, in reference pixels.
// Torso frame: origin = hip centre (y = -457 above the floor). Head frame: origin = head centre.
const BODY = {
  headRx: 222, headRy: 192, headUp: 228, neckR: 37, torso: 432,           // headUp = neck base to head centre
  shoulder: 158, shoulderY: -358, upperArm: 158, foreArm: 181, armR: 41, elbowR: 37, wristR: 33, handR: 34,
  hip: 72, thigh: 205, shin: 199, thighR: 68, kneeR: 61, ankleR: 55, ankle: 54, stance: 76,
};
const FACE = { eyeX: 74.5, eyeY: 35, eyeR: 21, mouthY: 117, mouthW: 47, mouthLine: 14 };
const CHARACTER = (name, d) => { CHARACTERS[name] = { ...d, name, rest: d.rest || {}, body: { ...BODY, ...d.body }, face: { ...FACE, ...d.face } }; };
const mirrorPts = pts => pts.concat(pts.slice().reverse().map(([x, y]) => [-x, y]));   // left half of an outline -> whole outline

const Wear = {
  shirt(c, C) { twoToneSplit(c, () => poly(c, mirrorPts([[-74, -432], [-149, -399], [-150, -100]])), C.colors.shirt, 0); },
  trousersTop(c, C) { const B = C.body, top = -20, o = B.hip + B.thighR; twoToneSplit(c, () => poly(c, mirrorPts([[-o, top], [-o + 1, 14], [-3, 30]])), C.colors.leg, 0); },
  // o: half width at shoulder and hem, V depth, hem outline (left half), buttons [y...]
  waistcoat(c, C, o) {
    const K = C.colors; twoToneSplit(c, () => poly(c, mirrorPts([[0, o.vee], ...(o.lapel ? [o.lapel] : []), [-o.neck, o.neckY], [-o.shoulder, o.shoulderY], ...o.hem])), K.vest, 0);
    for (const y of o.buttons) { circle(c, 0, y, o.buttonR || 7.5); c.fillStyle = K.button; c.fill(); }
    for (const [x, y] of o.pockets || []) line(c, x - 25, y, x + 25, y, K.pocket, 9.5);
  },
  openCollar(c, C) {
    const K = C.colors; poly(c, [[-37, -434], [37, -434], [0, -356]]); c.save(); c.clip(); c.fillStyle = K.skin[0]; c.fillRect(-60, -440, 60, 100); c.fillStyle = K.skin[1]; c.fillRect(0, -440, 60, 100); c.restore();
    poly(c, [[-75, -441], [-26, -429], [-34, -396], [-47, -365]]); c.fillStyle = K.collar[0]; c.fill(); poly(c, [[75, -441], [26, -429], [34, -396], [47, -365]]); c.fillStyle = K.collar[1]; c.fill();
  },
  bowTie(c, C) { const K = C.colors.bow, y = -431; for (const s of [-1, 1]) { poly(c, [[0, y - 5], [s * 39, y - 18], [s * 39, y + 19], [0, y + 6]]); c.fillStyle = K[0]; c.fill(); } circle(c, 0, y, 10); c.fillStyle = K[1]; c.fill(); },
  watchChain(c, C, p) {                                   // button to lower-left pocket; the middle swings with the body
    const w = p.chainSway; c.beginPath(); c.moveTo(-2, -126); c.quadraticCurveTo(-42 + w * .6, -88 + Math.abs(w) * .12, -82, -83); stroke(c, '#c69c38', 7.5);
    c.setLineDash([3, 19]); stroke(c, '#8f6a1f', 7.5); c.setLineDash([]);
  },
  shoe(c, C, p, s) {                                      // toe points outward; along the walk when striding
    const K = C.colors, d = p.stride > .3 ? Math.sign(p.turn || 1) : s, g = C.body.ankle, i = s < 0 ? 0 : 1, sole = K.sole ? 13 : 0; c.scale(d, 1);
    c.beginPath(); c.moveTo(-65, g - sole); c.lineTo(-65, 26); c.quadraticCurveTo(-63, 6, -50, 0); c.lineTo(56, 0); c.bezierCurveTo(78, 2, 96, 20, 97, g - sole); c.closePath(); c.fillStyle = K.shoe[i]; c.fill();
    if (sole) { rrect(c, -67, g - 14, 167, 14, 5); c.fillStyle = K.sole[i]; c.fill(); }
  },
};
