// ================= v6: the illuminated picture =================
// each block's world is painted once (sceneWorld: picture + gold mask) and laid under the camera; a new world is laid across the old one with a brush stroke
const SEED = [...(R.title || 'katha')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
const worldOf = b => sceneWorld(b.sc.bg || 'plain', b.sc.tod || 'day', SEED);
function layWorld(sw, Cm) {
  tr.save(); tr.setTransform(Cm[0] / SC, 0, 0, Cm[3] / SC, Cm[4] + WR[0] * Cm[0], Cm[5] + WR[1] * Cm[3]); tr.drawImage(sw.c, 0, 0); tr.restore();
  gm.save(); gm.setTransform(Cm[0] / MKS, 0, 0, Cm[3] / MKS, Cm[4] + WR[0] * Cm[0], Cm[5] + WR[1] * Cm[3]); gm.drawImage(sw.m, 0, 0); gm.restore();
  for (const [x, y, r, k] of sw.gp) FLASH.push([Cm[0] * x + Cm[4], Cm[3] * y + Cm[5], r * Cm[0], k]);
}
let NOWDIM = 0;
function drawSky(t, Cm) {
  const bi = blockAt(t); let pk = bi; while (pk > 0 && !blocks[pk].swap) pk--;
  let pp = pk - 1; while (pp > 0 && !blocks[pp].swap) pp--;
  const u = pk > 0 ? ss(seg(t, blocks[pk].t0 - .2, blocks[pk].t0 + .55)) : 1;
  const cur = worldOf(blocks[pk]); NOWDIM = cur.dim;
  if (u < 1 && pp >= 0) layWorld(worldOf(blocks[pp]), Cm);
  if (u > 0) {
    tr.save(); gm.save();
    if (u < 1) { const clip = new Path2D(), X = -60 + u * (W + 160); clip.moveTo(-10, -10); for (let y = -10; y <= H + 40; y += 40) clip.lineTo(X + 30 * Math.sin(y * .05 + 1.3) + 14 * Math.sin(y * .17), y); clip.lineTo(-10, H + 40); clip.closePath();
      tr.clip(clip); gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'destination-out'; gm.fill(clip); gm.globalCompositeOperation = 'source-over'; gm.clip(clip); }
    layWorld(cur, Cm); tr.restore(); gm.restore();
  }
  GL.DIM = NOWDIM;
}
function drawSet() {}   // the painted world holds the whole set
// pieces placed through scenery.place (plaques, props, hanging pieces) write their gold into the mask and erase what they cover
MODE.op = 'source-over';
MODE.glint = (g, p) => {
  if (g !== tr) return;
  const a = g.globalAlpha; gm.setTransform(g.getTransform()); gm.globalAlpha = a;
  gm.globalCompositeOperation = 'destination-out'; gm.drawImage(p.c, p.x0, p.y0, p.w, p.h);
  if (p.gl) { gm.globalCompositeOperation = 'source-over'; gm.drawImage(p.gl, p.x0, p.y0, p.w, p.h); }
  gm.globalAlpha = 1; gm.globalCompositeOperation = 'source-over';
};
// light: bands of light on scene changes, punch lines, the title and the ending; a glow round every god; booms and stings
const BANDS = [[.15, 1.6, 1]];
blocks.forEach((b, k) => { if (k && b.swap) BANDS.push([b.t0 + .4, 1.5, .9]); });
L.forEach(l => { if (l.punch) BANDS.push([firstKw(l) - .1, 1.1, .8]); if (l.cue === 'boom' || l.cue === 'sting') BANDS.push([l.cue === 'sting' ? l.t1 - .2 : l.t0, 1, .9]); });
BANDS.push([L[0].t1 + .2, 1.4, .9], [PULL + .8, 2.4, 1.1], [CTA + .9, 2, 1]);
let FLASH = [];
function lightAt(t, x, y, anchors, I) {   // the same light field, evaluated at one point (for the star flashes)
  let v = 0;
  for (const [t0, d, s] of BANDS) { const u = (t - t0) / d; if (u < 0 || u > 1) continue; const X = lerp(-500, W + 500, eio(u)), dd = ((x - X) * Math.cos(-.42) + (y - H / 2) * Math.sin(-.42)); v += s * Math.sin(Math.PI * u) * Math.max(0, 1 - Math.abs(dd) / 240); }
  for (const id of Object.keys(anchors)) { const gw = glowOf(id, t); if (gw < .02) continue; const [hx, hy] = anchors[id].head, R0 = 380 * anchors[id].k; v += Math.min(1, gw * 1.1) * Math.max(0, 1 - Math.hypot(x - hx, y - hy) / R0); }
  return v + (I > 1.02 ? clamp((I - 1) * 1.2, 0, 1) : 0);
}
function lightField(t, anchors, I) {
  lf.setTransform(1, 0, 0, 1, 0, 0); lf.globalCompositeOperation = 'source-over'; lf.clearRect(0, 0, W, H); lf.globalCompositeOperation = 'lighter';
  let any = false;
  for (const [t0, d, s] of BANDS) { const u = (t - t0) / d; if (u < 0 || u > 1) continue; any = true;
    const X = lerp(-500, W + 500, eio(u)), wB = 240, a = s * Math.sin(Math.PI * u);
    lf.save(); lf.translate(X, H / 2); lf.rotate(-.42);
    const gr = lf.createLinearGradient(-wB, 0, wB, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    lf.fillStyle = gr; lf.fillRect(-wB, -H * 1.2, 2 * wB, H * 2.4); lf.restore(); }
  for (const id of Object.keys(anchors)) { const gw = glowOf(id, t); if (gw < .02) continue; any = true;
    const [hx, hy] = anchors[id].head, R0 = 380 * anchors[id].k, gr = lf.createRadialGradient(hx, hy, 0, hx, hy, R0);
    gr.addColorStop(0, `rgba(255,255,255,${Math.min(1, gw * 1.1)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); lf.fillStyle = gr; lf.fillRect(hx - R0, hy - R0, 2 * R0, 2 * R0); }
  if (I > 1.02) { any = true; lf.fillStyle = `rgba(255,255,255,${clamp((I - 1) * 1.2, 0, 1)})`; lf.fillRect(0, 0, W, H); }
  lf.fillStyle = `rgba(255,255,255,${(.34 * (1 - NOWDIM)).toFixed(3)})`; lf.fillRect(0, 0, W, H);   // the resting light on the leaf
  return true;
}
const LITC = (() => { const c = canvas(64, 64)[0], q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(.5, '#f2c860'); gr.addColorStop(1, '#ffe49a'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); return c; })();
function glintPass(t, anchors, I, lit) {   // lit gold: the leaf under the light rises toward a warm gold (capped, never white), with small star flashes
  gm.setTransform(1, 0, 0, 1, 0, 0);
  if (!lit) { gm.clearRect(0, 0, W, H); return; }
  gm.globalCompositeOperation = 'destination-in'; gm.drawImage(lfc, 0, 0);
  gm.globalCompositeOperation = 'source-in'; gm.fillStyle = gm.createPattern(LITC, 'repeat'); gm.fillRect(0, 0, W, H); gm.globalCompositeOperation = 'source-over';
  tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = .82; tr.drawImage(gmc, 0, 0); tr.restore();
  gm.clearRect(0, 0, W, H);
  tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'lighter';
  for (const [x, y, r, k] of FLASH.concat(GL.GP.map(p => [p.x, p.y, p.r, p.k]))) {
    if (x < -50 || x > W + 50 || y < -50 || y > H + 50) continue; const v = lightAt(t, x, y, anchors, I) * k; if (v < .55) continue;
    const s = Math.min(1, (v - .55) * 2.2) * Math.min(28, r * .35), a = Math.min(.8, v - .4);
    tr.strokeStyle = `rgba(255,246,210,${a})`; tr.lineWidth = 2; tr.beginPath(); tr.moveTo(x - s, y); tr.lineTo(x + s, y); tr.moveTo(x, y - s); tr.lineTo(x, y + s); tr.stroke();
    tr.lineWidth = 1.2; tr.beginPath(); tr.moveTo(x - s * .45, y - s * .45); tr.lineTo(x + s * .45, y + s * .45); tr.moveTo(x + s * .45, y - s * .45); tr.lineTo(x - s * .45, y + s * .45); tr.stroke();
  }
  tr.restore();
}
// captions on a vellum scroll at the top of the picture: one place and one width for the whole reel, words inked in as they are spoken
const NAMES = Object.fromEntries(Object.entries(R.cast).map(([id, c]) => [id, c.name || '']));
const CAPF = '400 62px "Tiro Devanagari Hindi"';
const CAPW = (() => { const g = canvas(4, 4)[1]; g.font = CAPF; const sp = g.measureText(' ').width * 1.4 + 12;
  return Math.min(940, Math.max(560, ...R.caps.map(c => c.words.reduce((a, w) => a + g.measureText(w.w).width, 0) + sp * (c.words.length - 1) + 90))); })();
function scroll(g, cx, y, w, h, open) {
  const ww = w * open, x = cx - ww / 2;
  g.fillStyle = VELL; g.beginPath(); g.moveTo(x, y - h / 2);
  for (let k = 0; k <= 10; k++) g.lineTo(x + ww * k / 10, y - h / 2 + 3 * Math.sin(k * 1.7));
  for (let k = 10; k >= 0; k--) g.lineTo(x + ww * k / 10, y + h / 2 + 3 * Math.sin(k * 1.3 + 1));
  g.closePath(); g.fill(); g.strokeStyle = '#6b3a1c'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(200,50,31,.7)'; g.lineWidth = 2; g.strokeRect(x + 12, y - h / 2 + 10, ww - 24, h - 20);
  for (const sx of [x, x + ww]) {
    const gr = g.createLinearGradient(sx - 16, 0, sx + 16, 0); gr.addColorStop(0, '#b89a6a'); gr.addColorStop(.5, '#f4e8cc'); gr.addColorStop(1, '#a8885a');
    g.fillStyle = gr; g.fillRect(sx - 16, y - h / 2 - 12, 32, h + 24); g.strokeStyle = '#6b3a1c'; g.lineWidth = 2.5; g.strokeRect(sx - 16, y - h / 2 - 12, 32, h + 24);
    g.fillStyle = VERM; for (const yy of [y - h / 2 - 18, y + h / 2 + 18]) { g.beginPath(); g.arc(sx, yy, 9, 0, 7); g.fill(); g.stroke(); }
  }
}
function drawCapsV(g, t) {
  const c = R.caps.find(c => t >= c.t0 - .05 && t < c.t1); if (!c) return;
  const y = 300, h = 114, prev = R.caps.find(q => q.t1 > c.t0 - .45 && q.t1 <= c.t0 + .01);
  const open = prev ? 1 : eo(seg(t, c.t0 - .05, c.t0 + .2)), a = Math.min(1, (c.t1 - t) / .15);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.max(0, a);
  g.shadowColor = 'rgba(10,8,30,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 5; scroll(g, W / 2, y, CAPW, h, open); g.shadowColor = 'transparent';
  if (open > .95) {
    g.font = CAPF; g.textBaseline = 'middle';
    const sp = g.measureText(' ').width * 1.4 + 12, ws = c.words.map(x => g.measureText(x.w).width), tw = ws.reduce((p, q) => p + q, 0) + sp * (ws.length - 1);
    const wa = ss(seg(t, c.t0, c.t0 + .14)); let x = W / 2 - tw / 2;
    c.words.forEach((wd, i) => {
      const said = t >= wd.s, now = t >= wd.s && t < wd.e + .08;
      g.globalAlpha = Math.max(0, a) * wa;
      g.fillStyle = now ? VERM : said ? (wd.k ? '#a8291c' : '#2a1a10') : 'rgba(42,26,16,.38)';
      if (now) { g.save(); g.translate(x + ws[i] / 2, y + 6); g.scale(1.06, 1.06); g.fillText(wd.w, -ws[i] / 2, 0); g.restore(); } else g.fillText(wd.w, x, y + 6);
      x += ws[i] + sp;
    });
  }
  if (NAMES[c.who]) {
    g.globalAlpha = Math.max(0, a); g.font = '400 34px "Rozha One"'; const sw = g.measureText(NAMES[c.who]).width + 34, sx = W / 2 - sw / 2, sy = y - h / 2 - 58;
    g.fillStyle = VERM; g.beginPath(); g.roundRect(sx, sy, sw, 48, 8); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = VELL; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NAMES[c.who], W / 2, sy + 26);
  }
  g.restore();
}
const BORDER = border(W, H);
function render(t) {
  fr.setTransform(1, 0, 0, 1, 0, 0); fr.clearRect(0, 0, W, H); fr.globalAlpha = 1; fr.filter = 'none';
  gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'source-over'; gm.globalAlpha = 1; gm.clearRect(0, 0, W, H);
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = 1; tr.globalCompositeOperation = 'source-over'; tr.filter = 'none';
  tr.fillStyle = '#4a120c'; tr.fillRect(0, 0, W, H);
  FLASH = []; GL.GP = []; GL.MK = gm; GL.PRE = null;
  const cam = camAt(t), Cm = camM(cam), I = lampLevel(t), tod = (blocks[blockAt(t)].sc.tod) || 'day';
  const anchors = drawScreen(t, Cm);
  GL.MK = null;
  // darkness: the pigments sink toward lapis (gold is lit separately)
  const dark = (1 - Math.min(1, I)) * .3 + (FX.some(f => f.fx === 'dark' && t >= f.t0 && t < f.t1) ? .25 : 0);
  if (dark > .01) { tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = `rgba(10,16,64,${Math.min(.7, dark)})`; tr.fillRect(0, 0, W, H); }
  if (FX.some(f => f.fx === 'red' && t >= f.t0 && t < f.t1)) { tr.fillStyle = 'rgba(150,24,12,.16)'; tr.fillRect(0, 0, W, H); }
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.drawImage(frc, 0, 0);
  const lit = lightField(t, anchors, I);
  glintPass(t, anchors, I, lit);
  if (!qs.get('nocap') && t < CTA - .05) drawCapsV(tr, t);
  tr.drawImage(BORDER.c, 0, 0);
  if (lit) { gm.drawImage(BORDER.m, 0, 0); FLASH = []; GL.GP = []; glintPass(t, anchors, I, true); }
  const fade = t > DUR - .5 ? ss(seg(t, DUR - .5, DUR - .03)) : 0;
  if (fade > 0) { tr.fillStyle = `rgba(0,0,0,${fade})`; tr.fillRect(0, 0, W, H); }
}
