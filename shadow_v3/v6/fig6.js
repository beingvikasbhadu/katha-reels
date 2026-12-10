// v6 figures: every character of the katha reels painted as an illuminated-miniature figure (flat pigment, darker inner rim,
// firm ink, white-lead highlights and pearls, gold leaf only on crowns, ornaments, halos and holy things).
// Same interface and skeleton as the v3 puppets (auto/puppet.js), so the shared story engine can stage them unchanged:
//   buildCharacter(id, spec) · drawPuppet(g, Cam, id, pose) → anchors · STAND · heightOf · isGod · kOf · hasLegs
// Body frame: waist at (0,0), facing +x, y down; shoulders at y −108, neck at (2,−128); legs: hip ±6 at y 20, thigh 84, shin 92.
import { P2, paint, leaf, leafCord, ink, hiLine, triad, pearls, pearlLine, tubePath, rimShade, maskErase, gpush, setZoom, lerp, clamp, TAU,
  INK, VERM, VERM_D, VERM_L, ULTRA, ULTRA_D, WHITE, ROSE, ROSE_D, VERD, VERD_D, VERDI, VERDI_D, LAPIS_L, dark, mixHex } from './lib6.js';
import { drawItem } from './items6.js';

export const STAND = 206;
const TH = 84, SH = 92, L1 = 56, L2 = 50;
// painterly skin and cloth (mineral pigments, never neon)
const SKIN = { fair: '#f2d2b2', wheat: '#e4b48a', brown: '#c98c5e', dark: '#93603f', blue: '#4f73c4', lightblue: '#8db2e2', shiva: '#b4c9e0', yama: '#3e5c82',
  green: '#6e9e62', purple: '#7d5c9e', red: '#c4553e', gold: '#e8c27a', orange: '#e0843e', grey: '#9a9aa2' };
const CLOTH = { black: '#3a2a30', blue: ULTRA, brown: '#7a4a2a', cream: '#efe2c4', gold: '#e3b94a', green: VERD, grey: '#8d929c', maroon: '#7e1a24', orange: '#e0703a',
  pink: '#d97a8a', purple: '#6c5d92', red: VERM, saffron: '#e0782a', teal: VERDI, tiger: '#e0903a', white: '#f4ecdc', yellow: '#e8c050' };
const BODY = {
  man: { k: 1, legs: true, hk: 1.05, broad: 1 }, elder: { k: .98, legs: false, hk: 1.05, broad: 1.04 }, boy: { k: .72, legs: true, hk: 1.18, broad: .95, young: true },
  woman: { k: .93, legs: false, hk: 1.02, broad: .9, skirt: true }, girl: { k: .72, legs: false, hk: 1.16, broad: .9, skirt: true, young: true },
  monkey: { k: .98, legs: true, hk: 1.08, broad: 1.05, monkey: true }, demon: { k: 1.2, legs: true, hk: 1.08, broad: 1.2, demon: true }
};
const SEED = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
function normalise(spec, id) {
  const S = { ...spec }; S.body = BODY[S.body] ? S.body : 'man'; const B = BODY[S.body];
  S.seed = SEED(id); S.skinCol = SKIN[S.skin] || (B.monkey ? SKIN.orange : SKIN.wheat);
  S.hairCol = S.hair === 'white' || (S.head === 'sage' && S.beard === 'white') ? '#e8e2d4' : '#2a1d18';
  const c = k => k && k !== 'none' && k !== 'None' ? CLOTH[k] || null : null;
  S.dhotiCol = c(S.dhoti) || (B.monkey ? VERM : CLOTH.white); S.topCol = c(S.top);
  S.sareeCol = c(S.saree) || VERM; S.blouseCol = c(S.blouse) || (S.sareeCol === VERM ? ULTRA : VERM);
  S.borderCol = B.skirt ? (S.sareeCol === CLOTH.yellow ? VERM : '#e3b94a') : (S.dhotiCol === CLOTH.yellow || S.dhotiCol === CLOTH.gold ? VERM : ULTRA);
  S.scarfCol = S.topCol ? null : (S.dhotiCol === CLOTH.white || S.dhotiCol === CLOTH.cream ? (S.head === 'sage' ? '#e0782a' : VERM) : (S.dhotiCol === VERM ? ULTRA : VERM));
  if (!S.head) S.head = B.skirt ? 'tiara' : 'hair';
  if (S.head === 'mukut' && B.skirt) S.head = 'tiara';
  S.royal = S.jewelry === 'royal' || ['mukut', 'krishna', 'tiara'].includes(S.head);
  S.sacred = S.jewelry === 'beads' || S.head === 'sage' || S.head === 'shikha' || S.tilak === 'u' || S.tilak === '3';
  return S;
}
const CAST = {};
export function buildCharacter(id, spec) { const S = normalise(spec || {}, id), B = BODY[S.body]; const P = { S, B }; CAST[id] = P; return P; }
export const character = id => CAST[id];
export const heightOf = id => { const P = CAST[id]; return P.B.k * (STAND + 128 + 96 * P.B.hk); };
export const isGod = id => { const S = CAST[id]?.S; return !!(S && (S.halo || S.arms === 4)); };
export const kOf = id => CAST[id]?.B.k ?? 1;
export const hasLegs = id => !!CAST[id]?.B.legs;

