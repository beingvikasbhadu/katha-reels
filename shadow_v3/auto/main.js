// Automatic v3 reel player: stages ANY katha script (script.json + word timings, packed into /reel.json by plan.py) as a shadow-puppet show.
// Vertical 1080×1920. Everything is a function of time t (render(t)), so frames can be rendered in any order by parallel browsers.
// Grammar (same as the approved prototype): pieces are PRESSED ON (big, blurred → sharp) and LIFTED OFF; lamps dip for a scene change;
// puppets act on the spoken words; the camera frames the speaker, pops on punch lines, pulls back to the lacquer frame at the end.
import { makeGL } from '../gl.js';
import { canvas, rivet } from '../carve.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, vnoise, mulberry } from '../lib.js';
import { plaque, place } from '../scenery.js';
import { buildStageV, drawFrameV, drawAudienceV, drawCaps, CLOTH } from '../stage_v.js';
import { buildCharacter, drawPuppet, STAND, kOf, isGod, hasLegs, heightOf } from './puppet.js';
import { SETS, SKY, LIGHT, buildSets, pc, groundPc, groundY, GROUND } from './sets.js';
import { item } from './items.js';

const qs = new URLSearchParams(location.search);
const W = 1080, H = 1920;
const R = await (await fetch('/reel.json')).json();
const [trc, tr] = canvas(W, H), [frc, fr] = canvas(W, H);
const GL = makeGL(document.getElementById('gl'));
const sample = (R.title || '') + Object.values(R.cast).map(c => c.name || '').join('') + 'अनसुनी कथाएँ';
await document.fonts.load('400 70px "Tiro Devanagari Hindi"', sample);
await document.fonts.load('400 120px "Rozha One"', sample);
const L = R.lines, DUR = R.dur, CTA = R.cta ?? L[L.length - 1].t0, PULL = Math.max(L[Math.max(0, L.length - 2)].t1 - .6, CTA - 2.4);

// ================= puppets (one per look: a line's "set" makes a second puppet from that moment) =================
const LOOK = {};    // id → [[t, puppetId]]
for (const [id, spec] of Object.entries(R.cast)) { buildCharacter(id, spec); LOOK[id] = [[-1, id]]; }
L.forEach((l, i) => { for (const [id, patch] of Object.entries(l.set || {})) { if (!R.cast[id]) continue; const pid = `${id}@${i}`, prev = LOOK[id][LOOK[id].length - 1][1];
  buildCharacter(pid, { ...R.cast[prev] || R.cast[id], ...patch }); R.cast[pid] = { ...(R.cast[prev] || R.cast[id]), ...patch }; LOOK[id].push([l.t0 + .2, pid]); } });
const lookAt = (id, t) => { let p = id; for (const [t0, pid] of LOOK[id]) if (t >= t0) p = pid; return p; };
buildSets(); const SV = buildStageV();
// plaques are sized to their text: measure it, shrink the font if a title is very long, then add the carved border
const fit = (text, px, maxW) => { const g = canvas(4, 4)[1]; g.font = `400 ${px}px "Rozha One"`; let w = g.measureText(text).width; if (w > maxW) { px = Math.floor(px * maxW / w); w = maxW; } return [px, w]; };
const [tPx, tW] = fit(R.title || '', 130, 1300);
const TITLE = plaque(Math.max(760, tW + 170), 300, [{ text: R.title || '', font: `400 ${tPx}px "Rozha One"`, y: -14 }, { text: R.series || 'अनसुनी कथाएँ', font: '400 44px "Tiro Devanagari Hindi"', y: 100 }]);
const CARDS = {}; for (const l of L) if (l.card && !CARDS[l.card]) { const [px, w] = fit(l.card, 92, 1200); CARDS[l.card] = plaque(Math.max(420, w + 150), 190, [{ text: l.card, font: `400 ${px}px "Rozha One"`, y: 4 }]); }

// ================= helpers =================
const fl = (t, k) => 1 + .06 * (vnoise(t * 7 + k * 13) - .5) * 2 + .03 * Math.sin(t * 23 + k);
const pressOn = (t, t0, d = .5) => { const u = eo(seg(t, t0, t0 + d)); return { s: lerp(2.2, 1, u), blur: lerp(26, 0, u), alpha: lerp(.25, 1, u), u }; };
const liftOff = (t, t0, d = .6) => { const u = seg(t, t0, t0 + d); return { s: 1 + .8 * ei(u), blur: 26 * u, alpha: 1 - ei(u), gone: u >= 1, u }; };
function keyed(keys, t, mix) {   // keys: [[t0, value, dur]] sorted; eases from the previous value into each key
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t0, q, d = .4] = keys[i]; if (t < t0) break; v = mix(v, q, ss((t - t0) / Math.max(.01, d))); }
  return v;
}
const mixN = (a, b, u) => lerp(a, b, u);
function mixP(A, B, u) {
  const o = { ...A };
  for (const k of Object.keys(B)) { const a = A[k], b = B[k];
    if (typeof a === 'number' && typeof b === 'number' && !k.startsWith('bend')) o[k] = lerp(a, b, u);
    else if (Array.isArray(a) && Array.isArray(b)) o[k] = a.map((v, i) => lerp(v, b[i], u));
    else o[k] = u < .5 ? (a ?? b) : b; }
  return o;
}
const lineAt = t => { let k = 0; for (let i = 0; i < L.length; i++) if (t >= L[i].t0 - .15) k = i; return k; };
const firstKw = l => (l.words.find(w => w.k) || l.words[Math.min(1, l.words.length - 1)] || { s: l.t0 }).s;

