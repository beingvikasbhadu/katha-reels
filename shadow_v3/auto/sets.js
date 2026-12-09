// Carved stage sets for the automatic v3 reels: one for every background the story writer can name (backgrounds.PRESET),
// plus the sky piece for each time of day. A set = a ground strip + pieces; "far" pieces are pressed lightly (faint, like distant scenery).
// World units: the cloth is 1920 wide, the ground line at y≈905; the vertical camera sees about x 545–1375 at its widest stage shot.
import { piece, fill, cut, cutLine, ink, within, smooth, poly, cloud, beads, beadLine, plum, lattice, coin, meander, scalesOpen, flameTongue, cutTaper, strata, waves, DYE } from '../carve.js';
import { mulberry } from '../lib.js';
import { item } from './items.js';

export const GROUND = 905, GB = 985;
export const groundY = x => GROUND + 6 * Math.sin(x / 230) + 4 * Math.sin(x / 83 + 1);
const VERM = '#b8211a', SAFF = '#e0701c', INDIGO = '#1f4f78', INDIGO_D = '#173a5c', JADE = '#2f8a5c', GOLD = DYE.gold, INK = DYE.ink, BROWN = DYE.brown;

// ——————————— ground strips ———————————
const GROUNDS = {
  earth: ['#8a5e30', DYE.brown], grass: ['#4a6a2a', '#2e4a1a'], water: ['#2a5a7a', '#173a5c'], stone: ['#8a6a4a', '#5a3a24'], dark: ['#4a3a52', '#23182a'],
  snow: ['#a8b4c4', '#6a7a8e'], cloud: ['#b8a888', '#7a6a50'], sand: ['#b8823a', '#7a4a1c'], battle: ['#7a4a2a', '#3e2414']
};
function ground(kind) {
  const [top, band] = GROUNDS[kind] || GROUNDS.earth;
  return piece([-20, GROUND - 40, 1940, GB + 6], g => {
    const pts = []; for (let x = -20; x <= 1940; x += 16) pts.push([x, groundY(x) + (kind === 'water' ? 6 * Math.sin(x / 40) : 0)]);
    const gp = q => poly(q, pts.concat([[1940, GB], [-20, GB]]));
    fill(g, top, gp);
    within(g, gp, () => {
      g.fillStyle = band; g.fillRect(-20, GB - 24, 1980, 32); meander(g, 0, GB - 8, 1920, 6, 1.8);
      const r = mulberry(kind.length * 17);
      if (kind === 'grass') for (let x = 0; x < 1920; x += 14) cutLine(g, 1.6, q => { const y = groundY(x); q.moveTo(x, y + 26); q.quadraticCurveTo(x + 3, y + 12, x + 7 * (r() - .3), y + 2); });
      else if (kind === 'water' || kind === 'dark') for (let row = 0; row < 3; row++) for (let x = (row % 2) * 18; x < 1940; x += 36) cutLine(g, 3, q => { const y = groundY(x) + 16 + row * 13; q.moveTo(x - 14, y + 4); q.quadraticCurveTo(x, y - 7, x + 14, y + 4); });
      else if (kind === 'stone') for (let x = 0; x < 1940; x += 64) { cut(g, q => q.rect(x + 4, groundY(x) + 14, 54, 20)); coin(g, x + 32, GB - 40, 5); }
      else if (kind === 'snow') for (let x = 10; x < 1940; x += 40) plum(g, x, groundY(x) + 24 + (x % 3) * 6, 4);
      else if (kind === 'cloud') for (let x = 20; x < 1940; x += 70) cloud(g, x, groundY(x) + 30, 14, x, 1.8, x % 140 ? 1 : -1);
      else if (kind === 'battle') for (let k = 0; k < 26; k++) { const x = r() * 1920; cutTaper(g, [[x, groundY(x) + 10], [x + 6, groundY(x) + 30], [x + 10, groundY(x) + 50]], 4); }
      else for (let x = 24; x < 1920; x += 48) { cut(g, q => { const y = groundY(x); q.moveTo(x, y + 34); q.quadraticCurveTo(x - 10, y + 22, x, y + 12); q.quadraticCurveTo(x + 10, y + 22, x, y + 34); }); coin(g, x + 24, GB - 38, 5); }
    });
    ink(g, 2.4, q => poly(q, pts, false), '#2e1a0c');
  }, { ss: 1.3, seed: 300 + kind.length });
}

