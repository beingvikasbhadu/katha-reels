// Puppet library for the automatic v3 reels: any character the story writer can describe (rig.py PRESETS or a custom
// {body, skin, head, dhoti, top, saree, blouse, beard, mustache, jewelry, item_l, item_r, item_ul, item_ur, halo, tilak, arms, heads, tail, armor, quiver, broad, young, hair, blindfold, third_eye, snake, fangs, feather})
// becomes a jointed, carved, dyed hide puppet: head, torso, two IK arms with hands, dhoti + legs or a long robe / saree, held items, halo.
// All built facing right; local units = world px at camera 1×; origin = waist pivot; rotation 0 = hanging down, positive = clockwise.
import { piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, cloud, beads, beadLine, plum, lattice, coin, meander, scalesOpen, cutTaper, flameTongue, rivet, DYE, MODE } from '../carve.js';
import { item, HOLD } from './items.js';

export const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
export const T = (x, y) => [1, 0, 0, 1, x, y];
export const R = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; };
export const S = (kx, ky = kx) => [kx, 0, 0, ky, 0, 0];
export const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
const setM = (g, M) => g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
const dp = (g, M, pc) => { if (pc) { setM(g, M); drawPiece(g, pc); } };

const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const SKIN = { fair: [214, 158, 104], wheat: [204, 140, 84], brown: [184, 118, 68], dark: [140, 88, 54], blue: [74, 122, 196], lightblue: [112, 164, 214], shiva: [148, 176, 204],
  yama: [62, 92, 128], green: [86, 130, 84], purple: [110, 70, 124], red: [176, 70, 56], gold: [232, 176, 80], orange: [210, 112, 50], grey: [124, 122, 126] };
const CLOTH = { black: '#3a2626', blue: '#2a5690', brown: '#6b3a1c', cream: '#e6d2a0', gold: '#c98a26', green: '#236e3a', grey: '#7a7470', maroon: '#7e1a14', orange: '#d9541c',
  pink: '#cc5c78', purple: '#6a3a7a', red: '#b8211a', saffron: '#d65a12', teal: '#22647e', tiger: '#d9861c', white: '#ece0c2', yellow: '#dc9d1e',
  orpiment: '#e3b94a' };   // orpiment: v5's matte yellow (gold-dyed clothes stay pigment, gold leaf is kept for ornaments)
const VERM = '#b8211a', GOLD = DYE.gold, INK = DYE.ink;
const dark = (h, k = .78) => { const n = parseInt(h.slice(1), 16); return hex([(n >> 16) * k, ((n >> 8) & 255) * k, (n & 255) * k]); };

// —— body plans ——  STAND = waist height above the sole; legs or a long garment
const BODY = {
  man: { k: 1, legs: true, face: 'm', hk: 1.2, broad: 1 },
  elder: { k: .98, legs: false, face: 'm', hk: 1.2, broad: 1.05 },
  boy: { k: .72, legs: true, face: 'c', hk: 1.25, broad: .95 },
  woman: { k: .93, legs: false, face: 'f', hk: 1.16, broad: .9, skirt: true },
  girl: { k: .72, legs: false, face: 'c', hk: 1.25, broad: .9, skirt: true },
  monkey: { k: .98, legs: true, face: 'monkey', hk: 1.22, broad: 1.05 },
  demon: { k: 1.2, legs: true, face: 'demon', hk: 1.25, broad: 1.2 }
};
export const STAND = 206;                       // every body plan stands with its waist 206 units above the sole (× its scale k)
const TH = 84, SH = 92;

// ================= faces =================
const PROFILE = {
  m: [[8, -82], [15, -74], [18, -64], [19, -55], [22, -49], [29, -40], [25, -36], [24, -32], [26, -28], [22, -24], [22, -19], [18, -11], [12, -4], [2, -1], [-8, -6], [-14, -24], [-16, -46], [-12, -66], [-4, -80]],
  f: [[8, -80], [14, -72], [17, -62], [17, -55], [20, -49], [25, -41], [22, -37], [22, -33], [23, -29], [20, -26], [20, -21], [16, -13], [10, -6], [0, -3], [-8, -8], [-13, -24], [-15, -46], [-11, -66], [-4, -78]],
  c: [[6, -80], [14, -72], [18, -62], [18, -54], [21, -48], [25, -41], [22, -37], [22, -33], [23, -29], [19, -24], [18, -17], [14, -9], [8, -4], [-2, -2], [-10, -8], [-16, -26], [-17, -48], [-12, -68], [-4, -80]],
  demon: [[8, -84], [17, -76], [21, -66], [22, -58], [27, -52], [36, -42], [30, -36], [28, -32], [32, -27], [28, -22], [30, -16], [24, -8], [14, -2], [0, 0], [-10, -6], [-16, -26], [-18, -48], [-14, -70], [-4, -82]],
  monkey: [[6, -82], [14, -72], [16, -60], [22, -52], [32, -46], [38, -38], [38, -30], [30, -24], [34, -18], [28, -10], [16, -4], [2, -1], [-8, -6], [-14, -24], [-16, -46], [-12, -66], [-4, -80]]
};
const EYE = { m: [15, -47], f: [13, -47], c: [14, -48], demon: [17, -50], monkey: [16, -54] };

