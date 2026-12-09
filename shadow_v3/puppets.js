// Jointed hide puppets for "Nachiketa": the boy, his father Vajashravas, Yama, and the thin cows.
// All built facing right, local units = screen px at camera 1×, origin = waist pivot; rotation in radians, positive = clockwise, 0 = hanging down.
import { piece, drawPiece, fill, cut, cutLine, ink, within, smooth, poly, scalesOpen, lattice, coin, cloud, beads, beadLine, plum, meander, cutTaper, flameTongue, rivet, DYE } from './carve.js';

// ================= Matrices =================
export const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
export const T = (x, y) => [1, 0, 0, 1, x, y];
export const R = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; };
export const S = (kx, ky = kx) => [kx, 0, 0, ky, 0, 0];
export const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
const set = (g, M) => g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
const dp = (g, M, pc) => { set(g, M); drawPiece(g, pc); };

// Two-bone IK in local coordinates: shoulder s → palm p; returns the rotations (0 = hanging) of upper arm and forearm
function ik(s, p, L1, L2, bend) {
  let dx = p[0] - s[0], dy = p[1] - s[1], d = Math.hypot(dx, dy);
  d = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - .3, d));
  const phi = Math.atan2(dy, dx), al = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const a1 = phi + bend * al, e = [s[0] + Math.cos(a1) * L1, s[1] + Math.sin(a1) * L1];
  const a2 = Math.atan2(p[1] - e[1], p[0] - e[0]);
  return [a1 - Math.PI / 2, a2 - Math.PI / 2];
}

const SKIN = '#c98d4e', SKIN_D = '#a8703a', SAFF = '#d65a12', TURM = '#e0a51e', VERM = '#b8211a', OCHRE = '#c98a26', INDIGO = '#1f4f78', INDIGO_D = '#173a5c', YFACE = '#2a5a6a';

// ================= Generic pieces =================
function armPieces(col, cuff, len1, len2, w, seed, opt = {}) {
  const ua = piece([-w - 14, -w - 6, w + 14, len1 + w + 4], g => {
    const sl = q => smooth(q, [[-w, -2], [w, -2], [w * .92, len1], [-w * .9, len1]]);
    fill(g, col, sl); fill(g, col, q => q.arc(0, len1, w * .8, 0, 7));
    if (opt.bare) { within(g, sl, () => { const b = q => q.rect(-w - 2, 14, 2 * w + 4, 9); fill(g, DYE.gold, b); beadLine(g, -w + 3, 18.5, w - 3, 18.5, 1.5, 5); }); }
    else within(g, sl, () => { if (opt.scales) scalesOpen(g, -w - 4, 10, w + 4, len1, 5); else for (let y = 12; y < len1 - 4; y += 9) cutLine(g, 1.6, q => { q.moveTo(-w + 3, y); q.quadraticCurveTo(0, y + 4, w - 3, y); }); });
    ink(g, 1.6, sl); ink(g, 1.4, q => q.arc(0, len1, w * .8, 0, 7));
    const gd = q => q.arc(0, 0, w * .95, 0, 7);
    fill(g, cuff, gd); cloud(g, 0, 0, w * .6, 0, 1.3); ink(g, 1.6, gd);
  }, { seed });
  const fa = piece([-w - 6, -w - 4, w + 6, len2 + 10], g => {
    const cf = q => smooth(q, [[-w * .82, -2], [w * .82, -2], [w * .7, len2 - 6], [-w * .65, len2 - 6]]);
    fill(g, col, q => q.arc(0, 0, w * .78, 0, 7)); fill(g, col, cf);
    within(g, cf, () => { if (opt.scales) scalesOpen(g, -w, 8, w, len2 - 10, 4.4); else if (!opt.bare) for (let y = 10; y < len2 - 12; y += 9) cutLine(g, 1.4, q => { q.moveTo(-w * .6, y); q.quadraticCurveTo(0, y + 3, w * .6, y); }); });
    ink(g, 1.5, cf); ink(g, 1.3, q => q.arc(0, 0, w * .78, 0, 7));
    const br = q => q.rect(-w * .72, len2 - 14, w * 1.44, 10);
    fill(g, cuff, br); within(g, br, () => beadLine(g, -w * .6, len2 - 9, w * .6, len2 - 9, 1.4, 4.5)); ink(g, 1.3, br);
  }, { seed: seed + 1 });
  const hand = piece([-14, -6, 20, 30], g => {
    const f = q => smooth(q, [[-7, -1], [7, -1], [12, 8], [13, 17], [8, 22], [-2, 23], [-8, 14]]);
    fill(g, opt.handCol || SKIN, f); cutLine(g, .8, q => { q.moveTo(3, 7); q.quadraticCurveTo(9, 10, 8, 17); }); cutLine(g, .8, q => { q.moveTo(-2, 12); q.lineTo(4, 18); });
    ink(g, 1.5, f);
  }, { seed: seed + 2 });
  return { ua, fa, hand };
}

