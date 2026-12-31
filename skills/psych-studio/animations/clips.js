// clips.js: the reusable acting library. actor.play(name, start, duration, {amt, side, ...}).
// Every clip is written for the RIGHT side of the screen; side: 'L' mirrors it. `amt` scales it. Clips can overlap and blend.
// Follow-through is built in: the shoulder leads, then elbow, wrist, fingers, head. `antic` = the small move the other way first.
const LAG = { el: .055, wr: .11, finger: .1, thumb: .1, head: .05, nod: .05, turn: 0, smile: .04, eye: 0 };
const lagOf = k => { for (const n in LAG) if (k.startsWith(n)) return LAG[n]; return 0; };
const ADD = new Set(['headTilt', 'spine', 'hipX', 'hipY', 'headX', 'headY', 'nod', 'shrug', 'shoulderTilt', 'lean', 'squash', 'x', 'y', 'lookX', 'lookY', 'turn']);   // these add up; the rest blend to a target
function CLIP(name, d) {
  CLIPS[name] = { name, dur: d.dur, persist: d.persist, apply(p, lt, dur, o, actor) {
    const tin = Math.min(o.tin ?? d.tin ?? .4, dur * .45), tout = Math.min(o.tout ?? d.tout ?? .4, dur * .45), hold = d.antic ? .1 : 0;
    if (d.antic) { const a = Math.sin(Math.PI * clamp(lt / .26)) * o.amt; for (const k in d.antic) p[k] += d.antic[k] * a; }
    const w = l => envelope(lt - hold - l, dur - hold - l, tin, tout, o.over ?? d.over ?? 0);
    const P = typeof d.pose === 'function' ? d.pose(o, actor) : d.pose;
    for (const k in P) { const q = w(lagOf(k)); p[k] = ADD.has(k) ? p[k] + P[k] * q * o.amt : lerp(p[k], P[k], q * (o.amt > 1 ? 1 : o.amt)); }
    if (d.live) d.live(p, lt, w(0), o, dur, actor);
  } };
}
const pulse = (lt, at, len) => { const u = (lt - at) / len; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };

// ---- face and head
CLIP('smile', { dur: 1.6, tin: .28, tout: .4, pose: { smile: 1, squint: .12, headTilt: .02 } });
CLIP('grin', { dur: 1.6, tin: .22, tout: .35, over: 1, antic: { headY: 5 }, pose: { smile: .95, open: .4, smirk: .15, squint: .1, headTilt: .035 } });
CLIP('blink', { dur: .2, live: (p, lt) => { const k = pulse(lt, 0, .2); p.eyeL *= 1 - k; p.eyeR *= 1 - k; } });
CLIP('wink', { dur: .6, tin: .09, tout: .12, pose: { eyeR: .05, smile: .9, smirk: .7, headTilt: .05 } });
CLIP('headTilt', { dur: 1.4, tin: .4, tout: .45, over: 1, pose: { headTilt: .13, headX: 4 } });
CLIP('nod', { dur: .9, live: (p, lt, w, o, dur) => { const n = o.times || 2, k = Math.sin(lt / dur * TAU * n - .6) * Math.sin(Math.PI * lt / dur); p.nod += k * .75 * o.amt; p.headY += k * 8 * o.amt; p.spine += Math.abs(k) * .004; } });
CLIP('shakeHead', { dur: 1, live: (p, lt, w, o, dur) => { const k = Math.sin(lt / dur * TAU * (o.times || 2)) * Math.sin(Math.PI * lt / dur) * o.amt; p.turn += k * .5; p.headTilt += k * .03; p.lookX -= k * .3; } });
CLIP('lookAround', { dur: 2.6, live: (p, lt, w, o, dur) => {   // eyes go first, head follows
  const path = u => kf(u, [[0, 0], [.14, -1], [.42, -1], [.56, 1], [.84, 1], [1, 0]]), u = lt / dur; p.lookX += path(clamp(u + .05)) * .75 * o.amt; p.turn += path(clamp(u - .03)) * .55 * o.amt; p.headTilt += path(clamp(u - .06)) * .03 * o.amt; } });
CLIP('lookAt', { dur: 1.5, tin: .25, tout: .3, pose: o => ({ lookX: (o.dir ?? 1) * .8, lookY: (o.up ?? 0) * -.8, turn: (o.dir ?? 1) * .5, headTilt: (o.dir ?? 1) * .025 }) });
CLIP('listen', { dur: 2.4, tin: .45, tout: .45, pose: { headTilt: .1, spine: .03, turn: .28, lookX: .45, smile: .4, smirk: 0 }, live: (p, lt, w) => { p.nod += w * .4 * Math.max(0, Math.sin(lt * 3.6)); } });