function drawFace(g, S, B) {
  const kind = B.face, P = PROFILE[kind], [ex, ey] = EYE[kind];
  const skin = S.skinCol, face = q => smooth(q, P);
  fill(g, skin, face);
  within(g, face, () => {
    if (S.blindfold) { const b = q => q.rect(-20, ey - 7, 60, 14); fill(g, CLOTH[S.saree] || '#6a3a7a', b); }
    else {
      cut(g, q => { q.moveTo(ex - 6, ey); q.quadraticCurveTo(ex, ey - 4.5, ex + 6.5, ey); q.quadraticCurveTo(ex, ey + 3.5, ex - 6, ey); });   // carved eye slit
    }
    if (kind === 'monkey') { cutLine(g, 1.4, q => { q.moveTo(36, -30); q.quadraticCurveTo(26, -26, 18, -30); }); for (let k = 0; k < 3; k++) cutLine(g, 1, q => { q.moveTo(-6 + k * 4, -70); q.lineTo(-10 + k * 4, -60); }); }
    else cutLine(g, 1.2, q => { q.moveTo(P[8][0] - 1, P[8][1] + 1); q.lineTo(P[8][0] - 7, P[8][1] + 1.5); });   // mouth
    if (S.tilak === '3') for (let k = 0; k < 3; k++) cutLine(g, 1.3, q => { q.moveTo(4, -73 + k * 4); q.lineTo(16, -72 + k * 4); });
    if (S.third_eye) { cut(g, q => q.ellipse(14, -66, 2.2, 5, .15, 0, 7)); }
  });
  if (!S.blindfold) { g.beginPath(); g.arc(ex + 1, ey - .3, 1.9, 0, 7); g.fillStyle = INK; g.fill(); }
  const brow = kind === 'demon' || S.fierce ? 3 : kind === 'f' ? 1.2 : 1.8;
  ink(g, brow, q => { q.moveTo(ex - 8, ey - 8); q.quadraticCurveTo(ex - 1, ey - 13 - (kind === 'demon' ? 3 : 0), ex + 7, ey - 8); });
  if (kind === 'f') ink(g, 1, q => { q.moveTo(ex + 6, ey); q.lineTo(ex + 9, ey - 2); });   // lash flick
  if (S.tilak === 'u') { ink(g, 1.4, q => { q.moveTo(13, -70); q.quadraticCurveTo(16, -62, 19, -70); }, VERM); ink(g, 1.2, q => { q.moveTo(16, -64); q.lineTo(16, -58); }, VERM); }
  if (S.tilak === 'flame') fill(g, VERM, q => { q.save(); q.translate(16, -60); flameTongue(q, 14, 6, 1); q.restore(); });
  if (kind === 'f' || kind === 'c' && S.body === 'girl') { fill(g, VERM, q => q.arc(17, -58, 1.8, 0, 7)); if (S.jewelry !== 'none') { const nr = q => q.arc(24, -36, 3, 0, 7); ink(g, 1, nr, GOLD); } }
  ink(g, kind === 'f' ? 1.8 : 2.2, face);
  // ear + ear ring
  ink(g, 1.4, q => { q.moveTo(-4, -50); q.bezierCurveTo(-11, -51, -11, -38, -4, -38); });
  if (S.jewelry && S.jewelry !== 'none') { const big = S.jewelry === 'royal', r = big ? 6 : 4.2; const ring = q => q.arc(-6, -30, r, 0, 7); fill(g, GOLD, ring); cut(g, q => q.arc(-6, -30, r * .5, 0, 7)); ink(g, 1, ring); }
  // beard / moustache / fangs
  if (S.beard && S.beard !== 'none') {
    const white = S.beard === 'white', bc = white ? '#d8cdb4' : INK;
    const beard = q => smooth(q, [[P[8][0] - 1, P[8][1] + 3], [P[10][0], P[10][1] + 4], [16, 2], [12, 24], [2, 34], [-6, 16], [-10, -8], [-8, -22], [4, -26]]);
    fill(g, bc, beard); within(g, beard, () => { for (let k = 0; k < 5; k++) cutTaper(g, [[14 - k * 3.4, -20], [12 - k * 3.6, -2], [8 - k * 3.2, 16], [4 - k * 2.4, 28]], white ? 1.6 : 2.2); });
    if (white) ink(g, 1.6, beard);
  }
  if (S.mustache || (S.beard && S.beard !== 'none')) { const mc = S.beard === 'white' ? '#b8ab90' : '#2a160c'; ink(g, 2.4, q => { q.moveTo(P[7][0] + 1, P[7][1] + 2); q.quadraticCurveTo(14, P[7][1] + 5, 6, P[7][1] - 1); q.quadraticCurveTo(2, P[7][1] - 4, 4, P[7][1] - 8); }, mc); }
  if (S.fangs || kind === 'demon') { fill(g, '#efe2c2', q => poly(q, [[P[8][0] - 4, P[8][1] + 1], [P[8][0] - 1, P[8][1] + 10], [P[8][0] - 8, P[8][1] + 2]])); ink(g, .9, q => poly(q, [[P[8][0] - 4, P[8][1] + 1], [P[8][0] - 1, P[8][1] + 10], [P[8][0] - 8, P[8][1] + 2]])); }
}

