"""Background library for auto-generated reels. Every background is alive (parallax, drifting clouds, birds, particles)
and takes a time of day + mood. bg(name, c, t, tod, mood, par) -> ground line y (where full-body feet stand).
tod: dawn | day | sunset | night | storm | divine | blood
"""
import math
from PIL import Image
import puppet as P
from puppet import Pen, mix, hrand, lerp, W, H

NAMES = ("ashram", "palace", "court", "battlefield", "forest", "river", "ocean", "mountain", "kailash", "village", "city",
         "yamlok", "devlok", "cosmic", "plain", "cave", "night", "gate")
TODS = ("dawn", "day", "sunset", "night", "storm", "divine", "blood")

SKY = {   # top, upper-mid, horizon-glow, horizon
    "dawn": [(40, 40, 110), (150, 100, 160), (250, 160, 120), (255, 214, 160)],
    "day": [(70, 140, 214), (130, 182, 230), (210, 226, 240), (236, 240, 240)],
    "sunset": [(84, 34, 64), (178, 74, 60), (238, 136, 72), (255, 210, 140)],
    "night": [(8, 8, 32), (26, 22, 70), (60, 40, 100), (110, 60, 110)],
    "storm": [(30, 30, 40), (60, 60, 74), (96, 92, 104), (130, 120, 126)],
    "divine": [(60, 30, 10), (180, 110, 40), (250, 200, 110), (255, 236, 180)],
    "blood": [(30, 4, 10), (110, 12, 22), (200, 60, 30), (240, 120, 60)],
}
LAND = {   # far ridge, near ridge, ground top, ground bottom, silhouette
    "dawn": [(130, 100, 150), (90, 70, 110), (120, 100, 90), (50, 40, 46), (60, 46, 70)],
    "day": [(120, 150, 170), (80, 120, 90), (130, 150, 80), (60, 90, 40), (50, 80, 50)],
    "sunset": [(168, 92, 90), (120, 58, 60), (172, 98, 60), (74, 38, 28), (92, 42, 48)],
    "night": [(44, 26, 76), (24, 14, 42), (34, 22, 52), (8, 5, 16), (16, 10, 30)],
    "storm": [(90, 90, 100), (60, 60, 70), (80, 80, 76), (30, 30, 30), (40, 40, 46)],
    "divine": [(220, 170, 110), (190, 130, 70), (230, 180, 100), (140, 90, 40), (170, 110, 50)],
    "blood": [(110, 30, 34), (70, 16, 22), (110, 34, 22), (30, 8, 8), (44, 8, 14)],
}


def _sky(c, tod, mood=0.0):
    s = SKY.get(tod, SKY["sunset"])
    if mood > 0: s = [mix(q, r, mood) for q, r in zip(s, SKY["blood"])]
    c.paste(P.sky([(0, s[0]), (0.32, s[1]), (0.5, s[2]), (0.57, s[3]), (1, s[3])], cache=mood in (0.0, 1.0)))


def sky_life(c, t, tod, hz, par, sun_x=760, birds=True, moon=True):
    """Sun or moon, rays, clouds, stars, birds, shooting stars — whatever suits the time of day."""
    if tod in ("night",):
        P.glow(c, 300 + par(0.05), 420, 520, (130, 50, 180), 0.3)
        P.stars(c, t, 120, 4, 0, hz - 80)
        P.shooting_star(c, t, 3.1, 5)
        if moon:
            mx = sun_x + par(0.05)
            P.glow(c, mx, 380, 240, (190, 200, 255), 0.55)
            pen = Pen(c); pen.oval(mx, 380, 62, 62, (236, 236, 255)); pen.oval(mx - 16, 370, 12, 12, (205, 205, 228)); pen.oval(mx + 20, 396, 8, 8, (205, 205, 228))
        P.clouds(c, t, 250, 700, 6, (70, 60, 110), 80, 8, 3, par(0.1))
    elif tod == "storm":
        P.storm(c, t, 80, 760, 12, (50, 50, 60), 230, 3, 14)
        P.storm(c, t, 300, 860, 8, (80, 80, 90), 160, 8, 20, 0.8)
    else:
        sy = {"dawn": hz - 40, "day": 300, "sunset": hz - 70, "divine": 520, "blood": hz - 90}.get(tod, hz - 70)
        sx = sun_x + par(0.05)
        P.sun(c, sx, sy, 86 if tod != "day" else 70, glow_col={"blood": (255, 70, 30), "divine": (255, 220, 140)}.get(tod, (255, 160, 80)))
        P.rays(c, sx, sy, t, (255, 226, 170), 14 if tod != "divine" else 26, 16, 0.05, 2600, 0.02)
        cc = {"day": (255, 255, 255), "dawn": (255, 210, 200), "divine": (255, 240, 200), "blood": (120, 30, 30)}.get(tod, (255, 196, 160))
        P.clouds(c, t, 200, hz - 200, 9, cc, 80, 9, 2, par(0.1))
        if tod in ("sunset", "dawn", "blood"):
            P.clouds(c, t, 330, hz - 120, 6, mix(cc, (60, 20, 40), 0.6), 90, 14, 5, par(0.15), 1.2)
        if birds: P.birds(c, t, 6, 430, 46, 1, (50, 26, 34) if tod != "day" else (40, 40, 50), 1.0)


