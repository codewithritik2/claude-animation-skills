// compositor.js: episode -> frame. Draw order: background, floor, shadows, actors, light, foreground, grade, captions.
let EP = null;
class Shot {
  constructor(d) { Object.assign(this, { tr: 'cut', envOpts: {} }, d); this.camera = new CameraRig(d.cameraBase); this.t0 = this.camera.t0 = EP.clock === 'episode' ? this.start : 0; this.actors = []; this.env = need(ENVIRONMENTS, d.env, 'environment'); d.setup && d.setup(this); }
  actor(name, o) { const a = new Actor(name, { y: this.env.floorY || 1500, t0: this.t0, ...o }); this.actors.push(a); return a; }
}
function EPISODE(d) { EP = d; }
function startEpisode() {
  if (!EP) throw new Error('episode.js did not call EPISODE({...})');
  EP.shots = EP.shots.map(s => new Shot(s)); EP.dur = EP.dur || EP.shots[EP.shots.length - 1].end;
  EP.phrases = typeof WORDS !== 'undefined' && EP.captions !== false ? buildPhrases(WORDS, EP.captions || {}) : [];
  window.TOTAL_FRAMES = Math.round(EP.dur * FPS); window.SHOT_SPANS = EP.shots.map(s => [s.start, s.end]);
}
let _cv, _out, _buf, _bctx, _act, _actx, _prev, _pctx;
function initCanvas(canvas) {
  _cv = canvas; canvas.width = W; canvas.height = H; _out = canvas.getContext('2d');
  _buf = mkCanvas(W, H); _bctx = _buf.getContext('2d'); _act = mkCanvas(W, H); _actx = _act.getContext('2d'); _prev = mkCanvas(W, H); _pctx = _prev.getContext('2d');
}
function reset(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; }
function drawShot(ctx, s, t) {                            // t = episode time; everything inside a shot runs on shot time
  const lt = t - s.start, cam = s.camera.at(lt), S = { cam, t: lt, T: t, o: s.envOpts, shot: s };
  reset(ctx); ctx.fillStyle = '#0a0f20'; ctx.fillRect(0, 0, W, H);
  s.env.back(ctx, S); s.back && s.back(ctx, S);
  if (!s.env.plain) atDepth(ctx, cam, 1, () => s.actors.forEach(a => a.shadow(ctx, lt)));
  reset(_actx); _actx.clearRect(0, 0, W, H);
  atDepth(_actx, cam, 1, () => { s.actors.forEach(a => a.draw(_actx, lt)); s.props && s.props(_actx, S); });
  if (s.env.light) { _actx.save(); _actx.globalCompositeOperation = 'source-atop'; s.env.light(_actx, S); _actx.restore(); }
  reset(ctx); ctx.drawImage(_act, 0, 0);
  s.env.front && s.env.front(ctx, S); s.front && s.front(ctx, S);
  reset(ctx);
  // real motion blur for fast camera moves, measured from the camera path
  const c0 = s.camera.at(lt - 1 / FPS), vx = (cam.x - c0.x) * cam.z; return Math.abs(vx) > 28 && Math.abs(vx) < 900 ? vx : 0;
}
function smear(dst, src, blur, dx = 0) {
  const n = Math.abs(blur) > 2 ? 25 : 1; dst.save(); reset(dst);
  for (let k = 0; k < n; k++) { dst.globalAlpha = 1 / (k + 1); const x = dx + (n > 1 ? (k / (n - 1) - .5) * blur : 0); dst.drawImage(src, x, 0); if (x > 0) dst.drawImage(src, x - W, 0); if (x < 0) dst.drawImage(src, x + W, 0); }
  dst.restore();
}
function renderFrame(f) {
  const t = Math.min(f / FPS, EP.dur - 1e-4), i = Math.max(0, EP.shots.findIndex(s => t >= s.start && t < s.end)), s = EP.shots[i];
  smear(_out, _buf, drawShot(_bctx, s, t));
  // transition out of shot k is centred on its end
  for (const k of [i, i - 1]) {
    const a = EP.shots[k], b = EP.shots[k + 1]; if (!a || !b || a.tr === 'cut') continue;
    const T = need(TRANSITIONS, a.tr, 'transition'), u = (t - a.end) / T.dur + .5; if (u < 0 || u > 1) continue;
    const other = k === i ? b : a; if (T.needsBoth) { const live = _buf; drawShot(_pctx, other, t); T.draw(_out, k === i ? live : _prev, k === i ? _prev : live, u, a.trOpts || {}); } else T.draw(_out, _buf, null, u, a.trOpts || {});
  }
  if (!s.env.plain) grade(_out, f); if (EP.overlay) { _out.save(); reset(_out); EP.overlay(_out, t); _out.restore(); }
  if (EP.phrases.length) drawCaptions(_out, EP.phrases, t, EP.captions || {});
  if (window.SHOW_SAFE) drawSafeZones(_out);
}
function drawSafeZones(c) { c.save(); reset(c); c.fillStyle = 'rgba(255,60,90,.22)'; c.fillRect(0, 0, W, SAFE.top); c.fillRect(0, SAFE.bottom, W, H - SAFE.bottom); c.fillRect(SAFE.right, SAFE.top, W - SAFE.right, SAFE.bottom - SAFE.top); c.restore(); }
window.grab = (fmt = 'image/png', q = 1) => _cv.toDataURL(fmt, q);
