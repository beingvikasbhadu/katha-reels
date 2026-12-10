// v6 things: weapons, holy objects and hanging pieces, painted as in an illuminated miniature (gold leaf where it is gold).
// drawItem(g, name, palm, ang, face): in the figure's user space, gripped at the palm, standing upright.
// itemPiece(name): the same thing pre-painted as a piece {c, x0, y0, w, h, gl} for the player's props, flying gifts and hanging pieces.
import { P2, paint, leaf, leafCord, ink, triad, pearls, pearlLine, tubePath, hiLine, star8, cnv, GL, gpush, setZoom, TAU,
  INK, VERM, VERM_D, ULTRA, ULTRA_D, WHITE, ROSE, ROSE_D, VERDI, VERDI_D, WOOD, WOOD_D, dark } from './lib6.js';

const STEEL = '#cfd6e2', STEEL_D = '#8a94a6';
export const HOLD = { bow: { s: .95 }, trident: { s: 1 }, mace: { s: .95, r: .25 }, sword: { s: .95, r: .35 }, chakra: { s: .9, up: 30 }, conch: { s: .9 }, lotus: { s: .9 },
  flute: { s: .9, r: 1.35 }, kamandalu: { s: .85, hang: 1 }, staff: { s: 1.05 }, shield: { s: .85 }, axe: { s: .95, r: .2 }, diya: { s: .9 }, kavach: { s: .8 }, crown: { s: .8 } };
