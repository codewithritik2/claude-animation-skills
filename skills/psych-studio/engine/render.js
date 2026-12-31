// render.js: node render.js <episode> still 0.5,1.2 [outdir]  |  node render.js <episode> frames <first> <last> <out.mp4>
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [ep, mode, a, b, c] = process.argv.slice(2), root = path.join(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--allow-file-access-from-files'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(`file://${root}/engine/player.html?ep=${encodeURIComponent(ep)}&render=1`); await page.waitForFunction(() => window.READY || window.LOAD_ERROR, null, { timeout: 30000 });
    const bad = await page.evaluate(() => window.LOAD_ERROR); if (bad) throw new Error(bad);
    const frame = f => page.evaluate(f => { renderFrame(f); return grab(); }, f).then(d => Buffer.from(d.split(',')[1], 'base64'));
    if (mode === 'total') console.log(await page.evaluate(() => TOTAL_FRAMES));
    else if (mode === 'cues') console.log(JSON.stringify(await page.evaluate(() => ({ dur: EP.dur, sfx: (EP.sfx || []).map(([name, at, db, pan]) => ({ name, at, db, pan })).sort((a, b) => a.at - b.at), sections: EP.music || [], shots: EP.shots.map(s => ({ name: s.name, start: s.start, end: s.end, set: s.env === ENVIRONMENTS.burst ? 'burst' : s.env === ENVIRONMENTS.board ? 'board' : 'navy-room', cast: s.actors.map(a => a.name), out: s.tr })), captions: EP.phrases.map(p => ({ s: p.s, e: p.e, words: p.words.map(w => ({ w: w.w, s: w.s, e: w.e })) })) })), null, 1));
    else if (mode === 'still') { const dir = b || path.join(root, 'renders', 'stills'); fs.mkdirSync(dir, { recursive: true }); if (process.env.SAFE) await page.evaluate(() => { window.SHOW_SAFE = true; }); for (const t of a.split(',').map(Number)) fs.writeFileSync(path.join(dir, `${ep}_${t.toFixed(2)}.png`), await frame(Math.round(t * 30))); }
    else {                                                 // lossless frames -> high-quality intermediate; the final encode happens once, in build.sh
      const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd,format=yuv444p', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '4', '-r', '30', c], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = +a; f < +b; f++) if (!ff.stdin.write(await frame(f))) await new Promise(r => ff.stdin.once('drain', r));
      ff.stdin.end(); if (await new Promise(r => ff.on('close', r))) throw new Error('ffmpeg failed');
    }
    if (errs.length) throw new Error(errs.join('; '));
  } finally { await browser.close(); }
})().catch(e => { console.error('render failed:', e.message); process.exit(1); });
