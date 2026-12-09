// Katha reel — shadow-puppet prototype (vertical 1080×1920, 30 fps). Same story, voice and music as the posted Nachiketa reel.
import { makeGL } from './gl.js';
import { canvas } from './carve.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, vnoise } from '/core/lib.js';
import { buildPuppets, drawFigure, drawCow, drawRods, BOY_STAND, BOY_KNEEL, ADULT_STAND, COW_Y } from './puppets.js';
import { buildScenery, place, groundY } from './scenery.js';
import { buildStageV, drawFrameV, drawAudienceV, drawCaps, CLOTH } from './stage_v.js';
import { T, SHOTS, DUR, CAPS } from './timing.js';

const qs = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const [trc, tr] = canvas(W, H), [frc, fr] = canvas(W, H);
const GL = makeGL(document.getElementById('gl'));
await document.fonts.load('400 70px "Tiro Devanagari Hindi"', 'नचिकेता कथा अनसुनी');
await document.fonts.load('400 120px "Rozha One"', 'नचिकेता अनसुनी कथाएँ यमराज पिता');
buildPuppets(); const SC = buildScenery(), SV = buildStageV();

const E = (t, a, b) => ss(seg(t, a, b));
const fl = (t, k) => 1 + .06 * (vnoise(t * 7 + k * 13) - .5) * 2 + .03 * Math.sin(t * 23 + k);
const pressOn = (t, t0) => { const u = eo(seg(t, t0, t0 + .5)); return { s: lerp(2.3, 1, u), blur: lerp(28, 0, u), alpha: lerp(.3, 1, u) }; };
const liftOff = (t, t0) => { const u = seg(t, t0, t0 + .7); return { s: 1 + .9 * ei(u), blur: 28 * u, alpha: 1 - ei(u), gone: u >= 1 }; };
const life = (t, t0, t1) => { if (t < t0) return null; if (t1 != null && t >= t1) { const l = liftOff(t, t1); return l.gone ? null : l; } return pressOn(t, t0); };
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];

// —— positions (world = the film's screen units; ground at 905) ——
const FX = 640, BX = 1120, YX = 760, GATEX = 470, ALTX = 380;
const fY = x => groundY(x) - ADULT_STAND.father, yY = x => groundY(x) - ADULT_STAND.yama;
const bY = x => groundY(x) - BOY_STAND, bK = x => groundY(x) - BOY_KNEEL;
const ACT1 = [T.rewind + .7, T.liftI];          // the sacrifice is on the cloth
const DOOR = t => t < T.rewind + .7 || t >= T.pressII;   // Death's door is on the cloth (hook, then Act II)

// ================= Lamps =================
const LP = [[960, 420], [420, 470], [1480, 450], [1760, 560], [760, 250], [1160, 250], [960, 190], [960, 330], [1060, 300], [0, 0]];
const flare = (t, t0) => { const u = t - t0; if (u < 0) return 0; return u < .3 ? eo(u / .3) + .5 * Math.sin(u / .3 * Math.PI) : 1; };
const snuff = (t, t0) => { const u = (t - t0) / .3; return u < 0 ? 1 : u < 1 ? (1 - u) * (.7 + .3 * Math.sin(u * 40)) : 0; };
function lampI(k, t) {
  let I = 0;
  const RL = { 0: T.relight[0], 5: T.relight[1], 4: T.relight[2], 6: T.relight[3], 2: T.relight[4], 1: T.relight[5], 3: T.relight[6] };
  if (k === 0) {
    I = t < T.rewind ? .85 : 1;
    I *= 1 - .6 * E(t, T.rewind, T.rewind + .3) * (1 - E(t, T.pressI, T.pressI + .4));
    I *= 1 - .55 * E(t, T.curse, T.curse + .2) * (1 - E(t, T.lampII, T.lampII + .4));
    I *= snuff(t, T.pinch[3]);
  } else if (k <= 3) I = t < T.pressI ? 0 : flare(t, T.pressI + .08 * k) * snuff(t, T.snuff1[k - 1]);
  else if (k <= 6) { I = flare(t, T.boon[k - 4]); if (k === 6) I *= 1 - .45 * E(t, T.boon3dip, T.boon3dip + .5); I *= snuff(t, T.pinch[6 - k]); }
  else if (k <= 8 || (k === 9 && t < T.pinch[0])) { const i = k - 7; I = flare(t, T.tempt[i]) * 1.1 * snuff(t, T.lift[i] + .1); }
  if (RL[k] != null && t >= RL[k]) I = Math.max(I, flare(t, RL[k]));
  if (t > T.end - 1.2) I *= 1 - E(t, T.end - 1.2, T.end - .1);
  return Math.max(0, I * fl(t, k));
}
function lamps(t) {
  const L = LP.map(([x, y], k) => [x, y - 10, lampI(k, t), .5]);
  if (t >= T.pinch[0]) { const c = boyChest(t), v = E(t, T.pinch[0], T.inner) * (1 - E(t, T.end - 1.2, T.end - .1)) * (1 + .08 * Math.sin(t * 17)); L[9] = [c[0], c[1] + 6, .07 * v, 22]; }
  return L;
}

