// node tools/shots.mjs out.png WxH '<json list of draw() options>'  -> one contact sheet row
import { open } from '../engine/core/server.mjs'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [out, size, js, query = ''] = process.argv.slice(2); const [w, h] = size.split('x').map(Number); const { page, close } = await open('tools/viewer.html' + query, { w, h }); const F = [];
for (const [i, o] of JSON.parse(js).entries()) { await page.evaluate(o => window.draw(o), o); F.push(`/tmp/_s${process.pid}_${i}.png`); await page.screenshot({ path: F[i] }); } await close();
execFileSync('ffmpeg', ['-v', 'error', '-y', ...F.flatMap(f => ['-i', f]), ...(F.length > 1 ? ['-filter_complex', `hstack=${F.length}`] : []), out]); F.forEach(f => fs.unlinkSync(f));
