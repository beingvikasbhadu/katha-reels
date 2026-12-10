// v5 painted world (Gilded Illumination): one miniature landscape per background, drawn in world units under the camera.
// Picture grammar: a granular ultramarine (or gold) ground with gold stars and scalloped white-lead clouds, clusters of stepped,
// leaning rock spires on the horizon, two ranges of rolling hills sprinkled with white-lead flowers, round trees with gold fruit,
// little pavilions; distance by size, overlap and paler pigment, never by haze. Every shape: flat fill, darker rim band inside,
// white-lead stroke on the lit (left) edge, firm ink outline. Gold is drawn twice: dark into the picture, lit into the glint mask.
import { canvas } from '../carve.js';
import { mulberry } from '../lib.js';
import { PIG, leaf, pigmentGround } from './paint.js';

export const GROUND = 905;
const X0 = -1400, X1 = 3300;   // the world is painted well past the stage, for wide shots and the closing pull-back
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[(n >> 16) * k, ((n >> 8) & 255) * k, (n & 255) * k].map(v => Math.min(255, v) | 0)})`; };

// one landscape per background (the story writer's backgrounds): hills, spires, trees, pavilions, water, ground
const L = (o) => ({ hills: ['#4f9a6e', '#3b825a'], fg: '#3f8f5a', spires: 3, spireCol: ['#9a8fb0', '#d4a0a0', '#c9c3d9', '#5aa08c'], trees: 4, cyp: 1, pav: 0, ...o });
export const LAND = {
  palace: L({ pav: 3, pavCol: '#d97a8a', trees: 3 }), court: L({ pav: 3, pavCol: '#d97a8a', trees: 2 }), city: L({ pav: 5, pavCol: '#d97a8a', trees: 2, spires: 2 }),
  gate: L({ pav: 4, pavCol: '#c8321f', trees: 2 }), village: L({ trees: 6, spires: 2 }), ashram: L({ trees: 6, spires: 3, cyp: 2 }),
  forest: L({ hills: ['#3f8a5e', '#2f6f4c'], fg: '#2f7048', trees: 12, cyp: 4, spires: 2 }), river: L({ river: 1, trees: 5 }),
  ocean: L({ sea: 1, hills: null, spires: 0, trees: 0, cyp: 0, fg: '#d9c08a' }), mountain: L({ spires: 7, big: 1, trees: 3 }),
  kailash: L({ spires: 6, big: 1, snow: 1, spireCol: ['#eef0f6', '#c9d3e6', '#dfe2ee', '#b8c4dc'], hills: ['#cfd6e6', '#b4c0d8'], fg: '#e8e8f0', trees: 0, cyp: 0 }),
  cave: L({ spires: 7, big: 1, spireCol: ['#8a7f9e', '#a08890', '#7a7090', '#9a8fb0'], hills: ['#8a7a6a', '#6e6052'], fg: '#7a6a5a', trees: 1, cyp: 0 }),
  battlefield: L({ hills: ['#b08a52', '#8f6a3c'], fg: '#9a6e3e', trees: 1, cyp: 0, spires: 2 }),
  yamlok: L({ hills: ['#3e3456', '#2e2644'], fg: '#2a2238', spires: 5, spireCol: ['#5a4a6a', '#6a4050', '#4a3e5e', '#58506a'], trees: 0, cyp: 0 }),
  devlok: L({ clouds: 1, hills: null, spires: 0, trees: 0, cyp: 0, pav: 3, pavGold: 1, fg: '#dfe3ee' }), lanka: L({ hills: ['#c9a060', '#b08848'], fg: '#d4b070', spires: 3, pav: 4, pavGold: 1, trees: 2 }),
  cosmic: L({ clouds: 1, hills: null, spires: 0, trees: 0, cyp: 0, fg: '#dfe3ee' }), night: L({ trees: 5 }), plain: L({ trees: 4, spires: 3 })
};
// sky grounds per time of day: [ground dark, grain light, stars, horizon band]
const SKYG = {
  day: ['#22379a', '#3a54b8', 60, null], dawn: ['#22379a', '#3a54b8', 50, '#d98a4a'], sunset: ['#1c2c80', '#30449e', 60, '#c8321f'],
  night: ['#141f58', '#24348a', 90, null], storm: ['#3e4270', '#575b8a', 0, null], divine: null, blood: ['#4e1410', '#6e2418', 40, '#8a2418']
};
export const SUN = { dawn: ['sun', 1240, 380, .8], day: ['sun', 1300, 120, .75], sunset: ['sun', 1220, 470, 1], night: ['moon', 1280, 150, .8], storm: null, divine: ['sun', 960, 120, .95], blood: ['sun', 1220, 330, 1] };

// —— pattern tiles (world units, drawn under the camera) ——
const PAT = {};
function flowers(base) {   // white-lead triads and a few coloured dots, for meadows and hills
  if (PAT[base]) return PAT[base];
  const S = 120, [c, g] = canvas(S, S), r = mulberry(base.length * 13 + 5);
  for (let k = 0; k < 6; k++) { const x = r() * S, y = r() * S, col = k < 4 ? 'rgba(246,236,214,.9)' : ['#e88a9a', '#f2d06a', '#c8321f'][k % 3];
    for (let j = 0; j < 3; j++) { g.fillStyle = col; g.beginPath(); g.arc(x + 3.2 * Math.cos(j * 2.1 + k), y + 3.2 * Math.sin(j * 2.1 + k), 1.9, 0, 7); g.fill(); } }
  return (PAT[base] = c);
}
const pat = (g, c, s = 1) => { const p = g.createPattern(c, 'repeat'); if (s !== 1) p.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0])); return p; };

// paint one closed path with the house rules: fill, rim band, white-lead edge, ink
let GMc = null;   // the glint mask of the frame being painted: every opaque shape erases the gold behind it there
function occlude(g, path) { if (!GMc) return; GMc.save(); GMc.setTransform(g.getTransform()); GMc.globalCompositeOperation = 'destination-out'; GMc.fill(path); GMc.restore(); }
function painted(g, path, col, o = {}) {
  occlude(g, path); g.save(); g.fillStyle = col; g.fill(path);
  if (o.pattern) { g.fillStyle = o.pattern; g.fill(path); }
  g.clip(path);
  g.strokeStyle = o.rim || 'rgba(40,14,8,.3)'; g.lineWidth = o.rimW || 14; g.stroke(path);
  if (o.hi !== false) { g.translate(o.hx ?? 3.5, o.hy ?? 4.5); g.strokeStyle = 'rgba(252,244,222,.55)'; g.lineWidth = 2.6; g.stroke(o.hiPath || path); }
  g.restore();
  g.strokeStyle = PIG.ink; g.lineWidth = o.ink || 3.4; g.lineJoin = 'round'; g.stroke(path);
}
// a stepped, leaning spire: stair-steps on both flanks, narrowing to a leaning apex
function spirePath(x, base, h, w, lean, r) {
  const n = 4 + Math.floor(r() * 3), P = new Path2D(), Lf = [], Rt = [];
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, y0 = base - h * u0, y1 = base - h * u1, c0 = x + lean * u0 * u0, c1 = x + lean * u1 * u1;
    const h0 = w / 2 * (1 - u0 * .9), h1 = w / 2 * (1 - u1 * .9), ys = y0 - (y0 - y1) * (.55 + .2 * r());
    Lf.push([c0 - h0, y0], [c0 - h0 + w * .02 * r(), ys], [c1 - h1, ys]);
    Rt.push([c0 + h0, y0], [c0 + h0 - w * .02 * r(), ys + (y0 - y1) * .12], [c1 + h1, ys + (y0 - y1) * .12]);
  }
  const apex = [x + lean, base - h];
  P.moveTo(...Lf[0]); for (const p of Lf) P.lineTo(...p); P.lineTo(...apex); for (let i = Rt.length - 1; i >= 0; i--) P.lineTo(...Rt[i]); P.closePath();
  const hi = new Path2D(); hi.moveTo(...Lf[0]); for (const p of Lf) hi.lineTo(...p); hi.lineTo(...apex);
  return [P, hi];
}
function spireCluster(g, x, base, h, cols, r, dir) {
  const parts = [[x - h * .3 * dir, h * .58, -1], [x + h * .32 * dir, h * .5, 1], [x + h * .55 * dir, h * .32, 1], [x, h, 0]];
  parts.forEach(([px, ph, side], i) => {
    const col = cols[(i + Math.floor(r() * 4)) % cols.length], [P, hi] = spirePath(px, base + 6, ph, ph * (.34 + .08 * r()), ph * (.14 + .1 * r()) * (side || dir), r);
    painted(g, P, col, { hiPath: hi, rimW: 12 });
    g.fillStyle = 'rgba(246,236,214,.85)';   // white-lead triads on a few ledges
    for (let k = 0; k < 2; k++) { const yy = base - ph * (.25 + .4 * r()), xx = px + (r() - .5) * ph * .12; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(xx + 3 * Math.cos(j * 2.1), yy + 3 * Math.sin(j * 2.1), 1.8, 0, 7); g.fill(); } }
  });
}
// rolling hills: lobed tops, each range a flat pigment with flowers
const hillY = (k, x) => { const b = k ? GROUND - 70 : GROUND - 150; return b - (k ? 38 : 60) * Math.pow(Math.abs(Math.sin(x / (k ? 260 : 340) + k * 1.7)), .7) - 14 * Math.sin(x / 97 + k); };
function hills(g, k, col) {
  const P = new Path2D(); P.moveTo(X0, GROUND + 400); for (let x = X0; x <= X1; x += 24) P.lineTo(x, hillY(k, x)); P.lineTo(X1, GROUND + 400); P.closePath();
  const top = new Path2D(); top.moveTo(X0, hillY(k, X0)); for (let x = X0; x <= X1; x += 24) top.lineTo(x, hillY(k, x));
  painted(g, P, col, { pattern: pat(g, flowers(col)), hiPath: top, rimW: 16, hx: 0, hy: 5 });
}
function tree(g, gm, x, y, s, r, kind) {
  if (kind === 'cyp') {
    const P = new Path2D(); P.moveTo(x, y - 190 * s); P.bezierCurveTo(x + 34 * s, y - 120 * s, x + 30 * s, y - 30 * s, x, y); P.bezierCurveTo(x - 30 * s, y - 30 * s, x - 34 * s, y - 120 * s, x, y - 190 * s);
    painted(g, P, '#2c6a4a', { rimW: 8 }); return;
  }
  const tk = new Path2D(); tk.rect(x - 7 * s, y - 70 * s, 14 * s, 72 * s); painted(g, tk, '#7a4a2a', { rimW: 4, hi: false, ink: 2.6 });
  const C = new Path2D(); for (const [dx, dy, rr] of [[-26, -92, 34], [24, -96, 36], [0, -124, 40]]) { C.moveTo(x + dx * s + rr * s, y + dy * s); C.arc(x + dx * s, y + dy * s, rr * s, 0, 7); }
  painted(g, C, ['#3f8f6a', '#4a9a5e', '#3a8a74'][Math.floor(r() * 3)], { rimW: 10 });
  g.fillStyle = 'rgba(246,236,214,.85)';
  for (let k = 0; k < 4; k++) { const xx = x + (r() - .5) * 60 * s, yy = y - (92 + r() * 40) * s; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(xx + 3 * Math.cos(j * 2.1), yy + 3 * Math.sin(j * 2.1), 1.7, 0, 7); g.fill(); } }
  const fr = new Path2D(); for (let k = 0; k < 6; k++) { const xx = x + (r() - .5) * 70 * s, yy = y - (88 + r() * 50) * s; fr.moveTo(xx + 5 * s, yy); fr.arc(xx, yy, 5 * s, 0, 7); }
  gold(g, gm, fr, 1.4);
}
function pavilion(g, gm, x, y, s, col, isGold) {   // a little chhatri: white walls, an arched door, a dome with a gold finial
  const w = 70 * s, h = 80 * s;
  const B = new Path2D(); B.rect(x - w / 2, y - h, w, h); painted(g, B, '#efe6d2', { rimW: 6 });
  const D = new Path2D(); D.moveTo(x - 12 * s, y); D.lineTo(x - 12 * s, y - 34 * s); D.arc(x, y - 34 * s, 12 * s, Math.PI, 0); D.lineTo(x + 12 * s, y); D.closePath(); occlude(g, D); g.fillStyle = PIG.ink; g.fill(D);
  const R = new Path2D(); R.rect(x - w / 2 - 8 * s, y - h - 10 * s, w + 16 * s, 12 * s); painted(g, R, PIG.verm, { rimW: 3, hi: false, ink: 2.4 });
  const dome = new Path2D(); dome.moveTo(x - w / 2 + 4 * s, y - h - 10 * s); dome.bezierCurveTo(x - w / 2, y - h - 60 * s, x - 6 * s, y - h - 62 * s, x, y - h - 82 * s);
  dome.bezierCurveTo(x + 6 * s, y - h - 62 * s, x + w / 2, y - h - 60 * s, x + w / 2 - 4 * s, y - h - 10 * s); dome.closePath();
  if (isGold) gold(g, gm, dome, 2.6); else painted(g, dome, col, { rimW: 8 });
  const fin = new Path2D(); fin.arc(x, y - h - 88 * s, 6 * s, 0, 7); gold(g, gm, fin, 1.6);
}
// gold leaf: dark into the picture, lit into the mask (the player lights the mask with bands of light)
let LP = null;
function gold(g, gm, path, lw = 2) {
  if (!LP) LP = { d: pat(g, leaf(14, false)), l: pat(gm, leaf(14, true)) };
  g.fillStyle = LP.d; g.fill(path); g.strokeStyle = PIG.ink; g.lineWidth = lw; g.stroke(path);
  if (gm) { gm.save(); gm.setTransform(g.getTransform()); gm.fillStyle = LP.l; gm.fill(path); gm.restore(); }
}
function star8(x, y, r) { const P = new Path2D(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? r * .42 : r; P[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } P.closePath(); return P; }
function cloud(g, x, y, s, dark) {
  const P = new Path2D(); P.moveTo(x - 130 * s, y + 18 * s);
  for (let k = 0; k < 7; k++) { const cx = x - 112 * s + k * 37 * s, rr = (19 + 9 * Math.sin(k * 2.3)) * s; P.arc(cx, y - (k % 2 ? 9 : 0) * s, rr, Math.PI, 0); }
  P.lineTo(x + 130 * s, y + 18 * s); P.closePath();
  painted(g, P, dark ? '#7a7898' : '#f2ecde', { rim: dark ? 'rgba(20,16,40,.3)' : 'rgba(60,80,160,.28)', rimW: 12 });
  g.strokeStyle = dark ? 'rgba(220,220,240,.5)' : 'rgba(90,110,180,.55)'; g.lineWidth = 1.6;
  for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x - 80 * s + k * 40 * s, y + 4 * s, 6 * s, 0, 7); g.stroke(); }
}
function sun(g, gm, x, y, s, t) {
  const rays = new Path2D();
  for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16 + t * .02, long = k % 2 === 0, r0 = 100 * s, r1 = (long ? 210 : 160) * s, w = (long ? .05 : .035);
    rays.moveTo(x + Math.cos(a - w) * r0, y + Math.sin(a - w) * r0); rays.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); rays.lineTo(x + Math.cos(a + w) * r0, y + Math.sin(a + w) * r0); rays.closePath(); }
  gold(g, gm, rays, 1.6);
  const D = new Path2D(); D.arc(x, y, 104 * s, 0, 7); gold(g, gm, D, 3.4);
  g.fillStyle = 'rgba(90,50,8,.55)'; for (let k = 0; k < 28; k++) { const a = k * Math.PI / 14; g.beginPath(); g.arc(x + Math.cos(a) * 90 * s, y + Math.sin(a) * 90 * s, 2.4 * s, 0, 7); g.fill(); }   // punched ring
}
function moon(g, x, y, s) {
  const D = new Path2D(); D.arc(x, y, 72 * s, 0, 7); painted(g, D, '#f2ecde', { rim: 'rgba(60,80,160,.3)', rimW: 12 });
  g.save(); g.clip(D); g.fillStyle = 'rgba(20,31,88,.85)'; g.beginPath(); g.arc(x + 34 * s, y - 18 * s, 66 * s, 0, 7); g.fill(); g.restore();
  g.strokeStyle = PIG.ink; g.lineWidth = 3; g.stroke(D);
}

// —— the whole world for one scene ——
const R0 = mulberry(1);
const STARS = Array.from({ length: 140 }, () => [X0 + R0() * (X1 - X0), -1600 + R0() * 2200, 5 + R0() * 8, R0() * 6, R0()]);
const CLOUDS = [[260, -200, 1.1], [820, -470, .9], [1480, -150, 1.2], [1180, -640, .8], [560, 60, .7], [1720, 140, .8], [120, -560, .9], [-360, -260, 1], [2260, -300, 1]];
export function world(g, gm, Cm, bg, tod, t) {
  const S = LAND[bg] || LAND.plain, K = SKYG[tod] === undefined ? SKYG.day : SKYG[tod], r = mulberry(bg.length * 31 + 7);
  GMc = gm; g.save(); g.setTransform(...Cm);
  // sky ground
  if (!K) {   // divine: a gold ground with a punched diaper, dark until the light crosses it
    const P = new Path2D(); P.rect(X0, -3200, X1 - X0, GROUND + 3300); gold(g, gm, P, 0);
    g.fillStyle = 'rgba(60,30,6,.22)'; g.fill(P);
    g.fillStyle = 'rgba(90,50,8,.55)'; for (let y = -1700, row = 0; y < GROUND; y += 40, row++) for (let x = -200 + (row % 2 ? 20 : 0); x < 2120; x += 40) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
  } else {
    g.fillStyle = pat(g, pigmentGround(K[0], K[1]), 1.2); g.fillRect(X0, -3200, X1 - X0, GROUND + 3300);
    if (K[3]) { g.fillStyle = pat(g, pigmentGround(K[3], shade(K[3], 1.25)), 1.2); g.fillRect(X0, GROUND - 330, X1 - X0, 200);
      g.strokeStyle = 'rgba(42,26,16,.6)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X0, GROUND - 330); g.lineTo(X1, GROUND - 330); g.stroke(); }
    const n = K[2]; for (let i = 0; i < Math.min(n, STARS.length); i++) {
      const [x, y, rr, ph, kind] = STARS[i]; if (y > GROUND - 260) continue; const tw = 1 + .12 * Math.sin(t * 2 + ph);
      if (kind < .55) gold(g, gm, star8(x, y, rr * tw), 1.3);
      else { g.fillStyle = 'rgba(246,236,214,.9)'; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + 3.4 * Math.cos(j * 2.1), y + 3.4 * Math.sin(j * 2.1), 1.9, 0, 7); g.fill(); } }
    }
  }
  const sn = SUN[tod]; if (sn && !(S.clouds && tod === 'divine')) { if (sn[0] === 'sun') sun(g, gm, sn[1], sn[2], sn[3], t); else moon(g, sn[1], sn[2], sn[3]); }
  for (const [x, y, s] of CLOUDS) cloud(g, x + 14 * Math.sin(t * .12 + x), y, s, tod === 'storm');
  // horizon: spires (the big one in the middle for mountains), sea, or a cloud bank
  if (S.sea) {
    const P = new Path2D(); P.rect(X0, GROUND - 260, X1 - X0, 420); painted(g, P, '#2c56a8', { rimW: 0, hi: false });
    g.strokeStyle = 'rgba(246,236,214,.8)'; g.lineWidth = 2.4;
    for (let y = GROUND - 240, row = 0; y < GROUND + 40; y += 26, row++) for (let x = X0 + (row % 2) * 24; x < X1; x += 48) { g.beginPath(); g.arc(x, y, 14, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  }
  if (S.spires) {
    const xs = []; for (let i = 0; i < S.spires; i++) xs.push(-260 + (2440 / Math.max(1, S.spires - 1)) * i + (r() - .5) * 160);
    if (S.big) xs.splice(Math.floor(xs.length / 2), 0, 960);
    xs.forEach((x, i) => { const big = S.big && x === 960, h = big ? 720 : 260 + r() * 240; spireCluster(g, x, GROUND - 120, h, S.spireCol, r, r() > .5 ? 1 : -1); });
  }
  if (S.clouds) { for (let i = 0; i < 9; i++) cloud(g, -500 + i * 330, GROUND - 120 + 30 * Math.sin(i * 1.7), 1.5, false); }
  // hills, trees and pavilions on the far range, then the near range
  if (S.hills) {
    hills(g, 0, S.hills[0]);
    const cand = [-200, 140, 420, 700, 1240, 1520, 1800, 2100, 300, 1650, 900, 1050].slice(0, S.trees + S.pav + S.cyp);
    cand.forEach((x, i) => {
      const y = hillY(0, x) + 8;
      if (i < S.pav) pavilion(g, gm, x, y, .9, S.pavCol || PIG.rose, S.pavGold); else if (i < S.pav + S.cyp) tree(g, gm, x, y, .9, r, 'cyp'); else tree(g, gm, x, y, .85 + r() * .3, r);
    });
    if (S.river) {
      const P = new Path2D(); P.moveTo(X0, GROUND - 92); for (let x = X0; x <= X1; x += 30) P.lineTo(x, GROUND - 96 + 8 * Math.sin(x / 120));
      for (let x = X1; x >= X0; x -= 30) P.lineTo(x, GROUND - 40 + 8 * Math.sin(x / 140 + 1)); P.closePath();
      painted(g, P, '#3d62b8', { rimW: 8 }); g.strokeStyle = 'rgba(246,236,214,.85)'; g.lineWidth = 2;
      for (let x = X0; x < X1; x += 46) { const y = GROUND - 66 + 6 * Math.sin(x / 130); g.beginPath(); g.arc(x, y, 10, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
    } else hills(g, 1, S.hills[1]);
  }
  // the ground the figures stand on
  const F = new Path2D(); const gy = x => GROUND + 6 * Math.sin(x / 230) + 4 * Math.sin(x / 83 + 1);
  F.moveTo(X0, GROUND + 1700); for (let x = X0; x <= X1; x += 24) F.lineTo(x, gy(x)); F.lineTo(X1, GROUND + 1700); F.closePath();
  const top = new Path2D(); top.moveTo(X0, gy(X0)); for (let x = X0; x <= X1; x += 24) top.lineTo(x, gy(x));
  painted(g, F, S.fg, { pattern: S.sea || S.snow || S.clouds ? null : pat(g, flowers(S.fg), 1.3), hiPath: top, rimW: 18, hx: 0, hy: 6 });
  if (S.clouds) for (let i = 0; i < 8; i++) cloud(g, -300 + i * 340, GROUND + 60 + 20 * Math.sin(i), 1.3, false);
  g.restore(); GMc = null;
}

// —— the patterned border around the frame (screen space): gold fillets, alternating vermilion / ultramarine panels with a white zigzag ——
export function border(g, gm, W, H) {
  const f = 7, b = 26, i0 = f, i1 = f + b, BW = f * 2 + b;
  if (!LP) LP = { d: pat(g, leaf(14, false)), l: pat(gm, leaf(14, true)) };
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const ring = (a, c) => { const P = new Path2D(); P.rect(a, a, W - 2 * a, H - 2 * a); P.rect(c, c, W - 2 * c, H - 2 * c); return P; };
  for (const P of [ring(0, f), ring(i1, BW)]) { g.fillStyle = LP.d; g.fill(P, 'evenodd'); gm.save(); gm.setTransform(1, 0, 0, 1, 0, 0); gm.fillStyle = LP.l; gm.fill(P, 'evenodd'); gm.restore(); }
  // panels
  const panel = (x, y, w, h, k) => { g.fillStyle = k % 2 ? PIG.verm : PIG.ultra; g.fillRect(x, y, w, h); };
  const L = 96;
  let k = 0; for (let x = i1; x < W - i1; x += L, k++) { panel(x, i0, Math.min(L, W - i1 - x), b, k); panel(x, H - i1, Math.min(L, W - i1 - x), b, k + 1); }
  k = 0; for (let y = i1; y < H - i1; y += L, k++) { panel(i0, y, b, Math.min(L, H - i1 - y), k + 1); panel(W - i1, y, b, Math.min(L, H - i1 - y), k); }
  g.strokeStyle = 'rgba(246,236,214,.9)'; g.lineWidth = 2;
  const zig = (x0, y0, x1, y1, horiz) => { g.beginPath(); const n = Math.floor((horiz ? x1 - x0 : y1 - y0) / 10); for (let j = 0; j <= n; j++) { const u = j * 10, o = j % 2 ? -6 : 6; if (horiz) g.lineTo(x0 + u, y0 + o); else g.lineTo(x0 + o, y0 + u); } g.stroke(); };
  zig(i1, i0 + b / 2, W - i1, 0, true); zig(i1, H - i1 + b / 2, W - i1, 0, true); zig(i0 + b / 2, i1, 0, H - i1, false); zig(W - i1 + b / 2, i1, 0, H - i1, false);
  // corner blocks
  for (const [x, y] of [[0, 0], [W - BW, 0], [0, H - BW], [W - BW, H - BW]]) {
    const P = new Path2D(); P.rect(x, y, BW, BW); g.fillStyle = LP.d; g.fill(P); gm.save(); gm.setTransform(1, 0, 0, 1, 0, 0); gm.fillStyle = LP.l; gm.fill(P); gm.restore();
    g.fillStyle = PIG.verm; g.beginPath(); g.arc(x + BW / 2, y + BW / 2, 11, 0, 7); g.fill(); g.strokeStyle = PIG.ink; g.lineWidth = 2; g.stroke();
    g.fillStyle = PIG.white; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + BW / 2 + 14 * Math.cos(j * Math.PI / 2 + .785), y + BW / 2 + 14 * Math.sin(j * Math.PI / 2 + .785), 2.4, 0, 7); g.fill(); }
  }
  g.strokeStyle = PIG.ink; g.lineWidth = 2.4;
  for (const a of [1, f, i1, BW - 1]) g.strokeRect(a, a, W - 2 * a, H - 2 * a);
  g.restore();
  return BW;
}