function ik(s, p, a, b, bend) {
  const dx = p[0] - s[0], dy = p[1] - s[1]; let d = Math.hypot(dx, dy); d = Math.max(Math.abs(a - b) + 1, Math.min(a + b - .3, d));
  const phi = Math.atan2(dy, dx), al = Math.acos((a * a + d * d - b * b) / (2 * a * d)), a1 = phi + bend * al, e = [s[0] + Math.cos(a1) * a, s[1] + Math.sin(a1) * a];
  const ang = Math.atan2(p[1] - e[1], p[0] - e[0]); return { e, w: [e[0] + Math.cos(ang) * b, e[1] + Math.sin(ang) * b], ang };
}
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

// ———————————————————————————————— parts ————————————————————————————————
function hand(g, w, ang, col, open = true) {   // a small mitt along the forearm direction
  g.save(); g.translate(w[0], w[1]); g.rotate(ang - Math.PI / 2);
  const p = P2(q => { q.moveTo(-6, -2); q.bezierCurveTo(-9, 8, -7, 18, 0, 20); q.bezierCurveTo(7, 19, 9, 9, 7, -2); q.closePath(); });
  paint(g, p, col, dark(col, .8), 3, 1.8);
  const th = P2(q => q.ellipse(6, 4, 3.4, 6, -.5, 0, TAU)); paint(g, th, col, null, 0, 1.4);
  g.restore();
}
function arm(g, S, sh, tgt, bend, front, sleeve) {
  const r = ik(sh, [sh[0] + tgt[0], sh[1] + tgt[1]], L1, L2 + 16, bend), el = r.e, wr = [r.e[0] + Math.cos(r.ang) * L2, r.e[1] + Math.sin(r.ang) * L2];
  const col = sleeve || S.skinCol, colD = dark(col, .78);
  const up = tubePath([sh, [lerp(sh[0], el[0], .5), lerp(sh[1], el[1], .5)], el], [21, 18, 15]); paint(g, up, col, colD, 6, 2.2);
  const fo = tubePath([el, [lerp(el[0], wr[0], .5), lerp(el[1], wr[1], .5)], wr], [15, 12.5, 10.5]); paint(g, fo, S.skinCol, dark(S.skinCol, .8), 5, 2.2);
  if (front) hiLine(g, [[sh[0] - 3, sh[1] + 6], [lerp(sh[0], el[0], .7) - 4, lerp(sh[1], el[1], .7)]], 1.6, .55);
  // armlet and bracelet in leaf (royals and gods), a bead bracelet for others
  const am = [lerp(sh[0], el[0], .42), lerp(sh[1], el[1], .42)], ua = Math.atan2(el[1] - sh[1], el[0] - sh[0]) + Math.PI / 2;
  const br = [lerp(el[0], wr[0], .86), lerp(el[1], wr[1], .86)], fa = r.ang + Math.PI / 2;
  if (S.royal || S.halo) { leafCord(g, P2(q => { q.moveTo(am[0] - Math.cos(ua) * 11, am[1] - Math.sin(ua) * 11); q.lineTo(am[0] + Math.cos(ua) * 11, am[1] + Math.sin(ua) * 11); }), 5, { ink: 2 });
    leafCord(g, P2(q => { q.moveTo(br[0] - Math.cos(fa) * 7, br[1] - Math.sin(fa) * 7); q.lineTo(br[0] + Math.cos(fa) * 7, br[1] + Math.sin(fa) * 7); }), 4.5, { ink: 2 }); }
  else if (S.jewelry !== 'none') { g.strokeStyle = '#6b3a1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(br[0] - Math.cos(fa) * 7, br[1] - Math.sin(fa) * 7); g.lineTo(br[0] + Math.cos(fa) * 7, br[1] + Math.sin(fa) * 7); g.stroke(); }
  hand(g, wr, r.ang, S.skinCol);
  return { el, wr, palm: [wr[0] + Math.cos(r.ang) * 12, wr[1] + Math.sin(r.ang) * 12], ang: r.ang };
}
function legs(g, S, p) {   // shins and feet first, then the dhoti over the thighs and knees
  const hips = [[-6, 20, p.legB], [6, 20, p.legF]], out = [];
  for (const [hx, hy, [a, kn]] of hips) { const knee = [hx - Math.sin(a) * TH, hy + Math.cos(a) * TH], ank = [knee[0] - Math.sin(a + kn) * SH, knee[1] + Math.cos(a + kn) * SH]; out.push({ hip: [hx, hy], knee, ank, a, kn }); }
  const skinD = dark(S.skinCol, .8);
  out.forEach((L, i) => {
    const sh = tubePath([L.knee, [lerp(L.knee[0], L.ank[0], .5), lerp(L.knee[1], L.ank[1], .5)], L.ank], [20, 16, 12]); paint(g, sh, S.skinCol, skinD, 5, 2.2);
    const fa = L.a + L.kn; g.save(); g.translate(L.ank[0], L.ank[1]); g.rotate(fa);
    const ft = P2(q => { q.moveTo(-6, -4); q.bezierCurveTo(-8, 6, 4, 9, 24, 8); q.bezierCurveTo(26, 4, 18, 0, 6, -4); q.closePath(); }); paint(g, ft, S.skinCol, skinD, 3, 1.8);
    if (S.jewelry !== 'none') pearlLine(g, [[-6, -2], [8, -3]], 4.5, 1.4, .9);
    g.restore();
  });
  // the dhoti: two draped thighs and a pleated front fall with a border
  const col = S.dhotiCol, colD = dark(col, .72);
  out.forEach(L => { const end = [lerp(L.hip[0], L.knee[0], 1.12), lerp(L.hip[1], L.knee[1], 1.12)];
    const th = tubePath([[L.hip[0], L.hip[1] - 22], L.hip, [lerp(L.hip[0], L.knee[0], .55), lerp(L.hip[1], L.knee[1], .55)], end], [44, 42, 37, 29]); paint(g, th, col, colD, 8, 2.4);
    if (S.dhoti === 'tiger') { g.save(); g.clip(th); g.strokeStyle = '#3a2010'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { const u = .2 + k * .22, x = lerp(L.hip[0], L.knee[0], u), y = lerp(L.hip[1], L.knee[1], u); g.beginPath(); g.moveTo(x - 20, y - 6); g.quadraticCurveTo(x, y + 6, x + 20, y - 4); g.stroke(); } g.restore(); }
    else { g.save(); g.clip(th); g.strokeStyle = rgbaInk(.35); g.lineWidth = 1.6; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(L.hip[0] + k * 12, L.hip[1] - 10); g.quadraticCurveTo(lerp(L.hip[0], L.knee[0], .5) + k * 10 + 4, lerp(L.hip[1], L.knee[1], .5), L.knee[0] + k * 8, L.knee[1]); g.stroke(); } g.restore(); }
  });
  const f = out[1], mid = [lerp(out[0].knee[0], out[1].knee[0], .5), Math.max(out[0].knee[1], out[1].knee[1]) - 6];
  const fall = P2(q => { q.moveTo(6, -4); q.bezierCurveTo(16, 30, lerp(16, mid[0], .6) + 6, lerp(30, mid[1], .7), mid[0] + 8, mid[1]); q.lineTo(mid[0] - 6, mid[1] - 4); q.bezierCurveTo(mid[0] - 6, lerp(20, mid[1], .6), -2, 30, -4, -4); q.closePath(); });
  paint(g, fall, S.borderCol, dark(S.borderCol, .7), 4, 2); pearlLine(g, [[2, 2], [mid[0] + 1, mid[1] - 6]], 9, 1.8, .85);
  return out;
}
const rgbaInk = a => `rgba(42,26,16,${a})`;
function robe(g, S, B, kneel) {   // long robe (elders) or saree skirt (women): from the waist to the sole; kneeling folds it down
  const h = STAND * (1 - .42 * kneel), spread = 1 + .35 * kneel, col = B.skirt ? S.sareeCol : S.dhotiCol, colD = dark(col, .72);
  const p = P2(q => { q.moveTo(-22, -6); q.bezierCurveTo(-30, 60, -46 * spread, h * .7, -50 * spread, h); q.bezierCurveTo(-10, h + 8, 30, h + 8, 56 * spread, h); q.bezierCurveTo(44 * spread, h * .66, 30, 60, 24, -6); q.closePath(); });
  // feet peeping out
  for (const dx of [-10, 22]) { const ft = P2(q => { q.moveTo(dx - 8, h - 6); q.bezierCurveTo(dx - 6, h + 8, dx + 14, h + 9, dx + 26, h + 6); q.bezierCurveTo(dx + 22, h - 2, dx + 8, h - 6, dx - 8, h - 6); q.closePath(); }); paint(g, ft, S.skinCol, dark(S.skinCol, .8), 3, 1.8); }
  paint(g, p, col, colD, 12, 2.6);
  g.save(); g.clip(p); g.strokeStyle = rgbaInk(.38); g.lineWidth = 1.8;
  for (let k = 0; k < 5; k++) { const x = -14 + k * 10; g.beginPath(); g.moveTo(x * .6, 6); g.quadraticCurveTo(x * (1 + .3 * spread), h * .6, x * 1.5 * spread, h - 4); g.stroke(); }
  // border band at the hem
  const hem = P2(q => { q.moveTo(-60 * spread, h - 18); q.bezierCurveTo(-10, h - 10, 30, h - 10, 66 * spread, h - 18); q.lineTo(66 * spread, h + 12); q.lineTo(-60 * spread, h + 12); q.closePath(); });
  g.fillStyle = S.borderCol; g.fill(hem); g.restore();
  ink(g, p, 2.6);
  pearlLine(g, [[-46 * spread, h - 22], [-10, h - 15], [30, h - 15], [52 * spread, h - 22]], 10, 2, .9);
  leafCord(g, P2(q => { q.moveTo(-48 * spread, h - 4); q.bezierCurveTo(-10, h + 3, 30, h + 3, 54 * spread, h - 4); }), 4.5, { ink: 2 });
  hiLine(g, [[-20, 10], [-34, h * .5], [-44 * spread, h - 30]], 2, .55);
}
function torso(g, S, B) {
  const w = B.broad * (S.broad ? 1.12 : 1), X = x => x * w, female = B.skirt;
  if (S.quiver) { const qv = P2(q => { q.moveTo(X(-30), -40); q.lineTo(X(-18), -134); q.lineTo(X(-4), -130); q.lineTo(X(-16), -36); q.closePath(); }); paint(g, qv, '#7a4422', '#4a2610', 4, 2);
    for (let k = 0; k < 3; k++) { const f = P2(q => q.ellipse(X(-15 + k * 5), -140 - k * 3, 4, 11, .3, 0, TAU)); paint(g, f, VERM, null, 0, 1.4); } }
  const body = female
    ? P2(q => { q.moveTo(X(-15), 6); q.bezierCurveTo(X(-18), -40, X(-22), -84, X(-14), -112); q.bezierCurveTo(X(-6), -122, X(14), -124, X(20), -110); q.bezierCurveTo(X(28), -84, X(16), -40, X(14), 6); q.closePath(); })
    : P2(q => { q.moveTo(X(-22), 6); q.bezierCurveTo(X(-26), -40, X(-32), -92, X(-20), -114); q.bezierCurveTo(X(-8), -126, X(14), -128, X(24), -116); q.bezierCurveTo(X(34), -92, X(30), -40, X(22), 6); q.closePath(); });
  const top = female ? S.blouseCol : S.topCol, col = top || S.skinCol;
  paint(g, body, col, dark(col, .76), 9, 2.6);
  if (!top && !female) { g.strokeStyle = rgbaInk(.4); g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(-4), -84); g.quadraticCurveTo(X(8), -78, X(20), -86); g.stroke(); g.beginPath(); g.arc(X(6), -30, 2, 0, TAU); g.stroke(); }
  if (female) {   // the pallu: saree end over the back shoulder, across the body
    const pl = P2(q => { q.moveTo(X(-18), -116); q.lineTo(X(-4), -124); q.bezierCurveTo(X(16), -80, X(26), -40, X(24), 8); q.lineTo(X(6), 8); q.bezierCurveTo(X(4), -40, X(-6), -84, X(-18), -116); q.closePath(); });
    paint(g, pl, S.sareeCol, dark(S.sareeCol, .72), 6, 2.2);
    leafCord(g, P2(q => { q.moveTo(X(-4), -122); q.bezierCurveTo(X(16), -80, X(26), -40, X(24), 6); }), 4, { ink: 2 });
    g.save(); g.clip(pl); for (let k = 0; k < 4; k++) triad(g, X(8 + k * 3), -90 + k * 22, 1.8, .85, k); g.restore();
  } else if (S.scarfCol) {   // the uttariya: a scarf from the back shoulder across the chest
    const sc = P2(q => { q.moveTo(X(-20), -118); q.bezierCurveTo(X(-8), -80, X(10), -40, X(26), -12); q.lineTo(X(24), 2); q.bezierCurveTo(X(4), -30, X(-14), -76, X(-26), -108); q.closePath(); });
    paint(g, sc, S.scarfCol, dark(S.scarfCol, .7), 4, 2); pearlLine(g, [[X(-16), -112], [X(-2), -74], [X(18), -24]], 9, 1.7, .85);
  }
  if (S.sacred && !female) { g.strokeStyle = 'rgba(255,252,240,.95)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(18), -116); g.quadraticCurveTo(X(2), -60, X(-16), -6); g.stroke(); }
  if (S.armor) {   // the kavach: a breastplate of leaf with punched scales
    const ar = P2(q => { q.moveTo(X(-24), -112); q.bezierCurveTo(X(0), -120, X(20), -120, X(28), -110); q.bezierCurveTo(X(32), -70, X(26), -30, X(20), -8); q.lineTo(X(-20), -8); q.bezierCurveTo(X(-26), -40, X(-28), -80, X(-24), -112); q.closePath(); });
    leaf(g, ar, [X(-28), -122, X(60), 116], { lw: 2.4, rimW: 5, squares: false });
    g.save(); g.clip(ar); g.strokeStyle = 'rgba(100,54,6,.55)'; g.lineWidth = 1.4; for (let y = -110; y < -8; y += 10) for (let x = -26 + (Math.round(y / 10) % 2) * 5; x < 30; x += 10) { g.beginPath(); g.arc(X(x), y, 5, .15 * Math.PI, .85 * Math.PI); g.stroke(); } g.restore();
    gpush(g, X(2), -64, 60, 1);
  }
  // necklace
  if (S.royal || S.halo) { leafCord(g, P2(q => { q.moveTo(X(-12), -120); q.bezierCurveTo(X(-8), -100, X(14), -98, X(20), -118); }), 4.5, { ink: 2 });
    const pd = P2(q => q.ellipse(X(4), -98, 5, 6.5, 0, 0, TAU)); paint(g, pd, VERM, null, 0, 1.6); pearls(g, X(4), -98, 9, 8, 1.3, .9); }
  else if (S.jewelry === 'beads') pearlLine(g, [[X(-12), -120], [X(-6), -104], [X(8), -98], [X(20), -116]], 5, 1.8, .85);
  if (S.snake) { g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round'; const sn = P2(q => { q.moveTo(X(-16), -114); q.bezierCurveTo(X(-2), -96, X(18), -100, X(22), -120); }); g.stroke(sn); g.strokeStyle = '#3f7a4a'; g.lineWidth = 6; g.stroke(sn);
    const hd = P2(q => q.ellipse(X(24), -126, 7, 5, -.5, 0, TAU)); paint(g, hd, '#3f7a4a', null, 0, 1.6); }
  // waist sash with a gold cord
  const sash = P2(q => { q.moveTo(X(-24), -8); q.lineTo(X(26), -8); q.lineTo(X(24), 9); q.lineTo(X(-22), 9); q.closePath(); });
  paint(g, sash, female ? S.borderCol : (S.scarfCol || VERM), null, 0, 2); leafCord(g, P2(q => { q.moveTo(X(-22), 0); q.lineTo(X(24), 0); }), 3.5, { ink: 1.5 });
  hiLine(g, [[X(-14), -110], [X(-24), -70], [X(-20), -20]], 1.8, .5);
}