// ================= Nachiketa =================
function boyHead() {
  return piece([-46, -122, 40, 10], g => {
    const front = [[10, -80], [17, -72], [20, -62], [21, -54], [24, -48], [30, -39], [26, -35], [25, -31], [27, -27], [23, -23], [24, -19], [20, -13], [16, -7], [8, -2]];
    const hair = q => smooth(q, [[10, -80], [-4, -86], [-22, -80], [-32, -62], [-33, -40], [-27, -18], [-16, -4], [-4, 0], [-7, -14], [-6, -34], [2, -58], [12, -70]]);
    fill(g, DYE.ink, hair);
    within(g, hair, () => { for (let k = 0; k < 6; k++) cutLine(g, .8, q => { q.moveTo(4 - k * 5, -78); q.quadraticCurveTo(-18 - k * 1.5, -56 + k * 2, -12 - k * 2.5, -8 + k); }); });
    // Topknot (shikha) with a carved ring and a saffron tie
    const bun = q => q.arc(-16, -90, 11, 0, 7);
    fill(g, DYE.ink, bun); cut(g, q => { q.arc(-16, -90, 6, 0, 7); q.arc(-16, -90, 3.5, 0, 7, true); }, 'nonzero');
    fill(g, SAFF, q => poly(q, [[-27, -94], [-40, -104], [-42, -96], [-29, -89]])); ink(g, 1.1, q => poly(q, [[-27, -94], [-40, -104], [-42, -96], [-29, -89]]));
    // Open-cut face: only the profile line and thin strips for the features are left of the hide
    ink(g, 2.4, q => smooth(q, front, false));
    ink(g, 1.4, q => { q.moveTo(16, -7); q.quadraticCurveTo(4, -6, -5, -20); });                 // jaw
    ink(g, 1.6, q => { q.moveTo(9, -53); q.quadraticCurveTo(15, -56, 21, -53); });               // brow
    ink(g, 1.3, q => { q.moveTo(10, -46); q.quadraticCurveTo(15, -49, 20, -46); q.quadraticCurveTo(15, -43.5, 10, -46); });   // eye
    g.beginPath(); g.arc(16, -46.3, 1.9, 0, 7); g.fillStyle = DYE.ink; g.fill();
    ink(g, 1.2, q => { q.moveTo(24.5, -27); q.lineTo(19, -26); });                              // mouth
    ink(g, 1.1, q => { q.moveTo(19, -62); q.lineTo(19, -70); }, VERM);                           // tilak
    ink(g, 1.5, q => { q.moveTo(-4, -44); q.bezierCurveTo(-11, -45, -12, -32, -5, -32); });     // ear
    const ring = q => q.arc(-6, -26, 4.5, 0, 7); fill(g, DYE.gold, ring); cut(g, q => q.arc(-6, -26, 2.4, 0, 7)); ink(g, 1, ring);
    // neck strip ties the open face to the hair
    ink(g, 2.2, q => { q.moveTo(8, -2); q.lineTo(-4, 0); });
  }, { seed: 31 });
}
function boyTorso() {
  return piece([-28, -112, 32, 12], g => {
    const body = q => smooth(q, [[-15, 6], [-17, -30], [-19, -62], [-14, -84], [-4, -92], [10, -93], [18, -86], [22, -64], [20, -30], [15, 6]]);
    fill(g, SKIN, body);
    // Lotus lattice over the heart: the window the inner flame shines through
    within(g, body, () => {
      const cx = 3, cy = -56;
      cut(g, q => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; q.moveTo(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5); q.quadraticCurveTo(cx + Math.cos(a - .45) * 13, cy + Math.sin(a - .45) * 13, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); q.quadraticCurveTo(cx + Math.cos(a + .45) * 13, cy + Math.sin(a + .45) * 13, cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5); q.closePath(); } }, 'nonzero');
      cut(g, q => q.arc(cx, cy, 2.6, 0, 7));
      ink(g, 1, q => q.arc(cx, cy, 18, 0, 7), DYE.brown);
      for (let k = 0; k < 6; k++) cutLine(g, 1, q => { const y = -26 + k * 5; q.moveTo(-12, y); q.quadraticCurveTo(2, y + 2, 14, y); });   // belly folds
      ink(g, 1.3, q => { q.moveTo(15, -86); q.quadraticCurveTo(0, -50, -14, -4); }, '#f4ead2');   // sacred thread
      ink(g, .7, q => { q.moveTo(15, -86); q.quadraticCurveTo(0, -50, -14, -4); }, DYE.brown);
    });
    const neck = q => poly(q, [[-6, -90], [8, -91], [7, -104], [-5, -104]]); fill(g, SKIN, neck); ink(g, 1.4, neck);
    ink(g, 2.2, body);
    const sash = q => poly(q, [[-17, -8], [19, -8], [17, 8], [-16, 8]]);
    fill(g, TURM, sash); within(g, sash, () => { for (let x = -11; x < 15; x += 8) coin(g, x, 0, 3.2); }); ink(g, 1.4, sash);
  }, { seed: 32 });
}
const BTH = 64, BSH = 70;
function boyHip() {
  return piece([-24, -10, 26, 40], g => {
    const d = q => smooth(q, [[-18, -6], [20, -6], [22, 18], [14, 34], [-12, 34], [-20, 16]]);
    fill(g, SAFF, d); within(g, d, () => { for (let x = -14; x < 20; x += 6) cutLine(g, 1.6, q => { q.moveTo(x, 2); q.lineTo(x + 2, 30); }); }); ink(g, 1.6, d);
  }, { seed: 33 });
}
function boyThigh() {
  return piece([-18, -10, 18, BTH + 12], g => {
    const d = q => smooth(q, [[-14, -6], [14, -6], [14, BTH - 10], [12, BTH + 4], [-12, BTH + 4], [-14, BTH - 10]]);
    fill(g, SAFF, d);
    within(g, d, () => { for (let x = -10; x < 14; x += 6) cutLine(g, 1.5, q => { q.moveTo(x, 0); q.lineTo(x + 1, BTH - 12); }); const b = q => q.rect(-16, BTH - 10, 32, 16); fill(g, TURM, b); meander(g, -14, BTH + 1, 14, 3.4, 1.1); });
    ink(g, 1.6, d);
  }, { seed: 34 });
}
function boyShin() {
  return piece([-12, -10, 34, BSH + 14], g => {
    const s = q => smooth(q, [[-8, -4], [8, -4], [9, 20], [6, BSH - 8], [8, BSH - 2], [28, BSH + 2], [30, BSH + 8], [-8, BSH + 8], [-7, BSH - 10], [-9, 22]]);
    fill(g, SKIN, s); within(g, s, () => { beadLine(g, -6, BSH - 10, 7, BSH - 10, 1.4, 4.2); cutLine(g, .9, q => { q.moveTo(-2, 8); q.quadraticCurveTo(4, 24, 0, 40); }); });
    ink(g, 1.6, s);
  }, { seed: 35 });
}
// ================= Vajashravas (the father) =================
function fatherHead() {
  const K = 1.25;
  return piece([-50 * K, -150 * K, 40 * K, 40 * K], g => {
    g.scale(K, K);
    // Matted hair piled high (jata) with a string of rudraksha beads
    const jata = q => smooth(q, [[8, -78], [0, -96], [-6, -118], [-18, -132], [-34, -126], [-38, -106], [-34, -84], [-32, -58], [-30, -36], [-22, -14], [-8, -10], [-6, -36], [-2, -60]]);
    fill(g, DYE.ink, jata);
    within(g, jata, () => { cloud(g, -22, -112, 9, 1, 1.3); cloud(g, -20, -88, 7, 3, 1.2, -1); for (let k = 0; k < 5; k++) cutLine(g, .9, q => { q.moveTo(-28 + k * 3, -70); q.quadraticCurveTo(-34 + k * 4, -48, -24 + k * 3, -20); }); beadLine(g, -34, -100, 2, -92, 1.7, 5.5); });
    // Solid face: dyed hide, the features carved through it
    const face = q => smooth(q, [[8, -80], [15, -72], [18, -62], [19, -54], [22, -48], [29, -39], [25, -35], [24, -31], [22, -28], [-4, -24], [-6, -40], [-2, -60]]);
    fill(g, '#d9a362', face);
    within(g, face, () => {
      for (let k = 0; k < 3; k++) cutLine(g, 1.3, q => { q.moveTo(4, -73 + k * 4); q.lineTo(16, -72 + k * 4); });   // tripundra on the brow
      cut(g, q => { q.moveTo(9, -47); q.quadraticCurveTo(14, -51, 20, -47); q.quadraticCurveTo(14, -44, 9, -47); });     // eye slit
    });
    g.beginPath(); g.arc(15, -47.2, 1.7, 0, 7); g.fillStyle = DYE.ink; g.fill();
    ink(g, 2.6, q => { q.moveTo(6, -55); q.quadraticCurveTo(13, -60, 21, -55); });   // heavy brow
    ink(g, 2, face);
    // Long beard: ink with tapered slits
    const beard = q => smooth(q, [[24, -31], [22, -24], [18, -10], [16, 8], [8, 28], [-2, 34], [-6, 14], [-8, -10], [-6, -26], [4, -30]]);
    fill(g, DYE.ink, beard);
    within(g, beard, () => { for (let k = 0; k < 6; k++) cutTaper(g, [[14 - k * 3.2, -22], [12 - k * 3.6, -4], [8 - k * 3.4, 16], [4 - k * 2.5, 28]], 2.2); });
    ink(g, 2.2, q => { q.moveTo(24, -31); q.quadraticCurveTo(14, -28, 6, -33); }, '#2a160c');   // moustache
    // Ear with a large ring
    ink(g, 1.4, q => { q.moveTo(-6, -48); q.bezierCurveTo(-13, -49, -13, -36, -6, -36); });
  }, { seed: 41 });
}
function fatherTorso() {
  return piece([-40, -150, 44, 12], g => {
    const body = q => smooth(q, [[-24, 6], [-28, -40], [-30, -88], [-24, -118], [-10, -132], [10, -134], [24, -124], [34, -100], [36, -60], [30, -20], [24, 6]]);
    fill(g, VERM, body);
    within(g, body, () => {
      // Ochre shawl draped from the back shoulder across the chest
      const shawl = q => poly(q, [[-30, -120], [-8, -134], [40, -40], [36, -16], [22, -20]]);
      fill(g, OCHRE, shawl); within(g, shawl, () => lattice(g, -30, -134, 44, -14, 10, 2)); ink(g, 1.6, shawl);
      for (let y = -100; y < 0; y += 12) cutLine(g, 1.6, q => { q.moveTo(-24, y); q.quadraticCurveTo(-14, y + 5, -4, y + 2); });
    });
    ink(g, 2.3, body);
    // Rudraksha necklace
    const pts = []; for (let k = 0; k < 11; k++) { const a = .3 + k / 10 * 2.2; pts.push([4 + Math.cos(a) * 20, -122 + Math.sin(a) * 26]); }
    for (const [x, y] of pts) { fill(g, '#5a2a14', q => q.arc(x, y, 3.3, 0, 7)); }
    beads(g, pts, 1.3);
    const neck = q => poly(q, [[-8, -128], [12, -130], [10, -144], [-6, -144]]); fill(g, '#d9a362', neck); ink(g, 1.4, neck);
    const belt = q => poly(q, [[-25, -10], [30, -10], [28, 6], [-24, 6]]); fill(g, OCHRE, belt); within(g, belt, () => { for (let x = -18; x < 26; x += 9) coin(g, x, -2, 3.4); }); ink(g, 1.4, belt);
  }, { seed: 42 });
}
function fatherRobe() {
  return piece([-56, -10, 70, 246], g => {
    const robe = q => smooth(q, [[-26, -6], [28, -6], [36, 70], [46, 160], [50, 222], [-40, 222], [-38, 150], [-34, 70]]);
    fill(g, VERM, robe);
    within(g, robe, () => {
      for (let x = -30; x < 46; x += 10) cutLine(g, 2.4, q => { q.moveTo(x * .6, 8); q.lineTo(x, 200); });
      const hem = q => q.rect(-60, 196, 120, 30); fill(g, OCHRE, hem); for (let x = -36; x < 48; x += 12) coin(g, x, 210, 4.2);
    });
    ink(g, 2, robe);
    // Wooden sandals (padukas) peeking under the hem
    for (const dx of [-14, 18]) { const p = q => poly(q, [[dx - 14, 222], [dx + 30, 222], [dx + 32, 232], [dx - 14, 232]]); fill(g, DYE.brown, p); ink(g, 1.3, p); fill(g, DYE.ink, q => q.arc(dx + 20, 219, 4, 0, 7)); }
  }, { seed: 43 });
}
// Ladle (sruva) held by the father at the fire
function ladle() {
  return piece([-8, -10, 118, 16], g => {
    ink(g, 4, q => { q.moveTo(0, 0); q.lineTo(96, 0); }, DYE.brown);
    const cup = q => q.ellipse(104, 1, 14, 8, 0, 0, 7); fill(g, DYE.gold, cup); cut(g, q => q.ellipse(104, -1, 8, 3.5, 0, 0, 7)); ink(g, 1.3, cup);
  }, { seed: 44 });
}
// ================= Yama =================
function yamaHead() {
  const K = 1.35;
  return piece([-62 * K, -172 * K, 50 * K, 26 * K], g => {
    g.scale(K, K);
    // Tall crown with buffalo horns
    const crown = q => smooth(q, [[16, -66], [16, -100], [10, -128], [-2, -146], [-18, -146], [-30, -128], [-34, -100], [-34, -62]]);
    for (const [hx, dir] of [[-28, -1], [12, 1]]) {
      const horn = q => { q.moveTo(hx, -104); q.bezierCurveTo(hx + dir * 26, -110, hx + dir * 40, -128, hx + dir * 30, -156); q.bezierCurveTo(hx + dir * 30, -136, hx + dir * 20, -120, hx - dir * 2, -116); q.closePath(); };
      fill(g, DYE.ink, horn); within(g, horn, () => { for (let k = 0; k < 4; k++) cutLine(g, 1, q => { q.moveTo(hx + dir * (8 + k * 6), -108 - k * 6); q.lineTo(hx + dir * (12 + k * 6), -114 - k * 7); }); });
    }
    fill(g, DYE.gold, crown);
    within(g, crown, () => { lattice(g, -34, -146, 16, -100, 9, 1.8); const band = q => q.rect(-36, -92, 54, 24); fill(g, VERM, band); for (let x = -28; x < 14; x += 10) coin(g, x, -80, 4); });
    ink(g, 2, crown);
    fill(g, VERM, q => q.arc(-8, -150, 7, 0, 7)); cut(g, q => q.arc(-8, -150, 3, 0, 7));
    // Solid dark face, carved eye that glows, fierce brow, curled moustache
    const face = q => smooth(q, [[14, -76], [18, -66], [19, -56], [24, -48], [31, -40], [26, -35], [25, -30], [27, -24], [22, -18], [18, -8], [4, -2], [-8, -6], [-14, -30], [-12, -56], [-4, -74]]);
    fill(g, YFACE, face);
    within(g, face, () => {
      cut(g, q => q.ellipse(14, -50, 6.5, 4.2, -.1, 0, 7));
      cutLine(g, 1.4, q => { q.moveTo(26, -24); q.bezierCurveTo(18, -20, 10, -24, 6, -34); });
    });
    g.beginPath(); g.arc(15.5, -50, 2.4, 0, 7); g.fillStyle = DYE.ink; g.fill();
    fill(g, DYE.ink, q => smooth(q, [[4, -60], [14, -62], [24, -58], [22, -55], [12, -57], [4, -55]]));
    const mou = q => smooth(q, [[25, -31], [16, -30], [4, -32], [-6, -40], [-4, -34], [6, -26], [18, -26]]);
    fill(g, DYE.ink, mou);
    ink(g, 2.2, face);
    // Ear with a heavy gold ring
    ink(g, 1.6, q => { q.moveTo(-6, -52); q.bezierCurveTo(-14, -53, -14, -38, -6, -38); });
    const ring = q => q.arc(-9, -28, 7, 0, 7); fill(g, DYE.gold, ring); cut(g, q => q.arc(-9, -28, 4, 0, 7)); ink(g, 1.2, ring);
  }, { seed: 51 });
}
function yamaTorso() {
  return piece([-46, -176, 52, 14], g => {
    const body = q => smooth(q, [[-28, 6], [-34, -50], [-36, -110], [-28, -140], [-12, -156], [12, -158], [30, -146], [42, -118], [44, -70], [36, -24], [30, 6]]);
    fill(g, INDIGO, body);
    within(g, body, () => scalesOpen(g, -40, -120, 48, -16, 6.8));
    ink(g, 2.4, q => { q.moveTo(-34, -66); q.quadraticCurveTo(4, -56, 42, -66); });
    const cc = q => smooth(q, [[-30, -126], [-34, -114], [-22, -106], [-12, -114], [0, -104], [12, -114], [24, -106], [36, -116], [40, -128], [24, -150], [4, -158], [-16, -152]]);
    fill(g, DYE.gold, cc); within(g, cc, () => { for (const [x, y, f] of [[-22, -118, 1], [0, -118, -1], [22, -120, 1]]) cloud(g, x, y, 6, 1.2, 1.4, f); lattice(g, -16, -150, 26, -130, 8, 1.6); }); ink(g, 1.6, cc);
    ink(g, 2.4, body);
    const belt = q => poly(q, [[-30, -16], [34, -16], [32, 6], [-28, 6]]); fill(g, VERM, belt); within(g, belt, () => { for (let x = -22; x < 28; x += 10) coin(g, x, -5, 4); }); ink(g, 1.5, belt);
    const neck = q => poly(q, [[-10, -152], [12, -154], [10, -168], [-8, -168]]); fill(g, YFACE, neck); ink(g, 1.4, neck);
  }, { seed: 52 });
}
function yamaRobe() {
  return piece([-64, -10, 80, 276], g => {
    const robe = q => smooth(q, [[-30, -6], [32, -6], [42, 80], [54, 180], [60, 252], [-48, 252], [-44, 170], [-38, 80]]);
    fill(g, INDIGO_D, robe);
    within(g, robe, () => {
      lattice(g, -50, 30, 60, 170, 12, 2.2);
      const b = q => q.rect(-70, 196, 140, 34); fill(g, DYE.gold, b); meander(g, -46, 222, 58, 5, 1.6); for (let x = -40; x < 56; x += 13) coin(g, x, 206, 4.5);
      const mid = q => poly(q, [[-6, -4], [10, -4], [14, 190], [-4, 190]]); fill(g, VERM, mid); for (let y = 14; y < 180; y += 22) cloud(g, 4, y, 5, y, 1.3, (y / 22) % 2 ? 1 : -1);
    });
    ink(g, 2.2, robe);
    for (const dx of [-16, 22]) { const p = q => smooth(q, [[dx - 16, 250], [dx + 26, 248], [dx + 38, 256], [dx + 30, 262], [dx - 16, 262]]); fill(g, DYE.ink, p); }
  }, { seed: 53 });
}

