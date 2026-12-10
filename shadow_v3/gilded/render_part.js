// ================= v4: the painted picture =================
// sky grounds per time of day: flat mineral pigment, a paler band at the horizon, white-lead clouds or gold stars; "divine" is a whole gold ground
const GROUNDP = {
  day: { sky: '#2a44a8', hz: '#4a6cc0', clouds: 1 }, dawn: { sky: '#c8571f', hz: '#e08a3c', clouds: 1 }, sunset: { sky: '#a8291c', hz: '#d0643a', clouds: 1 },
  night: { sky: '#16245e', hz: '#22379a', stars: 1 }, storm: { sky: '#363a66', hz: '#4b4f7a', clouds: 2 }, divine: { gold: 1, hz: '#c99a3e' }, blood: { sky: '#5e1610', hz: '#8a2418', stars: 1 }
};
const rnd = mulberry(99), STARS = Array.from({ length: 70 }, () => [rnd() * 1920, -780 + rnd() * 1500, 5 + rnd() * 7, rnd() * 6]);
const CLOUDS = [[260, -180, 1.1], [820, -420, .9], [1480, -120, 1.2], [1180, -560, .8], [560, 80, .7], [1700, 160, .8], [120, -520, .9]];
const LEAFPAT = {};
const leafPat = lit => LEAFPAT[lit] || (LEAFPAT[lit] = tr.createPattern(leaf(15, lit), 'repeat'));
function cloudPath(q, x, y, s) {   // scalloped cloud: a row of bumps on a flat base
  q.moveTo(x - 120 * s, y + 20 * s);
  for (let k = 0; k < 6; k++) { const cx = x - 100 * s + k * 40 * s, r = (22 + 10 * Math.sin(k * 2.3)) * s; q.arc(cx, y - (k % 2 ? 10 : 0) * s, r, Math.PI, 0); }
  q.lineTo(x + 120 * s, y + 20 * s); q.closePath();
}
function star8(q, x, y, r) { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? r * .42 : r; q[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } q.closePath(); }
function skyOf(tod, Cm, t) {
  const P = GROUNDP[tod] || GROUNDP.day, [x0, y0, x1, y1] = CLOTH;
  tr.save(); tr.setTransform(...Cm);
  if (P.gold) {   // gold ground with a punched diaper: it is gold leaf, so it also goes into the glint mask
    for (const g of [tr, gm]) { g.save(); g.setTransform(...Cm); g.fillStyle = leafPat(g === gm); g.fillRect(x0, y0, x1 - x0, GROUND - y0 + 40); g.restore(); }
    tr.fillStyle = 'rgba(60,30,6,.22)'; tr.fillRect(x0, y0, x1 - x0, GROUND - y0 + 40);   // the leaf lies dark until it is lit
    tr.fillStyle = 'rgba(90,50,8,.55)'; for (let y = y0 + 20, r = 0; y < GROUND; y += 40, r++) for (let x = x0 + (r % 2 ? 20 : 0); x < x1; x += 40) { tr.beginPath(); tr.arc(x, y, 2.4, 0, 7); tr.fill(); }   // punched diaper
    tr.fillStyle = 'rgba(255,236,180,.5)'; for (let y = y0 + 19, r = 0; y < GROUND; y += 40, r++) for (let x = x0 + (r % 2 ? 20 : 0) - .8; x < x1; x += 40) { tr.beginPath(); tr.arc(x, y, .9, 0, 7); tr.fill(); }
  } else {
    tr.fillStyle = P.sky; tr.fillRect(x0, y0, x1 - x0, GROUND - y0 + 40);
    tr.fillStyle = P.hz; tr.fillRect(x0, GROUND - 110, x1 - x0, 150);
    tr.fillStyle = 'rgba(255,240,210,.22)'; tr.fillRect(x0, GROUND - 114, x1 - x0, 5);
    if (P.stars) for (const [x, y, r, ph] of STARS) {
      if (y > GROUND - 130) continue; const tw = 1 + .12 * Math.sin(t * 2 + ph);
      for (const g of [tr, gm]) { g.save(); g.setTransform(...Cm); g.beginPath(); star8(g, x, y, r * tw); g.fillStyle = leafPat(g === gm); g.fill(); if (g === tr) { g.strokeStyle = '#2a1a10'; g.lineWidth = 1.4; g.stroke(); } g.restore(); }
    }
    if (P.clouds) for (const [x, y, s] of CLOUDS) {
      const dx = 14 * Math.sin(t * .15 + x);
      tr.beginPath(); cloudPath(tr, x + dx, y, s); tr.fillStyle = P.clouds === 2 ? '#6e6a8a' : '#f2e8d4'; tr.fill();
      tr.strokeStyle = '#2a1a10'; tr.lineWidth = 3; tr.stroke();
      tr.fillStyle = P.clouds === 2 ? 'rgba(30,20,40,.25)' : 'rgba(110,120,170,.28)'; tr.fillRect(x + dx - 118 * s, y + 6 * s, 236 * s, 14 * s);
    }
  }
  // below the ground band: a darker meadow with white-lead flower triads
  tr.fillStyle = tod === 'night' || tod === 'blood' ? '#1e3a2c' : '#2c5a3a'; tr.fillRect(x0, GROUND + 60, x1 - x0, y1 - GROUND - 60);
  tr.fillStyle = 'rgba(246,236,214,.85)';
  for (let y = GROUND + 110; y < y1; y += 70) for (let x = x0 + ((y / 70) % 2 ? 35 : 0); x < x1; x += 70) for (let k = 0; k < 3; k++) { tr.beginPath(); tr.arc(x + 5 * Math.cos(k * 2.1), y + 5 * Math.sin(k * 2.1), 2.6, 0, 7); tr.fill(); }
  tr.restore();
}
function drawSky(t, Cm) {
  const bi = blockAt(t), b = blocks[bi]; let pk = bi; while (pk > 0 && !blocks[pk].swap) pk--;
  let pp = pk - 1; while (pp > 0 && !blocks[pp].swap) pp--;
  const cur = blocks[pk].sc.tod || 'day', u = pk > 0 ? ss(seg(t, blocks[pk].t0 - .2, blocks[pk].t0 + .5)) : 1;
  if (u < 1 && pp >= 0) { skyOf(blocks[pp].sc.tod || 'day', Cm, t); }
  if (u > 0) {   // the new ground is laid across the old one, left to right with a ragged brush edge
    tr.save();
    if (u < 1) { tr.beginPath(); const X = -60 + u * (W + 160); tr.moveTo(-10, -10); for (let y = -10; y <= H + 40; y += 40) tr.lineTo(X + 30 * Math.sin(y * .05 + 1.3) + 14 * Math.sin(y * .17), y); tr.lineTo(-10, H + 40); tr.closePath(); tr.clip(); }
    skyOf(cur, Cm, t); tr.restore();
  }
}
// the gilded border around the whole painting (seen only when the camera pulls back at the end), growing from the corners
function drawBorder(Cm, grow) {
  if (grow <= 0) return;
  const [x0, y0, x1, y1] = CLOTH, B = 70;
  for (const g of [tr, gm]) {
    g.save(); g.setTransform(...Cm);
    if (g === tr) { g.fillStyle = '#4a120c'; g.fillRect(x0 - 3000, y0 - 3000, x1 - x0 + 6000, 3000 - B); g.fillRect(x0 - 3000, y1 + B, x1 - x0 + 6000, 3000); g.fillRect(x0 - 3000, y0 - B, 3000 - B, y1 - y0 + 2 * B); g.fillRect(x1 + B, y0 - B, 3000, y1 - y0 + 2 * B); }
    g.beginPath();
    const gx = (x1 - x0) / 2 * grow, gy = (y1 - y0) / 2 * grow;
    for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {   // each corner grows an L along both edges
      g.rect(Math.min(cx - sx * B, cx + sx * gx), cy - (sy > 0 ? B : 0), Math.abs(gx + B), B);
      g.rect(cx - (sx > 0 ? B : 0), Math.min(cy - sy * B, cy + sy * gy), B, Math.abs(gy + B));
    }
    g.fillStyle = leafPat(g === gm); g.fill();
    if (g === tr) {
      g.strokeStyle = '#2a1a10'; g.lineWidth = 5; g.strokeRect(x0 - B, y0 - B, x1 - x0 + 2 * B, y1 - y0 + 2 * B); g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.fillStyle = PIG.verm; for (const [cx, cy] of [[x0 - B / 2, y0 - B / 2], [x1 + B / 2, y0 - B / 2], [x0 - B / 2, y1 + B / 2], [x1 + B / 2, y1 + B / 2]]) { g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = 'rgba(246,236,214,.9)';
      for (let x = x0 + 20; x < x0 + 20 + 2 * gx; x += 34) for (const y of [y0 - B - 14, y1 + B + 14]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    }
    g.restore();
  }
}
// gold leaf lights up only where a light in the picture crosses it: every gold piece is drawn dark into the picture and lit into a screen mask;
// each frame the mask is cut by the light field (glow of the gods, bands of light on scene changes and punch lines) and laid over the picture
let GL0 = .2;
MODE.glint = (g, p) => {
  if (g !== tr) return;
  const a = g.globalAlpha; gm.setTransform(g.getTransform()); gm.globalAlpha = a;
  gm.globalCompositeOperation = 'destination-out'; gm.drawImage(p.c, p.x0, p.y0, p.w, p.h);
  if (p.gl) { gm.globalCompositeOperation = 'source-over'; gm.drawImage(p.gl, p.x0, p.y0, p.w, p.h); g.globalAlpha = a * GL0; g.drawImage(p.gl, p.x0, p.y0, p.w, p.h); g.globalAlpha = a; }
  gm.globalAlpha = 1; gm.globalCompositeOperation = 'source-over';
};
const BANDS = [];   // [t0, duration, strength]
BANDS.push([.15, 1.6, 1]);
blocks.forEach((b, k) => { if (k && b.swap) BANDS.push([b.t0 + .35, 1.5, .9]); });
L.forEach(l => { if (l.punch) BANDS.push([firstKw(l) - .1, 1.1, .8]); if (l.cue === 'boom' || l.cue === 'sting') BANDS.push([l.cue === 'sting' ? l.t1 - .2 : l.t0, 1, .9]); });
BANDS.push([L[0].t1 - .1 + .3, 1.4, .9]);          // over the title plaque
BANDS.push([PULL + .8, 2.4, 1.1], [CTA + .9, 2, 1]); // the ending: one last band across every piece of gold
function lightField(t, anchors, I) {
  lf.setTransform(1, 0, 0, 1, 0, 0); lf.globalCompositeOperation = 'source-over'; lf.clearRect(0, 0, W, H); lf.globalCompositeOperation = 'lighter';
  let any = false;
  for (const [t0, d, s] of BANDS) {
    const u = (t - t0) / d; if (u < 0 || u > 1) continue; any = true;
    const X = lerp(-500, W + 500, eio(u)), wB = 260, a = s * Math.sin(Math.PI * u);
    lf.save(); lf.translate(X, H / 2); lf.rotate(-.42);
    const gr = lf.createLinearGradient(-wB, 0, wB, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    lf.fillStyle = gr; lf.fillRect(-wB, -H * 1.2, 2 * wB, H * 2.4); lf.restore();
  }
  for (const id of Object.keys(anchors)) {
    const gw = glowOf(id, t); if (gw < .02) continue; any = true;
    const [hx, hy] = anchors[id].head, R0 = 420 * anchors[id].k;
    const gr = lf.createRadialGradient(hx, hy, 0, hx, hy, R0); gr.addColorStop(0, `rgba(255,255,255,${Math.min(1, gw * 1.1)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    lf.fillStyle = gr; lf.fillRect(hx - R0, hy - R0, 2 * R0, 2 * R0);
  }
  if (I > 1.02) { any = true; lf.fillStyle = `rgba(255,255,255,${clamp((I - 1) * 1.2, 0, 1)})`; lf.fillRect(0, 0, W, H); }
  return any;
}
// captions on a vellum scroll at the top of the frame: one place and one width for the whole reel, words inked in as they are spoken
const NAMES = Object.fromEntries(Object.entries(R.cast).map(([id, c]) => [id, c.name || '']));
const CAPF = '400 66px "Tiro Devanagari Hindi"';
const CAPW = (() => { const g = canvas(4, 4)[1]; g.font = CAPF; const sp = g.measureText(' ').width * 1.4 + 12;
  return Math.min(1000, Math.max(560, ...R.caps.map(c => c.words.reduce((a, w) => a + g.measureText(w.w).width, 0) + sp * (c.words.length - 1) + 90))); })();
function scroll(g, cx, y, w, h, open) {
  const ww = w * open, x = cx - ww / 2;
  g.fillStyle = PIG.vellum; g.beginPath(); g.moveTo(x, y - h / 2);
  for (let k = 0; k <= 10; k++) g.lineTo(x + ww * k / 10, y - h / 2 + 3 * Math.sin(k * 1.7));
  for (let k = 10; k >= 0; k--) g.lineTo(x + ww * k / 10, y + h / 2 + 3 * Math.sin(k * 1.3 + 1));
  g.closePath(); g.fill(); g.strokeStyle = '#6b3a1c'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(200,50,31,.7)'; g.lineWidth = 2; g.strokeRect(x + 12, y - h / 2 + 10, ww - 24, h - 20);
  for (const sx of [x, x + ww]) {   // the two rolled ends
    const gr = g.createLinearGradient(sx - 16, 0, sx + 16, 0); gr.addColorStop(0, '#b89a6a'); gr.addColorStop(.5, '#f4e8cc'); gr.addColorStop(1, '#a8885a');
    g.fillStyle = gr; g.fillRect(sx - 16, y - h / 2 - 12, 32, h + 24); g.strokeStyle = '#6b3a1c'; g.lineWidth = 2.5; g.strokeRect(sx - 16, y - h / 2 - 12, 32, h + 24);
    g.fillStyle = PIG.verm; for (const yy of [y - h / 2 - 18, y + h / 2 + 18]) { g.beginPath(); g.arc(sx, yy, 9, 0, 7); g.fill(); g.stroke(); }
  }
}
function drawCapsV(g, t) {
  const c = R.caps.find(c => t >= c.t0 - .05 && t < c.t1); if (!c) return;
  const y = 300, h = 120, prev = R.caps.find(q => q.t1 > c.t0 - .45 && q.t1 <= c.t0 + .01);
  const open = prev ? 1 : eo(seg(t, c.t0 - .05, c.t0 + .2)), a = Math.min(1, (c.t1 - t) / .15);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.max(0, a);
  g.shadowColor = 'rgba(10,8,30,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 5; scroll(g, W / 2, y, CAPW, h, open); g.shadowColor = 'transparent';
  if (open > .95) {
    g.font = CAPF; g.textBaseline = 'middle';
    const sp = g.measureText(' ').width * 1.4 + 12, ws = c.words.map(x => g.measureText(x.w).width), tw = ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1);
    const wa = ss(seg(t, c.t0, c.t0 + .14));
    let x = W / 2 - tw / 2;
    c.words.forEach((wd, i) => {
      const said = t >= wd.s, now = t >= wd.s && t < wd.e + .08;
      g.globalAlpha = Math.max(0, a) * wa;
      g.fillStyle = now ? PIG.verm : said ? (wd.k ? '#a8291c' : '#2a1a10') : 'rgba(42,26,16,.38)';
      if (now) { g.save(); g.translate(x + ws[i] / 2, y + 6); g.scale(1.06, 1.06); g.fillText(wd.w, -ws[i] / 2, 0); g.restore(); } else g.fillText(wd.w, x, y + 6);
      x += ws[i] + sp;
    });
  }
  if (NAMES[c.who]) {   // speaker's name on a vermilion seal tab above the scroll
    g.globalAlpha = Math.max(0, a); g.font = '400 34px "Rozha One"'; const sw = g.measureText(NAMES[c.who]).width + 34, sx = W / 2 - sw / 2, sy = y - h / 2 - 58;
    g.fillStyle = PIG.verm; g.beginPath(); g.roundRect(sx, sy, sw, 48, 8); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = PIG.vellum; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NAMES[c.who], W / 2, sy + 26);
  }
  g.restore();
}
const GRAINP = tr.createPattern(grain(), 'repeat');
function render(t) {
  fr.setTransform(1, 0, 0, 1, 0, 0); fr.clearRect(0, 0, W, H); fr.globalAlpha = 1; fr.filter = 'none';
  gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'source-over'; gm.globalAlpha = 1; gm.clearRect(0, 0, W, H);
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = 1; tr.globalCompositeOperation = 'source-over'; tr.filter = 'none';
  tr.fillStyle = '#4a120c'; tr.fillRect(0, 0, W, H);
  const cam = camAt(t), Cm = camM(cam), I = lampLevel(t), tod = (blocks[blockAt(t)].sc.tod) || 'day';
  GL0 = .16 + .3 * clamp(I - 1, 0, 1);
  const anchors = drawScreen(t, Cm);
  drawBorder(Cm, cam[2] < .98 ? eio(seg(t, PULL + .2, CTA + .6)) : 0);
  // night / darkness: the pigments sink toward lapis (the gold stays gold: it is lit separately below)
  let dark = (1 - Math.min(1, I)) * .3 + (tod === 'night' ? .2 : 0) + (FX.some(f => f.fx === 'dark' && t >= f.t0 && t < f.t1) ? .25 : 0);
  if (dark > .01) { tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = `rgba(10,16,64,${Math.min(.7, dark)})`; tr.fillRect(0, 0, W, H); }
  if (FX.some(f => f.fx === 'red' && t >= f.t0 && t < f.t1)) { tr.fillStyle = 'rgba(150,24,12,.18)'; tr.fillRect(0, 0, W, H); }
  // gold light
  tr.setTransform(1, 0, 0, 1, 0, 0);
  if (lightField(t, anchors, I)) { gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'destination-in'; gm.drawImage(lfc, 0, 0); gm.globalCompositeOperation = 'source-over'; tr.drawImage(gmc, 0, 0); }
  // pigment grain over the whole picture, the front layer (embers, divine rays), the scroll
  tr.globalCompositeOperation = 'multiply'; tr.globalAlpha = .55; tr.fillStyle = GRAINP; tr.fillRect(0, 0, W, H); tr.globalAlpha = 1; tr.globalCompositeOperation = 'source-over';
  tr.drawImage(frc, 0, 0);
  if (!qs.get('nocap') && t < CTA - .05) drawCapsV(tr, t);
  const fade = t > DUR - .5 ? ss(seg(t, DUR - .5, DUR - .03)) : 0;
  if (fade > 0) { tr.fillStyle = `rgba(0,0,0,${fade})`; tr.fillRect(0, 0, W, H); }
}
function drawSet(g, Cm, sc, m, t) {
  const S = SETS[sc.bg] || SETS.plain, gp = groundPc(S.ground), RK = { sky: 0, far: 1, near: 3, top: 4 };
  const sky = SKY[sc.tod]; if (sky && sc.bg !== 'cosmic') { const [n, x, y, s] = sky, pz = item(n); place(g, Cm, pz, x + 6 * Math.sin(t * .4), y + 4 * Math.sin(t * .9), { s: s * m.s, alpha: m.alpha, r: n === 'sun' ? t * .03 : -.1 }); }
  const list = S.items.map((it, i) => [it, i]).sort((a, b) => (RK[a[0][4]] ?? 3) - (RK[b[0][4]] ?? 3) || a[1] - b[1]);
  let groundDone = false;
  const ground = () => { if (!groundDone) { groundDone = true; place(g, Cm, gp, 960 * (1 - m.s), 940 * (1 - m.s), { s: m.s, alpha: m.alpha }); } };
  for (const [[name, x, y0, s, depth, mode]] of list) {
    if ((RK[depth] ?? 3) >= 3) ground();
    let p = name === 'fire' ? pc('fire', Math.floor(t * 12) % 3) : pc(name), y = y0 == null ? groundY(x) + 4 : (depth === 'top' || depth === 'sky' ? y0 : groundY(x) + 4 + y0), r = 0, ss_ = s;
    if (mode === 'bob') y += 6 * Math.sin(t * 1.6 + x);
    if (mode === 'roll') y += 8 * Math.sin(t * 1.3 + x * .01);
    if (mode === 'spin') r = t * .08;
    if (mode === 'fire') ss_ = s * (1 + .05 * Math.sin(Math.floor(t * 12) * 1.7));
    if (mode === 'twinkle') ss_ = s * (1 + .02 * Math.sin(t * 2));
    if (depth === 'top') y += 4 * Math.sin(t * 1.1 + x * .01);
    place(g, Cm, p, x, y, { s: ss_ * m.s, alpha: m.alpha * (depth === 'far' ? .86 : 1), r });
  }
  ground();
}
