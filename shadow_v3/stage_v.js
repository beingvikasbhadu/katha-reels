// Vertical (1080×1920) stage for the katha reels: a tall cloth, a carved base panel below the ground strip (where Instagram's UI sits),
// a lacquer frame around the cloth for the closing pull-back, word-by-word captions at the top, and the closing follow plaque.
import { piece, drawPiece, fill, cut, cutLine, ink, within, lattice, coin, plum, meander, DYE } from './carve.js';
import { plaque } from './scenery.js';

export const CLOTH = [0, -800, 1920, 1420];            // the lit cloth, world units (x0, y0, x1, y1)
const GB = 985;

function basePanel() {        // dark carved hide below the ground strip: a lotus row, a lattice band, a meander edge
  return piece([-20, GB - 6, 1940, 1430], g => {
    const p = q => q.rect(-20, GB - 2, 1960, 1430 - GB);
    fill(g, '#3a2418', p);
    within(g, p, () => {
      for (let x = 30; x < 1920; x += 80) {
        const y = GB + 70;
        cut(g, q => { q.moveTo(x, y + 26); q.quadraticCurveTo(x - 22, y, x, y - 30); q.quadraticCurveTo(x + 22, y, x, y + 26); });
        cut(g, q => { q.moveTo(x - 30, y + 24); q.quadraticCurveTo(x - 36, y + 4, x - 20, y - 8); q.quadraticCurveTo(x - 14, y + 12, x - 30, y + 24); });
        cut(g, q => { q.moveTo(x + 30, y + 24); q.quadraticCurveTo(x + 36, y + 4, x + 20, y - 8); q.quadraticCurveTo(x + 14, y + 12, x + 30, y + 24); });
      }
      lattice(g, -20, GB + 130, 1940, GB + 230, 22, 4);
      meander(g, 0, GB + 270, 1920, 8, 2.4);
      for (let x = 40; x < 1920; x += 60) coin(g, x, GB + 320, 9);
      for (let x = 20; x < 1920; x += 90) plum(g, x, GB + 390, 7);
    });
    ink(g, 3, q => { q.moveTo(-20, GB + 120); q.lineTo(1940, GB + 120); q.moveTo(-20, GB + 240); q.lineTo(1940, GB + 240); });
  }, { ss: 1.2, seed: 90 });
}
let P = null;
export function buildStageV() {
  if (P) return P;
  P = { base: basePanel(),
    follow: plaque(1400, 560, [
      { text: 'अनसुनी कथाएँ', font: '400 150px "Rozha One"', y: -80 },
      { text: 'ऐसी और कथाओं के लिए फ़ॉलो करें', font: '400 58px "Tiro Devanagari Hindi"', y: 90 },
      { text: '@ansuni_.kathayein', font: '400 50px "Tiro Devanagari Hindi"', y: 175 }]) };
  return P;
}

