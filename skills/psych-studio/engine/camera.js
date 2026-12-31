// camera.js: camera moves and depth. A camera state is {x, y, z, r}: focus point in the actor plane, zoom, roll.
// Layers have a depth `par`: 1 = actor plane, below 1 = further away (moves less), above 1 = closer (moves more).
class CameraRig {
  constructor(base = { x: 540, y: 960, z: 1 }) { this.base = { r: 0, ...base }; this.moves = []; this.shakes = []; this.breath = 1; this.t0 = 0; }
  add(at, dur, to, e = Ease.inOut) { at -= this.t0; this.moves.push({ at, dur: Math.max(1e-4, dur), to, e }); this.moves.sort((a, b) => a.at - b.at); return this; }
  // --- named moves
  pushIn(at, dur, o = {}) { return this.add(at, dur, { z: 1.2, ...o }, o.ease || Ease.sine); }
  pullBack(at, dur, o = {}) { return this.add(at, dur, { x: 540, y: 960, z: 1, ...o }, o.ease || Ease.inOut); }
  punch(at, o = {}) { return this.add(at, .16, { z: 1.4, ...o }, Ease.outExpo); }
  closeUp(at, actor, o = {}) { return this.add(at, o.dur ?? .6, { x: actor.o.x + (o.dx || 0), y: actor.o.y - 1010 * actor.o.s, z: o.z || 1.9 }, o.ease || Ease.inOut); }
  reaction(at, actor, o = {}) { return this.closeUp(at, actor, { dur: 1e-4, z: 2.1, ...o }).add(at + .02, o.hold || 1.2, { z: (o.z || 2.1) * 1.06 }, Ease.linear); }
  whipTo(at, to, dur = .3) { return this.add(at, dur, to, Ease.inOut); }        // motion blur comes from the real camera speed
  cutTo(at, to) { return this.add(at, 0, to, Ease.linear); }
  shake(at, amp = 14, dur = .45) { this.shakes.push({ at: at - this.t0, amp, dur }); return this; }
  track(actor, k = .8, from = 0, to = 1e9) { this.tracking = { actor, k, from: from - this.t0, to: to - this.t0 }; return this; }
  handheld(k) { this.breath = k; return this; }

  at(t) {
    let s = { ...this.base };
    for (let i = 0; i < this.moves.length; i++) { const m = this.moves[i]; if (t < m.at) break; const next = this.moves[i + 1], te = next ? Math.min(t, next.at) : t, k = m.e(inv(m.at, m.at + m.dur, te)), n = { ...s }; for (const a of ['x', 'y', 'z', 'r']) if (m.to[a] != null) n[a] = a === 'z' ? s.z * Math.pow(m.to.z / s.z, k) : lerp(s[a], m.to[a], k); s = n; }
    const T = this.tracking; if (T && t >= T.from) s.x += (T.actor.pose(Math.min(t, T.to) - .12).x) * T.actor.o.s * T.k;
    s.x += drift(t * .55, 4) * 4 * this.breath; s.y += drift(t * .5, 9) * 4 * this.breath; s.r += drift(t * .4, 2) * .0022 * this.breath;
    for (const q of this.shakes) if (t >= q.at && t < q.at + q.dur) { const k = q.amp * Math.pow(1 - (t - q.at) / q.dur, 2); s.x += Math.sin(t * 83) * k; s.y += Math.sin(t * 97 + 1) * k; }
    return s;
  }
}
// world point -> screen, at a given depth
function project(cam, x, y, par = 1) {
  const z = Math.pow(cam.z, par), fx = 540 + (cam.x - 540) * par, fy = 960 + (cam.y - 960) * par, q = rot((x - fx) * z, (y - fy) * z, cam.r); return [540 + q[0], 960 + q[1]];
}
function atDepth(ctx, cam, par, fn) {
  const z = Math.pow(cam.z, par); ctx.save(); ctx.translate(540, 960); ctx.rotate(cam.r); ctx.scale(z, z); ctx.translate(-540 - (cam.x - 540) * par, -960 - (cam.y - 960) * par); fn(); ctx.restore();
}
