// bundle.js: node engine/bundle.js <episode> [out.html]  -> one self-contained HTML preview (code, font and sound inside)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), root = path.join(__dirname, '..'), ep = process.argv[2], dir = path.join(root, 'episodes', ep), out = process.argv[3] || path.join(root, 'renders', ep + '.html');
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), safe = s => s.replace(/<\/script/gi, '<\\/script'), wav = path.join(dir, 'audio', 'mix.wav');
let au = ''; if (fs.existsSync(wav)) au = 'data:audio/mpeg;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '160k', '-f', 'mp3', '-'], { maxBuffer: 1 << 28 }).toString('base64');
const files = [...require('./manifest.js').map(read), fs.existsSync(path.join(dir, 'words.js')) ? fs.readFileSync(path.join(dir, 'words.js'), 'utf8') : '', fs.readFileSync(path.join(dir, 'episode.js'), 'utf8')];
let h = read('engine/player.html').replace('url(../fonts/Nunito-900-italic.woff2)', () => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'fonts/Nunito-900-italic.woff2')).toString('base64') + ')');
h = h.replace('<script src="manifest.js"></script><script src="player.js"></script>', () => files.map(f => `<script>${safe(f)}</script>`).join('\n') + `<script>window.BUNDLED=true;window.BUNDLED_AUDIO=${JSON.stringify(au)};</script><script>${safe(read('engine/player.js'))}</script>`);
fs.writeFileSync(out, h); console.log(out, (h.length / 1024).toFixed(0) + ' KB');