// ---- emotions (whole body)
CLIP('surprise', { dur: 1.5, tin: .16, tout: .4, over: 2.6, antic: { hipY: 16, squash: -.025, headY: 12 }, pose: { eyeL: 1.3, eyeR: 1.3, smile: 0, smirk: 0, open: .62, round: 1, headY: -18, spine: -.02, shrug: .55, shL: .42, elL: 1.95, shR: .42, elR: 1.95, squash: .018 } });
CLIP('confusion', { dur: 2, tin: .4, tout: .4, over: 1, pose: { headTilt: -.16, eyeL: .55, eyeR: 1.1, smile: -.35, smirk: .45, mouthW: .75, lookX: .4, lookY: -.45, shR: .5, elR: 2.4, thumbR: .6 }, live: (p, lt, w) => { p.headTilt += Math.sin(lt * 5) * .014 * w; } });
CLIP('confidence', { dur: 2.4, tin: .5, tout: .5, over: .9, antic: { hipY: 8 }, pose: { spine: -.018, headTilt: .045, headY: -7, smile: .7, smirk: 1, eyeL: .72, eyeR: .72, shL: .72, elL: -1.42, shR: .72, elR: -1.42 } });
CLIP('nervous', { dur: 2.2, tin: .35, tout: .4, pose: { smile: -.45, smirk: 0, mouthW: 1.05, shrug: .7, headY: 9, shL: .1, elL: -.95, shR: .1, elR: -.95, eyeSize: .88 }, live: (p, lt, w, o, dur) => { p.x += Math.sin(lt * 47) * 1.3 * w; p.lookX += Math.sign(Math.sin(lt * 5.2)) * .65 * w; p.sweat = Math.max(p.sweat, w * clamp(lt / dur * 1.2)); p.elL += Math.sin(lt * 21) * .035 * w; p.elR += Math.sin(lt * 21 + 1) * .035 * w; } });
CLIP('laugh', { dur: 1.6, tin: .2, tout: .35, pose: { smile: 1, open: .72, smirk: 0, eyeL: .05, eyeR: .05, headTilt: -.05, spine: -.02 }, live: (p, lt, w) => { const k = Math.abs(Math.sin(lt * 13)) * w; p.headY -= k * 9; p.shrug += k * .4; p.hipY += (1 - k) * 4 * w; } });

// ---- arms and hands
CLIP('raiseFinger', { dur: 1.8, tin: .36, tout: .4, over: .8, antic: { shR: .1, elR: -.1, hipY: 6, headTilt: -.025, spine: -.006 }, pose: { shR: .47, elR: 2.55, wrR: .1, fingerR: 1, headTilt: .05, shoulderTilt: -.16, spine: .008 } });
CLIP('point', { dur: 1.5, tin: .26, tout: .4, over: 1.8, antic: { shR: -.12, elR: .5, spine: -.02 }, pose: { shR: 1.5, elR: .06, wrR: 0, fingerR: 1, spine: .035, turn: .5, lookX: .6, headTilt: .03, hipX: 8 } });
CLIP('explain', { dur: 2, tin: .4, tout: .45, over: 1, pose: o => ({ shR: .3, elR: 1.82, foreR: .88, fingerR: 0, spine: .014, headTilt: .03, ...(o.both ? { shL: .3, elL: 1.82, foreL: .88, headTilt: 0, spine: 0 } : {}) }),
  live: (p, lt, w, o) => {                                 // hand beats: down on the stress, elbow and wrist arrive late
    const b = o.beat || .52, f = d => Math.sin((lt - d) / b * TAU), k = w * (o.amt || 1);
    for (const s of o.both ? 'LR' : 'R') { p['sh' + s] += f(0) * .06 * k; p['el' + s] += f(.07) * .2 * k; p['wr' + s] += f(.14) * .2 * k; } p.nod += Math.max(0, f(.05)) * .28 * k; p.headTilt += Math.sin(lt / b * Math.PI) * .018 * k; } });
