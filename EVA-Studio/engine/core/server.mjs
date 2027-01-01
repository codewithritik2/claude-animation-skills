// Headless render host: serves EVA-Studio on loopback and opens a page with software or GPU WebGL.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
export async function open(url, { w = 1080, h = 1920 } = {}) {
  const srv = http.createServer((q, r) => { const p = path.resolve(ROOT, '.' + path.posix.normalize('/' + decodeURIComponent(q.url.split('?')[0]))); if (!p.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); } fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const gl = process.env.GL === 'gpu' ? ['--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ args: [...gl, '--ignore-gpu-blocklist'], ...(process.env.ANIM_BROWSER ? { channel: process.env.ANIM_BROWSER } : {}) }); const page = await b.newPage({ viewport: { width: w, height: h } });
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log('[page]', m.text()); }); page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/${url}`); await page.waitForFunction(() => window.ready, null, { timeout: 120000 }); await page.evaluate(() => window.ready);
  return { page, close: async () => { await b.close(); srv.close(); } };
}
