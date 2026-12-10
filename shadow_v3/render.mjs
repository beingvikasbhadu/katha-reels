// Renders a shadow-puppet reel page to video with headless Chrome (written for katha-reels).
//   node shadow_v3/render.mjs --page auto/index.html --data stories/x/build/v3/reel.json --out reel.mp4 [--audio mix.wav] [--fps 30] [--workers 4]
//   node shadow_v3/render.mjs --page auto/index.html --data reel.json --stills 3,12.5,40 --stills-dir out/     (JPEG stills for checking)
// The page must define window.render(t), window.DUR and set window.READY = true. The folder of this file is served on 127.0.0.1,
// and the --data file is served as /reel.json. Frames go as JPEG into one ffmpeg per worker; the parts are joined losslessly, then muxed.
// env: FFMPEG (ffmpeg executable, default "ffmpeg"), CHROME (browser executable; default: playwright's chromium-headless-shell),
//      V3_ANGLE (e.g. swiftshader on machines without a GPU, such as GitHub Actions).
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawn, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PAGE = opt('--page', 'auto/index.html'), DATA = opt('--data'), OUT = opt('--out'), AUDIO = opt('--audio');
const FPS = +opt('--fps', 30), WK = +opt('--workers', Math.max(1, Math.min(4, os.cpus().length))), [W, H] = opt('--size', '1080x1920').split('x').map(Number);
const STILLS = opt('--stills'), SDIR = opt('--stills-dir', '.'), FF = process.env.FFMPEG || 'ffmpeg', Q = opt('--q', '');
const FROM = +opt('--from', 0), TO = opt('--to');
if (!DATA && /^(auto|gilded|illum|v6)\//.test(PAGE)) { console.error('--data <reel.json> is required'); process.exit(2); }
if (!STILLS && !OUT) { console.error('give --out <video.mp4> or --stills t1,t2,…'); process.exit(2); }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = await new Promise(res => {
  const s = http.createServer((q, r) => {
    let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400); return r.end(); }
    const file = u === '/reel.json' && DATA ? path.resolve(DATA) : path.resolve(HERE, '.' + u);
    if (file !== path.resolve(DATA || '') && !file.startsWith(HERE + path.sep)) { r.writeHead(403); return r.end(); }
    fs.readFile(file, (e, d) => { if (e) { r.writeHead(404); return r.end('not found'); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); r.end(d); });
  });
  s.listen(0, '127.0.0.1', () => res(s));
});
const URL0 = `http://127.0.0.1:${server.address().port}/${PAGE}${Q ? '?' + Q : ''}`;
const LAUNCH = { executablePath: process.env.CHROME || undefined,
  // software WebGL (no GPU): the 2D carving must stay on the CPU, or every 2D canvas also goes through SwiftShader (5-10x slower)
  args: [...(process.env.V3_ANGLE ? [`--use-angle=${process.env.V3_ANGLE}`] : []), ...(process.env.V3_ANGLE === 'swiftshader' ? ['--disable-accelerated-2d-canvas'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--font-render-hinting=none', '--force-color-profile=srgb'] };
const browsers = new Set();
const die = async msg => { console.error(msg); for (const b of browsers) await b.close().catch(() => {}); server.close(); process.exit(1); };

async function open() {
  const browser = await chromium.launch(LAUNCH); browsers.add(browser);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => die('[page error] ' + e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text().slice(0, 300)); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) console.error('[page] missing', r.status(), r.url()); });
  await page.goto(URL0);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 240000 }).catch(e => die('page never became ready: ' + e.message.split('\n')[0]));
  return { browser, page };
}

const t0 = Date.now();
if (STILLS) {
  const { browser, page } = await open(); fs.mkdirSync(SDIR, { recursive: true });
  for (const s of STILLS.split(',').map(Number)) {
    await page.evaluate(t => window.render(t), s);
    const f = path.join(SDIR, `still_${s.toFixed(2).padStart(6, '0')}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 90 }); console.log(f);
  }
  await browser.close(); server.close(); process.exit(0);
}

const probe = await open();
const DUR = await probe.page.evaluate(() => window.DUR);
const gl = await probe.page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : String(!!g); });
await probe.browser.close(); browsers.delete(probe.browser);
console.log(`DUR ${DUR}s | WebGL: ${gl}`);
const F0 = Math.round(FROM * FPS), F1 = Math.round((TO ? +TO : DUR) * FPS), N = F1 - F0, per = Math.ceil(N / WK);
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
const segDir = fs.mkdtempSync(path.join(path.dirname(path.resolve(OUT)), '.v3segs-'));
let done = 0;
await Promise.all([...Array(WK)].map(async (_, w) => {
  const a = F0 + w * per, b = Math.min(F1, a + per); if (a >= b) return;
  const { browser, page } = await open();
  const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', `seg_${String(w).padStart(2, '0')}.mp4`], { cwd: segDir, stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise(r => ff.on('close', r));
  for (let f = a; f < b; f++) {
    await page.evaluate(t => window.render(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93, timeout: 180000 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++done % 150 === 0) { const s = (Date.now() - t0) / 1000; console.log(`${done}/${N} frames  ${s.toFixed(0)}s  (${(done / s).toFixed(2)} fps)`); }
  }
  ff.stdin.end(); const code = await closed; await browser.close(); browsers.delete(browser);
  if (code !== 0) await die(`ffmpeg failed for worker ${w}`);
}));
server.close();
const segs = fs.readdirSync(segDir).filter(n => n.endsWith('.mp4')).sort();
fs.writeFileSync(path.join(segDir, 'list.txt'), segs.map(n => `file '${n}'`).join('\n'));
const mux = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt'];
if (AUDIO) mux.push('-i', path.resolve(AUDIO), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'apad', '-shortest');
else mux.push('-c', 'copy');
const r = spawnSync(FF, [...mux, '-movflags', '+faststart', path.resolve(OUT)], { cwd: segDir, stdio: 'inherit' });
fs.rmSync(segDir, { recursive: true, force: true });
if (r.status !== 0) { console.error('mux failed'); process.exit(1); }
const s = (Date.now() - t0) / 1000;
console.log(`RENDERED ${OUT}: ${N} frames in ${s.toFixed(0)}s (${(N / s).toFixed(2)} fps, ${WK} workers, WebGL ${gl})`);
