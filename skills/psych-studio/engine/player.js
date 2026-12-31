// player.js: loads the studio files and one episode, then plays it. Open player.html?ep=demo-001 in a browser (double-click works).
(async () => {
  const q = new URLSearchParams(location.search), ep = q.get('ep') || 'demo-001', base = `../episodes/${ep}/`;
  const load = (src, optional) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => optional ? ok() : no(new Error('cannot load ' + src)); document.head.append(s); });
  if (!window.BUNDLED) { for (const f of STUDIO_FILES) await load('../' + f); await load(base + 'words.js', true); await load(base + 'episode.js'); }
  await document.fonts.load('italic 900 40px Studio'); if (!document.fonts.check('italic 900 40px Studio')) throw new Error('caption font did not load');
  initCanvas(document.getElementById('c')); startEpisode(); renderFrame(0); window.READY = true;
  if (q.get('render')) return;
  const seek = document.getElementById('seek'), play = document.getElementById('play'), time = document.getElementById('time'), au = new Audio(window.BUNDLED_AUDIO || base + 'audio/mix.wav'); let on = false, t = 0, last = 0;
  seek.max = TOTAL_FRAMES - 1; const show = () => { renderFrame(Math.floor(t * FPS)); seek.value = Math.floor(t * FPS); time.textContent = `${t.toFixed(2)} / ${EP.dur.toFixed(1)} s`; };
  const set = v => { on = v; play.textContent = v ? 'Pause' : 'Play'; if (v) { au.currentTime = t; au.play().catch(() => {}); last = performance.now(); requestAnimationFrame(tick); } else au.pause(); };
  function tick(n) { if (!on) return; t += (n - last) / 1000; last = n; if (t >= EP.dur) { t = 0; au.currentTime = 0; au.play().catch(() => {}); } show(); requestAnimationFrame(tick); }
  play.onclick = () => set(!on); seek.oninput = () => { set(false); t = seek.value / FPS; show(); }; document.getElementById('safe').onclick = () => { window.SHOW_SAFE = !window.SHOW_SAFE; show(); }; show();
})().catch(e => { window.LOAD_ERROR = e.message; console.error(e); });
