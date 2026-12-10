// v6 painted world: for every background the story writer can name, one illuminated landscape (world units: the stage is
// x 0–1920, figures stand on y ≈ 905). Painted once per scene into a big canvas (and its gold mask) and laid under the camera.
// Grammar (Gilded Illumination): granular ultramarine ground with raised gold stars and white-lead dots, a rayed gold sun,
// scalloped clouds, clumps of stepped leaning spires (pale and far, stronger and near), a patchwork meadow with humps, flowers
// and grass strokes, orchards with gold fruit, a winding path, a river, Indian buildings with gold finials and pearl rows.
import { P2, paint, leaf, leafCord, ink, hiLine, triad, pearls, pearlLine, tubePath, catmull, polyPath, arclen, alongPath, spirePts, star8, rimShade, maskErase,
  paintTex, GL, cnv, setZoom, mulberry, lerp, clamp, TAU, rgba, mixHex, dark,
  LAPIS, LAPIS_L, ULTRA, ULTRA_D, VERM, VERM_D, VERM_L, VERD, VERD_D, VERD_L, VERDI, VERDI_D, INK, ROSE, ROSE_D, WHITE, LILAC, LILAC_D, LILAC_L, AZUR, WOOD, WOOD_D, VELL } from './lib6.js';

export const GROUND = 905;
export const WR = [-140, -1900, 2060, 1760], SC = 1.15, MKS = .5;   // painted region (world units), picture scale, mask scale
const PALE = { lil: ['#cbc1de', '#9a8fb7', '#efeaf7'], az: ['#abc7db', '#7599b5', '#dfecf4'], ro: ['#e6c6bd', '#b78c81', '#f7e5df'], ve: ['#acd0c0', '#76a291', '#ddefe7'], sn: ['#eef2f8', '#b8c4d8', '#ffffff'], dk: ['#6a5a7a', '#40344e', '#9a8aaa'] };
const MIDP = { ve: [VERDI, VERDI_D, '#9fd8c0'], ro: ['#d4877c', '#94503f', '#f4c4b6'], az: ['#5f93b8', '#38668a', '#b7d6ea'], li: [LILAC, LILAC_D, LILAC_L], sn: ['#dfe6f2', '#9aaac4', '#ffffff'], dk: ['#4e3e5e', '#2a2036', '#7a6a8a'] };
// sky grounds per time of day: [ground dark, ground light, gold stars, white dots, horizon band, gold rest (DIM)]
export const SKY6 = {
  day: { g: ['#1c2a86', '#4a64c0'], stars: 110, dots: 340, dim: 0 }, dawn: { g: ['#1c2a86', '#4a64c0'], stars: 90, dots: 300, band: ['#e6a07a', '#f4c8a8'], dim: 0, sunY: 560 },
  sunset: { g: ['#16206e', '#38489e'], stars: 100, dots: 320, band: ['#c8503a', '#e8805a'], dim: .1, sunY: 600 }, night: { g: ['#0c1444', '#26348a'], stars: 150, dots: 420, dim: .45, moon: 1 },
  storm: { g: ['#262a50', '#4a5080'], stars: 0, dots: 40, dim: .35, storm: 1 }, divine: { gold: 1, dim: 0 }, blood: { g: ['#360c0a', '#6e2418'], stars: 40, dots: 80, dim: .3, sunY: 420 }
};
const L = o => ({ meadow: [VERD, VERD_D], humps: ['#2a6136', '#326f3d', '#3a7a44'], far: [['lil', 'az'], ['ro', 'lil', 'az']], mid: [['ve', 'az', 'li'], ['ro', 've']], trees: 8, cyp: 4, path: 1, ...o });
export const LAND6 = {
  palace: L({ build: 'palace', trees: 5 }), court: L({ build: 'palace', trees: 3 }), city: L({ build: 'city', trees: 3 }), gate: L({ build: 'gate', trees: 4 }),
  village: L({ build: 'village', trees: 9 }), ashram: L({ build: 'ashram', trees: 7 }), forest: L({ trees: 18, cyp: 8, path: 1 }), river: L({ river: 1, trees: 7 }),
  ocean: L({ sea: 1, trees: 2, cyp: 1, path: 0, meadow: ['#d8c08a', '#a8905a'], humps: ['#cdb47c', '#c2a670', '#d8c08a'], flowers: 0 }),
  mountain: L({ massif: ['ro'], trees: 5 }), kailash: L({ massif: ['sn'], far: [['sn', 'az'], ['sn', 'lil']], mid: [['sn', 'az'], ['sn', 'li']], meadow: ['#e6ecf4', '#aab8cc'], humps: ['#dde4ee', '#d2dbe8', '#e8eef6'], trees: 2, cyp: 2, flowers: 0, snow: 1 }),
  cave: L({ build: 'cave', massif: ['li'], trees: 2, cyp: 1 }), battlefield: L({ build: 'battle', meadow: ['#a8804a', '#6e4e24'], humps: ['#9a7240', '#8a6436', '#b08a52'], trees: 1, cyp: 1, flowers: 0 }),
  yamlok: L({ build: 'yamlok', far: [['dk'], ['dk']], mid: [['dk'], ['dk']], meadow: ['#3a2a40', '#1e1424'], humps: ['#30223a', '#3a2c44', '#2a1e30'], trees: 0, cyp: 3, flowers: 0, path: 0 }),
  devlok: L({ build: 'devlok', clouds: 1, trees: 0, cyp: 0, path: 0, far: [], mid: [] }), lanka: L({ build: 'lanka', sea: 1, trees: 3, path: 0 }),
  cosmic: L({ build: 'cosmic', clouds: 1, trees: 0, cyp: 0, path: 0, far: [], mid: [] }), night: L({ trees: 8 }), plain: L({ trees: 6 })
};

