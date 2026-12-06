"""Flat-vector Indian-mythology puppets (cut-out rig) + illustrated scenery kit.
Everything is drawn as polygons on an RGB canvas at S x resolution (Draw mode "RGBA" blends translucent fills).
Logical coordinates are 1080 x 1920; multiply by S only inside Pen.
"""
import math
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw
from common import W, H, font

S = 2
CW, CH = W * S, H * S


# ---------- maths ----------
def lerp(a, b, u): return a + (b - a) * u
def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def hrand(i, k=0): return (math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1.0
def mix(a, b, u): return tuple(int(a[i] + (b[i] - a[i]) * u) for i in range(3))
def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))


def pop_in(u):
    u = clamp(u); k = 1.9
    return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2


def catmull(P, closed=True, n=6):
    m = len(P); out = []
    rng = range(m) if closed else range(m - 1)
    for i in rng:
        p0 = P[(i - 1) % m] if closed else P[max(i - 1, 0)]
        p1 = P[i]; p2 = P[(i + 1) % m]
        p3 = P[(i + 2) % m] if closed else P[min(i + 2, m - 1)]
        for k in range(n):
            t = k / n; t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    if not closed: out.append(P[-1])
    return out


def oval(cx, cy, rx, ry, n=36, a0=0.0, a1=2 * math.pi):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * k / n), cy + ry * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + (0 if a1 - a0 >= 6.28 else 1))]


def capsule(a, b, wa, wb, n=8):
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    p = [(b[0] + wb * math.cos(ang - math.pi / 2 + math.pi * k / n), b[1] + wb * math.sin(ang - math.pi / 2 + math.pi * k / n)) for k in range(n + 1)]
    p += [(a[0] + wa * math.cos(ang + math.pi / 2 + math.pi * k / n), a[1] + wa * math.sin(ang + math.pi / 2 + math.pi * k / n)) for k in range(n + 1)]
    return p


def crescent(edge, dx, dy=0.0):
    return list(edge) + [(x + dx, y + dy) for x, y in reversed(edge)]


class Pen:
    def __init__(self, c): self.d = ImageDraw.Draw(c, "RGBA")

    def poly(self, p, col, a=255):
        if len(p) > 2 and a > 0: self.d.polygon([(x * S, y * S) for x, y in p], fill=(*col[:3], int(a)))

    def oval(self, cx, cy, rx, ry, col, a=255):
        if rx > 0 and ry > 0 and a > 0:
            self.d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], fill=(*col[:3], int(a)))

    def line(self, p, col, w, a=255):
        if a > 0: self.d.line([(x * S, y * S) for x, y in p], fill=(*col[:3], int(a)), width=max(1, int(w * S)), joint="curve")

    def ring(self, cx, cy, r, col, w, a=255):
        self.d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], outline=(*col[:3], int(a)), width=max(1, int(w * S)))


# ---------- light ----------
def _mk_glow(r, col, power, kq):
    r = int(r * S)
    y, x = np.mgrid[-r:r, -r:r]
    d = np.clip(1 - np.sqrt(x * x + y * y) / r, 0, 1) ** power
    a = np.zeros((2 * r, 2 * r, 4), np.uint8)
    a[..., 0], a[..., 1], a[..., 2] = col
    a[..., 3] = (d * 255 * kq / 8).astype(np.uint8)
    return Image.fromarray(a, "RGBA")


@lru_cache(maxsize=40)
def _glow_small(r, col, power, kq): return _mk_glow(r, col, power, kq)


@lru_cache(maxsize=6)
def _glow_big(r, col, power, kq): return _mk_glow(r, col, power, kq)


def glow(c, x, y, r, col, k=1.0, power=2.0):
    kq = int(round(clamp(k) * 8))
    if kq <= 0 or r < 3: return
    r = int(round(r / 10.0) * 10) or 10
    sp = (_glow_small if r <= 320 else _glow_big)(r, tuple(col), power, kq)
    c.paste(sp, (int(x * S - sp.width / 2), int(y * S - sp.height / 2)), sp)


@lru_cache(maxsize=5)
def _sky(stops):
    ys = np.linspace(0, 1, CH)
    pos = [p for p, _ in stops]; cols = np.array([c for _, c in stops], float)
    col = np.stack([np.interp(ys, pos, cols[:, k]) for k in range(3)], 1).astype(np.uint8)
    return Image.fromarray(np.ascontiguousarray(np.broadcast_to(col[:, None, :], (CH, CW, 3))), "RGB")


def sky(stops, cache=True):
    stops = tuple((float(p), tuple(int(v) for v in c)) for p, c in stops)
    return (_sky(stops) if cache else _sky.__wrapped__(stops)).copy()


@lru_cache(maxsize=4)
def _band(y, top, bot):
    h = CH - int(y * S)
    a = np.linspace(0, 1, h)[:, None]
    col = (np.array(top)[None, :] * (1 - a) + np.array(bot)[None, :] * a).astype(np.uint8)
    return Image.fromarray(np.ascontiguousarray(np.broadcast_to(col[:, None, :], (h, CW, 3))), "RGB")


def ground(c, y, top, bot):
    c.paste(_band(int(y), tuple(top), tuple(bot)), (0, int(y) * S))


# ---------- scenery ----------
def clouds(c, t, y0, y1, n, col, alpha, speed, seed, par=0.0, size=1.0):
    pen = Pen(c)
    for i in range(n):
        y = lerp(y0, y1, hrand(i, seed))
        L = (260 + 520 * hrand(i, seed + 1)) * size; th = (12 + 30 * hrand(i, seed + 2)) * size
        span = W + L + 500
        x = (hrand(i, seed + 3) * span + t * speed * (0.6 + 0.8 * hrand(i, seed + 4)) + par) % span - L / 2 - 250
        a = alpha * (0.55 + 0.45 * hrand(i, seed + 5))
        pen.oval(x, y, L / 2, th / 2, col, a)
        pen.oval(x - L * 0.12, y - th * 0.45, L * 0.28, th * 0.6, col, a * 0.9)
        pen.oval(x + L * 0.18, y - th * 0.25, L * 0.22, th * 0.5, col, a * 0.8)


def storm(c, t, y0, y1, n, col, alpha, seed, speed=12, size=1.0):
    pen = Pen(c)
    for i in range(n):
        y = lerp(y0, y1, hrand(i, seed)) + 14 * math.sin(t * 0.4 + i)
        r = (90 + 170 * hrand(i, seed + 1)) * size
        span = W + 2 * r + 200
        x = (hrand(i, seed + 2) * span + t * speed * (0.5 + hrand(i, seed + 3))) % span - r - 100
        shade = mix(col, (0, 0, 0), 0.25 * hrand(i, seed + 4))
        pen.oval(x, y, r * 1.6, r * 0.55, shade, alpha)
        pen.oval(x - r * 0.6, y - r * 0.25, r * 0.8, r * 0.45, shade, alpha)
        pen.oval(x + r * 0.5, y - r * 0.3, r * 0.7, r * 0.5, shade, alpha)


def ridge(c, base, amp, col, seed, off=0.0, freq=1.0, to=H + 20, a=255):
    p = [(-120, to)]
    for k in range(70):
        x = -120 + k * 20
        u = (x + off) * freq
        v = 0.5 + 0.28 * math.sin(u / 170 + seed) + 0.14 * math.sin(u / 71 + seed * 2.1) + 0.08 * math.sin(u / 29 + seed * 3.3)
        p.append((x, base - amp * v))
    p.append((W + 300, to))
    Pen(c).poly(p, col, a)


def sun(c, x, y, r, col=(255, 236, 190), glow_col=(255, 170, 80), k=1.0):
    glow(c, x, y, r * 7, glow_col, 0.55 * k, 1.6)
    glow(c, x, y, r * 2.6, (255, 220, 150), 0.8 * k, 1.4)
    Pen(c).oval(x, y, r, r, col, 255 * k)


def rays(c, x, y, t, col, alpha, n=14, spread=0.09, length=2400, speed=0.04):
    pen = Pen(c)
    for k in range(n):
        a = 2 * math.pi * k / n + t * speed
        w = spread * (0.6 + 0.6 * hrand(k, 3))
        aa = alpha * (0.5 + 0.5 * math.sin(t * 0.7 + k * 1.7))
        pen.poly([(x, y), (x + math.cos(a - w) * length, y + math.sin(a - w) * length), (x + math.cos(a + w) * length, y + math.sin(a + w) * length)], col, aa)