// ================= Acting =================
function mixP(A, B, u) {
  const o = { ...A };
  for (const k of Object.keys(B)) { const a = A[k], b = B[k];
    if (typeof a === 'number' && typeof b === 'number' && !k.startsWith('bend')) o[k] = lerp(a, b, u);
    else if (Array.isArray(a) && Array.isArray(b)) o[k] = a.map((v, i) => lerp(v, b[i], u));
    else o[k] = u < .5 ? (a ?? b) : b; }
  return o;
}
function keyed(t, keys) { let p = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t0, q, d = .4] = keys[i]; if (t < t0) break; p = mixP(p, q, ss((t - t0) / d)); } return p; }
const tremor = (p, t, seed, k = 1) => ({ ...p, x: p.x + (vnoise(t * 2.1 + seed) - .5) * 3 * k, y: p.y + (vnoise(t * 2.7 + seed + 9) - .5) * 2.4 * k, rot: (p.rot || 0) + (vnoise(t * 1.7 + seed + 4) - .5) * .018 * k });
const BSTAND = { head: 0, rot: 0, handF: [8, 96], handB: [-2, 98], legF: [-.04, .06], legB: [.06, .04] };
const BASK = { head: -.16, rot: -.05, handF: [62, 30], handB: [26, 78], legF: [-.22, .14], legB: [.18, .06] };
const BKNEEL = { head: .08, rot: 0, handF: [44, 88], handB: [36, 92], legF: [-1.52, 3.0], legB: [-1.44, 2.92] };
const BFOLD = { head: -.04, rot: 0, handF: [30, 34], handB: [26, 40] };
const BFIRM = { head: -.14, rot: -.03, handF: [6, 96], handB: [-4, 98] };
function boyWalk(t, t0, t1, x0, x1) {
  const u = seg(t, t0, t1), ph = (t - t0) * 9, s = Math.sin(ph), x = lerp(x0, x1, ss(u));
  return { ...BSTAND, x, y: bY(x) - Math.abs(s) * 5, legF: [-.05 + .38 * s, .25 * (1 + Math.sin(ph + 1.4))], legB: [.05 - .38 * s, .25 * (1 - Math.sin(ph + 1.4))], handF: [8 - 18 * s, 94], handB: [-2 + 18 * s, 96], rot: .04 };
}
function boyPose(t) {
  let p;
  if (t < T.rewind + .7) {                                // hook: kneeling at Death's door, looks up on "यमराज", turns to us on his name
    const kneel = { ...BKNEEL, x: BX, y: bK(BX) };
    p = keyed(t, [[0, { ...kneel, head: .18 }], [T.hookYama - .1, { ...kneel, head: -.16, rot: -.03 }, .35], [T.nameCard, { ...kneel, head: -.02 }, .5]]);
    const l = t >= T.rewind ? liftOff(t, T.rewind) : null; if (l) { if (l.gone) return null; Object.assign(p, { scale: l.s, blur: l.blur, alpha: l.alpha }); }
  } else if (t < T.boyIn) return null;
  else if (t < T.boyAt) p = boyWalk(t, T.boyIn, T.boyAt, 1280, BX);
  else if (t < T.liftI + .7) {
    const base = { ...BSTAND, x: BX, y: bY(BX) };
    p = keyed(t, [[0, base], [T.asks[0] - .12, { ...base, ...BASK, x: BX - 14 }, .22], [T.asks[1] - .12, { ...base, ...BASK, x: BX - 28, head: -.2 }, .22], [T.asks[2] - .12, { ...base, ...BASK, x: BX - 42, head: -.24 }, .22],
      [T.point + .05, { ...base, x: BX - 20, rot: .1, head: .16 }, .25], [T.curse, { ...base, x: BX - 20, rot: .14, head: .3 }, .5]]);
    p.y -= 6 * T.asks.reduce((a, s) => a + Math.max(0, Math.sin(Math.PI * seg(t, s - .12, s + .22))), 0);
  } else if (t < T.walk0) return null;
  else if (t < T.walk1) p = boyWalk(t, T.walk0, T.walk1, 1500, BX);
  else if (t < T.rise) {
    const stand = { ...BSTAND, x: BX, y: bY(BX) }, kneel = { ...BKNEEL, x: BX, y: bK(BX) };
    const keys = [[0, stand], [T.kneel, kneel, .6]];
    T.nights.forEach((n, i) => keys.push([n, { ...kneel, head: .1 + .07 * (i + 1), rot: .015 * (i + 1) }, .4]));
    keys.push([T.yama - .15, { ...kneel, head: -.12, rot: -.02 }, .25]);
    p = keyed(t, keys);
  } else {
    const kneel = { ...BKNEEL, x: BX, y: bK(BX), head: -.12 }, stand = { ...BSTAND, x: BX, y: bY(BX) };
    p = keyed(t, [[0, kneel], [T.rise, { ...stand, head: -.06 }, .7], [T.rise + 1.2, { ...stand, ...BFOLD }, .5], [T.boyAsk3, { ...stand, ...BASK, handF: [52, 40] }, .4],
      [T.tempt[0] - .3, { ...stand, ...BFIRM }, .5], [T.lift[0] - .4, { ...stand, ...BFIRM, head: -.2, rot: -.05 }, .4], [T.stop, { ...stand, ...BFIRM, head: -.05 }, .6],
      [T.pinch[0], { ...stand, ...BFIRM, head: -.18 }, 1.2], [T.relight[2], { ...stand, ...BFOLD, head: -.06 }, .7]]);
  }
  p = tremor({ ...p, face: -1 }, t, 3, t > T.yama && t < T.lift[2] ? 1.4 : 1);
  for (const [t0, f] of [[T.boyIn, pressOn], [T.walk0, pressOn]]) if (t >= t0 && t < t0 + .5) { const m = f(t, t0); Object.assign(p, { scale: m.s, blur: m.blur, alpha: m.alpha }); }
  if (t >= T.liftI && t < T.walk0) { const l = liftOff(t, T.liftI); Object.assign(p, { scale: l.s, blur: l.blur, alpha: l.alpha }); }
  return p;
}
function boyChest(t) { const p = boyPose(t) || { x: BX, y: bY(BX), rot: 0 }; const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), lx = -3, ly = -56; return [p.x - (lx * c - ly * s), p.y + (lx * s + ly * c)]; }
function fatherPose(t) {
  if (t < ACT1[0] || t >= T.liftI + .7) return null;
  const face = t < T.fatherTurn ? -1 : lerp(-1, 1, ss(seg(t, T.fatherTurn, T.fatherTurn + .2)));
  const base = { x: FX, y: fY(FX), ladle: true };
  const pour = { ...base, rot: .06, head: .1, handF: [78, 40], handB: [-6, 96], ladleRot: .2 }, pour2 = { ...pour, handF: [92, 54], ladleRot: .6, head: .14 };
  const keys = [[0, pour]];
  for (let k = 0; T.pressI + .3 + k * 1.2 < T.asks[1]; k++) keys.push([T.pressI + .3 + k * 1.2, k % 2 ? pour : pour2, .55]);
  keys.push([T.asks[1], { ...pour, head: -.04, rot: 0 }, .3]);
  keys.push([T.fatherTurn + .05, { ...base, rot: -.02, head: -.06, handF: [40, 80], handB: [-10, 96], ladle: false }, .22]);
  keys.push([T.point - .12, { ...base, rot: .06, head: .02, handF: [10, 40], handB: [-16, 70], ladle: false }, .12]);
  keys.push([T.point, { ...base, rot: -.08, head: -.12, handF: [128, -14], handB: [-36, 60], ladle: false }, .15]);
  keys.push([T.fatherHold, { ...base, rot: -.1, head: -.16, handF: [130, -24], handB: [-36, 56], ladle: false }, .25]);
  let p = tremor({ ...keyed(t, keys), face }, t, 7, t > T.point && t < T.curse ? 1.8 : 1);
  if (t < T.pressI + .5) { const m = pressOn(t, T.pressI); Object.assign(p, { scale: m.s, blur: m.blur, alpha: m.alpha }); }
  if (t >= T.liftI) { const l = liftOff(t, T.liftI); Object.assign(p, { scale: l.s, blur: l.blur, alpha: l.alpha }); }
  return p;
}
function yamaPose(t) {
  if (t < T.yama) return null;
  const base = { x: YX, y: yY(YX), handB: [-8, 112], handF: [36, 100], head: .04 };
  let p = keyed(t, [[0, { ...base, rot: -.04, head: -.1, handF: [90, 20] }], [T.yama + .5, { ...base, handF: [60, 70] }, .6],
    [T.rise - .3, { ...base, head: .08, handF: [92, 30] }, .4], [T.yamaPalm, { ...base, head: .06, handF: [96, -10] }, .35],
    [T.boon[0] - .3, { ...base, handF: [80, -60], head: -.04 }, .3], [T.boon[1] - .3, { ...base, handF: [100, -50], head: -.06 }, .3],
    [T.boon3dip - .3, { ...base, rot: .03, head: .14, handF: [40, 96] }, .5],
    [T.tempt[0] - .2, { ...base, handF: [122, 30], rot: -.03 }, .3], [T.tempt[1] - .2, { ...base, handF: [118, -30] }, .3], [T.tempt[2] - .2, { ...base, handF: [128, 6] }, .3],
    [T.lift[2] + .3, { ...base, rot: .04, head: .18, handF: [40, 100] }, .8], [T.stop + .05, { ...base, rot: -.02, head: -.08, handF: [50, -110] }, .4],
    [T.inner, { ...base, head: .06, handF: [70, -60] }, .6], [T.push0 + .3, { ...base, rot: .03, head: .16, handF: [62, 46] }, .8],
    [T.relight[0], { ...base, rot: .05, head: .2, handF: [56, 70] }, 1.0], [T.relight[3], { ...base, rot: .08, head: .24, handF: [44, 86] }, .7]]);
  if (t >= T.stop + .2 && t < T.inner) { const k = T.pinch.reduce((a, s) => a + Math.max(0, Math.sin(Math.PI * seg(t, s - .2, s + .15))), 0); p.handF = [p.handF[0] + 10 * k, p.handF[1] + 16 * k]; }
  p = tremor({ ...p, face: 1 }, t, 11, 1.2);
  if (t < T.yama + .5) { const m = pressOn(t, T.yama); Object.assign(p, { scale: m.s, blur: m.blur, alpha: m.alpha }); }
  return p;
}
// the hook's looming Death: Yama pressed on huge and blurred behind the cloth, lifted off again
function yamaGhost(t) { if (t < T.hookYama || t >= T.hookYamaOff + .7) return null; const on = eo(seg(t, T.hookYama, T.hookYama + .6)), off = seg(t, T.hookYamaOff, T.hookYamaOff + .7);
  return { x: 880, y: yY(880) - 120, face: 1, scale: 1.9 + .3 * off, blur: 18 + 22 * off, alpha: .55 * on * (1 - off), head: .1, handF: [110, -40], handB: [-8, 112] }; }