// ================= Figure definitions =================
const FIG = {
  boy: { k: 1, neck: [3, -102], shF: [8, -84], shB: [-4, -86], rod: [2, -96], UA: 48, FA: 44, hipF: [5, 18], hipB: [-5, 18], legs: true, arm: [SKIN, DYE.gold, 48, 44, 9.5, 36, { bare: true }] },
  father: { k: 1, neck: [2, -140], shF: [14, -120], shB: [-2, -124], rod: [4, -132], UA: 60, FA: 56, robe: true, arm: [VERM, OCHRE, 60, 56, 11, 46, { handCol: '#d9a362' }] },
  yama: { k: 1, neck: [2, -164], shF: [18, -142], shB: [0, -146], rod: [6, -154], UA: 66, FA: 60, robe: true, arm: [INDIGO, DYE.gold, 66, 60, 14.5, 56, { scales: true, handCol: YFACE }] }
};
const P = {};
export function buildPuppets() {
  if (P.boy) return P;
  P.boy = { head: boyHead(), torso: boyTorso(), hip: boyHip(), thigh: boyThigh(), shin: boyShin(), ...armPieces(...FIG.boy.arm) };
  P.father = { head: fatherHead(), torso: fatherTorso(), robe: fatherRobe(), ladle: ladle(), ...armPieces(...FIG.father.arm) };
  P.yama = { head: yamaHead(), torso: yamaTorso(), robe: yamaRobe(), ...armPieces(...FIG.yama.arm) };
  P.cow = [0, 1, 2].map(cowPieces);
  return P;
}
export const BOY_STAND = 18 + BTH + BSH + 8;   // waist above the sole, standing (hip 18 + thigh + shin + sole)
export const BOY_KNEEL = 32;                     // waist above the ground, kneeling on the heels
export const ADULT_STAND = { father: 232, yama: 262 };