// ================= headgear and hair =================
function hairBack(g, S, long) {   // hair falling behind the head to the shoulders
  const hc = S.hairCol, h = q => smooth(q, [[2, -84], [-16, -86], [-30, -72], [-34, -48], [-36, -20], [-36, long ? 8 : -4], [-28, long ? 18 : 2], [-20, long ? 10 : -2], [-12, long ? 16 : 0], [-8, -14], [-6, -36], [0, -58], [6, -74]]);
  fill(g, hc, h); within(g, h, () => { for (let k = 0; k < 6; k++) cutLine(g, .9, q => { q.moveTo(-2 - k * 5, -80); q.quadraticCurveTo(-20 - k * 1.5, -50 + k * 2, -18 - k * 2, (long ? 8 : -6) + k); }); });
  if (hc !== INK) ink(g, 1.4, h);
}
const HEAD = {
  mukut(g, S) {
    hairBack(g, S, true);
    const crown = q => smooth(q, [[18, -66], [18, -96], [12, -126], [0, -146], [-16, -146], [-28, -126], [-32, -96], [-32, -62]]);
    fill(g, GOLD, crown);
    within(g, crown, () => { lattice(g, -32, -146, 18, -100, 9, 1.8); const band = q => q.rect(-34, -94, 56, 24); fill(g, VERM, band); for (let x = -26; x < 16; x += 10) coin(g, x, -82, 4); });
    ink(g, 2, crown);
    const top = q => { q.save(); q.translate(-7, -144); flameTongue(q, 26, 14, 1); q.restore(); }; fill(g, VERM, top); ink(g, 1.2, top);
    for (const [x, y] of [[-36, -84], [22, -84]]) { const fl = q => smooth(q, [[x, y - 14], [x + 8 * Math.sign(x + 7), y - 8], [x + 6 * Math.sign(x + 7), y + 6], [x, y + 2]]); fill(g, GOLD, fl); ink(g, 1, fl); }
  },
  krishna(g, S) {
    hairBack(g, S, true);
    const crown = q => smooth(q, [[18, -68], [16, -96], [6, -116], [-12, -120], [-28, -104], [-32, -66]]);
    fill(g, GOLD, crown); within(g, crown, () => { lattice(g, -32, -120, 18, -88, 8, 1.6); const band = q => q.rect(-34, -86, 56, 20); fill(g, VERM, band); for (let x = -26; x < 16; x += 10) coin(g, x, -76, 3.6); }); ink(g, 2, crown);
    // peacock feather leaning back
    g.save(); g.translate(-14, -112); g.rotate(-.5);
    ink(g, 2, q => { q.moveTo(0, 0); q.lineTo(0, -70); }, '#2a4a2a');
    const fe = q => q.ellipse(0, -76, 16, 26, 0, 0, 7); fill(g, '#2f8a5c', fe);
    within(g, fe, () => { fill(g, '#22647e', q => q.ellipse(0, -76, 10, 15, 0, 0, 7)); fill(g, DYE.yellow, q => q.ellipse(0, -74, 5, 7, 0, 0, 7)); cut(g, q => q.ellipse(0, -73, 2.4, 3.6, 0, 0, 7)); for (let k = -3; k <= 3; k++) cutLine(g, .8, q => { q.moveTo(0, -60); q.lineTo(k * 6, -100); }); });
    ink(g, 1.4, fe); g.restore();
  },
  band(g, S) {
    const hc = S.hairCol, cap = q => smooth(q, [[10, -80], [0, -90], [-18, -88], [-32, -72], [-34, -46], [-30, -18], [-20, 0], [-10, -12], [-6, -40], [2, -62]]);
    fill(g, hc, cap); within(g, cap, () => { for (let k = 0; k < 5; k++) cutLine(g, .9, q => { q.moveTo(4 - k * 5, -84); q.quadraticCurveTo(-18 - k, -54, -16 - k * 2, -10); }); });
    const b = q => poly(q, [[-34, -70], [16, -78], [18, -68], [-32, -58]]); fill(g, S.bandCol || VERM, b); within(g, b, () => beadLine(g, -28, -64, 12, -72, 1.4, 6)); ink(g, 1.4, b);
    const knot = q => smooth(q, [[-32, -66], [-48, -60], [-56, -40], [-46, -44], [-40, -56]]); fill(g, S.bandCol || VERM, knot); ink(g, 1.2, knot);
    if (S.feather) { const f = q => { q.save(); q.translate(-20, -86); q.rotate(-.35); q.ellipse(0, -26, 7, 26, 0, 0, 7); q.restore(); }; fill(g, '#d8cdb4', f); ink(g, 1.2, f); }
  },
  jata(g, S) {
    const hc = S.hairCol, white = hc !== INK; if (white) { g.save(); g.translate(0, -78); g.scale(1, .78); g.translate(0, 78); }
    const j = q => smooth(q, [[8, -78], [0, -96], [-6, -118], [-18, -132], [-34, -126], [-38, -106], [-34, -84], [-32, -58], [-30, -36], [-22, -14], [-8, -10], [-6, -36], [-2, -60]]);
    fill(g, hc, j); within(g, j, () => { cloud(g, -22, -112, 9, 1, 1.3); cloud(g, -20, -88, 7, 3, 1.2, -1); for (let k = 0; k < 5; k++) cutLine(g, .9, q => { q.moveTo(-28 + k * 3, -70); q.quadraticCurveTo(-34 + k * 4, -48, -24 + k * 3, -20); }); beadLine(g, -34, -100, 2, -92, 1.7, 5.5); });
    if (white) { within(g, j, () => { for (let k = 0; k < 5; k++) ink(g, 1, q => { q.moveTo(-30 + k * 5, -120); q.quadraticCurveTo(-36 + k * 5, -70, -26 + k * 4, -20); }, '#8a7a60'); }); ink(g, 1.8, j); g.restore(); }
  },
  shiva(g, S) {
    HEAD.jata(g, { ...S, hairCol: '#3a2c2a' });
    const moon = q => { q.arc(-4, -118, 13, 0, 7); q.arc(2, -122, 11, 0, 7, true); }; fill(g, '#efe6c8', moon); ink(g, 1.2, moon);
    ink(g, 2.4, q => { q.moveTo(-26, -128); q.bezierCurveTo(-40, -150, -14, -160, -20, -176); }, '#6aa0c8');   // the Ganga
  },
  turban(g, S) {
    const c = S.turbanCol, t = q => smooth(q, [[18, -66], [14, -84], [0, -98], [-20, -98], [-34, -84], [-36, -62], [-26, -54], [-8, -62]]);
    fill(g, c, t); within(g, t, () => { for (let k = 0; k < 4; k++) cutLine(g, 2, q => { q.moveTo(-34, -64 - k * 9); q.quadraticCurveTo(-10, -80 - k * 6, 16, -68 - k * 7); }); }); ink(g, 1.8, t);
    const jw = q => q.arc(6, -80, 6, 0, 7); fill(g, GOLD, jw); cut(g, q => q.arc(6, -80, 2.5, 0, 7));
    ink(g, 2, q => { q.moveTo(4, -86); q.quadraticCurveTo(-2, -110, -12, -118); }, '#efe2c2');
    hairBack(g, S, false);
  },
  shikha(g, S) {
    const sk = q => smooth(q, [[8, -82], [-6, -88], [-24, -80], [-32, -60], [-30, -36], [-20, -18], [-12, -30], [-6, -56], [2, -74]]); fill(g, dark(S.skinCol, .9), sk);
    const bun = q => q.arc(-18, -88, 9, 0, 7); fill(g, INK, bun); cut(g, q => { q.arc(-18, -88, 5, 0, 7); q.arc(-18, -88, 3, 0, 7, true); }, 'nonzero');
    const tie = q => poly(q, [[-27, -92], [-40, -102], [-42, -94], [-29, -87]]); fill(g, '#e0701c', tie); ink(g, 1, tie);
  },
  sage(g, S) { HEAD.jata(g, S); },
  hair(g, S) { hairBack(g, S, S.body === 'woman' || S.body === 'girl'); const fr = q => smooth(q, [[10, -80], [-2, -88], [-16, -86], [-10, -76], [2, -72]]); fill(g, S.hairCol, fr); },
  horns(g, S) {
    hairBack(g, { ...S, hairCol: INK }, true);
    for (const [hx, dir] of [[-26, -1], [10, 1]]) {
      const horn = q => { q.moveTo(hx, -78); q.bezierCurveTo(hx + dir * 26, -86, hx + dir * 40, -104, hx + dir * 30, -132); q.bezierCurveTo(hx + dir * 30, -112, hx + dir * 20, -96, hx - dir * 2, -92); q.closePath(); };
      fill(g, '#efe2c2', horn); within(g, horn, () => { for (let k = 0; k < 4; k++) cutLine(g, 1, q => { q.moveTo(hx + dir * (8 + k * 6), -84 - k * 6); q.lineTo(hx + dir * (12 + k * 6), -90 - k * 7); }); }); ink(g, 1.6, horn);
    }
  },
  tiara(g, S) {
    hairBack(g, S, true);
    const braid = q => smooth(q, [[-26, -20], [-38, 20], [-40, 70], [-34, 110], [-28, 112], [-30, 70], [-26, 24], [-18, -10]]); fill(g, INK, braid); within(g, braid, () => { for (let y = 0; y < 110; y += 10) cutLine(g, 1, q => { q.moveTo(-40, y); q.lineTo(-26, y + 5); }); });
    const t = q => smooth(q, [[14, -74], [10, -90], [-2, -102], [-14, -104], [-26, -92], [-30, -74], [-8, -80]]); fill(g, GOLD, t); within(g, t, () => { lattice(g, -30, -104, 14, -76, 7, 1.4); }); ink(g, 1.6, t);
    fill(g, VERM, q => q.arc(-8, -100, 4.5, 0, 7)); beadLine(g, -28, -76, 14, -74, 1.2, 6);
    ink(g, 1.2, q => { q.moveTo(2, -78); q.quadraticCurveTo(12, -66, 16, -58); }, GOLD);   // maang tikka
    fill(g, GOLD, q => q.arc(16, -58, 2.6, 0, 7));
  },
  veil(g, S) {
    const c = S.veilCol, v = q => smooth(q, [[16, -72], [6, -88], [-12, -94], [-30, -86], [-40, -60], [-44, -20], [-46, 30], [-30, 44], [-22, 10], [-14, -30], [-6, -60], [6, -70]]);
    fill(g, c, v); within(g, v, () => { const b = q => smooth(q, [[16, -72], [6, -88], [-12, -94], [-30, -86], [-40, -60], [-44, -20], [-46, 30], [-40, 30], [-36, -20], [-32, -58], [-22, -80], [-10, -84], [4, -80]]); fill(g, S.borderCol || GOLD, b); for (let k = 0; k < 6; k++) cutLine(g, 1.4, q => { q.moveTo(-30 + k * 3, -60); q.quadraticCurveTo(-36 + k * 3, -10, -30 + k * 2, 30); }); });
    ink(g, 1.8, v);
  },
  bun(g, S) {
    hairBack(g, S, false);
    const bn = q => q.arc(-30, -50, 16, 0, 7); fill(g, INK, bn); within(g, bn, () => plum(g, -30, -50, 6));
    for (const [x, y] of [[-42, -60], [-40, -38], [-20, -64]]) { fill(g, '#efe2c2', q => q.arc(x, y, 4, 0, 7)); }
  }
};

