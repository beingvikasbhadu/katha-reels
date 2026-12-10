// v6 model sheet: every character preset as an illuminated figure, 3 × 3 per page (?t=0,1,2…).
import { initTextures, paintTex, GL } from './lib6.js';
import { buildCharacter, drawPuppet, STAND, kOf } from './fig6.js';
const W = 1080, H = 1920, data = await (await fetch('/reel.json')).json(), ids = Object.keys(data.cast);
const g = document.getElementById('c').getContext('2d');
initTextures(); window.DUR = 1;
const poses = [{}, { handF: [70, 30] }, { handF: [60, -70] }, { handF: [34, 24], handB: [30, 26] }, { handF: [96, 10], handB: [-30, -60] }];
window.render = t => {
  const page = Math.floor(t), sel = ids.slice(page * 9, page * 9 + 9);
  g.setTransform(1, 0, 0, 1, 0, 0); const pt = g.createPattern(paintTex('#14205e', '#3a52b0'), 'repeat'); g.fillStyle = pt; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2f6b3a'; for (let r = 0; r < 3; r++) g.fillRect(0, 560 + r * 620, W, 70);
  sel.forEach((id, i) => {
    if (!data.cast[id].__b) { buildCharacter(id, data.cast[id]); data.cast[id].__b = 1; }
    const cx = 180 + (i % 3) * 360, gy = 570 + Math.floor(i / 3) * 620, s = .95;
    drawPuppet(g, [s, 0, 0, s, cx, gy], id, { x: 0, y: -STAND * kOf(id), face: i % 2 ? -1 : 1, ...poses[i % 5], t });
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f3e2bf'; g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText(id, cx, gy + 52);
  });
};
window.render(+(new URLSearchParams(location.search).get('t') ?? 0)); window.READY = true;
