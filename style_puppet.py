"""Style C: illustrated puppet animation (flat-vector Indian-mythology look) over layered, living backgrounds.
Characters are cut-out rigs from puppet.py: they blink, talk with the voice, gesture per phrase and get framed by a
speaker-following camera with parallax on the far layers.
"""
import math
from functools import lru_cache
import numpy as np
from PIL import Image
import common
from common import W, H
import puppet as P
from puppet import S, CW, CH, lerp, ease, hrand, mix, clamp, pop_in, Pen

OWN_CAMERA = True
_G = {"ctx": None, "t": 0.0, "cam": (0.0, 0.0, 1.0)}


# ---------- timing helpers ----------
def tk(who):
    return common.talk(_G["ctx"], who, _G["t"]) if _G["ctx"] else 0.0


def scene_lines(name):
    return [l for l in _G["ctx"]["tm"]["lines"] if l["scene"] == name] if _G["ctx"] else []


def cur(name, t, lead=0.12):
    """(index of the current line in this scene, the line, index of the current phrase)."""
    ls = scene_lines(name)
    li = -1
    for i, l in enumerate(ls):
        if l["start"] - lead <= t: li = i
    if li < 0: return 0, (ls[0] if ls else None), 0
    l = ls[li]
    pi = max(0, sum(1 for p in l.get("ph", [l["start"]]) if p - lead <= t) - 1)
    return li, l, pi


def since_phrase(line, k, t):
    if not line: return 99.0
    ph = line.get("ph", [line["start"]])
    return t - ph[k] if k < len(ph) else -99.0


def px(depth):
    """Parallax: far layers (depth ~0) move less than the camera."""
    return _G["cam"][0] * (1 - depth)


def blink_slow(t, seed, period=0.31):
    ph = ((t * period + seed * 0.137) % 1.0) / 0.06
    return math.sin(math.pi * ph) if ph < 1 else 0.0


# ---------- backgrounds ----------
def bg_ashram(c, t, mood=0.0, hz=1080):
    """Sunset hermitage: glowing sky, sun, drifting cloud streaks, birds, hills, huts, trees, grass."""
    calm = [(0, (84, 34, 64)), (0.3, (178, 74, 60)), (0.47, (238, 136, 72)), (0.545, (255, 198, 122)), (0.57, (255, 214, 150)), (1, (255, 214, 150))]
    angry = [(0, (30, 4, 10)), (0.3, (120, 14, 20)), (0.47, (210, 60, 30)), (0.545, (255, 130, 50)), (0.57, (255, 160, 80)), (1, (255, 160, 80))]
    stops = [(a[0], mix(a[1], b[1], mood)) for a, b in zip(calm, angry)]
    c.paste(P.sky(stops, cache=mood in (0.0, 1.0)))
    sx = 770 + px(0.05)
    P.sun(c, sx, hz - 70, 86, glow_col=(255, 150, 70) if mood < 0.5 else (255, 70, 30))
    P.rays(c, sx, hz - 70, t, (255, 220, 160) if mood < 0.5 else (255, 120, 60), 16, 16, 0.05, 2600, 0.02)
    P.clouds(c, t, 230, 820, 9, mix((255, 196, 160), (255, 120, 90), mood), 70, 9, 2, px(0.1))
    P.clouds(c, t, 330, 900, 7, mix((132, 54, 70), (60, 8, 16), mood), 90, 14, 5, px(0.15), 1.2)
    P.birds(c, t, 7, 470, 46, 1, mix((70, 28, 36), (20, 4, 8), mood), 1.0)
    P.ridge(c, hz, 190, mix((168, 92, 90), (110, 30, 34), mood), 1.3, -px(0.15), 1.0, hz + 40)
    P.ridge(c, hz + 10, 95, mix((120, 58, 60), (70, 16, 22), mood), 4.1, -px(0.3), 1.4, hz + 40)
    pen = Pen(c)
    sil = mix((92, 42, 48), (44, 8, 14), mood)
    o = px(0.35)
    P.tree(pen, 960 + o, hz + 8, 1.15, sil, "banyan")
    P.tree(pen, 70 + o, hz + 8, 1.2, sil, "palm", t)
    P.tree(pen, 1040 + o, hz + 8, 0.9, sil, "palm", t + 1)
    P.hut(pen, 190 + o, hz + 10, 130, sil, mix(sil, (0, 0, 0), 0.2))
    P.hut(pen, 330 + o, hz + 12, 100, sil, mix(sil, (0, 0, 0), 0.2))
    P.smoke(c, 190 + o, hz - 70, t * 0.6, mix((200, 170, 160), (90, 40, 40), mood), 6, 300, 60, 0.5, 50)
    P.ground(c, hz + 20, mix((172, 98, 60), (110, 34, 22), mood), mix((74, 38, 28), (30, 8, 8), mood))
    pen = Pen(c)
    for k in range(14):   # ground texture strokes
        gx = hrand(k, 31) * W + px(0.7); gy = hz + 60 + hrand(k, 32) ** 1.6 * 800
        pen.oval(gx, gy, 60 + 90 * hrand(k, 33), 5 + 4 * hrand(k, 34), mix((120, 64, 40), (60, 14, 10), mood), 90)


def fg_grass(c, t, mood=0.0, y=1920):
    P.grass(c, t, y, [20, 120, 960, 1060], mix((52, 24, 18), (24, 4, 6), mood), 150, 3)