const nooseSwing = t => { const u = t - T.yama; return (u > 0 && u < 3 ? .5 * Math.exp(-u * 1.6) * Math.sin(u * 7) : 0) + .06 * Math.sin(t * 1.3); };

// ================= Camera (vertical: visible world width = 1080 / z) =================
function camRaw(t) {
  const [t0, t1, name] = shotAt(t), u = clamp((t - t0) / (t1 - t0));
  const chest = boyChest(t);
  switch (name) {
    case 'hook': {
      const crash = back(seg(t, .35, .35 + 5 / 30), 1.3), wide = eio(seg(t, T.hookYama - .2, T.hookYama + .5)), name2 = eio(seg(t, T.nameCard - .2, T.nameCard + .6));
      let c = [lerp(1080, 1110, crash), lerp(598, 700, crash), lerp(1.5, 2.0, crash)];
      c = [lerp(c[0], 990, wide), lerp(c[1], 564, wide), lerp(c[2], 1.35, wide)];
      return [lerp(c[0], 1080, name2), lerp(c[1], 560, name2), lerp(c[2], 1.45, name2)];
    }
    case 'yajna': return [lerp(780, 840, u), 551, lerp(1.3, 1.38, eio(u))];
    case 'two': return [lerp(870, 880, eio(u)), 581, lerp(1.4, 1.42, u)];
    case 'asks': { const i = T.asks.filter(s => t >= s).length, Z = [1.42, 1.52, 1.62, 1.72], Cx = [880, 890, 895, 900], Cy = [581, 565, 550, 535];
      const pop = i ? back(seg(t, T.asks[i - 1], T.asks[i - 1] + 5 / 30), 1.4) : 1, j = Math.max(0, i - 1);
      return [lerp(Cx[j], Cx[i], pop), lerp(Cy[j], Cy[i], pop), lerp(Z[j], Z[i], pop)]; }
    case 'father': return [lerp(700, 690, u), lerp(420, 400, u), lerp(2.1, 2.25, eio(u))];
    case 'journey': { const bx = (boyPose(t) || { x: BX }).x; return [lerp(960, clamp(bx - 80, 600, 1400), E(t, T.walk0, T.walk0 + .6)), lerp(560, 600, u), lerp(1.3, 1.55, E(t, T.walk0, T.walk1))]; }
    case 'nights': { const v = eio(seg(t, T.walk1, T.walk1 + 1.2)); return [lerp(1120, 900, v), lerp(600, 564, v), lerp(1.55, 1.35, v)]; }
    case 'yama': { const c = back(seg(t, T.yama, T.yama + 5 / 30), 1.3), r = eio(seg(t, T.yama + .45, T.yama + 1.5));
      const cr = [lerp(900, 760, c), lerp(564, 420, c), lerp(1.35, 1.9, c)], med = [930, 588, lerp(1.45, 1.5, u)];
      return [lerp(cr[0], med[0], r), lerp(cr[1], med[1], r), lerp(cr[2], med[2], r)]; }
    case 'boons': return [lerp(940, 950, u), lerp(588, 560, eio(u)), lerp(1.5, 1.4, eio(u))];
    case 'tempt': return [lerp(960, 980, u), lerp(560, 560, u), lerp(1.36, 1.3, eio(seg(t, t0, t0 + 1.5)))];
    case 'inner': { const v = eio(seg(t, T.push0, T.push1)); return [lerp(980, chest[0], v), lerp(560, chest[1], v), lerp(1.3, 2.4, v)]; }
    case 'relight': { const v = eio(seg(t, T.pull0, T.pull1)); return [lerp(chest[0], 960, v), lerp(chest[1], 300, v), lerp(2.4, .52, v)]; }
    case 'cta': return [960, 300, lerp(.52, .5, u)];
  }
  return [960, 520, 1];
}
function camAt(t) {
  const c = camRaw(t), [x0, y0, x1, y1] = CLOTH;
  if (c[2] >= 1) { c[0] = clamp(c[0], x0 + W / 2 / c[2], x1 - W / 2 / c[2]); c[1] = clamp(c[1], y0 + H / 2 / c[2], y1 - H / 2 / c[2]); }
  return c;
}
const camM = ([cx, cy, z]) => [z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z];

