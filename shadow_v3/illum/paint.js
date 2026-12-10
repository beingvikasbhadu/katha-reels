// v5 "Gilded Illumination" (pure): turns every carved piece of the v3 engine into a painted miniature piece.
// Import this module FIRST: it switches the shared carving code (carve.js MODE) before any piece is built.
//   carved hide   →  flat mineral pigment + darker rim band + firm ink outline + white-lead edge highlight + coarse pigment grain
//   dyed gold     →  gold leaf (squares, seams, bole specks): dark and warm, lit only by a light in the picture (see the player)
//   cut-outs      →  thin slits = ink lines; small round holes (bead rows) = white-lead pearls; larger holes = the pigment's own dark;
//                    lettering on plaques (opt.lit) = burnished gold
// MODE.figure = true while a character is built: its pieces get no outline/rim of their own (the player outlines the whole figure
// once per frame, so the figure reads as one painted body, not a jointed puppet).
import { MODE, canvas } from '../carve.js';
import { mulberry } from '../lib.js';

MODE.op = 'source-over'; MODE.tex = false; MODE.rivets = false; MODE.paint = paintify; MODE.figure = false;

export const PIG = { ultra: '#22379a', lapis: '#16245e', azure: '#3d62b8', verm: '#c8321f', verd: '#3f8f7a', verdD: '#2c6a58', rose: '#d97a8a', ink: '#2a1a10',
  vellum: '#efe2c4', white: '#f6ecd6', lilac: '#9a8fb0', ochre: '#c9a04a' };
const INK = [42, 26, 16], WL = [246, 236, 214];

// —— gold leaf: tileable squares, each its own tone, thin dark seams with a light overlap ridge, a few cracks and specks of red bole ——
const LEAF = {};
export function leaf(sq, lit) {
  const key = sq + (lit ? 'L' : 'D'); if (LEAF[key]) return LEAF[key];
  const n = 8, T = Math.max(8, Math.round(sq)) * n, s = T / n, [c, g] = canvas(T, T), r = mulberry(lit ? 7 : 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = r(), x = i * s, y = j * s;
    const col = lit ? [236 + 16 * v, 190 + 24 * v, 96 + 30 * v] : [168 + 30 * v, 120 + 24 * v, 44 + 16 * v];
    const gr = g.createLinearGradient(x, y, x + s, y + s * (r() - .2)), k = .09;
    gr.addColorStop(0, `rgb(${col.map(q => Math.min(255, q * (1 + k)) | 0)})`); gr.addColorStop(1, `rgb(${col.map(q => q * (1 - k) | 0)})`);
    g.fillStyle = gr; g.fillRect(x, y, s, s);
    g.fillStyle = lit ? 'rgba(120,70,10,.3)' : 'rgba(80,46,8,.34)'; g.fillRect(x, y, s, Math.max(1, s * .05)); g.fillRect(x, y, Math.max(1, s * .05), s);
    g.fillStyle = lit ? 'rgba(255,240,190,.42)' : 'rgba(236,200,120,.26)'; g.fillRect(x, y + Math.max(1, s * .05), s, Math.max(1, s * .035));
    if (r() > .7) { g.strokeStyle = 'rgba(90,50,10,.45)'; g.lineWidth = Math.max(.6, s * .025); g.beginPath(); const cx = x + r() * s, cy = y + r() * s; g.moveTo(cx, cy); g.lineTo(cx + (r() - .5) * s * .6, cy + (r() - .5) * s * .6); g.stroke(); }
    if (r() > .8) { g.fillStyle = 'rgba(150,40,20,.55)'; g.beginPath(); g.arc(x + r() * s, y + r() * s, Math.max(.8, s * .05), 0, 7); g.fill(); }
  }
  return (LEAF[key] = c);
}
// coarse pigment grains (not noise): a light multiply for paint; a granular two-tone pattern for the ultramarine ground
let GRAIN = null;
export function grain() {
  if (GRAIN) return GRAIN;
  const N = 256, [c, g] = canvas(N, N), id = g.createImageData(N, N), d = id.data, r = mulberry(11);
  for (let i = 0; i < N * N; i++) { const v = 255 - (r() < .35 ? 10 + 26 * r() : 4 * r()); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v - 2; d[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0); return (GRAIN = c);
}
const GROUNDS = {};
export function pigmentGround(dark, light, seed = 5) {   // granular mineral ground (ultramarine and friends)
  const key = dark + light; if (GROUNDS[key]) return GROUNDS[key];
  const N = 240, [c, g] = canvas(N, N), r = mulberry(seed);
  g.fillStyle = dark; g.fillRect(0, 0, N, N);
  g.globalAlpha = .55; g.fillStyle = light;
  for (let k = 0; k < 2600; k++) { const x = r() * N, y = r() * N, s = .6 + r() * 1.6; g.fillRect(x, y, s, s * (.6 + r() * .8)); }
  g.globalAlpha = .35; g.fillStyle = '#0a0f30';
  for (let k = 0; k < 900; k++) { const x = r() * N, y = r() * N, s = .5 + r() * 1.2; g.fillRect(x, y, s, s); }
  g.globalAlpha = 1;
  for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (dx || dy) g.drawImage(c, 0, 0, N, N, dx, dy, N, N);   // (already tileable: random rects wrap harmlessly)
  return (GROUNDS[key] = c);
}

const isGold = (r, g, b) => {   // the carving dyes DYE.gold / DYE.yellow and their mixes; skin, saffron and cream stay pigment
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx < 140 || mx - mn < 90) return false;
  const s = (mx - mn) / mx; if (s < .7 || mx !== r) return false;
  const h = 60 * (g - b) / (mx - mn); return h >= 33 && h <= 48;
};

