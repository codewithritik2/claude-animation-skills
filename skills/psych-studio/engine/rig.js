// rig.js: the articulated skeleton. solveRig() turns a flat pose into joint positions, drawRig() draws every part separately.
// Units: 1 unit = 1 pixel of the CHAR-001 reference sheet (Patrick is 1469 units tall). Feet at y = 0, up is negative.
// L and R mean SCREEN left and right. Shading follows the reference: everything left of the body's centre is lit, right is dark.
// Pose = flat numbers, so any two poses can be blended channel by channel.
const REST = {
  x: 0, y: 0, lean: 0, squash: 0,                         // whole body
  hipX: 0, hipY: 0, spine: 0, shoulderTilt: 0, shrug: 0, breath: 0,
  headTilt: 0, headX: 0, headY: 0, turn: 0, nod: 0,       // turn -1..1 looks left/right
  shL: .16, elL: .1, wrL: 0, shR: .16, elR: .1, wrR: 0,   // arm angles in radians, positive = outward
  foreL: 1, foreR: 1,                                     // forearm length scale: below 1 = pointing at the viewer
  ikL: 0, ikLx: 0, ikLy: 0, ikLh: 0, ikR: 0, ikRx: 0, ikRy: 0, ikRh: 0,   // hand targets: x outward, y; ..h = 1 follows the head
  ikLg: 0, ikRg: 0, ikLb: 0, ikRb: 0,                                       // ..b = 1: elbow points down instead of out. ..g = 1: the hand target is measured from the floor point, so two actors can touch
  fingerL: 0, fingerR: 0, thumbL: 0, thumbR: 0,           // 0..1 how far index finger / thumb are out
  fingBL: 0, fingBR: 0, fingCL: 0, fingCR: 0,             // second and third finger, for counting
  footLx: 0, footLy: 0, footLr: 0, footRx: 0, footRy: 0, footRr: 0, stride: 0,
  eyeL: 1, eyeR: 1, squint: 0, eyeSize: 1, lookX: 0, lookY: 0,
  smile: .5, smirk: 0, open: 0, round: 0, mouthW: 1, blush: 0, sweat: 0,
  hairSway: 0, chainSway: 0, clothSway: 0,                // filled in by the springs
};

function solveRig(C, p) {
  const B = C.body, J = {};
  const hip = [p.hipX, -(B.ankle + (B.thigh + B.shin)) + p.hipY];
  J.hip = hip; J.spine = p.spine;
  const chest = (x, y) => { const q = rot(x, y, p.spine); return [hip[0] + q[0], hip[1] + q[1]]; };
  J.neck = chest(0, -B.torso);
  const ha = p.spine * .5 + p.headTilt, up = rot(p.headX, -B.headUp + p.headY, ha);
  J.head = [J.neck[0] + up[0], J.neck[1] + up[1]]; J.headA = ha;
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    // arms
    const sy = B.shoulderY - p.shrug * 30 - p.breath * 3.5 + s * p.shoulderTilt * 40;
    const S = chest(s * B.shoulder, sy); let sh = p['sh' + k] - s * p.spine, el = p['el' + k];
    const w = p['ik' + k];
    if (w > .001) {
      const lx = s * p[`ik${k}x`], ly = p[`ik${k}y`], hq = rot(lx, ly, ha), cq = chest(lx, ly), h = p[`ik${k}h`];
      const g = p[`ik${k}g`], tx = lerp(lerp(cq[0], J.head[0] + hq[0], h), lx - p.x, g), ty = lerp(lerp(cq[1], J.head[1] + hq[1], h), ly - p.y, g);
      const [a, b] = ik(s, S[0], S[1], tx, ty, B.upperArm, B.foreArm * p['fore' + k], p[`ik${k}b`] > .5 ? 1 : -1); sh = lerp(sh, a, w); el = lerp(el, b, w);
    }
    const E = [S[0] + s * Math.sin(sh) * B.upperArm, S[1] + Math.cos(sh) * B.upperArm], b = sh + el;
    const fa = B.foreArm * p['fore' + k] * (1 + .2 * Math.pow(Math.max(0, -Math.cos(b)), 2) * (1 - w));   // the reference draws a raised forearm longer: a built-in stretch
    const Hn = [E[0] + s * Math.sin(b) * fa, E[1] + Math.cos(b) * fa];
    J['arm' + k] = { s, S, E, H: Hn, a: b + p['wr' + k] };
    // legs always solve backwards from the foot, so feet stay planted while the body moves
    const h = [hip[0] + s * B.hip * (1 - .35 * p.stride), hip[1]];
    const f = [s * B.stance * (1 - .6 * p.stride) + p[`foot${k}x`], -B.ankle + p[`foot${k}y`]];
    const dir = p.stride > .01 ? Math.sign(p.turn || 1) * s : 1;
    // soft knees: a tiny weight shift shortens the leg slightly, only a real crouch or step bends it; over-reach stretches it
    const d = Math.hypot(f[0] - h[0], f[1] - h[1]), c = 1 - d / (B.thigh + B.shin), q = c <= 0 ? 1 - c : 1 - .035 * (1 - Math.exp(-c / .035)), th = B.thigh * q, sn = B.shin * q;
    const [a1, a2] = ik(s, h[0], h[1], f[0], f[1], th, sn, -dir);
    const K = [h[0] + s * Math.sin(a1) * th, h[1] + Math.cos(a1) * th];
    J['leg' + k] = { s, H: h, K, A: f, r: p[`foot${k}r`] };
  }
  return J;
}