// ================= arm poses (palm targets relative to each shoulder; F = the arm toward the audience side the puppet faces) =================
const POSE = {
  rest: { handF: [8, 100], handB: [-4, 102] }, hold: { handF: [56, 44], handB: [-4, 100] }, hold2: { handF: [60, 40], handB: [44, 48] },
  hips: { handF: [22, 70], handB: [-24, 70], bendF: -1, bendB: 1 }, ask: { handF: [76, 30], handB: [-4, 100] }, askL: { handF: [8, 100], handB: [70, 34] },
  offer: { handF: [86, 46], handB: [70, 52] }, point: { handF: [118, -26], handB: [-10, 96] }, pointL: { handF: [8, 100], handB: [116, -22] },
  stop: { handF: [84, -50], handB: [-6, 98] }, bless: { handF: [56, -76], handB: [-4, 100] }, heart: { handF: [20, 34], handB: [-4, 100] },
  namaste: { handF: [36, 26], handB: [30, 28] }, arms_up: { handF: [40, -118], handB: [10, -120] }, think: { handF: [40, -46], handB: [26, 60] },
  shrug: { handF: [66, 36], handB: [-50, 40] }, fight: { handF: [96, 10], handB: [-30, -60] }, archer: { handF: [6, -14], handB: [118, -14] },
  flute: { handF: [64, -58], handB: [44, -54] }, weep: { handF: [44, -72], handB: [-4, 100], head: .24 }, knees: { handF: [44, 88], handB: [36, 92] }, dhyana: { handF: [40, 86], handB: [34, 88] }
};
const GEST = { pray: 'namaste', lift: 'arms_up', meditate: 'dhyana', point: 'point', offer: 'offer', bless: 'bless', think: 'think', weep: 'weep', stop: 'stop', ask: 'ask', fight: 'fight', hips: 'hips', heart: 'heart' };
const EXPR = { calm: {}, smile: { head: -.04 }, serene: { head: .03 }, angry: { rot: .07, head: .08, trem: 1.8 }, stern: { head: -.05, rot: .02 }, surprised: { head: -.16, rot: -.06, jolt: 1 },
  fear: { rot: -.09, head: .1, trem: 2.6 }, sad: { head: .2, rot: .04 }, weary: { head: .16, rot: .06 }, evil: { head: .06, rot: .05 }, laugh: { head: -.1, bounce: 1 } };

