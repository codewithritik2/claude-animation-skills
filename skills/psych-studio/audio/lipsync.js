// lipsync.js: mouth shapes from word timings plus loudness. speechTrack(WORDS, LEVELS) -> actor.talk(track)
// LEVELS = loudness of the voice for every video frame, 0..1 (written by audio/align.py).
const VISEME = [[/^(oo|ou|ow|w|u)/, .3, .95], [/^(oh|oa|o)/, .55, .75], [/^(a|ai|ay)/, .75, 0], [/^(ee|ea|e|i|y)/, .42, 0], [/^(m|b|p)/, 0, 0], [/^(f|v)/, .1, 0], [/^(th|l|n|d|t)/, .22, 0], [/^(sh|ch|j|r|q)/, .22, .55], [/^(s|z|c|k|g|x|h)/, .2, .1]];
function speechTrack(words, levels = null, from = -1e9, to = 1e9) {
  const keys = []; for (const w of words) {
    if (w.s < from || w.s >= to) continue; let s = w.w.toLowerCase().replace(/[^a-z]/g, '') || 'ah'; const seq = [];
    while (s) { const m = VISEME.find(v => v[0].test(s)); const n = m ? s.match(m[0])[0].length : 1; if (m) seq.push(m); s = s.slice(n); }
    const e = Math.min(w.e, w.s + .11 * seq.length + .08), h = (e - w.s) / seq.length; seq.forEach((m, i) => keys.push([w.s + h * (i + .4), m[1], m[2]])); keys.push([e + .05, 0, 0]);
  }
  return { keys, levels, offset: 0 };
}
function applySpeech(p, tr, t) {
  t += tr.offset || 0;
  let o = 0, r = 0, sum = 0; for (const [k, a, b] of tr.keys) { const d = t + .03 - k; if (d < -.12) break; if (d > .12) continue; const w = Math.pow(Math.cos(d / .12 * Math.PI / 2), 2); o += a * w; r += b * w; sum += w; }
  if (!sum) return; o /= Math.max(1, sum); r /= Math.max(1, sum);
  if (tr.levels) { const f = clamp(Math.round(t * FPS), 0, tr.levels.length - 1), l = tr.levels[f]; o *= clamp(.25 + l * 1.15, 0, 1.15); p.nod += l * .12; p.headY -= l * 2.5; }
  p.open = Math.max(p.open * .25, o * .8); p.round = Math.max(p.round, r * Math.min(1, o * 4)); p.smirk *= 1 - Math.min(.6, o * 1.4);
}
