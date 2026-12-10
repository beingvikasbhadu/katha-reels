// v4 "gold painting" (Gilded Illumination, done as an Indian gold-leaf painting): turns every carved piece of the v3 engine
// into a painted piece. Import this module FIRST: it switches the shared carving code (carve.js MODE) before any piece is built.
//   carved hide  →  flat pigment + darker rim band + firm ink outline + white-lead edge highlight + pigment grain
//   dyed gold    →  real gold leaf (squares, seams, bole specks), dark until a light in the picture crosses it
//   cut-outs     →  thin slits become ink lines; rounder holes (beads, lattice cells, windows) become gold inlay
import { MODE, canvas } from '../carve.js';
import { mulberry } from '../lib.js';

MODE.op = 'source-over'; MODE.tex = false; MODE.rivets = false; MODE.paint = paintify;

export const PIG = { ultra: '#22379a', lapis: '#16245e', azure: '#3d62b8', verm: '#c8321f', verd: '#3f8f7a', rose: '#d97a8a', ink: '#2a1a10', vellum: '#efe2c4', white: '#f6ecd6', lilac: '#8a7f9e' };
const INK = [42, 26, 16];

// —— gold leaf: tileable squares, each its own tone, thin dark seams with a light overlap ridge, a few cracks and specks of red bole ——
const LEAF = {};
export function leaf(sq, lit) {
  const key = sq + (lit ? 'L' : 'D'); if (LEAF[key]) return LEAF[key];
  const n = 8, T = Math.max(8, Math.round(sq)) * n, s = T / n, [c, g] = canvas(T, T), r = mulberry(lit ? 7 : 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = r(), x = i * s, y = j * s;
    const col = lit ? [236 + 16 * v, 188 + 24 * v, 92 + 30 * v] : [178 + 30 * v, 128 + 24 * v, 46 + 18 * v];
    const gr = g.createLinearGradient(x, y, x + s, y + s * (r() - .2));   // each square tilted a little differently
    const k = lit ? .1 : .08;
    gr.addColorStop(0, `rgb(${col.map(q => Math.min(255, q * (1 + k)) | 0)})`); gr.addColorStop(1, `rgb(${col.map(q => q * (1 - k) | 0)})`);
    g.fillStyle = gr; g.fillRect(x, y, s, s);
    g.fillStyle = lit ? 'rgba(120,70,10,.28)' : 'rgba(80,46,8,.32)'; g.fillRect(x, y, s, Math.max(1, s * .05)); g.fillRect(x, y, Math.max(1, s * .05), s);
    g.fillStyle = lit ? 'rgba(255,240,190,.4)' : 'rgba(236,200,120,.25)'; g.fillRect(x, y + Math.max(1, s * .05), s, Math.max(1, s * .035));
    if (r() > .7) { g.strokeStyle = 'rgba(90,50,10,.45)'; g.lineWidth = Math.max(.6, s * .025); g.beginPath(); const cx = x + r() * s, cy = y + r() * s; g.moveTo(cx, cy); g.lineTo(cx + (r() - .5) * s * .6, cy + (r() - .5) * s * .6); g.stroke(); }
    if (r() > .8) { g.fillStyle = 'rgba(150,40,20,.55)'; g.beginPath(); g.arc(x + r() * s, y + r() * s, Math.max(.8, s * .05), 0, 7); g.fill(); }
  }
  return (LEAF[key] = c);
}
// pigment grain: coarse grains (not noise), a quiet multiply
let GRAIN = null;
export function grain() {
  if (GRAIN) return GRAIN;
  const N = 256, [c, g] = canvas(N, N), id = g.createImageData(N, N), d = id.data, r = mulberry(11);
  for (let i = 0; i < N * N; i++) { const v = 255 - (r() < .35 ? 10 + 26 * r() : 4 * r()); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v - 2; d[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0); return (GRAIN = c);
}

const isGold = (r, g, b) => {   // the carving dyes DYE.gold / DYE.yellow and their mixes; skin, saffron and cream stay pigment
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 140 || mx - mn < 90) return false;
  const s = (mx - mn) / mx; if (s < .7 || mx !== r) return false;
  const h = 60 * (g - b) / (mx - mn); return h >= 33 && h <= 48;
};

