// actor.js: puts a character on a timeline. pose(t) = rest + idle life + clips + talking + springs.
const SIGNED = new Set(['x', 'lean', 'hipX', 'spine', 'shoulderTilt', 'headTilt', 'headX', 'turn', 'lookX', 'smirk', 'footLr', 'footRr', 'footLx', 'footRx']);
const swapSide = k => /[LR]$/.test(k) ? k.slice(0, -1) + (k.endsWith('L') ? 'R' : 'L') : k.replace(/^(ik|foot)([LR])(.)$/, (_, a, b, c) => a + (b === 'L' ? 'R' : 'L') + c);

// Weight of a clip over time: anticipation is separate, `over` gives a small overshoot that settles.
function envelope(lt, dur, tin, tout, over = 0) {
  if (lt <= 0 || lt >= dur) return 0;
  const a = lt < tin ? (over ? lerp(Ease.sine(lt / tin), Ease.back(lt / tin, over), Ease.out(lt / tin)) : Ease.sine(lt / tin)) : 1;
  return a * (lt > dur - tout ? 1 - Ease.sine((lt - dur + tout) / tout) : 1);
}

class Actor {
  constructor(name, o = {}) {
    this.C = need(CHARACTERS, name, 'character'); this.name = name;
    this.o = { x: 540, y: 1485, s: .705, seed: 1, breathe: 1, blink: true, sway: 1, ...o };
    this.t0 = this.o.t0 || 0;                               // start of the shot when the episode uses one clock for everything
    this.clips = []; this.holds = []; this.blinks = []; this.speech = null;
    if (this.o.blink) { const R = rng(this.o.seed + 17); let t = 1.1 + R() * 1.6; while (t < 180) { this.blinks.push(t); if (R() < .16) this.blinks.push(t + .24); t += 2.3 + R() * 2.6; } }
  }
  play(name, at, dur, opts = {}) { at -= this.t0; const c = need(CLIPS, name, 'animation'); this.clips.push({ c, at, dur: dur ?? c.dur ?? 1.5, o: { amt: 1, ...opts } }); return this; }
  blinkAt(...times) { times = times.map(q => q - this.t0); const near = b => times.some(t => Math.abs(t - b) < 1.15); this.blinks = this.blinks.filter(b => !near(b)).concat(times).sort((a, b) => a - b); return this; }
  hold(side, prop, at = -1, until = 1e9) { this.holds.push({ side, prop: need(PROPS, prop, 'prop'), at: at - this.t0, until: until - this.t0 }); return this; }
  speak(from, to) { (this.lines = this.lines || []).push({ ...speechTrack(WORDS, LEVELS, from, to), offset: this.t0, from, to }); return this; }   // mouth follows the narration between two episode times
  talk(track) { this.speech = track; return this; }       // track = speechTrack(words, levels), see audio/lipsync.js