// ——————————— pieces (origin = bottom centre, standing on the ground) ———————————
const P = {
  pillar: () => piece([-40, -560, 40, 6], g => {
    const p = q => q.rect(-26, -520, 52, 520); fill(g, VERM, p); within(g, p, () => { for (let y = -500; y < 0; y += 70) { lattice(g, -24, y, 24, y + 44, 10, 2); coin(g, 0, y + 56, 6); } }); ink(g, 2.2, p);
    for (const y of [-520, -14]) { const c = q => poly(q, [[-38, y], [38, y], [32, y + 18], [-32, y + 18]]); fill(g, GOLD, c); ink(g, 1.6, c); }
    const top = q => smooth(q, [[-36, -520], [-30, -548], [0, -560], [30, -548], [36, -520]]); fill(g, GOLD, top); within(g, top, () => plum(g, 0, -538, 7)); ink(g, 1.6, top);
  }, { ss: 1.5, seed: 311 }),
  torana: () => piece([-440, -160, 440, 40], g => {   // carved arch hung across the top
    const a = q => smooth(q, [[-430, 30], [-400, -60], [-260, -120], [0, -150], [260, -120], [400, -60], [430, 30], [300, -20], [0, -50], [-300, -20]]);
    fill(g, VERM, a); within(g, a, () => { for (let x = -380; x <= 380; x += 48) cloud(g, x, -60 + Math.abs(x) * .12, 10, x, 1.6, (x / 48) % 2 ? 1 : -1); beadLine(g, -400, -10 + 0, 400, -10, 2, 14); }); ink(g, 2.2, a);
    for (let x = -360; x <= 360; x += 60) { ink(g, 1.2, q => { q.moveTo(x, -20 - Math.abs(x) * .08); q.lineTo(x, 26); }, '#3a2210'); const b = q => q.arc(x, 32, 6, 0, 7); fill(g, GOLD, b); ink(g, 1, b); }
    const c = q => q.arc(0, -96, 26, 0, 7); fill(g, GOLD, c); within(g, c, () => plum(g, 0, -96, 9)); ink(g, 1.6, c);
  }, { ss: 1.4, seed: 312 }),
  throne: () => piece([-110, -300, 110, 6], g => {
    const back = q => smooth(q, [[-80, -120], [-90, -220], [-40, -290], [0, -300], [40, -290], [90, -220], [80, -120]]); fill(g, GOLD, back); within(g, back, () => { lattice(g, -90, -300, 90, -120, 14, 2.4); }); ink(g, 2.2, back);
    const seat = q => q.rect(-100, -130, 200, 40); fill(g, VERM, seat); within(g, seat, () => { for (let x = -86; x < 100; x += 18) coin(g, x, -110, 5); }); ink(g, 2, seat);
    for (const x of [-90, 70]) { const l = q => q.rect(x, -90, 20, 90); fill(g, GOLD, l); ink(g, 1.4, l); }
  }, { ss: 1.5, seed: 313 }),
  canopy: () => piece([-160, -40, 160, 200], g => {   // royal umbrella / canopy hanging from the top
    const c = q => smooth(q, [[-150, 60], [-120, 10], [-60, -20], [0, -30], [60, -20], [120, 10], [150, 60], [100, 46], [50, 60], [0, 46], [-50, 60], [-100, 46]]);
    fill(g, SAFF, c); within(g, c, () => { meander(g, -140, 50, 140, 5, 1.6); for (let x = -110; x <= 110; x += 44) plum(g, x, 14, 6); }); ink(g, 2, c);
    for (let x = -140; x <= 140; x += 28) { ink(g, 1, q => { q.moveTo(x, 56); q.lineTo(x, 80); }, '#3a2210'); fill(g, GOLD, q => q.arc(x, 84, 4, 0, 7)); }
  }, { ss: 1.5, seed: 314 }),
  hut: () => piece([-150, -260, 150, 6], g => {
    const roof = q => poly(q, [[-150, -150], [0, -258], [150, -150], [120, -140], [0, -226], [-120, -140]]); fill(g, '#8a6a2a', roof);
    within(g, roof, () => { for (let k = 0; k < 14; k++) cutLine(g, 1.6, q => { q.moveTo(-140 + k * 21, -146); q.lineTo(-4 + k * 1.2, -250); }); }); ink(g, 2, roof);
    const wall = q => q.rect(-110, -150, 220, 150); fill(g, '#a8703a', wall);
    within(g, wall, () => { cut(g, q => q.rect(-30, -110, 60, 110)); cut(g, q => q.rect(56, -110, 34, 34)); lattice(g, 56, -110, 90, -76, 8, 1.6); for (let y = -140; y < 0; y += 16) cutLine(g, 1, q => { q.moveTo(-104, y); q.lineTo(-44, y + 2); }); });
    ink(g, 2, wall);
  }, { ss: 1.5, seed: 315 }),
  banyan: () => piece([-220, -440, 220, 6], g => {
    const trunk = q => smooth(q, [[-30, 0], [-22, -120], [-30, -240], [30, -240], [22, -120], [30, 0]]);
    fill(g, DYE.brown, trunk); within(g, trunk, () => { for (let y = -220; y < 0; y += 18) cutLine(g, 1.6, q => { q.moveTo(-18, y); q.lineTo(0, y - 6); q.lineTo(18, y); }); }); ink(g, 1.8, trunk);
    const can = q => smooth(q, [[-210, -230], [-190, -330], [-110, -410], [0, -432], [110, -410], [190, -330], [210, -230], [120, -250], [0, -240], [-120, -250]]);
    fill(g, DYE.green, can);
    within(g, can, () => { const r = mulberry(9); for (let k = 0; k < 120; k++) { const x = -190 + r() * 380, y = -420 + r() * 180, a = r() * 6.28, L = 10 + r() * 6; cut(g, q => { q.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); q.quadraticCurveTo(x - Math.sin(a) * 5, y + Math.cos(a) * 5, x + Math.cos(a) * L, y + Math.sin(a) * L); q.quadraticCurveTo(x + Math.sin(a) * 5, y - Math.cos(a) * 5, x - Math.cos(a) * L, y - Math.sin(a) * L); }); } });
    ink(g, 2.2, can);
    for (const x of [-170, -120, -70, 70, 120, 170]) ink(g, 3, q => { q.moveTo(x, -236); q.quadraticCurveTo(x + 6, -120, x - 2, 0); }, DYE.brown);
  }, { ss: 1.6, seed: 316 }),
  palm: () => piece([-140, -470, 140, 6], g => {
    const tr = q => { q.moveTo(-12, 0); q.quadraticCurveTo(-30, -200, 0, -400); q.lineTo(14, -400); q.quadraticCurveTo(-14, -200, 12, 0); q.closePath(); }; fill(g, '#7a5a2a', tr); within(g, tr, () => { for (let y = -380; y < 0; y += 16) cutLine(g, 1.3, q => { q.moveTo(-24, y); q.lineTo(20, y - 4); }); }); ink(g, 1.8, tr);
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .45; const lf = q => { q.save(); q.translate(4, -400); q.rotate(a + Math.PI / 2); q.moveTo(0, 0); q.quadraticCurveTo(40, -20, 130, 16); q.quadraticCurveTo(50, 8, 0, 0); q.restore(); }; fill(g, DYE.green, lf); within(g, lf, () => { for (let j = 0; j < 10; j++) cutLine(g, 1.2, q => { q.save(); q.translate(4, -400); q.rotate(a + Math.PI / 2); q.moveTo(12 + j * 11, 2); q.lineTo(16 + j * 11, 12); q.restore(); }); }); ink(g, 1.4, lf); }
  }, { ss: 1.5, seed: 317 }),
  tree: () => piece([-160, -380, 160, 6], g => {   // round mango-like tree
    const tr = q => smooth(q, [[-22, 0], [-16, -110], [-40, -170], [-10, -150], [0, -200], [10, -150], [40, -170], [16, -110], [22, 0]]); fill(g, DYE.brown, tr); ink(g, 1.6, tr);
    const c = q => smooth(q, [[-150, -200], [-140, -290], [-80, -360], [0, -378], [80, -360], [140, -290], [150, -200], [80, -170], [0, -180], [-80, -170]]);
    fill(g, JADE, c); within(g, c, () => { const r = mulberry(21); for (let k = 0; k < 70; k++) plum(g, -130 + r() * 260, -360 + r() * 170, 5 + r() * 3); }); ink(g, 2, c);
  }, { ss: 1.5, seed: 318 }),
  mountain: () => piece([-520, -620, 520, 6], g => {
    const m = q => poly(q, [[-520, 0], [-380, -300], [-300, -260], [-160, -560], [-60, -440], [40, -610], [180, -380], [260, -420], [400, -220], [520, 0]]);
    fill(g, '#6a5a6a', m); within(g, m, () => { strata(g, -520, 520, x => -560 + Math.abs(x) * .9 + 40 * Math.sin(x / 60), 12, 44, 5); }); ink(g, 2.4, m);
  }, { ss: 1, seed: 319 }),
  snowpeak: () => piece([-460, -680, 460, 6], g => {
    const m = q => poly(q, [[-460, 0], [-300, -330], [-200, -300], [0, -670], [200, -300], [300, -330], [460, 0]]); fill(g, '#8a9ab0', m);
    const cap = q => poly(q, [[-130, -420], [0, -670], [130, -420], [80, -440], [40, -400], [0, -450], [-40, -400], [-80, -440]]); fill(g, '#e8eef4', cap);
    within(g, m, () => strata(g, -460, 460, x => -600 + Math.abs(x) * 1.2, 10, 50, 4)); ink(g, 2.2, m); ink(g, 1.6, cap);
  }, { ss: 1, seed: 320 }),
  rockarch: () => piece([-520, -760, 520, 6], g => {   // cave mouth framing the stage
    const r = q => { q.moveTo(-520, 0); q.lineTo(-520, -760); q.lineTo(520, -760); q.lineTo(520, 0); q.lineTo(360, 0); q.bezierCurveTo(380, -300, 260, -560, 0, -580); q.bezierCurveTo(-260, -560, -380, -300, -360, 0); q.closePath(); };
    fill(g, '#5a4234', r); within(g, r, () => { const rr = mulberry(5); for (let k = 0; k < 60; k++) { const x = -500 + rr() * 1000, y = -740 + rr() * 720; cutTaper(g, [[x, y], [x + 18 * (rr() - .5), y + 20], [x + 30 * (rr() - .5), y + 44]], 6); } }); ink(g, 2.4, r);
  }, { ss: .9, seed: 321 }),
  waves: () => piece([-980, -120, 980, 10], g => {
    const w = q => { q.moveTo(-980, 10); for (let x = -980; x <= 980; x += 70) { q.quadraticCurveTo(x + 18, -110, x + 50, -60); q.quadraticCurveTo(x + 40, -30, x + 70, -10); } q.lineTo(980, 10); q.closePath(); };
    fill(g, '#2a6a8a', w); within(g, w, () => { for (let x = -960; x < 980; x += 70) cloud(g, x + 40, -62, 12, x, 1.8, 1); waves(g, -980, -40, 980, 10, 12, 1.6); }); ink(g, 2, w);
  }, { ss: 1, seed: 322 }),
  boat: () => piece([-160, -170, 160, 20], g => {
    const h = q => smooth(q, [[-160, -40], [-120, 10], [120, 10], [160, -40], [100, -24], [-100, -24]]); fill(g, '#7a4422', h); within(g, h, () => beadLine(g, -120, -6, 120, -6, 2.4, 16)); ink(g, 2, h);
    ink(g, 3, q => { q.moveTo(0, -24); q.lineTo(0, -160); }, BROWN);
    const s = q => poly(q, [[4, -156], [90, -60], [4, -40]]); fill(g, '#e6d2a0', s); within(g, s, () => { for (let k = 0; k < 4; k++) cutLine(g, 1.2, q => { q.moveTo(8, -140 + k * 24); q.lineTo(70 - k * 6, -66 + k * 4); }); }); ink(g, 1.6, s);
  }, { ss: 1.5, seed: 323 }),
  reeds: () => piece([-120, -200, 120, 6], g => {
    for (let k = 0; k < 9; k++) { const x = -100 + k * 25, h = 120 + (k * 37) % 70; ink(g, 3, q => { q.moveTo(x, 0); q.quadraticCurveTo(x + 8, -h / 2, x + (k % 2 ? 14 : -10), -h); }, '#3a5a2a'); const t = q => q.ellipse(x + (k % 2 ? 14 : -10), -h - 10, 5, 16, 0, 0, 7); fill(g, BROWN, t); }
    const lot = item('lotus'); if (lot) { g.save(); g.translate(20, -30); g.scale(.7, .7); g.drawImage(lot.c, lot.x0, lot.y0, lot.w, lot.h); g.restore(); }
  }, { ss: 1.5, seed: 324 }),
  chariot: () => piece([-200, -300, 200, 6], g => {
    const body = q => poly(q, [[-160, -100], [150, -100], [190, -200], [-120, -200]]); fill(g, GOLD, body); within(g, body, () => { lattice(g, -160, -200, 190, -100, 14, 2.4); }); ink(g, 2, body);
    ink(g, 4, q => { q.moveTo(-150, -150); q.lineTo(-200, -150); }, BROWN);
    const flag = q => { q.moveTo(120, -200); q.lineTo(120, -300); q.lineTo(190, -280); q.lineTo(130, -260); }; ink(g, 3, q => { q.moveTo(120, -200); q.lineTo(120, -300); }, BROWN); fill(g, VERM, q => poly(q, [[122, -300], [192, -282], [122, -262]]));
    const wh = q => q.arc(0, -70, 70, 0, 7); fill(g, '#7a4422', wh); within(g, wh, () => { for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; cut(g, q => { q.moveTo(0, -70); q.arc(0, -70, 58, a + .08, a + Math.PI / 6 - .08); q.closePath(); }); } }); ink(g, 2.2, wh); fill(g, GOLD, q => q.arc(0, -70, 12, 0, 7));
  }, { ss: 1.5, seed: 325 }),
  banner: () => piece([-60, -520, 80, 6], g => {
    ink(g, 5, q => { q.moveTo(0, 0); q.lineTo(0, -510); }, BROWN);
    const f = q => { q.moveTo(4, -500); q.bezierCurveTo(40, -510, 60, -470, 76, -480); q.lineTo(76, -340); q.bezierCurveTo(60, -330, 40, -370, 4, -360); q.closePath(); }; fill(g, VERM, f); within(g, f, () => { plum(g, 40, -430, 12); meander(g, 6, -372, 72, 4, 1.4); }); ink(g, 1.8, f);
    fill(g, GOLD, q => q.arc(0, -514, 7, 0, 7));
  }, { ss: 1.5, seed: 326 }),
  arrows: () => piece([-200, -110, 200, 6], g => {   // arrows stuck in the ground
    const r = mulberry(4); for (let k = 0; k < 9; k++) { const x = -180 + k * 45 + r() * 10, a = -.4 + r() * .8, L = 70 + r() * 30; g.save(); g.translate(x, 0); g.rotate(a); ink(g, 2.6, q => { q.moveTo(0, 0); q.lineTo(0, -L); }, BROWN); fill(g, VERM, q => poly(q, [[0, -L], [-8, -L - 16], [0, -L - 8], [8, -L - 16]])); g.restore(); }
  }, { ss: 1.5, seed: 327 }),
  yamagate: () => piece([-250, -620, 250, 6], g => {
    for (const x of [-210, 150]) {
      const p = q => q.rect(x, -500, 60, 500);
      fill(g, INDIGO_D, p); within(g, p, () => { for (let y = -480; y < 0; y += 60) { lattice(g, x + 4, y, x + 56, y + 40, 10, 2); coin(g, x + 30, y + 50, 6); } }); ink(g, 2.2, p);
      const cap = q => poly(q, [[x - 14, -500], [x + 74, -500], [x + 64, -530], [x - 4, -530]]); fill(g, GOLD, cap); ink(g, 1.6, cap);
    }
    const arch = q => smooth(q, [[-240, -500], [-220, -540], [-120, -570], [0, -580], [120, -570], [220, -540], [240, -500], [120, -520], [0, -526], [-120, -520]]);
    fill(g, VERM, arch); within(g, arch, () => { for (let x = -200; x <= 200; x += 40) cloud(g, x, -540, 9, x, 1.6, (x / 40) % 2 ? 1 : -1); beadLine(g, -210, -512, 210, -512, 2, 12); }); ink(g, 2.2, arch);
    const hd = q => smooth(q, [[-34, -560], [34, -560], [28, -520], [12, -494], [-12, -494], [-28, -520]]);
    fill(g, INK, hd); cut(g, q => { q.ellipse(-14, -536, 6, 4, 0, 0, 7); q.ellipse(14, -536, 6, 4, 0, 0, 7); });
    for (const d of [-1, 1]) { const h = q => { q.moveTo(d * 28, -552); q.bezierCurveTo(d * 80, -560, d * 110, -590, d * 96, -620); q.bezierCurveTo(d * 92, -596, d * 70, -576, d * 30, -566); q.closePath(); }; fill(g, INK, h); }
  }, { ss: 1.4, seed: 328 }),
  palace: () => piece([-260, -420, 260, 6], g => {
    const base = q => q.rect(-220, -80, 440, 80); fill(g, VERM, base); within(g, base, () => { for (let x = -200; x < 210; x += 34) coin(g, x, -40, 9); }); ink(g, 2, base);
    for (const x of [-200, -90, 50, 160]) { const c = q => q.rect(x, -260, 40, 180); fill(g, JADE, c); within(g, c, () => lattice(g, x, -260, x + 40, -80, 10, 2)); ink(g, 1.6, c); }
    const roof = q => smooth(q, [[-260, -254], [-200, -296], [-80, -320], [0, -390], [80, -320], [200, -296], [260, -254], [130, -270], [0, -288], [-130, -270]]);
    fill(g, GOLD, roof); within(g, roof, () => { for (let k = 0; k < 11; k++) cloud(g, -210 + k * 42, -286, 9, k, 1.5, k % 2 ? 1 : -1); }); ink(g, 2, roof);
    fill(g, VERM, q => q.arc(0, -400, 14, 0, 7)); cut(g, q => q.arc(0, -400, 6, 0, 7));
  }, { ss: 1.4, seed: 329 }),
  temple: () => piece([-200, -560, 200, 6], g => {
    const sh = q => smooth(q, [[-120, -200], [-110, -330], [-70, -460], [0, -540], [70, -460], [110, -330], [120, -200]]);
    fill(g, '#b8823a', sh); within(g, sh, () => { for (let y = -520; y < -200; y += 26) cutLine(g, 2, q => { q.moveTo(-120, y); q.quadraticCurveTo(0, y - 12, 120, y); }); for (let y = -480; y < -220; y += 52) coin(g, 0, y, 8); }); ink(g, 2.2, sh);
    fill(g, GOLD, q => poly(q, [[-14, -540], [14, -540], [0, -580]])); ink(g, 1.4, q => { q.moveTo(0, -580); q.lineTo(0, -610); }); fill(g, VERM, q => poly(q, [[2, -610], [34, -600], [2, -590]]));
    const hall = q => q.rect(-180, -200, 360, 200); fill(g, VERM, hall); within(g, hall, () => { cut(g, q => { q.moveTo(-40, 0); q.lineTo(-40, -110); q.quadraticCurveTo(0, -160, 40, -110); q.lineTo(40, 0); q.closePath(); }); for (const x of [-150, -100, 100, 150]) lattice(g, x - 16, -180, x + 16, -20, 9, 1.8); }); ink(g, 2, hall);
  }, { ss: 1.4, seed: 330 }),
  towers: () => piece([-420, -640, 420, 6], g => {   // golden Lanka
    for (const [x, h, w] of [[-300, 460, 120], [-120, 620, 150], [80, 540, 130], [280, 420, 120]]) {
      const t = q => smooth(q, [[x - w / 2, 0], [x - w / 2, -h * .55], [x - w * .4, -h * .8], [x, -h], [x + w * .4, -h * .8], [x + w / 2, -h * .55], [x + w / 2, 0]]);
      fill(g, GOLD, t); within(g, t, () => { lattice(g, x - w / 2, -h, x + w / 2, 0, 16, 3); for (let y = -h * .6; y < 0; y += 60) { cut(g, q => { q.moveTo(x - 12, y + 40); q.lineTo(x - 12, y + 10); q.quadraticCurveTo(x, y - 6, x + 12, y + 10); q.lineTo(x + 12, y + 40); q.closePath(); }); } }); ink(g, 2, t);
      fill(g, VERM, q => q.arc(x, -h - 10, 10, 0, 7));
    }
  }, { ss: 1, seed: 331 }),
  skyline: () => piece([-520, -300, 520, 6], g => {   // city roofs and domes
    const r = mulberry(13); let x = -520;
    while (x < 520) { const w = 70 + r() * 60, h = 120 + r() * 150, kind = r(); const b = q => { if (kind < .4) { q.rect(x, -h, w, h); q.moveTo(x - 6, -h); q.lineTo(x + w / 2, -h - 50); q.lineTo(x + w + 6, -h); q.closePath(); } else if (kind < .7) { q.rect(x, -h, w, h); q.moveTo(x, -h); q.bezierCurveTo(x, -h - w * .7, x + w, -h - w * .7, x + w, -h); q.closePath(); } else q.rect(x, -h, w, h); };
      fill(g, ['#8a5a3a', '#7a4a2a', '#9a6a3a'][Math.floor(r() * 3)], b); within(g, b, () => { for (let y = -h + 20; y < -20; y += 36) for (let xx = x + 12; xx < x + w - 16; xx += 24) cut(g, q => { q.moveTo(xx, y + 18); q.lineTo(xx, y + 6); q.quadraticCurveTo(xx + 6, y, xx + 12, y + 6); q.lineTo(xx + 12, y + 18); q.closePath(); }); }); ink(g, 1.6, b); x += w + 6; }
  }, { ss: 1, seed: 332 }),
  altar: () => piece([-130, -110, 130, 6], g => {
    for (const [x, y, w, h] of [[-120, -36, 240, 40], [-90, -72, 180, 38], [-62, -102, 124, 32]]) { const b = q => q.rect(x, y, w, h); fill(g, '#9a4a24', b); within(g, b, () => { for (let yy = y + 4, r = 0; yy < y + h - 2; yy += 11, r++) for (let xx = x + 2 + (r % 2) * 10; xx < x + w; xx += 20) cut(g, q => q.rect(xx + 2, yy + 2, 15, 6)); }); ink(g, 2, b); }
  }, { ss: 2, seed: 333 }),
  fire: v => piece([-80, -200, 80, 6], g => {
    const r = mulberry(80 + v);
    for (const [x, y, h, w, d] of [[-44, 0, 120, 40, -1], [-14, 0, 176, 48, 1], [18, 0, 150, 44, -1], [44, 0, 110, 36, 1]]) {
      const hh = h * (.88 + r() * .24), ww = w * (.9 + r() * .2), dd = d * (v % 2 ? -1 : 1);
      g.save(); g.translate(x + (r() - .5) * 8, y); g.rotate((r() - .5) * .16);
      const o = q => flameTongue(q, hh, ww, dd); fill(g, VERM, o); fill(g, SAFF, q => flameTongue(q, hh * .72, ww * .62, dd)); fill(g, DYE.yellow, q => flameTongue(q, hh * .42, ww * .34, dd));
      within(g, o, () => { for (let k = 1; k < 5; k++) cutLine(g, 1.3, q => { q.moveTo(-ww * .3, -hh * k / 6); q.quadraticCurveTo(0, -hh * k / 6 - 6, ww * .3, -hh * k / 6); }); });
      ink(g, 1.6, o); g.restore();
    }
  }, { ss: 2, seed: 334 + v }),
  stars: () => piece([-500, -260, 500, 260], g => { const r = mulberry(8); for (let k = 0; k < 40; k++) { const x = -480 + r() * 960, y = -240 + r() * 480, s = 4 + r() * 7; fill(g, DYE.yellow, q => { for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? s * .4 : s; j ? q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : q.moveTo(x + rr, y); } q.closePath(); }); } }, { ss: 1, seed: 335 }),
  mandala: () => piece([-300, -300, 300, 300], g => {
    for (const [r, n, col] of [[280, 32, SAFF], [210, 24, GOLD], [140, 16, VERM]]) { const p = q => { for (let k = 0; k < n; k++) { const a = k * Math.PI * 2 / n; q.moveTo(Math.cos(a - .08) * r * .7, Math.sin(a - .08) * r * .7); q.quadraticCurveTo(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + .08) * r * .7, Math.sin(a + .08) * r * .7); q.closePath(); } }; fill(g, col, p); ink(g, 1.4, p); }
    const d = q => q.arc(0, 0, 100, 0, 7); fill(g, DYE.yellow, d); within(g, d, () => { const pts = []; for (let k = 0; k < 30; k++) { const a = k * Math.PI / 15; pts.push([Math.cos(a) * 84, Math.sin(a) * 84]); } beads(g, pts, 3); plum(g, 0, 0, 24); }); ink(g, 2, d);
  }, { ss: 1, seed: 336 }),
  kalash: () => piece([-50, -150, 50, 6], g => {
    const pot = q => smooth(q, [[-20, -70], [20, -70], [24, -60], [46, -36], [44, -8], [28, 4], [-28, 4], [-44, -8], [-46, -36], [-24, -60]]); fill(g, GOLD, pot); within(g, pot, () => { meander(g, -44, -24, 44, 5, 1.6); plum(g, 0, -40, 6); }); ink(g, 2, pot);
    for (const a of [-.7, -.3, .3, .7]) { const l = q => { q.save(); q.translate(0, -70); q.rotate(a); q.ellipse(0, -36, 9, 34, 0, 0, 7); q.restore(); }; fill(g, DYE.green, l); ink(g, 1.2, l); }
    const c = q => q.ellipse(0, -96, 20, 18, 0, 0, 7); fill(g, BROWN, c); ink(g, 1.4, c);
  }, { ss: 1.6, seed: 337 })
};
const PC = {}; export const pc = (n, v) => { const k = v == null ? n : n + v; return PC[k] || (PC[k] = v == null ? P[n]() : P[n](v)); };

