// Carved scenery for "Nachiketa": ground strips, the sacrificial altar and its fire (swapped at 12 fps), Yama's gate, sun and moon, the three temptations,
// the lacquer stage frame, audience heads, the title plaque with cut-out Devanagari, and the storyteller's subtitle placard.
import { piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, cloud, beads, beadLine, plum, lattice, coin, meander, flameTongue, cutTaper, scalesOpen, DYE, MODE } from './carve.js';
import { mulberry } from './lib.js';
import { GROUND } from './story.js';

const GB = 985;
export const groundY = x => GROUND + 6 * Math.sin(x / 230) + 4 * Math.sin(x / 83 + 1);
const VERM = '#b8211a', SAFF = '#e0701c', INDIGO = '#1f4f78', INDIGO_D = '#173a5c', JADE = '#2f8a5c';

function ground(dark) {
  return piece([-20, GROUND - 30, 1940, GB + 6], g => {
    const top = []; for (let x = -20; x <= 1940; x += 16) top.push([x, groundY(x)]);
    const gp = q => poly(q, top.concat([[1940, GB], [-20, GB]]));
    fill(g, dark ? '#4a3a52' : '#8a5e30', gp);
    within(g, gp, () => {
      g.fillStyle = dark ? '#23182a' : DYE.brown; g.fillRect(-20, GB - 24, 1980, 32);
      meander(g, 0, GB - 8, 1920, 6, 1.8);
      if (!dark) {   // lotus-and-wave band of an earthen courtyard
        for (let x = 24; x < 1920; x += 48) { cut(g, q => { q.moveTo(x, groundY(x) + 34); q.quadraticCurveTo(x - 10, groundY(x) + 22, x, groundY(x) + 12); q.quadraticCurveTo(x + 10, groundY(x) + 22, x, groundY(x) + 34); }); coin(g, x + 24, GB - 38, 5); }
      } else {        // Death's realm: wave-strata of a dark river bank
        for (let row = 0; row < 3; row++) for (let x = (row % 2) * 18; x < 1940; x += 36) cutLine(g, 3, q => { const y = groundY(x) + 16 + row * 13; q.moveTo(x - 14, y + 4); q.quadraticCurveTo(x, y - 7, x + 14, y + 4); });
      }
    });
    ink(g, 2.4, q => poly(q, top, false), '#2e1a0c');
  }, { ss: 1.3, seed: dark ? 71 : 70 });
}
// —— Sacrificial altar (yajna kund): stepped brick platform ——
function altar() {
  return piece([-130, -110, 130, 6], g => {
    const tiers = [[-120, -36, 240, 40], [-90, -72, 180, 38], [-62, -102, 124, 32]];
    for (const [x, y, w, h] of tiers) {
      const b = q => q.rect(x, y, w, h);
      fill(g, '#9a4a24', b);
      within(g, b, () => { for (let yy = y + 4, r = 0; yy < y + h - 2; yy += 11, r++) for (let xx = x + 2 + (r % 2) * 10; xx < x + w; xx += 20) cut(g, q => q.rect(xx + 2, yy + 2, 15, 6)); });
      ink(g, 2, b);
    }
    const lip = q => q.rect(-68, -108, 136, 8); fill(g, VERM, lip); within(g, lip, () => beadLine(g, -60, -104, 60, -104, 1.5, 7)); ink(g, 1.5, lip);
  }, { ss: 2, seed: 72 });
}
// —— Fire: three carved flame pieces swapped at 12 fps ——
function fire(v) {
  return piece([-80, -200, 80, 6], g => {
    const r = mulberry(80 + v);
    const tongues = [[-44, 0, 120, 40, -1], [-14, 0, 176, 48, 1], [18, 0, 150, 44, -1], [44, 0, 110, 36, 1]];
    for (const [x, y, h, w, d] of tongues) {
      const hh = h * (.88 + r() * .24), ww = w * (.9 + r() * .2), dd = d * (v % 2 ? -1 : 1);
      g.save(); g.translate(x + (r() - .5) * 8, y); g.rotate((r() - .5) * .16);
      const o = q => flameTongue(q, hh, ww, dd); fill(g, VERM, o);
      const m = q => flameTongue(q, hh * .72, ww * .62, dd); fill(g, SAFF, m);
      const c = q => flameTongue(q, hh * .42, ww * .34, dd); fill(g, DYE.yellow, c);
      within(g, o, () => { for (let k = 1; k < 5; k++) cutLine(g, 1.3, q => { q.moveTo(-ww * .3, -hh * k / 6); q.quadraticCurveTo(0, -hh * k / 6 - 6, ww * .3, -hh * k / 6); }); });
      ink(g, 1.6, o); g.restore();
    }
  }, { ss: 2, seed: 81 + v });
}
// —— Yama's gate: two pillars, a horned lintel, latticed doors ——
function gate() {
  return piece([-250, -620, 250, 6], g => {
    for (const x of [-210, 150]) {
      const p = q => q.rect(x, -500, 60, 500);
      fill(g, INDIGO_D, p); within(g, p, () => { for (let y = -480; y < 0; y += 60) { lattice(g, x + 4, y, x + 56, y + 40, 10, 2); coin(g, x + 30, y + 50, 6); } }); ink(g, 2.2, p);
      const cap = q => poly(q, [[x - 14, -500], [x + 74, -500], [x + 64, -530], [x - 4, -530]]); fill(g, DYE.gold, cap); ink(g, 1.6, cap);
    }
    const doors = q => q.rect(-150, -420, 300, 420);
    fill(g, '#2a1a2a', doors);
    within(g, doors, () => { lattice(g, -150, -420, 150, 0, 22, 4); });
    ink(g, 3, q => { q.moveTo(0, -420); q.lineTo(0, 0); }, DYE.ink); ink(g, 2, doors);
    for (const x of [-30, 30]) { fill(g, DYE.gold, q => q.arc(x, -200, 9, 0, 7)); cut(g, q => q.arc(x, -200, 4, 0, 7)); }
    // Arched lintel with a buffalo head and horns at its centre
    const arch = q => smooth(q, [[-240, -500], [-220, -540], [-120, -570], [0, -580], [120, -570], [220, -540], [240, -500], [120, -520], [0, -526], [-120, -520]]);
    fill(g, VERM, arch); within(g, arch, () => { for (let x = -200; x <= 200; x += 40) cloud(g, x, -540, 9, x, 1.6, (x / 40) % 2 ? 1 : -1); beadLine(g, -210, -512, 210, -512, 2, 12); }); ink(g, 2.2, arch);
    const hd = q => smooth(q, [[-34, -560], [34, -560], [28, -520], [12, -494], [-12, -494], [-28, -520]]);
    fill(g, DYE.ink, hd); cut(g, q => { q.ellipse(-14, -536, 6, 4, 0, 0, 7); q.ellipse(14, -536, 6, 4, 0, 0, 7); }); cutLine(g, 1.6, q => { q.moveTo(-8, -506); q.quadraticCurveTo(0, -500, 8, -506); });
    for (const d of [-1, 1]) { const h = q => { q.moveTo(d * 28, -552); q.bezierCurveTo(d * 80, -560, d * 110, -590, d * 96, -620); q.bezierCurveTo(d * 92, -596, d * 70, -576, d * 30, -566); q.closePath(); }; fill(g, DYE.ink, h); }
  }, { ss: 1.4, seed: 73 });
}
function sun() {
  return piece([-96, -96, 96, 96], g => {
    const petals = q => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; q.moveTo(Math.cos(a - .14) * 52, Math.sin(a - .14) * 52); q.quadraticCurveTo(Math.cos(a) * 96, Math.sin(a) * 96, Math.cos(a + .14) * 52, Math.sin(a + .14) * 52); q.closePath(); } };
    fill(g, SAFF, petals); within(g, petals, () => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; cut(g, q => q.ellipse(Math.cos(a) * 68, Math.sin(a) * 68, 6, 2.6, a, 0, 7)); } }); ink(g, 1.6, petals);
    const d = q => q.arc(0, 0, 56, 0, 7); fill(g, DYE.yellow, d);
    within(g, d, () => { const pts = []; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; pts.push([Math.cos(a) * 46, Math.sin(a) * 46]); } beads(g, pts, 2.6); plum(g, 0, 0, 14); });
    ink(g, 2, d);
  }, { ss: 2, seed: 74 });
}
function moon() {
  return piece([-80, -80, 80, 80], g => {
    const c = q => { q.arc(0, 0, 70, 0, 7); q.arc(26, -14, 58, 0, 7, true); };
    fill(g, '#d8cfa8', c); within(g, c, () => { for (const [x, y] of [[-46, -20], [-40, 18], [-24, 44], [-50, -2]]) plum(g, x, y, 5); }); ink(g, 2, c);
  }, { ss: 2, seed: 75 });
}
// —— Temptations ——
function gold() {
  return piece([-140, -150, 140, 6], g => {
    const heap = q => smooth(q, [[-130, 0], [-110, -50], [-60, -100], [0, -140], [60, -100], [110, -50], [130, 0]]);
    fill(g, DYE.gold, heap);
    within(g, heap, () => { const r = mulberry(5); for (let y = -126; y < 0; y += 18) for (let x = -130 + (y / 18 % 2) * 9; x < 130; x += 18) coin(g, x + (r() - .5) * 4, y, 7); });
    ink(g, 2.2, heap);
    for (const [x, y] of [[-96, -10], [80, -14], [10, -150]]) { fill(g, VERM, q => q.arc(x, y, 12, 0, 7)); plum(g, x, y, 4); ink(g, 1.4, q => q.arc(x, y, 12, 0, 7)); }
  }, { ss: 1.8, seed: 76 });
}
function palace() {
  return piece([-200, -330, 200, 6], g => {
    const base = q => q.rect(-170, -60, 340, 60); fill(g, VERM, base); within(g, base, () => { for (let x = -150; x < 160; x += 30) coin(g, x, -30, 8); }); ink(g, 2, base);
    for (const x of [-150, -60, 30, 120]) { const c = q => q.rect(x, -200, 30, 140); fill(g, JADE, c); within(g, c, () => lattice(g, x, -200, x + 30, -60, 9, 1.8)); ink(g, 1.6, c); }
    const roof = q => smooth(q, [[-200, -196], [-150, -230], [-60, -250], [0, -300], [60, -250], [150, -230], [200, -196], [100, -210], [0, -224], [-100, -210]]);
    fill(g, DYE.gold, roof); within(g, roof, () => { for (let k = 0; k < 9; k++) cloud(g, -160 + k * 40, -222, 8, k, 1.5, k % 2 ? 1 : -1); }); ink(g, 2, roof);
    fill(g, VERM, q => q.arc(0, -308, 12, 0, 7)); cut(g, q => q.arc(0, -308, 5, 0, 7));
  }, { ss: 1.6, seed: 77 });
}
function banyan() {
  return piece([-220, -440, 220, 6], g => {
    const trunk = q => smooth(q, [[-30, 0], [-22, -120], [-30, -240], [30, -240], [22, -120], [30, 0]]);
    fill(g, DYE.brown, trunk); within(g, trunk, () => { for (let y = -220; y < 0; y += 18) cutLine(g, 1.6, q => { q.moveTo(-18, y); q.lineTo(0, y - 6); q.lineTo(18, y); }); }); ink(g, 1.8, trunk);
    const can = q => smooth(q, [[-210, -230], [-190, -330], [-110, -410], [0, -432], [110, -410], [190, -330], [210, -230], [120, -250], [0, -240], [-120, -250]]);
    fill(g, DYE.green, can);
    within(g, can, () => { const r = mulberry(9); for (let k = 0; k < 120; k++) { const x = -190 + r() * 380, y = -420 + r() * 180, a = r() * 6.28, L = 10 + r() * 6; cut(g, q => { q.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); q.quadraticCurveTo(x - Math.sin(a) * 5, y + Math.cos(a) * 5, x + Math.cos(a) * L, y + Math.sin(a) * L); q.quadraticCurveTo(x + Math.sin(a) * 5, y - Math.cos(a) * 5, x - Math.cos(a) * L, y - Math.sin(a) * L); }); } });
    ink(g, 2.2, can);
    for (const x of [-170, -120, -70, 70, 120, 170]) ink(g, 3, q => { q.moveTo(x, -236); q.quadraticCurveTo(x + 6, -120, x - 2, 0); }, DYE.brown);   // aerial roots
  }, { ss: 1.6, seed: 78 });
}