// ================= building the timeline =================
const blocks = [];
L.forEach((l, i) => { if (!blocks.length || blocks[blocks.length - 1].sid !== l.scene) blocks.push({ sid: l.scene, i0: i, i1: i }); else blocks[blocks.length - 1].i1 = i; });
blocks.forEach((b, k) => {
  b.sc = R.scenes[b.sid] || { bg: 'plain', tod: 'day', chars: [], fx: [] };
  b.t0 = k ? (L[b.i0 - 1].t1 + L[b.i0].t0) / 2 : 0;
  b.t1 = k < blocks.length - 1 ? (L[b.i1].t1 + L[b.i1 + 1].t0) / 2 : DUR + 1;
  const p = blocks[k - 1]; b.swap = !p || p.sc.bg !== b.sc.bg || p.sc.tod !== b.sc.tod;   // a new stage picture (else the set stays)
});
const blockAt = t => { let k = 0; for (let i = 0; i < blocks.length; i++) if (t >= blocks[i].t0) k = i; return k; };
const AT = { farleft: 0, left: 1, center: 2, right: 3, farright: 4 };
const SLOTS = { 1: [960], 2: [790, 1130], 3: [690, 960, 1230], 4: [620, 850, 1070, 1300] };
const C = {};   // per character: pres (on-stage intervals), x/pose/body/scale/expr keys, one-shot moves
const ch = id => C[id] || (C[id] = { pres: [], xk: [[-9, 960, .1]], pk: [[-9, 'rest', .1]], bk: [[-9, 'stand', .1]], sk: [[-9, 1, .1]], ek: [[-9, 'calm', .1]], fk: [[-9, 1, .1]], shots: [], hold: [], on: false, glow: [] });
const offX = side => side === 'left' ? 260 : 1660;
function enter(id, t, mode, x) {
  const c = ch(id); if (c.on) return; c.on = true;
  if (mode === 'left' || mode === 'right') { c.xk.push([t - .01, offX(mode), .01], [t, x, 1.4]); c.pres.push({ t0: t, on: 'walk' }); c.fk.push([t, mode === 'left' ? 1 : -1, .1]); }
  else { c.xk.push([t - .01, x, .01]); c.pres.push({ t0: t, on: mode }); if (mode === 'appear') c.glow.push([t, t + 1.6]); }
}
function leave(id, t, mode) {
  const c = ch(id); if (!c.on) return; c.on = false; const p = c.pres[c.pres.length - 1]; p.t1 = t; p.off = mode;
  if (mode === 'left' || mode === 'right') { c.xk.push([t, offX(mode), 1.4]); c.fk.push([t, mode === 'left' ? -1 : 1, .1]); p.t1 = t + 1.2; p.off = 'walk'; }
  if (mode === 'vanish') c.glow.push([t - .3, t + .6]);
}
const xAt = (id, t) => keyed(C[id].xk, t, mixN);
const onAt = (id, t) => C[id] && C[id].pres.some(p => t >= p.t0 && (p.t1 == null || t < p.t1));
const FX = [], HANG = [], PROPS = [], FLY = [], SHOTS = [], CARDQ = [], LAMPFX = [];
blocks.forEach((b, k) => {
  const list = (b.sc.chars || []).filter(c => R.cast[c.id]).sort((a, c) => (AT[a.at] ?? 2) - (AT[c.at] ?? 2));
  const xs = SLOTS[Math.min(4, Math.max(1, list.length))] || [960];
  const ids = list.map(c => c.id);
  for (const id of Object.keys(C)) if (C[id].on && !ids.includes(id)) leave(id, b.t0 - .1, 'lift');
  list.forEach((c, j) => {
    const id = c.id, x = xs[j], cc = ch(id), t = b.t0 + (b.swap ? .35 : .05);
    if (!cc.on) enter(id, t + j * .18, c.enter === 'left' || c.enter === 'right' ? c.enter : isGod(id) ? 'appear' : 'press', x);
    else if (Math.abs(xAt(id, b.t0) - x) > 8) cc.xk.push([b.t0 + .1, x, 1.1]);
    const base = c.sit || c.pose === 'knees' ? 'knees' : c.pose === 'dhyana' ? 'dhyana' : (POSE[c.pose] ? c.pose : 'rest');
    cc.pk.push([b.t0, base, .35]); cc.base = base;
    cc.bk.push([b.t0, base === 'knees' ? 'kneel' : base === 'dhyana' ? 'sit' : 'stand', .5]);
    cc.sk.push([b.t0, c.size === 'giant' ? 1.38 : c.size === 'far' ? .8 : 1, .6]);
    cc.ek.push([b.t0, EXPR[c.expr] ? c.expr : 'calm', .3]);
  });
  for (const f of b.sc.fx || []) FX.push({ fx: f, t0: b.t0, t1: b.t1 });
  for (let i = b.i0; i <= b.i1; i++) {
    const l = L[i], kw = firstKw(l);
    for (const [id, p] of Object.entries(l.pose || {})) if (C[id] && POSE[p]) { C[id].pk.push([l.t0 + .05, p, .3]); if (p === 'knees') C[id].bk.push([l.t0, 'kneel', .5]); else if (p === 'dhyana') C[id].bk.push([l.t0, 'sit', .5]); }
    for (const [id, e] of Object.entries(l.expr || {})) if (C[id] && EXPR[e]) C[id].ek.push([l.t0, e, .3]);
    for (const f of l.fx || []) FX.push({ fx: f, t0: l.t0, t1: l.t1 + .4 });
    if (l.card) CARDQ.push({ text: l.card, t0: l.t0 - .1, t1: l.t1 + .3 });
    if (l.cue) LAMPFX.push({ cue: l.cue, t0: l.t0, t1: l.t1 });
    let acted = new Set();
    for (const a of l.acts || []) {
      const id = a.id, t = a.t ?? kw; if (!R.cast[id]) continue; const c = ch(id); acted.add(id);
      const others = Object.keys(C).filter(o => o !== id && onAt(o, t + .01)), tgt = a.target && C[a.target] ? a.target : others.sort((p, q) => Math.abs(xAt(p, t) - xAt(id, t)) - Math.abs(xAt(q, t) - xAt(id, t)))[0];
      const here = xAt(id, t);
      switch (a.act) {
        case 'appear': if (!c.on) enter(id, t, 'appear', c.on ? here : (SLOTS[2][others.length ? (xAt(others[0], t) < 960 ? 1 : 0) : 0] || 960)); break;
        case 'vanish': leave(id, t, 'vanish'); break;
        case 'enter_left': case 'enter_right': if (!c.on) enter(id, t, a.act.slice(6), others.length ? (xAt(others[0], t) < 960 ? 1130 : 790) : 960); break;
        case 'exit_left': case 'exit_right': leave(id, t, a.act.slice(5)); break;
        case 'walk': c.xk.push([t, lerp(here, 960, .45), 1.1]); break;
        case 'rise': case 'stand': c.bk.push([t, 'stand', .7]); c.pk.push([t, 'rest', .5]); break;
        case 'fall': c.bk.push([t, 'lie', .45]); c.pk.push([t, 'rest', .3]); c.shots.push({ kind: 'jolt', t }); break;
        case 'sleep': c.bk.push([t, 'lie', 1.2]); break;
        case 'kneel': c.bk.push([t, 'kneel', .6]); c.pk.push([t, 'knees', .5]); break;
        case 'shrink': c.sk.push([t, .55, .8]); c.glow.push([t - .2, t + 1]); break;
        case 'grow': c.sk.push([t, 1.5, .9]); c.glow.push([t - .2, t + 1]); break;
        case 'fly': c.bk.push([t, 'fly', 1.1]); break;
        case 'land': c.bk.push([t, 'stand', .9]); break;
        case 'bow': c.shots.push({ kind: 'bow', t, d: 1.4 }); break;
        case 'shoot': c.pk.push([t - .45, 'archer', .3], [t + 1.1, c.base || 'rest', .5]); if (tgt) { FLY.push({ item: 'arrow', from: id, to: tgt, t0: t, t1: t + .45 }); C[tgt].shots.push({ kind: 'hit', t: t + .45 }); } break;
        case 'strike': c.shots.push({ kind: 'lunge', t, to: tgt }); c.pk.push([t - .1, 'fight', .2], [t + .9, c.base || 'rest', .5]); if (tgt) C[tgt].shots.push({ kind: 'hit', t: t + .22 }); break;
        case 'give': { const it = l.prop || 'lotus'; c.pk.push([t - .35, 'offer', .3], [t + 1.1, c.base || 'rest', .5]); if (tgt) { FLY.push({ item: it, from: id, to: tgt, t0: t, t1: t + .8 }); C[tgt].hold.push([t + .8, b.t1, it]); C[tgt].pk.push([t + .65, 'hold', .3]); } break; }
        default: if (GEST[a.act]) { const p = GEST[a.act]; c.pk.push([t - .15, p, .3]); if (p !== 'dhyana' && p !== 'weep') c.pk.push([Math.max(t + 1.2, l.t1 - .1), c.base || 'rest', .5]); if (p === 'dhyana') c.bk.push([t, 'sit', .6]); }
      }
    }
    // the speaker talks with a hand when the script gave no move for it on this line
    if (l.who !== 'narrator' && C[l.who] && !acted.has(l.who) && !(l.pose || {})[l.who]) {
      const g = /\?/.test(l.text) ? 'ask' : /!/.test(l.text) ? (l.punch ? 'point' : 'stop') : 'ask';
      C[l.who].pk.push([kw - .15, g, .28], [l.t1 - .05, C[l.who].base || 'rest', .5]);
    }
    if (l.prop && !(l.acts || []).some(a => a.act === 'give')) PROPS.push({ item: l.prop, t0: kw - .1, t1: l.t1 + .2, who: l.who });
    (l.hang || []).forEach((h, j) => HANG.push({ item: h.item || h, t0: (h.t ?? l.t0 + .2) + j * .15, t1: l.t1 + .35, j, n: (l.hang || []).length }));
  }
});
for (const id of Object.keys(C)) { const c = C[id]; if (c.on) { const p = c.pres[c.pres.length - 1]; p.t1 = CTA - .2; p.off = 'lift'; } for (const k of ['xk', 'pk', 'bk', 'sk', 'ek', 'fk']) c[k].sort((a, b) => a[0] - b[0]); }
// facing: the speaker turns to the nearest other puppet, the others turn to the speaker (decided once per line, flips are quick)
L.forEach(l => {
  const t = l.t0 + .02, on = Object.keys(C).filter(id => onAt(id, t)); if (!on.length) return;
  for (const id of on) {
    const x = xAt(id, t); let f;
    if (l.who !== 'narrator' && on.includes(l.who) && l.who !== id) f = xAt(l.who, t) > x ? 1 : -1;
    else { const o = on.filter(q => q !== id).sort((p, q) => Math.abs(xAt(p, t) - x) - Math.abs(xAt(q, t) - x))[0]; f = o ? (xAt(o, t) > x ? 1 : -1) : (x <= 960 ? 1 : -1); }
    C[id].fk.push([l.t0 - .1, f, .22]);
  }
});
for (const id of Object.keys(C)) C[id].fk.sort((a, b) => a[0] - b[0]);