// ================= pieces =================
function headPiece(S, B) {
  const K = B.hk * (S.body === 'boy' || S.body === 'girl' ? 1 : 1);
  return piece([-62 * K, -190 * K, 46 * K, 50 * K], g => {
    g.scale(K, K);
    const hg = HEAD[S.head] || HEAD.hair;
    if (S.head !== 'veil') hg(g, S);
    drawFace(g, S, B);
    if (S.head === 'veil') hg(g, S);
  }, { seed: S.seed + 1 });
}
function haloPiece(S) {
  const c = { gold: DYE.yellow, red: '#d9541c', blue: '#6aa0c8' }[S.halo] || DYE.yellow;
  return piece([-110, -110, 110, 110], g => {
    const petals = q => { for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; q.moveTo(Math.cos(a - .1) * 80, Math.sin(a - .1) * 80); q.quadraticCurveTo(Math.cos(a) * 106, Math.sin(a) * 106, Math.cos(a + .1) * 80, Math.sin(a + .1) * 80); q.closePath(); } };
    fill(g, c, petals); ink(g, 1.2, petals);
    const ring = q => { q.arc(0, 0, 84, 0, 7); q.arc(0, 0, 70, 0, 7, true); }; fill(g, c, ring); within(g, ring, () => { const pts = []; for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; pts.push([Math.cos(a) * 77, Math.sin(a) * 77]); } beads(g, pts, 2.6); }); ink(g, 1.4, ring);
  }, { ss: 1.6, seed: S.seed + 2 });
}
function torsoPiece(S, B) {
  const w = B.broad * (S.broad ? 1.15 : 1), X = x => x * w;
  const female = B.skirt;
  return piece([-48 * w - 20, -150, 48 * w + 10, 14], g => {
    const body = female
      ? q => smooth(q, [[X(-15), 6], [X(-16), -30], [X(-20), -70], [X(-17), -100], [X(-8), -118], [X(8), -120], [X(18), -110], [X(24), -84], [X(18), -60], [X(14), -30], [X(13), 6]])
      : q => smooth(q, [[X(-22), 6], [X(-25), -40], [X(-28), -84], [X(-22), -110], [X(-9), -124], [X(9), -126], [X(22), -116], [X(30), -92], [X(31), -56], [X(26), -20], [X(22), 6]]);
    if (S.quiver) {   // on the back
      const qv = q => poly(q, [[X(-30), -40], [X(-18), -132], [X(-6), -128], [X(-18), -36]]); fill(g, '#7a4422', qv); within(g, qv, () => { for (let y = -110; y < -40; y += 14) cutLine(g, 1.2, q => { q.moveTo(X(-28), y + 8); q.lineTo(X(-10), y); }); }); ink(g, 1.4, qv);
      for (let k = 0; k < 3; k++) { const f = q => q.ellipse(X(-16 + k * 5), -138 - k * 3, 4, 10, .3, 0, 7); fill(g, VERM, f); ink(g, .9, f); }
    }
    const top = female ? S.blouseCol : S.topCol;
    fill(g, top || S.skinCol, body);
    within(g, body, () => {
      if (female) {
        const pallu = q => poly(q, [[X(-24), -112], [X(-6), -122], [X(28), -40], [X(24), 8], [X(6), 8]]); fill(g, S.sareeCol, pallu);
        within(g, pallu, () => { for (let k = 0; k < 5; k++) cutLine(g, 1.6, q => { q.moveTo(X(-16 + k * 6), -112); q.lineTo(X(8 + k * 4), 6); }); const bd = q => poly(q, [[X(-24), -112], [X(-14), -118], [X(18), 8], [X(8), 8]]); fill(g, S.borderCol, bd); });
        ink(g, 1.6, pallu);
        cutLine(g, 1, q => { q.moveTo(X(-14), -30); q.quadraticCurveTo(0, -26, X(12), -30); });
      } else if (top) {
        if (S.top === 'tiger') { for (let y = -110; y < 0; y += 14) ink(g, 4, q => { q.moveTo(X(-26), y); q.quadraticCurveTo(0, y + 8, X(26), y - 2); }, INK); }
        else { lattice(g, X(-30), -104, X(32), -30, 16, 3.6); for (let x = -18; x < 24; x += 12) coin(g, X(x), -20, 3.4); }
      } else {
        for (let k = 0; k < 4; k++) cutLine(g, 1, q => { const y = -26 + k * 6; q.moveTo(X(-16), y); q.quadraticCurveTo(0, y + 2, X(18), y); });   // belly
        cutLine(g, 1.2, q => { q.moveTo(X(-8), -84); q.quadraticCurveTo(X(6), -78, X(20), -86); });   // chest
      }
      if (S.armor) { const ar = q => smooth(q, [[X(-24), -112], [X(26), -116], [X(30), -50], [X(20), -10], [X(-20), -10], [X(-26), -60]]); fill(g, GOLD, ar); within(g, ar, () => scalesOpen(g, X(-30), -116, X(32), -10, 6)); ink(g, 1.8, ar); }
      if ((S.jewelry === 'beads' || S.tilak === '3' || S.tilak === 'u') && !female && !S.armor) { ink(g, 1.3, q => { q.moveTo(X(20), -116); q.quadraticCurveTo(0, -60, X(-18), -4); }, '#f4ead2'); ink(g, .7, q => { q.moveTo(X(20), -116); q.quadraticCurveTo(0, -60, X(-18), -4); }, DYE.brown); }
    });
    ink(g, 2.2, body);
    // neck
    const neck = q => poly(q, [[-7, -118], [9, -120], [8, -134], [-6, -134]]); fill(g, S.skinCol, neck); ink(g, 1.3, neck);
    // necklace
    if (S.jewelry === 'royal') { const col = q => smooth(q, [[X(-14), -120], [X(-10), -100], [X(4), -92], [X(18), -100], [X(22), -116], [X(10), -112], [X(4), -104], [X(-4), -110]]); fill(g, GOLD, col); within(g, col, () => beadLine(g, X(-10), -108, X(16), -106, 1.6, 5)); ink(g, 1.3, col); fill(g, VERM, q => q.arc(X(4), -94, 4, 0, 7)); }
    else if (S.jewelry === 'beads' || S.jewelry === 'simple') { const pts = []; for (let k = 0; k < 9; k++) { const a = .4 + k / 8 * 2.2; pts.push([X(4) + Math.cos(a) * 15 * w, -118 + Math.sin(a) * 20]); } for (const [x, y] of pts) fill(g, S.jewelry === 'beads' ? '#5a2a14' : GOLD, q => q.arc(x, y, 2.8, 0, 7)); beads(g, pts, 1.1); }
    if (S.snake) { ink(g, 5, q => { q.moveTo(X(-16), -112); q.bezierCurveTo(X(0), -94, X(20), -100, X(22), -118); }, '#2f6a3a'); const hd = q => q.ellipse(X(24), -124, 7, 5, -.5, 0, 7); fill(g, '#2f6a3a', hd); ink(g, 1, hd); }
    // waist sash
    const sash = q => poly(q, [[X(-23), -8], [X(25), -8], [X(23), 8], [X(-21), 8]]); fill(g, S.sashCol, sash); within(g, sash, () => { for (let x = -16; x < 20; x += 8) coin(g, X(x), 0, 3.2); }); ink(g, 1.3, sash);
  }, { seed: S.seed + 3 });
}
function hipPiece(S) {
  return piece([-30, -10, 32, 44], g => {
    const d = q => smooth(q, [[-22, -6], [24, -6], [27, 20], [18, 40], [-16, 40], [-25, 18]]);
    fill(g, S.dhotiCol, d);
    within(g, d, () => { if (S.dhoti === 'tiger') for (let y = 0; y < 40; y += 9) ink(g, 3, q => { q.moveTo(-24, y); q.quadraticCurveTo(0, y + 5, 26, y - 1); }, INK); else for (let x = -18; x < 24; x += 6) cutLine(g, 1.6, q => { q.moveTo(x, 2); q.lineTo(x + 2, 36); }); });
    ink(g, 1.6, d);
    const fold = q => poly(q, [[2, 4], [10, 4], [14, 52], [4, 56]]); fill(g, S.borderCol, fold); ink(g, 1.1, fold);
  }, { seed: S.seed + 4 });
}
function thighPiece(S) {
  return piece([-20, -10, 20, TH + 12], g => {
    const d = q => smooth(q, [[-16, -6], [16, -6], [16, TH - 10], [14, TH + 4], [-14, TH + 4], [-16, TH - 10]]);
    fill(g, S.dhotiCol, d);
    within(g, d, () => { if (S.dhoti === 'tiger') for (let y = 6; y < TH; y += 12) ink(g, 3, q => { q.moveTo(-16, y); q.lineTo(16, y + 4); }, INK); else for (let x = -12; x < 16; x += 6) cutLine(g, 1.5, q => { q.moveTo(x, 0); q.lineTo(x + 1, TH - 12); }); const b = q => q.rect(-18, TH - 10, 36, 16); fill(g, S.borderCol, b); meander(g, -16, TH + 1, 16, 3.4, 1.1); });
    ink(g, 1.6, d);
  }, { seed: S.seed + 5 });
}
function shinPiece(S) {
  return piece([-14, -10, 38, SH + 14], g => {
    const s = q => smooth(q, [[-9, -4], [9, -4], [10, 22], [7, SH - 8], [9, SH - 2], [30, SH + 2], [32, SH + 8], [-9, SH + 8], [-8, SH - 10], [-10, 24]]);
    fill(g, S.skinCol, s); within(g, s, () => { beadLine(g, -7, SH - 10, 8, SH - 10, 1.4, 4.2); cutLine(g, .9, q => { q.moveTo(-2, 8); q.quadraticCurveTo(4, 26, 0, 44); }); });
    ink(g, 1.6, s);
  }, { seed: S.seed + 6 });
}
function robePiece(S, B) {   // long robe (elders) or saree skirt (women): from the waist to the sole
  const L = STAND, sk = B.skirt, c = sk ? S.sareeCol : S.dhotiCol, bd = S.borderCol;
  return piece([-62, -10, 76, L + 16], g => {
    const robe = sk ? q => smooth(q, [[-20, -6], [22, -6], [30, 70], [44, 150], [54, L - 4], [-44, L - 4], [-36, 150], [-28, 70]])
                    : q => smooth(q, [[-26, -6], [28, -6], [36, 70], [46, 150], [50, L - 4], [-40, L - 4], [-38, 150], [-34, 70]]);
    fill(g, c, robe);
    within(g, robe, () => {
      for (let x = -30; x < 46; x += 10) cutLine(g, 2.2, q => { q.moveTo(x * .6, 8); q.lineTo(x, L - 26); });
      const hem = q => q.rect(-64, L - 30, 130, 30); fill(g, bd, hem); for (let x = -40; x < 52; x += 12) coin(g, x, L - 15, 4);
      if (sk) { const pl = q => poly(q, [[0, -4], [14, -4], [24, L - 30], [6, L - 30]]); fill(g, dark(c, .85), pl); within(g, pl, () => { for (let y = 20; y < L - 40; y += 24) plum(g, 13, y, 3.4); }); }
    });
    ink(g, 2, robe);
    for (const dx of [-12, 18]) { const p = q => poly(q, [[dx - 12, L - 4], [dx + 28, L - 4], [dx + 30, L + 6], [dx - 12, L + 6]]); fill(g, sk ? S.skinCol : DYE.brown, p); ink(g, 1.2, p); }
  }, { seed: S.seed + 7 });
}
function armPieces(S, B) {
  const w = 10.5 * B.broad * (S.broad ? 1.15 : 1), L1 = 56, L2 = 50, sleeve = B.skirt ? S.blouseCol : S.topCol, bare = !sleeve;
  const ua = piece([-w - 14, -w - 6, w + 14, L1 + w + 4], g => {
    const sl = q => smooth(q, [[-w, -2], [w, -2], [w * .92, L1], [-w * .9, L1]]);
    fill(g, bare || B.skirt ? S.skinCol : sleeve, sl); fill(g, bare || B.skirt ? S.skinCol : sleeve, q => q.arc(0, L1, w * .8, 0, 7));
    within(g, sl, () => {
      if (B.skirt) { const s = q => q.rect(-w - 2, -4, 2 * w + 4, 18); fill(g, sleeve, s); }
      if (bare || B.skirt) { const b = q => q.rect(-w - 2, 22, 2 * w + 4, 8); if (S.jewelry !== 'none') { fill(g, GOLD, b); beadLine(g, -w + 3, 26, w - 3, 26, 1.4, 5); } }
      else if (S.armor) scalesOpen(g, -w - 4, 10, w + 4, L1, 5);
      else for (let y = 12; y < L1 - 4; y += 9) cutLine(g, 1.5, q => { q.moveTo(-w + 3, y); q.quadraticCurveTo(0, y + 4, w - 3, y); });
    });
    ink(g, 1.6, sl); ink(g, 1.4, q => q.arc(0, L1, w * .8, 0, 7));
    const gd = q => q.arc(0, 0, w * .95, 0, 7); fill(g, S.jewelry === 'royal' ? GOLD : (sleeve || S.skinCol), gd); cloud(g, 0, 0, w * .6, 0, 1.3); ink(g, 1.6, gd);
  }, { seed: S.seed + 8 });
  const fa = piece([-w - 6, -w - 4, w + 6, L2 + 10], g => {
    const cf = q => smooth(q, [[-w * .82, -2], [w * .82, -2], [w * .7, L2 - 6], [-w * .65, L2 - 6]]);
    fill(g, S.skinCol, q => q.arc(0, 0, w * .78, 0, 7)); fill(g, S.skinCol, cf);
    within(g, cf, () => cutLine(g, .9, q => { q.moveTo(-w * .3, 8); q.quadraticCurveTo(0, 20, -w * .1, 32); }));
    ink(g, 1.5, cf); ink(g, 1.3, q => q.arc(0, 0, w * .78, 0, 7));
    const br = q => q.rect(-w * .72, L2 - 14, w * 1.44, 10); fill(g, S.jewelry === 'none' ? dark(S.skinCol) : GOLD, br); within(g, br, () => beadLine(g, -w * .6, L2 - 9, w * .6, L2 - 9, 1.4, 4.5)); ink(g, 1.3, br);
  }, { seed: S.seed + 9 });
  const hand = piece([-14, -6, 20, 30], g => {
    const f = q => smooth(q, [[-7, -1], [7, -1], [12, 8], [13, 17], [8, 22], [-2, 23], [-8, 14]]);
    fill(g, S.skinCol, f); cutLine(g, .8, q => { q.moveTo(3, 7); q.quadraticCurveTo(9, 10, 8, 17); }); cutLine(g, .8, q => { q.moveTo(-2, 12); q.lineTo(4, 18); });
    ink(g, 1.5, f);
  }, { seed: S.seed + 10 });
  return { ua, fa, hand, L1, L2 };
}
function tailPiece(S) {
  return piece([-140, -150, 10, 20], g => {
    const t = q => { q.moveTo(0, 0); q.bezierCurveTo(-60, 10, -110, -20, -100, -80); q.bezierCurveTo(-96, -120, -120, -140, -132, -130); q.bezierCurveTo(-112, -128, -104, -110, -110, -80); q.bezierCurveTo(-118, -30, -60, 2, 0, -10); q.closePath(); };
    fill(g, S.skinCol, t); within(g, t, () => { for (let k = 0; k < 8; k++) cutLine(g, 1, q => { const u = k / 8; q.moveTo(-10 - u * 90, 2 - u * 70); q.lineTo(-4 - u * 92, -6 - u * 74); }); }); ink(g, 1.6, t);
  }, { seed: S.seed + 11 });
}