// Lacquer frame bounding the cloth (front layer), seen when the camera pulls back
export function drawFrameV(g, Cam, spill = 1) {
  const [x0, y0, x1, y1] = CLOTH;
  g.save(); g.setTransform(Cam[0], Cam[1], Cam[2], Cam[3], Cam[4], Cam[5]);
  const lac = '#2a0d08', gold = '#8a6430';
  g.fillStyle = lac; g.fillRect(x0 - 900, y0 - 1600, x1 - x0 + 1800, 1600);
  g.fillStyle = '#46140c'; g.fillRect(x0 - 300, y0 - 200, x1 - x0 + 600, 170);
  g.strokeStyle = gold; g.lineWidth = 3;
  for (let x = x0 - 250; x < x1 + 250; x += 100) { g.beginPath(); g.ellipse(x + 50, y0 - 115, 34, 24, 0, Math.PI, 2 * Math.PI); g.stroke(); g.beginPath(); g.arc(x + 50, y0 - 115, 8, 0, 7); g.stroke(); }
  g.fillStyle = '#6a1a10'; g.fillRect(x0 - 300, y0 - 30, x1 - x0 + 600, 30);
  for (const x of [x0 - 230, x1]) {
    const gr = g.createLinearGradient(x, 0, x + 230, 0); gr.addColorStop(0, '#1a0806'); gr.addColorStop(.5, '#3e110a'); gr.addColorStop(1, '#1a0806');
    g.fillStyle = gr; g.fillRect(x, y0 - 1600, 230, y1 - y0 + 3200);
    g.strokeStyle = gold; g.lineWidth = 2.5; g.strokeRect(x + 24, y0 + 60, 182, y1 - y0 - 120);
  }
  g.fillStyle = lac; g.fillRect(x0 - 900, y1, x1 - x0 + 1800, 1600);
  g.fillStyle = '#5a170d'; g.fillRect(x0 - 300, y1, x1 - x0 + 600, 46);
  g.globalCompositeOperation = 'lighter';
  const sp = (a, b, c, d, gx0, gy0, gx1, gy1) => { const gr = g.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, `rgba(255,170,90,${.32 * spill})`); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(a, b, c - a, d - b); };
  sp(x0 - 300, y0 - 120, x1 + 300, y0, 0, y0, 0, y0 - 120); sp(x0 - 300, y1, x1 + 300, y1 + 120, 0, y1, 0, y1 + 120);
  sp(x0 - 160, y0, x0, y1, x0, 0, x0 - 160, 0); sp(x1, y0, x1 + 160, y1, x1, 0, x1 + 160, 0);
  g.restore();
}
export function drawAudienceV(g, a = 1, t = 0, W = 1080, H = 1920) {
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.fillStyle = '#080404'; g.filter = 'blur(3px)';
  [[150, H - 170, 100, 1], [470, H - 140, 115, 0], [800, H - 160, 105, 1], [1040, H - 130, 95, 0]].forEach(([x, y, r, bun], i) => {
    const bob = Math.sin(t * 1.3 + i * 2) * 3;
    g.beginPath(); g.ellipse(x, y + bob, r * .78, r, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + r * 1.25 + bob, r * 1.8, r * .9, 0, 0, 7); g.fill();
    if (bun) { g.beginPath(); g.arc(x - r * .2, y - r * .95 + bob, r * .3, 0, 7); g.fill(); }
  });
  g.restore();
}

// Captions: one short chunk at a time at the top, each word lights up as it is spoken (keywords in gold). A small seal names the speaker.
const WHO = { boy: 'नचिकेता', father: 'पिता', yama: 'यमराज' };
export function drawCaps(g, caps, t, W = 1080, names = WHO) {
  const c = caps.find(c => t >= c.t0 - .05 && t < c.t1); if (!c) return null;
  const a = Math.min(1, (t - c.t0 + .05) / .12, (c.t1 - t) / .15);
  const F = '400 70px "Tiro Devanagari Hindi"', y = 300;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.max(0, a); g.font = F; g.textBaseline = 'middle';
  const sp = g.measureText(' ').width * 1.4 + 12, ws = c.words.map(x => g.measureText(x.w).width), tw = ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1);
  const pad = 34, h = 116, bx = W / 2 - tw / 2 - pad, bw = tw + pad * 2;
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20; g.shadowOffsetY = 4;
  const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2); gr.addColorStop(0, 'rgba(46,22,14,.9)'); gr.addColorStop(1, 'rgba(22,10,7,.9)');
  g.fillStyle = gr; rr(g, bx, y - h / 2, bw, h, 10); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(168,129,63,.85)'; g.lineWidth = 2; rr(g, bx + 7, y - h / 2 + 7, bw - 14, h - 14, 6); g.stroke();
  if (names[c.who]) {   // speaker seal above the bar
    g.font = '400 34px "Rozha One"'; const sw = g.measureText(names[c.who]).width + 30, sx = W / 2 - sw / 2, sy = y - h / 2 - 50;
    g.fillStyle = '#b3261b'; rr(g, sx, sy, sw, 46, 6); g.fill(); g.fillStyle = '#f6dcc0'; g.textAlign = 'center'; g.fillText(names[c.who], W / 2, sy + 25); g.textAlign = 'left'; g.font = F;
  }
  let x = W / 2 - tw / 2;
  c.words.forEach((wd, i) => {
    const said = t >= wd.s, now = t >= wd.s && t < wd.e + .08;
    g.fillStyle = now ? '#ffb347' : said ? (wd.k ? '#f2c14e' : '#f3e2bf') : 'rgba(243,226,191,.45)';
    if (now) { g.save(); g.translate(x + ws[i] / 2, y + 6); g.scale(1.07, 1.07); g.fillText(wd.w, -ws[i] / 2, 0); g.restore(); }
    else g.fillText(wd.w, x, y + 6);
    x += ws[i] + sp;
  });
  g.restore();
  return [bx, y - h / 2, bx + bw, y + h / 2];
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