def land(c, tod, hz, par, seed=1.3, amp=(190, 95)):
    L = LAND.get(tod, LAND["sunset"])
    P.ridge(c, hz, amp[0], L[0], seed, -par(0.15), 1.0, hz + 40)
    P.ridge(c, hz + 10, amp[1], L[1], seed * 3.1, -par(0.3), 1.4, hz + 40)
    return L


def ground(c, tod, y, par, tex=True):
    L = LAND.get(tod, LAND["sunset"])
    P.ground(c, y, L[2], L[3])
    if tex:
        pen = Pen(c)
        for k in range(14):
            gx = hrand(k, 31) * W + par(0.7); gy = y + 50 + hrand(k, 32) ** 1.6 * (H - y)
            pen.oval(gx, gy, 60 + 90 * hrand(k, 33), 5 + 4 * hrand(k, 34), mix(L[2], (0, 0, 0), 0.25), 90)


# ---------------- presets ----------------
def b_plain(c, t, tod, mood, par):
    hz = 1080
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par)
    L = land(c, tod, hz, par)
    ground(c, tod, hz + 20, par)
    P.grass(c, t, 1900, [30, 150, 930, 1050], mix(L[4], (0, 0, 0), 0.4), 140, 3)
    return 1460


def b_ashram(c, t, tod, mood, par):
    hz = 1080
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par)
    L = land(c, tod, hz, par)
    pen = Pen(c); sil = L[4]; o = par(0.35)
    P.tree(pen, 960 + o, hz + 8, 1.15, sil, "banyan"); P.tree(pen, 70 + o, hz + 8, 1.2, sil, "palm", t); P.tree(pen, 1040 + o, hz + 8, 0.9, sil, "palm", t + 1)
    P.hut(pen, 190 + o, hz + 10, 130, sil, mix(sil, (0, 0, 0), 0.2)); P.hut(pen, 330 + o, hz + 12, 100, sil, mix(sil, (0, 0, 0), 0.2))
    P.smoke(c, 190 + o, hz - 70, t * 0.6, (200, 170, 160), 6, 300, 60, 0.5, 50)
    ground(c, tod, hz + 20, par)
    P.grass(c, t, 1900, [20, 120, 960, 1060], mix(L[4], (0, 0, 0), 0.4), 150, 3)
    return 1460


def b_village(c, t, tod, mood, par):
    hz = 1060
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par)
    L = land(c, tod, hz, par, 2.2, (120, 60))
    pen = Pen(c); o = par(0.4)
    for k in range(5):
        P.hut(pen, 120 + k * 210 + o, hz + 30 + 10 * (k % 2), 150 - 10 * (k % 3), mix(L[2], (255, 230, 200), 0.25), mix((140, 90, 50), L[4], 0.3), (60, 36, 24))
    P.tree(pen, 40 + o, hz + 20, 1.0, L[4], "palm", t); P.tree(pen, 1000 + o, hz + 20, 1.1, L[4], "banyan")
    ground(c, tod, hz + 40, par)
    pen = Pen(c)
    for k in range(6): pen.line([(0, hz + 120 + k * 60), (W, hz + 100 + k * 64)], mix(L[2], (60, 110, 40), 0.5), 6, 120)
    P.grass(c, t, 1900, [30, 140, 940, 1050], mix(L[4], (0, 0, 0), 0.4), 140, 3)
    return 1460