// ================= camera plan =================
const camKeys = [];
const shotFor = (l, k) => {
  const t = (l.t0 + l.t1) / 2, on = Object.keys(C).filter(id => onAt(id, t));
  if (!on.length || l.scene === L[L.length - 1].scene && k === L.length - 1) return null;
  const focus = l.focus && l.focus !== 'wide' && on.includes(l.focus) ? l.focus : (l.who !== 'narrator' && on.includes(l.who) ? l.who : null);
  const xs = on.map(id => xAt(id, t)), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const lying = id => keyed(C[id].bk, t, (a, b, u) => u < .5 ? a : b) !== 'stand';
  if (focus && !(l.focus === 'wide') && (on.length > 1 || l.punch)) {
    const sc = keyed(C[focus].sk, t, mixN), hh = heightOf(focus) * sc, z = clamp(1.95 / Math.sqrt(hh / 460), 1.3, 2.25) * (l.punch ? 1.08 : 1), f = keyed(C[focus].fk, t, mixN);
    return [xAt(focus, t) + 50 * f, GROUND - (lying(focus) ? 150 : hh * .62), z];
  }
  const span = x1 - x0 + 400, tall = Math.max(...on.map(id => heightOf(id) * keyed(C[id].sk, t, mixN))), z = clamp(Math.min(1080 / span, 1250 / tall), 1.12, on.length === 1 ? 1.75 : 1.6);
  return [(x0 + x1) / 2, GROUND - 540 / z - 40, z];
};
L.forEach((l, k) => {
  const s = shotFor(l, k); if (!s) return;
  const prev = camKeys[camKeys.length - 1], swapped = blocks[blockAt(l.t0)].i0 === k && blocks[blockAt(l.t0)].swap;
  const same = prev && Math.abs(prev[1][0] - s[0]) < 40 && Math.abs(prev[1][2] - s[2]) < .12;
  if (!same || l.punch) camKeys.push([l.t0 - (swapped ? -.1 : .12), s, swapped ? .9 : .55, l]);
});
if (!camKeys.length) camKeys.push([0, [960, 500, 1.3], .1, L[0]]);
function camRaw(t) {
  if (t >= PULL) { const v = eio(seg(t, PULL, CTA + 1.2)), c0 = camRaw(PULL - .01); return [lerp(c0[0], 960, v), lerp(c0[1], 300, v), lerp(c0[2], .52, v)]; }
  let cur = camKeys[0][1].slice(), k0 = 0;
  for (let i = 0; i < camKeys.length; i++) { const [t0, s, d] = camKeys[i]; if (t < t0) break; k0 = i; const u = eio((t - t0) / d); cur = [lerp(cur[0], s[0], u), lerp(cur[1], s[1], u), lerp(cur[2], s[2], u)]; }
  const [t0, , , l] = camKeys[k0], tEnd = camKeys[k0 + 1] ? camKeys[k0 + 1][0] : CTA;
  const drift = seg(t, t0, tEnd); cur[2] *= 1 + .05 * ss(drift); cur[1] -= 10 * drift;   // slow push-in through the shot
  if (l && l.punch) { const kw = firstKw(l), p = back(seg(t, kw - .05, kw + .2), 1.6) * (1 - ss(seg(t, l.t1 - .2, l.t1 + .5))); cur[2] *= 1 + .1 * p; }
  if (L[0].cue === 'boom' || L[0].punch) { const c = 1 - back(seg(t, .05, .4), 1.3); cur[2] *= 1 + .32 * c; }   // the hook: crash in
  for (const s of SHAKE) { const u = (t - s) / .35; if (u > 0 && u < 1) { cur[0] += 10 * Math.sin(u * 40) * (1 - u); cur[1] += 6 * Math.cos(u * 33) * (1 - u); } }
  return cur;
}
const SHAKE = LAMPFX.filter(c => c.cue === 'hit' || c.cue === 'dhum').map(c => c.t0 + .05).concat(Object.values(C).flatMap(c => c.shots.filter(s => s.kind === 'hit').map(s => s.t)));
function camAt(t) {
  const c = camRaw(t), [x0, y0, x1, y1] = CLOTH;
  if (c[2] >= 1) { c[0] = clamp(c[0], x0 + W / 2 / c[2], x1 - W / 2 / c[2]); c[1] = clamp(c[1], y0 + H / 2 / c[2], y1 - H / 2 / c[2]); }
  return c;
}
const camM = ([cx, cy, z]) => [z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z];

// ================= lamps =================
const LP = [[960, 420], [420, 470], [1480, 450], [1760, 560], [760, 250], [1160, 250], [960, 190], [700, 520], [1220, 520]];
function lampLevel(t) {
  let I = 1;
  for (const b of blocks) if (b.swap && blocks.indexOf(b) > 0) I *= 1 - .62 * ss(seg(t, b.t0 - .45, b.t0 - .05)) * (1 - ss(seg(t, b.t0 + .25, b.t0 + .75)));
  if (t < .5) I *= lerp(.4, 1, eo(seg(t, 0, .5)));
  for (const c of LAMPFX) {
    if (c.cue === 'boom' || c.cue === 'hit') I *= 1 + .5 * Math.exp(-Math.max(0, t - c.t0) * 4) * (t >= c.t0 ? 1 : 0);
    if (c.cue === 'swell') I *= 1 + .35 * ss(seg(t, c.t0, c.t1)) * (1 - ss(seg(t, c.t1, c.t1 + .8)));
    if (c.cue === 'riser') I *= (1 + .3 * ei(seg(t, c.t0, c.t1))) * (t > c.t1 && t < c.t1 + .5 ? .45 : 1);
    if (c.cue === 'sting') I *= 1 + .6 * (t >= c.t1 - .1 ? Math.exp(-(t - c.t1 + .1) * 5) : 0);
    if (c.cue === 'rewind') I *= 1 - .5 * Math.sin(Math.PI * seg(t, c.t0 - .2, c.t0 + .6));
  }
  for (const f of FX) if (t >= f.t0 && t < f.t1) {
    if (f.fx === 'dark') I *= .62;
    if (f.fx === 'lightning') { const r = mulberry(Math.floor(t * 3) + 7)(); if (r > .72) { const u = (t * 3) % 1; I *= 1 + 2.2 * Math.max(0, 1 - u * 5) * (u < .05 || (u > .12 && u < .16) ? 1 : .4); } }
    if (f.fx === 'fire') I *= 1 + .12 * Math.sin(t * 31) * Math.sin(t * 17);
  }
  if (t > DUR - 1.2) I *= 1 - ss(seg(t, DUR - 1.2, DUR - .1));
  return Math.max(0, I);
}
function lightOf(t) {
  const b = blocks[blockAt(t)], p = blocks[Math.max(0, blockAt(t) - 1)], u = ss(seg(t, b.t0 - .1, b.t0 + .3));
  const A = LIGHT[p.sc.tod] || LIGHT.day, B = LIGHT[b.sc.tod] || LIGHT.day, red = FX.some(f => f.fx === 'red' && t >= f.t0 && t < f.t1);
  const m = (a, c) => a.map((v, i) => lerp(v, c[i], u));
  let lcol = m(A.lcol, B.lcol), hot = m(A.hot, B.hot); if (red) { lcol = [lcol[0], lcol[1] * .55, lcol[2] * .45]; hot = [hot[0], hot[1] * .7, hot[2] * .6]; }
  return { lcol, hot, ex: lerp(A.ex, B.ex, u) };
}