const D = {
  bow(g) { const limb = P2(q => { q.moveTo(-4, -150); q.bezierCurveTo(26, -100, 26, 100, -4, 150); });
    g.strokeStyle = INK; g.lineWidth = 11; g.lineCap = 'round'; g.stroke(limb); g.strokeStyle = WOOD; g.lineWidth = 7; g.stroke(limb);
    g.strokeStyle = 'rgba(255,252,238,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-4, -148); g.lineTo(-4, 148); g.stroke();
    for (const y of [-150, 150]) { const t = P2(q => q.arc(-4, y, 6, 0, TAU)); leaf(g, t, [-10, y - 6, 12, 12], { lw: 1.4, squares: false, rim: false }); }
    leafCord(g, P2(q => { q.moveTo(14, -14); q.lineTo(14, 14); }), 6, { ink: 2 }); },
  trident(g) { leafCord(g, P2(q => { q.moveTo(0, 30); q.lineTo(0, -170); }), 6, { ink: 2.4 });
    const pr = P2(q => { q.moveTo(-30, -190); q.bezierCurveTo(-30, -168, -16, -160, -2, -162); q.lineTo(-4, -226); q.lineTo(4, -226); q.lineTo(2, -162); q.bezierCurveTo(16, -160, 30, -168, 30, -190); q.bezierCurveTo(24, -176, 12, -172, 4, -172); q.lineTo(-4, -172); q.bezierCurveTo(-12, -172, -24, -176, -30, -190); q.closePath(); });
    leaf(g, pr, [-30, -226, 60, 66], { lw: 2, squares: false }); gpush(g, 0, -190, 40, 1); },
  mace(g) { leafCord(g, P2(q => { q.moveTo(0, 26); q.lineTo(0, -120); }), 7, { ink: 2.4 });
    const hd = P2(q => q.ellipse(0, -150, 30, 36, 0, 0, TAU)); leaf(g, hd, [-30, -186, 60, 72], { lw: 2.2, squares: false });
    g.save(); g.clip(hd); g.strokeStyle = 'rgba(100,54,6,.55)'; g.lineWidth = 1.8; for (const x of [-16, 0, 16]) { g.beginPath(); g.moveTo(x, -184); g.quadraticCurveTo(x * 1.6, -150, x, -116); g.stroke(); } g.restore();
    const tp = P2(q => q.arc(0, -190, 6, 0, TAU)); paint(g, tp, VERM, null, 0, 1.4); gpush(g, 0, -150, 40, 1); },
  sword(g) { const bl = P2(q => { q.moveTo(-7, -14); q.lineTo(-7, -170); q.lineTo(0, -190); q.lineTo(7, -170); q.lineTo(7, -14); q.closePath(); }); paint(g, bl, STEEL, STEEL_D, 3, 2);
    hiLine(g, [[-2, -20], [-2, -168]], 1.6, .8);
    leafCord(g, P2(q => { q.moveTo(-20, -12); q.lineTo(20, -12); }), 6, { ink: 2 }); leafCord(g, P2(q => { q.moveTo(0, -8); q.lineTo(0, 22); }), 6, { ink: 2 }); },
  chakra(g, t = 0) { g.save(); g.rotate(t * 2.5);
    const ring = P2(q => { q.arc(0, 0, 48, 0, TAU); q.arc(0, 0, 32, 0, TAU, true); }); leaf(g, ring, [-48, -48, 96, 96], { lw: 2, squares: false });
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, th = P2(q => { q.moveTo(Math.cos(a - .1) * 48, Math.sin(a - .1) * 48); q.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); q.lineTo(Math.cos(a + .1) * 48, Math.sin(a + .1) * 48); q.closePath(); }); leaf(g, th, [-62, -62, 124, 124], { lw: 1.4, squares: false, rim: false }); }
    g.strokeStyle = 'rgba(100,54,6,.7)'; g.lineWidth = 2.4; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); g.lineTo(Math.cos(a) * 32, Math.sin(a) * 32); g.stroke(); }
    const hub = P2(q => q.arc(0, 0, 9, 0, TAU)); paint(g, hub, VERM, null, 0, 1.6); pearls(g, 0, 0, 40, 16, 1.6, .9); g.restore(); gpush(g, 0, 0, 70, 1.1); },
  conch(g) { const c = P2(q => { q.moveTo(-14, 30); q.bezierCurveTo(-34, 0, -26, -40, 0, -56); q.bezierCurveTo(22, -46, 26, -10, 12, 14); q.bezierCurveTo(6, 26, -4, 34, -14, 30); q.closePath(); });
    paint(g, c, '#f6f0e2', '#c8bca4', 6, 2.2); g.save(); g.clip(c); g.strokeStyle = 'rgba(160,130,100,.7)'; g.lineWidth = 1.8; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(4, -30 + k * 14, 18 - k * 2, Math.PI * .9, Math.PI * 1.9); g.stroke(); } g.restore();
    leafCord(g, P2(q => { q.moveTo(-14, 28); q.quadraticCurveTo(-2, 18, 10, 18); }), 3.5, { ink: 1.6 }); },
  lotus(g) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(4, -10, 0, -34); g.stroke(); g.strokeStyle = VERDI; g.lineWidth = 3.6; g.stroke();
    for (const [a, l] of [[-1.2, 40], [-.6, 46], [0, 50], [.6, 46], [1.2, 40]]) { const pt = P2(q => { q.moveTo(0, -34); q.bezierCurveTo(Math.sin(a - .35) * l, -34 - Math.cos(a - .35) * l, Math.sin(a + .35) * l, -34 - Math.cos(a + .35) * l, 0, -34); q.closePath(); }); paint(g, pt, a === 0 ? '#f0a8b4' : ROSE, ROSE_D, 3, 1.8); }
    const c = P2(q => q.arc(0, -38, 5, 0, TAU)); leaf(g, c, [-5, -43, 10, 10], { lw: 1.2, squares: false, rim: false }); },
  flute(g) { const f = P2(q => q.rect(-5, -150, 10, 170)); paint(g, f, '#8a5a30', '#5a3416', 2, 2);
    for (const y of [-140, -60, 10]) leafCord(g, P2(q => { q.moveTo(-6, y); q.lineTo(6, y); }), 4, { ink: 1.5 });
    g.fillStyle = INK; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(0, -120 + k * 14, 1.8, 0, TAU); g.fill(); }
    pearlLine(g, [[0, 20], [0, 40]], 6, 1.4, .9); },
  kamandalu(g) { const b = P2(q => { q.moveTo(-26, -20); q.bezierCurveTo(-34, 20, -20, 44, 0, 44); q.bezierCurveTo(20, 44, 34, 20, 26, -20); q.closePath(); }); leaf(g, b, [-34, -20, 68, 64], { lw: 2.2, squares: false });
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(-20, -20); g.quadraticCurveTo(0, -60, 20, -20); g.stroke(); g.strokeStyle = WOOD; g.lineWidth = 4; g.stroke();
    const sp = P2(q => { q.moveTo(24, 0); q.lineTo(44, -14); q.lineTo(46, -8); q.lineTo(28, 10); q.closePath(); }); leaf(g, sp, [24, -14, 22, 24], { lw: 1.6, squares: false, rim: false }); gpush(g, 0, 14, 40, 1); },
  staff(g) { const s = tubePath([[0, 40], [2, -80], [-2, -200]], [9, 8, 7]); paint(g, s, WOOD, WOOD_D, 3, 2.2); leafCord(g, P2(q => { q.moveTo(-6, -200); q.lineTo(6, -200); }), 5, { ink: 1.6 }); },
  shield(g) { const s = P2(q => q.arc(0, 0, 46, 0, TAU)); paint(g, s, VERM, VERM_D, 8, 2.4); const r = P2(q => { q.arc(0, 0, 46, 0, TAU); q.arc(0, 0, 38, 0, TAU, true); }); leaf(g, r, [-46, -46, 92, 92], { lw: 1.8, squares: false, rule: 'evenodd' });
    const b = P2(q => q.arc(0, 0, 12, 0, TAU)); leaf(g, b, [-12, -12, 24, 24], { lw: 1.8, squares: false }); pearls(g, 0, 0, 26, 12, 1.8, .9); gpush(g, 0, 0, 50, 1); },
  axe(g) { const h = tubePath([[0, 30], [0, -170]], [9, 8]); paint(g, h, WOOD, WOOD_D, 3, 2.2);
    const bl = P2(q => { q.moveTo(0, -168); q.bezierCurveTo(30, -180, 50, -160, 46, -120); q.bezierCurveTo(36, -134, 18, -132, 0, -128); q.closePath(); }); paint(g, bl, STEEL, STEEL_D, 4, 2.2); hiLine(g, [[10, -164], [40, -150]], 1.6, .8); },
  diya(g, t = 0) { const b = P2(q => { q.moveTo(-30, -6); q.bezierCurveTo(-26, 16, 26, 16, 30, -6); q.bezierCurveTo(10, -2, -10, -2, -30, -6); q.closePath(); }); paint(g, b, '#b0603a', '#7a3a1c', 4, 2.2);
    const fl = 1 + .08 * Math.sin(t * 13), f = P2(q => { q.moveTo(-6, -8); q.bezierCurveTo(-10, -26 * fl, 0, -40 * fl, 2, -52 * fl); q.bezierCurveTo(6, -36 * fl, 12, -22 * fl, 6, -8); q.closePath(); });
    leaf(g, f, [-10, -52, 22, 46], { lw: 1.6, squares: false, dim: 0 }); const c = P2(q => q.ellipse(0, -20, 3, 7, 0, 0, TAU)); paint(g, c, VERM, null, 0, 0); gpush(g, 0, -26, 60, 1.2); },
  kavach(g) { const a = P2(q => { q.moveTo(-40, -60); q.bezierCurveTo(-10, -70, 10, -70, 40, -60); q.bezierCurveTo(46, -10, 34, 40, 0, 62); q.bezierCurveTo(-34, 40, -46, -10, -40, -60); q.closePath(); });
    leaf(g, a, [-46, -70, 92, 132], { lw: 2.4, squares: false }); g.save(); g.clip(a); g.strokeStyle = 'rgba(100,54,6,.55)'; g.lineWidth = 1.5;
    for (let y = -56; y < 60; y += 11) for (let x = -44 + (Math.round(y / 11) % 2) * 6; x < 46; x += 12) { g.beginPath(); g.arc(x, y, 6, .15 * Math.PI, .85 * Math.PI); g.stroke(); } g.restore();
    const gm = P2(q => q.arc(0, -30, 7, 0, TAU)); paint(g, gm, VERM, null, 0, 1.4); pearls(g, 0, -30, 11, 10, 1.5, .9); gpush(g, 0, 0, 70, 1.1); },
  crown(g) { const p = P2(q => { q.moveTo(-36, 0); q.lineTo(-36, -30); q.lineTo(-22, -46); q.lineTo(-12, -30); q.lineTo(0, -66); q.lineTo(12, -30); q.lineTo(22, -46); q.lineTo(36, -30); q.lineTo(36, 0); q.closePath(); });
    leaf(g, p, [-36, -66, 72, 66], { lw: 2.2, squares: false }); for (const x of [-18, 0, 18]) { const s = P2(q => q.arc(x, -14, 4, 0, TAU)); paint(g, s, VERM, null, 0, 1.2); } pearlLine(g, [[-32, -4], [32, -4]], 6, 1.4, .9); gpush(g, 0, -30, 50, 1); },
  // hanging pieces (lowered into the picture)
  sun(g) { for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r1 = k % 2 ? 96 : 120, w = .09, p = P2(q => { q.moveTo(Math.cos(a - w) * 64, Math.sin(a - w) * 64); q.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); q.lineTo(Math.cos(a + w) * 64, Math.sin(a + w) * 64); q.closePath(); }); leaf(g, p, [-120, -120, 240, 240], { lw: 1.6, squares: false, rim: false }); }
    const ring = P2(q => q.arc(0, 0, 70, 0, TAU)); paint(g, ring, VERM, VERM_D, 4, 2.2); pearls(g, 0, 0, 66, 40, 1.8, .9);
    const d = P2(q => q.arc(0, 0, 60, 0, TAU)); leaf(g, d, [-60, -60, 120, 120], { lw: 2.4, scale: .4 }); gpush(g, 0, 0, 120, 1.2); },
  moon(g) { const d = P2(q => { q.arc(0, 0, 60, -2.2, 2.2); q.arc(22, 0, 48, 2.0, -2.0, true); q.closePath(); }); paint(g, d, '#f4f0e4', '#b8c4dc', 8, 2.4); pearlLine(g, [[-40, -40], [-58, 0], [-40, 40]], 10, 1.8, .9); },
  cloud(g) { const p = P2(q => { q.moveTo(-120, 30); for (let k = 0; k < 7; k++) { const cx = -100 + k * 34, r = 18 + 8 * Math.sin(k * 2.3); q.arc(cx, 0 - (k % 2 ? 8 : 0), r, Math.PI, 0); } q.lineTo(120, 30); q.closePath(); });
    paint(g, p, '#eef0f8', 'rgba(110,140,210,.65)', 14, 2.4); pearlLine(g, [[-90, 18], [90, 18]], 16, 2, .7); },
  star(g) { const s = P2(q => star8(q, 0, 0, 40, .42)); leaf(g, s, [-40, -40, 80, 80], { lw: 2, squares: false }); gpush(g, 0, 0, 80, 1.2); },
  lamp(g, t = 0) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-30, -10); g.lineTo(0, -60); g.lineTo(30, -10); g.stroke();
    const b = P2(q => { q.moveTo(-34, -10); q.lineTo(34, -10); q.lineTo(26, 40); q.lineTo(-26, 40); q.closePath(); }); leaf(g, b, [-34, -10, 68, 50], { lw: 2, squares: false });
    D.diya(g, t); }
};
export const ITEMS = Object.keys(D);
export function drawItem(g, name, palm, ang, face = 1, t = 0) {
  const f = D[name]; if (!f) return; const h = HOLD[name] || { s: .8 };
  g.save(); g.translate(palm[0], palm[1] + (h.hang ? 30 : 0)); g.rotate(h.r || 0); g.scale(h.s, h.s); if (h.up) g.translate(0, -h.up);
  f(g, t); g.restore();
}
// pre-painted pieces (for props, flying gifts and hanging pieces drawn through scenery.place)
const PC = {};
export function itemPiece(name) {
  if (!D[name]) return null; if (PC[name]) return PC[name];
  const K = 2.2, x0 = -140, y0 = -240, w = 280, h = 320, c = cnv(w * K, h * K), g = c.getContext('2d'), m = cnv(w * K, h * K), mg = m.getContext('2d');
  const keep = [GL.MK, GL.PRE]; GL.MK = mg; GL.PRE = null; setZoom(1.4);
  g.setTransform(K, 0, 0, K, -x0 * K, -y0 * K); mg.setTransform(K, 0, 0, K, -x0 * K, -y0 * K);
  D[name](g, 0); [GL.MK, GL.PRE] = keep;
  return (PC[name] = { c, x0, y0, w, h, gl: m });
}