// ================= character spec → puppet =================
const SEED = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h * 13; };
export function normalise(spec, id) {
  const S = { ...spec }; S.body = BODY[S.body] ? S.body : 'man'; S.seed = SEED(id);
  const sk = SKIN[S.skin] || SKIN.wheat; S.skinCol = hex(sk);
  S.hairCol = S.hair === 'white' ? '#cfc2a4' : INK;
  if (S.head === 'sage' && !S.hair) S.hairCol = S.beard === 'white' ? '#cfc2a4' : INK;
  S.dhotiCol = CLOTH[S.dhoti] || CLOTH.white;
  S.topCol = S.top && S.top !== 'none' ? CLOTH[S.top] : null;
  S.sareeCol = CLOTH[S.saree] || CLOTH.red; S.blouseCol = CLOTH[S.blouse] || CLOTH.gold;
  const skirt = BODY[S.body].skirt;
  S.borderCol = (skirt ? (S.blouse === 'gold' ? VERM : GOLD) : (S.dhoti === 'gold' || S.dhoti === 'yellow' ? VERM : GOLD));
  S.sashCol = skirt ? S.blouseCol : (S.top === 'gold' ? VERM : GOLD);
  S.veilCol = skirt ? S.sareeCol : CLOTH.white; S.turbanCol = CLOTH[S.dhoti === 'white' ? 'saffron' : S.dhoti] || CLOTH.saffron;
  S.bandCol = S.top && S.top !== 'none' && S.top !== S.dhoti ? CLOTH[S.top] : VERM;
  if (!S.head || !HEAD[S.head]) S.head = skirt ? 'tiara' : 'hair';
  if (S.head === 'mukut' && skirt) S.head = 'tiara';
  return S;
}
const CAST = {};
export function buildCharacter(id, spec) {
  const S = normalise(spec || {}, id), B = BODY[S.body];
  const arm = armPieces(S, B);
  const P = { S, B, head: headPiece(S, B), torso: torsoPiece(S, B), ...arm };
  if (B.legs) { P.hip = hipPiece(S); P.thigh = thighPiece(S); P.shin = shinPiece(S); } else P.robe = robePiece(S, B);
  if (S.halo) P.halo = haloPiece(S);
  if (S.tail || S.body === 'monkey') P.tail = tailPiece(S);
  P.items = { F: item(S.item_r), Bk: item(S.item_l), UF: item(S.item_ur), UB: item(S.item_ul) };
  P.itemNames = { F: S.item_r, Bk: S.item_l, UF: S.item_ur, UB: S.item_ul };
  CAST[id] = P; return P;
}
export const character = id => CAST[id];
export function setLook(id, patch) {   // a line's "set" (e.g. Karna gives away his armour): rebuild the puppet with the change
  const P = CAST[id]; if (!P) return; const spec = { ...P.S, ...patch }; delete spec.seed; buildCharacter(id, spec);
}

