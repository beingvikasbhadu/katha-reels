// ================= v5: the illuminated picture =================
// the world behind a block: its landscape (by background) under its sky (by time of day); a new world is laid across the old one with a brush stroke
function worldOf(b, Cm, t) { world(tr, gm, Cm, b.sc.bg || 'plain', b.sc.tod || 'day', t); }
function drawSky(t, Cm) {
  const bi = blockAt(t); let pk = bi; while (pk > 0 && !blocks[pk].swap) pk--;
  let pp = pk - 1; while (pp > 0 && !blocks[pp].swap) pp--;
  const u = pk > 0 ? ss(seg(t, blocks[pk].t0 - .2, blocks[pk].t0 + .55)) : 1;
  if (u < 1 && pp >= 0) worldOf(blocks[pp], Cm, t);
  if (u > 0) {
    tr.save(); gm.save();
    if (u < 1) { const clip = new Path2D(), X = -60 + u * (W + 160); clip.moveTo(-10, -10); for (let y = -10; y <= H + 40; y += 40) clip.lineTo(X + 30 * Math.sin(y * .05 + 1.3) + 14 * Math.sin(y * .17), y); clip.lineTo(-10, H + 40); clip.closePath();
      tr.clip(clip); gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'destination-out'; gm.fill(clip); gm.globalCompositeOperation = 'source-over'; gm.clip(clip); }
    worldOf(blocks[pk], Cm, t); tr.restore(); gm.restore();
  }
}
// set pieces: only the made things (palaces, pillars, thrones, huts, chariots…); the painted world replaces the carved trees, hills and water
const NATURAL = new Set(['tree', 'banyan', 'palm', 'mountain', 'snowpeak', 'reeds', 'waves', 'stars']);
function drawSet(g, Cm, sc, m, t) {
  const S = SETS[sc.bg] || SETS.plain, RK = { sky: 0, far: 1, near: 3, top: 4 };
  const list = S.items.filter(it => !NATURAL.has(it[0])).map((it, i) => [it, i]).sort((a, b) => (RK[a[0][4]] ?? 3) - (RK[b[0][4]] ?? 3) || a[1] - b[1]);
  for (const [[name, x, y0, s, depth, mode]] of list) {
    let p = name === 'fire' ? pc('fire', Math.floor(t * 12) % 3) : pc(name), y = y0 == null ? groundY(x) + 4 : (depth === 'top' || depth === 'sky' ? y0 : groundY(x) + 4 + y0), r = 0, ss_ = s;
    if (mode === 'bob') y += 6 * Math.sin(t * 1.6 + x);
    if (mode === 'spin') r = t * .08;
    if (mode === 'fire') ss_ = s * (1 + .05 * Math.sin(Math.floor(t * 12) * 1.7));
    if (depth === 'top') y += 4 * Math.sin(t * 1.1 + x * .01);
    if (depth === 'far') { ss_ *= .85; y -= 40; }
    place(g, Cm, p, x, y, { s: ss_ * m.s, alpha: m.alpha, r });
  }
}
// figures: painted into their own layer, then rim, white lead and ONE ink outline for the whole body (no puppet joints)
const [pgc, pg] = canvas(W, H), [sgc, sg] = canvas(W, H), [egc, eg] = canvas(W, H), [hgc, hgx] = canvas(W, H);
function drawFigure(Cm, pid, p) {
  pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalAlpha = 1; pg.globalCompositeOperation = 'source-over'; pg.filter = 'none'; pg.clearRect(0, 0, W, H);
  const a = p.alpha ?? 1, r = drawPuppet(pg, Cm, pid, { ...p, alpha: 1 });
  const k = r.k, xs = [r.head[0], r.handF[0], r.handB[0], r.chest[0]];
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - 300 * k)), x1 = Math.min(W, Math.ceil(Math.max(...xs) + 300 * k)), y0 = Math.max(0, Math.floor(r.top - 260 * k)), y1 = H;
  const bw = x1 - x0, bh = y1 - y0; if (bw <= 4 || bh <= 4) return r;
  const box = (g, c, dx = 0, dy = 0) => g.drawImage(c, x0, y0, bw, bh, x0 + dx, y0 + dy, bw, bh);
  const prep = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(x0 - 30, y0 - 30, bw + 60, bh + 60); };
  const fillIn = (g, col) => { g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(x0 - 30, y0 - 30, bw + 60, bh + 60); g.globalCompositeOperation = 'source-over'; };
  prep(sg); box(sg, pgc); fillIn(sg, PIG.ink);                                            // the ink silhouette
  const rw = Math.max(2, 2.3 * k);
  prep(eg); box(eg, pgc); eg.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 8; i++) box(eg, pgc, Math.cos(i * .785) * rw, Math.sin(i * .785) * rw);
  prep(hgx); box(hgx, sgc); fillIn(hgx, 'rgba(40,14,8,.3)'); hgx.globalCompositeOperation = 'destination-out'; box(hgx, egc);
  pg.globalCompositeOperation = 'source-atop'; box(pg, hgc);                               // rim band inside the outline
  prep(hgx); box(hgx, sgc); fillIn(hgx, 'rgba(252,244,222,.62)'); hgx.globalCompositeOperation = 'destination-out'; box(hgx, pgc, 1.2 * k, 1.5 * k);
  pg.globalCompositeOperation = 'source-atop'; box(pg, hgc); pg.globalCompositeOperation = 'source-over';   // white lead on the lit edge
  tr.save(); tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalAlpha = a; tr.globalCompositeOperation = 'source-over';
  const ow = Math.max(2.2, 2.1 * k); for (let i = 0; i < 12; i++) box(tr, sgc, Math.cos(i * .5236) * ow, Math.sin(i * .5236) * ow);
  box(tr, pgc); tr.restore();
  return r;
}
// gold leaf lights up only where a light in the picture crosses it (bands of light, the gods' glow)
let GL0 = .14;
MODE.glint = (g, p) => {
  if (g !== tr && g !== pg) return;
  const a = g.globalAlpha; gm.setTransform(g.getTransform()); gm.globalAlpha = a;
  gm.globalCompositeOperation = 'destination-out'; gm.drawImage(p.c, p.x0, p.y0, p.w, p.h);
  if (p.gl) { gm.globalCompositeOperation = 'source-over'; gm.drawImage(p.gl, p.x0, p.y0, p.w, p.h); g.globalAlpha = a * GL0; g.drawImage(p.gl, p.x0, p.y0, p.w, p.h); g.globalAlpha = a; }
  gm.globalAlpha = 1; gm.globalCompositeOperation = 'source-over';
};
const BANDS = [[.15, 1.6, 1]];
blocks.forEach((b, k) => { if (k && b.swap) BANDS.push([b.t0 + .4, 1.5, .9]); });
L.forEach(l => { if (l.punch) BANDS.push([firstKw(l) - .1, 1.1, .8]); if (l.cue === 'boom' || l.cue === 'sting') BANDS.push([l.cue === 'sting' ? l.t1 - .2 : l.t0, 1, .9]); });
BANDS.push([L[0].t1 + .2, 1.4, .9], [PULL + .8, 2.4, 1.1], [CTA + .9, 2, 1]);
function lightField(t, anchors, I) {
  lf.setTransform(1, 0, 0, 1, 0, 0); lf.globalCompositeOperation = 'source-over'; lf.clearRect(0, 0, W, H); lf.globalCompositeOperation = 'lighter';
  let any = false;
  for (const [t0, d, s] of BANDS) {
    const u = (t - t0) / d; if (u < 0 || u > 1) continue; any = true;
    const X = lerp(-500, W + 500, eio(u)), wB = 240, a = s * Math.sin(Math.PI * u);
    lf.save(); lf.translate(X, H / 2); lf.rotate(-.42);
    const gr = lf.createLinearGradient(-wB, 0, wB, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    lf.fillStyle = gr; lf.fillRect(-wB, -H * 1.2, 2 * wB, H * 2.4); lf.restore();
  }
  for (const id of Object.keys(anchors)) {
    const gw = glowOf(id, t); if (gw < .02) continue; any = true;
    const [hx, hy] = anchors[id].head, R0 = 380 * anchors[id].k;
    const gr = lf.createRadialGradient(hx, hy, 0, hx, hy, R0); gr.addColorStop(0, `rgba(255,255,255,${Math.min(1, gw * 1.1)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    lf.fillStyle = gr; lf.fillRect(hx - R0, hy - R0, 2 * R0, 2 * R0);
  }
  if (I > 1.02) { any = true; lf.fillStyle = `rgba(255,255,255,${clamp((I - 1) * 1.2, 0, 1)})`; lf.fillRect(0, 0, W, H); }
  return any;
}
// captions on a vellum scroll at the top of the picture: one place and one width for the whole reel, words inked in as they are spoken
const NAMES = Object.fromEntries(Object.entries(R.cast).map(([id, c]) => [id, c.name || '']));
const CAPF = '400 64px "Tiro Devanagari Hindi"';
const CAPW = (() => { const g = canvas(4, 4)[1]; g.font = CAPF; const sp = g.measureText(' ').width * 1.4 + 12;
  return Math.min(960, Math.max(560, ...R.caps.map(c => c.words.reduce((a, w) => a + g.measureText(w.w).width, 0) + sp * (c.words.length - 1) + 90))); })();
function scroll(g, cx, y, w, h, open) {
  const ww = w * open, x = cx - ww / 2;
  g.fillStyle = PIG.vellum; g.beginPath(); g.moveTo(x, y - h / 2);
  for (let k = 0; k <= 10; k++) g.lineTo(x + ww * k / 10, y - h / 2 + 3 * Math.sin(k * 1.7));
  for (let k = 10; k >= 0; k--) g.lineTo(x + ww * k / 10, y + h / 2 + 3 * Math.sin(k * 1.3 + 1));
  g.closePath(); g.fill(); g.strokeStyle = '#6b3a1c'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(200,50,31,.7)'; g.lineWidth = 2; g.strokeRect(x + 12, y - h / 2 + 10, ww - 24, h - 20);
  for (const sx of [x, x + ww]) {
    const gr = g.createLinearGradient(sx - 16, 0, sx + 16, 0); gr.addColorStop(0, '#b89a6a'); gr.addColorStop(.5, '#f4e8cc'); gr.addColorStop(1, '#a8885a');
    g.fillStyle = gr; g.fillRect(sx - 16, y - h / 2 - 12, 32, h + 24); g.strokeStyle = '#6b3a1c'; g.lineWidth = 2.5; g.strokeRect(sx - 16, y - h / 2 - 12, 32, h + 24);
    g.fillStyle = PIG.verm; for (const yy of [y - h / 2 - 18, y + h / 2 + 18]) { g.beginPath(); g.arc(sx, yy, 9, 0, 7); g.fill(); g.stroke(); }
  }
}
function drawCapsV(g, t) {
  const c = R.caps.find(c => t >= c.t0 - .05 && t < c.t1); if (!c) return;
  const y = 290, h = 116, prev = R.caps.find(q => q.t1 > c.t0 - .45 && q.t1 <= c.t0 + .01);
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
      g.fillStyle = now ? PIG.verm : said ? (wd.k ? '#a8291c' : '#2a1a10') : 'rgba(42,26,16,.38)';
      if (now) { g.save(); g.translate(x + ws[i] / 2, y + 6); g.scale(1.06, 1.06); g.fillText(wd.w, -ws[i] / 2, 0); g.restore(); } else g.fillText(wd.w, x, y + 6);
      x += ws[i] + sp;
    });
  }
  if (NAMES[c.who]) {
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
  tr.fillStyle = PIG.ultra; tr.fillRect(0, 0, W, H);
  const cam = camAt(t), Cm = camM(cam), I = lampLevel(t), tod = (blocks[blockAt(t)].sc.tod) || 'day';
  GL0 = .14 + .3 * clamp(I - 1, 0, 1);
  const anchors = drawScreen(t, Cm);
  // night and darkness: the pigments sink toward lapis (gold is lit separately below)
  const dark = (1 - Math.min(1, I)) * .3 + (tod === 'night' ? .16 : 0) + (FX.some(f => f.fx === 'dark' && t >= f.t0 && t < f.t1) ? .25 : 0);
  if (dark > .01) { tr.setTransform(1, 0, 0, 1, 0, 0); tr.fillStyle = `rgba(10,16,64,${Math.min(.7, dark)})`; tr.fillRect(0, 0, W, H); }
  if (FX.some(f => f.fx === 'red' && t >= f.t0 && t < f.t1)) { tr.fillStyle = 'rgba(150,24,12,.16)'; tr.fillRect(0, 0, W, H); }
  tr.setTransform(1, 0, 0, 1, 0, 0);
  tr.globalCompositeOperation = 'multiply'; tr.globalAlpha = .5; tr.fillStyle = GRAINP; tr.fillRect(0, 0, W, H); tr.globalAlpha = 1; tr.globalCompositeOperation = 'source-over';
  tr.drawImage(frc, 0, 0);
  const lit = lightField(t, anchors, I);
  const glint = () => { gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'destination-in'; gm.drawImage(lfc, 0, 0); gm.globalCompositeOperation = 'source-over'; tr.drawImage(gmc, 0, 0); gm.clearRect(0, 0, W, H); };
  if (lit) glint(); else gm.clearRect(0, 0, W, H);
  if (!qs.get('nocap') && t < CTA - .05) drawCapsV(tr, t);
  border(tr, gm, W, H);   // the frame's own gold, lit by the same light
  if (lit) glint();
  const fade = t > DUR - .5 ? ss(seg(t, DUR - .5, DUR - .03)) : 0;
  if (fade > 0) { tr.fillStyle = `rgba(0,0,0,${fade})`; tr.fillRect(0, 0, W, H); }
}