def grass(c, t, y, xs, col, hgt, seed=0, wind=1.0):
    pen = Pen(c)
    for j, x0 in enumerate(xs):
        for b in range(9):
            h = hgt * (0.45 + 0.55 * hrand(j * 9 + b, seed))
            ang = -0.75 + 1.5 * b / 8 + 0.12 * wind * math.sin(t * 1.6 + x0 * 0.013 + b * 0.3)
            bx = x0 + (b - 4) * 4
            tip = (bx + math.sin(ang) * h, y - math.cos(ang) * h)
            pen.poly([(bx - 5, y + 4), tip, (bx + 5, y + 4)], col)


def birds(c, t, n, y, speed, seed, col=(40, 20, 24), scale=1.0, alpha=230):
    pen = Pen(c)
    for i in range(n):
        span = W + 500
        x = (hrand(i, seed) * 260 + t * speed) % span - 250 + 40 * math.sin(i * 2.3)
        yy = y + hrand(i, seed + 1) * 120 * scale + 8 * math.sin(t * 1.3 + i)
        s = (14 + 8 * hrand(i, seed + 2)) * scale
        f = math.sin(t * 9 + i * 1.7)
        pen.line([(x - s, yy - s * 0.5 * f), (x - s * 0.35, yy - s * 0.12 * f), (x, yy + s * 0.12), (x + s * 0.35, yy - s * 0.12 * f), (x + s, yy - s * 0.5 * f)], col, 3.2 * scale, alpha)


def motes(c, t, n, col, seed, x0=0, x1=W, y0=0, y1=H, alpha=170, size=1.0, speed=0.05):
    pen = Pen(c)
    for i in range(n):
        ph = (t * speed + hrand(i, seed)) % 1.0
        x = lerp(x0, x1, hrand(i, seed + 1)) + 40 * math.sin(t * 0.7 + i)
        y = y1 - ph * (y1 - y0)
        r = (1.6 + 3.2 * hrand(i, seed + 2)) * size
        pen.oval(x, y, r, r, col, alpha * math.sin(math.pi * ph))


def embers(c, t, n, seed, col=(255, 150, 40), x0=0, x1=W, ybase=1300, rise=900, speed=140, size=1.0):
    pen = Pen(c)
    for i in range(n):
        ph = (t * speed / rise + hrand(i, seed)) % 1.0
        x = lerp(x0, x1, hrand(i, seed + 1)) + 30 * math.sin(t * 1.3 + i)
        r = (2.5 + 3.5 * hrand(i, seed + 2) * (1 - ph)) * size
        pen.oval(x, ybase - ph * rise, r, r, col, 255 * (1 - ph))


def stars(c, t, n, seed, y0=0, y1=1100, alpha=1.0):
    pen = Pen(c)
    for i in range(n):
        x = hrand(i, seed) * W; y = lerp(y0, y1, hrand(i, seed + 7) ** 1.3)
        tw = 0.5 + 0.5 * math.sin(t * (1.5 + 2 * hrand(i, 3)) + i)
        r = 1.0 + 2.0 * hrand(i, 9) ** 2
        pen.oval(x, y, r, r, (255, 250, 235), (110 + 145 * tw) * alpha)
        if hrand(i, 21) > 0.93:   # a few sparkle crosses
            L = 9 * tw + 3
            pen.line([(x - L, y), (x + L, y)], (255, 250, 235), 1.2, 160 * tw * alpha)
            pen.line([(x, y - L), (x, y + L)], (255, 250, 235), 1.2, 160 * tw * alpha)


def shooting_star(c, t, period, seed, y0=150, y1=600):
    k = int(t / period); ph = (t / period) % 1.0
    if ph > 0.22: return
    u = ph / 0.22
    x0 = 200 + 700 * hrand(k, seed); y = lerp(y0, y1, hrand(k, seed + 1))
    hx, hy = x0 - 520 * u, y + 260 * u
    pen = Pen(c)
    for j in range(12):
        f = j / 12
        pen.line([(hx + 26 * j, hy - 13 * j), (hx + 26 * (j + 1), hy - 13 * (j + 1))], (255, 245, 220), 4 * (1 - f) + 1, 230 * (1 - f) * math.sin(math.pi * u))
    glow(c, hx, hy, 40, (255, 240, 210), math.sin(math.pi * u))


def smoke(c, x, y, t, col=(190, 180, 175), n=12, height=760, drift=130, size=1.0, alpha=80):
    pen = Pen(c)
    for i in range(n):
        ph = (t * 0.16 + i / n) % 1.0
        px = x + 50 * math.sin(ph * 5 + i) + ph * drift
        r = (24 + 150 * ph) * size
        pen.oval(px, y - ph * height, r, r * 0.8, col, alpha * (1 - ph) * min(1, ph * 6))


def flame(pen, x, y, w, h, sway, col, a=255):
    pen.poly(catmull([(x - w, y), (x - w * 0.85, y - h * 0.38), (x - w * 0.35 + sway * 0.4, y - h * 0.72), (x + sway, y - h),
                      (x + w * 0.35 + sway * 0.4, y - h * 0.72), (x + w * 0.85, y - h * 0.38), (x + w, y), (x, y + w * 0.25)], True, 5), col, a)


def fire(c, x, y, sz, t, k=1.0, altar=True):
    glow(c, x, y - sz * 0.7, sz * 3.4, (255, 120, 30), 0.55 * k * (0.85 + 0.15 * math.sin(t * 9)))
    pen = Pen(c)
    for col, sc in [((214, 52, 28), 1.0), ((255, 132, 30), 0.74), ((255, 206, 80), 0.48), ((255, 244, 200), 0.24)]:
        for j in range(5):
            bx = x + (j - 2) * sz * 0.24 * sc
            hh = sz * sc * k * (1.15 + 0.3 * math.sin(t * (7 + j) + j * 2) + 0.18 * math.sin(t * 13 + j))
            if j in (0, 4): hh *= 0.55
            elif j in (1, 3): hh *= 0.8
            flame(pen, bx, y, sz * 0.2 * sc, hh, sz * 0.14 * math.sin(t * 5 + j), col)
    if altar:
        brick, rim = (138, 62, 38), (178, 96, 54)
        pen.poly([(x - sz * 1.0, y - sz * 0.02), (x + sz * 1.0, y - sz * 0.02), (x + sz * 0.88, y + sz * 0.42), (x - sz * 0.88, y + sz * 0.42)], brick)
        pen.poly([(x - sz * 1.08, y - sz * 0.12), (x + sz * 1.08, y - sz * 0.12), (x + sz * 1.0, y + sz * 0.0), (x - sz * 1.0, y + sz * 0.0)], rim)
        for j in range(4):
            yy = y + sz * (0.1 + j * 0.09)
            pen.line([(x - sz * 0.9, yy), (x + sz * 0.9, yy)], (110, 46, 28), 2)
        pen.line([(x - sz * 1.05, y - sz * 0.06), (x + sz * 1.05, y - sz * 0.06)], (236, 184, 72), 4)
        for j in range(5):   # little marigolds on the rim
            fx = x - sz * 0.8 + j * sz * 0.4
            pen.oval(fx, y + sz * 0.28, sz * 0.07, sz * 0.07, (255, 150, 20))


def cow(c, x, feet, sz, facing=-1, t=0.0, walk=0.0, col=(226, 214, 198), dk=(176, 160, 146)):
    pen = Pen(c)
    def P(u, v): return (x + facing * u * sz, feet + v * sz)
    def PP(l): return [P(u, v) for u, v in l]
    sw = 0.05 * math.sin(walk)
    for lx, ph in ((0.34, 0), (0.42, math.pi), (-0.36, math.pi), (-0.28, 0)):   # legs
        dx = 0.04 * math.sin(walk + ph)
        pen.poly(capsule(P(lx, -0.38), P(lx + dx, -0.17), 0.028 * sz, 0.02 * sz), dk if ph else col)
        pen.poly(capsule(P(lx + dx, -0.17), P(lx + dx * 1.4, -0.01), 0.02 * sz, 0.016 * sz), dk if ph else col)
        pen.oval(*P(lx + dx * 1.4, -0.005), 0.022 * sz, 0.012 * sz, (60, 40, 30))
    pen.poly(capsule(P(0.47, -0.56), P(0.55 + sw, -0.24), 0.008 * sz, 0.008 * sz), dk)   # tail
    pen.oval(*P(0.55 + sw, -0.22), 0.02 * sz, 0.035 * sz, (70, 50, 40))
    body = catmull([(-0.44, -0.6), (-0.3, -0.7), (-0.1, -0.65), (0.2, -0.64), (0.38, -0.69), (0.5, -0.6), (0.5, -0.44),
                    (0.38, -0.36), (0.05, -0.31), (-0.32, -0.36), (-0.48, -0.46)], True, 5)
    pen.poly(PP(body), col)
    pen.poly(PP(crescent([(-0.44, -0.46), (-0.32, -0.36), (0.05, -0.31), (0.38, -0.36), (0.5, -0.44)], 0, -0.05)), dk, 160)
    for k in range(5):   # ribs showing: an old, starving cow
        u = -0.2 + k * 0.08
        pen.line([P(u, -0.6), P(u - 0.03, -0.5), P(u - 0.01, -0.4)], dk, 0.012 * sz)
    pen.oval(*P(0.38, -0.67), 0.04 * sz, 0.03 * sz, dk)   # hip bone
    pen.poly(PP([(-0.4, -0.64), (-0.56, -0.6), (-0.68, -0.48), (-0.6, -0.42), (-0.42, -0.46)]), col)   # neck, head low
    head = catmull([(-0.6, -0.57), (-0.72, -0.6), (-0.8, -0.5), (-0.83, -0.37), (-0.77, -0.33), (-0.68, -0.4), (-0.6, -0.48)], True, 4)
    pen.poly(PP(head), col)
    pen.oval(*P(-0.8, -0.36), 0.035 * sz, 0.03 * sz, (170, 130, 120))
    pen.poly(PP([(-0.66, -0.58), (-0.62, -0.72), (-0.58, -0.74), (-0.62, -0.58)]), (200, 190, 170))   # horn
    pen.poly(PP([(-0.6, -0.55), (-0.5, -0.5), (-0.58, -0.5)]), dk)
    pen.oval(*P(-0.71, -0.5), 0.012 * sz, 0.012 * sz, (30, 20, 20))


