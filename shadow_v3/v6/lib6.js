// v6 drawing kit — pure Gilded Illumination for the katha reels (vertical 1080×1920).
// Techniques adapted from the Lemo-Opuscar "Gilded Illumination" demo engine (styles/gilded-illumination/demo/lib.js),
// Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab — MIT License (see LICENSE-lemo-MIT.txt in this folder).
// Pigments, gold leaf laid in squares (texture + vector seams + per-square tone, bole where the leaf broke), the glint mask,
// flat paint (fill, darker inner rim, firm ink line), white-lead strokes, triads and pearls, stepped leaning spires.

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function h2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnT(x, y, p) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), m = k => ((k % p) + p) % p;
  const a = h2(m(xi), m(yi)), b = h2(m(xi + 1), m(yi)), c = h2(m(xi), m(yi + 1)), d = h2(m(xi + 1), m(yi + 1)); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbmT(x, y, p, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vnT(x, y, p); x *= 2; y *= 2; p *= 2; a *= .5; } return s; }
export const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

// —— pigments (no large ochre: anything yellow on screen is real leaf) ——
export const LAPIS = '#1f3f9a', LAPIS_D = '#132a6e', LAPIS_L = '#4f74c8', ULTRA = '#22379a', ULTRA_D = '#141f66',
  VERM = '#c8321f', VERM_D = '#8e1e12', VERM_L = '#e8603e', VERD = '#2f6b3a', VERD_D = '#1d4626', VERD_L = '#5f9a52', VERDI = '#3f8f7a', VERDI_D = '#25604f',
  INK = '#2a1a10', ROSE = '#d97a8a', ROSE_D = '#a34a5c', WHITE = '#fbf6ea', OCHRE = '#d39a45', AZUR = '#3d7fa6', AZUR_D = '#285a7c', AZUR_L = '#6aa3c2',
  LILAC = '#a596c4', LILAC_D = '#6c5d92', LILAC_L = '#d6cdea', WOOD = '#6e4424', WOOD_D = '#4a2c15', VELL = '#efe2c4';
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(lerp((A >> s) & 255, (B >> s) & 255, t))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
export const dark = (h, k = .62) => mixHex(h, '#1a0c06', 1 - k);

// —— line weight follows the camera (never a hairline in wide shots) ——
export const LW = { k: 1, h: 1 };
export function setZoom(z) { LW.k = 1.667 * Math.pow(Math.max(.2, z), -.62); LW.h = Math.pow(LW.k, .7); }
export function ink(g, path, w = 2.4, col = INK) { g.strokeStyle = col; g.lineWidth = w * LW.k; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path); }
export function P2(fn) { const p = new Path2D(); fn(p); return p; }

