// captions.js: reference caption style. Phrases of up to 3 words; words still to come are dimmed, the spoken word pops,
// key words take a colour. All timing comes from WORDS (word-level alignment of the voiceover).
const CAPTION_COLORS = { yellow: '#f2c530', pink: '#f0408a', green: '#6ee77f', blue: '#6ec6ee', purple: '#b07cf2', red: '#ff4d55', orange: '#ff9a3c' };
const capKey = w => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
function buildPhrases(words, o = {}) {
  const max = o.maxWords || 3, out = []; let cur = null;
  const seen = {}; words = words.map(w => { const k = capKey(w.w), n = seen[k] = (seen[k] ?? -1) + 1; return { ...w, w: w.w.replace(/[“”"]/g, ''), key: k, n, end: /[.,?!:;][”"]?$/.test(w.w) }; });   // quotation marks are left out on screen
  // cut at punctuation and pauses, then share each piece evenly between lines, so no word is left alone on screen
  words.forEach((w, i) => { const prev = words[i - 1]; if (!cur || prev.end || w.s - prev.e > .7) out.push(cur = { words: [] }); cur.words.push(w); });
  const len = q => q.map(w => w.w).join(' ').length, split = (q, k) => { if (k === 1) return q.length <= max && len(q) <= (o.maxChars || 20) ? { c: len(q) ** 2, p: [q] } : { c: Infinity }; let best = { c: Infinity }; for (let i = 1; i <= q.length - k + 1; i++) { const h = split(q.slice(0, i), 1); if (h.c === Infinity) break; const r = split(q.slice(i), k - 1); if (h.c + r.c < best.c) best = { c: h.c + r.c, p: h.p.concat(r.p) }; } return best; };
  const parts = out.splice(0); for (const { words: q } of parts) { let k = 1, r; while ((r = split(q, k)).c === Infinity && k < q.length) k++; for (const x of r.p || q.map(w => [w])) out.push({ words: x }); }
  out.forEach((p, i) => { p.s = p.words[0].s; const n = out[i + 1], e = p.words[p.words.length - 1].e; p.e = n && n.words[0].s - e < .5 ? n.words[0].s : e + .3; });
  return out;
}
function drawCaptions(c, phrases, t, o = {}) {
  const p = phrases.find(q => t >= q.s && t < q.e); if (!p || (o.hide || []).some(([a, b]) => t >= a && t < b)) return;
  const size = o.size || 92, colors = o.keywords || {}, cy = o.y || 1444, maxW = 2 * Math.min(540 - SAFE.left, SAFE.right - 540) - 10, gap = size * .4, lh = size * 1.06;
  c.save(); reset(c); c.font = `italic 900 ${size}px Studio`; c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  const W0 = p.words.map(w => c.measureText(w.w).width), lines = [[]]; let x = 0;
  W0.forEach((w, i) => { if (lines[lines.length - 1].length && x + w > maxW * 1.15) { lines.push([]); x = 0; } lines[lines.length - 1].push(i); x += w + gap; });
  const widest = Math.max(...lines.map(l => l.reduce((s, i) => s + W0[i], 0) + gap * (l.length - 1))), fit = Math.min(1, maxW / widest);
  const u = clamp((t - p.s) / .17), k = fit * lerp(.8, 1, Ease.back(u, 1.5)), bottom = Math.min(cy, SAFE.bottom - 34 - (lines.length - 1) * lh);   // two lines move up, never into the interface
  c.translate(540, bottom); c.scale(k, k);
  lines.forEach((l, r) => {
    let q = -(l.reduce((s, i) => s + W0[i], 0) + gap * (l.length - 1)) / 2;
    for (const i of l) {
      const w = p.words[i], nxt = p.words[i + 1], on = t >= w.s - .02, now = on && (!nxt || t < nxt.s), a = clamp((t - w.s + .02) / .1);
      const big = colors[w.key + ':' + w.n] ?? colors[w.key] ? .13 : .06, pop = now ? 1 + big * Ease.back(a, 2.6) : on ? 1 + big * (1 - clamp((t - nxt.s) / .12)) : .97, name = colors[w.key + ':' + w.n] ?? colors[w.key], col = CAPTION_COLORS[name] || name || '#ffffff';
      c.save(); c.translate(q + W0[i] / 2, r * lh + size * .33); c.scale(pop, pop); c.globalAlpha = on ? lerp(.5, 1, a) : .5;
      c.lineJoin = 'round'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 5; c.strokeStyle = '#10131c'; c.lineWidth = size * .17; c.strokeText(w.w, 0, 0); c.shadowColor = 'transparent'; c.fillStyle = col; c.fillText(w.w, 0, 0); c.restore(); q += W0[i] + gap;
    }
  });
  c.restore();
}