def b_forest(c, t, tod, mood, par):
    night = tod in ("night", "storm")
    top, mid, low = ((6, 14, 24), (14, 34, 40), (6, 12, 14)) if night else ((150, 200, 170), (90, 150, 100), (30, 60, 40))
    c.paste(P.sky([(0, top), (0.45, mid), (1, low)]))
    if not night:
        P.glow(c, 640 + par(0.05), 260, 520, (255, 250, 210), 0.55)
        P.rays(c, 640 + par(0.1), 150, t, (255, 250, 220), 26, 9, 0.035, 2400, 0.008)
    else:
        P.stars(c, t, 50, 4, 0, 500); P.glow(c, 760, 300, 220, (190, 200, 255), 0.4)
    pen = Pen(c)
    greens = [(70, 130, 80), (50, 104, 64), (34, 78, 48), (20, 50, 34)]
    for layer in range(4):
        o = par(0.15 + 0.22 * layer)
        g = greens[layer] if not night else mix(greens[layer], (5, 10, 25), 0.65)
        tr = mix(g, (60, 40, 30), 0.45)
        n = 7 - layer; wid = 26 + 30 * layer
        for k in range(n):
            x = (k + 0.5) * W / n + 90 * (hrand(k, layer) - 0.5) + o
            base_y = 1150 + 120 * layer
            pen.poly([(x - wid / 2, base_y + 300), (x - wid * 0.35, 260), (x + wid * 0.35, 260), (x + wid / 2, base_y + 300)], tr)
            for j in range(6):   # leafy clumps with gaps of light between them
                cx = x + (hrand(k * 7 + j, layer + 9) - 0.5) * (220 + 40 * layer)
                cy = 120 + j * 70 + 60 * hrand(k * 7 + j, layer + 3) + layer * 40
                r = 70 + 30 * layer + 30 * hrand(k * 7 + j, layer + 5)
                pen.oval(cx, cy, r, r * 0.7, mix(g, (255, 255, 200), 0.08 * (j % 2)))
        pen.poly([(-50, 1500 + 90 * layer), (W + 50, 1500 + 90 * layer), (W + 50, H), (-50, H)], mix(g, (40, 30, 20), 0.3))
        for k in range(5):   # bushes
            bx = (hrand(k, layer + 20) * (W + 200) - 100) + o
            pen.oval(bx, 1470 + 90 * layer, 110 + 30 * layer, 60 + 15 * layer, mix(g, (0, 0, 0), 0.15))
    if night: P.motes(c, t, 45, (200, 255, 140), 7, 0, W, 500, 1700, 230, 1.4, 0.04)
    else: P.motes(c, t, 30, (255, 250, 210), 7, 0, W, 300, 1600, 150)
    P.grass(c, t, 1900, [20, 130, 950, 1060], (16, 34, 22) if not night else (4, 8, 10), 170, 5)
    return 1480


def b_river(c, t, tod, mood, par):
    hz = 1000
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par)
    L = land(c, tod, hz, par, 4.4, (120, 50))
    pen = Pen(c); o = par(0.3)
    for k in range(3): P.tree(pen, 100 + k * 420 + o, hz + 10, 0.8, L[4], "palm" if k % 2 else "banyan", t)
    S = SKY.get(tod, SKY["sunset"])
    P.ground(c, hz + 20, mix(S[2], (40, 60, 110), 0.5), mix(S[0], (10, 20, 50), 0.6))
    pen = Pen(c)
    for k in range(26):   # glittering ripples
        y = hz + 40 + (k / 26) ** 1.5 * 560; w = 40 + 160 * (k / 26)
        x = (hrand(k, 51) * W + t * (20 + 20 * hrand(k, 52))) % (W + 200) - 100
        pen.oval(x, y, w, 3 + 3 * k / 26, mix(S[3], (255, 255, 255), 0.4), 120 + 80 * math.sin(t * 2 + k))
    for k in range(4):
        lx = 160 + k * 260 + 20 * math.sin(t * 0.5 + k); ly = hz + 300 + 60 * hrand(k, 3)
        pen.oval(lx, ly, 60, 16, (60, 120, 70)); pen.oval(lx + 10, ly - 12, 14, 12, (240, 140, 170))
    P.ground(c, 1380, mix(L[2], (200, 170, 130), 0.3), L[3])   # the bank in front
    P.grass(c, t, 1900, [30, 150, 930, 1050], mix(L[4], (0, 0, 0), 0.4), 140, 3)
    return 1470