def bg_yamlok(c, t, flash=0.0, hz=1090):
    c.paste(P.sky([(0, (16, 4, 10)), (0.38, (92, 12, 22)), (0.53, (190, 58, 30)), (0.57, (232, 112, 50)), (1, (232, 112, 50))]))
    P.glow(c, 540 + px(0.1), hz - 20, 760, (255, 90, 30), 0.55)
    P.storm(c, t, 140, 760, 11, (44, 8, 16), 215, 3, 9)
    P.storm(c, t, 300, 900, 7, (90, 16, 26), 150, 8, 15, 0.8)
    if flash > 0.02: bolt(c, t, flash)
    pen = Pen(c)
    o = px(0.2)
    for k in range(11):   # Yamlok fortress on the horizon
        x = 60 + k * 96 + o; w = 40 + 50 * hrand(k, 41); hgt = 90 + 230 * hrand(k, 42) * (1 - abs(k - 5) / 7)
        pen.poly([(x - w / 2, hz), (x - w / 2, hz - hgt), (x, hz - hgt - w * 0.9), (x + w / 2, hz - hgt), (x + w / 2, hz)], (28, 4, 10))
        for j in range(2):
            fl = 0.6 + 0.4 * math.sin(t * (3 + k) + j * 2)
            pen.oval(x, hz - hgt * (0.3 + 0.35 * j), 5, 8, (255, 140, 50), 220 * fl)
    P.ridge(c, hz + 20, 70, (40, 6, 12), 7.7, -px(0.35), 1.5, hz + 60)
    P.ground(c, hz + 40, (70, 14, 18), (14, 3, 6))
    pen = Pen(c)
    for k in range(10):
        gx = hrand(k, 51) * W + px(0.7); gy = hz + 90 + hrand(k, 52) ** 1.5 * 760
        pen.poly([(gx - 70, gy), (gx - 30, gy - 40 - 30 * hrand(k, 53)), (gx + 40, gy - 30), (gx + 80, gy)], (34, 6, 10))
    if flash > 0.02:
        c.paste(Image.new("RGB", c.size, (255, 230, 220)), (0, 0), Image.new("L", c.size, int(90 * flash)))