def hut(pen, x, y, w, wall, roof, door=(30, 18, 14)):
    pen.poly([(x - w / 2, y), (x - w / 2, y - w * 0.45), (x + w / 2, y - w * 0.45), (x + w / 2, y)], wall)
    pen.poly([(x - w * 0.68, y - w * 0.38), (x, y - w * 0.95), (x + w * 0.68, y - w * 0.38)], roof)
    pen.poly([(x - w * 0.1, y), (x - w * 0.1, y - w * 0.28), (x + w * 0.1, y - w * 0.28), (x + w * 0.1, y)], door)


def tree(pen, x, y, s, col, kind="banyan", t=0.0):
    if kind == "palm":
        pts = [(x + 30 * s * math.sin(k / 6 * 1.2), y - k * 55 * s) for k in range(7)]
        pen.line(pts, col, 16 * s)
        tx, ty = pts[-1]
        for k in range(7):
            a = -math.pi / 2 + (k - 3) * 0.5 + 0.05 * math.sin(t + k)
            L = 150 * s
            mid = (tx + math.cos(a) * L * 0.5, ty + math.sin(a) * L * 0.5 - 20 * s)
            tip = (tx + math.cos(a) * L, ty + math.sin(a) * L + 40 * s)
            pen.poly([(tx, ty), mid, tip, (mid[0], mid[1] + 18 * s)], col)
    else:
        pen.poly([(x - 18 * s, y), (x - 10 * s, y - 160 * s), (x + 10 * s, y - 160 * s), (x + 18 * s, y)], col)
        for k in range(9):
            pen.oval(x + (hrand(k, 4) - 0.5) * 280 * s, y - 200 * s - hrand(k, 5) * 120 * s, (70 + 50 * hrand(k, 6)) * s, (50 + 30 * hrand(k, 7)) * s, col)


def gate(c, cx, base, s, t, doors=True, lit=1.0, glow_amt=1.0):
    """Ornate gate of Yamlok: carved pillars, pointed arch, closed studded doors (or a burning portal), torches."""
    pen = Pen(c)
    stone, stone_l, stone_d = (74, 26, 34), (104, 40, 46), (44, 14, 22)
    gold, gold_d = (232, 180, 70), (170, 116, 36)
    gw, gh = 380 * s, 1000 * s
    glow(c, cx, base - gh * 0.45, gw * 2.2, (200, 30, 20), 0.5 * glow_amt * (0.85 + 0.15 * math.sin(t * 2)))
    for k in range(3):   # steps
        pen.poly([(cx - gw * (1.0 + 0.08 * k), base + k * 22 * s), (cx + gw * (1.0 + 0.08 * k), base + k * 22 * s),
                  (cx + gw * (1.0 + 0.08 * k), base + (k + 1) * 22 * s), (cx - gw * (1.0 + 0.08 * k), base + (k + 1) * 22 * s)], mix(stone, (0, 0, 0), 0.1 * k))
    outer = [(cx - gw * 0.98, base), (cx - gw * 0.98, base - gh * 0.62)] + catmull(
        [(cx - gw * 0.98, base - gh * 0.62), (cx - gw * 0.7, base - gh * 0.86), (cx - gw * 0.2, base - gh * 0.95), (cx, base - gh)], False, 6) + \
        catmull([(cx, base - gh), (cx + gw * 0.2, base - gh * 0.95), (cx + gw * 0.7, base - gh * 0.86), (cx + gw * 0.98, base - gh * 0.62)], False, 6) + \
        [(cx + gw * 0.98, base)]
    pen.poly(outer, stone)
    pen.poly(crescent([(cx + gw * 0.98, base - gh * 0.62), (cx + gw * 0.98, base)], -gw * 0.12), stone_l)
    inner = [(cx - gw * 0.62, base), (cx - gw * 0.62, base - gh * 0.55)] + catmull(
        [(cx - gw * 0.62, base - gh * 0.55), (cx - gw * 0.4, base - gh * 0.72), (cx - gw * 0.1, base - gh * 0.8), (cx, base - gh * 0.83)], False, 6) + \
        catmull([(cx, base - gh * 0.83), (cx + gw * 0.1, base - gh * 0.8), (cx + gw * 0.4, base - gh * 0.72), (cx + gw * 0.62, base - gh * 0.55)], False, 6) + \
        [(cx + gw * 0.62, base)]
    pen.poly([(x + (x - cx) * 0.06, y - (base - y) * 0.03) for x, y in inner], gold_d)   # gold frame
    if doors:
        pen.poly(inner, (72, 34, 22))
        for sg in (-1, 1):
            for row in range(6):
                for col_ in range(3):
                    sx = cx + sg * gw * (0.12 + col_ * 0.17); sy = base - gh * (0.08 + row * 0.1)
                    pen.oval(sx, sy, 7 * s, 7 * s, gold)
            pen.ring(cx + sg * gw * 0.12, base - gh * 0.56, 22 * s, gold, 5 * s)
        pen.line([(cx, base), (cx, base - gh * 0.83)], (255, 90, 40), 5 * s, 200 * glow_amt)
        glow(c, cx, base - gh * 0.35, 120 * s, (255, 80, 30), 0.5 * glow_amt)
    else:
        pen.poly(inner, (150, 24, 14))
        glow(c, cx, base - gh * 0.35, gw * 0.9, (255, 130, 40), 0.9 * glow_amt)
        pen = Pen(c)
        for k in range(5):
            r = (40 + 50 * k) * s
            a0 = t * (0.8 + 0.2 * k) + k
            pen.line(oval(cx, base - gh * 0.38, r * 0.9, r, 30, a0, a0 + 4.2), (255, 200, 120), 4 * s, 120)
    for sg in (-1, 1):   # pillars
        px = cx + sg * gw * 0.8
        pen.poly([(px - gw * 0.15, base), (px - gw * 0.13, base - gh * 0.7), (px + gw * 0.13, base - gh * 0.7), (px + gw * 0.15, base)], stone_d)
        pen.poly([(px + gw * 0.04, base), (px + gw * 0.04, base - gh * 0.7), (px + gw * 0.13, base - gh * 0.7), (px + gw * 0.15, base)], stone)
        for yy in (0.06, 0.36, 0.66):
            pen.poly([(px - gw * 0.18, base - gh * yy), (px + gw * 0.18, base - gh * yy), (px + gw * 0.18, base - gh * (yy + 0.035)), (px - gw * 0.18, base - gh * (yy + 0.035))], gold)
        pen.oval(px, base - gh * 0.74, gw * 0.2, gh * 0.04, gold)
        if lit > 0:   # torch
            tx, ty = px + sg * gw * 0.06, base - gh * 0.5
            pen.poly([(tx - 8 * s, ty), (tx + 8 * s, ty), (tx + 14 * s, ty - 40 * s), (tx - 14 * s, ty - 40 * s)], gold_d)
            fire(c, tx, ty - 40 * s, 30 * s * lit, t + sg, 1.0, altar=False)
            pen = Pen(c)
    ex, ey = cx, base - gh * 0.9   # emblem with two burning eyes
    pen.oval(ex, ey, 70 * s, 70 * s, gold)
    pen.oval(ex, ey, 56 * s, 56 * s, stone_d)
    for sg in (-1, 1):
        glow(c, ex + sg * 22 * s, ey, 34 * s, (255, 60, 30), 0.9 * glow_amt)
        Pen(c).oval(ex + sg * 22 * s, ey, 11 * s, 6 * s, (255, 220, 170))