def b_ocean(c, t, tod, mood, par):
    hz = 980
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par, birds=tod != "storm")
    S = SKY.get(tod, SKY["sunset"])
    sea = mix(S[1], (20, 50, 110), 0.6)
    P.ground(c, hz, mix(sea, S[3], 0.3), mix(sea, (0, 0, 20), 0.7))
    pen = Pen(c)
    amp = 30 if tod == "storm" else 10
    for k in range(14):   # rolling wave bands
        y = hz + 20 + (k / 14) ** 1.6 * 900
        pts = [(x, y + amp * (1 + k / 6) * math.sin(x / (90 + 20 * k) + t * (1.2 + k * 0.1) + k)) for x in range(-40, W + 60, 30)]
        pen.poly(pts + [(W + 60, y + 60 + k * 6), (-40, y + 60 + k * 6)], mix(sea, (255, 255, 255), 0.06 + 0.02 * (k % 3)), 140)
        pen.line(pts, mix(sea, (255, 255, 255), 0.5), 2 + k * 0.4, 120)
    if tod == "storm": P.motes(c, t * 6, 120, (200, 210, 230), 13, 0, W, 0, H, 140, 0.8, 0.6)
    return 1500


def b_mountain(c, t, tod, mood, par, kailash=False):
    hz = 1180
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par, sun_x=540 if kailash else 760)
    snow = (240, 244, 252)
    pen = Pen(c)
    if kailash:
        pk = [(540 - 520 + par(0.1), hz), (540 - 220 + par(0.1), 640), (540 - 120 + par(0.1), 520), (540 + 120 + par(0.1), 520), (540 + 230 + par(0.1), 650), (540 + 520 + par(0.1), hz)]
        pen.poly(pk, (150, 160, 190)); pen.poly(pk[1:5] + [(540 + 150 + par(0.1), 640), (540 - 150 + par(0.1), 640)], snow)
        P.glow(c, 540 + par(0.1), 540, 380, (200, 220, 255), 0.4)
    for L_, (base, amp, col) in enumerate([(hz - 60, 380, (170, 170, 200)), (hz, 300, (120, 120, 160)), (hz + 60, 200, (80, 80, 120))]):
        o = par(0.15 + 0.2 * L_)
        pts = [(-100, hz + 200)]
        for k in range(9):
            x = -100 + k * 160 + o; y = base - amp * (0.4 + 0.6 * hrand(k, L_ + 3))
            pts += [(x + 80, y)] + [(x + 160, base - amp * 0.2)]
        pts.append((W + 200, hz + 200))
        pen.poly(pts, mix(col, SKY.get(tod, SKY["day"])[2], 0.3))
    pen = Pen(c)
    for k in range(9):   # sea of clouds
        cx = (hrand(k, 91) * (W + 800) + t * (20 + 20 * hrand(k, 92))) % (W + 800) - 400
        pen.oval(cx, hz + 120 + 200 * hrand(k, 93), 260 + 160 * hrand(k, 94), 70 + 40 * hrand(k, 95), mix(SKY.get(tod, SKY["day"])[3], (255, 255, 255), 0.5), 210)
    pen.poly([(540 - 600, H), (540 - 80, 1290), (540 + 80, 1290), (540 + 600, H)], mix((70, 60, 80), snow, 0.15 if not kailash else 0.6))
    if kailash or tod == "night": P.motes(c, t, 50, (255, 255, 255), 17, 0, W, 0, H, 170, 1.0, 0.06)
    return 1300