CLIP('present', { dur: 1.8, tin: .4, tout: .45, over: 1.3, antic: { shR: -.08, elR: .25 }, pose: { shR: .95, elR: .72, thumbR: 1, turn: .3, lookX: .45, spine: .02 } });
CLIP('wave', { dur: 1.8, tin: .35, tout: .4, over: 1.2, pose: { shR: .75, elR: 2.1, thumbR: .8, smile: 1, headTilt: .06 }, live: (p, lt, w) => { p.elR += Math.sin(lt * 14) * .26 * w; p.wrR += Math.sin(lt * 14 - .8) * .25 * w; } });
CLIP('shrug', { dur: 1.4, tin: .28, tout: .4, over: 1.6, antic: { hipY: 6 }, pose: { shrug: 1.3, shL: .4, elL: 1.35, shR: .4, elR: 1.35, thumbL: 1, thumbR: 1, headTilt: .1, headY: 8, smile: -.05 } });
CLIP('think', { dur: 2.4, tin: .5, tout: .45, over: .6, pose: { ikR: 1, ikRx: 74, ikRy: 246, ikRh: 1, thumbR: .4, ikL: 1, ikLx: -20, ikLy: -165, headTilt: .075, lookX: .5, lookY: -.8, smile: .1, smirk: -.4, mouthW: .8 }, live: (p, lt, w) => { p.headTilt += Math.sin(lt * 2) * .012 * w; } });
CLIP('hold', { dur: 3, tin: .4, tout: .4, pose: o => ({ ikR: 1, ikRx: o.x ?? 168, ikRy: o.y ?? -196, ikRh: 0, foreR: .32 }) });
CLIP('offer', { dur: 1.6, tin: .4, tout: .4, over: .8, pose: { shR: .5, elR: 1, foreR: .9, spine: .03, turn: .35, lookX: .4 } });

// ---- moving through the frame. Feet are planned as real footsteps, so they never slide.
function walkPose(p, u, dist, B, amt = 1) {
  const dir = Math.sign(dist) || 1, D = Math.abs(dist), N = Math.max(1, Math.round(D / 300)), L = D / N, s = N * u, bl = Math.min(1, u * 7, (1 - u) * 7), wk = Ease.sine(clamp(bl));
  const foot = off => { const n = Math.floor(s - off), q = s - off - n, end = i => i >= N - 1 ? N : clamp(i + .75 + off, 0, N), a = n < 0 ? 0 : (n === 0 ? 0 : end(n - 1)), b = n < 0 ? 0 : end(n), sw = clamp(q / .5); return { X: lerp(a, b, Ease.sine(sw)), up: n >= 0 && a !== b ? Math.sin(Math.PI * sw) : 0, sw }; };
  p.x += dir * L * s; p.turn += dir * .85 * wk; p.stride = Math.max(p.stride, wk); p.lookX += dir * .3 * wk; p.spine += dir * .035 * wk;
  for (const [k, off] of [['L', 0], ['R', .5]]) { const f = foot(off); p[`foot${k}x`] += dir * (f.X - s) * L; p[`foot${k}y`] -= f.up * 46; p[`foot${k}r`] += dir * f.up * (f.sw < .5 ? .3 : -.18); }
  const g = Math.cos((s - .25) * TAU); p.hipY += (10 + 9 * Math.cos((s - .25) * 2 * TAU)) * wk * amt; p.headTilt += Math.sin(s * TAU * 2) * .012 * wk;
  p.shL = lerp(p.shL, -dir * -g * .42, wk); p.shR = lerp(p.shR, dir * -g * .42 * -1, wk); p.elL = lerp(p.elL, dir < 0 ? .4 : -.4, wk); p.elR = lerp(p.elR, dir > 0 ? .4 : -.4, wk);
}
CLIP('walk', { dur: 2, persist: true, live(p, lt, w, o, dur, a) { const u = clamp(lt / dur), v = u < .5 ? lerp(u, Ease.sine(u), .5) : lerp(u, Ease.sine(u), .5); walkPose(p, v, (o.dx ?? 400) / a.o.s, a.C.body, o.amt); } });
CLIP('enter', { dur: 1.8, persist: true, live(p, lt, w, o, dur, a) { const d = (o.from === 'right' ? -1 : 1) * (o.dist ?? 900) / a.o.s; p.x -= d; walkPose(p, Ease.out(clamp(lt / dur)) * .5 + Ease.sine(clamp(lt / dur)) * .5, d, a.C.body); } });
CLIP('exit', { dur: 1.8, persist: true, live(p, lt, w, o, dur, a) { walkPose(p, Ease.in(clamp(lt / dur)) * .4 + Ease.sine(clamp(lt / dur)) * .6, (o.to === 'left' ? -1 : 1) * (o.dist ?? 900) / a.o.s, a.C.body); } });
CLIP('popIn', { dur: .55, persist: true, live(p, lt) { const k = lt < .16 ? lerp(-.6, .1, Ease.out(lt / .16)) : .1 * Math.exp(-(lt - .16) * 9) * Math.cos((lt - .16) * 26); p.squash += k; } });
