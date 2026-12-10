// v4 model sheet: every character preset painted, 4 × 3 per page (?t=0,1,2…) on the ultramarine ground.
import { PIG, leaf } from './paint.js';
import { MODE } from '../carve.js';
import { buildCharacter, drawPuppet, STAND, kOf } from '../auto/puppet.js';
const W = 1080, H = 1920, qs = new URLSearchParams(location.search);
const data = await (await fetch('/reel.json')).json();
const ids = Object.keys(data.cast);
const g = document.getElementById('c').getContext('2d');
await document.fonts.load('400 30px "Tiro Devanagari Hindi"', 'क');
window.DUR = 1;
const lit = +(qs.get('lit') ?? .35);
MODE.glint = (q, p) => { if (!p.gl) return; const a = q.globalAlpha; q.globalAlpha = a * lit; q.drawImage(p.gl, p.x0, p.y0, p.w, p.h); q.globalAlpha = a; };
window.render = t => {
  const page = Math.floor(t), sel = ids.slice(page * 12, page * 12 + 12);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PIG.ultra; g.fillRect(0, 0, W, H);
  sel.forEach((id, i) => {
    if (!data.cast[id].__built) { buildCharacter(id, data.cast[id]); data.cast[id].__built = 1; }
    const cx = 180 + (i % 3) * 360, gy = 600 + Math.floor(i / 3) * 450, s = .72;
    const poses = [{}, { handF: [70, 30] }, { handF: [60, -70] }, { handF: [34, 24], handB: [30, 26] }];
    drawPuppet(g, [s, 0, 0, s, cx, gy], id, { x: 0, y: -STAND * kOf(id), face: i % 2 ? -1 : 1, ...poses[i % 4], t });
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f3e2bf'; g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillText(id, cx, gy + 40);
  });
};
window.render(+(qs.get('t') ?? 0)); window.READY = true;