// —— Plaque with cut-out letters (title) ——
export function plaque(w, h, lines) {
  return piece([-w / 2 - 30, -h / 2 - 30, w / 2 + 30, h / 2 + 30], g => {
    const outer = q => { const r = 26; q.moveTo(-w / 2 + r, -h / 2); q.lineTo(w / 2 - r, -h / 2); q.quadraticCurveTo(w / 2 + 14, -h / 2 - 14, w / 2, -h / 2 + r); q.lineTo(w / 2, h / 2 - r); q.quadraticCurveTo(w / 2 + 14, h / 2 + 14, w / 2 - r, h / 2); q.lineTo(-w / 2 + r, h / 2); q.quadraticCurveTo(-w / 2 - 14, h / 2 + 14, -w / 2, h / 2 - r); q.lineTo(-w / 2, -h / 2 + r); q.quadraticCurveTo(-w / 2 - 14, -h / 2 - 14, -w / 2 + r, -h / 2); q.closePath(); };
    fill(g, '#3a1a10', outer);
    const band = q => { outer(q); q.rect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52); };
    fill(g, SAFF, band);
    within(g, band, () => { meander(g, -w / 2 + 30, -h / 2 + 20, w / 2 - 30, 5, 1.6); meander(g, -w / 2 + 30, h / 2 - 7, w / 2 - 30, 5, 1.6); for (let y = -h / 2 + 40; y < h / 2 - 30; y += 22) { coin(g, -w / 2 + 13, y, 6); coin(g, w / 2 - 13, y, 6); } });
    for (const [x, y] of [[-w / 2 + 13, -h / 2 + 13], [w / 2 - 13, -h / 2 + 13], [-w / 2 + 13, h / 2 - 13], [w / 2 - 13, h / 2 - 13]]) { fill(g, INDIGO, q => q.arc(x, y, 20, 0, 7)); plum(g, x, y, 7); ink(g, 2, q => q.arc(x, y, 20, 0, 7)); }
    ink(g, 2.5, outer); ink(g, 1.8, q => q.rect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52));
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const L of lines) { g.font = L.font; g.fillText(L.text, 0, L.y); }
    g.restore();
  }, { ss: 2, seed: 79, lit: true });   // lit: v4 letters it in burnished gold
}