function drawRig(ctx, C, p, o = {}) {
  const J = solveRig(C, p), B = C.body, D = C.draw, K = C.colors;
  const inFrame = (at, a, fn) => { ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(a); fn(); ctx.restore(); };
  const head = fn => inFrame(J.head, J.headA, fn), torso = fn => inFrame(J.hip, J.spine, () => { ctx.scale(1 + p.breath * .012, 1); fn(); });
  const only = o.only;                                    // draw a single part (used by the character sheet)
  const part = (name, fn) => { if (!only || only === name) { ctx.save(); fn(); ctx.restore(); } };
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.lean); ctx.scale(1 - p.squash * .5, 1 + p.squash);

  const side = s => s < 0 ? 0 : 1;                        // tone index for a limb
  const limb = (a, b, r1, r2, col, flat) => { limbPath(ctx, a, b, r1, r2, flat); ctx.fillStyle = col; ctx.fill(); };
  const legs = p.turn >= 0 ? ['L', 'R'] : ['R', 'L'];
  for (const k of legs) {
    const G = J['leg' + k], col = K.leg[side(G.s)];
    part('shoes', () => inFrame(G.A, G.r, () => D.shoe(ctx, C, p, G.s)));
    part('lowerLegs', () => limb(G.K, G.A, B.kneeR, B.ankleR, col, true));
    part('thighs', () => limb(G.H, G.K, B.thighR, B.kneeR, col));
  }
  const inFront = k => { const b = Math.abs(p['sh' + k] + p['el' + k]); return B.handsInFront || b > .42 || p['ik' + k] > .1 || (p.stride > .3 && (k === 'L') === (p.turn < 0)); };
  if (D.pelvis) part('clothing', () => torso(() => D.pelvis(ctx, C, p)));
  if (D.hairBack) part('hair', () => head(() => D.hairBack(ctx, C, p)));          // long hair falls behind the shoulders
  part('upperArms', () => { for (const k of 'LR') { const A = J['arm' + k]; limb(A.S, A.E, B.armR, B.elbowR, K.sleeve[side(A.s)]); } });
  for (const k of 'LR') if (!inFront(k)) foreArm(k);        // a hanging arm sits behind the waistcoat edge, as drawn in the reference
  part('neck', () => { const h = J.head, n = J.neck, a = Math.atan2(h[0] - n[0], n[1] - h[1]); inFrame(n, a, () => twoToneSplit(ctx, () => { ctx.beginPath(); ctx.rect(-B.neckR, -90, 2 * B.neckR, 110); }, K.neck || K.skin, 0)); });
  part('torso', () => torso(() => D.torso(ctx, C, p)));
  if (D.clothing) part('clothing', () => torso(() => D.clothing(ctx, C, p)));
  if (D.accessories) part('accessories', () => torso(() => D.accessories(ctx, C, p)));
  if (o.badge) part('accessories', () => torso(() => o.badge(ctx, p)));      // pinned to the chest, below the arms
  part('head', () => head(() => twoToneSplit(ctx, () => ellipse(ctx, 0, 0, B.headRx, B.headRy), K.skin, p.turn * B.headRx * .22)));
  if (!only || ['eyes', 'eyelids', 'mouth'].includes(only)) head(() => drawFace(ctx, C, p, only));
  if (D.faceTop) part('mouth', () => head(() => D.faceTop(ctx, C, p)));
  if (D.hair) part('hair', () => head(() => D.hair(ctx, C, p)));
  for (const k of 'LR') if (inFront(k)) foreArm(k);
  function foreArm(k) {
    const A = J['arm' + k], held = o.hold && o.hold[k];
    if (held && held.behind) part('props', () => inFrame(A.H, 0, () => held.draw(ctx, A, p)));
    part('hands', () => inFrame(A.H, -A.s * A.a, () => drawHand(ctx, C, p, k, A.s)));
    part('forearms', () => limb(A.E, A.H, B.elbowR, B.wristR, K.sleeve[side(A.s)], true));
    if (held && !held.behind) part('props', () => inFrame(A.H, 0, () => held.draw(ctx, A, p)));
  }
  ctx.restore();
  return J;
}
// tapered limb; `flat` squares off the far end like the sleeve and trouser ends in the reference
function limbPath(c, a, b, r1, r2, flat) {
  if (!flat) return capsule(c, a[0], a[1], r1, b[0], b[1], r2);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, an = Math.atan2(uy, ux);
  c.beginPath(); c.moveTo(b[0] - uy * r2, b[1] + ux * r2); c.lineTo(a[0] - uy * r1, a[1] + ux * r1); c.arc(a[0], a[1], r1, an + Math.PI / 2, an - Math.PI / 2 + TAU); c.lineTo(b[0] + uy * r2, b[1] - ux * r2); c.closePath();
}