def bolt(c, t, k):
    seed = int(t * 3)
    x = 200 + 680 * hrand(seed, 61); y = 80
    pts = [(x, y)]
    while y < 900:
        y += 60 + 60 * hrand(len(pts), seed); x += (hrand(len(pts), seed + 1) - 0.5) * 140
        pts.append((x, y))
    P.glow(c, pts[len(pts) // 2][0], pts[len(pts) // 2][1], 420, (255, 200, 220), 0.5 * k)
    pen = Pen(c)
    pen.line(pts, (255, 220, 255), 14, 120 * k)
    pen.line(pts, (255, 255, 255), 5, 255 * k)


def flash_at(t, times, dur=0.5):
    v = 0.0
    for t0 in times:
        if 0 <= t - t0 < dur: v = max(v, (1 - (t - t0) / dur) * (0.6 + 0.4 * math.sin((t - t0) * 60)))
    return v


def bg_hall(c, t, hz=1300, dim=0.0):
    """Yamraj's court: blood-red sky, giant red moon, storm, carved pillars with torches, smoky floor."""
    c.paste(P.sky([(0, (22, 2, 8)), (0.38, (92, 8, 20)), (0.6, (170, 30, 30)), (0.68, (110, 14, 20)), (1, (30, 4, 8))]))
    mx = 540 + px(0.08)
    P.glow(c, mx, 640, 760, (220, 40, 40), 0.55)
    pen = Pen(c)
    pen.oval(mx, 640, 420, 420, (196, 44, 42))
    pen.oval(mx + 40, 610, 380, 380, (214, 62, 52), 120)
    for k in range(6):
        pen.oval(mx - 200 + 330 * hrand(k, 71), 500 + 300 * hrand(k, 72), 30 + 40 * hrand(k, 73), 22 + 30 * hrand(k, 74), (170, 32, 34), 160)
    P.storm(c, t, 120, 560, 9, (40, 6, 14), 210, 13, 11)
    P.ridge(c, hz - 120, 110, (54, 8, 16), 2.2, -px(0.3), 1.3, hz + 20)
    P.ground(c, hz, (88, 14, 20), (12, 2, 4))
    pen = Pen(c)
    for k in range(7):   # floor tiles in perspective
        yy = hz + (H - hz) * (k / 7) ** 1.7
        pen.line([(0, yy), (W, yy)], (120, 24, 28), 2, 120)
    for k in range(-6, 7):
        pen.line([(540 + k * 40 + px(0.6), hz), (540 + k * 360 + px(0.6), H)], (120, 24, 28), 2, 90)
    P.glow(c, 540, hz + 80, 500, (255, 80, 40), 0.25)
    o = px(0.9)
    for sg in (-1, 1):   # carved foreground pillars
        x0 = 540 + sg * 500 + o
        pen = Pen(c)
        pen.poly([(x0 - 85, H), (x0 - 75, 0), (x0 + 75, 0), (x0 + 85, H)], (52, 12, 18))
        pen.poly([(x0 + 20 * sg, H), (x0 + 20 * sg, 0), (x0 + 75 * sg, 0), (x0 + 85 * sg, H)], (36, 6, 12))
        for yy in (260, 300, 1060, 1100, 1700):
            pen.poly([(x0 - 100, yy), (x0 + 100, yy), (x0 + 100, yy + 22), (x0 - 100, yy + 22)], (220, 166, 64))
        tx = x0 - sg * 110
        pen.poly([(tx - 12, 900), (tx + 12, 900), (tx + 20, 840), (tx - 20, 840)], (180, 120, 40))
        P.fire(c, tx, 840, 46, t + sg, 1.0, altar=False)
    P.smoke(c, 300, hz + 200, t, (120, 40, 50), 8, 500, 200, 1.3, 60)
    P.smoke(c, 780, hz + 220, t + 3, (120, 40, 50), 8, 500, -160, 1.3, 60)
    if dim > 0: c.paste(Image.new("RGB", c.size, (8, 0, 4)), (0, 0), Image.new("L", c.size, int(170 * dim)))


def bg_night(c, t, hz=1090):
    c.paste(P.sky([(0, (8, 6, 30)), (0.33, (28, 18, 70)), (0.52, (78, 40, 110)), (0.57, (150, 60, 96)), (1, (150, 60, 96))]))
    P.glow(c, 280 + px(0.05), 420, 520, (130, 50, 180), 0.35)
    P.glow(c, 820 + px(0.05), 640, 460, (40, 120, 180), 0.3)
    P.glow(c, 600 + px(0.05), 260, 320, (210, 80, 150), 0.22)
    pen = Pen(c)
    for i in range(260):   # milky way band
        u = hrand(i, 81); v = (hrand(i, 82) - 0.5) * (0.25 + 0.15 * math.sin(u * 7))
        x = lerp(-50, W + 50, u) + px(0.05); y = lerp(900, 120, u) + v * 500
        r = 0.8 + 1.2 * hrand(i, 83) ** 3
        pen.oval(x, y, r, r, (255, 245, 255), 90 + 120 * hrand(i, 84) * (0.6 + 0.4 * math.sin(t * 3 + i)))
    P.stars(c, t, 130, 4, 0, 1000)
    P.shooting_star(c, t, 2.6, 5)
    P.ridge(c, hz, 210, (44, 26, 76), 3.3, -px(0.12), 0.9, hz + 40)
    P.ridge(c, hz + 15, 110, (24, 14, 42), 6.1, -px(0.3), 1.3, hz + 40)
    P.ground(c, hz + 30, (34, 22, 52), (8, 5, 16))


# ---------- shots ----------
def yama_eyes(c, x, y, scale, amt):
    P.glow(c, x, y, 330 * scale, (150, 10, 30), 0.35 * amt)
    for sg in (-1, 1):
        ex = x + sg * 70 * scale
        P.glow(c, ex, y, 70 * scale, (255, 50, 30), min(1, amt), 1.4)
        Pen(c).oval(ex, y, 26 * scale, 9 * scale * min(1, amt), (255, 210, 160), 255 * min(1, amt))


def sc_hook(c, lt, dur, t):
    li, line, pi = cur("hook", t)
    l0 = scene_lines("hook")[0] if scene_lines("hook") else None
    fl = flash_at(t, [l0["start"] if l0 else 0.3, 3.0])
    if li == 0:
        bg_yamlok(c, t, fl)
        lm = P.puppet(c, "yama", 540, 2840, 2300, pose="mace", mace=True, tint=((60, 6, 16), 0.38), expr="stern", look=(0, 0.6), t=t, seed=2, halo=0.7)
        for e in lm["eyes"]: P.glow(c, e[0], e[1], 70, (255, 40, 30), 0.75)
        pen = Pen(c)
        for k in range(6):   # fog hiding his legs
            fx = (k * 230 + t * 30) % (W + 600) - 300
            pen.oval(fx, 1180 + 30 * math.sin(t + k), 380, 70, (120, 30, 40), 90)
        P.glow(c, 330, 1180, 360, (255, 120, 60), 0.35)
        P.puppet(c, "boy", 330, 2010, 960, pose="rest", back=True, tint=((30, 6, 10), 0.3), t=t, seed=7)
        P.embers(c, t, 40, 13, (255, 110, 50), 0, W, 1900, 1500, 90)
    else:
        bg_yamlok(c, t * 0.8 + 9, 0.0)
        yama_eyes(c, 540, 330, 1.5, 0.6 + 0.4 * math.sin(t * 2))
        P.glow(c, 540, 820, 520, (255, 150, 90), 0.35)
        P.puppet(c, "boy", 540, 2120, 1500, pose="rest", look=(0, 0), t=t, seed=5, expr="calm")
        s1 = since_phrase(line, 1, t)
        if s1 > -50:
            u = pop_in(s1 / 0.35)
            pen = Pen(c)
            pen.oval(830, 560, 120 * u, 120 * u, (255, 196, 46))
            pen.ring(830, 560, 135 * u, (255, 236, 160), 6, 200)
            if u > 0.3:
                P.big_text(c, "१०", 470, 130 * u, (60, 20, 0), 1.0, (255, 236, 160), x=830)
        P.embers(c, t, 30, 17, (255, 140, 60), 0, W, 1900, 1400, 80)


def sc_rewind(c, lt, dur, t):
    l0 = scene_lines("hook")
    tt = (l0[0]["start"] + 2.0 if l0 else 2.0) - lt * 5
    bg_yamlok(c, tt, 0.0)
    P.puppet(c, "yama", 540, 2840, 2300, pose="mace", mace=True, tint=((60, 6, 16), 0.38), expr="stern", look=(0, 0.6), t=tt, seed=2, halo=0.7)
    P.puppet(c, "boy", 330, 2010, 960, pose="rest", back=True, tint=((30, 6, 10), 0.3), t=tt, seed=7)
    a = np.array(c)
    fr = int(t * 12)
    for k in range(9):
        y0 = int(hrand(k, fr) * CH); hg = int(S * (20 + 90 * hrand(k, 5)))
        a[y0:y0 + hg] = np.roll(a[y0:y0 + hg], int(S * (-120 + 240 * hrand(k, fr + 3))), axis=1)
    a[..., 0] = np.roll(a[..., 0], S * 10, axis=1); a[..., 2] = np.roll(a[..., 2], -S * 10, axis=1)
    a[::S * 4] = (a[::S * 4] * 0.55).astype(np.uint8)
    a = np.clip(a.astype(np.float32) * 0.75 + np.array([10, 40, 60]) * 0.25 + 20, 0, 255).astype(np.uint8)
    c.paste(Image.fromarray(a, "RGB"))
    pen = Pen(c)
    for k in range(2):
        x0 = 120 + k * 60
        pen.poly([(x0 + 60, 260), (x0 + 60, 340), (x0, 300)], (255, 255, 255), 230)
    P.big_text(c, "कुछ दिन पहले...", 760, 96, (255, 255, 255), ease(lt / 0.3), (0, 20, 40))


def father_sitting(c, t, x, feet, h, pour=True, expr="calm", turn=0.0, look=(0.3, 0.1), talk=0.0):
    e = 0.95 + 0.25 * math.sin(t * 2.4) if pour else 0.5
    arms = {1: (0.55 + 0.08 * math.sin(t * 2.4), e, "fist", None), -1: (0.28, 0.5, "relax", None)} if pour else "knees"
    lm = P.puppet(c, "father", x, feet, h, sit=True, arms=arms, expr=expr, t=t, seed=3, turn=turn, look=look, talk=talk)
    if pour:   # ghee ladle
        hx, hy = lm["hands"][1]
        Pen(c).line([(hx - 10, hy + 6), (hx + 0.16 * h, hy - 0.02 * h)], (150, 100, 50), 0.012 * h)
        Pen(c).oval(hx + 0.17 * h, hy - 0.02 * h, 0.02 * h, 0.012 * h, (176, 124, 60))
    return lm


def sc_yajna(c, lt, dur, t):
    li, line, pi = cur("yajna", t)
    bg_ashram(c, t)
    P.smoke(c, 610, 1260, t, (210, 190, 180), 12, 900, 160, 1.0, 70)
    father_sitting(c, t, 330, 1420, 1050)
    P.fire(c, 615, 1340, 120, t)
    P.embers(c, t, 40, 3, (255, 170, 60), 500, 730, 1300, 800, 150)
    s1 = since_phrase(line, 1, t)
    walk = max(0.0, s1) if s1 > -50 else 0.0
    P.cow(c, 820 + walk * 30, 1440, 330, -1, t, walk * 5)
    P.cow(c, 1010 + walk * 26, 1380, 270, -1, t, walk * 5 + 1.3, (214, 204, 190), (168, 152, 140))
    fg_grass(c, t)


def sc_ask(c, lt, dur, t):
    li, line, pi = cur("ask", t)
    bg_ashram(c, t)
    P.smoke(c, 520, 1440, t, (210, 190, 180), 10, 900, 140, 0.8, 60)
    silent = li == 2 and pi == 0
    father_sitting(c, t, 290, 1500, 1150, pour=not silent, expr="stern" if li == 2 else "calm",
                   turn=0.35 if silent else 0.0, look=(0.6, 0.0) if silent else (0.4, 0.1))
    P.fire(c, 525, 1490, 90, t)
    g = 0.0; arms = "rest"
    if li == 1: g = ease((t - line["start"] + 0.1) / 0.35); arms = "askL"
    if li == 2 and pi >= 1:
        k = since_phrase(line, pi, t)
        g = ease(k / 0.25) * (1 - 0.3 * ease((k - 0.8) / 0.4)); arms = "askL" if pi == 1 else "shrug"
    P.puppet(c, "boy", 790, 2050, 1400, arms=P.blend_arms("rest", arms, g), talk=tk("boy"), look=(-0.6, -0.1), turn=-0.45,
             expr="calm" if li != 2 else "weary" if pi == 0 else "calm", t=t, seed=7)
    fg_grass(c, t)


def sc_anger(c, lt, dur, t):
    li, line, pi = cur("anger", t)
    mood = ease(lt / 0.4)
    bg_ashram(c, t * 1.5, mood if mood < 0.999 else 1.0)
    P.fire(c, 760, 1480, 210 * (1 + 0.15 * math.sin(t * 9)), t * 1.6, 1.3)
    P.embers(c, t, 70, 9, (255, 150, 50), 450, 1080, 1500, 1300, 260, 1.4)
    k = since_phrase(line, 0, t)
    g = pop_in(k / 0.22) if k > -50 else 0.0
    P.puppet(c, "father", 430, 2230, 1650, arms=P.blend_arms("rest", "point", g), expr="angry", talk=tk("father"), look=(0.6, 0.0), t=t, seed=3)
    fl = flash_at(t, [line["start"]] if line else [], 0.6)
    if fl > 0: c.paste(Image.new("RGB", c.size, (255, 60, 20)), (0, 0), Image.new("L", c.size, int(120 * fl)))
    fg_grass(c, t, 1.0)


def sc_journey(c, lt, dur, t):
    hz = 1090
    bg_night(c, t, hz)
    P.gate(c, 540 + px(0.2), hz + 6, 0.24, t, doors=False)
    pen = Pen(c)
    pen.poly([(540 - 14, hz + 20), (540 + 14, hz + 20), (540 + 420, H), (540 - 420, H)], (58, 38, 74))
    pen.poly([(540 - 4, hz + 20), (540 + 4, hz + 20), (540 + 80, H), (540 - 80, H)], (72, 50, 90), 120)
    P.glow(c, 540, hz, 300, (230, 50, 30), 0.45)
    pen = Pen(c)
    for k in range(18):   # rocks streaming past: the boy keeps walking
        u = ((k / 18) + lt * 0.16) % 1.0
        y = hz + 20 + (H - hz) * u ** 2.2
        half = 14 + 470 * u ** 2.2
        for sg in (-1, 1):
            x = 540 + sg * (half + 30 + 120 * hrand(k, sg + 5) * u ** 2)
            r = 4 + 34 * u ** 2
            pen.poly([(x - r, y), (x - r * 0.6, y - r * 0.8), (x + r * 0.5, y - r * 0.7), (x + r, y)], (30, 20, 44))
    u = ease(lt / max(dur, 1))
    P.puppet(c, "boy", 540 + 14 * math.sin(lt * 1.2), lerp(2000, 1360, u), lerp(980, 360, u), pose="rest", back=True, walk=t * 6.5,
             arms={1: (0.15 + 0.25 * math.sin(t * 6.5), -0.1, "relax", None), -1: (0.15 - 0.25 * math.sin(t * 6.5), -0.1, "relax", None)},
             tint=((40, 20, 60), 0.35), t=t, seed=7)
    pen = Pen(c)
    for k in range(5):
        fx = (k * 260 + t * 25) % (W + 600) - 300
        pen.oval(fx, 1150 + k * 30, 420, 50, (150, 120, 190), 50)


def sc_wait(c, lt, dur, t):
    li, line, pi = cur("wait", t)
    cyc = (lt / max(dur, 1)) * 3
    day = 0.5 - 0.5 * math.cos(2 * math.pi * cyc)
    night = [(0, (10, 8, 34)), (0.42, (40, 24, 70)), (0.6, (90, 40, 80)), (1, (90, 40, 80))]
    dayc = [(0, (70, 140, 210)), (0.42, (150, 190, 220)), (0.6, (255, 206, 150)), (1, (255, 206, 150))]
    c.paste(P.sky([(a[0], mix(a[1], b[1], day)) for a, b in zip(night, dayc)], cache=False))
    if day < 0.6: P.stars(c, t, 90, 6, 0, 1000, 1 - day / 0.6)
    ph = cyc % 1.0
    ax, ay = lerp(60, W - 60, ph), 1000 - 720 * math.sin(math.pi * ph)
    if day > 0.35:
        P.sun(c, ax, ay, 60, k=min(1, (day - 0.35) / 0.3))
    else:
        mph = (ph + 0.5) % 1.0
        mxx, myy = lerp(60, W - 60, mph), 1000 - 720 * math.sin(math.pi * mph)
        P.glow(c, mxx, myy, 200, (190, 200, 255), 0.6)
        pen = Pen(c); pen.oval(mxx, myy, 52, 52, (236, 236, 255)); pen.oval(mxx - 14, myy - 8, 10, 10, (200, 200, 226)); pen.oval(mxx + 16, myy + 14, 7, 7, (200, 200, 226))
    P.clouds(c, t * 14, 200, 800, 9, mix((80, 70, 120), (255, 255, 255), day), 110, 30, 9)
    P.ridge(c, 1250, 170, mix((40, 26, 64), (150, 130, 160), day), 2.4, -px(0.15) - lt * 15, 1.0, 1290)
    P.gate(c, 540 + px(0.4), 1250, 0.88, t, doors=True, lit=clamp(1 - day * 1.6), glow_amt=0.6 + 0.4 * (1 - day))
    P.ground(c, 1300, mix((54, 30, 50), (176, 120, 90), day), mix((16, 8, 16), (90, 56, 44), day))
    tint = ((20, 20, 70), 0.35 * (1 - day))
    droop = 0.1 * ease(lt / max(dur, 1))
    P.puppet(c, "boy", 540, 1530, 830, sit=True, pose="knees", tint=tint, expr="weary" if lt > dur * 0.3 else "calm", look=(0, 0.3 + droop * 3),
             tilt=droop * math.sin(t * 0.7), t=t, seed=4, blink=blink_slow(t, 4, 0.45))
    d = min(2, int(cyc))
    k = (cyc - d) if d < 3 else 1
    P.big_text(c, f"दिन {'१२३'[d]}", 250, 92 * (0.8 + 0.2 * pop_in(k / 0.15)), (255, 214, 120), 1.0)


def sc_yama(c, lt, dur, t):
    li, line, pi = cur("yama", t)
    ls = scene_lines("yama")
    t0 = ls[0]["start"] if ls else t - lt
    rise = ease((t - t0 + 0.2) / 1.1)
    bg_hall(c, t)
    g = ease((t - line["start"]) / 0.4) if li == 1 else 0.0
    lm = P.puppet(c, "yama", 540, 2620 + (1 - rise) * 700, 2100, arms=P.blend_arms("mace", "raise", g), mace=True,
                  expr="surprised" if li == 0 else "calm", look=(0.0, 0.7) if li == 0 else (0, 0.3), talk=tk("yama"), t=t, seed=2, halo=1.0)
    pen = Pen(c)
    for k in range(9):   # smoke burst as he rises
        a = 2 * math.pi * k / 9
        r = 200 + 400 * ease((t - t0) / 1.8)
        al = 150 * (1 - ease((t - t0) / 2.2))
        pen.oval(540 + math.cos(a) * r, 1500 + math.sin(a) * r * 0.3, 260, 120, (60, 14, 22), al)
    P.embers(c, t, 40, 21, (255, 100, 50), 0, W, 1900, 1500, 120)


def sc_question(c, lt, dur, t):
    li, line, pi = cur("question", t)
    if li == 0:
        frozen = pi == 1
        bg_hall(c, t if not frozen else line["ph"][1], dim=0.5 * ease(since_phrase(line, 1, t) / 0.6) if frozen else 0.0)
        lm = P.puppet(c, "yama", 540, 2620, 2100, pose="raise", mace=True, expr="surprised" if frozen else "calm", look=(0, 0.3), t=t if not frozen else line["ph"][1], seed=2, halo=1.0,
                      blink=0.0 if frozen else None)
        for k, (lab, ox0) in enumerate((("१", 230), ("२", 850))):
            s = since_phrase(line, 0, t) - 0.3 - 0.6 * k
            if s > 0:
                u = pop_in(s / 0.4)
                ox, oy = ox0, 600 + 14 * math.sin(t * 2 + k)
                P.glow(c, ox, oy, 160 * u, (255, 220, 140), 0.8)
                Pen(c).oval(ox, oy, 70 * u, 70 * u, (255, 236, 180))
                P.big_text(c, lab, oy - 62 * u, 90 * u, (120, 60, 0), 1.0, (255, 240, 200), x=ox)
        if frozen:
            hb = since_phrase(line, 1, t)
            P.glow(c, 540, 700, 600, (255, 255, 255), 0.25 * max(0, math.sin(hb * 6)) ** 8)
    else:
        c.paste(P.sky([(0, (4, 6, 18)), (0.5, (16, 18, 46)), (1, (6, 6, 16))]))
        P.stars(c, t, 90, 9, 0, 1900)
        Pen(c).poly([(540 - 60, 0), (540 + 60, 0), (540 + 520, 1900), (540 - 520, 1900)], (220, 230, 255), 26)
        pulse = 0.85 + 0.15 * math.sin(t * 4)
        qa = ease((t - line["start"] + 0.1) / 0.4)
        P.glow(c, 540, 560, 420 * pulse, (100, 150, 255), 0.55)
        P.big_text(c, "?", 200, 400 * pulse * (0.6 + 0.4 * pop_in(qa)), (220, 235, 255), qa, (10, 20, 60))
        P.glow(c, 540, 1000, 600, (150, 170, 255), 0.25)
        P.puppet(c, "boy", 540, 2120, 1500, pose="rest", talk=tk("boy"), look=(0, -0.1), expr="calm", t=t, seed=5)


def gold_world(c, t, line, gold=1.0, frozen=None, crumble=0.0):
    p = cur("tempt", t)[2] if line else 3
    since = lambda k: since_phrase(line, k, t) if line else 99.0
    c.paste(P.sky([(0, mix((24, 22, 30), (70, 34, 8), gold)), (0.45, mix((60, 56, 66), (190, 116, 30), gold)), (0.6, mix((110, 104, 110), (252, 204, 112), gold)),
                   (0.62, mix((90, 86, 90), (230, 170, 70), gold)), (1, mix((20, 18, 22), (90, 50, 14), gold))], cache=gold >= 0.999))
    P.rays(c, 540, 1100, t if frozen is None else frozen, mix((200, 200, 200), (255, 236, 170), gold), 22 * gold + 6, 18, 0.05, 2400, 0.03)
    pen = Pen(c)
    if p >= 2:
        u = pop_in(since(2) / 0.6) if frozen is None else 1.0
        for k, (x, w2, h2) in enumerate([(150, 150, 260), (390, 190, 380), (690, 200, 420), (940, 160, 300)]):
            hh = h2 * u * (1 - crumble)
            if hh > 4: P.palace(pen, x + px(0.3), 1190, w2, hh, mix((150, 146, 150), (244, 196, 86), gold), mix((96, 92, 96), (190, 130, 42), gold))
    P.ground(c, 1190, mix((70, 66, 70), (200, 140, 50), gold), mix((20, 18, 22), (80, 44, 10), gold))
    pen = Pen(c)
    if p >= 1:
        tt = since(1) if frozen is None else frozen
        for i in range(70):
            x = hrand(i, 11) * W
            y = -80 + (hrand(i, 12) * 600 + tt * (520 + 300 * hrand(i, 13))) % 2000
            rot = abs(math.cos((t if frozen is None else frozen) * (2 + 3 * hrand(i, 14)) + i))
            r = 16 + 16 * hrand(i, 15)
            pen.oval(x, y, r * rot + 1, r, mix((150, 150, 150), (255, 204, 64), gold))
            pen.oval(x, y, (r * rot + 1) * 0.6, r * 0.6, mix((120, 120, 120), (255, 226, 120), gold))
    if p >= 3:
        u = pop_in(since(3) / 0.5) if frozen is None else 1.0
        hx, hy, hs = 850, 800, 110 * u * (1 - crumble * 0.6)
        P.glow(c, hx, hy, 280 * u, (255, 210, 120), 0.7 * gold)
        pen = Pen(c)
        gc = mix((170, 170, 170), (255, 214, 120), gold)
        pen.poly([(hx - hs * 0.6, hy - hs), (hx + hs * 0.6, hy - hs), (hx, hy)], gc)
        pen.poly([(hx - hs * 0.6, hy + hs), (hx + hs * 0.6, hy + hs), (hx, hy)], gc)
        pen.poly([(hx - hs * 0.75, hy - hs * 1.12), (hx + hs * 0.75, hy - hs * 1.12), (hx + hs * 0.75, hy - hs * 0.98), (hx - hs * 0.75, hy - hs * 0.98)], mix((110, 80, 60), (150, 90, 30), gold))
        pen.poly([(hx - hs * 0.75, hy + hs * 1.12), (hx + hs * 0.75, hy + hs * 1.12), (hx + hs * 0.75, hy + hs * 0.98), (hx - hs * 0.75, hy + hs * 0.98)], mix((110, 80, 60), (150, 90, 30), gold))
        pen.poly([(hx - hs * 0.3, hy + hs), (hx + hs * 0.3, hy + hs), (hx, hy + hs * 0.6)], (200, 140, 50))
    P.motes(c, t, 50, (255, 230, 150), 23, alpha=170 * gold)


def sc_tempt(c, lt, dur, t):
    li, line, pi = cur("tempt", t)
    gold_world(c, t, line)
    k = since_phrase(line, pi, t)
    if pi == 0:
        arms = P.blend_arms("mace", "stopM", pop_in(k / 0.25)); expr = "stern"
    else:
        arms = P.blend_arms("offer", P.blend_arms("offer", {1: (0.75, 0.6, "open", None), -1: P.M}, 1.0), math.sin(clamp(k / 0.5) * math.pi) * 0.7); expr = "smile"
    P.puppet(c, "yama", 380, 2540, 2000, arms=arms, mace=True, expr=expr, talk=tk("yama"), look=(0.6, 0.2), turn=0.25, t=t, seed=2, halo=1.0,
             tint=((255, 200, 90), 0.12))
    if pi == 0 and 0 <= k < 0.5:
        c.paste(Image.new("RGB", c.size, (255, 30, 10)), (0, 0), Image.new("L", c.size, int(110 * (1 - k / 0.5))))


def sc_refuse(c, lt, dur, t):
    li, line, pi = cur("refuse", t)
    tl = scene_lines("tempt")
    s0 = since_phrase(line, 0, t)
    gold = 1 - 0.85 * ease(s0 / 1.0)
    crumble = ease(since_phrase(line, 1, t) / 1.2) if pi >= 1 else 0.0
    gold_world(c, t, tl[0] if tl else None, gold, frozen=(tl[0]["end"] - tl[0]["ph"][1] + 0.4) if tl else 3.0, crumble=crumble)
    if pi >= 1:
        P.glow(c, 540, 820, 560, (140, 180, 255), 0.45 * ease(since_phrase(line, 1, t) / 1.0))
    shake = 0.0
    if 0 <= s0 < 1.0: shake = 0.55 * math.sin(s0 * 16) * (1 - s0)
    if pi == 0: arms = P.blend_arms("rest", "stop", pop_in(s0 / 0.25)); expr = "stern"
    elif pi == 1: arms = P.blend_arms("stop", "rest", ease(since_phrase(line, 1, t) / 0.4)); expr = "calm"
    else: arms = P.blend_arms("rest", "heart", ease(since_phrase(line, 2, t) / 0.4)); expr = "calm"
    P.puppet(c, "boy", 540, 2120, 1500, arms=arms, talk=tk("boy"), turn=shake, expr=expr, look=(0, 0), t=t, seed=5)
    if pi >= 1: P.motes(c, t, 40, (200, 220, 255), 29, alpha=150)


def sc_atman(c, lt, dur, t):
    li, line, pi = cur("atman", t)
    c.paste(P.sky([(0, (10, 14, 50)), (0.4, (54, 36, 104)), (0.66, (170, 100, 84)), (0.72, (120, 60, 60)), (1, (30, 16, 30))]))
    P.glow(c, 600, 300, 400, (90, 60, 200), 0.3)
    P.rays(c, 540, 640, t, (255, 230, 160), 26, 20, 0.05, 2400, 0.08)
    P.mandala(c, 540, 640, t, 0.45, 6)
    P.stars(c, t, 70, 14, 0, 1000)
    P.ridge(c, 1340, 140, (60, 34, 70), 5.5, -px(0.2), 1.1, 1400)
    P.ground(c, 1380, (60, 34, 60), (16, 8, 20))
    talk = tk("yama")
    P.puppet(c, "yama", 540, 2290, 1900, pose="raise", mace=True, expr="smile" if li == 1 else "calm", talk=talk, look=(0, 0.6), t=t, seed=2, halo=1.0)
    closed = li == 1 and pi == 1
    P.glow(c, 540, 1060, 380, (255, 210, 140), 0.45)
    lm = P.puppet(c, "boy", 540, 1330, 620, sit=True, pose="dhyana", expr="serene" if closed else "calm", look=(0, -0.8), t=t, seed=4)
    hx, hy = lm["heart"]
    pulse = 0.85 + 0.15 * math.sin(t * 3)
    k = 0.5 + 0.5 * ease(since_phrase(line, 1, t) / 0.8) if li == 1 and pi == 1 else 0.5
    P.glow(c, hx, hy, 260 * pulse * (0.6 + 0.6 * k), (255, 230, 160), 0.9 * k)
    P.glow(c, hx, hy, 60 * pulse, (255, 255, 240), 1.0, 1.2)
    P.motes(c, t, 60, (255, 230, 170), 31, alpha=200)
    if li == 1:
        P.big_text(c, "न जायते म्रियते वा विपश्चित्", 390, 56, (255, 226, 150), ease((t - line["start"] - 0.4) / 0.8))


def sc_moral(c, lt, dur, t):
    li, line, pi = cur("moral", t)
    u = ease(lt / max(dur, 1))
    c.paste(P.sky([(0, mix((30, 30, 90), (70, 110, 190), u)), (0.38, mix((140, 90, 150), (200, 150, 170), u)), (0.55, mix((250, 150, 110), (255, 196, 130), u)),
                   (0.62, mix((255, 210, 150), (255, 230, 180), u)), (1, (255, 230, 180))], cache=False))
    sy = lerp(1180, 820, u)
    P.sun(c, 540, sy, 110, glow_col=(255, 170, 90))
    P.rays(c, 540, sy, t, (255, 236, 190), 24, 18, 0.05, 2600, 0.03)
    P.clouds(c, t, 300, 700, 7, (255, 230, 220), 60, 12, 31, px(0.1))
    P.birds(c, t, 6, 600, 60, 4, (60, 40, 70), 0.9)
    P.ridge(c, 1200, 220, mix((120, 90, 140), (170, 140, 170), u), 8.2, -px(0.1), 0.8, 1300)
    pen = Pen(c)
    for k in range(9):   # sea of clouds drifting below the peak
        cx = (hrand(k, 91) * (W + 800) + t * (20 + 20 * hrand(k, 92))) % (W + 800) - 400
        cy = 1250 + 260 * hrand(k, 93)
        pen.oval(cx, cy, 260 + 160 * hrand(k, 94), 70 + 40 * hrand(k, 95), mix((230, 190, 200), (255, 240, 236), u), 200)
    pen = Pen(c)
    pen.poly([(540 - 520, H), (540 - 60, 1250), (540 + 60, 1250), (540 + 520, H)], (64, 42, 66))
    pen.poly([(540, 1250), (540 + 60, 1250), (540 + 520, H), (540 + 120, H)], (94, 64, 90))
    P.glow(c, 540, 900, 400, (255, 220, 160), 0.3)
    g = ease(since_phrase(line, 1, t) / 0.5) if pi >= 1 else 0.0
    P.puppet(c, "boy", 540, 1255, 640, arms=P.blend_arms("rest", "hips", g), expr="smile", look=(0, 0), t=t, seed=6, sash_wave=math.sin(t * 3))
    P.motes(c, t, 40, (255, 240, 200), 41, alpha=150)


def sc_cta(c, lt, dur, t):
    c.paste(P.sky([(0, (24, 8, 32)), (0.5, (100, 30, 24)), (1, (40, 10, 16))]))
    P.rays(c, 540, 700, t, (255, 200, 120), 18, 16, 0.05, 2400, 0.05)
    P.mandala(c, 540, 700, t, 0.55, 8)
    P.glow(c, 540, 700, 380, (255, 170, 60), 0.55)
    P.big_text(c, "नचिकेता", 540, 150, (255, 214, 120), ease(lt / 0.5))
    a = ease((lt - 0.6) / 0.5)
    pen = Pen(c)
    bw, by = 520, 1020
    pop = 1 + 0.04 * math.sin(t * 5)
    pen.d.rounded_rectangle([S * (W / 2 - bw / 2 * pop), S * by, S * (W / 2 + bw / 2 * pop), S * (by + 130 * pop)], S * 65, fill=(255, 176, 40, int(255 * a)))
    P.big_text(c, "फ़ॉलो करें", by + 10, 70, (40, 10, 0), a, (255, 176, 40))
    f2 = common.font(int(46 * S), False); h2 = "@drip.bridge"
    pen.d.text(((CW - f2.getlength(h2)) / 2, S * (by + 160)), h2, font=f2, fill=(255, 230, 200, int(230 * a)))
    P.embers(c, t, 40, 9, (255, 190, 90), 100, 980, 1900, 1700, 120)


SCENES = {"hook": sc_hook, "rewind": sc_rewind, "yajna": sc_yajna, "ask": sc_ask, "anger": sc_anger, "journey": sc_journey, "wait": sc_wait,
          "yama": sc_yama, "question": sc_question, "tempt": sc_tempt, "refuse": sc_refuse, "atman": sc_atman, "moral": sc_moral, "cta": sc_cta}

# camera per scene: key = "L<line>P<phrase>", "L<line>", speaker or "wide" -> (x, y, zoom[, cut])
FOCUS = {
    "hook": {"L0": (540, 980, 1.0), "L1P0": (540, 900, 1.0, True), "L1P1": (600, 860, 1.12)},
    "yajna": {"L0P0": (430, 1010, 1.08), "L0P1": (720, 1080, 1.12)},
    "ask": {"L0": (600, 960, 1.12), "L1": (760, 880, 1.42), "L2P0": (320, 880, 1.5), "L2P1": (730, 900, 1.4), "L2P2": (740, 880, 1.6)},
    "anger": {"L0P0": (460, 900, 1.12), "L0P1": (440, 780, 1.38)},
    "journey": {"wide": (540, 1000, 1.0)},
    "wait": {"wide": (540, 980, 1.0)},
    "yama": {"L0": (540, 960, 1.0), "L1": (540, 780, 1.3)},
    "question": {"L0P0": (540, 900, 1.05), "L0P1": (540, 700, 1.5), "L1": (540, 880, 1.06, True)},
    "tempt": {"L0P0": (430, 820, 1.25), "L0P1": (600, 920, 1.02), "L0P2": (600, 920, 1.0), "L0P3": (660, 880, 1.1)},
    "refuse": {"L0P0": (540, 840, 1.2), "L0P1": (540, 900, 1.04), "L0P2": (540, 820, 1.25)},
    "atman": {"L0": (540, 960, 1.0), "L1P0": (540, 760, 1.2), "L1P1": (540, 980, 1.15)},
    "moral": {"L0P0": (540, 1000, 1.0), "L0P1": (540, 860, 1.18)},
    "cta": {"wide": (540, 960, 1.0)},
}


def _val(F, ev):
    if ev is None: return F.get("wide", (540, 960, 1.0))
    li, pi, who = ev
    for k in (f"L{li}P{pi}", f"L{li}", who, "wide"):
        if k and k in F: return F[k]
    return (540, 960, 1.0)


def shot(name, lt, dur, t):
    F = FOCUS.get(name, {})
    lines = scene_lines(name)
    evs = []
    for li, l in enumerate(lines):
        for pi, p in enumerate(l.get("ph", [l["start"]])):
            evs.append((p - 0.12, (li, pi, l.get("who"))))
    prev = act = None; at = 0.0
    for tm, ev in evs:
        if tm <= t: prev, act, at = act, ev, tm
    cv, pv = _val(F, act), _val(F, prev)
    u = 1.0 if (len(cv) > 3 and cv[3]) else ease((t - at) / 0.5)
    x, y, z = (lerp(a, b, u) for a, b in zip(pv[:3], cv[:3]))
    z *= 1 + 0.05 * min(1.0, lt / max(dur, 0.1))
    x += 14 * math.sin(t * 0.35)
    sx = sy = 0.0
    for l in lines:
        if l["start"] - 0.05 > t: continue
        if l.get("punch"):
            last = max([p for p in l.get("ph", []) if p <= t] or [-99.0])
            if t - last < 1.0: z *= 1 + 0.08 * math.exp(-(t - last) * 6)
        cue = l.get("cue")
        ct = l["end"] + 0.1 if cue == "sting" else l["start"]
        if cue in ("boom", "hit", "sting", "dhum") and 0 <= t - ct < 1.5:
            k = math.exp(-(t - ct) * 5)
            z *= 1 + (0.14 if cue in ("hit", "sting") else 0.08) * k
            if cue in ("hit", "sting"): sx, sy = 16 * k * math.sin(t * 80), 12 * k * math.cos(t * 63)
    if name == "hook": z *= 1 + 0.22 * math.exp(-t * 4)
    return x + sx, y + sy, z


@lru_cache(maxsize=1)
def grains():
    rng = np.random.default_rng(7)
    return [rng.integers(-7, 8, (H, W, 1), dtype=np.int16) for _ in range(4)]


def draw_scene(name, lt, dur, t, ctx):
    _G["ctx"], _G["t"] = ctx, t
    x, y, z = shot(name, lt, dur, t)
    cw, chh = W / z, H / z
    x0 = min(max(x - cw / 2, 0), W - cw); y0 = min(max(y - chh / 2, 0), H - chh)
    _G["cam"] = (x0 + cw / 2 - 540, y0 + chh / 2 - 960, z)
    c = Image.new("RGB", (CW, CH), (0, 0, 0))
    SCENES[name](c, lt, dur, t)
    img = c.resize((W, H), Image.BICUBIC, box=(x0 * S, y0 * S, (x0 + cw) * S, (y0 + chh) * S), reducing_gap=2.0)
    a = np.asarray(img).astype(np.int16) + grains()[int(t * 30) % 4]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")
