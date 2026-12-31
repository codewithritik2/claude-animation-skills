// captions.js: reference caption style. Phrases of up to 3 words; words still to come are dimmed, the spoken word pops,
// key words take a colour. All timing comes from WORDS (word-level alignment of the voiceover).
const CAPTION_COLORS = { yellow: '#f2c530', pink: '#f0408a', green: '#6ee77f', blue: '#6ec6ee', purple: '#b07cf2', red: '#ec3b45' };
const capKey = w => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
function buildPhrases(words, o = {}) {
  const max = o.maxWords || 3, out = []; let cur = null;
  words.forEach((w, i) => { const prev = words[i - 1], brk = !cur || cur.words.length >= max || /[.,?!:;]$/.test(prev.w) || w.s - prev.e > .7 || (cur.words.map(q => q.w).join(' ') + w.w).length > 19; if (brk) out.push(cur = { words: [] }); cur.words.push(w); });
  // never leave a tiny word alone on screen when it can join its neighbour
  for (let i = out.length - 1; i > 0; i--) { const a = out[i - 1], b = out[i], last = a.words[a.words.length - 1]; if (b.words.length === 1 && b.words[0].w.length < 4 && a.words.length < max + 1 && !/[.?!]$/.test(last.w)) { a.words.push(...b.words); out.splice(i, 1); } }
  out.forEach((p, i) => { p.s = p.words[0].s; const n = out[i + 1], e = p.words[p.words.length - 1].e; p.e = n && n.words[0].s - e < .5 ? n.words[0].s : e + .3; });
  return out;
}
function drawCaptions(c, phrases, t, o = {}) {
  const p = phrases.find(q => t >= q.s && t < q.e); if (!p) return;
  const size = o.size || 92, colors = o.keywords || {}, cy = o.y || 1444, maxW = 2 * Math.min(540 - SAFE.left, SAFE.right - 540) - 10, gap = size * .33, lh = size * 1.06;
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
      const pop = now ? 1 + .075 * Ease.back(a, 2.2) : on ? 1 + .075 * (1 - clamp((t - nxt.s) / .12)) : .97, col = CAPTION_COLORS[colors[capKey(w.w)]] || colors[capKey(w.w)] || '#ffffff';
      c.save(); c.translate(q + W0[i] / 2, r * lh + size * .33); c.scale(pop, pop); c.globalAlpha = on ? lerp(.5, 1, a) : .5;
      c.lineJoin = 'round'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 5; c.strokeStyle = '#10131c'; c.lineWidth = size * .17; c.strokeText(w.w, 0, 0); c.shadowColor = 'transparent'; c.fillStyle = col; c.fillText(w.w, 0, 0); c.restore(); q += W0[i] + gap;
    }
  });
  c.restore();
}