def mandala(c, cx, cy, t, alpha=0.35, speed=4, col=(255, 190, 90), scale=1.0):
    pen = Pen(c)
    rot = math.radians(t * speed)
    for n, rr, pl, pw in [(12, 260, 150, 40), (24, 470, 170, 34), (36, 680, 160, 26)]:
        rr *= scale; pl *= scale; pw *= scale
        for k in range(n):
            a = 2 * math.pi * k / n + rot * (1 if n != 24 else -1)
            px, py = cx + math.cos(a) * rr, cy + math.sin(a) * rr
            ux, uy = math.cos(a), math.sin(a)
            p = [(px - ux * pl / 2, py - uy * pl / 2), (px - uy * pw / 2, py + ux * pw / 2), (px + ux * pl / 2, py + uy * pl / 2), (px + uy * pw / 2, py - ux * pw / 2), (px - ux * pl / 2, py - uy * pl / 2)]
            pen.line(p, col, 3, 150 * alpha)
        pen.ring(cx, cy, rr + pl * 0.6, col, 2, 90 * alpha)


def palace(pen, x, base, w, h, col=(240, 190, 80), dk=(186, 128, 40)):
    pen.poly([(x - w / 2, base), (x - w / 2, base - h), (x + w / 2, base - h), (x + w / 2, base)], col)
    pen.poly([(x + w * 0.2, base), (x + w * 0.2, base - h), (x + w / 2, base - h), (x + w / 2, base)], dk)
    pen.poly(oval(x, base - h, w * 0.42, w * 0.5, 30, math.pi, 2 * math.pi) + [(x - w * 0.42, base - h)], col)
    pen.poly([(x - 6, base - h - w * 0.48), (x + 6, base - h - w * 0.48), (x, base - h - w * 0.48 - 70)], col)
    for k in range(3):
        ax = x - w * 0.3 + k * w * 0.3
        pen.poly(oval(ax, base - h * 0.25, w * 0.08, h * 0.18, 16, math.pi, 2 * math.pi) + [(ax + w * 0.08, base), (ax - w * 0.08, base)], dk)
    for sg in (-1, 1):
        mx = x + sg * w * 0.62
        pen.poly([(mx - w * 0.06, base), (mx - w * 0.06, base - h * 1.15), (mx + w * 0.06, base - h * 1.15), (mx + w * 0.06, base)], col)
        pen.oval(mx, base - h * 1.15, w * 0.09, w * 0.09, dk)


def big_text(c, txt, y, size, col, a=1.0, stroke=(20, 6, 0), x=None):
    if a <= 0.01: return
    d = ImageDraw.Draw(c, "RGBA")
    f = font(int(size * S))
    w = f.getlength(txt)
    al = int(255 * clamp(a))
    xx = (CW - w) / 2 if x is None else x * S - w / 2
    d.text((xx, y * S), txt, font=f, fill=(*col, al), stroke_width=int(6 * S), stroke_fill=(*stroke, al), language="hi")


# ---------- characters ----------
SPEC = {
    "boy": dict(kid=True, skin=(204, 136, 90), dk=(168, 104, 68), lip=(150, 74, 62), scalp=(150, 104, 78), hair=(30, 22, 20), brow=(48, 30, 24),
                dhoti=(248, 238, 216), dhoti_dk=(218, 202, 168), hem=(222, 120, 30), sash=(246, 150, 42), sash_dk=(208, 110, 24), sash_hem=(196, 40, 40),
                beads=(118, 58, 34), gold=(236, 186, 72), gold_dk=(176, 124, 36), tilak="u"),
    "father": dict(kid=False, skin=(186, 120, 80), dk=(150, 90, 58), lip=(140, 70, 60), hair=(232, 230, 224), hair_dk=(186, 184, 178), brow=(236, 234, 228),
                   dhoti=(246, 240, 228), dhoti_dk=(212, 202, 186), hem=(186, 36, 36), sash=(222, 116, 30), sash_dk=(178, 86, 20), sash_hem=(240, 200, 80),
                   beads=(108, 54, 32), gold=(236, 186, 72), gold_dk=(176, 124, 36), beard=True, bun=True, tilak="3"),
    "yama": dict(kid=False, broad=True, skin=(72, 98, 140), dk=(50, 70, 108), lip=(70, 44, 76), hair=(16, 14, 22), brow=(16, 14, 22),
                 dhoti=(158, 24, 38), dhoti_dk=(112, 14, 28), hem=(236, 184, 70), sash=(34, 24, 38), sash_dk=(18, 12, 22), sash_hem=(236, 184, 70),
                 beads=(236, 184, 70), gold=(238, 188, 72), gold_dk=(176, 122, 36), gem=(214, 30, 44), gem2=(30, 150, 90),
                 crown=True, mustache=True, tilak="flame", iris=(150, 20, 20)),
}

PROP = {
    True: dict(head=0.19, hw=0.072, sh=0.77, chest=0.69, waist=0.53, hip=0.47, knee=0.25, sw=0.112, ww=0.08, hpw=0.09, ua=0.16, fa=0.145, arm_w=0.042, hand=0.07),
    False: dict(head=0.145, hw=0.055, sh=0.82, chest=0.72, waist=0.56, hip=0.5, knee=0.27, sw=0.13, ww=0.085, hpw=0.095, ua=0.19, fa=0.165, arm_w=0.045, hand=0.068),
}

R = (0.13, -0.08, "relax", None)
M = (0.12, 0.02, "fist", None)      # hand gripping the mace by the hip
POSES = {   # side 1 = viewer's right, -1 = viewer's left: (shoulder angle, elbow bend, hand, hand angle) — angles from straight down, + = outward
    "rest": {1: R, -1: R},
    "hips": {1: (0.75, -2.1, "fist", None), -1: (0.75, -2.1, "fist", None)},
    "ask": {1: (0.42, 1.0, "open", None), -1: R},
    "askL": {-1: (0.42, 1.0, "open", None), 1: R},
    "offer": {1: (0.55, 0.8, "open", None), -1: M},
    "point": {1: (1.5, 0.05, "point", None), -1: (0.2, -0.1, "fist", None)},
    "stop": {1: (0.3, 2.55, "open", math.pi), -1: R},
    "bless": {1: (0.35, 2.3, "open", math.pi), -1: M},
    "mace": {1: R, -1: M},
    "stopM": {1: (0.3, 2.55, "open", math.pi), -1: M},
    "raise": {1: (0.15, 2.95, "open", math.pi), -1: M},
    "heart": {1: R, -1: (0.25, -2.45, "open", None)},
    "knees": {1: (0.28, 0.5, "relax", None), -1: (0.28, 0.5, "relax", None)},
    "dhyana": {1: (0.15, -0.9, "open", None), -1: (0.15, -0.9, "open", None)},
    "pour": {1: (0.55, 0.95, "fist", None), -1: (0.28, 0.5, "relax", None)},
    "shrug": {1: (0.6, 1.5, "open", None), -1: (0.6, 1.5, "open", None)},
}


def arms_of(p):
    return POSES[p] if isinstance(p, str) else p


def blend_arms(p1, p2, u):
    a, b = arms_of(p1), arms_of(p2); u = clamp(u)
    out = {}
    for sg in (1, -1):
        a1, e1, h1, ha1 = a[sg]; a2, e2, h2, ha2 = b[sg]
        ha = None if ha1 is None and ha2 is None else lerp(ha1 if ha1 is not None else a1 + e1, ha2 if ha2 is not None else a2 + e2, u)
        out[sg] = (lerp(a1, a2, u), lerp(e1, e2, u), h2 if u > 0.5 else h1, ha)
    return out


def palette(sp, tint):
    if not tint: return sp
    tc, amt = tint
    return {k: (mix(v, tc, amt) if isinstance(v, tuple) and len(v) == 3 else v) for k, v in sp.items()}