// Hand frame: origin = wrist, +y points away from the forearm. Round palm; index finger and thumb slide out when a pose needs them.
function drawHand(ctx, C, p, k, s) {
  const r = C.body.handR, f = clamp(p['finger' + k]), th = clamp(p['thumb' + k]), y = r * .85; ctx.fillStyle = C.colors.skin[s < 0 ? 0 : 1];
  const n2 = clamp(p['fingB' + k]), n3 = clamp(p['fingC' + k]), digit = (g, a) => { if (g > .02) { const L = r * (.7 + 1.5 * g); capsule(ctx, Math.sin(a) * r * .45 * s, y + r * .3, r * .32, Math.sin(a) * L * s, y + Math.cos(a) * L, r * .28); ctx.fill(); } };
  digit(n2, lerp(0, -.26, n2)); digit(n3, lerp(0, -.72, n3));
  if (f > .02) { const q = Math.max(n2, n3); capsule(ctx, r * .3 * s, y, r * .34, r * (.42 + q * .55) * s, y + r * (.7 + 1.42 * f), r * .3); ctx.fill(); }
  if (th > .02) { capsule(ctx, 0, y, r * .3, r * s * (.7 + .6 * th), y + r * .35 * th, r * .26); ctx.fill(); }
  circle(ctx, 0, y, r); ctx.fill();
}