// —— the head (head frame: neck at origin, facing +x) ——
function face(g, S, B) {
  const sk = S.skinCol, skD = dark(sk, .78);
  if (B.monkey) {
    const f = P2(q => q.ellipse(2, -42, 27, 31, 0, 0, TAU)); paint(g, f, sk, skD, 5, 2.4);
    const mz = P2(q => { q.moveTo(8, -40); q.bezierCurveTo(26, -46, 40, -34, 36, -20); q.bezierCurveTo(30, -10, 14, -10, 8, -18); q.closePath(); }); paint(g, mz, '#f2c9a0', '#c8946a', 3, 2);
    g.fillStyle = INK; g.beginPath(); g.ellipse(14, -50, 4, 5, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(5, -58); g.quadraticCurveTo(14, -62, 22, -56); g.stroke();
    g.beginPath(); g.moveTo(22, -20); g.quadraticCurveTo(28, -16, 34, -21); g.stroke();
    const ear = P2(q => q.ellipse(-16, -42, 8, 11, 0, 0, TAU)); paint(g, ear, sk, skD, 2, 1.8);
    return;
  }
  const f = P2(q => { q.moveTo(-14, -72); q.bezierCurveTo(8, -80, 26, -66, 27, -46); q.bezierCurveTo(29, -40, 32, -36, 30, -33); q.bezierCurveTo(28, -30, 27, -28, 26, -24); q.bezierCurveTo(26, -14, 16, -6, 4, -6); q.bezierCurveTo(-14, -6, -24, -24, -24, -42); q.bezierCurveTo(-24, -58, -22, -68, -14, -72); q.closePath(); });
  paint(g, f, sk, skD, 4, 2.4);
  // the eye of the miniature: long almond, looking ahead; a firm brow; nose and mouth on the profile edge
  const eye = P2(q => { q.moveTo(4, -45); q.quadraticCurveTo(13, -52, 22, -46); q.quadraticCurveTo(13, -41, 4, -45); q.closePath(); });
  g.fillStyle = WHITE; g.fill(eye); g.fillStyle = INK; g.beginPath(); g.arc(15, -46.5, 3, 0, TAU); g.fill(); ink(g, eye, 1.5);
  g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(2, -55); g.quadraticCurveTo(13, -60, 24, -53); g.stroke();
  if (S.blindfold) { const bf = P2(q => q.rect(-24, -54, 52, 12)); paint(g, bf, '#efe2c4', '#c8b48a', 3, 1.8); }
  g.strokeStyle = '#a8452c'; g.lineWidth = 2; g.beginPath(); g.moveTo(18, -21); g.quadraticCurveTo(22, -19, 25, -21); g.stroke();
  g.fillStyle = 'rgba(217,122,138,.35)'; g.beginPath(); g.arc(10, -30, 6, 0, TAU); g.fill();
  if (B.demon || S.fangs) { g.fillStyle = WHITE; for (const x of [17, 23]) { g.beginPath(); g.moveTo(x, -21); g.lineTo(x + 2, -13); g.lineTo(x + 4, -21); g.fill(); } }
  // tilak
  if (S.tilak === '3') { g.strokeStyle = 'rgba(255,252,240,.95)'; g.lineWidth = 1.8; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(8, -66 + k * 4); g.lineTo(22, -64 + k * 4); g.stroke(); } g.fillStyle = VERM; g.beginPath(); g.arc(15, -63, 2, 0, TAU); g.fill(); }
  else if (S.tilak === 'u') { g.strokeStyle = 'rgba(255,252,240,.95)'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, -72); g.quadraticCurveTo(14, -58, 20, -72); g.stroke(); g.strokeStyle = VERM; g.beginPath(); g.moveTo(15, -70); g.lineTo(15, -61); g.stroke(); }
  else if (S.tilak === 'flame' || S.royal) { g.fillStyle = VERM; g.beginPath(); g.ellipse(16, -62, 1.8, 4, 0, 0, TAU); g.fill(); }
  if (S.third_eye) { g.fillStyle = VERM; g.beginPath(); g.ellipse(17, -64, 2.4, 5, 0, 0, TAU); g.fill(); ink(g, P2(q => q.ellipse(17, -64, 2.4, 5, 0, 0, TAU)), 1); }
  // ear with a gold ring
  const ear = P2(q => q.ellipse(-8, -40, 6, 9, 0, 0, TAU)); paint(g, ear, sk, skD, 2, 1.8);
  if (S.jewelry !== 'none') { const er = P2(q => q.arc(-8, -26, 5.5, 0, TAU)); leaf(g, er, [-14, -32, 12, 12], { lw: 1.6, squares: false, rim: false }); }
  if (S.mustache || (S.beard && S.beard !== 'none' && S.beard !== 'None')) { g.strokeStyle = S.beard === 'white' ? '#e8e2d4' : '#2a1d18'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(14, -25); g.quadraticCurveTo(22, -28, 28, -23); g.stroke(); }
}
function beard(g, S) {
  if (!S.beard || S.beard === 'none' || S.beard === 'None') return;
  const col = S.beard === 'white' ? '#e8e2d4' : '#2a1d18', long = S.head === 'sage' || S.beard === 'white';
  const b = P2(q => { q.moveTo(-14, -28); q.bezierCurveTo(-8, -8, 0, long ? 30 : 4, 10, long ? 44 : 8); q.bezierCurveTo(16, long ? 26 : 2, 26, -6, 27, -22); q.bezierCurveTo(18, -14, 4, -14, -14, -28); q.closePath(); });
  paint(g, b, col, dark(col, .75), 4, 2.2);
  g.save(); g.clip(b); g.strokeStyle = S.beard === 'white' ? 'rgba(160,150,140,.6)' : 'rgba(90,70,60,.6)'; g.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-6 + k * 6, -18); g.quadraticCurveTo(-2 + k * 5, 4, 6 + k * 2, long ? 36 : 6); g.stroke(); } g.restore();
}
function hairBack(g, S, B, long = true) {
  const col = S.hairCol, h = long ? P2(q => { q.moveTo(-6, -74); q.bezierCurveTo(-30, -74, -36, -46, -34, -20); q.bezierCurveTo(-34, 20, -40, 52, -30, 70); q.bezierCurveTo(-18, 60, -14, 20, -10, -12); q.closePath(); })
    : P2(q => { q.moveTo(-6, -74); q.bezierCurveTo(-30, -74, -38, -46, -34, -18); q.bezierCurveTo(-38, -6, -34, 8, -24, 6); q.bezierCurveTo(-26, -2, -20, -6, -18, -10); q.bezierCurveTo(-14, -2, -6, 0, -4, -8); q.bezierCurveTo(-8, -20, -8, -30, -6, -40); q.closePath(); });
  paint(g, h, col, dark(col, .6), 5, 2.2);
  g.save(); g.clip(h); g.strokeStyle = col === '#2a1d18' ? 'rgba(120,90,70,.55)' : 'rgba(150,140,120,.6)'; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-20 - k * 3, -60); g.bezierCurveTo(-28 - k * 2, -20, -30 - k * 2, 20, -32, 60); g.stroke(); } g.restore();
}
function hairCap(g, S) { const col = S.hairCol, c = P2(q => { q.moveTo(-24, -44); q.bezierCurveTo(-26, -70, -4, -84, 16, -76); q.bezierCurveTo(26, -72, 28, -64, 26, -58); q.bezierCurveTo(14, -66, -4, -62, -12, -50); q.bezierCurveTo(-14, -44, -18, -40, -24, -44); q.closePath(); }); paint(g, c, col, dark(col, .6), 4, 2.2); }
function crown(g, S, tall = 1) {   // a kirita mukut: tiered, pointed, of leaf, set with vermilion stones and pearls
  const H = 78 * tall, p = P2(q => { q.moveTo(-22, -66); q.lineTo(-20, -82); q.bezierCurveTo(-18, -66 - H * .55, -8, -66 - H * .9, 0, -66 - H); q.bezierCurveTo(8, -66 - H * .9, 20, -66 - H * .55, 24, -82); q.lineTo(26, -66); q.closePath(); });
  leaf(g, p, [-24, -70 - H, 52, H + 6], { lw: 2.4, rimW: 4, squares: false });
  g.strokeStyle = 'rgba(100,54,6,.6)'; g.lineWidth = 1.6; for (const y of [-80, -66 - H * .45, -66 - H * .72]) { g.beginPath(); g.moveTo(-20, y); g.quadraticCurveTo(2, y - 5, 24, y); g.stroke(); }
  const band = P2(q => q.rect(-23, -76, 50, 11)); leaf(g, band, [-23, -76, 50, 11], { lw: 2, squares: false, rim: false });
  for (const x of [-12, 2, 16]) { const st = P2(q => q.ellipse(x, -70.5, 3.6, 3.6, 0, 0, TAU)); paint(g, st, VERM, null, 0, 1.2); }
  pearls(g, 2, -66 - H * .6, 9, 6, 1.4, .9); const top = P2(q => q.arc(0, -70 - H, 5, 0, TAU)); paint(g, top, VERM, null, 0, 1.4);
  for (const s of [-1, 1]) { const fl = P2(q => { q.moveTo(2 + s * 22, -74); q.bezierCurveTo(2 + s * 38, -84, 2 + s * 40, -100, 2 + s * 30, -108); q.bezierCurveTo(2 + s * 30, -96, 2 + s * 26, -86, 2 + s * 20, -82); q.closePath(); }); leaf(g, fl, [-40, -110, 84, 40], { lw: 1.8, squares: false, rim: false }); }
  gpush(g, 2, -66 - H * .5, 50, 1);
}
function headgear(g, S, B, stage) {   // stage 0: behind the face, 1: in front
  const hd = S.head;
  if (stage === 0) {
    if (['mukut', 'krishna', 'hair', 'tiara', 'band', 'horns'].includes(hd)) hairBack(g, S, B, !!B.skirt);   // women: long hair down the back; men: curls to the shoulder
    if (hd === 'veil') { const v = P2(q => { q.moveTo(-6, -84); q.bezierCurveTo(-40, -84, -46, -40, -44, 0); q.bezierCurveTo(-44, 40, -50, 80, -40, 110); q.lineTo(-10, 110); q.bezierCurveTo(-18, 60, -20, 10, -16, -20); q.closePath(); }); paint(g, v, S.sareeCol, dark(S.sareeCol, .7), 6, 2.2); }
    if (hd === 'shiva' || hd === 'sage' || hd === 'jata') { const j = P2(q => { q.moveTo(-10, -70); q.bezierCurveTo(-36, -70, -40, -30, -36, 10); q.bezierCurveTo(-34, 40, -26, 60, -18, 70); q.bezierCurveTo(-14, 40, -14, 0, -6, -30); q.closePath(); }); paint(g, j, S.hairCol, dark(S.hairCol, .6), 4, 2.2); }
    return;
  }
  if (hd === 'mukut') { hairCap(g, S); crown(g, S, 1); }
  else if (hd === 'krishna') { hairCap(g, S); crown(g, S, .78);
    const st = P2(q => { q.moveTo(-4, -116); q.quadraticCurveTo(-16, -150, -8, -180); }); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(st);
    const fe = P2(q => q.ellipse(-10, -184, 10, 18, -.2, 0, TAU)); paint(g, fe, VERDI, VERDI_D, 4, 1.8); const ey = P2(q => q.ellipse(-10, -186, 5, 8, -.2, 0, TAU)); paint(g, ey, LAPIS_L, null, 0, 1.2);
    const ey2 = P2(q => q.ellipse(-10, -187, 2.4, 3.6, -.2, 0, TAU)); leaf(g, ey2, [-13, -191, 6, 8], { lw: 1, squares: false, rim: false }); }
  else if (hd === 'tiara') { hairCap(g, S); const bun = P2(q => q.arc(-26, -56, 14, 0, TAU)); paint(g, bun, S.hairCol, dark(S.hairCol, .6), 4, 2); pearls(g, -26, -56, 15, 10, 1.4, .9);
    const t = P2(q => { q.moveTo(-14, -72); q.lineTo(-8, -90); q.lineTo(0, -78); q.lineTo(8, -96); q.lineTo(14, -78); q.lineTo(22, -88); q.lineTo(24, -70); q.quadraticCurveTo(4, -76, -14, -72); q.closePath(); }); leaf(g, t, [-14, -96, 40, 28], { lw: 1.8, squares: false });
    const st = P2(q => q.arc(8, -80, 3.2, 0, TAU)); paint(g, st, VERM, null, 0, 1.2); gpush(g, 6, -82, 34, 1); }
  else if (hd === 'shiva' || hd === 'sage' || hd === 'jata') {
    const bun = P2(q => { q.moveTo(-18, -66); q.bezierCurveTo(-24, -110, -8, -128, 4, -126); q.bezierCurveTo(18, -122, 20, -96, 14, -70); q.closePath(); }); paint(g, bun, S.hairCol, dark(S.hairCol, .6), 5, 2.4);
    g.save(); g.clip(bun); g.strokeStyle = S.hairCol === '#2a1d18' ? 'rgba(120,90,70,.6)' : 'rgba(150,140,120,.6)'; g.lineWidth = 1.8; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-2, -96, 8 + k * 6, Math.PI * .9, Math.PI * 2.1); g.stroke(); } g.restore();
    hairCap(g, S);
    if (hd === 'shiva') { const mo = P2(q => { q.arc(10, -112, 11, -.4, Math.PI + .4); q.arc(12, -116, 8, Math.PI + .3, -.3, true); q.closePath(); }); paint(g, mo, '#f4f0e4', '#bcc6d8', 2, 1.6);
      g.strokeStyle = 'rgba(160,200,240,.9)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-6, -124); g.bezierCurveTo(-14, -140, 0, -150, -6, -164); g.stroke(); }
    else if (S.beard !== 'white' && S.head === 'sage') { /* black-haired sage */ }
  }
  else if (hd === 'turban') { const tu = P2(q => { q.moveTo(-24, -54); q.bezierCurveTo(-30, -82, -10, -100, 10, -96); q.bezierCurveTo(28, -92, 32, -72, 26, -56); q.bezierCurveTo(10, -64, -10, -62, -24, -54); q.closePath(); });
    const tc = CLOTH[S.dhoti] && S.dhoti !== 'white' ? CLOTH[S.dhoti] : CLOTH.saffron; paint(g, tu, tc, dark(tc, .7), 6, 2.4);
    g.save(); g.clip(tu); g.strokeStyle = rgbaInk(.4); g.lineWidth = 1.8; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-28, -60 - k * 9); g.quadraticCurveTo(2, -72 - k * 9, 30, -62 - k * 8); g.stroke(); } g.restore();
    const j = P2(q => q.ellipse(14, -76, 4, 6, 0, 0, TAU)); leaf(g, j, [10, -82, 8, 12], { lw: 1.4, squares: false, rim: false }); pearls(g, 14, -76, 8, 8, 1.2, .9); }
  else if (hd === 'band') { hairCap(g, S); leafCord(g, P2(q => { q.moveTo(-24, -58); q.quadraticCurveTo(2, -70, 26, -60); }), 5, { ink: 2 }); }
  else if (hd === 'shikha') { const c = P2(q => { q.moveTo(-24, -46); q.bezierCurveTo(-26, -70, -4, -82, 16, -76); q.bezierCurveTo(24, -72, 26, -66, 26, -62); q.bezierCurveTo(10, -70, -10, -64, -24, -46); q.closePath(); }); paint(g, c, dark(S.skinCol, .85), null, 0, 2);
    const tf = P2(q => { q.moveTo(-14, -76); q.bezierCurveTo(-26, -92, -30, -70, -36, -60); q.bezierCurveTo(-28, -70, -20, -74, -14, -76); q.closePath(); }); paint(g, tf, '#2a1d18', null, 0, 1.6); }
  else if (hd === 'veil') { const v = P2(q => { q.moveTo(-26, -40); q.bezierCurveTo(-30, -76, -6, -90, 18, -82); q.bezierCurveTo(28, -78, 30, -70, 28, -66); q.bezierCurveTo(10, -76, -10, -70, -18, -40); q.closePath(); }); paint(g, v, S.sareeCol, dark(S.sareeCol, .7), 5, 2.2);
    leafCord(g, P2(q => { q.moveTo(28, -66); q.bezierCurveTo(10, -76, -10, -70, -18, -40); }), 3.5, { ink: 1.6 }); }
  else if (hd === 'horns') { hairCap(g, S); for (const s of [-1, 1]) { const h = P2(q => { q.moveTo(-2 + s * 10, -72); q.bezierCurveTo(s * 26, -90, s * 34, -110, s * 22, -124); q.bezierCurveTo(s * 20, -104, s * 10, -92, 4 + s * 2, -76); q.closePath(); }); paint(g, h, '#efe6d2', '#b8a888', 3, 1.8); } }
  else hairCap(g, S);
}
function aureole(g, S, hk) {   // a round gold glory behind the head (gods): vermilion ring, pearls, punched rays
  const cx = 2, cy = -48, R = 74;
  const ring = P2(q => q.arc(cx, cy, R + 9, 0, TAU)), disc = P2(q => q.arc(cx, cy, R, 0, TAU));
  const rc = S.halo === 'blue' ? ULTRA : VERM;
  g.fillStyle = rc; g.fill(ring); rimShade(g, ring, S.halo === 'blue' ? ULTRA_D : VERM_D, 4); ink(g, ring, 2.2); maskErase(g, ring);
  leaf(g, disc, [cx - R, cy - R, R * 2, R * 2], { lw: 1.8, rimW: 5, dim: .05, scale: .5 });
  g.save(); g.clip(disc); g.strokeStyle = 'rgba(100,54,6,.5)'; g.lineWidth = 1.6;
  for (let a = 0; a < 24; a++) { const an = a / 24 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(an) * R * .42, cy + Math.sin(an) * R * .42); g.lineTo(cx + Math.cos(an) * R * .92, cy + Math.sin(an) * R * .92); g.stroke(); }
  g.restore(); pearls(g, cx, cy, R + 4.5, 30, 1.8, .9);
  gpush(g, cx, cy - R * .4, R * 1.1, 1.1);
}
function head(g, S, B) {
  headgear(g, S, B, 0);
  const nk = P2(q => q.rect(-8, -14, 16, 22)); paint(g, nk, S.skinCol, dark(S.skinCol, .78), 3, 2);
  face(g, S, B); beard(g, S); headgear(g, S, B, 1);
}
function tail(g, S, t) {
  const sw = .1 * Math.sin((t || 0) * 1.7), pts = [[-18, 16], [-60, 30 + 10 * sw], [-104, 4], [-112, -50 + 20 * sw], [-96, -96], [-108, -124]];
  const tp = tubePath(pts, [14, 13, 12, 11, 9, 6]); paint(g, tp, S.skinCol, dark(S.skinCol, .78), 4, 2.2);
}