// ———————————————————————————— pieces of the world ————————————————————————————
function cluster(out, R, cx, by, h, w, n, cols, o = {}) {   // one tall spire with smaller ones leaning off it: a clump, not a fence
  const items = [{ bx: cx, h, w, lean: (R() - .5) * .06, c: 0 }];
  for (let k = 1; k <= n; k++) { const sd = k % 2 ? -1 : 1, rank = Math.ceil(k / 2), off = w * (.42 + .3 * R()) * rank;
    items.push({ bx: cx + sd * off, h: h * (.26 + .3 * R()) / Math.pow(rank, .35), w: w * (.62 + .25 * R()), lean: sd * (.05 + .09 * R()), c: k, dy: 20 + R() * 50 * rank }); }
  items.sort((a, b) => b.h - a.h);
  items.forEach(it => { const col = cols[(it.c) % cols.length], y = by + (it.dy || 0); out.push({ pts: spirePts(it.bx, y, it.w, it.h, it.lean, R), col: col[0], colD: col[1], top: col[2], bx: it.bx, by: y, w: it.w, h: it.h, pale: !!o.pale }); });
}
function drawSpire(g, S) {
  const p = polyPath(S.pts, true); g.fillStyle = S.col; g.fill(p);
  g.save(); g.clip(p); const tip = S.pts.reduce((a, q) => q[1] < a[1] ? q : a, S.pts[0]);
  g.fillStyle = rgba(S.colD, S.pale ? .32 : .5); g.beginPath(); g.moveTo(tip[0] + S.w * .02, tip[1] - 5); g.lineTo(S.bx + S.w * .6, S.by + 5); g.lineTo(S.bx + S.w * .1, S.by + 5); g.closePath(); g.fill();
  g.strokeStyle = S.colD; g.lineWidth = Math.max(4, S.w * .03); g.stroke(p);
  const R = mulberry(Math.round(S.bx * 7 + S.h)); g.strokeStyle = rgba(S.colD, .55); g.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) { const y = S.by - S.h * (.15 + R() * .7), x = S.bx + (R() - .5) * S.w * .5; g.beginPath(); g.moveTo(x - S.w * .15, y + 8); g.quadraticCurveTo(x, y - 6, x + S.w * .17, y + 4); g.stroke(); }
  g.restore();
  ink(g, p, S.pale ? 2.0 : 2.6, S.pale ? '#4a3a40' : INK);
  g.strokeStyle = 'rgba(255,252,238,.88)'; g.lineWidth = 2.4; g.lineCap = 'round'; let st = 0;
  for (let k = 1; k < S.pts.length - 1; k++) { const a = S.pts[k], b = S.pts[k + 1]; if (Math.abs(a[1] - b[1]) < .5 && Math.abs(a[0] - b[0]) > 2) { const d = Math.sign(b[0] - a[0]); g.beginPath(); g.moveTo(a[0] + d * 3, a[1] + 4); g.lineTo(b[0] - d * 3, b[1] + 4); g.stroke();
    if (!S.pale && (st++ % 2 === 0)) triad(g, (a[0] + b[0]) / 2, a[1] + 16, 2.6, .85, R() * TAU); } }
  g.strokeStyle = rgba(S.top, .92); g.lineWidth = 4; g.beginPath(); g.moveTo(tip[0] - S.w * .04, tip[1] + S.h * .05); g.lineTo(lerp(tip[0], S.bx - S.w * .3, .45), lerp(tip[1], S.by, .45)); g.stroke();
  if (!S.pale) for (let i = 0; i < 2; i++) triad(g, S.bx - S.w * (.12 + .1 * i), S.by - S.h * (.3 + .25 * i), 3, .8, R() * TAU);
  maskErase(g, p);
}
function drawStar(g, s) {
  const p = P2(q => star8(q, s.x, s.y, s.r, s.n === 6 ? .5 : .42, s.rot, s.n));
  g.save(); g.translate(3, 4); g.fillStyle = 'rgba(6,10,40,.55)'; g.fill(p); g.restore();
  leaf(g, p, [s.x - s.r, s.y - s.r, s.r * 2, s.r * 2], { lw: 1.8, rimW: 3, squares: false });
  if (s.r > 22) { g.fillStyle = 'rgba(92,48,4,.6)'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.beginPath(); g.arc(s.x + Math.cos(a) * s.r * .26, s.y + Math.sin(a) * s.r * .26, 1.6, 0, TAU); g.fill(); } }
  GP.push([s.x, s.y, s.r * 3, .9]);
}
function sunRayPath(S, k, wavy) {
  return P2(q => { const a = k / 24 * TAU, w = TAU / 24 * .36, r0 = S.r - 6, r1 = S.r + (k % 2 ? 80 : 122) * S.k;
    if (!wavy || k % 2) { q.moveTo(S.x + Math.cos(a - w) * r0, S.y + Math.sin(a - w) * r0); q.lineTo(S.x + Math.cos(a) * r1, S.y + Math.sin(a) * r1); q.lineTo(S.x + Math.cos(a + w) * r0, S.y + Math.sin(a + w) * r0); q.closePath(); }
    else { const pts = [], back = []; for (let j = 0; j <= 10; j++) { const u = j / 10, rr = lerp(r0, r1, u), ww = w * (1 - u) * 1.05, off = Math.sin(u * Math.PI * 2.2) * .05 * (1 - u * .4); pts.push([a + off - ww, rr]); back.unshift([a + off + ww, rr]); }
      pts.concat(back).forEach(([an, rr], i) => i ? q.lineTo(S.x + Math.cos(an) * rr, S.y + Math.sin(an) * rr) : q.moveTo(S.x + Math.cos(an) * rr, S.y + Math.sin(an) * rr)); q.closePath(); } });
}
function drawSun(g, S) {
  const disc = P2(q => q.arc(S.x, S.y, S.r, 0, TAU));
  g.save(); g.translate(8, 10); g.fillStyle = 'rgba(6,10,40,.5)'; for (let k = 0; k < 24; k++) g.fill(sunRayPath(S, k, true)); g.fill(disc); g.restore();
  for (let k = 0; k < 24; k++) { const p = sunRayPath(S, k, true), a = k / 24 * TAU, mx = S.x + Math.cos(a) * (S.r + 58), my = S.y + Math.sin(a) * (S.r + 58); leaf(g, p, [mx - 80, my - 80, 160, 160], { lw: 2.2, rimW: 5, squares: false }); }
  const ring = P2(q => q.arc(S.x, S.y, S.r + 16, 0, TAU)); g.fillStyle = VERM; g.fill(ring); rimShade(g, ring, VERM_D, 6); ink(g, ring, 2.4); maskErase(g, ring);
  pearls(g, S.x, S.y, S.r + 8.5, 56, 2.6, .9);
  leaf(g, disc, [S.x - S.r, S.y - S.r, S.r * 2, S.r * 2], { lw: 2.8, rimW: 9 });
  g.save(); g.clip(disc);
  const punch = (r, n, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = S.x + Math.cos(a) * r, y = S.y + Math.sin(a) * r; g.fillStyle = 'rgba(92,48,4,.66)'; g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,246,200,.45)'; g.beginPath(); g.arc(x - d * .35, y - d * .35, d * .4, 0, TAU); g.fill(); } };
  punch(S.r - 18, 56, 3.2); punch(S.r - 40, 44, 2.4); punch(S.r * .45, 24, 2.4);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, pet = P2(q => { q.moveTo(S.x, S.y); q.quadraticCurveTo(S.x + Math.cos(a - .32) * S.r * .4, S.y + Math.sin(a - .32) * S.r * .4, S.x + Math.cos(a) * S.r * .36, S.y + Math.sin(a) * S.r * .36); q.quadraticCurveTo(S.x + Math.cos(a + .32) * S.r * .4, S.y + Math.sin(a + .32) * S.r * .4, S.x, S.y); });
    g.strokeStyle = 'rgba(92,48,4,.6)'; g.lineWidth = 1.8; g.stroke(pet); }
  g.restore();
  GP.push([S.x, S.y, S.r * 1.6, .7]); for (let k = 0; k < 24; k += 2) { const a = k / 24 * TAU; GP.push([S.x + Math.cos(a) * (S.r + 70), S.y + Math.sin(a) * (S.r + 70), 70, .8]); }
}
function drawMoon(g, x, y, r) {
  const d = P2(q => { q.arc(x, y, r, -2.3, 2.3); q.arc(x + r * .4, y - r * .05, r * .82, 2.1, -2.1, true); q.closePath(); });
  paint(g, d, '#f4f0e4', '#b8c4dc', 12, 2.6); pearlLine(g, [[x - r * .7, y - r * .62], [x - r * .98, y], [x - r * .7, y + r * .62]], 14, 2.4, .9);
}
function drawCloud(g, c, dk) {
  const n = 14, pts = []; for (let k = 0; k <= n; k++) { const u = k / n; pts.push([c.x - c.w / 2 + u * c.w, c.y - Math.sin(u * Math.PI) * 18 * c.s]); }
  const th = 70 * c.s, top = [], bot = [], C = catmull(pts, 4);
  for (let i = 0; i < C.length; i++) { const u = i / (C.length - 1), env = Math.sin(u * Math.PI), b = c.bumps[Math.floor(u * 8.999)], sc = Math.abs(Math.sin(u * Math.PI * 9)) * 22 * c.s * b;
    top.push([C[i][0], C[i][1] - th * env * .7 - sc * env]); bot.push([C[i][0], C[i][1] + th * env * .3]); }
  const p = polyPath(top.concat(bot.reverse()), true);
  g.fillStyle = dk ? '#8a8aa8' : '#eef0f8'; g.fill(p); rimShade(g, p, dk ? 'rgba(40,40,70,.6)' : 'rgba(110,140,210,.65)', 16); ink(g, p, 2.4); maskErase(g, p);
  g.strokeStyle = dk ? 'rgba(50,50,80,.6)' : 'rgba(80,110,190,.65)'; g.lineWidth = 2.6; for (let k = 1; k < 5; k++) { const i = Math.floor(k / 5 * (C.length - 1)); g.beginPath(); g.arc(C[i][0], C[i][1] - th * .12, th * .26, Math.PI * .1, Math.PI * 1.3); g.stroke(); }
  pearlLine(g, bot.slice(Math.floor(bot.length * .2), Math.floor(bot.length * .8)).map(q => [q[0], q[1] - 9]), 18 * c.s, 2.2, .7);
}
function drawTree(g, T) {
  const { x, y, r } = T, th = r * 1.35, cy = y - th - r * .55, R = mulberry(50 + T.seed);
  if (T.cyp) {
    const h = r * 5.2, top = y - h, cp = P2(q => { q.moveTo(x, top); q.bezierCurveTo(x + r * .9, top + h * .35, x + r * 1.0, y - h * .25, x + r * .35, y - 20); q.lineTo(x - r * .35, y - 20); q.bezierCurveTo(x - r * 1.0, y - h * .25, x - r * .9, top + h * .35, x, top); q.closePath(); });
    paint(g, cp, VERDI_D, '#163f33', r * .22, 2.6);
    g.save(); g.clip(cp); g.strokeStyle = VERDI; g.lineWidth = 2.6; for (let i = 1; i < 9; i++) { const yy = top + h * i / 9.5, ww = r * .7 * Math.sin(Math.PI * i / 9.5); g.beginPath(); g.moveTo(x - ww, yy + 10); g.quadraticCurveTo(x, yy - 8, x + ww, yy + 10); g.stroke(); } g.restore();
    hiLine(g, [[x - r * .25, top + h * .12], [x - r * .55, top + h * .45], [x - r * .5, y - h * .3]], 2.2, .6);
    for (let i = 0; i < 3; i++) triad(g, x - r * .1 + (R() - .5) * r * .5, top + h * (.25 + .2 * i), 2.4, .8, R() * TAU);
    return;
  }
  const tr = P2(q => { q.moveTo(x - 12, y); q.quadraticCurveTo(x - 8, y - th * .6, x - 18, cy + r * .4); q.lineTo(x + 16, cy + r * .4); q.quadraticCurveTo(x + 7, y - th * .6, x + 13, y); q.closePath(); });
  paint(g, tr, '#7a4a26', '#4f2c12', 6, 2.4); hiLine(g, [[x - 5, y - 10], [x - 4, y - th * .7]], 2, .55);
  const pts = []; for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, rr = r * (1 + .07 * Math.abs(Math.sin(a * 6))); pts.push([x + Math.cos(a) * rr, cy + Math.sin(a) * rr * .92]); }
  const cr = polyPath(pts, true); paint(g, cr, T.col || VERD, VERD_D, r * .2, 2.8);
  g.save(); g.clip(cr); g.strokeStyle = VERD_L; g.lineWidth = 2.6; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .8, lx = x + Math.cos(a) * rr, ly = cy + Math.sin(a) * rr; g.beginPath(); g.arc(lx, ly, 10 + R() * 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(255,252,238,.82)'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, cy, r * .82, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  pearls(g, x, cy, r * .9, 9, 2.4, .85, Math.PI * 1.5, Math.PI * 1.95);
  for (let i = 0; i < 4; i++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .6; triad(g, x + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.4, .8, R() * TAU); }
  if (!T.noFruit) for (let i = 0, gd = 0, fr = []; fr.length < Math.round(r / 11) && gd < 200; gd++) { const a = R() * TAU, rr = Math.sqrt(R()) * r * .78, fx = Math.cos(a) * rr, fy = Math.sin(a) * rr * .9; if (fr.some(f => Math.hypot(f[0] - fx, f[1] - fy) < 26)) continue; fr.push([fx, fy]);
    const X = x + fx, Y = cy + fy, c = P2(q => q.arc(X, Y, 11, 0, TAU)); g.fillStyle = 'rgba(20,40,20,.45)'; g.beginPath(); g.arc(X + 2.5, Y + 3, 11, 0, TAU); g.fill(); leaf(g, c, [X - 11, Y - 11, 22, 22], { lw: 1.8, rimW: 2.5, squares: false }); GP.push([X, Y, 40, 1]); }
}
// —— Indian buildings ——
function pavilion(g, x, b, s, wall, dome, gold) {   // a chhatri: white walls, a vermilion arch, a dome, a gold finial
  const w = 120 * s, h = 120 * s;
  const wl = P2(q => q.rect(x - w / 2, b - h, w, h)); paint(g, wl, wall, dark(wall, .8), 10, 2.6);
  for (const dx of [-w * .28, 0, w * .28]) { const ar = P2(q => { q.moveTo(x + dx - 13 * s, b); q.lineTo(x + dx - 13 * s, b - h * .52); q.arc(x + dx, b - h * .52, 13 * s, Math.PI, 0); q.lineTo(x + dx + 13 * s, b); q.closePath(); }); g.fillStyle = ULTRA_D; g.fill(ar); ink(g, ar, 2); }
  const cor = P2(q => q.rect(x - w / 2 - 10 * s, b - h - 16 * s, w + 20 * s, 18 * s)); paint(g, cor, VERM, VERM_D, 5, 2.4); pearlLine(g, [[x - w / 2 - 6 * s, b - h - 7 * s], [x + w / 2 + 6 * s, b - h - 7 * s]], 12, 2, .85);
  const dm = P2(q => { q.moveTo(x - w * .46, b - h - 16 * s); q.bezierCurveTo(x - w * .52, b - h - 110 * s, x - 10 * s, b - h - 120 * s, x, b - h - 150 * s); q.bezierCurveTo(x + 10 * s, b - h - 120 * s, x + w * .52, b - h - 110 * s, x + w * .46, b - h - 16 * s); q.closePath(); });
  if (gold) { leaf(g, dm, [x - w * .52, b - h - 150 * s, w * 1.04, 134 * s], { lw: 2.6, rimW: 6 }); GP.push([x, b - h - 70 * s, 70 * s, 1]); }
  else { paint(g, dm, dome, dark(dome, .7), 12, 2.6); g.save(); g.clip(dm); g.strokeStyle = rgba(dark(dome, .6), .6); g.lineWidth = 2; for (const k of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x + k * w * .4, b - h - 16 * s); g.quadraticCurveTo(x + k * w * .25, b - h - 90 * s, x, b - h - 148 * s); g.stroke(); } g.restore(); }
  pearlLine(g, [[x - w * .42, b - h - 30 * s], [x - w * .2, b - h - 96 * s], [x, b - h - 136 * s]], 13, 2, .8);
  const fin = P2(q => { q.arc(x, b - h - 160 * s, 9 * s, 0, TAU); }); leaf(g, fin, [x - 9 * s, b - h - 169 * s, 18 * s, 18 * s], { lw: 1.8, squares: false }); GP.push([x, b - h - 160 * s, 40, 1]);
  const sp = P2(q => { q.moveTo(x - 3 * s, b - h - 168 * s); q.lineTo(x, b - h - 196 * s); q.lineTo(x + 3 * s, b - h - 168 * s); q.closePath(); }); leaf(g, sp, [x - 3 * s, b - h - 196 * s, 6 * s, 28 * s], { lw: 1.4, squares: false, rim: false });
}
function shikhara(g, x, b, s, col) {   // a temple tower with ribs, an amalaka and a gold kalash, and its flag
  const w = 170 * s, h = 380 * s;
  const base = P2(q => q.rect(x - w * .62, b - 90 * s, w * 1.24, 90 * s)); paint(g, base, '#efe0d2', '#b9a08e', 10, 2.6);
  const door = P2(q => { q.moveTo(x - 20 * s, b); q.lineTo(x - 20 * s, b - 50 * s); q.quadraticCurveTo(x, b - 80 * s, x + 20 * s, b - 50 * s); q.lineTo(x + 20 * s, b); q.closePath(); }); leaf(g, door, [x - 20 * s, b - 80 * s, 40 * s, 80 * s], { lw: 2.2, rimW: 4 }); GP.push([x, b - 40 * s, 60 * s, 1.1]);
  const tw = P2(q => { q.moveTo(x - w / 2, b - 90 * s); q.bezierCurveTo(x - w * .52, b - h * .6, x - w * .3, b - h * .92, x, b - h); q.bezierCurveTo(x + w * .3, b - h * .92, x + w * .52, b - h * .6, x + w / 2, b - 90 * s); q.closePath(); });
  paint(g, tw, col, dark(col, .7), 14, 2.8);
  g.save(); g.clip(tw); g.strokeStyle = rgba(dark(col, .55), .7); g.lineWidth = 2.4; for (const k of [-.6, -.3, 0, .3, .6]) { g.beginPath(); g.moveTo(x + k * w * .5, b - 90 * s); g.quadraticCurveTo(x + k * w * .4, b - h * .6, x + k * w * .05, b - h); g.stroke(); }
  for (let y = b - 130 * s; y > b - h + 20; y -= 34 * s) { g.beginPath(); g.moveTo(x - w * .55, y); g.lineTo(x + w * .55, y); g.stroke(); } g.restore();
  hiLine(g, [[x - w * .44, b - 100 * s], [x - w * .42, b - h * .6], [x - w * .2, b - h * .9]], 2.4, .7);
  const am = P2(q => q.ellipse(x, b - h - 8 * s, 34 * s, 12 * s, 0, 0, TAU)); paint(g, am, '#efe0d2', '#b9a08e', 4, 2.2);
  const ka = P2(q => { q.moveTo(x - 12 * s, b - h - 18 * s); q.bezierCurveTo(x - 22 * s, b - h - 40 * s, x - 6 * s, b - h - 50 * s, x, b - h - 64 * s); q.bezierCurveTo(x + 6 * s, b - h - 50 * s, x + 22 * s, b - h - 40 * s, x + 12 * s, b - h - 18 * s); q.closePath(); });
  leaf(g, ka, [x - 22 * s, b - h - 64 * s, 44 * s, 46 * s], { lw: 1.8, squares: false }); GP.push([x, b - h - 40 * s, 50, 1]);
  g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + 4 * s, b - h - 60 * s); g.lineTo(x + 4 * s, b - h - 130 * s); g.stroke();
  const fl = P2(q => { q.moveTo(x + 4 * s, b - h - 130 * s); q.lineTo(x + 60 * s, b - h - 112 * s); q.lineTo(x + 4 * s, b - h - 96 * s); q.closePath(); }); paint(g, fl, VERM, VERM_D, 3, 2);
}
function hut(g, x, b, s) {
  const w = 150 * s, h = 90 * s, wl = P2(q => q.rect(x - w / 2, b - h, w, h)); paint(g, wl, '#d8b48a', '#9a7a52', 10, 2.6);
  const dr = P2(q => q.rect(x - 16 * s, b - 56 * s, 32 * s, 56 * s)); g.fillStyle = WOOD_D; g.fill(dr); ink(g, dr, 2);
  const rf = P2(q => { q.moveTo(x - w / 2 - 22 * s, b - h + 6); q.quadraticCurveTo(x - w * .2, b - h - 90 * s, x, b - h - 100 * s); q.quadraticCurveTo(x + w * .2, b - h - 90 * s, x + w / 2 + 22 * s, b - h + 6); q.closePath(); });
  paint(g, rf, '#c9a050', '#8a6424', 10, 2.6); g.save(); g.clip(rf); g.strokeStyle = 'rgba(90,60,20,.55)'; g.lineWidth = 2; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(x + k * 14 * s, b - h - 96 * s); g.lineTo(x + k * 22 * s, b - h + 6); g.stroke(); } g.restore();
  pearlLine(g, [[x - w / 2 - 14 * s, b - h], [x + w / 2 + 14 * s, b - h]], 12, 2, .8);
}
function altarFire(g, x, b, s) {
  const al = P2(q => { q.moveTo(x - 60 * s, b); q.lineTo(x - 48 * s, b - 40 * s); q.lineTo(x + 48 * s, b - 40 * s); q.lineTo(x + 60 * s, b); q.closePath(); }); paint(g, al, '#c88a6a', '#8a5236', 8, 2.4);
  pearlLine(g, [[x - 46 * s, b - 34 * s], [x + 46 * s, b - 34 * s]], 10, 2, .85);
  for (const [dx, hh, col] of [[-18, 70, VERM], [14, 86, VERM_L], [0, 110, null]]) { const f = P2(q => { q.moveTo(x + (dx - 18) * s, b - 40 * s); q.bezierCurveTo(x + (dx - 24) * s, b - (40 + hh * .5) * s, x + (dx - 4) * s, b - (40 + hh * .8) * s, x + dx * s, b - (40 + hh) * s); q.bezierCurveTo(x + (dx + 6) * s, b - (40 + hh * .7) * s, x + (dx + 22) * s, b - (40 + hh * .4) * s, x + (dx + 16) * s, b - 40 * s); q.closePath(); });
    if (col) paint(g, f, col, VERM_D, 4, 2); else { leaf(g, f, [x - 30 * s, b - 150 * s, 60 * s, 110 * s], { lw: 2, squares: false }); GP.push([x, b - 100 * s, 70, 1.2]); } }
}
function banner(g, x, b, s, col) {
  g.strokeStyle = INK; g.lineWidth = 8 * s; g.beginPath(); g.moveTo(x, b); g.lineTo(x, b - 300 * s); g.stroke(); g.strokeStyle = WOOD; g.lineWidth = 5 * s; g.stroke();
  const fl = P2(q => { q.moveTo(x, b - 300 * s); q.bezierCurveTo(x + 50 * s, b - 310 * s, x + 90 * s, b - 280 * s, x + 130 * s, b - 290 * s); q.lineTo(x + 100 * s, b - 250 * s); q.lineTo(x + 130 * s, b - 214 * s); q.bezierCurveTo(x + 90 * s, b - 206 * s, x + 50 * s, b - 230 * s, x, b - 220 * s); q.closePath(); });
  paint(g, fl, col, dark(col, .7), 8, 2.4); pearlLine(g, [[x + 6, b - 292 * s], [x + 110 * s, b - 286 * s]], 10, 2, .85);
  const tp = P2(q => q.arc(x, b - 306 * s, 8 * s, 0, TAU)); leaf(g, tp, [x - 8 * s, b - 314 * s, 16 * s, 16 * s], { lw: 1.6, squares: false });
}
function chariot(g, x, b, s) {
  const body = P2(q => { q.moveTo(x - 110 * s, b - 70 * s); q.lineTo(x + 90 * s, b - 70 * s); q.lineTo(x + 110 * s, b - 170 * s); q.lineTo(x - 70 * s, b - 150 * s); q.closePath(); }); paint(g, body, VERM, VERM_D, 10, 2.6);
  pearlLine(g, [[x - 100 * s, b - 80 * s], [x + 86 * s, b - 80 * s]], 12, 2, .85);
  const wh = P2(q => { q.arc(x - 20 * s, b - 60 * s, 60 * s, 0, TAU); q.arc(x - 20 * s, b - 60 * s, 46 * s, 0, TAU, true); }); leaf(g, wh, [x - 80 * s, b - 120 * s, 120 * s, 120 * s], { lw: 2.4, squares: false, rule: 'evenodd' });
  g.strokeStyle = INK; g.lineWidth = 3; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.moveTo(x - 20 * s, b - 60 * s); g.lineTo(x - 20 * s + Math.cos(a) * 46 * s, b - 60 * s + Math.sin(a) * 46 * s); g.stroke(); }
  GP.push([x - 20 * s, b - 60 * s, 80, 1]);
}
function sea(g, y0, y1, col) {
  const p = P2(q => q.rect(WR[0] - 10, y0, WR[2] - WR[0] + 20, y1 - y0)); g.fillStyle = col || LAPIS_L; g.fill(p); maskErase(g, p);
  g.strokeStyle = 'rgba(250,250,255,.85)'; g.lineWidth = 2.6; g.lineCap = 'round';
  for (let y = y0 + 18, row = 0; y < y1; y += 30, row++) for (let x = WR[0] + (row % 2) * 28; x < WR[2]; x += 56) { g.beginPath(); g.moveTo(x - 12, y + 4); g.quadraticCurveTo(x - 6, y - 6, x, y + 2); g.quadraticCurveTo(x + 6, y - 6, x + 12, y + 4); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(WR[0], y0); g.lineTo(WR[2], y0); g.stroke();
}
function flowersOn(g, R, x0, x1, y0, y1, topAt, n, cols) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, R()), y = lerp(y0, y1, R()); if (y < topAt(x) + 20) continue;
    if (R() < .4) { g.strokeStyle = VERD_L; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - .5) * 10, y - 14, x + (R() - .5) * 8, y - 24); g.stroke(); continue; }
    if (R() < .35) { triad(g, x, y, 2.6, .85, R() * TAU); continue; }
    const c = cols[(R() * cols.length) | 0], r = 4.5 + R() * 3; g.fillStyle = c; for (let k = 0; k < 5; k++) { const an = k * 1.2566; g.beginPath(); g.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, r * .6, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(42,26,16,.8)'; g.beginPath(); g.arc(x, y, r * .3, 0, TAU); g.fill(); }
}