// pose: {x, y, rot, head, waist, face (+1 right / −1 left), handF:[dx,dy], handB:[dx,dy] (palm targets relative to each shoulder, local), bendF, bendB, hF, hB,
//        legF:[thigh, knee], legB:[thigh, knee], ladle, noose, alpha, blur, scale}
export function drawFigure(g, Cam, who, pose, opt = {}) {
  const F = FIG[who], Pc = P[who], p = { rot: 0, head: 0, waist: 0, face: 1, handF: [10, 90], handB: [-4, 92], bendF: 1, bendB: 1, legF: [-.04, .06], legB: [.06, .04], scale: 1, ...pose };
  const MW = mul(Cam, mul(T(p.x, p.y), mul(S(p.face * p.scale * F.k, p.scale * F.k), R(p.rot))));
  const L2 = F.FA + 16;
  const arm = (sh, tgt, bend, hA) => {
    const s = F[sh], [a1, a2] = ik(s, [s[0] + tgt[0], s[1] + tgt[1]], F.UA, L2, bend);
    const Mu = mul(MW, mul(T(...s), R(a1))), Mf = mul(Mu, mul(T(0, F.UA), R(a2 - a1))), Mh = mul(Mf, mul(T(0, F.FA), R(hA || 0)));
    return [Mu, Mf, Mh];
  };
  const [MuB, MfB, MhB] = arm('shB', p.handB, p.bendB, p.hB);
  const [MuF, MfF, MhF] = arm('shF', p.handF, p.bendF, p.hF);
  const Mhead = mul(MW, mul(T(...F.neck), R(p.head)));
  const Mlow = mul(MW, R(p.waist));
  const riv = [];
  g.save(); g.globalCompositeOperation = 'multiply';
  if (p.alpha != null) g.globalAlpha = p.alpha;
  if (p.blur) g.filter = `blur(${p.blur}px)`;
  dp(g, MuB, Pc.ua); dp(g, MfB, Pc.fa); dp(g, MhB, Pc.hand);
  if (who === 'yama' && p.noose !== false) drawNoose(g, MhB, opt.nooseSwing || 0);
  if (F.legs) {
    const leg = (hip, [a, k]) => { const Mt = mul(Mlow, mul(T(...F[hip]), R(a))), Ms = mul(Mt, mul(T(0, BTH), R(k))); return [Mt, Ms]; };
    const [MtB, MsB] = leg('hipB', p.legB), [MtF, MsF] = leg('hipF', p.legF);
    dp(g, MsB, Pc.shin); dp(g, MtB, Pc.thigh); dp(g, MsF, Pc.shin); dp(g, MtF, Pc.thigh); dp(g, Mlow, Pc.hip);
    riv.push(ap(MtB, 0, BTH), ap(MtF, 0, BTH), ap(Mlow, ...F.hipF));
  } else dp(g, Mlow, Pc.robe);
  dp(g, MW, Pc.torso); dp(g, Mhead, Pc.head);
  dp(g, MuF, Pc.ua); dp(g, MfF, Pc.fa);
  if (who === 'father' && p.ladle) dp(g, mul(MhF, mul(T(2, 14), R(-Math.PI / 2 + (p.ladleRot || 0)))), Pc.ladle);
  dp(g, MhF, Pc.hand);
  g.restore();
  const k = Math.hypot(MW[0], MW[1]);
  if (!p.blur && (p.alpha == null || p.alpha > .6)) {
    riv.push(ap(MW, ...F.neck), ap(MW, ...F.shB), ap(MW, ...F.shF), ap(MW, 0, 0), ap(MuB, 0, F.UA), ap(MfB, 0, F.FA), ap(MuF, 0, F.UA), ap(MfF, 0, F.FA));
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (const q of riv) rivet(g, q[0], q[1], 3.2 * k / p.scale); g.restore();
  }
  return { rods: [ap(MW, ...F.rod), ap(MhB, 0, 8), ap(MhF, 0, 8)], chest: who === 'boy' ? ap(MW, 3, -56) : ap(MW, 0, -80), k, MhB, MhF, head: ap(Mhead, 10, -40) };
}
function drawNoose(g, Mh, sw) {
  const a = ap(Mh, 2, 18), k = Math.hypot(Mh[0], Mh[1]);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = 'round';
  const L = 70 * k, ang = Math.PI / 2 + sw, b = [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L];
  g.strokeStyle = '#3a2210'; g.lineWidth = 3.4 * k;
  g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[0] + 8 * k, (a[1] + b[1]) / 2, b[0], b[1]); g.stroke();
  g.beginPath(); g.ellipse(b[0] + Math.cos(ang) * 26 * k, b[1] + Math.sin(ang) * 26 * k, 22 * k, 28 * k, sw, 0, 7); g.stroke();
  g.lineWidth = 1.2 * k; g.strokeStyle = '#7a4a22'; g.beginPath(); g.ellipse(b[0] + Math.cos(ang) * 26 * k, b[1] + Math.sin(ang) * 26 * k, 22 * k, 28 * k, sw, 0, 7); g.stroke();
  g.restore();
}