// ================= puppet state at time t =================
function presence(id, t) {
  for (const p of C[id].pres) {
    if (t < p.t0 || (p.t1 != null && t >= p.t1 + .7)) continue;
    if (p.t1 != null && t >= p.t1) { if (p.off === 'walk') return { s: 1, blur: 0, alpha: 1 - seg(t, p.t1, p.t1 + .3) }; const l = liftOff(t, p.t1, p.off === 'vanish' ? .7 : .6); return l.gone ? null : l; }
    if (p.on === 'walk') return { s: 1, blur: 0, alpha: seg(t, p.t0, p.t0 + .25) };
    return pressOn(t, p.t0, p.on === 'appear' ? .8 : .5);
  }
  return null;
}
function poseOf(id, t) {
  const c = C[id], m = presence(id, t); if (!m) return null;
  const k0 = kOf(id), legs = hasLegs(id);
  let p = { ...keyed(c.pk.map(([a, n, d]) => [a, POSE[n] || POSE.rest, d]), t, mixP) };
  const x = xAt(id, t), vx = (xAt(id, t + .04) - xAt(id, t - .04)) / .08, walking = Math.abs(vx) > 25;
  const body = keyed(c.bk.map(([a, s, d]) => [a, { stand: 0, kneel: 1, sit: 2, lie: 3, fly: 4 }[s], d]), t, (a, b, u) => u >= 1 ? b : (u > 0 ? (a === b ? a : a + (b - a) * u) : a));
  const gy = groundY(x), sc = keyed(c.sk, t, mixN);
  const st = { y: gy - STAND * k0 * sc, legF: [-.04, .06], legB: [.06, .04], kneel: 0, rot: 0 };
  const kneelP = { y: gy - 40 * k0 * sc - (legs ? 0 : 70 * k0 * sc), legF: [-1.52, 3.0], legB: [-1.44, 2.92], kneel: 1, rot: 0 };
  const sitP = { y: gy - 44 * k0 * sc - (legs ? 0 : 76 * k0 * sc), legF: [-1.45, 2.7], legB: [-1.3, 2.55], kneel: 1, rot: 0 };
  const lieP = { y: gy - 34 * k0 * sc, legF: [-.02, .02], legB: [.02, .02], kneel: 0, rot: 1.48 };
  const flyP = { y: gy - STAND * k0 * sc - 240, legF: [.35, .35], legB: [.45, .3], kneel: 0, rot: -.12 };
  const SB = [st, kneelP, sitP, lieP, flyP], b0 = Math.floor(body), b1 = Math.min(4, Math.ceil(body)), bu = body - b0;
  let bs = mixP(SB[b0], SB[b1], bu);
  if (body >= 2.5 && body < 3.5) { /* lying: drop with a slight bounce */ }
  Object.assign(p, { x, y: bs.y, legF: bs.legF, legB: bs.legB, kneel: bs.kneel, rot: bs.rot, scale: sc * m.s, alpha: m.alpha, blur: m.blur, t });
  if (body >= 3.5) p.y += 8 * Math.sin(t * 2.2);
  if (walking && body < .5) {   // stepping: legs swing with the distance covered, robes bob
    const ph = x / 26, s = Math.sin(ph);
    if (legs) { p.legF = [-.05 + .38 * s, .25 * (1 + Math.sin(ph + 1.4))]; p.legB = [.05 - .38 * s, .25 * (1 - Math.sin(ph + 1.4))]; }
    p.y -= Math.abs(s) * 5; p.rot += .04 * Math.sign(vx) * (keyed(c.fk, t, mixN) >= 0 ? 1 : -1);
  }
  let face = keyed(c.fk, t, mixN); if (walking) face = vx > 0 ? 1 : -1;
  p.face = Math.abs(face) < .2 ? .2 * Math.sign(face || 1) : face;
  // expression
  const e = EXPR[keyed(c.ek, t, (a, b, u) => u < .5 ? a : b)] || {};
  p.head = (p.head || 0) + (e.head || 0); p.rot += (e.rot || 0) * (body < .5 ? 1 : .3);
  if (e.bounce) p.y -= 4 * Math.abs(Math.sin(t * 9));
  // talking: a small nod on each spoken word of this puppet's line
  const li = lineAt(t), l = L[li];
  if (l && l.who === id && t < l.t1 + .1) { let n = 0; for (const w of l.words) if (t >= w.s && t < w.s + .3) n = Math.max(n, Math.sin(Math.PI * (t - w.s) / .3)); p.head -= .05 * n; p.y -= 2 * n; }
  // one-shot moves
  for (const s of c.shots) {
    if (s.kind === 'bow') { const u = Math.sin(Math.PI * seg(t, s.t, s.t + s.d)); p.rot += .18 * u * (p.face >= 0 ? 1 : -1); p.head += .16 * u; }
    if (s.kind === 'jolt') { const u = seg(t, s.t - .05, s.t + .25); if (u > 0 && u < 1) p.y -= 14 * Math.sin(Math.PI * u); }
    if (s.kind === 'hit') { const u = seg(t, s.t, s.t + .5); if (u > 0 && u < 1) { p.x -= 26 * p.face * Math.sin(Math.PI * u); p.rot -= .12 * p.face * Math.sin(Math.PI * u); } }
    if (s.kind === 'lunge') { const u = seg(t, s.t - .05, s.t + .7); if (u > 0 && u < 1) { const k = u < .3 ? eo(u / .3) : 1 - ss((u - .3) / .7); p.x += 70 * p.face * k; p.rot += .1 * p.face * k; } }
  }
  if (e.trem || 1) { const k = e.trem || 1; p.x += (vnoise(t * 2.1 + id.length * 3) - .5) * 3 * k; p.y += (vnoise(t * 2.7 + id.length * 5 + 9) - .5) * 2.4 * k; p.rot += (vnoise(t * 1.7 + id.length + 4) - .5) * .018 * k; }
  if (e.jolt) { const st0 = c.ek.filter(([a, n]) => n === 'surprised' && a <= t).pop(); if (st0) { const u = seg(t, st0[0], st0[0] + .35); p.y -= 12 * Math.sin(Math.PI * u); } }
  const h = c.hold.find(([a, b]) => t >= a && t < b); if (h) { p.holding = item(h[2]); p.holdingName = h[2]; }
  return p;
}
const glowOf = (id, t) => C[id].glow.reduce((a, [t0, t1]) => Math.max(a, Math.sin(Math.PI * seg(t, t0, t1))), 0) + (isGod(id) && onAt(id, t) ? .35 : 0);