// ———————————————————————————— the whole world for one scene ————————————————————————————
let GP = [];
export function paintWorld(g, bg, tod, seed = 1) {
  const S = LAND6[bg] || LAND6.plain, K = SKY6[tod] || SKY6.day, R = mulberry(seed * 977 + bg.length * 31 + (tod || '').length);
  GP = []; GL.DIM = K.dim || 0; setZoom(1.25);
  const [x0, y0, x1, y1] = WR;
  // sky
  if (K.gold) { const P = P2(q => q.rect(x0, y0, x1 - x0, GROUND + 60 - y0)); leaf(g, P, [x0, y0, x1 - x0, GROUND + 60 - y0], { lw: 0, rim: false, line: false });
    g.fillStyle = 'rgba(100,54,6,.4)'; for (let y = y0 + 20, r = 0; y < GROUND; y += 44, r++) for (let x = x0 + (r % 2 ? 22 : 0); x < x1; x += 44) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(100,54,6,.22)'; g.lineWidth = 1.2; for (let k = -40; k < 40; k++) { g.beginPath(); g.moveTo(x0 + k * 88, y0); g.lineTo(x0 + k * 88 + 2600, y0 + 2600); g.stroke(); g.beginPath(); g.moveTo(x0 + k * 88, y0); g.lineTo(x0 + k * 88 - 2600, y0 + 2600); g.stroke(); } }
  else {
    const pt = g.createPattern(paintTex(...K.g), 'repeat'); pt.setTransform(new DOMMatrix().scale(1.1)); g.fillStyle = pt; g.fillRect(x0, y0, x1 - x0, GROUND + 60 - y0);
    const gr = g.createLinearGradient(0, y0, 0, GROUND); gr.addColorStop(0, 'rgba(8,10,48,.35)'); gr.addColorStop(.75, 'rgba(20,30,100,.05)'); gr.addColorStop(1, 'rgba(80,110,200,.14)'); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, GROUND - y0);
    if (K.band) { const bp = g.createPattern(paintTex(...K.band), 'repeat'); g.fillStyle = bp; g.fillRect(x0, GROUND - 330, x1 - x0, 200); g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0, GROUND - 330); g.lineTo(x1, GROUND - 330); g.stroke();
      pearlLine(g, [[x0, GROUND - 322], [x1, GROUND - 322]], 22, 2.4, .7); }
    for (let i = 0; i < K.dots; i++) { const x = lerp(x0, x1, R()), y = y0 + Math.pow(R(), 1.2) * (GROUND - 300 - y0); triad(g, x, y, 2.6 + R() * 1.4, .5, R() * TAU); }
    const stars = []; let guard = 0;
    while (stars.length < K.stars && guard++ < 5000) { const x = lerp(x0 + 30, x1 - 30, R()), y = y0 + 40 + Math.pow(R(), 1.25) * (GROUND - 420 - y0); if (stars.some(s => Math.hypot(s.x - x, s.y - y) < 90)) continue;
      const big = R() < .2; stars.push({ x, y, r: big ? 26 + R() * 8 : 12 + R() * 10, rot: R() * .5, n: R() < .3 ? 6 : 8 }); }
    for (const s of stars) drawStar(g, s);
  }
  // sun or moon (the gold sun is the brightest gold of the sky)
  if (K.moon) drawMoon(g, 1280, -380, 100);
  else if (!K.storm && !S.clouds) drawSun(g, { x: tod === 'divine' ? 960 : 1290, y: K.sunY != null ? K.sunY - 760 : -430, r: 120, k: .8 });
  // clouds
  const CL = [[620, -520, 420, .9], [1380, -120, 380, .85], [560, 120, 300, .7], [1000, -820, 360, .8], [250, -1100, 460, 1], [1700, -1000, 420, .9], [1600, 420, 300, .65]];
  CL.forEach(([x, y, w, s], i) => { const Rc = mulberry(100 + i + seed); if (K.gold && i % 2) return; drawCloud(g, { x, y, w, s, bumps: Array.from({ length: 9 }, () => .7 + Rc() * .6) }, !!K.storm); });
  // far and middle ranges of spires
  if (S.massif) { const col = MIDP[S.massif[0]], RS = mulberry(31 + seed), m = [];
    cluster(m, RS, 960, GROUND - 120, 1000, 380, 3, [MIDP[S.massif[0]], MIDP.ve, MIDP.li]);
    m.push({ pts: spirePts(980, GROUND - 120, 520, 1180, -.02, RS), col: col[0], colD: col[1], top: col[2], bx: 980, by: GROUND - 120, w: 520, h: 1180 });
    m.forEach(sp => drawSpire(g, sp)); }
  if (S.far.length) { const far = []; cluster(far, R, 560, GROUND - 150, 420 + R() * 160, 200, 1, S.far[0].map(k => PALE[k]), { pale: true }); cluster(far, R, 980, GROUND - 160, 380 + R() * 120, 190, 2, S.far[1].map(k => PALE[k]), { pale: true });
    cluster(far, R, 1380, GROUND - 150, 460 + R() * 160, 210, 1, S.far[0].map(k => PALE[k]), { pale: true }); far.forEach(sp => drawSpire(g, sp)); }
  if (S.mid.length) { const mid = []; cluster(mid, R, 330, GROUND - 90, 720 + R() * 200, 260, 2, S.mid[0].map(k => MIDP[k])); cluster(mid, R, 1640, GROUND - 90, 620 + R() * 200, 250, 2, S.mid[1].map(k => MIDP[k])); mid.forEach(sp => drawSpire(g, sp)); }
  // sea / cloud bank / meadow
  const meadowTop = x => GROUND - 150 + 26 * Math.sin(x / 380 + seed) + 14 * Math.sin(x / 150);
  if (S.clouds) { for (let i = 0; i < 9; i++) drawCloud(g, { x: -100 + i * 260, y: GROUND - 120 + 30 * Math.sin(i * 1.7), w: 420, s: 1.2, bumps: Array.from({ length: 9 }, (_, j) => .7 + .6 * ((i * 7 + j * 3) % 5) / 5) });
    const bank = P2(q => q.rect(x0, GROUND - 60, x1 - x0, y1 - GROUND + 60)); g.fillStyle = '#e6eaf4'; g.fill(bank); maskErase(g, bank);
    for (let i = 0; i < 12; i++) drawCloud(g, { x: -150 + i * 200, y: GROUND + 40 + 60 * (i % 3), w: 380, s: 1, bumps: Array.from({ length: 9 }, (_, j) => .7 + .6 * ((i * 5 + j) % 4) / 4) });
    for (let i = 0; i < 14; i++) drawCloud(g, { x: -100 + i * 170, y: GROUND + 320 + 140 * (i % 4), w: 340, s: .9, bumps: Array.from({ length: 9 }, (_, j) => .7 + .6 * ((i * 3 + j) % 5) / 5) });
  } else {
    if (S.sea) sea(g, GROUND - 230, GROUND + 10, LAPIS_L);
    const top = []; for (let x = x0 - 40; x <= x1 + 40; x += 40) top.push([x, S.sea ? GROUND - 30 + 10 * Math.sin(x / 200) : meadowTop(x)]);
    const p = polyPath([...top, [x1 + 40, y1 + 40], [x0 - 40, y1 + 40]], true); paint(g, p, S.meadow[0], S.meadow[1], 22, 2.8);
    const tAt = x => S.sea ? GROUND - 30 : meadowTop(x);
    // patchwork humps
    const HUMPS = [[-200, 700, GROUND - 40, 110], [500, 1500, GROUND - 70, 90], [1200, 2200, GROUND - 30, 120], [-200, 900, GROUND + 260, 120], [800, 2200, GROUND + 330, 140], [-200, 1200, GROUND + 620, 110], [900, 2200, GROUND + 700, 120]];
    HUMPS.forEach(([a, b, yb, hh], i) => { const pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push([lerp(a, b, u), yb - hh * Math.pow(Math.sin(Math.PI * u), .7)]); }
      const hp = polyPath([...pts, [b, y1 + 40], [a, y1 + 40]], true); g.save(); g.clip(p); paint(g, hp, S.humps[i % S.humps.length], S.meadow[1], 18, 2.4); g.restore();
      hiLine(g, pts.slice(6, 20).map(q => [q[0], q[1] + 7]), 2.6, .6); pearlLine(g, pts.slice(21, 32).map(q => [q[0], q[1] + 12]), 26, 2.6, .7); });
    // river
    if (S.river) { const pts = catmull([[1700, GROUND - 150], [1400, GROUND - 120], [1100, GROUND - 60], [700, GROUND - 20], [300, GROUND + 80], [120, GROUND + 300], [60, GROUND + 700]], 8), ws = pts.map((_, i) => lerp(60, 200, i / (pts.length - 1)));
      const rp = tubePath(pts, ws, false, false); paint(g, rp, LAPIS_L, LAPIS, 14, 2.6); g.save(); g.clip(rp); g.strokeStyle = 'rgba(250,250,255,.85)'; g.lineWidth = 2.6; g.lineCap = 'round';
      const Lr = arclen(pts); for (let s = 30; s < Lr[Lr.length - 1]; s += 44) { const q = alongPath(pts, Lr, s), off = ((s * 7) % 50) - 25, nx = -Math.sin(q.a), ny = Math.cos(q.a), x = q.x + nx * off, y = q.y + ny * off; g.beginPath(); g.moveTo(x - 12, y + 4); g.quadraticCurveTo(x - 6, y - 6, x, y + 2); g.quadraticCurveTo(x + 6, y - 6, x + 12, y + 4); g.stroke(); } g.restore(); }
    // the winding path: from the horizon down to where the figures stand, then out of the picture
    if (S.path) { const pts = catmull([[1480, GROUND - 140], [1260, GROUND - 110], [1380, GROUND - 60], [1100, GROUND - 10], [900, GROUND + 14], [620, GROUND + 30], [420, GROUND + 120], [560, GROUND + 380], [420, GROUND + 900]], 8), ws = pts.map((_, i) => lerp(30, 110, i / (pts.length - 1)));
      const pp = tubePath(pts, ws); paint(g, pp, '#ece4d6', '#b9ab98', 7, 2.2); g.save(); g.clip(pp); const Rp = mulberry(4); g.fillStyle = 'rgba(120,100,84,.5)';
      const Lp = arclen(pts); for (let s = 0; s < Lp[Lp.length - 1]; s += 22) { const q = alongPath(pts, Lp, s); g.beginPath(); g.arc(q.x + (Rp() - .5) * 18, q.y + (Rp() - .5) * 10, 2.2 + Rp() * 2, 0, TAU); g.fill(); } g.restore(); }
    if (S.flowers !== 0) flowersOn(g, R, x0, x1, GROUND - 160, y1, tAt, 1900, [WHITE, VERM_L, ROSE, '#9ec1e6']);
    else if (S.snow) for (let i = 0; i < 400; i++) triad(g, lerp(x0, x1, R()), lerp(GROUND - 120, y1, R()), 2.4, .9, R() * TAU);
    // buildings on the far meadow
    const bAt = x => tAt(x) + 40;
    if (S.build === 'palace' || S.build === 'gate') { pavilion(g, 960, bAt(960) - 14, .78, '#ece4dc', VERDI, true); pavilion(g, 520, bAt(520), 1.1, '#efe0d4', ROSE, false); pavilion(g, 1420, bAt(1420), 1.15, '#efe0d4', ROSE, false); }
    if (S.build === 'city') { shikhara(g, 960, bAt(960) - 10, .62, '#e6c6bd'); for (const [x, s, c] of [[420, .85, ROSE], [640, 1, VERDI], [1290, 1.05, ROSE], [1520, .85, AZUR]]) pavilion(g, x, bAt(x), s, '#efe0d4', c, false); }
    if (S.build === 'ashram') { shikhara(g, 1380, bAt(1380), .9, '#e6c6bd'); hut(g, 540, bAt(540), 1); }
    if (S.build === 'village') { hut(g, 520, bAt(520), 1.05); hut(g, 1420, bAt(1420), 1); hut(g, 1000, bAt(1000) - 14, .7); }
    if (S.build === 'battle') { for (const [x, c] of [[470, VERM], [640, ULTRA], [1320, VERM], [1480, ULTRA]]) banner(g, x, bAt(x), .9, c); chariot(g, 1400, bAt(1400) + 30, .9); }
    if (S.build === 'lanka') { for (const [x, s] of [[470, 1], [660, .75], [1280, .8], [1460, 1.05]]) pavilion(g, x, bAt(x), s, '#e6c6bd', ROSE, true); }
    if (S.build === 'yamlok') { const gate = P2(q => { q.moveTo(380, bAt(380)); q.lineTo(380, bAt(380) - 380); q.bezierCurveTo(380, bAt(380) - 520, 720, bAt(380) - 520, 720, bAt(380) - 380); q.lineTo(720, bAt(380)); q.lineTo(640, bAt(380)); q.lineTo(640, bAt(380) - 360); q.bezierCurveTo(640, bAt(380) - 440, 460, bAt(380) - 440, 460, bAt(380) - 360); q.lineTo(460, bAt(380)); q.closePath(); });
      paint(g, gate, '#3a1418', '#1a080a', 14, 2.8); pearlLine(g, [[400, bAt(380) - 400], [550, bAt(380) - 500], [700, bAt(380) - 400]], 18, 2.6, .85); altarFire(g, 1420, bAt(1420), 1.1); }
    if (S.build === 'cave') { const ar = P2(q => { q.moveTo(1380, bAt(1380)); q.bezierCurveTo(1380, bAt(1380) - 340, 1880, bAt(1380) - 340, 1880, bAt(1380)); q.lineTo(1780, bAt(1380)); q.bezierCurveTo(1780, bAt(1380) - 200, 1480, bAt(1380) - 200, 1480, bAt(1380)); q.closePath(); });
      paint(g, ar, '#a08890', '#6a5060', 16, 2.8); const inside = P2(q => { q.moveTo(1480, bAt(1380)); q.bezierCurveTo(1480, bAt(1380) - 200, 1780, bAt(1380) - 200, 1780, bAt(1380)); q.closePath(); }); g.fillStyle = '#1e1424'; g.fill(inside); ink(g, inside, 2.4); }
    // orchard: round trees with gold fruit and cypresses on the far meadow, avoiding the middle where the figures stand
    const trees = []; let guard = 0;
    while (trees.length < S.trees + S.cyp && guard++ < 600) { const x = lerp(-60, 1980, R()); if (x > 560 && x < 1360 && R() < .8) continue; if (trees.some(t => Math.abs(t.x - x) < 120)) continue;
      const cyp = trees.filter(t => t.cyp).length < S.cyp && R() < .45; trees.push({ x, y: tAt(x) + 30 + R() * 50, r: cyp ? 36 + R() * 18 : 58 + R() * 40, cyp, seed: trees.length + seed * 13 }); }
    trees.sort((a, b) => a.y - b.y).forEach(t => drawTree(g, t));
    // the near meadow: flowering bushes and a few trees in front, below where the figures stand (as the gallery fills its foreground)
    if (S.trees) { const front = [[330, GROUND + 420, 70], [1590, GROUND + 380, 64], [520, GROUND + 760, 58, 1], [1420, GROUND + 820, 76], [760, GROUND + 1040, 50], [1200, GROUND + 1120, 44, 1]];
      for (const [x, y, r, cyp] of front) drawTree(g, { x, y, r: cyp ? r * .6 : r, cyp: !!cyp, seed: Math.round(x + y) });
      for (let i = 0; i < 16; i++) { const x = lerp(260, 1660, R()), y = GROUND + 160 + R() * 1100; if (x > 640 && x < 1280 && y < GROUND + 260) continue;
        const bu = P2(q => { for (let k = 0; k < 4; k++) { const cx = x - 26 + k * 17, cy = y - 16 - (k % 2) * 10; q.moveTo(cx + 18, cy); q.arc(cx, cy, 18, 0, TAU); } });
        paint(g, bu, VERDI, VERDI_D, 6, 2.2); for (let k = 0; k < 3; k++) { const fx = x - 20 + R() * 46, fy = y - 30 + R() * 22, c = [WHITE, VERM_L, ROSE][k]; g.fillStyle = c; for (let j = 0; j < 5; j++) { const a = j * 1.2566; g.beginPath(); g.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 2.6, 0, TAU); g.fill(); } }
        triad(g, x, y - 26, 2.2, .85, R() * TAU); } }
  }
  if (S.build === 'devlok') { for (const [x, s] of [[500, 1], [1420, 1.05], [960, .7]]) pavilion(g, x, GROUND - 60, s, '#f4ecdc', ROSE, true); }
  if (S.build === 'cosmic') { const lo = P2(q => { for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = 960 + Math.cos(a) * 160, y = -300 + Math.sin(a) * 160; q.moveTo(960, -300); q.quadraticCurveTo(960 + Math.cos(a - .2) * 200, -300 + Math.sin(a - .2) * 200, x, y); q.quadraticCurveTo(960 + Math.cos(a + .2) * 200, -300 + Math.sin(a + .2) * 200, 960, -300); } });
    leaf(g, lo, [800, -460, 320, 320], { lw: 2, squares: false }); const c = P2(q => q.arc(960, -300, 40, 0, TAU)); g.fillStyle = VERM; g.fill(c); ink(g, c, 2.4); pearls(g, 960, -300, 50, 24, 2.2, .9); GP.push([960, -300, 220, 1.2]); }
  return GP;
}
// a scene's world as a big pre-painted canvas and its gold mask
const CACHE = new Map();
export function sceneWorld(bg, tod, seed) {
  const key = `${bg}|${tod}|${seed}`; if (CACHE.has(key)) { const v = CACHE.get(key); CACHE.delete(key); CACHE.set(key, v); return v; }
  const [x0, y0, x1, y1] = WR, c = cnv((x1 - x0) * SC, (y1 - y0) * SC), g = c.getContext('2d'), m = cnv((x1 - x0) * MKS, (y1 - y0) * MKS), mg = m.getContext('2d');
  g.setTransform(SC, 0, 0, SC, -x0 * SC, -y0 * SC);   const keep = [GL.MK, GL.PRE]; GL.MK = mg; GL.PRE = new DOMMatrix().scale(MKS / SC); const gp = paintWorld(g, bg, tod, seed); [GL.MK, GL.PRE] = keep;
  const v = { c, m, gp, dim: (SKY6[tod] || SKY6.day).dim || 0 }; CACHE.set(key, v);
  while (CACHE.size > 2) CACHE.delete(CACHE.keys().next().value);
  return v;
}