// —— textures ——
let GOLDC, SPKC, GRAINC;
function makeGold() {   // leaf body: mottle and burnish streaks; 1 texel = 2 world units, period 1200
  const w = 600, h = 600, c = cnv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbmT(x / 600 * 24, y / 600 * 24, 24), m = vnT(x / 600 * 240, y / 600 * 240, 240), st = vnT(x / 600 * 8, y / 600 * 60, 8);
    const v = .7 + .36 * (n - .5) + .1 * (m - .5) + .08 * (st - .5), i = (y * w + x) * 4;
    d[i] = clamp(214 * v + 40, 0, 255); d[i + 1] = clamp(164 * v + 20, 0, 255); d[i + 2] = clamp(62 * v + 4, 0, 255); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function makeSpk() { const s = 256, c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(91);
  for (let i = 0; i < s * s; i++) { const r = R(); const v = r < .04 ? 255 : r > .96 ? 0 : 128; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = v === 128 ? 0 : 70; }
  g.putImageData(im, 0, 0); return c; }
function makeGrain() { const s = 512, c = cnv(s, s), g = c.getContext('2d'), im = g.createImageData(s, s), d = im.data, R = mulberry(5);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const n = vnT(x / 8, y / 8, 64), m = vnT(x / 2.2, y / 2.2, 232), r = R();
    const v = 128 + 70 * (n - .5) + 40 * (m - .5) + (r < .05 ? 70 : r > .95 ? -70 : 0), i = (y * s + x) * 4; d[i] = d[i + 1] = d[i + 2] = clamp(v, 0, 255); d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c; }
// a ground pigment as paint: granular, deep, matte (the grain mapped between a dark and a light tone of the hue)
const PAINTS = {};
export function paintTex(A, B) {
  const key = A + B; if (PAINTS[key]) return PAINTS[key];
  if (!GRAINC) GRAINC = makeGrain();
  const s = 512, c = cnv(s, s), g = c.getContext('2d'); g.drawImage(GRAINC, 0, 0);
  const im = g.getImageData(0, 0, s, s), d = im.data, a = [1, 3, 5].map(i => parseInt(A.slice(i, i + 2), 16)), b = [1, 3, 5].map(i => parseInt(B.slice(i, i + 2), 16));
  for (let i = 0; i < d.length; i += 4) { const u = clamp(d[i] / 255 * 1.15 - .1); d[i] = lerp(a[0], b[0], u); d[i + 1] = lerp(a[1], b[1], u); d[i + 2] = lerp(a[2], b[2], u); }
  g.putImageData(im, 0, 0); return (PAINTS[key] = c);
}
export function initTextures() { if (!GOLDC) { GOLDC = makeGold(); SPKC = makeSpk(); GRAINC = makeGrain(); } }

// —— the leaf grid: squares of 100 units laid in rows, each row shifted ——
export const LS = 100;
const rowOff = j => h2(j, 77) * LS;
const leafTilt = (i, j) => h2(i * 7 + 3, j * 13 + 5) * TAU, leafTone = (i, j) => h2(i * 11 + 1, j * 5 + 9);

// —— gold leaf and the glint mask ——
// MK: {g} a canvas the gold silhouettes are also written into (in the same user space); GP: gold points this frame (for star flashes)
export const GL = { MK: null, PRE: null, DIM: 0, GP: [] };   // PRE: matrix from the picture's device space to the mask's (null = same)
function goldPat(g) { if (!g.__gp) { initTextures(); g.__gp = g.createPattern(GOLDC, 'repeat'); g.__gp.setTransform(new DOMMatrix().scale(2)); g.__sp = g.createPattern(SPKC, 'repeat'); } return g.__gp; }
const mT = g => GL.PRE ? GL.PRE.multiply(g.getTransform()) : g.getTransform();
export function maskPath(g, path, rule) { const M = GL.MK; if (!M) return; M.setTransform(mT(g)); M.fillStyle = '#fff'; M.fill(path, rule || 'nonzero'); }
export function maskStroke(g, path, lw) { const M = GL.MK; if (!M) return; M.setTransform(mT(g)); M.strokeStyle = '#fff'; M.lineWidth = lw; M.lineCap = 'round'; M.lineJoin = 'round'; M.stroke(path); }
export function maskErase(g, path) { const M = GL.MK; if (!M) return; M.save(); M.setTransform(mT(g)); M.globalCompositeOperation = 'destination-out'; M.fillStyle = '#000'; M.fill(path); M.restore(); }
export function gpush(g, x, y, r, k = 1) { const p = new DOMPoint(x, y).matrixTransform(g.getTransform()), s = Math.hypot(g.getTransform().a, g.getTransform().b); GL.GP.push({ x: p.x, y: p.y, r: r * s, k }); }

function leafSquares(g, box, d, scale = 1) {
  const S = LS * scale, x0 = box[0] - 2, y0 = box[1] - 2, x1 = box[0] + box[2] + 2, y1 = box[1] + box[3] + 2;
  const j0 = Math.floor(y0 / S), j1 = Math.floor(y1 / S), T = g.getTransform(), px = T.a || T.b ? 1 / Math.hypot(T.a, T.b) : 1, amp = .045 + .05 * d;
  for (let j = j0; j <= j1; j++) {
    const oy = j * S, ox = rowOff(j) * scale, i0 = Math.floor((x0 + ox) / S), i1 = Math.floor((x1 + ox) / S);
    for (let i = i0; i <= i1; i++) {
      const sx = i * S - ox, tone = leafTone(i, j) - .5;
      g.fillStyle = tone > 0 ? `rgba(255,236,170,${(tone * 2 * amp).toFixed(3)})` : `rgba(70,38,4,${(-tone * 2.4 * amp).toFixed(3)})`; g.fillRect(sx, oy, S, S);
      const th = leafTilt(i, j), cx = sx + S / 2, cy = oy + S / 2, gr = g.createLinearGradient(cx - Math.cos(th) * S * .6, cy - Math.sin(th) * S * .6, cx + Math.cos(th) * S * .6, cy + Math.sin(th) * S * .6);
      gr.addColorStop(0, 'rgba(255,244,200,0)'); gr.addColorStop(.55, `rgba(255,244,200,${(.07 * (1 - .6 * d)).toFixed(3)})`); gr.addColorStop(1, 'rgba(80,44,4,.06)'); g.fillStyle = gr; g.fillRect(sx, oy, S, S);
      if (h2(i * 3 + 7, j * 17 + 2) < .15) { const R = mulberry(i * 131 + j * 977), bx = sx + (R() < .5 ? 0 : S), by = oy + (R() < .5 ? 0 : S);
        g.fillStyle = `rgba(122,44,24,${(.42 + .2 * d).toFixed(2)})`; g.beginPath();
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = S * (.035 + R() * .05); k ? g.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r) : g.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); } g.fill(); }
    }
  }
  const sw = Math.max(Math.min(.7 * scale, 6 * px), 1.1 * px), so = Math.max(Math.min(1.2 * scale, 9 * px), 1.6 * px);
  g.lineCap = 'butt';
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? `rgba(255,240,190,${(.4 * (1 - .55 * d)).toFixed(2)})` : 'rgba(88,48,6,.62)'; g.lineWidth = pass ? sw * .8 : sw; g.beginPath();
    for (let j = j0; j <= j1 + 1; j++) { const y = j * S + (pass ? so : 0); g.moveTo(x0, y); g.lineTo(x1, y); }
    for (let j = j0; j <= j1; j++) { const oy = j * S, ox = rowOff(j) * scale, i0 = Math.floor((x0 + ox) / S), i1 = Math.floor((x1 + ox) / S);
      for (let i = i0; i <= i1 + 1; i++) { const x = i * S - ox + (pass ? so : 0); g.moveTo(x, oy); g.lineTo(x, oy + S); } }
    g.stroke();
  }
}
// leaf(): fill a path with gold leaf. o.dim overrides DIM; o.lw ink width; o.rimW inner rim; o.nomask; o.scale leaf-grid scale; o.squares false = small pieces (no grid)
export function leaf(g, path, box, o = {}) {
  const d = o.dim ?? GL.DIM;
  g.save(); g.clip(path, o.rule || 'nonzero');
  g.fillStyle = goldPat(g); g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4);
  if (o.squares !== false && Math.max(box[2], box[3]) > 40) leafSquares(g, box, d, o.scale || 1);
  const gr = g.createLinearGradient(box[0], box[1], box[0] + box[2], box[1] + box[3]), k = 1 - .75 * d;
  gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(.32, `rgba(255,246,190,${.3 * k})`); gr.addColorStop(.5, `rgba(255,255,230,${.06 * k})`);
  gr.addColorStop(.66, 'rgba(90,50,0,.12)'); gr.addColorStop(.84, `rgba(255,236,160,${.22 * k})`); gr.addColorStop(1, 'rgba(90,50,0,.12)');
  g.fillStyle = gr; g.fillRect(box[0], box[1], box[2], box[3]);
  if (d > 0) { g.fillStyle = `rgba(46,28,10,${.34 * d})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4); g.fillStyle = `rgba(30,44,90,${.09 * d})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4); }
  if (d < .6) { g.fillStyle = `rgba(255,214,100,${(.34 * (1 - d / .6)).toFixed(3)})`; g.fillRect(box[0] - 2, box[1] - 2, box[2] + 4, box[3] + 4); }   // burnished leaf at rest reads warm and bright
  g.globalAlpha = .3; g.fillStyle = g.__sp; g.fillRect(box[0], box[1], box[2], box[3]); g.globalAlpha = 1;
  if (o.rim !== false) { g.strokeStyle = 'rgba(110,60,5,.5)'; g.lineWidth = o.rimW || 5; g.stroke(path); }
  g.restore();
  if (o.line !== false) ink(g, path, o.lw || 2.2, o.stroke || INK);
  if (!o.nomask) maskPath(g, path, o.rule);
}
export function leafCord(g, path, w, o = {}) {      // a gold cord / fillet
  goldPat(g); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.ink !== 0) { g.strokeStyle = INK; g.lineWidth = w + (o.ink ?? 3) * LW.k; g.stroke(path); }
  g.strokeStyle = g.__gp; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = `rgba(60,32,6,${.22 + .45 * GL.DIM})`; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = `rgba(255,248,210,${.5 * (1 - .7 * GL.DIM)})`; g.lineWidth = Math.max(.6, w * .22); g.setTransform(g.getTransform().translate(-w * .15, -w * .18)); g.stroke(path);
  g.restore();
  if (!o.nomask) maskStroke(g, path, w);
}
// flat pigment: fill, inner darker band, ink line; covers gold behind it
export function paint(g, path, fill, rim, rimW, lw = 2.4, rule) {
  g.fillStyle = fill; g.fill(path, rule || 'nonzero'); if (rim) rimShade(g, path, rim, rimW || 10);
  if (lw) ink(g, path, lw); maskErase(g, path);
}
export function rimShade(g, path, col, w) { g.save(); g.clip(path); g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(path); g.restore(); }
export function hiLine(g, pts, w = 1.6, a = .8) { g.strokeStyle = `rgba(255,252,238,${a})`; g.lineWidth = w * LW.h; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
export function triad(g, x, y, r, a = .92, rot = 0) { g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * LW.h; for (let k = 0; k < 3; k++) { const an = rot + k * TAU / 3 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(an) * rr * 1.5, y + Math.sin(an) * rr * 1.5, rr, 0, TAU); g.fill(); } }
export function pearls(g, cx, cy, R, n, r, a = .92, a0 = 0, a1 = TAU) { g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * Math.sqrt(LW.h); for (let i = 0; i < n; i++) { const an = a0 + (a1 - a0) * (i + .5) / n; g.beginPath(); g.arc(cx + Math.cos(an) * R, cy + Math.sin(an) * R, rr, 0, TAU); g.fill(); } }
export function pearlLine(g, pts, gap, r, a = .92) { const L = arclen(pts), n = Math.floor(L[L.length - 1] / gap); g.fillStyle = `rgba(255,252,240,${a})`; const rr = r * Math.sqrt(LW.h);
  for (let k = 0; k <= n; k++) { const q = alongPath(pts, L, k * gap + (L[L.length - 1] - n * gap) / 2); g.beginPath(); g.arc(q.x, q.y, rr, 0, TAU); g.fill(); } }