// ================= drawing =================
function rods(g, r, k, face) {   // soft bamboo rods (no blur filter: cheap on machines without a GPU)
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.lineCap = 'round';
  r.rods.forEach((p, i) => { const e = [p[0] - (120 - i * 36) * k * face, p[1] + 900 * k];
    for (const [w, a] of [[7 * k, .18], [3.6 * k, .45]]) { g.globalAlpha = a; g.strokeStyle = '#2a1a10'; g.lineWidth = w * (i ? .75 : 1); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); g.stroke(); }
    g.globalAlpha = .55; g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(p[0], p[1], (i ? 3 : 4) * k, 0, 7); g.fill(); });
  g.restore();
}
function setLife(b, t) {   // how much of block b's set is on the cloth: pressed on at its start, lifted off when the next block swaps
  const k = blocks.indexOf(b), nx = blocks.slice(k + 1).find(q => q.swap);
  let pk = k; while (pk > 0 && !blocks[pk].swap) pk--;
  const t0 = blocks[pk].t0, t1 = nx ? nx.t0 : DUR + 5;
  if (t < t0 - .01) return null;
  if (t >= t1) { const l = liftOff(t, t1 - .25, .55); return l.gone ? null : l; }
  return pk === 0 && t0 < .3 ? { s: 1, blur: 0, alpha: 1 } : pressOn(t, t0 + .05, .55);
}
function drawSet(g, Cm, sc, m, t) {
  const S = SETS[sc.bg] || SETS.plain, gp = groundPc(S.ground);
  const at = (x, y, o) => place(g, Cm, gp, x, y, o);
  at(960 * (1 - m.s), 940 * (1 - m.s), { s: m.s, alpha: m.alpha, blur: m.blur });
  const sky = SKY[sc.tod]; if (sky && sc.bg !== 'cosmic') { const [n, x, y, s] = sky, pz = item(n); place(g, Cm, pz, x + 6 * Math.sin(t * .4), y + 4 * Math.sin(t * .9), { s: s * m.s, alpha: m.alpha * .9, blur: m.blur, r: n === 'sun' ? t * .03 : -.1 }); }
  for (const [name, x, y0, s, depth, mode] of S.items) {
    let p = name === 'fire' ? pc('fire', Math.floor(t * 12) % 3) : pc(name), y = y0 == null ? groundY(x) + 4 : (depth === 'top' || depth === 'sky' ? y0 : groundY(x) + 4 + y0), r = 0, ss_ = s;
    if (mode === 'bob') y += 6 * Math.sin(t * 1.6 + x);
    if (mode === 'roll') y += 8 * Math.sin(t * 1.3 + x * .01);
    if (mode === 'spin') r = t * .08;
    if (mode === 'fire') ss_ = s * (1 + .05 * Math.sin(Math.floor(t * 12) * 1.7));
    if (mode === 'twinkle') ss_ = s * (1 + .02 * Math.sin(t * 2));
    if (depth === 'top') y += 4 * Math.sin(t * 1.1 + x * .01);
    const a = depth === 'far' || depth === 'sky' ? .55 : 1;
    place(g, Cm, p, x + (960 - x) * (1 - m.s) * .0, y, { s: ss_ * m.s, alpha: m.alpha * a, blur: m.blur, r });
  }
}
const PETAL = (() => { const [c, g] = canvas(40, 40); g.translate(20, 20); g.fillStyle = '#d0607a'; for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -8, 5, 9, 0, 0, 7); g.fill(); } g.fillStyle = '#e0a51e'; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); return c; })();
const ARROW = (() => { const [c, g] = canvas(140, 24); g.strokeStyle = '#4a2a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 12); g.lineTo(122, 12); g.stroke(); g.fillStyle = '#8fa0a8'; g.beginPath(); g.moveTo(138, 12); g.lineTo(118, 4); g.lineTo(122, 12); g.lineTo(118, 20); g.fill(); g.fillStyle = '#b8211a'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(4, 12); g.lineTo(22, 12 + d * 9); g.lineTo(28, 12); g.fill(); } return c; })();
function drawFx(t, Cm, z) {
  const active = FX.filter(f => t >= f.t0 - .3 && t < f.t1 + .5);
  for (const f of active) {
    const a = Math.min(ss(seg(t, f.t0 - .3, f.t0 + .4)), 1 - ss(seg(t, f.t1, f.t1 + .5)));
    const r = mulberry(f.fx.length * 31);
    if (f.fx === 'rain') { tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'multiply'; tr.globalAlpha = .5 * a; tr.strokeStyle = '#5a6a80'; tr.lineWidth = 2.2;
      tr.beginPath(); for (let k = 0; k < 90; k++) { const x0 = r() * (W + 300), sp = 900 + r() * 500, y = ((r() * H + t * sp) % (H + 200)) - 100, x = x0 - (y + 100) * .25; tr.moveTo(x, y); tr.lineTo(x - 12, y + 46); } tr.stroke(); tr.restore(); }
    if (f.fx === 'petals' || f.fx === 'coins' || f.fx === 'snow') { tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'multiply'; tr.globalAlpha = a;
      for (let k = 0; k < 34; k++) { const x0 = r() * W, sp = 90 + r() * 120, ph = r() * 9, y = ((r() * H + t * sp) % (H + 120)) - 60, x = x0 + 40 * Math.sin(t * 1.3 + ph);
        tr.save(); tr.translate(x, y); tr.rotate(t * (1 + r()) + ph);
        if (f.fx === 'petals') { tr.drawImage(PETAL, -14, -14, 28, 28); }
        else if (f.fx === 'coins') { tr.scale(Math.cos(t * 3 + ph), 1); tr.fillStyle = '#c98a26'; tr.beginPath(); tr.arc(0, 0, 13, 0, 7); tr.fill(); tr.fillStyle = '#fff'; tr.fillRect(-4, -4, 8, 8); tr.strokeStyle = '#6b3a1c'; tr.lineWidth = 1.5; tr.beginPath(); tr.arc(0, 0, 13, 0, 7); tr.stroke(); }
        else { tr.fillStyle = '#b8c6d6'; tr.beginPath(); for (let j = 0; j < 6; j++) { tr.rotate(Math.PI / 3); tr.rect(-1.5, 0, 3, 10); } tr.fill(); }
        tr.restore(); } tr.restore(); }
    if (f.fx === 'arrows') { tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'multiply'; tr.globalAlpha = a;
      for (let k = 0; k < 7; k++) { const per = 1.4 + r(), u = ((t + r() * 5) % per) / per, y0 = 200 + r() * 800, dir = r() > .5 ? 1 : -1; tr.save(); tr.translate(dir > 0 ? -150 + u * (W + 300) : W + 150 - u * (W + 300), y0 + u * 160 - 80 * Math.sin(Math.PI * u)); tr.rotate((dir > 0 ? 0 : Math.PI) + (u - .5) * .5 * dir); tr.drawImage(ARROW, -70, -12); tr.restore(); } tr.restore(); }
    if (f.fx === 'smoke' || f.fx === 'dust') { tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'multiply';
      for (let k = 0; k < (f.fx === 'dust' ? 4 : 7); k++) { const x = (r() * W + t * (f.fx === 'dust' ? 30 : 8) * (r() - .3)) % (W + 400) - 200, y = H * (.35 + r() * .5) - (f.fx === 'smoke' ? (t * 25 + r() * 400) % 500 : 0), R0 = 160 + r() * 160;
        const gr = tr.createRadialGradient(x, y, 0, x, y, R0); const col = f.fx === 'dust' ? '150,110,70' : '90,80,80'; gr.addColorStop(0, `rgba(${col},${(f.fx === 'dust' ? .16 : .3) * a})`); gr.addColorStop(1, `rgba(${col},0)`); tr.fillStyle = gr; tr.fillRect(x - R0, y - R0, R0 * 2, R0 * 2); } tr.restore(); }
    if (f.fx === 'fire') { for (const x of [600, 1320]) place(tr, Cm, pc('fire', (Math.floor(t * 12) + (x > 900 ? 1 : 0)) % 3), x, groundY(x) + 6, { s: .55 * a + .001, alpha: a }); }
    if (f.fx === 'embers' || f.fx === 'fireflies') { fr.save(); fr.setTransform(1, 0, 0, 1, 0, 0); fr.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 40; k++) { const x = (r() * W + 30 * Math.sin(t * (.6 + r()) + k)) % W, y = f.fx === 'embers' ? H - ((r() * H + t * (60 + r() * 80)) % H) : H * (.3 + .5 * r()) + 20 * Math.sin(t + k), tw = f.fx === 'fireflies' ? .5 + .5 * Math.sin(t * 3 + k * 1.7) : 1;
        const gr = fr.createRadialGradient(x, y, 0, x, y, 10); const col = f.fx === 'embers' ? '255,150,60' : '220,255,140'; gr.addColorStop(0, `rgba(${col},${.8 * a * tw})`); gr.addColorStop(1, `rgba(${col},0)`); fr.fillStyle = gr; fr.fillRect(x - 10, y - 10, 20, 20); } fr.restore(); }
    if (f.fx === 'divine_light') { fr.save(); fr.setTransform(1, 0, 0, 1, 0, 0); fr.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 6; k++) { const ang = -.35 + k * .14 + .03 * Math.sin(t * .7 + k), x0 = W / 2 + Math.sin(ang) * 80; const gr = fr.createLinearGradient(x0, 0, x0 + Math.sin(ang) * 1400, 1400); gr.addColorStop(0, `rgba(255,220,150,${.16 * a})`); gr.addColorStop(1, 'rgba(255,200,120,0)');
        fr.fillStyle = gr; fr.beginPath(); fr.moveTo(x0 - 20, -20); fr.lineTo(x0 + 20, -20); fr.lineTo(x0 + Math.sin(ang) * 1500 + 140, 1500); fr.lineTo(x0 + Math.sin(ang) * 1500 - 140, 1500); fr.fill(); } fr.restore(); }
  }
}
function drawScreen(t, Cm) {
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = '#fff'; tr.fillRect(0, 0, W, H);
  const k = Cm[0];
  place(tr, Cm, SV.base, 0, 0);
  // sets: the current block's and (while lifting off) the previous one
  const bi = blockAt(t), seen = new Set();
  for (let i = Math.max(0, bi - 1); i <= Math.min(blocks.length - 1, bi + 1); i++) {
    let pk = i; while (pk > 0 && !blocks[pk].swap) pk--; if (seen.has(pk)) continue; seen.add(pk);
    if (blocks[pk].sid === L[L.length - 1].scene && t >= CTA - .3 && !(blocks[pk].sc.chars || []).length && blocks.length > 1 && pk === blocks.length - 1) { /* the closing cosmic set */ }
    const m = setLife(blocks[pk], t); if (m) drawSet(tr, Cm, blocks[pk].sc, m, t);
  }
  // title plaque after the hook line, cards on their lines
  const tt0 = L[0].t1 - .1; if (t >= tt0 && t < tt0 + 3.2) { const m = t < tt0 + 2.5 ? pressOn(t, tt0) : liftOff(t, tt0 + 2.5); if (!m.gone) { const cm = camRaw(t); place(tr, Cm, TITLE, cm[0], cm[1] - 560 / cm[2] + 60, { s: Math.min(.62, 900 / (TITLE.w * cm[2])) * m.s, alpha: m.alpha, blur: m.blur }); } }
  for (const c of CARDQ) if (t >= c.t0 && t < c.t1 + .6) { const m = t < c.t1 ? pressOn(t, c.t0) : liftOff(t, c.t1); if (!m.gone) { const cm = camRaw(t), cw = CARDS[c.text].w; place(tr, Cm, CARDS[c.text], cm[0], cm[1] - 470 / cm[2], { s: Math.min(.7 / (cm[2] / 1.4), 880 / (cw * cm[2])) * m.s, alpha: m.alpha, blur: m.blur }); } }
  // hanging pieces, lowered on strings
  for (const h of HANG) if (t >= h.t0 && t < h.t1 + .7) {
    const pz = item(h.item); if (!pz) continue; const cm = camRaw(t), x = cm[0] + (h.n > 1 ? (h.j - (h.n - 1) / 2) * 190 : 120), drop = back(seg(t, h.t0, h.t0 + .7), 1.4), up = ei(seg(t, h.t1, h.t1 + .6));
    const yTop = cm[1] - 960 / cm[2] - 40, y = lerp(yTop - 160, cm[1] - 330 / cm[2] + 60, drop) - up * 600, sw = .06 * Math.sin(t * 2.2 + h.j);
    tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'multiply'; tr.strokeStyle = 'rgba(50,30,20,.55)'; tr.lineWidth = 1.6 * k;
    for (const dx of [-24, 24]) { tr.beginPath(); tr.moveTo(Cm[0] * (x + dx) + Cm[4], -10); tr.lineTo(Cm[0] * (x + dx * .4 + Math.sin(sw) * 40) + Cm[4], Cm[3] * (y - 30) + Cm[5]); tr.stroke(); } tr.restore();
    place(tr, Cm, pz, x + Math.sin(sw) * 40, y, { s: .95 / (cm[2] / 1.5), r: sw, alpha: 1 });
  }
  // props pressed on beside the speaker
  for (const p of PROPS) if (t >= p.t0 && t < p.t1 + .7) { const pz = item(p.item); if (!pz) continue; const m = t < p.t1 ? pressOn(t, p.t0) : liftOff(t, p.t1); if (m.gone) continue;
    const on = Object.keys(C).filter(id => onAt(id, t)), x = on.length ? on.reduce((a, id) => a + xAt(id, t), 0) / on.length : 960;
    place(tr, Cm, pz, x, GROUND - 470 + 6 * Math.sin(t * 1.8), { s: 1.1 * m.s, alpha: m.alpha, blur: m.blur }); }
  // puppets (god glow lamps are added in render)
  const anchors = {};
  const order = Object.keys(C).sort((a, b) => kOf(b) - kOf(a));
  for (const id of order) {
    const p = poseOf(id, t); if (!p) continue;
    const r = drawPuppet(tr, Cm, lookAt(id, t), p); anchors[id] = r;
    if (!p.blur && p.alpha > .5) rods(tr, r, k * p.scale * kOf(id), p.face >= 0 ? 1 : -1);
  }
  // things flying between puppets: given items, arrows
  for (const f of FLY) if (t >= f.t0 && t < f.t1 && anchors[f.from] && anchors[f.to]) {
    const u = ss(seg(t, f.t0, f.t1)), a = anchors[f.from].handF, b = f.item === 'arrow' ? anchors[f.to].chest : anchors[f.to].handF;
    const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * (f.item === 'arrow' ? 30 : 120) * k;
    tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'multiply';
    if (f.item === 'arrow') { tr.translate(x, y); tr.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); tr.scale(k, k); tr.drawImage(ARROW, -70, -12); }
    else { const pz = item(f.item); if (pz) { tr.translate(x, y); tr.rotate(u * 6.28 * .25); tr.scale(k * .75, k * .75); tr.drawImage(pz.c, pz.x0, pz.y0, pz.w, pz.h); } }
    tr.restore();
  }
  if (t >= CTA + .5) { const m = pressOn(t, CTA + .5, .6); place(tr, Cm, SV.follow, 960, -80, { s: m.s, alpha: m.alpha, blur: m.blur }); }
  drawFx(t, Cm, k);
  return anchors;
}
const NAMES = Object.fromEntries(Object.entries(R.cast).map(([id, c]) => [id, c.name || '']));
function render(t) {
  fr.setTransform(1, 0, 0, 1, 0, 0); fr.clearRect(0, 0, W, H); fr.globalAlpha = 1; fr.filter = 'none';
  const cam = camAt(t), Cm = camM(cam), I = lampLevel(t), lt = lightOf(t);
  const anchors = drawScreen(t, Cm);
  const lamps = LP.map(([x, y], k) => [x, y - 10, I * fl(t, k) * (k > 6 ? .7 : 1), .5]);
  for (const id of Object.keys(anchors)) { const gw = glowOf(id, t); if (gw > .01 && lamps.length < 10) { const h = anchors[id].head, wx = cam[0] + (h[0] - W / 2) / cam[2], wy = cam[1] + (h[1] - H / 2) / cam[2]; lamps.push([wx, wy - 20, .09 * gw * I, 16]); } }
  const nEff = lamps.reduce((a, l) => a + l[2], 0);
  if (cam[2] < .95) { drawFrameV(fr, Cm, clamp(nEff, .2, 3) / 1.5); drawAudienceV(fr, ss(seg(t, CTA + .4, CTA + 1.8)) * .92, t); }
  if (!qs.get('nocap') && t < CTA - .05) drawCaps(fr, R.caps, t, W, NAMES);
  const fade = t > DUR - .5 ? ss(seg(t, DUR - .5, DUR - .03)) : 0;
  GL.render(trc, frc, { lamps, cam, rect: CLOTH, sigB: 700, sigC: 120, amb: .3, time: t, expo: .9 / Math.sqrt(Math.max(1, nEff)) * lt.ex, lcol: lt.lcol, hotcol: lt.hot,
    vign: .45, sat: 1.1, contrast: .15, bloom: .3 + .15 * clamp((nEff - 4) / 4, 0, 1), fade, fadeCol: [0, 0, 0],
    haze: FX.some(f => f.fx === 'dust' && t >= f.t0 && t < f.t1) ? 3 : 0 });
}
window.render = render; window.DUR = DUR;
render(parseFloat(qs.get('t') ?? '3'));
window.READY = true;
