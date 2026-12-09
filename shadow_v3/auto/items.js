// Carved hide props for the automatic v3 reels: every ITEM of the story writer (rig.ITEMS) plus the hanging set pieces (sun, moon, cloud, star, lamp).
// Each piece is drawn upright with its grip / hanging point at the origin (y grows downward, so an upright weapon extends to negative y).
import { piece, fill, cut, cutLine, ink, within, smooth, poly, cloud, beads, beadLine, plum, lattice, coin, meander, scalesOpen, flameTongue, DYE } from '../carve.js';

const VERM = '#b8211a', SAFF = '#e0701c', INDIGO = '#1f4f78', JADE = '#2f8a5c', WOOD = '#7a4422', STEEL = '#8fa0a8';

const B = {
  bow: () => piece([-34, -170, 40, 170], g => {
    const arc = q => { q.moveTo(0, -160); q.bezierCurveTo(34, -110, 34, 110, 0, 160); q.bezierCurveTo(22, 110, 22, -110, 0, -160); q.closePath(); };
    fill(g, WOOD, arc); within(g, arc, () => { for (let y = -140; y < 150; y += 22) cutLine(g, 1.2, q => { q.moveTo(8, y); q.lineTo(26, y + 4); }); }); ink(g, 1.6, arc);
    ink(g, 1.3, q => { q.moveTo(0, -158); q.lineTo(0, 158); }, '#3a2210');
    const grip = q => q.rect(14, -14, 16, 28); fill(g, VERM, grip); ink(g, 1.2, grip);
  }, { seed: 201 }),
  trident: () => piece([-40, -230, 40, 40], g => {
    ink(g, 6, q => { q.moveTo(0, 36); q.lineTo(0, -160); }, WOOD);
    const head = q => { q.moveTo(-30, -150); q.quadraticCurveTo(-34, -190, -22, -214); q.quadraticCurveTo(-22, -184, -10, -166); q.lineTo(-6, -224); q.lineTo(0, -232); q.lineTo(6, -224); q.lineTo(10, -166); q.quadraticCurveTo(22, -184, 22, -214); q.quadraticCurveTo(34, -190, 30, -150); q.closePath(); };
    fill(g, STEEL, head); within(g, head, () => { cut(g, q => q.ellipse(0, -176, 3, 10, 0, 0, 7)); }); ink(g, 1.6, head);
    const dam = q => q.ellipse(0, -130, 10, 14, 0, 0, 7); fill(g, VERM, dam); cut(g, q => q.arc(0, -130, 4, 0, 7)); ink(g, 1.3, dam);
  }, { seed: 202 }),
  mace: () => piece([-38, -190, 38, 30], g => {
    ink(g, 8, q => { q.moveTo(0, 26); q.lineTo(0, -110); }, '#8a5a20');
    const h = q => smooth(q, [[0, -186], [26, -170], [34, -140], [24, -112], [0, -104], [-24, -112], [-34, -140], [-26, -170]]);
    fill(g, DYE.gold, h); within(g, h, () => { lattice(g, -34, -186, 34, -104, 12, 2.2); }); ink(g, 2, h);
    fill(g, VERM, q => q.arc(0, -190, 5, 0, 7));
  }, { seed: 203 }),
  sword: () => piece([-24, -190, 24, 30], g => {
    const bl = q => poly(q, [[-7, -20], [-8, -160], [0, -186], [8, -160], [7, -20]]); fill(g, STEEL, bl); ink(g, 1.4, bl);
    cutLine(g, 1.4, q => { q.moveTo(0, -30); q.lineTo(0, -160); });
    const gd = q => q.rect(-22, -24, 44, 9); fill(g, DYE.gold, gd); ink(g, 1.2, gd);
    const hl = q => q.rect(-5, -15, 10, 38); fill(g, VERM, hl); ink(g, 1.2, hl);
  }, { seed: 204 }),
  chakra: () => piece([-56, -56, 56, 56], g => {
    const d = q => q.arc(0, 0, 50, 0, 7); fill(g, DYE.gold, d);
    within(g, d, () => { for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; cut(g, q => q.ellipse(Math.cos(a) * 30, Math.sin(a) * 30, 9, 4, a, 0, 7)); } cut(g, q => q.arc(0, 0, 8, 0, 7)); });
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; fill(g, SAFF, q => poly(q, [[Math.cos(a - .1) * 49, Math.sin(a - .1) * 49], [Math.cos(a) * 58, Math.sin(a) * 58], [Math.cos(a + .1) * 49, Math.sin(a + .1) * 49]])); }
    ink(g, 1.8, d); ink(g, 1.2, q => q.arc(0, 0, 16, 0, 7));
  }, { seed: 205 }),
  conch: () => piece([-36, -60, 36, 34], g => {
    const c = q => smooth(q, [[-24, 26], [-30, -4], [-20, -36], [0, -56], [14, -40], [28, -10], [24, 18], [6, 30]]);
    fill(g, '#efe2c2', c); within(g, c, () => { for (let k = 0; k < 4; k++) cutLine(g, 1.4, q => { q.moveTo(-22 + k * 4, 14 - k * 12); q.quadraticCurveTo(0, 4 - k * 14, 22 - k * 3, 10 - k * 12); }); }); ink(g, 2, c);
  }, { seed: 206 }),
  lotus: () => piece([-54, -76, 54, 60], g => {
    ink(g, 4, q => { q.moveTo(0, 56); q.quadraticCurveTo(4, 20, 0, -8); }, JADE);
    const pet = (a, L, w, col) => { const p = q => { q.save(); q.translate(0, -8); q.rotate(a); q.moveTo(0, 0); q.quadraticCurveTo(w, -L * .5, 0, -L); q.quadraticCurveTo(-w, -L * .5, 0, 0); q.restore(); }; fill(g, col, p); within(g, p, () => cutLine(g, 1.1, q => { q.save(); q.translate(0, -8); q.rotate(a); q.moveTo(0, -6); q.lineTo(0, -L * .7); q.restore(); })); ink(g, 1.3, p); };
    for (const a of [-1.2, 1.2]) pet(a, 48, 16, '#d0607a');
    for (const a of [-.6, .6]) pet(a, 60, 18, '#e07a8e');
    pet(0, 66, 18, '#ec92a0');
  }, { seed: 207 }),
  flute: () => piece([-8, -150, 8, 20], g => {
    const f = q => q.rect(-5, -146, 10, 162); fill(g, '#8a5a20', f); ink(g, 1.3, f);
    for (let y = -120; y < -20; y += 16) cut(g, q => q.arc(0, y, 2.3, 0, 7));
    for (const y of [-140, 6]) { const b = q => q.rect(-6, y, 12, 8); fill(g, VERM, b); ink(g, 1, b); }
  }, { seed: 208 }),
  kamandalu: () => piece([-40, -40, 44, 70], g => {
    const pot = q => smooth(q, [[-10, -24], [10, -24], [14, -12], [34, 10], [36, 40], [22, 60], [-22, 60], [-36, 40], [-34, 10], [-14, -12]]);
    fill(g, '#6b3a1c', pot); within(g, pot, () => { meander(g, -34, 28, 34, 5, 1.6); for (let x = -24; x < 30; x += 12) coin(g, x, 46, 3.6); }); ink(g, 2, pot);
    ink(g, 3.2, q => { q.moveTo(-12, -22); q.bezierCurveTo(-26, -44, 26, -44, 12, -22); }, '#3a2210');
    ink(g, 4, q => { q.moveTo(32, 14); q.quadraticCurveTo(46, 6, 42, -10); }, '#6b3a1c');
  }, { seed: 209 }),
  staff: () => piece([-14, -210, 14, 40], g => {
    ink(g, 7, q => { q.moveTo(0, 36); q.lineTo(0, -196); }, WOOD);
    for (let y = -170; y < 20; y += 40) { const b = q => q.rect(-5, y, 10, 6); fill(g, DYE.gold, b); }
    fill(g, DYE.gold, q => q.arc(0, -202, 9, 0, 7)); cut(g, q => q.arc(0, -202, 3.5, 0, 7));
  }, { seed: 210 }),
  shield: () => piece([-50, -50, 50, 50], g => {
    const d = q => q.arc(0, 0, 46, 0, 7); fill(g, '#7a4422', d);
    within(g, d, () => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; coin(g, Math.cos(a) * 32, Math.sin(a) * 32, 6); } plum(g, 0, 0, 10); });
    ink(g, 2.2, d); ink(g, 1.6, q => q.arc(0, 0, 38, 0, 7), DYE.gold);
  }, { seed: 211 }),
  axe: () => piece([-46, -180, 20, 36], g => {
    ink(g, 7, q => { q.moveTo(0, 32); q.lineTo(0, -170); }, WOOD);
    const bl = q => smooth(q, [[-4, -170], [-28, -178], [-44, -150], [-40, -112], [-24, -116], [-4, -128]]);
    fill(g, STEEL, bl); within(g, bl, () => cutLine(g, 1.3, q => { q.moveTo(-36, -164); q.quadraticCurveTo(-44, -140, -34, -118); })); ink(g, 1.8, bl);
  }, { seed: 212 }),
  diya: () => piece([-40, -70, 40, 22], g => {
    const bowl = q => smooth(q, [[-34, -6], [34, -6], [26, 12], [0, 18], [-26, 12]]); fill(g, '#9a4a24', bowl); within(g, bowl, () => beadLine(g, -24, 4, 24, 4, 1.6, 8)); ink(g, 1.8, bowl);
    const f = q => { q.save(); q.translate(6, -6); flameTongue(q, 58, 22, 1); q.restore(); }; fill(g, SAFF, f);
    const f2 = q => { q.save(); q.translate(6, -6); flameTongue(q, 34, 12, 1); q.restore(); }; fill(g, DYE.yellow, f2); ink(g, 1.2, f);
  }, { seed: 213 }),
  kavach: () => piece([-56, -70, 56, 70], g => {
    const b = q => smooth(q, [[-40, -60], [0, -68], [40, -60], [50, -10], [36, 50], [0, 66], [-36, 50], [-50, -10]]);
    fill(g, DYE.gold, b); within(g, b, () => { scalesOpen(g, -50, -40, 50, 60, 7); const c = q => q.arc(0, -36, 16, 0, 7); fill(g, SAFF, c); within(g, c, () => plum(g, 0, -36, 6)); }); ink(g, 2.4, b);
    ink(g, 3, q => { q.moveTo(-40, -60); q.quadraticCurveTo(0, -40, 40, -60); }, VERM);
  }, { seed: 214 }),
  crown: () => piece([-50, -90, 50, 10], g => {
    const c = q => poly(q, [[-44, 4], [44, 4], [40, -36], [30, -50], [20, -40], [10, -72], [0, -86], [-10, -72], [-20, -40], [-30, -50], [-40, -36]]);
    fill(g, DYE.gold, c); within(g, c, () => { lattice(g, -44, -86, 44, -20, 9, 1.8); const b = q => q.rect(-46, -18, 92, 22); fill(g, VERM, b); for (let x = -36; x < 40; x += 12) coin(g, x, -7, 4); }); ink(g, 2, c);
  }, { seed: 215 }),
  // —— hanging set pieces ——
  sun: () => piece([-96, -96, 96, 96], g => {
    const petals = q => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; q.moveTo(Math.cos(a - .14) * 52, Math.sin(a - .14) * 52); q.quadraticCurveTo(Math.cos(a) * 96, Math.sin(a) * 96, Math.cos(a + .14) * 52, Math.sin(a + .14) * 52); q.closePath(); } };
    fill(g, SAFF, petals); within(g, petals, () => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; cut(g, q => q.ellipse(Math.cos(a) * 68, Math.sin(a) * 68, 6, 2.6, a, 0, 7)); } }); ink(g, 1.6, petals);
    const d = q => q.arc(0, 0, 56, 0, 7); fill(g, DYE.yellow, d);
    within(g, d, () => { const pts = []; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; pts.push([Math.cos(a) * 46, Math.sin(a) * 46]); } beads(g, pts, 2.6); plum(g, 0, 0, 14); });
    ink(g, 2, d);
  }, { ss: 2, seed: 216 }),
  moon: () => piece([-80, -80, 80, 80], g => {
    const c = q => { q.arc(0, 0, 70, 0, 7); q.arc(26, -14, 58, 0, 7, true); };
    fill(g, '#d8cfa8', c); within(g, c, () => { for (const [x, y] of [[-46, -20], [-40, 18], [-24, 44], [-50, -2]]) plum(g, x, y, 5); }); ink(g, 2, c);
  }, { ss: 2, seed: 217 }),
  cloud: () => piece([-150, -70, 150, 50], g => {
    const c = q => smooth(q, [[-140, 30], [-130, -10], [-96, -30], [-70, -60], [-30, -50], [0, -66], [40, -52], [70, -60], [104, -34], [136, -12], [144, 30], [60, 44], [-60, 44]]);
    fill(g, '#9aa4b8', c); within(g, c, () => { for (const [x, y, f] of [[-90, 0, 1], [-30, -20, -1], [30, -4, 1], [92, 6, -1]]) cloud(g, x, y, 16, x, 1.8, f); }); ink(g, 2, c);
  }, { seed: 218 }),
  star: () => piece([-50, -50, 50, 50], g => {
    const s = q => { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 18 : 46; k ? q.lineTo(Math.cos(a) * r, Math.sin(a) * r) : q.moveTo(Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); };
    fill(g, DYE.yellow, s); within(g, s, () => plum(g, 0, 0, 7)); ink(g, 1.6, s);
  }, { seed: 219 }),
  lamp: () => piece([-46, -10, 46, 120], g => {
    for (const x of [-30, 0, 30]) ink(g, 1.4, q => { q.moveTo(0, -6); q.lineTo(x, 60); }, '#3a2210');
    const bowl = q => smooth(q, [[-40, 60], [40, 60], [30, 84], [0, 92], [-30, 84]]); fill(g, DYE.gold, bowl); within(g, bowl, () => beadLine(g, -30, 72, 30, 72, 2, 9)); ink(g, 1.8, bowl);
    fill(g, VERM, q => q.arc(0, 104, 8, 0, 7)); fill(g, DYE.gold, q => q.arc(0, 116, 4, 0, 7));
  }, { seed: 220 })
};
B.lamp_hang = B.lamp;
const CACHE = {};
export function item(name) { if (!B[name]) return null; return CACHE[name] || (CACHE[name] = B[name]()); }
export const ITEM_NAMES = Object.keys(B);
// how an item sits in a hand: rotation offset (radians, 0 = upright) and where the grip is
export const HOLD = { bow: { r: 0, s: .9 }, trident: { r: 0, s: 1 }, mace: { r: .25, s: .95 }, sword: { r: .35, s: .95 }, chakra: { r: 0, s: .55, up: 60 }, conch: { r: 0, s: .7 },
  lotus: { r: 0, s: .7 }, flute: { r: 1.35, s: .9 }, kamandalu: { r: 0, s: .7, hang: true }, staff: { r: 0, s: 1.05 }, shield: { r: 0, s: .8 }, axe: { r: .2, s: .95 }, diya: { r: 0, s: .7 },
  kavach: { r: 0, s: .8 }, crown: { r: 0, s: .7 } };