// ================= Drawing =================
function rodsFor(g, r, k, face) { drawRods(g, r.rods, r.rods.map((q, j) => [q[0] - (120 - j * 36) * k * face, q[1] + 900 * k]), 2.4 * k, .66); }
function drawScreen(t, C) {
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = '#fff'; tr.fillRect(0, 0, W, H);
  const k = C[0];
  place(tr, C, SV.base, 0, 0);
  // ground: the courtyard for the sacrifice, Death's river bank otherwise
  const gI = life(t, ACT1[0], ACT1[1]); if (gI) place(tr, C, SC.ground, 960 * (1 - gI.s), 940 * (1 - gI.s), { s: gI.s, alpha: gI.alpha, blur: gI.blur });
  if (DOOR(t)) { const m = t < T.rewind + .7 ? (t >= T.rewind ? liftOff(t, T.rewind) : { s: 1, alpha: 1, blur: 0 }) : pressOn(t, T.pressII); if (!m.gone) place(tr, C, SC.groundDark, 960 * (1 - m.s), 940 * (1 - m.s), { s: m.s, alpha: m.alpha, blur: m.blur }); }
  // Act I: altar, fire, cows, father
  if (gI) {
    place(tr, C, SC.altar, ALTX, groundY(ALTX) + 4, { s: gI.s, alpha: gI.alpha, blur: gI.blur });
    const fv = Math.floor(t * 12) % 3; place(tr, C, SC.fire[fv], ALTX, groundY(ALTX) - 100, { s: gI.s * (1 + .05 * Math.sin(Math.floor(t * 12) * 1.7)), r: Math.sin(Math.floor(t * 12) * 2.1) * .03, alpha: gI.alpha, blur: gI.blur });
  }
  T.cow.forEach((c0, i) => {
    if (t < c0 || t > T.liftI) return; const x = 760 + (t - c0) * 230; if (x > 2300) return;
    const pn = pressOn(t, c0);
    const r = drawCow(tr, C, i, { x, y: COW_Y + (groundY(x) - 905), ph: (t - c0) * 7 + i, head: .1 * Math.sin((t - c0) * 1.3 + i), scale: .92 * pn.s, blur: pn.blur, alpha: pn.alpha });
    if (!pn.blur) drawRods(tr, r.rods, r.rods.map(q => [q[0] - 90 * k, q[1] + 900 * k]), 2.4 * k, .5);
  });
  const fp = fatherPose(t); if (fp) { const r = drawFigure(tr, C, 'father', fp); if (!fp.blur) rodsFor(tr, r, k, fp.face >= 0 ? 1 : -1); }
  // Death's door, sun and moon
  if (DOOR(t)) { const m = t < T.rewind + .7 ? (t >= T.rewind ? liftOff(t, T.rewind) : { s: 1, alpha: 1, blur: 0 }) : pressOn(t, T.pressII); if (!m.gone) place(tr, C, SC.gate, GATEX, groundY(GATEX) + 4, { s: .85 * m.s, alpha: m.alpha, blur: m.blur }); }
  const sky = life(t, T.pressII + .1, T.tempt[0] - .7);
  if (sky) { const n = T.nights.filter(s => t >= s).length, isMoon = n % 2 === 1, last = n ? T.nights[n - 1] : T.pressII, kick = n ? 1 - eo(seg(t, last, last + .16)) : 0;
    place(tr, C, isMoon ? SC.moon : SC.sun, 1220, 250 - 8 * kick + 4 * Math.sin(t * .9), { s: sky.s * .9, alpha: sky.alpha, blur: sky.blur, r: isMoon ? -.1 : t * .03 }); }
  // temptations
  [[SC.gold, 950, groundY(950) + 4, .72], [SC.palace, 950, 560, .66], [SC.banyan, 1330, groundY(1330) + 4, .7]].forEach(([pc, x, y, s], i) => {
    const l = life(t, T.tempt[i], T.lift[i]); if (!l) return;
    place(tr, C, pc, x, y + Math.sin(t * 1.4 + i) * 3, { s: s * l.s, alpha: l.alpha, blur: l.blur });
  });
  const gh = yamaGhost(t); if (gh) drawFigure(tr, C, 'yama', gh, { nooseSwing: .2 });
  const yp = yamaPose(t); if (yp) { const r = drawFigure(tr, C, 'yama', yp, { nooseSwing: nooseSwing(t) }); if (!yp.blur) rodsFor(tr, r, k, 1); }
  const bp = boyPose(t); if (bp) { const r = drawFigure(tr, C, 'boy', bp); if (!bp.blur) rodsFor(tr, r, k, -1); }
  // name card in the hook, follow plaque at the end
  if (t >= T.nameCard && t < T.nameOff + .7) { const m = t < T.nameOff ? pressOn(t, T.nameCard) : liftOff(t, T.nameOff); if (!m.gone) place(tr, C, SC.title, 1080, 250, { s: .55 * m.s, alpha: m.alpha, blur: m.blur }); }
  if (t >= T.cta) { const m = pressOn(t, T.cta); place(tr, C, SV.follow, 960, -80, { s: m.s, alpha: m.alpha, blur: m.blur }); }
}
function render(t) {
  fr.setTransform(1, 0, 0, 1, 0, 0); fr.clearRect(0, 0, W, H); fr.globalAlpha = 1; fr.filter = 'none';
  const cam = camAt(t), C = camM(cam), L = lamps(t);
  drawScreen(t, C);
  const nEff = L.reduce((a, l) => a + l[2], 0);
  if (cam[2] < .95) { drawFrameV(fr, C, clamp(nEff, .2, 3) / 1.5); drawAudienceV(fr, E(t, T.pull0 + 1.5, T.pull1) * .92, t); }
  if (!qs.get('nocap')) drawCaps(fr, CAPS, t);
  const inner = t >= T.pinch[0] ? E(t, T.pinch[0], T.inner) * (1 - E(t, T.relight[0], T.relight[2])) : 0;
  const fade = t > T.end - .5 ? E(t, T.end - .5, T.end - .03) : 0;
  GL.render(trc, frc, { lamps: L, cam, rect: CLOTH, sigB: 700, sigC: 120, amb: lerp(.3, .05, inner), time: t, expo: lerp(1.4 / Math.sqrt(Math.max(1, nEff)), 2.0, inner),
    vign: lerp(.45, .7, inner), sat: 1.1, contrast: .15, bloom: .3 + .25 * inner + .15 * clamp((nEff - 4) / 4, 0, 1), fade, fadeCol: [0, 0, 0] });
}
window.render = render; window.DUR = DUR; window.EV = [];
render(parseFloat(qs.get('t') ?? '5'));
window.READY = true;