def _hand(pen, wrist, ang, sg, hs, kind, sp):
    f = (sg * math.sin(ang), math.cos(ang))
    n = (-f[1], f[0])
    if abs(n[0]) < 0.3:
        if n[1] > 0: n = (-n[0], -n[1])
    elif n[0] * sg > 0: n = (-n[0], -n[1])
    def Q(a, b): return (wrist[0] + (f[0] * a + n[0] * b) * hs, wrist[1] + (f[1] * a + n[1] * b) * hs)
    sk, dk = sp["skin"], sp["dk"]
    def finger(a0, b0, a1, b1, w):
        pen.poly(capsule(Q(a0, b0), Q(a1, b1), w * hs * 1.25, w * hs * 1.15), dk)
        pen.poly(capsule(Q(a0, b0), Q(a1, b1), w * hs, w * hs * 0.9), sk)
    if kind == "open":
        for k, (b0, L) in enumerate([(-0.3, 0.42), (-0.1, 0.52), (0.1, 0.55), (0.28, 0.47)]):
            finger(0.5, b0, 0.5 + L, b0 * 1.45, 0.1)
        pen.poly([Q(a, b) for a, b in catmull([(0, -0.36), (0.55, -0.42), (0.62, 0.0), (0.55, 0.4), (0, 0.34)], True, 4)], sk)
        finger(0.12, 0.32, 0.45, 0.72, 0.12)
        pen.line([Q(0.15, -0.1), Q(0.42, 0.15)], dk, 0.025 * hs, 150)
    elif kind in ("fist", "point"):
        pen.poly([Q(a, b) for a, b in oval(0.34, 0.0, 0.38, 0.38, 20)], dk)
        pen.poly([Q(a, b) for a, b in oval(0.34, 0.0, 0.34, 0.34, 20)], sk)
        if kind == "point": finger(0.5, 0.2, 1.2, 0.2, 0.1)
        for b in (-0.2, 0.0, 0.2):
            pen.line([Q(0.55, b), Q(0.66, b)], dk, 0.03 * hs, 160)
        finger(0.2, 0.32, 0.5, 0.12, 0.11)
    else:
        pen.poly([Q(a, b) for a, b in catmull([(0, -0.33), (0.45, -0.38), (0.85, -0.3), (1.0, 0.0), (0.85, 0.28), (0.45, 0.35), (0, 0.3)], True, 4)], sk)
        for b in (-0.14, 0.04, 0.2):
            pen.line([Q(0.62, b), Q(0.92, b * 0.9)], dk, 0.025 * hs, 150)
        finger(0.15, 0.3, 0.5, 0.46, 0.1)


def _arm(pen, sp, B, h, sho, sg, a, e, hand, ha, kid, front=True):
    ua, fa, aw = B["ua"] * h, B["fa"] * h, B["arm_w"] * h
    d1 = (sg * math.sin(a), math.cos(a)); el = (sho[0] + d1[0] * ua, sho[1] + d1[1] * ua)
    a2 = a + e; d2 = (sg * math.sin(a2), math.cos(a2)); wr = (el[0] + d2[0] * fa, el[1] + d2[1] * fa)
    sk, dk, gold = sp["skin"], sp["dk"], sp["gold"]
    pen.poly(capsule(sho, el, aw * 0.55, aw * 0.44), sk)
    pen.poly(capsule(el, wr, aw * 0.44, aw * 0.33), sk)
    for p0, p1, w0 in ((sho, el, aw * 0.55), (el, wr, aw * 0.44)):   # shade the side away from the light
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L, dx / L
        if nx > 0: nx, ny = -nx, -ny
        o = w0 * 0.45
        pen.poly(capsule((p0[0] + nx * o, p0[1] + ny * o), (p1[0] + nx * o, p1[1] + ny * o), w0 * 0.42, w0 * 0.34), dk, 150)
    def band(p0, p1, u, w, col, th):
        cx, cy = lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u)
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L * w, dx / L * w; tx, ty = dx / L * th, dy / L * th
        pen.poly([(cx - nx - tx, cy - ny - ty), (cx + nx - tx, cy + ny - ty), (cx + nx + tx, cy + ny + ty), (cx - nx + tx, cy - ny + ty)], col)
    if not kid or sp.get("crown"):
        band(sho, el, 0.32, aw * 0.56, gold, aw * 0.16)
        band(sho, el, 0.32, aw * 0.56, sp["gold_dk"], aw * 0.04)
    band(el, wr, 0.86, aw * 0.4, gold if not kid else sp["beads"], aw * 0.12)
    _hand(pen, wr, a2 if ha is None else ha, sg, B["hand"] * h, hand, sp)
    return wr


def _eye(pen, L, side, ex, ey, look, blink, expr, sp, kid):
    """Almond eye in pixel units around L(0,0); side=-1 viewer-left eye. +x of eye space = outer corner."""
    def E(xe, ye): return L(side * xe * ex, ye * ey)
    lid = {"angry": (-0.15, -0.8), "weary": (-0.25, -0.25), "stern": (-0.55, -0.8)}.get(expr)
    if blink > 0.75 or expr == "serene":
        pen.line([E(-1.0, 0.1), E(-0.4, 0.45), E(0.4, 0.45), E(1.05, 0.05)], (40, 22, 18), ey * 0.28)
        return
    sc = 1.25 if expr == "surprised" else 1.0
    open_ = (1 - blink) * sc
    shape = catmull([(-1.0, 0.05), (-0.55, -0.85 * open_), (0.15, -1.0 * open_), (0.7, -0.78 * open_), (1.0, -0.15), (0.7, 0.62 * open_), (0.0, 0.85 * open_), (-0.6, 0.55 * open_)], True, 5)
    pen.poly([E(*p) for p in shape], (250, 244, 234))
    ri = ey * (0.72 if expr == "surprised" else 0.9) * (1.0 if not kid else 1.05)
    ix, iy = L(side * 0 + look[0] * ex * 0.38, look[1] * ey * 0.3)
    iris = sp.get("iris", (74, 44, 26))
    pen.oval(ix, iy, ri * min(1, open_ * 1.05), ri * min(1, open_ * 1.05), iris)
    pen.oval(ix, iy, ri * 0.52 * open_, ri * 0.52 * open_, (12, 8, 8))
    pen.oval(ix - ri * 0.32, iy - ri * 0.36, ri * 0.24, ri * 0.24, (255, 255, 255), 230)
    if lid:
        li, lo = lid
        pen.poly([E(-1.25, -1.7), E(1.3, -1.7), E(1.3, lo), E(-1.25, li)], sp["skin"])
        pen.line([E(-1.05, li + 0.05), E(1.1, lo + 0.05)], (34, 20, 16), ey * 0.24)
    else:
        top = catmull([(-1.0, 0.05), (-0.55, -0.85 * open_), (0.15, -1.0 * open_), (0.7, -0.78 * open_), (1.0, -0.15)], False, 5)
        pen.line([E(*p) for p in top] + [E(1.25, -0.42)], (34, 20, 16), ey * 0.26)