// Rods: bamboo rods off the cloth, soft and translucent (viewport coordinates)
export function drawRods(g, pts, ends, blur = 2.5, alpha = .62) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${blur}px)`; g.globalAlpha = alpha;
  pts.forEach((p, i) => {
    const e = ends[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); g.strokeStyle = '#2a1a10'; g.lineWidth = i === 0 ? 4.2 : 2.8; g.stroke();
    g.beginPath(); g.arc(p[0], p[1], i === 0 ? 4 : 3, 0, Math.PI * 2); g.fillStyle = '#2a1a10'; g.fill();
  });
  g.restore();
}

// ================= Thin cows =================
const COW_LEG = 128;
function cowPieces(v) {
  const patch = ['#8a5a2e', '#9a6234', '#7a4c28'][v], HIDE = '#c99350';
  const body = piece([-168, -96, 132, 60], g => {
    const b = q => smooth(q, [[-150, -40], [-132, -66], [-118, -58], [-84, -50], [-30, -44], [30, -52], [80, -70], [100, -76], [118, -56], [122, -14], [104, 28], [60, 44], [0, 48], [-60, 44], [-112, 36], [-146, 22], [-156, -8]]);
    fill(g, HIDE, b);
    within(g, b, () => {
      fill(g, patch, q => smooth(q, [[-150, -40], [-120, -60], [-90, -40], [-100, 0], [-140, 10]]));
      fill(g, patch, q => smooth(q, [[40, -50], [90, -70], [110, -40], [80, -10], [50, -20]]));
      // ribs: tapered slits curving down the flank
      for (let x = -40; x <= 66; x += 15) cutTaper(g, [[x, -36], [x - 6, -14], [x - 10, 8], [x - 8, 26]], 5.5);
      // hip and shoulder bones
      cloud(g, -122, -40, 11, 2, 2, 1); cloud(g, 92, -48, 9, 4, 1.8, -1);
      cutTaper(g, [[-140, -10], [-120, 4], [-96, 10]], 4);
      for (let x = -146; x < 110; x += 22) cutLine(g, 1.1, q => { q.moveTo(x, 40); q.lineTo(x + 6, 46); });
    });
    ink(g, 2.4, b);
    // bell on a cord
    ink(g, 1.6, q => { q.moveTo(112, -10); q.quadraticCurveTo(116, 14, 110, 28); }, DYE.ink);
    const bell = q => smooth(q, [[104, 28], [116, 28], [118, 42], [102, 42]]); fill(g, DYE.gold, bell); ink(g, 1.2, bell);
  }, { ss: 2.2, seed: 60 + v });
  const head = piece([-20, -70, 96, 58], g => {
    const h = q => smooth(q, [[0, -16], [20, -30], [44, -26], [66, -6], [82, 22], [84, 36], [70, 44], [56, 34], [30, 18], [4, 22], [-8, 6]]);
    fill(g, HIDE, h);
    within(g, h, () => { cut(g, q => q.ellipse(46, -4, 6, 3.6, .5, 0, 7)); cutLine(g, 1.2, q => { q.moveTo(74, 30); q.lineTo(80, 34); }); for (let k = 0; k < 3; k++) cutLine(g, 1, q => { q.moveTo(20 + k * 8, 0); q.lineTo(14 + k * 8, 12); }); });
    g.beginPath(); g.arc(47, -4, 2, 0, 7); g.fillStyle = DYE.ink; g.fill();
    ink(g, 2.2, h);
    const horn = q => { q.moveTo(28, -24); q.bezierCurveTo(26, -48, 14, -62, -2, -64); q.bezierCurveTo(10, -54, 16, -40, 20, -26); q.closePath(); };
    fill(g, DYE.ink, horn); within(g, horn, () => beadLine(g, 22, -30, 6, -56, 1.3, 7));
    const ear = q => smooth(q, [[14, -20], [-8, -26], [-16, -18], [4, -12]]); fill(g, patch, ear); ink(g, 1.4, ear);
    fill(g, VERM, q => q.arc(36, -22, 3.4, 0, 7));
  }, { ss: 2.2, seed: 63 + v });
  const leg = piece([-12, -8, 14, COW_LEG + 6], g => {
    const l = q => smooth(q, [[-8, -4], [8, -4], [6, 40], [4, 70], [6, 96], [4, COW_LEG - 12], [7, COW_LEG], [-7, COW_LEG], [-5, COW_LEG - 12], [-5, 96], [-4, 70], [-6, 40]]);
    fill(g, HIDE, l); within(g, l, () => cutLine(g, 1, q => { q.moveTo(0, 80); q.lineTo(0, 92); })); ink(g, 1.6, l);
    fill(g, DYE.ink, q => poly(q, [[-8, COW_LEG - 10], [8, COW_LEG - 10], [9, COW_LEG + 2], [-8, COW_LEG + 2]]));
  }, { ss: 2.2, seed: 66 + v });
  return { body, head, leg };
}
export const COW_Y = 905 - COW_LEG - 38;     // body origin above the ground
// pose: {x, y, ph (walk phase), head (nod), alpha, blur, scale}
export function drawCow(g, Cam, v, pose) {
  const C = P.cow[v], p = { scale: .92, head: 0, ph: 0, ...pose };
  const MW = mul(Cam, mul(T(p.x, p.y + Math.abs(Math.sin(p.ph)) * -3), S(p.scale)));
  g.save(); g.globalCompositeOperation = 'multiply'; if (p.alpha != null) g.globalAlpha = p.alpha; if (p.blur) g.filter = `blur(${p.blur}px)`;
  const legs = [[-128, 18, 0], [86, 26, Math.PI], [-110, 22, Math.PI], [70, 30, 0]];
  const riv = [];
  legs.forEach(([x, y, ph], i) => { const M = mul(MW, mul(T(x, y), R(.28 * Math.sin(p.ph + ph)))); dp(g, M, C.leg); riv.push(ap(M, 0, 0)); if (i === 1) { dp(g, MW, C.body); } });
  // tail: a hanging chain with a tuft, swinging with the walk
  g.save(); set(g, MW); g.strokeStyle = DYE.ink; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-150, -30);
  const sw = .25 * Math.sin(p.ph * .5 + 1); g.bezierCurveTo(-168, -10, -166 - sw * 30, 40, -160 - sw * 50, 80); g.stroke();
  g.fillStyle = DYE.ink; g.beginPath(); g.ellipse(-160 - sw * 50, 92, 6, 14, sw, 0, 7); g.fill(); g.restore();
  const Mh = mul(MW, mul(T(112, -46), R(p.head + .05 * Math.sin(p.ph))));
  dp(g, Mh, C.head);
  g.restore();
  if (!p.blur) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const k = Math.hypot(MW[0], MW[1]); for (const q of [...riv, ap(Mh, 0, 0)]) rivet(g, q[0], q[1], 3 * k); g.restore(); }
  return { rods: [ap(MW, 0, -40), ap(Mh, 40, 0)] };
}