// Two-bone IK: shoulder s → palm p, returns the rotations (0 = hanging) of upper arm and forearm
function ik(s, p, L1, L2, bend) {
  const dx = p[0] - s[0], dy = p[1] - s[1]; let d = Math.hypot(dx, dy);
  d = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - .3, d));
  const phi = Math.atan2(dy, dx), al = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const a1 = phi + bend * al, e = [s[0] + Math.cos(a1) * L1, s[1] + Math.sin(a1) * L1];
  const a2 = Math.atan2(p[1] - e[1], p[0] - e[0]);
  return [a1 - Math.PI / 2, a2 - Math.PI / 2];
}
const angOf = M => Math.atan2(M[1], M[0]);
function drawItemAt(g, M, pc, name, tilt = 0) {   // upright in the world, gripped at the hand
  if (!pc) return; const h = HOLD[name] || { r: 0, s: .8 };
  const p = ap(M, 0, 16), k = Math.hypot(M[0], M[1]), flip = (M[0] * M[3] - M[1] * M[2]) < 0 ? -1 : 1;
  const W = mul(T(p[0], p[1]), mul(R(tilt + h.r * flip), S(flip * k * h.s, k * h.s)));
  dp(g, h.up ? mul(W, T(0, -h.up)) : W, pc);
}