def b_palace(c, t, tod, mood, par, throne=False):
    wall = {"night": (60, 30, 50), "blood": (90, 20, 26)}.get(tod, (150, 70, 50))
    c.paste(P.sky([(0, mix(wall, (0, 0, 0), 0.35)), (0.6, wall), (1, mix(wall, (0, 0, 0), 0.5))]))
    pen = Pen(c); o = par(0.3)
    S = SKY.get(tod if tod in SKY else "day")
    for k in range(3):   # arched windows to the sky
        x = 180 + k * 360 + o
        win = [(x - 90, 1100), (x - 90, 620)] + P.catmull([(x - 90, 620), (x - 60, 480), (x, 420), (x + 60, 480), (x + 90, 620)], False, 5) + [(x + 90, 1100)]
        pen.poly(win, S[2]); pen.poly([(q[0], q[1]) for q in win][:2] + [(x + 90, 1100)], S[1], 120)
        P.glow(c, x, 800, 220, S[3], 0.35); pen = Pen(c)
        pen.line(win + [win[0]], (236, 186, 72), 8)
    for k in range(-1, 5):   # pillars
        x = 0 + k * 270 + par(0.6)
        pen.poly([(x - 50, 1400), (x - 40, 0), (x + 40, 0), (x + 50, 1400)], mix(wall, (255, 230, 200), 0.25))
        pen.poly([(x + 15, 1400), (x + 15, 0), (x + 40, 0), (x + 50, 1400)], mix(wall, (0, 0, 0), 0.2))
        for yy in (200, 1340): pen.poly([(x - 66, yy), (x + 66, yy), (x + 66, yy + 30), (x - 66, yy + 30)], (236, 186, 72))
    for k in range(4):   # drapes
        x = 135 + k * 270 + par(0.6)
        sw = 10 * math.sin(t * 0.8 + k)
        pen.poly(P.catmull([(x - 110, 0), (x + 110, 0), (x + 60 + sw, 260), (x - 60 + sw, 260)], True, 4), (170, 30, 50), 220)
    if throne:
        tx = 540 + par(0.5)
        P.glow(c, tx, 900, 420, (255, 200, 110), 0.4); pen = Pen(c)
        pen.poly([(tx - 190, 1380), (tx - 170, 760), (tx - 100, 660), (tx, 620), (tx + 100, 660), (tx + 170, 760), (tx + 190, 1380)], (236, 186, 72))
        pen.poly([(tx - 140, 1380), (tx - 130, 800), (tx, 700), (tx + 130, 800), (tx + 140, 1380)], (150, 24, 40))
        pen.oval(tx, 690, 30, 30, (214, 30, 44))
    P.ground(c, 1380, mix(wall, (230, 200, 160), 0.4), mix(wall, (0, 0, 0), 0.6))
    pen = Pen(c)
    for k in range(-6, 7): pen.line([(540 + k * 50 + par(0.7), 1380), (540 + k * 400 + par(0.7), H)], mix(wall, (0, 0, 0), 0.3), 2, 120)
    for k in range(2):   # oil lamps
        lx = 90 + k * 900 + par(0.9)
        pen.poly([(lx - 20, 1500), (lx + 20, 1500), (lx + 10, 1440), (lx - 10, 1440)], (200, 150, 60))
        P.fire(c, lx, 1440, 26, t + k, 1.0, altar=False); pen = Pen(c)
    return 1500


