// v6 plaques and border (Gilded Illumination): a plaque is a frame of gold leaf, a vermilion band with white-lead pearls and a vellum
// panel; its first line is lettered in gold (leaf through the letters, a brown ink edge), the others in brown ink.
// The border runs around the whole vertical frame: vermilion and ultramarine panels with a white wave and dots, gold stars at the joints,
// gold corner blocks with a quatrefoil, and two gold fillets. Both are painted once, with their gold masks.
import { P2, paint, leaf, leafCord, ink, rimShade, pearls, pearlLine, star8, maskErase, initTextures, GL, cnv, setZoom, TAU,
  VERM, VERM_D, ULTRA, ULTRA_D, VELL, INK } from './lib6.js';

let GOLDP = null;
function goldText(g, m, text, x, y) {   // letters of leaf: the gold texture through the glyphs, a burnish, a firm brown edge; and into the mask
  if (!GOLDP) { const c = cnv(64, 64), q = c.getContext('2d'); const gr = q.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#f2cc6a'); gr.addColorStop(.45, '#c9962e'); gr.addColorStop(.6, '#f6d98a'); gr.addColorStop(1, '#b8842a'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); GOLDP = c; }
  g.fillStyle = g.createPattern(GOLDP, 'repeat'); g.fillText(text, x, y);
  g.lineWidth = 2.2; g.strokeStyle = 'rgba(70,36,6,.95)'; g.strokeText(text, x, y);
  if (m) { m.save(); m.setTransform(g.getTransform()); m.font = g.font; m.textAlign = g.textAlign; m.textBaseline = g.textBaseline; m.fillStyle = '#fff'; m.fillText(text, x, y); m.restore(); }
}
// plaque(w, h, lines): lines = [{text, font, y}] (same call as the v3 plaques); returns a piece {c, x0, y0, w, h, gl}
export function plaque(w, h, lines) {
  initTextures(); setZoom(1.4);
  const K = 2, pad = 30, x0 = -w / 2 - pad, y0 = -h / 2 - pad, W = w + 2 * pad, H = h + 2 * pad, c = cnv(W * K, H * K), g = c.getContext('2d'), mc = cnv(W * K, H * K), m = mc.getContext('2d');
  const keep = [GL.MK, GL.PRE]; GL.MK = m; GL.PRE = null;
  g.setTransform(K, 0, 0, K, -x0 * K, -y0 * K); m.setTransform(K, 0, 0, K, -x0 * K, -y0 * K);
  const hw = w / 2, hh = h / 2, r = 28;
  const outer = P2(q => { q.moveTo(-hw + r, -hh); q.lineTo(hw - r, -hh); q.arc(hw - r, -hh + r, r, -Math.PI / 2, 0); q.lineTo(hw, hh - r); q.arc(hw - r, hh - r, r, 0, Math.PI / 2); q.lineTo(-hw + r, hh); q.arc(-hw + r, hh - r, r, Math.PI / 2, Math.PI); q.lineTo(-hw, -hh + r); q.arc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5); q.closePath(); });
  g.save(); g.translate(6, 9); g.fillStyle = 'rgba(20,10,30,.35)'; g.fill(outer); g.restore();
  leaf(g, outer, [-hw, -hh, w, h], { lw: 3, rimW: 8, scale: .5 });
  const b1 = 16, b2 = 30;
  const mid = P2(q => q.rect(-hw + b1, -hh + b1, w - 2 * b1, h - 2 * b1)); paint(g, mid, VERM, VERM_D, 6, 2.4);
  const inner = P2(q => q.rect(-hw + b2, -hh + b2, w - 2 * b2, h - 2 * b2));
  g.fillStyle = VELL; g.fill(inner); rimShade(g, inner, '#cdb88c', 12); ink(g, inner, 2.2); maskErase(g, inner);
  pearlLine(g, [[-hw + b1 + 7, -hh + (b1 + b2) / 2], [hw - b1 - 7, -hh + (b1 + b2) / 2]], 16, 2.6, .9);
  pearlLine(g, [[-hw + b1 + 7, hh - (b1 + b2) / 2], [hw - b1 - 7, hh - (b1 + b2) / 2]], 16, 2.6, .9);
  for (const [cx, cy] of [[-hw + 8, -hh + 8], [hw - 8, -hh + 8], [-hw + 8, hh - 8], [hw - 8, hh - 8]]) { const ro = P2(q => q.arc(cx, cy, 16, 0, TAU)); g.fillStyle = ULTRA; g.fill(ro); ink(g, ro, 2); maskErase(g, ro); pearls(g, cx, cy, 10, 8, 1.8, .9); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((L, i) => { g.font = L.font; if (i === 0) goldText(g, m, L.text, 0, L.y); else { g.fillStyle = '#5a3218'; g.fillText(L.text, 0, L.y); } });
  [GL.MK, GL.PRE] = keep;
  return { c, x0, y0, w: W, h: H, gl: mc };
}
// the border of the frame (screen space), with its gold mask
export function border(W, H) {
  initTextures(); setZoom(1);
  const c = cnv(W, H), g = c.getContext('2d'), mc = cnv(W, H), m = mc.getContext('2d'), keep = [GL.MK, GL.PRE]; GL.MK = m; GL.PRE = null;
  const b = 46, segL = 170;
  const clip = P2(q => { q.rect(-10, -10, W + 20, H + 20); q.rect(b, b, W - 2 * b, H - 2 * b); });
  g.save(); g.clip(clip, 'evenodd');
  const segs = [];
  for (let x = b; x < W - b; x += segL) segs.push([x, 0, Math.min(segL, W - b - x), b, 'h'], [x, H - b, Math.min(segL, W - b - x), b, 'h']);
  for (let y = b; y < H - b; y += segL) segs.push([0, y, b, Math.min(segL, H - b - y), 'v'], [W - b, y, b, Math.min(segL, H - b - y), 'v']);
  segs.forEach(([sx, sy, sw, sh, o]) => {
    const idx = o === 'h' ? Math.round((sx - b) / segL) : Math.round((sy - b) / segL), col = idx % 2 ? [VERM, VERM_D] : [ULTRA, ULTRA_D];
    const p = P2(q => q.rect(sx, sy, sw, sh)); g.fillStyle = col[0]; g.fill(p); rimShade(g, p, col[1], 6); maskErase(g, p);
    g.strokeStyle = 'rgba(255,252,238,.9)'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath();
    if (o === 'h') { const cy = sy + sh / 2; for (let x = sx + 12; x <= sx + sw - 12; x += 3) { const yy = cy + Math.sin((x - sx) / 34 * TAU) * 7; x === sx + 12 ? g.moveTo(x, yy) : g.lineTo(x, yy); } }
    else { const cx = sx + sw / 2; for (let y = sy + 12; y <= sy + sh - 12; y += 3) { const xx = cx + Math.sin((y - sy) / 34 * TAU) * 7; y === sy + 12 ? g.moveTo(xx, y) : g.lineTo(xx, y); } }
    g.stroke(); g.fillStyle = 'rgba(255,252,238,.9)';
    for (let j = 0; j < 6; j++) { const u = (j + .5) / 6, dx = o === 'h' ? sx + sw * u : sx + sw / 2 + (j % 2 ? 13 : -13), dy = o === 'h' ? sy + sh / 2 + (j % 2 ? 13 : -13) : sy + sh * u; g.beginPath(); g.arc(dx, dy, 2.4, 0, TAU); g.fill(); }
    ink(g, p, 1.6);
  });
  for (let x = b; x <= W - b; x += segL) for (const yy of [b / 2, H - b / 2]) { const s = P2(q => star8(q, x, yy, 16, .45)); leaf(g, s, [x - 16, yy - 16, 32, 32], { lw: 1.6, squares: false }); }
  for (let y = b; y <= H - b; y += segL) for (const xx of [b / 2, W - b / 2]) { const s = P2(q => star8(q, xx, y, 16, .45)); leaf(g, s, [xx - 16, y - 16, 32, 32], { lw: 1.6, squares: false }); }
  for (const [cx, cy] of [[b / 2, b / 2], [W - b / 2, b / 2], [b / 2, H - b / 2], [W - b / 2, H - b / 2]]) {
    const sq = P2(q => q.rect(cx - b / 2, cy - b / 2, b, b)); leaf(g, sq, [cx - b / 2, cy - b / 2, b, b], { lw: 2, rimW: 5, squares: false });
    const qf = P2(q => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; q.moveTo(cx + Math.cos(a) * 9 + 8, cy + Math.sin(a) * 9); q.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 8, 0, TAU); } });
    g.fillStyle = ULTRA; g.fill(qf); ink(g, qf, 1.6); maskErase(g, qf); const dot = P2(q => q.arc(cx, cy, 5, 0, TAU)); leaf(g, dot, [cx - 5, cy - 5, 10, 10], { lw: 1.2, squares: false, rim: false });
  }
  g.restore();
  const fil = (e, w) => { const p = new Path2D(); p.rect(e, e, W - 2 * e, H - 2 * e); leafCord(g, p, w, { ink: 2 }); };
  fil(4, 6); fil(b - 1, 6);
  [GL.MK, GL.PRE] = keep;
  return { c, m: mc, b };
}