export function star8(q, x, y, r, ri = .42, rot = 0, n = 8) { for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n - Math.PI / 2, rr = k % 2 ? r * ri : r; k ? q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : q.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } q.closePath(); }

// —— path helpers ——
export function tubePath(pts, ws, capStart = true, capEnd = true) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = ws[i] / 2; L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]); }
  const p = new Path2D(); p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
  p.lineTo(L[n - 1][0], L[n - 1][1]);
  if (capEnd) { const e = pts[n - 1], a0 = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]); p.arc(e[0], e[1], ws[n - 1] / 2, a0, a0 - Math.PI, true); } else p.lineTo(R[n - 1][0], R[n - 1][1]);
  for (let i = n - 2; i > 0; i--) p.quadraticCurveTo(R[i][0], R[i][1], (R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2);
  p.lineTo(R[0][0], R[0][1]);
  if (capStart) { const s = pts[0], a0 = Math.atan2(R[0][1] - s[1], R[0][0] - s[0]); p.arc(s[0], s[1], ws[0] / 2, a0, a0 - Math.PI, true); }
  p.closePath(); return p;
}
export function catmull(pts, k = 6) {
  const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(d => .5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); } }
  out.push(pts[pts.length - 1].slice()); return out;
}
export function polyPath(pts, close = false) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; }
export function arclen(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
export function alongPath(pts, L, s) { s = clamp(s, 0, L[L.length - 1]); let i = 1; while (i < L.length - 1 && L[i] < s) i++;
  const u = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = pts[i - 1], b = pts[i]; return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]), i }; }
// stepped, leaning spires (medieval rock)
export function spirePts(bx, by, w, h, lean, R) {
  const L = [], Rt = [], n = 4 + (R() * 3 | 0), topW = w * (.12 + R() * .1), tx = bx + lean * h;
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(bx - w / 2, tx - topW / 2, u) + (i && i < n ? (R() - .5) * w * .06 : 0), y = by - h * u;
    if (i > 0 && i < n) { const run = w * (.05 + R() * .05); L.push([x - run, y + h / n * (.15 + R() * .2)]); L.push([x - run, y]); L.push([x + run * .3, y]); } else L.push([x, y]); }
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(bx + w / 2, tx + topW / 2, u) + (i && i < n ? (R() - .5) * w * .06 : 0), y = by - h * u;
    if (i > 0 && i < n) { const run = w * (.05 + R() * .05); Rt.push([x + run, y + h / n * (.15 + R() * .2)]); Rt.push([x + run, y]); Rt.push([x - run * .3, y]); } else Rt.push([x, y]); }
  const top = [[tx - topW / 2, by - h], [tx - topW * .1, by - h - h * .03], [tx + topW * .2, by - h + h * .01], [tx + topW / 2, by - h]];
  return L.concat(top.slice(1, 3), Rt.reverse());
}