// pose: {x, y, rot, head, waist, face (+1 right / −1 left), handF, handB (palm targets relative to each shoulder), bendF, bendB, hF, hB, legF:[thigh, knee], legB,
//        kneel (0..1, robes sink), scale, alpha, blur, glow}
export function drawPuppet(g, Cam, id, pose) {
  const P = CAST[id], S = P.S, B = P.B, k0 = B.k;
  const p = { rot: 0, head: 0, waist: 0, face: 1, handF: [10, 96], handB: [-4, 98], bendF: 1, bendB: 1, legF: [-.04, .06], legB: [.06, .04], scale: 1, kneel: 0, ...pose };
  const bw = B.broad * (S.broad ? 1.15 : 1);
  const shF = [12 * bw, -108], shB = [-4 * bw, -112], neck = [2, -128];
  const MW = mul(Cam, mul(T(p.x, p.y), mul(S_(p.face * p.scale * k0, p.scale * k0), R(p.rot))));
  const L2 = P.L2 + 16;
  const arm = (sh, tgt, bend, hA) => {
    const [a1, a2] = ik(sh, [sh[0] + tgt[0], sh[1] + tgt[1]], P.L1, L2, bend);
    const Mu = mul(MW, mul(T(...sh), R(a1))), Mf = mul(Mu, mul(T(0, P.L1), R(a2 - a1))), Mh = mul(Mf, mul(T(0, P.L2), R(hA || 0)));
    return [Mu, Mf, Mh];
  };
  const [MuB, MfB, MhB] = arm(shB, p.handB, p.bendB, p.hB);
  const [MuF, MfF, MhF] = arm(shF, p.handF, p.bendF, p.hF);
  const Mhead = mul(MW, mul(T(...neck), R(p.head)));
  const Mlow = mul(MW, R(p.waist));
  const riv = [];
  g.save(); g.globalCompositeOperation = MODE.op;
  if (p.alpha != null) g.globalAlpha = Math.max(0, Math.min(1, p.alpha));
  if (p.blur) g.filter = `blur(${p.blur.toFixed(1)}px)`;
  if (P.halo) dp(g, mul(Mhead, mul(T(-6, -58 * B.hk), mul(R(-p.head), S_(.78)))), P.halo);
  // extra arms (four-armed gods): raised behind, holding their items
  if (S.arms === 4) for (const [a, nm, key] of [[Math.PI - .75, 'UB', 0], [Math.PI + .7 + .05 * Math.sin((p.t || 0) * 1.3), 'UF', 1]]) {
    const sh = key ? shF : shB, Mu = mul(MW, mul(T(sh[0], sh[1] + 6), R(a))), Mf = mul(Mu, mul(T(0, P.L1), R(key ? -.45 : .45))), Mh = mul(Mf, T(0, P.L2));
    dp(g, Mu, P.ua); dp(g, Mf, P.fa); dp(g, Mh, P.hand); drawItemAt(g, Mh, P.items[nm], P.itemNames[nm], 0);
  }
  dp(g, MuB, P.ua); dp(g, MfB, P.fa); dp(g, MhB, P.hand);
  if (P.items.Bk && !p.noItemB) drawItemAt(g, MhB, P.items.Bk, P.itemNames.Bk, p.itemTiltB || 0);
  if (P.tail) dp(g, mul(Mlow, mul(T(-18, 16), R(.1 * Math.sin((p.t || 0) * 1.7)))), P.tail);
  if (B.legs) {
    const hipF = [6, 20], hipB = [-6, 20];
    const leg = (hip, [a, kn]) => { const Mt = mul(Mlow, mul(T(...hip), R(a))), Ms = mul(Mt, mul(T(0, TH), R(kn))); return [Mt, Ms]; };
    const [MtB, MsB] = leg(hipB, p.legB), [MtF, MsF] = leg(hipF, p.legF);
    dp(g, MsB, P.shin); dp(g, MtB, P.thigh); dp(g, MsF, P.shin); dp(g, MtF, P.thigh); dp(g, Mlow, P.hip);
    riv.push(ap(MtB, 0, TH), ap(MtF, 0, TH), ap(Mlow, ...hipF));
  } else dp(g, mul(Mlow, S_(1, 1 - .42 * p.kneel)), P.robe);
  dp(g, MW, P.torso);
  if (S.heads > 1) for (const [dx, dy, s] of [[-78, 18, .56], [70, 18, .56], [-46, 6, .66], [40, 6, .66]]) dp(g, mul(Mhead, mul(T(dx, dy), S_(s))), P.head);
  dp(g, Mhead, P.head);
  dp(g, MuF, P.ua); dp(g, MfF, P.fa);
  if (P.items.F && !p.noItemF) drawItemAt(g, MhF, P.items.F, P.itemNames.F, p.itemTiltF || 0);
  if (p.holding) drawItemAt(g, MhF, p.holding, p.holdingName, 0);
  dp(g, MhF, P.hand);
  g.restore();
  const k = Math.hypot(MW[0], MW[1]);
  if (!p.blur && (p.alpha == null || p.alpha > .6)) {
    riv.push(ap(MW, ...neck), ap(MW, ...shB), ap(MW, ...shF), ap(MW, 0, 0), ap(MuB, 0, P.L1), ap(MfB, 0, P.L2), ap(MuF, 0, P.L1), ap(MfF, 0, P.L2));
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (const q of riv) rivet(g, q[0], q[1], 3.2 * k / p.scale); g.restore();
  }
  return { rods: [ap(MW, 4, -120), ap(MhB, 0, 8), ap(MhF, 0, 8)], chest: ap(MW, 2, -80), head: ap(Mhead, 6, -50 * B.hk), handF: ap(MhF, 0, 16), handB: ap(MhB, 0, 16), k, top: ap(Mhead, 0, -130 * B.hk)[1] };
}
function S_(kx, ky = kx) { return [kx, 0, 0, ky, 0, 0]; }

// Height of a standing puppet above the sole (for framing): waist + torso + head (× scale)
export const heightOf = id => { const P = CAST[id]; return P.B.k * (STAND + 128 + 120 * P.B.hk); };
export const isGod = id => { const S = CAST[id]?.S; return !!(S && (S.halo || S.arms === 4)); };
export const kOf = id => CAST[id]?.B.k ?? 1;
export const hasLegs = id => !!CAST[id]?.B.legs;