// one carved piece → one painted piece (same box, padded for the outline). K = texture pixels per world unit.
export function paintify(p, opt, K) {
  if (opt.paint === false) return p;
  const src = p.c, w = src.width, h = src.height, N = w * h;
  const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  // 1. holes: transparent areas not connected to the border
  const out = new Uint8Array(N), stack = new Int32Array(N); let sp = 0;
  const tr = i => d[i * 4 + 3] < 128;
  const push = i => { if (!out[i] && tr(i)) { out[i] = 1; stack[sp++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) { const i = stack[--sp], x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < N - w) push(i + w); }
  const fillD = new Uint8ClampedArray(N * 4), gm = new Uint8Array(N), seen = new Uint8Array(N), comp = new Int32Array(N);
  const maxA = 2600 * K * K, goldT = 2.3 * K;
  for (let s0 = 0; s0 < N; s0++) {
    if (out[s0] || seen[s0] || !tr(s0)) continue;
    let n = 0, edge = 0; sp = 0; stack[sp++] = s0; seen[s0] = 1;
    while (sp) { const i = stack[--sp], x = i % w; comp[n++] = i; let e = 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= N) continue; if (tr(j) && !out[j]) { if (!seen[j]) { seen[j] = 1; stack[sp++] = j; } } else e = 1; }
      edge += e; }
    const thick = n / Math.max(1, edge / 2);                 // ≈ half the width of the hole
    if (n > maxA && thick > 30 * K) continue;                // a big, wide opening (an arch, a gap) stays open; long thin ones (lettering) are filled
    const gold = thick > goldT * .5 && n > 3 * K * K;        // thick enough → gold inlay, else an ink line
    for (let k = 0; k < n; k++) { const i = comp[k]; if (gold) gm[i] = 1; else { fillD[i * 4] = INK[0]; fillD[i * 4 + 1] = INK[1]; fillD[i * 4 + 2] = INK[2]; fillD[i * 4 + 3] = 255; } }
  }
  // 2. gold-dyed pigment → leaf
  for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 100 && isGold(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])) gm[i] = 1;
  let anyGold = false; const gd = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) if (gm[i]) { anyGold = true; gd[i * 4 + 3] = 255; if (!fillD[i * 4 + 3]) fillD[i * 4 + 3] = 255; }
  // body = hole fill underneath + the carving on top
  const [bc, bg] = canvas(w, h); bg.putImageData(new ImageData(fillD, w, h), 0, 0); bg.drawImage(src, 0, 0);
  let gmask = null;
  if (anyGold) {
    [gmask] = canvas(w, h); gmask.getContext('2d').putImageData(new ImageData(gd, w, h), 0, 0);
    const lf = leafLayer(gmask, w, h, K, !!opt.lit); bg.drawImage(lf, 0, 0);
    // punched dots on gold, white-lead pearls on dark edges come free from the carving's beads
  }
  // 3. pigment grain over the paint (not the gold)
  { const [t, tg] = canvas(w, h); tg.drawImage(bc, 0, 0); tg.globalCompositeOperation = 'source-in'; const pat = tg.createPattern(grain(), 'repeat'); tg.fillStyle = pat; tg.fillRect(0, 0, w, h);
    if (gmask) { tg.globalCompositeOperation = 'destination-out'; tg.drawImage(gmask, 0, 0); }
    bg.save(); bg.globalCompositeOperation = 'multiply'; bg.drawImage(t, 0, 0); bg.restore(); }
  // silhouette of the painted body
  const sil = col => { const [c, g] = canvas(w, h); g.drawImage(bc, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); return c; };
  // 4. rim band: a darker band just inside the outline
  const rimW = Math.max(2, 2.2 * K);
  { const [e, eg] = canvas(w, h); eg.drawImage(bc, 0, 0); eg.globalCompositeOperation = 'destination-in';
    for (let a = 0; a < 8; a++) eg.drawImage(bc, Math.cos(a * Math.PI / 4) * rimW, Math.sin(a * Math.PI / 4) * rimW);
    const rim = sil('rgba(40,14,8,.34)'); const rg = rim.getContext('2d'); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(e, 0, 0);
    bg.drawImage(rim, 0, 0); }
  // 5. white lead on the edges that face the light (top-left)
  { const hl = sil('rgba(252,244,222,.72)'), hg = hl.getContext('2d'), o = 1.1 * K; hg.globalCompositeOperation = 'destination-out'; hg.drawImage(bc, o, o * 1.3);
    if (gmask) hg.drawImage(gmask, 0, 0);
    bg.drawImage(hl, 0, 0); }
  // 6. firm ink outline around everything
  const P = Math.ceil(2.2 * K) + 2, W2 = w + 2 * P, H2 = h + 2 * P, [oc, og] = canvas(W2, H2), ink = sil('rgb(42,26,16)'), r0 = 1.8 * K;
  for (let a = 0; a < 12; a++) og.drawImage(ink, P + Math.cos(a * Math.PI / 6) * r0, P + Math.sin(a * Math.PI / 6) * r0);
  og.drawImage(bc, P, P);
  const res = { c: oc, x0: p.x0 - P / K, y0: p.y0 - P / K, w: W2 / K, h: H2 / K };
  if (gmask) { const [lc, lg] = canvas(W2, H2); lg.drawImage(leafLayer(gmask, w, h, K, true), P, P); res.gl = lc; }
  return res;
}
function leafLayer(mask, w, h, K, lit) {
  const [c, g] = canvas(w, h), pat = g.createPattern(leaf(12 * K, lit), 'repeat');
  g.fillStyle = pat; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
  return c;
}