def _head(c, pen, sp, kid, hc, hw, hh, talk, look, expr, blink, tilt, turn, t, seed, back):
    ca, sa = math.cos(tilt), math.sin(tilt)
    piv = (hc[0], hc[1] + hh)
    def L(px, py):   # pixel offsets from the head centre, rotated about the neck
        x, y = px, py - hh
        return (piv[0] + x * ca - y * sa, piv[1] + x * sa + y * ca)
    def U(u, v): return L(u * hw, v * hh)
    def UP(pts): return [U(u, v) for u, v in pts]
    sk, dk = sp["skin"], sp["dk"]
    # ears
    for sg in (-1, 1):
        pen.poly(UP(oval(sg * 0.98, 0.08, 0.2, 0.3, 16)), dk)
        pen.poly(UP(oval(sg * 0.95, 0.06, 0.15, 0.24, 16)), sk)
    if kid:
        face = [(0, -1.0), (0.78, -0.82), (1.0, -0.25), (0.95, 0.3), (0.72, 0.74), (0.35, 0.97), (0, 1.02), (-0.35, 0.97), (-0.72, 0.74), (-0.95, 0.3), (-1.0, -0.25), (-0.78, -0.82)]
    else:
        face = [(0, -1.0), (0.8, -0.86), (1.0, -0.3), (0.97, 0.25), (0.8, 0.62), (0.45, 0.92), (0, 1.0), (-0.45, 0.92), (-0.8, 0.62), (-0.97, 0.25), (-1.0, -0.3), (-0.8, -0.86)]
    fp = catmull(face, True, 5)
    pen.poly(UP(fp), sk)
    if back:
        pen.poly(UP(fp), sp.get("scalp", sp["hair"]))
    else:
        left = [p for p in fp if p[0] <= 0.02]
        left.sort(key=lambda p: p[1])
        pen.poly(UP(crescent(left, 0.2)), dk, 120)
    # hair / scalp
    if kid:
        if not back:
            cap = catmull([(-0.99, -0.3), (-0.8, -0.84), (0, -1.03), (0.8, -0.84), (0.99, -0.3), (0.75, -0.48), (0.38, -0.6), (0, -0.63), (-0.38, -0.6), (-0.75, -0.48)], True, 4)
            pen.poly(UP(cap), sp["scalp"], 150)
        sway = 0.12 * math.sin(t * 2.2 + seed)
        pen.poly(UP(catmull([(-0.14, -0.92), (0.14, -0.94), (0.3 + sway, -1.3), (0.5 + sway * 1.5, -1.6), (0.24 + sway, -1.38)], True, 4)), sp["hair"])
    elif sp.get("bun"):
        cap = catmull([(-1.02, -0.1), (-0.85, -0.86), (0, -1.06), (0.85, -0.86), (1.02, -0.1), (0.85, -0.42), (0.45, -0.66), (0, -0.7), (-0.45, -0.66), (-0.85, -0.42)], True, 4)
        pen.poly(UP(cap), sp["hair"]); pen.poly(UP(crescent([(-1.0, -0.1), (-0.85, -0.86), (0, -1.06)], 0.12)), sp["hair_dk"], 160)
        pen.poly(UP(oval(0, -1.22, 0.46, 0.32, 24)), sp["hair"])
        pen.poly(UP(oval(-0.1, -1.24, 0.3, 0.2, 20)), sp["hair_dk"], 120)
        for k in range(9):
            a = math.pi + math.pi * k / 8
            pen.oval(*U(0.46 * math.cos(a) * 0.95, -1.05 + 0.1 * math.sin(a)), hw * 0.06, hw * 0.06, sp["beads"])
    elif sp.get("crown"):
        pen.poly(UP(catmull([(-1.02, -0.2), (-0.85, -0.8), (0, -0.95), (0.85, -0.8), (1.02, -0.2), (0.8, -0.5), (0, -0.62), (-0.8, -0.5)], True, 4)), sp["hair"])
    if not back:
        tx = turn * 0.12
        if kid:
            for sg in (-1, 1):
                pen.poly(UP(oval(sg * 0.56 + tx, 0.38, 0.2, 0.12, 16)), (236, 112, 92), 50)
        ex, ey = hw * (0.23 if kid else 0.18), hw * (0.23 if kid else 0.18) * 0.62
        ev = 0.12 if kid else 0.06
        for sg in (-1, 1):
            far = (sg * turn) < 0
            exs = ex * (1 - 0.18 * abs(turn) if far else 1)
            ecx = (sg * 0.4 + tx) * hw
            Le = lambda px, py, ecx=ecx: L(ecx + px, ev * hh + py)
            _eye(pen, Le, sg, exs, ey, (look[0] + turn * 0.5, look[1]), blink, expr, sp, kid)
            # brow
            base = -1.95 if kid else -1.7
            bi, bo = {"angry": (-0.9, -2.3), "surprised": (-2.9, -2.6), "weary": (-2.5, -1.6), "stern": (-1.3, -2.0)}.get(expr, (base, base - 0.15))
            bp = [(-0.95, bi), (0.15, (bi + bo) / 2 - 0.35), (1.18, bo)]
            th = ey * (0.42 if not sp.get("beard") else 0.5)
            top = [(x, y - th / ey * (0.9 - 0.5 * (x + 1) / 2.2)) for x, y in bp]
            pen.poly([Le(sg * x * ex, y * ey) for x, y in catmull(bp, False, 4) + list(reversed(catmull(top, False, 4)))], sp["brow"])
        nx = turn * 0.2
        ns = 0.8 if kid else 1.0
        pen.poly(UP([(0.06 * ns + nx, -0.12), (0.13 * ns + nx, 0.14 * ns + 0.05), (0.17 * ns + nx, 0.27), (0.0 + nx, 0.33), (-0.15 * ns + nx, 0.28)]), dk, 140)
        for sg in (-1, 1): pen.oval(*U(sg * 0.08 * ns + nx, 0.29), hw * 0.04, hh * 0.025, (90, 40, 30), 150)
        mv = 0.6 if kid else (0.72 if sp.get("beard") else 0.6)
        if sp.get("beard"):
            beard = catmull([(-0.97, 0.0), (-0.9, 0.6), (-0.62, 1.2), (-0.3, 1.7), (0, 1.9), (0.3, 1.7), (0.62, 1.2), (0.9, 0.6), (0.97, 0.0), (0.72, 0.36), (0.4, 0.48), (0, 0.46), (-0.4, 0.48), (-0.72, 0.36)], True, 5)
            pen.poly(UP(beard), sp["hair"])
            for k in range(7):
                u = -0.6 + k * 0.2
                pen.line(UP([(u, 0.7), (u * 0.8, 1.2), (u * 0.5, 1.6)]), sp["hair_dk"], hw * 0.025, 140)
        mw = hw * (0.24 if kid else 0.28)
        mx, my = U(nx * 0.7, mv)
        def M(px, py): return L(nx * 0.7 * hw + px, mv * hh + py)
        shout = expr == "angry"
        if talk > 0.06 or shout:
            k = talk if not shout else max(0.6, talk)
            mww = mw * (1.25 if shout else 1.0)
            mh = mw * (0.15 + 0.8 * k)
            pen.poly([M(*p) for p in catmull([(-mww, 0), (-0.5 * mww, -0.22 * mh), (0.5 * mww, -0.22 * mh), (mww, 0), (0.55 * mww, mh), (-0.55 * mww, mh)], True, 4)], (86, 24, 28))
            if mh > mw * 0.35:
                pen.poly([M(*p) for p in [(-0.62 * mww, -0.12 * mh), (0.62 * mww, -0.12 * mh), (0.55 * mww, 0.12 * mh), (-0.55 * mww, 0.12 * mh)]], (245, 240, 230))
            pen.oval(*M(0, 0.68 * mh), 0.42 * mww, 0.22 * mh, (196, 92, 92))
        else:
            curve = {"smile": 0.22, "serene": 0.16, "angry": -0.15, "stern": -0.06, "surprised": 0.0, "weary": -0.08}.get(expr, 0.07)
            pen.line([M(-0.8 * mw, 0), M(0, curve * mw), M(0.8 * mw, 0)], sp["lip"], mw * 0.14)
            pen.oval(*M(0, 0.32 * mw), 0.32 * mw, 0.08 * mw, dk, 90)
        if sp.get("mustache"):
            pen.poly(UP(catmull([(-0.72, 0.46), (-0.4, 0.42), (0, 0.47), (0.4, 0.42), (0.72, 0.46), (0.85, 0.32), (0.62, 0.56), (0.2, 0.55), (0, 0.52), (-0.2, 0.55), (-0.62, 0.56), (-0.85, 0.32)], True, 4)), sp["hair"])
        elif sp.get("beard"):
            pen.poly(UP(catmull([(-0.55, 0.62), (-0.2, 0.47), (0, 0.52), (0.2, 0.47), (0.55, 0.62), (0.25, 0.6), (0, 0.57), (-0.25, 0.6)], True, 4)), sp["hair"])
        tl = sp.get("tilak")
        if tl == "u":
            pen.poly(UP([(-0.08, -0.66), (0.08, -0.66), (0.05, -0.38), (-0.05, -0.38)]), (240, 236, 226))
            pen.oval(*U(0, -0.36), hw * 0.06, hw * 0.06, (214, 40, 36))
        elif tl == "3":
            for k in range(3):
                v = -0.72 + k * 0.1
                pen.line(UP([(-0.5, v + 0.02), (0, v - 0.02), (0.5, v + 0.02)]), (246, 244, 236), hh * 0.035)
            pen.oval(*U(0, -0.42), hw * 0.07, hw * 0.07, (214, 40, 36))
        elif tl == "flame":
            pen.poly(UP(catmull([(0, -0.82), (0.1, -0.55), (0, -0.36), (-0.1, -0.55)], True, 4)), (226, 40, 40))
    if sp.get("crown"):
        gold, gd = sp["gold"], sp["gold_dk"]
        for sg in (-1, 1):
            pen.poly(UP([(sg * 0.95, -0.62), (sg * 1.5, -1.38), (sg * 1.25, -1.2), (sg * 1.12, -0.6)]), gold)
        muk = [(-0.9, -0.78), (-0.84, -1.35), (-0.56, -1.86), (-0.26, -2.26), (0, -2.72), (0.26, -2.26), (0.56, -1.86), (0.84, -1.35), (0.9, -0.78)]
        pen.poly(UP(muk), gold)
        pen.poly(UP(muk[:5] + [(0, -0.78)]), gd, 90)
        for v, wdt in ((-1.25, 0.86), (-1.68, 0.66), (-2.08, 0.44)):
            pen.line(UP([(-wdt, v), (0, v + 0.1), (wdt, v)]), gd, hh * 0.045)
        pen.poly(UP(catmull([(-1.06, -0.52), (-0.95, -0.86), (0, -1.0), (0.95, -0.86), (1.06, -0.52), (0, -0.66)], True, 4)), gold)
        for u in (-0.62, 0.62):
            pen.oval(*U(u, -0.72), hw * 0.08, hh * 0.06, sp["gem2"])
        pen.poly(UP(oval(0, -1.42, 0.2, 0.22, 20)), sp["gem"])
        pen.oval(*U(-0.06, -1.48), hw * 0.06, hw * 0.06, (255, 220, 220), 220)
        pen.oval(*U(0, -0.76), hw * 0.1, hh * 0.07, sp["gem"])
        pen.poly(UP(oval(0, -2.8, 0.1, 0.1, 12)), gold)
    if not back:   # earrings
        for sg in (-1, 1):
            ex_, ey_ = U(sg * 1.0, 0.42)
            if kid: pen.oval(ex_, ey_, hw * 0.06, hw * 0.06, sp["gold"])
            else:
                pen.ring(ex_, ey_ + hw * 0.12, hw * 0.16, sp["gold"], hw * 0.06)
    return {"L": L, "U": U, "eyes": [U(-0.4, 0.06), U(0.4, 0.06)]}