// ——————————— the sets ———————————
// each item: [piece, x, y (null = on the ground; a number = offset from the ground), scale, depth: 'near' | 'far' (faint, behind) | 'top' (hung from above, y absolute) | 'sky' (faint, y absolute), extra]
const ON = null;
export const SETS = {
  palace: { ground: 'stone', items: [['palace', 960, ON, 1.25, 'far'], ['pillar', 560, ON, 1, 'near'], ['pillar', 1360, ON, 1, 'near'], ['torana', 960, 210, 1, 'top']] },
  court: { ground: 'stone', items: [['throne', 1250, ON, .9, 'near'], ['pillar', 560, ON, 1, 'near'], ['pillar', 1360, ON, 1, 'near'], ['canopy', 1250, 300, .9, 'top'], ['torana', 960, 200, 1, 'top']] },
  city: { ground: 'stone', items: [['skyline', 960, ON, 1.2, 'far'], ['banner', 600, ON, .8, 'near'], ['banner', 1330, ON, .8, 'near']] },
  gate: { ground: 'stone', items: [['skyline', 960, ON, 1.1, 'far'], ['torana', 960, 260, 1.05, 'top'], ['pillar', 590, ON, 1.05, 'near'], ['pillar', 1330, ON, 1.05, 'near']] },
  village: { ground: 'earth', items: [['hut', 640, ON, .85, 'near'], ['tree', 1300, ON, 1, 'near'], ['palm', 1000, ON, .9, 'far']] },
  ashram: { ground: 'earth', items: [['banyan', 700, ON, 1.05, 'near'], ['hut', 1300, ON, .8, 'near'], ['altar', 1000, ON, .55, 'near'], ['fire', 1000, -58, .4, 'near', 'fire'], ['kalash', 840, ON, .6, 'near']] },
  forest: { ground: 'grass', items: [['banyan', 580, ON, 1.1, 'near'], ['tree', 1340, ON, 1.1, 'near'], ['tree', 960, ON, .9, 'far'], ['palm', 760, ON, .8, 'far'], ['palm', 1180, ON, .85, 'far']] },
  river: { ground: 'water', items: [['reeds', 600, ON, 1, 'near'], ['reeds', 1340, ON, .9, 'near'], ['boat', 1290, -150, .62, 'far', 'bob'], ['palm', 700, ON, .75, 'far']] },
  ocean: { ground: 'water', items: [['waves', 960, ON, 1, 'near', 'roll'], ['boat', 1260, -150, .62, 'far', 'bob'], ['waves', 960, -40, .8, 'far', 'roll']] },
  mountain: { ground: 'earth', items: [['mountain', 960, ON, 1, 'far'], ['tree', 600, ON, .8, 'near'], ['palm', 1350, ON, .7, 'near']] },
  kailash: { ground: 'snow', items: [['snowpeak', 960, ON, 1.05, 'far'], ['mountain', 520, ON, .6, 'far'], ['mountain', 1400, ON, .6, 'far']] },
  cave: { ground: 'stone', items: [['rockarch', 960, ON, 1, 'near'], ['fire', 1220, 0, .45, 'near', 'fire']] },
  battlefield: { ground: 'battle', items: [['chariot', 1300, ON, .8, 'near'], ['banner', 600, ON, .9, 'near'], ['banner', 1150, ON, .7, 'far'], ['arrows', 820, ON, .9, 'near'], ['arrows', 1400, ON, .7, 'near']] },
  yamlok: { ground: 'dark', items: [['yamagate', 560, ON, .9, 'near'], ['fire', 1380, 0, .5, 'near', 'fire']] },
  devlok: { ground: 'cloud', items: [['palace', 960, -120, 1.1, 'far'], ['mandala', 960, 360, .9, 'sky', 'spin'], ['pillar', 570, ON, .95, 'near'], ['pillar', 1350, ON, .95, 'near']] },
  lanka: { ground: 'sand', items: [['towers', 960, ON, 1.05, 'far'], ['palm', 600, ON, .9, 'near'], ['palm', 1340, ON, .85, 'near']] },
  cosmic: { ground: 'cloud', items: [['stars', 960, 380, 1.2, 'sky', 'twinkle'], ['mandala', 960, 420, 1, 'sky', 'spin']] },
  night: { ground: 'grass', items: [['tree', 600, ON, 1, 'near'], ['tree', 1360, ON, .9, 'near'], ['stars', 960, 300, 1, 'sky', 'twinkle']] },
  plain: { ground: 'grass', items: [['tree', 1340, ON, .8, 'far'], ['reeds', 620, ON, .7, 'near']] }
};
// sky piece by time of day: [item name, x, y, scale]
export const SKY = { dawn: ['sun', 1240, 470, .8], day: ['sun', 1260, 260, .75], sunset: ['sun', 1220, 560, 1.05], night: ['moon', 1260, 270, .8], storm: ['cloud', 1100, 250, 1.2], divine: ['sun', 960, 260, .9], blood: ['sun', 1220, 420, 1] };
// lamp colour by time of day: light colour, hot-core colour, exposure multiplier
export const LIGHT = {
  dawn: { lcol: [1, .74, .58], hot: [1, .86, .7], ex: 1 }, day: { lcol: [1, .84, .6], hot: [1, .92, .7], ex: 1.08 }, sunset: { lcol: [1, .64, .34], hot: [1, .8, .5], ex: .98 },
  night: { lcol: [.62, .7, 1], hot: [.8, .86, 1], ex: .82 }, storm: { lcol: [.7, .74, .86], hot: [.9, .9, 1], ex: .8 }, divine: { lcol: [1, .82, .5], hot: [1, .95, .75], ex: 1.15 },
  blood: { lcol: [1, .42, .3], hot: [1, .62, .42], ex: .92 }
};
export function buildSets() { for (const k of Object.keys(P)) if (k !== 'fire') pc(k); for (let v = 0; v < 3; v++) pc('fire', v); for (const k of Object.keys(GROUNDS)) groundPc(k); }
const GPC = {}; export const groundPc = k => GPC[k] || (GPC[k] = ground(k));