let P = null;
export function buildScenery() {
  if (P) return P;
  P = { ground: ground(false), groundDark: ground(true), altar: altar(), fire: [0, 1, 2].map(fire), gate: gate(), sun: sun(), moon: moon(), gold: gold(), palace: palace(), banyan: banyan(),
    title: plaque(820, 300, [{ text: 'नचिकेता', font: '400 132px "Rozha One"', y: -18 }, { text: 'कठ उपनिषद् की कथा', font: '400 40px "Tiro Devanagari Hindi"', y: 94 }]) };
  return P;
}
// Draw a piece at world (x, y) with scale / rotation / press-on blur and alpha
export function place(g, C, pc, x, y, o = {}) {
  const s = o.s ?? 1, r = o.r ?? 0, c = Math.cos(r), sn = Math.sin(r), k = Math.hypot(C[0], C[1]);
  g.save(); g.globalCompositeOperation = MODE.op; if (o.alpha != null) g.globalAlpha = o.alpha; if (o.blur) g.filter = `blur(${o.blur * k}px)`;
  g.setTransform(C[0] * s * c, C[0] * s * sn, -C[0] * s * sn, C[3] * s * c, C[0] * x + C[4], C[3] * y + C[5]);
  drawPiece(g, pc); g.restore();
}

// —— Lacquer stage frame (foreground layer); spill = light on its inner edges ——
export function drawFrame(g, Cam, spill = 1) {
  g.save(); g.setTransform(Cam[0], Cam[1], Cam[2], Cam[3], Cam[4], Cam[5]);
  const lac = '#2a0d08', lac2 = '#46140c', gold = '#8a6430';
  g.fillStyle = lac; g.fillRect(-520, -620, 2960, 620);
  g.fillStyle = lac2; g.fillRect(-300, -200, 2520, 170);
  g.strokeStyle = gold; g.lineWidth = 3;
  for (let x = -250; x < 2200; x += 100) { g.beginPath(); g.ellipse(x + 50, -115, 34, 24, 0, Math.PI, 2 * Math.PI); g.stroke(); g.beginPath(); g.arc(x + 50, -115, 8, 0, 7); g.stroke(); }   // lotus arcade
  g.beginPath(); g.moveTo(-300, -200); g.lineTo(2220, -200); g.moveTo(-300, -30); g.lineTo(2220, -30); g.stroke();
  g.fillStyle = '#6a1a10'; g.fillRect(-300, -30, 2520, 30);
  for (const x of [-230, 1920]) {
    const gr = g.createLinearGradient(x, 0, x + 230, 0); gr.addColorStop(0, '#1a0806'); gr.addColorStop(.5, '#3e110a'); gr.addColorStop(1, '#1a0806');
    g.fillStyle = gr; g.fillRect(x, -620, 230, 2200);
    g.strokeStyle = gold; g.lineWidth = 2.5; g.strokeRect(x + 24, 60, 182, 900);
  }
  g.fillStyle = lac; g.fillRect(-520, 1080, 2960, 700);
  g.fillStyle = '#5a170d'; g.fillRect(-300, 1080, 2520, 46);
  g.strokeStyle = gold; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-300, 1126); g.lineTo(2220, 1126); g.stroke();
  g.globalCompositeOperation = 'lighter';
  const sp = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => { const gr = g.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, `rgba(255,170,90,${.32 * spill})`); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0); };
  sp(-300, -120, 2220, 0, 0, 0, 0, -120); sp(-300, 1080, 2220, 1200, 0, 1080, 0, 1200); sp(-160, -30, 0, 1110, 0, 0, -160, 0); sp(1920, -30, 2080, 1110, 1920, 0, 2080, 0);
  g.restore();
}
export function drawAudience(g, a = 1, t = 0, rise = 0) {
  if (a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.fillStyle = '#080404'; g.filter = 'blur(3px)';
  const heads = [[240, 1020, 96, 1], [590, 1050, 108, 0], [930, 1065, 88, 1], [1310, 1035, 104, 0], [1660, 1055, 96, 1]];
  heads.forEach(([x, y, r, bun], i) => {
    const bob = Math.sin(t * 1.3 + i * 2) * 3;
    g.beginPath(); g.ellipse(x, y + bob, r * .78, r, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + r * 1.25 + bob, r * 1.8, r * .9, 0, 0, 7); g.fill();
    if (bun) { g.beginPath(); g.arc(x - r * .2, y - r * .95 + bob, r * .3, 0, 7); g.fill(); }
  });
  g.restore();
}
// —— Storyteller's placard (subtitles): dark lacquer board, gold line, vermilion seal "कथा" ——
export function drawSub(g, text, a = 1, slide = 0, W = 1920, H = 1080) {
  if (!text || a <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
  const F = '400 46px "Tiro Devanagari Hindi"';
  g.font = F;
  const tw = g.measureText(text).width, seal = 50, padL = 22, padR = 36, gap = 20;
  const w = padL + seal + gap + tw + padR, h = 78, x = W / 2 - w / 2, y = H - 54 - h + slide * 18;
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 4;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(46,22,14,.93)'); gr.addColorStop(.5, 'rgba(30,14,9,.93)'); gr.addColorStop(1, 'rgba(22,10,7,.93)');
  g.fillStyle = gr; rr(g, x, y, w, h, 6); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(168,129,63,.8)'; g.lineWidth = 1.5; rr(g, x + 6, y + 6, w - 12, h - 12, 3); g.stroke();
  const sx = x + padL, sy = y + (h - seal) / 2;
  g.fillStyle = '#b3261b'; rr(g, sx, sy, seal, seal, 4); g.fill();
  g.strokeStyle = 'rgba(255,220,190,.55)'; g.lineWidth = 1.2; rr(g, sx + 3.5, sy + 3.5, seal - 7, seal - 7, 2); g.stroke();
  g.font = '400 24px "Rozha One"'; g.fillStyle = '#f6dcc0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('कथा', sx + seal / 2, sy + seal / 2 + 3);
  g.font = F; g.fillStyle = '#f3e2bf'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, sx + seal + gap, y + h / 2 + 4);
  g.restore();
  return [x, y, x + w, y + h];
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