def puppet(c, who, x, feet, h, pose="rest", arms=None, talk=0.0, look=(0.0, 0.0), expr="calm", t=0.0, seed=0,
           back=False, tilt=0.0, turn=0.0, tint=None, sit=False, walk=None, blink=None, shadow=True, halo=0.0, mace=None, sash_wave=0.0):
    sp = palette(SPEC[who], tint)
    kid = sp["kid"]; B = dict(PROP[kid])
    if sp.get("broad"): B.update(sw=0.15, ww=0.095, hpw=0.105, arm_w=0.05)
    pen = Pen(c)
    dy = (B["hip"] - 0.13) if sit else 0.0
    bob = 0.012 * abs(math.sin(walk)) if walk is not None else 0.0
    br = 0.003 * math.sin(t * 1.7 + seed)
    def G(fx, fy): return (x + fx * h, feet - (fy + bob) * h)
    def P(fx, fy, up=0.0): return (x + fx * h, feet - (fy - dy + bob + up) * h)
    sw, ww, hpw = B["sw"], B["ww"], B["hpw"]
    sh, chst, wa, hp = B["sh"], B["chest"], B["waist"], B["hip"]
    if shadow: pen.oval(x, feet + 0.004 * h, 0.17 * h, 0.022 * h, (0, 0, 0), 70)
    hh = B["head"] / 2 * h; hw = B["hw"] * h
    hc = P(0, 1 - B["head"] / 2, br * 1.5)
    if halo > 0:
        glow(c, hc[0], hc[1] - hh * 0.3, hh * 4.2, (255, 190, 90) if who != "yama" else (210, 40, 40), 0.55 * halo)
        pen = Pen(c)
        pen.ring(hc[0], hc[1] - hh * 0.3, hh * 2.1, sp["gold"], hh * 0.06, 200 * halo)
    if sp.get("crown"):   # long hair behind the shoulders
        pen.poly([(hc[0] + u * hw, hc[1] + v * hh) for u, v in catmull([(-1.0, -0.7), (-1.15, 0.4), (-1.5, 1.6), (-2.3, 2.9), (-1.5, 3.1), (-0.6, 2.2), (0.6, 2.2), (1.5, 3.1), (2.3, 2.9), (1.5, 1.6), (1.15, 0.4), (1.0, -0.7), (0, -1.05)], True, 4)], sp["hair"])
    # legs + dhoti
    k2 = B["knee"] - (0.1 if kid else 0.12)
    if not sit:
        for sg in (-1, 1):
            lift = max(0.0, math.sin(walk + (0 if sg > 0 else math.pi))) * 0.05 if walk is not None else 0.0
            a, b = G(sg * 0.045, k2 + 0.03), G(sg * 0.05, 0.03 + lift)
            pen.poly(capsule(a, b, 0.024 * h, 0.017 * h), sp["skin"])
            pen.poly(capsule((a[0] - 0.008 * h, a[1]), (b[0] - 0.006 * h, b[1]), 0.012 * h, 0.009 * h), sp["dk"], 120)
            pen.oval(*G(sg * 0.065, 0.014 + lift), 0.04 * h, 0.015 * h, sp["skin"])
            if sp.get("crown"): pen.poly(capsule(G(sg * 0.05 - 0.012, 0.05 + lift), G(sg * 0.05 + 0.012, 0.05 + lift), 0.008 * h, 0.008 * h), sp["gold"])
        sway = 0.01 * math.sin(walk) if walk is not None else 0.0
        dh = catmull([(-ww * 1.07, wa), (-hpw * 1.1, hp + 0.01), (-hpw * 1.2 - sway, B["knee"] + 0.04), (-hpw * 1.12 - sway, k2), (-0.02, k2 + 0.015),
                      (0.02, k2 + 0.015), (hpw * 1.12 + sway, k2), (hpw * 1.2 + sway, B["knee"] + 0.04), (hpw * 1.1, hp + 0.01), (ww * 1.07, wa)], True, 4)
        pen.poly([G(*p) for p in dh], sp["dhoti"])
        pen.poly([G(*p) for p in crescent([(-ww * 1.07, wa), (-hpw * 1.1, hp + 0.01), (-hpw * 1.2, B["knee"] + 0.04), (-hpw * 1.12, k2)], 0.03)], sp["dhoti_dk"], 140)
        if not back:
            pen.poly([G(-0.028, wa - 0.01), G(0.028, wa - 0.01), G(0.05, k2 + 0.02), G(-0.05, k2 + 0.02)], sp["dhoti_dk"], 170)
            for sg in (-1, 1):
                pen.line([G(sg * hpw * 0.95, hp), G(sg * 0.05, B["knee"]), G(sg * 0.06, k2 + 0.04)], sp["dhoti_dk"], 0.006 * h, 150)
        for sg in (-1, 1):
            pen.line([G(sg * hpw * 1.12, k2 + 0.006), G(sg * 0.02, k2 + 0.02)], sp["hem"], 0.016 * h)
        if sp.get("crown") and not back:   # front panel (patka)
            pen.poly([G(-0.035, wa - 0.02), G(0.035, wa - 0.02), G(0.045, B["knee"] - 0.02), G(-0.045, B["knee"] - 0.02)], sp["gold"])
            pen.poly([G(-0.025, wa - 0.03), G(0.025, wa - 0.03), G(0.033, B["knee"] - 0.005), G(-0.033, B["knee"] - 0.005)], sp["dhoti_dk"])
    # torso
    T = [(-0.3 * sw, sh + 0.012), (-0.75 * sw, sh + 0.004), (-sw, sh - 0.03), (-0.9 * sw, sh - 0.11), (-0.82 * sw, chst - 0.035), (-ww, wa), (-hpw, hp),
         (hpw, hp), (ww, wa), (0.82 * sw, chst - 0.035), (0.9 * sw, sh - 0.11), (sw, sh - 0.03), (0.75 * sw, sh + 0.004), (0.3 * sw, sh + 0.012)]
    tor = catmull(T, True, 5)
    pen.poly([P(*p, br) for p in tor], sp["skin"])
    left = catmull(T[:7], False, 5)
    pen.poly([P(*p, br) for p in crescent(left, 0.035 if not kid else 0.03)], sp["dk"], 120)
    if not back:
        if not kid:
            for sg in (-1, 1):
                pen.line([P(*p, br) for p in catmull([(sg * 0.72 * sw, chst + 0.015), (sg * 0.4 * sw, chst - 0.025), (sg * 0.06 * sw, chst - 0.005)], False, 4)], sp["dk"], 0.006 * h, 130)
            pen.line([P(0, chst - 0.04, br), P(0, wa + 0.04, br)], sp["dk"], 0.004 * h, 70)
        pen.oval(*P(0, wa + 0.03, br), 0.007 * h, 0.009 * h, sp["dk"], 200)
    # belt
    belt = [(-ww * 1.1, wa + 0.014), (ww * 1.1, wa + 0.014), (ww * 1.12, wa - 0.016), (-ww * 1.12, wa - 0.016)]
    pen.poly([P(*p) for p in belt], sp["gold"] if sp.get("crown") else sp["sash_dk"])
    if sp.get("crown"):
        pen.oval(*P(0, wa), 0.022 * h, 0.016 * h, sp["gem"])
    else:
        pen.oval(*P(ww * 0.7, wa), 0.016 * h, 0.014 * h, sp["sash_dk"])
        pen.poly([P(ww * 0.65, wa - 0.005), P(ww * 0.85, wa - 0.005), P(ww * 0.95 + sash_wave * 0.02, wa - 0.08), P(ww * 0.75 + sash_wave * 0.02, wa - 0.08)], sp["sash_dk"])
    if sit: sitting_legs(c, who, x, feet, h, tint); pen = Pen(c)
    # neck
    nw = 0.55 * B["hw"]
    chin = 1 - B["head"] + 0.01
    pen.poly([P(-nw, chin, br), P(nw, chin, br), P(nw * 1.18, sh + 0.004, br), P(-nw * 1.18, sh + 0.004, br)], sp["skin"])
    pen.oval(*P(0, chin - 0.004, br), nw * h * 1.05, 0.014 * h, sp["dk"], 150)
    # sash (uttariya) across the chest
    A = (-0.68 * sw, sh - 0.01); Bp = (0.85 * ww, wa + 0.02)
    wd = 0.05 if kid else 0.058
    dx, dy_ = Bp[0] - A[0], Bp[1] - A[1]; Lg = math.hypot(dx, dy_)
    nx, ny = -dy_ / Lg * wd / 2, dx / Lg * wd / 2
    bend = (0.012, -0.02)
    sash = catmull([(A[0] - nx, A[1] - ny), ((A[0] + Bp[0]) / 2 - nx + bend[0], (A[1] + Bp[1]) / 2 - ny + bend[1]), (Bp[0] - nx, Bp[1] - ny),
                    (Bp[0] + nx, Bp[1] + ny), ((A[0] + Bp[0]) / 2 + nx + bend[0], (A[1] + Bp[1]) / 2 + ny + bend[1]), (A[0] + nx, A[1] + ny)], True, 4)
    if True:
        pen.poly([P(*p, br) for p in sash], sp["sash"])
        pen.line([P(A[0] - nx * 0.8, A[1] - ny * 0.8, br), P((A[0] + Bp[0]) / 2 - nx * 0.8 + bend[0], (A[1] + Bp[1]) / 2 - ny * 0.8 + bend[1], br), P(Bp[0] - nx * 0.8, Bp[1] - ny * 0.8, br)], sp["sash_hem"], 0.008 * h)
        pen.line([P(A[0], A[1], br), P((A[0] + Bp[0]) / 2 + bend[0], (A[1] + Bp[1]) / 2 + bend[1], br), P(*Bp, br)], sp["sash_dk"], 0.005 * h, 150)
        pen.poly([P(*p, br) for p in oval(-0.78 * sw, sh - 0.02, 0.26 * sw, 0.035, 20)], sp["sash"])
    # necklaces
    if sp.get("crown"):
        col_ = catmull([(-0.42 * sw, sh + 0.0), (-0.3 * sw, sh - 0.05), (0, sh - 0.075), (0.3 * sw, sh - 0.05), (0.42 * sw, sh), (0.3 * sw, sh - 0.025), (0, sh - 0.045), (-0.3 * sw, sh - 0.025)], True, 4)
        pen.poly([P(*p, br) for p in col_], sp["gold"])
        for k in range(7):
            u = -0.3 + k * 0.1
            pen.oval(*P(u * sw, sh - 0.055 - 0.02 * (1 - abs(u) / 0.3), br), 0.008 * h, 0.009 * h, sp["gem"] if k % 2 == 0 else sp["gem2"])
        pen.line([P(*p, br) for p in catmull([(-0.45 * sw, sh), (-0.25 * sw, sh - 0.12), (0, sh - 0.15), (0.25 * sw, sh - 0.12), (0.45 * sw, sh)], False, 5)], sp["gold"], 0.006 * h)
        pen.oval(*P(0, sh - 0.155, br), 0.014 * h, 0.018 * h, sp["gem"])
    else:
        L_ = 0.11 if kid else 0.13
        pts_ = catmull([(-0.4 * sw, sh + 0.004), (-0.28 * sw, sh - L_ * 0.7), (0, sh - L_), (0.28 * sw, sh - L_ * 0.7), (0.4 * sw, sh + 0.004)], False, 6)
        for k, p in enumerate(pts_):
            if k % 2 == 0: pen.oval(*P(*p, br), 0.0075 * h, 0.0075 * h, sp["beads"])
    # head
    if blink is None:
        ph = ((t * 0.31 + seed * 0.137) % 1.0) / 0.045
        blink = math.sin(math.pi * ph) if ph < 1 else 0.0
    tl = tilt + 0.025 * math.sin(t * 1.3 + seed) + 0.03 * talk * math.sin(t * 7 + seed)
    hd = _head(c, pen, sp, kid, hc, hw, hh, talk, look, expr, blink, tl, turn, t, seed, back)
    # arms
    ar = arms_of(arms if arms is not None else pose)
    hands = {}
    for sg in (-1, 1):
        a, e, hand, ha = ar[sg]
        if talk > 0.05 and sg == 1 and hand == "open": e += 0.15 * talk * math.sin(t * 6)
        sho = P(sg * 0.9 * sw, sh - 0.035, br)
        if mace and sg == -1:   # gada handle under the fist
            wr_est = _arm_wrist(B, h, sho, sg, a, e)
            mh = (wr_est[0] - 0.035 * h, wr_est[1] - 0.44 * h)
            pen.poly(capsule((wr_est[0] + 0.01 * h, wr_est[1] + 0.12 * h), mh, 0.011 * h, 0.011 * h), sp["gold_dk"])
            pen.poly(oval(mh[0], mh[1], 0.075 * h, 0.085 * h, 24), sp["gold"])
            pen.poly(crescent([(mh[0] - 0.075 * h, mh[1]), (mh[0] - 0.05 * h, mh[1] - 0.06 * h), (mh[0], mh[1] - 0.085 * h)], 0.025 * h), sp["gold_dk"], 120)
            for v in (-0.03, 0.0, 0.03):
                pen.line([(mh[0] - 0.072 * h, mh[1] + v * h), (mh[0] + 0.072 * h, mh[1] + v * h)], sp["gold_dk"], 0.006 * h)
            pen.poly([(mh[0] - 0.012 * h, mh[1] - 0.08 * h), (mh[0] + 0.012 * h, mh[1] - 0.08 * h), (mh[0], mh[1] - 0.13 * h)], sp["gold"])
            glow(c, mh[0], mh[1], 0.12 * h, (255, 200, 100), 0.25)
            pen = Pen(c)
        hands[sg] = _arm(pen, sp, B, h, sho, sg, a, e, hand, ha, kid)
    return {"head": hc, "hh": hh, "hw": hw, "eyes": hd["eyes"], "hands": hands, "heart": P(-0.03, chst - 0.02, br)}