def b_battlefield(c, t, tod, mood, par):
    hz = 1080
    tod = tod if tod != "day" else "sunset"
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par, birds=False)
    P.birds(c, t, 5, 300, 30, 6, (30, 10, 14), 1.4)   # vultures circling
    L = land(c, tod, hz, par, 5.1, (90, 50))
    pen = Pen(c); sil = mix(L[4], (0, 0, 0), 0.3)
    for k in range(9):   # distant chariots and banners
        x = 60 + k * 125 + par(0.3) + 20 * math.sin(t * 0.3 + k); y = hz + 15
        pen.oval(x - 18, y, 14, 14, sil); pen.oval(x + 18, y, 14, 14, sil)
        pen.poly([(x - 30, y - 10), (x + 30, y - 10), (x + 25, y - 40), (x - 25, y - 40)], sil)
        pen.line([(x, y - 40), (x, y - 120)], sil, 3)
        fl = math.sin(t * 4 + k) * 8
        pen.poly([(x, y - 120), (x + 40, y - 112 + fl), (x, y - 100)], (200, 40, 30) if k % 2 else (240, 180, 60))
    for k in range(40):   # spears of the armies
        x = hrand(k, 61) * W + par(0.4); pen.line([(x, hz + 30), (x + 4, hz - 40 - 30 * hrand(k, 62))], sil, 2)
    ground(c, tod, hz + 40, par)
    for k in range(6):   # arrows streaking across the sky
        ph = (t * 0.5 + hrand(k, 71)) % 1.0
        ax = -100 + ph * (W + 200); ay = 300 + 300 * hrand(k, 72) + 120 * math.sin(ph * math.pi)
        pen.line([(ax - 40, ay + 10), (ax, ay)], (60, 30, 20), 3, 220)
    P.smoke(c, 200, hz + 80, t, (170, 130, 110), 6, 500, 100, 1.4, 50)
    P.smoke(c, 860, hz + 80, t + 2, (170, 130, 110), 6, 500, -80, 1.4, 50)
    P.motes(c, t, 60, (230, 190, 150), 3, 0, W, 900, 1900, 150, 1.2, 0.08)
    return 1460


def b_city(c, t, tod, mood, par, gold=False):
    hz = 1080
    _sky(c, tod, mood); sky_life(c, t, tod, hz, par)
    L = land(c, tod, hz, par, 6.6, (80, 40))
    pen = Pen(c)
    col, dk = ((244, 196, 86), (190, 130, 42)) if gold else (mix(L[0], (255, 240, 220), 0.4), mix(L[1], (255, 240, 220), 0.2))
    for k in range(7):
        P.palace(pen, 80 + k * 155 + par(0.35), hz + 30, 110 + 30 * (k % 3), 150 + 90 * hrand(k, 5), col, dk)
    if tod == "night":
        for k in range(30): pen.oval(hrand(k, 8) * W, hz - 20 - 150 * hrand(k, 9), 4, 6, (255, 200, 90), 200 * (0.6 + 0.4 * math.sin(t * 2 + k)))
    ground(c, tod, hz + 40, par)
    return 1460


def b_devlok(c, t, tod, mood, par):
    c.paste(P.sky([(0, (90, 50, 140)), (0.4, (230, 150, 170)), (0.6, (255, 220, 170)), (1, (255, 240, 220))]))
    P.rays(c, 540, 200, t, (255, 250, 220), 30, 24, 0.04, 2600, 0.03)
    P.glow(c, 540, 300, 600, (255, 240, 200), 0.6)
    pen = Pen(c)
    for k in range(5): P.palace(pen, 120 + k * 210 + par(0.3), 1000, 140, 220 + 60 * (k % 2), (250, 214, 120), (220, 170, 80))
    for row in range(5):   # floor of clouds
        for k in range(8):
            cx = (k * 190 + row * 90 + t * 12 * (1 + row * 0.3)) % (W + 300) - 150 + par(0.4 + 0.1 * row)
            pen.oval(cx, 1020 + row * 150, 200 + row * 30, 70 + row * 12, (255, 246, 240) if row % 2 else (250, 232, 236), 235)
    _petals(c, t)
    return 1460


def b_cosmic(c, t, tod, mood, par):
    c.paste(P.sky([(0, (6, 6, 26)), (0.45, (40, 24, 90)), (0.7, (120, 60, 110)), (1, (20, 10, 30))]))
    for x, y, r, col in ((280, 420, 520, (130, 50, 180)), (820, 760, 480, (40, 120, 180)), (600, 260, 320, (210, 80, 150))):
        P.glow(c, x + par(0.05), y, r, col, 0.32)
    P.stars(c, t, 160, 14, 0, 1900)
    P.shooting_star(c, t, 2.7, 9)
    P.mandala(c, 540, 700, t, 0.35, 6)
    P.rays(c, 540, 700, t, (255, 230, 160), 14, 20, 0.05, 2400, 0.06)
    return 1460


