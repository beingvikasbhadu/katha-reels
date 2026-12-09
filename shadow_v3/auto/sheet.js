// Model sheet: every character preset as a puppet, 4 × 3 per page (?page=0,1,2…) — for checking the puppet library.
import { makeGL } from '../gl.js';
import { canvas } from '../carve.js';
import { buildCharacter, drawPuppet, STAND, kOf } from './puppet.js';
const W = 1080, H = 1920, qs = new URLSearchParams(location.search);
const data = await (await fetch('/reel.json')).json();
const ids = Object.keys(data.cast);
const [trc, tr] = canvas(W, H), [frc, fr] = canvas(W, H), GL = makeGL(document.getElementById('gl'));
await document.fonts.load('400 30px "Tiro Devanagari Hindi"', 'क');
window.DUR = 1;
window.render = t => {
  const page = Math.floor(t), sel = ids.slice(page * 12, page * 12 + 12);
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = '#fff'; tr.fillRect(0, 0, W, H); fr.clearRect(0, 0, W, H);
  sel.forEach((id, i) => {
    if (!data.cast[id].__built) { buildCharacter(id, data.cast[id]); data.cast[id].__built = 1; }
    const cx = 180 + (i % 3) * 360, gy = 600 + Math.floor(i / 3) * 450, s = .72;
    const C = [s, 0, 0, s, cx, gy];
    const poses = [{}, { handF: [70, 30] }, { handF: [60, -70] }, { handF: [34, 24], handB: [30, 26] }];
    drawPuppet(tr, C, id, { x: 0, y: -STAND * kOf(id), face: i % 2 ? -1 : 1, ...poses[i % 4], t });
    fr.fillStyle = '#f3e2bf'; fr.font = '28px sans-serif'; fr.textAlign = 'center'; fr.fillText(id, cx, gy + 40);
  });
  GL.render(trc, frc, { cam: [W / 2, H / 2, 1], rect: [0, 0, W, H], lamps: [[540, 500, 1, .4], [200, 900, .8, .4], [880, 900, .8, .4], [540, 1400, .9, .4]], sigB: 700, sigC: 120, amb: .3, expo: .75, bloom: .3, vign: .45, sat: 1.1, contrast: .15 });
};
window.render(+(qs.get('t') ?? 0)); window.READY = true;