// Face: dot eyes and one mouth line, no brows or nose, as in the reference. Lids, eye size, gaze, mouth and head angle carry the acting.
function drawFace(ctx, C, p, only) {
  const F = C.face, K = C.colors, B = C.body, tx = p.turn * B.headRx * .22, sq = 1 - Math.abs(p.turn) * .12, want = n => !only || only === n;
  ctx.save(); ctx.translate(tx, p.nod * 22);
  if (p.blush > 0 && !only) for (const s of [-1, 1]) { ellipse(ctx, s * F.eyeX * 1.62 * sq, F.eyeY + 46, 30, 17); ctx.globalAlpha = clamp(p.blush) * .38; ctx.fillStyle = '#e8655a'; ctx.fill(); ctx.globalAlpha = 1; }
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const o = clamp(p['eye' + k], 0, 1.3), r = F.eyeR * p.eyeSize * (o > 1 ? 1 + (o - 1) * .7 : 1), x = s * F.eyeX * sq + p.lookX * 15, y = F.eyeY + p.lookY * 13;
    if (o < .16) { if (want('eyelids')) { const up = p.smile > .8 ? -1 : 1; ctx.beginPath(); ctx.moveTo(x - r * 1.15, y - up * 3); ctx.quadraticCurveTo(x, y + up * 21, x + r * 1.15, y - up * 3); stroke(ctx, K.eye, 9); } continue; }
    const lid = y - r + 2 * r * (1 - Math.min(1, o)), low = y + r - 2 * r * clamp(p.squint) * .42;
    if (want('eyes')) { ctx.save(); ctx.beginPath(); ctx.moveTo(x - 40, lid); ctx.lineTo(x + 40, lid); ctx.lineTo(x + 40, low + 12 * clamp(p.squint * 3)); ctx.quadraticCurveTo(x, low - 12 * clamp(p.squint * 3), x - 40, low + 12 * clamp(p.squint * 3)); ctx.closePath(); ctx.clip(); circle(ctx, x, y, r); ctx.fillStyle = K.eye; ctx.fill(); ctx.restore(); }
    if (o < .8 && want('eyelids')) line(ctx, x - r * 1.12, lid + 1, x + r * 1.12, lid + 1, K.eye, 7);
  }
  if (want('mouth')) drawMouth(ctx, C, p);
  if (p.sweat > .01 && !only) { const y = F.eyeY - 62 + p.sweat * 96, x = F.eyeX * 2.25; ctx.globalAlpha = Math.min(1, p.sweat * 5); ctx.beginPath(); ctx.moveTo(x, y - 25); ctx.quadraticCurveTo(x + 20, y + 7, x, y + 13); ctx.quadraticCurveTo(x - 20, y + 7, x, y - 25); ctx.fillStyle = '#6ec6ee'; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// One continuous mouth: smile -1..1, open 0..1, round 0..1 (oo), smirk raises one corner. Every shape blends into every other.
function drawMouth(ctx, C, p) {
  const F = C.face, K = C.colors, s = p.smile, o = clamp(p.open), rd = clamp(p.round);
  const w = lerp(F.mouthW * p.mouthW * (.88 + .24 * Math.max(0, s)) * (1 + o * .1), 24, rd) * (1 - Math.abs(p.turn) * .12), y = F.mouthY;
  const Ly = y - s * 9 - Math.max(0, -p.smirk) * 24, Ry = y - s * 9 - Math.max(0, p.smirk) * 24, mid = y + s * 25;
  if (o < .04) { ctx.beginPath(); ctx.moveTo(-w, Ly); ctx.quadraticCurveTo(p.smirk * 6, mid, w, Ry); stroke(ctx, K.mouth, F.mouthLine); return; }
  const top = lerp(y + s * 12 - 2, y - 26 * o, rd), bot = lerp(mid - 4 + o * 58, y + 20 + o * 40, rd);
  const lips = () => { ctx.beginPath(); ctx.moveTo(-w, Ly); ctx.quadraticCurveTo(0, top, w, Ry); ctx.bezierCurveTo(w * .72, bot, -w * .72, bot, -w, Ly); ctx.closePath(); };
  twoToneSplit(ctx, lips, K.mouthOpen, 0); lips(); stroke(ctx, K.mouthOpen[0], 5 + (F.mouthLine - 5) * (1 - Math.min(1, o * 4)));
}