// one carved piece → one painted piece (same box, padded for the outline). K = texture pixels per world unit.
export function paintify(p, opt, K) {
  if (opt.paint === false) return p;
  const fig = MODE.figure && !opt.lit;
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
  const maxA = 2600 * K * K;
  for (let s0 = 0; s0 < N; s0++) {
    if (out[s0] || seen[s0] || !tr(s0)) continue;
    let n = 0, edge = 0, nr = 0, ng = 0, nb = 0, nn = 0; sp = 0; stack[sp++] = s0; seen[s0] = 1;
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (sp) { const i = stack[--sp], x = i % w, y = (i - x) / w; comp[n++] = i; let e = 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) { if (j < 0 || j >= N) continue;
        if (tr(j) && !out[j]) { if (!seen[j]) { seen[j] = 1; stack[sp++] = j; } } else { e = 1; if (!out[j]) { nr += d[j * 4]; ng += d[j * 4 + 1]; nb += d[j * 4 + 2]; nn++; } } }
      edge += e; }
    const thick = n / Math.max(1, edge / 2);
    if (n > maxA && thick > 30 * K) continue;                       // a big, wide opening (an arch, a gap) stays open
    let col, gold = false;
    if (opt.lit && thick > 1.15 * K) gold = true;                    // lettering → gold
    else if (thick <= 1.15 * K) col = INK;                           // slit → ink line
    else if (n < 60 * K * K && (x1 - x0) < 3 * (y1 - y0 + 1) && (y1 - y0) < 3 * (x1 - x0 + 1)) col = WL;   // small round hole → white-lead pearl
    else col = nn ? [nr / nn * .5, ng / nn * .5, nb / nn * .5] : INK;   // larger cut → the pigment's own dark
    for (let k = 0; k < n; k++) { const i = comp[k]; if (gold) gm[i] = 1; else { fillD[i * 4] = col[0]; fillD[i * 4 + 1] = col[1]; fillD[i * 4 + 2] = col[2]; fillD[i * 4 + 3] = 255; } }
  }
  // 2. gold-dyed pigment → leaf
  for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 100 && isGold(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])) gm[i] = 1;
  let anyGold = false; const gd = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) if (gm[i]) { anyGold = true; gd[i * 4 + 3] = 255; if (!fillD[i * 4 + 3]) fillD[i * 4 + 3] = 255; }
  const [bc, bg] = canvas(w, h); bg.putImageData(new ImageData(fillD, w, h), 0, 0); bg.drawImage(src, 0, 0);
  let gmask = null;
  if (anyGold) { [gmask] = canvas(w, h); gmask.getContext('2d').putImageData(new ImageData(gd, w, h), 0, 0); bg.drawImage(leafLayer(gmask, w, h, K, !!opt.lit), 0, 0); }
  // 3. pigment grain over the paint (not the gold)
  { const [t, tg] = canvas(w, h); tg.drawImage(bc, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = tg.createPattern(grain(), 'repeat'); tg.fillRect(0, 0, w, h);
    if (gmask) { tg.globalCompositeOperation = 'destination-out'; tg.drawImage(gmask, 0, 0); }
    bg.save(); bg.globalCompositeOperation = 'multiply'; bg.drawImage(t, 0, 0); bg.restore(); }
  const sil = col => { const [c, g] = canvas(w, h); g.drawImage(bc, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); return c; };
  if (fig) {   // figure pieces: the player paints rim, highlight and outline on the whole figure
    const res = { c: bc, x0: p.x0, y0: p.y0, w: p.w, h: p.h };
    if (gmask) res.gl = leafLayer(gmask, w, h, K, true);
    return res;
  }
  // 4. rim band: a darker band just inside the outline
  const rimW = Math.max(2, 2.2 * K);
  { const [e, eg] = canvas(w, h); eg.drawImage(bc, 0, 0); eg.globalCompositeOperation = 'destination-in';
    for (let a = 0; a < 8; a++) eg.drawImage(bc, Math.cos(a * Math.PI / 4) * rimW, Math.sin(a * Math.PI / 4) * rimW);
    const rim = sil('rgba(40,14,8,.32)'), rg = rim.getContext('2d'); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(e, 0, 0);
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