  basePose(t) {                                           // everything except springs
    const p = { ...REST, ...this.C.rest }, o = this.o, sd = o.seed * 3.7;
    const b = Math.sin(t * TAU / 3.6 + sd) * o.breathe;   // breathing: chest first, head and arms slightly later
    const b2 = Math.sin(t * TAU / 3.6 + sd - .55) * o.breathe;
    p.breath += b; p.headY += -3 * b2; p.shrug += .05 * b; p.shL += .018 * b2; p.shR += .018 * b2;
    p.hipX += drift(t * .8, sd) * 7 * o.sway; p.spine += -drift(t * .8 - .18, sd) * .012 * o.sway; p.headTilt += drift(t * .9 - .35, sd + 2) * .022 * o.sway;
    for (const { c, at, dur, o: co } of this.clips) {
      const lt = t - at; if (lt <= 0 || lt >= dur) { if (!(c.persist && lt >= dur)) continue; }
      const L = co.side === 'L', q = L ? mirrorPose(p) : p;  // clips are written once for the right side and mirrored for the left
      c.apply(q, Math.min(lt, c.persist ? dur : lt), dur, co, this); if (L) Object.assign(p, mirrorPose(q));
    }
    if (this.speech) applySpeech(p, this.speech, t);
    for (const l of this.lines || []) if (t + l.offset > l.from - .15 && t + l.offset < l.to + .2) applySpeech(p, l, t);
    for (const bt of this.blinks) { const d = t - bt; if (d > -.01 && d < .2) { const k = 1 - (d < .067 ? inv(-.01, .06, d) : 1 - Ease.sine(inv(.085, .2, d))); p.eyeL = Math.min(p.eyeL, p.eyeL * k); p.eyeR = Math.min(p.eyeR, p.eyeR * k); p.headY += (1 - k) * 1.5; } }
    return p;
  }
  pose(t) {
    const p = this.basePose(t), memo = new Map(), at = q => { const k = Math.round(q * 1e5); if (!memo.has(k)) memo.set(k, this.basePose(q)); return memo.get(k); };
    const hz = q => { const m = at(q); return (m.headTilt + m.spine * .5) * 200 + (m.x + m.hipX + m.headX) * .55 + m.turn * 30; };
    const vz = q => { const m = at(q); return (m.x + m.hipX) * .5 + m.spine * 230; };
    p.time = t; p.hairSway += clamp(springLag(hz, t, 2.6, .3), -40, 40); p.chainSway += clamp(springLag(vz, t, 1.7, .16), -45, 45); p.clothSway += clamp(springLag(vz, t, 1.9, .3), -45, 45);
    return p;
  }
  draw(ctx, t) {
    const o = this.o, p = this.pose(t), hold = {};
    for (const h of this.holds) if (t >= h.at && t < h.until) hold[h.side] = h.prop;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s); const b = this.badge, J = drawRig(ctx, this.C, p, { hold, badge: b && t >= b.at ? (c, q) => b.draw(c, t - b.at, q) : null }); ctx.restore(); return J;
  }
  pin(draw, at = -1e9) { this.badge = { draw, at: at - this.t0 }; return this; }              // draw(ctx, time since at, pose) in the torso frame
  // Exact world position of parts at time t: eyeL, eyeR, mouth, head, handL, handR, chest. Diagrams use this, so they sit on the drawn face.
  anchors(t) {
    const o = this.o, p = this.pose(t), J = solveRig(this.C, p), F = this.C.face, B = this.C.body, sq = 1 - Math.abs(p.turn) * .12, tx = p.turn * B.headRx * .22;
    const world = (x, y) => { let q = [x * (1 - p.squash * .5), y * (1 + p.squash)]; q = rot(q[0], q[1], p.lean); return [o.x + (p.x + q[0]) * o.s, o.y + (p.y + q[1]) * o.s]; };
    const face = (x, y) => { const q = rot(x + tx, y + p.nod * 22, J.headA); return world(J.head[0] + q[0], J.head[1] + q[1]); };
    const eye = s => face(s * F.eyeX * sq + p.lookX * 15, F.eyeY + p.lookY * 13);
    const ch = rot(0, -B.torso * .55, p.spine);
    return { eyeL: eye(-1), eyeR: eye(1), mouth: face(0, F.mouthY + p.smile * 8), head: world(...J.head), handL: world(...J.armL.H), handR: world(...J.armR.H), chest: world(J.hip[0] + ch[0], J.hip[1] + ch[1]) };
  }
  shadow(ctx, t) {                                        // soft contact shadow: one pool plus one per foot, lighter when a foot lifts
    const o = this.o, p = this.pose(t), B = this.C.body; ctx.save(); ctx.translate(o.x + p.x * o.s, o.y); ctx.scale(o.s, o.s);
    const blob = (x, rx, a) => { ctx.save(); ctx.translate(x, 2); ctx.scale(rx, rx * .17); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(6,6,18,${a})`); g.addColorStop(.55, `rgba(6,6,18,${a * .6})`); g.addColorStop(1, 'rgba(6,6,18,0)'); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); };
    blob(p.hipX, 300, .5); for (const [k, s] of [['L', -1], ['R', 1]]) blob(s * B.stance * (1 - .6 * p.stride) + p[`foot${k}x`] + s * 18, 112, .6 * clamp(1 + p[`foot${k}y`] / 90)); ctx.restore();
  }
}
function mirrorPose(p) { const q = {}; for (const k in p) q[swapSide(k)] = SIGNED.has(k) ? -p[k] : p[k]; return q; }