def b_cave(c, t, tod, mood, par):
    c.paste(P.sky([(0, (14, 10, 12)), (0.5, (44, 30, 28)), (1, (10, 8, 8))]))
    P.glow(c, 540, 1300, 700, (255, 130, 50), 0.4 + 0.05 * math.sin(t * 7))
    pen = Pen(c)
    for k in range(12):   # stalactites
        x = k * 100 + par(0.5); L = 120 + 200 * hrand(k, 3)
        pen.poly([(x - 40, 0), (x + 40, 0), (x + 5, L)], (34, 24, 24))
    for sg in (-1, 1):
        pen.poly([(540 + sg * 540, 0), (540 + sg * 330 + par(0.7), 600), (540 + sg * 400 + par(0.7), 1300), (540 + sg * 540, H)], (24, 16, 16))
    P.ground(c, 1380, (60, 40, 34), (14, 10, 10))
    P.fire(c, 540, 1560, 70, t)
    P.embers(c, t, 30, 5, (255, 160, 60), 440, 640, 1540, 700, 120)
    return 1480


def b_night(c, t, tod, mood, par):
    return b_plain(c, t, "night", mood, par)


def b_yamlok(c, t, tod, mood, par):
    hz = 1090
    c.paste(P.sky([(0, (16, 4, 10)), (0.38, (92, 12, 22)), (0.53, (190, 58, 30)), (0.57, (232, 112, 50)), (1, (232, 112, 50))]))
    P.glow(c, 540 + par(0.1), hz - 20, 760, (255, 90, 30), 0.55)
    P.storm(c, t, 140, 760, 11, (44, 8, 16), 215, 3, 9)
    pen = Pen(c); o = par(0.2)
    for k in range(11):
        x = 60 + k * 96 + o; w = 40 + 50 * hrand(k, 41); hgt = 90 + 230 * hrand(k, 42) * (1 - abs(k - 5) / 7)
        pen.poly([(x - w / 2, hz), (x - w / 2, hz - hgt), (x, hz - hgt - w * 0.9), (x + w / 2, hz - hgt), (x + w / 2, hz)], (28, 4, 10))
        pen.oval(x, hz - hgt * 0.4, 5, 8, (255, 140, 50), 200 * (0.6 + 0.4 * math.sin(t * 3 + k)))
    P.ridge(c, hz + 20, 70, (40, 6, 12), 7.7, -par(0.35), 1.5, hz + 60)
    P.ground(c, hz + 40, (70, 14, 18), (14, 3, 6))
    P.embers(c, t, 40, 13, (255, 110, 50), 0, W, 1900, 1500, 90)
    return 1460


def b_gate(c, t, tod, mood, par):
    night = tod == "night"
    _sky(c, "night" if night else "blood", 0.0)
    if night: P.stars(c, t, 90, 6, 0, 1000)
    P.ridge(c, 1250, 170, (40, 26, 64) if night else (60, 10, 20), 2.4, -par(0.15), 1.0, 1290)
    P.gate(c, 540 + par(0.4), 1250, 0.88, t, doors=tod != "divine", lit=1.0)
    P.ground(c, 1300, (54, 30, 50), (16, 8, 16))
    return 1500


def _petals(c, t, n=40):
    pen = Pen(c)
    for i in range(n):
        ph = (t * 0.08 + hrand(i, 3)) % 1.0
        x = hrand(i, 4) * W + 60 * math.sin(t + i); y = -40 + ph * (H + 80)
        a = t * 2 + i
        pen.poly(P.oval(x, y, 9 * abs(math.cos(a)) + 2, 6, 10), (244, 120, 150) if i % 3 else (255, 200, 80), 230)


PRESET = {"ashram": b_ashram, "palace": b_palace, "court": lambda *a: b_palace(*a, throne=True), "battlefield": b_battlefield, "forest": b_forest,
          "river": b_river, "ocean": b_ocean, "mountain": b_mountain, "kailash": lambda *a: b_mountain(*a, kailash=True), "village": b_village,
          "city": b_city, "lanka": lambda *a: b_city(*a, gold=True), "yamlok": b_yamlok, "devlok": b_devlok, "cosmic": b_cosmic, "plain": b_plain,
          "cave": b_cave, "night": b_night, "gate": b_gate}


def bg(name, c, t, tod="sunset", mood=0.0, par=lambda d: 0.0):
    return PRESET.get(name, b_plain)(c, t, tod if tod in TODS else "sunset", mood, par)