def _arm_wrist(B, h, sho, sg, a, e):
    ua, fa = B["ua"] * h, B["fa"] * h
    el = (sho[0] + sg * math.sin(a) * ua, sho[1] + math.cos(a) * ua)
    return (el[0] + sg * math.sin(a + e) * fa, el[1] + math.cos(a + e) * fa)


def sitting_legs(c, who, x, feet, h, tint=None):
    """Cross-legged lap (drawn after the torso so the lap sits in front of the hips)."""
    sp = palette(SPEC[who], tint); kid = sp["kid"]
    pen = Pen(c)
    k = 0.66 if kid else 0.72
    def G(fx, fy): return (x + fx * h * k, feet - fy * h)
    lap = catmull([(-0.12, 0.2), (-0.26, 0.14), (-0.31, 0.06), (-0.25, 0.0), (0, 0.025), (0.25, 0.0), (0.31, 0.06), (0.26, 0.14), (0.12, 0.2)], True, 5)
    pen.poly([G(*p) for p in lap], sp["dhoti"])
    pen.poly([G(*p) for p in crescent([(-0.31, 0.06), (-0.25, 0.0), (0, 0.025), (0.25, 0.0), (0.31, 0.06)], 0, 0.035)], sp["dhoti_dk"], 150)
    for sg in (-1, 1):
        pen.line([G(sg * 0.24, 0.13), G(sg * 0.1, 0.08), G(sg * 0.02, 0.07)], sp["dhoti_dk"], 0.006 * h, 150)
        pen.line([G(sg * 0.3, 0.03), G(sg * 0.32, 0.09)], sp["hem"], 0.014 * h)
    for sg, fy in ((-1, 0.05), (1, 0.065)):
        fp = G(sg * 0.1, fy)
        pen.oval(fp[0], fp[1], 0.05 * h * k, 0.019 * h, sp["dk"])
        pen.oval(fp[0] + sg * 0.004 * h, fp[1] - 0.002 * h, 0.045 * h * k, 0.015 * h, mix(sp["skin"], (255, 214, 190), 0.35))
        for j in range(4): pen.oval(fp[0] - sg * (0.035 - j * 0.008) * h * k, fp[1] - 0.004 * h, 0.005 * h, 0.006 * h, sp["dk"], 160)