// ———————————————————————————————— the whole figure ————————————————————————————————
// pose: {x, y (waist), rot, head, face (+1 right / −1 left), handF, handB (palm targets from each shoulder), bendF, bendB, legF/legB [thigh, knee], kneel, scale, alpha, t, holding}
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const T_ = (x, y) => [1, 0, 0, 1, x, y], R_ = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0], S_ = (a, b = a) => [a, 0, 0, b, 0, 0];
const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
export function drawPuppet(g, Cam, id, pose) {
  const P = CAST[id], S = P.S, B = P.B, k0 = B.k;
  const p = { rot: 0, head: 0, waist: 0, face: 1, handF: [10, 96], handB: [-4, 98], bendF: 1, bendB: 1, legF: [-.04, .06], legB: [.06, .04], scale: 1, kneel: 0, ...pose };
  const bw = B.broad * (S.broad ? 1.12 : 1), shF = [14 * bw, -108], shB = [-6 * bw, -112], neck = [2, -126];
  const MW = mul(Cam, mul(T_(p.x, p.y), mul(S_(p.face * p.scale * k0, p.scale * k0), R_(p.rot))));
  const zk = Math.hypot(MW[0], MW[1]); setZoom(zk * 1.6);
  g.save(); g.globalCompositeOperation = 'source-over'; if (p.alpha != null) g.globalAlpha = clamp(p.alpha);
  g.setTransform(...MW);
  const Mhead = mul(MW, mul(T_(...neck), mul(R_(p.head), S_(B.hk))));
  // the glory behind a god's head
  if (S.halo) { g.setTransform(...Mhead); aureole(g, S, B.hk); g.setTransform(...MW); }
  // extra arms (four-armed gods): raised behind, holding their items
  const hold = (side, w, ang, name) => { if (!name) return; drawItem(g, name, w, ang, p.face); };
  if (S.arms === 4) for (const [a, nm, sh] of [[-2.3, 'item_ul', shB], [-.95 + .05 * Math.sin((p.t || 0) * 1.3), 'item_ur', shF]]) {
    const tgt = [Math.cos(a) * 100, Math.sin(a) * 100]; const r = arm(g, S, [sh[0], sh[1] + 8], tgt, a < -1.5 ? -1 : 1, false, null); hold(0, r.palm, r.ang, S[nm]);
  }
  const rB = arm(g, S, shB, p.handB, p.bendB, false, B.skirt ? S.blouseCol : S.topCol);
  if (!p.noItemB) hold(0, rB.palm, rB.ang, S.item_l);
  if (S.tail || B.monkey) tail(g, S, p.t);
  if (B.legs) legs(g, S, p); else robe(g, S, B, p.kneel);
  torso(g, S, B);
  const Mw = MW;
  if (S.heads > 1) for (const [dx, dy, s] of [[-70, 14, .62], [62, 14, .62], [-40, 4, .74], [34, 4, .74]]) { g.setTransform(...mul(Mhead, mul(T_(dx, dy), S_(s)))); head(g, S, B); }
  g.setTransform(...Mhead); head(g, S, B); g.setTransform(...Mw);
  const rF = arm(g, S, shF, p.handF, p.bendF, true, B.skirt ? S.blouseCol : S.topCol);
  if (!p.noItemF) hold(1, rF.palm, rF.ang, S.item_r);
  if (p.holdingName) hold(1, rF.palm, rF.ang, p.holdingName);
  g.restore();
  return { rods: [ap(MW, 4, -120)], chest: ap(MW, 2, -80), head: ap(Mhead, 4, -44), handF: ap(MW, ...rF.palm), handB: ap(MW, ...rB.palm), k: zk, top: ap(Mhead, 0, -120)[1] };
}