# ---------------- effects ----------------
def fx(c, name, t, k=1.0):
    pen = Pen(c)
    if name == "rain":
        for i in range(160):
            x = (hrand(i, 1) * (W + 300) + t * 120) % (W + 300) - 150; y = (hrand(i, 2) * H + t * 1900) % H
            pen.line([(x, y), (x - 10, y + 50)], (200, 210, 235), 2, 150 * k)
    elif name == "lightning":
        ph = (t % 3.3)
        if ph < 0.35:
            seed = int(t / 3.3); x = 200 + 680 * hrand(seed, 61); y = 80; pts = [(x, y)]
            while y < 1000:
                y += 60 + 60 * hrand(len(pts), seed); x += (hrand(len(pts), seed + 1) - 0.5) * 140; pts.append((x, y))
            a = 1 - ph / 0.35
            P.glow(c, pts[4][0], pts[4][1], 420, (255, 220, 240), 0.5 * a); pen = Pen(c)
            pen.line(pts, (255, 255, 255), 5, 255 * a)
            c.paste(Image.new("RGB", c.size, (255, 240, 250)), (0, 0), Image.new("L", c.size, int(70 * a)))
    elif name == "petals": _petals(c, t)
    elif name == "embers": P.embers(c, t, 60, 9, (255, 150, 50), 0, W, 1900, 1700, 160, 1.2)
    elif name == "snow": P.motes(c, t * 3, 120, (255, 255, 255), 19, 0, W, 0, H, 220, 1.3, 0.05)
    elif name == "fireflies": P.motes(c, t, 40, (210, 255, 150), 23, 0, W, 500, 1700, 230, 1.4, 0.04)
    elif name == "dust": P.motes(c, t, 80, (230, 200, 160), 29, 0, W, 700, 1900, 150, 1.4, 0.1)
    elif name == "coins":
        for i in range(60):
            x = hrand(i, 11) * W; y = -80 + (hrand(i, 12) * 600 + t * (520 + 300 * hrand(i, 13))) % 2000
            rot = abs(math.cos(t * (2 + 3 * hrand(i, 14)) + i)); r = 16 + 14 * hrand(i, 15)
            pen.oval(x, y, r * rot + 1, r, (255, 204, 64)); pen.oval(x, y, (r * rot + 1) * 0.6, r * 0.6, (255, 226, 120))
    elif name == "arrows":
        for i in range(24):
            ph = (t * 0.8 + hrand(i, 3)) % 1.0
            x = -200 + ph * (W + 400); y = 200 + 900 * hrand(i, 4) - 200 * math.sin(ph * math.pi)
            pen.line([(x - 70, y + 20), (x, y)], (70, 40, 24), 4, 230); pen.poly([(x, y), (x - 16, y - 2), (x - 12, y + 9)], (220, 220, 230))
    elif name == "divine_light":
        pen.poly([(540 - 80, 0), (540 + 80, 0), (540 + 460, 1900), (540 - 460, 1900)], (255, 240, 200), 40 * k)
        P.glow(c, 540, 300, 400, (255, 240, 200), 0.5 * k)
    elif name == "fire":
        for k2 in range(5): P.fire(c, 100 + k2 * 220, 1900, 160, t + k2, 1.2, altar=False)
        P.embers(c, t, 70, 9, (255, 150, 50), 0, W, 1900, 1500, 200, 1.3)
    elif name == "smoke":
        P.smoke(c, 300, 1700, t, (120, 110, 110), 10, 1200, 200, 2.0, 70); P.smoke(c, 800, 1700, t + 2, (120, 110, 110), 10, 1200, -150, 2.0, 70)
    elif name == "red": c.paste(Image.new("RGB", c.size, (255, 40, 20)), (0, 0), Image.new("L", c.size, int(70 * k)))
    elif name == "dark": c.paste(Image.new("RGB", c.size, (0, 0, 10)), (0, 0), Image.new("L", c.size, int(120 * k)))


FX = ("rain", "lightning", "petals", "embers", "snow", "fireflies", "dust", "coins", "arrows", "divine_light", "fire", "smoke", "red", "dark")
