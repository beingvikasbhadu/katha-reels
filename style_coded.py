"""Style B: fully code-drawn 2D animation (silhouettes, light, particles). Rendered at 2x then reduced for anti-aliasing."""
import math
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw
import common
from common import W, H, font

S = 2
OWN_CAMERA = True          # this style frames its own shots (follows the speaker, punch-ins)
_G = {"ctx": None, "t": 0.0}


def tk(who):
    """How loud `who` is speaking right now (0 if someone else is talking)."""
    return common.talk(_G["ctx"], who, _G["t"]) if _G["ctx"] else 0.0


def scene_lines(name):
    return [l for l in _G["ctx"]["tm"]["lines"] if l["scene"] == name] if _G["ctx"] else []


def phrase_idx(line, t):
    """Index of the phrase being spoken (-1 before the line starts)."""
    return sum(1 for p in line.get("ph", [line["start"]]) if p <= t) - 1
CW, CH = W * S, H * S
GROUND = 1250


def s(v): return v * S
def pts(p): return [(x * S, y * S) for x, y in p]
def lerp(a, b, u): return a + (b - a) * u
def lerpc(c1, c2, u): return tuple(int(lerp(a, b, u)) for a, b in zip(c1, c2))
def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def hrand(i, k=0): return (math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1.0


# ---------- primitives ----------
@lru_cache(maxsize=6)          # each entry is a full 2x canvas (~33 MB): keep the cache small
def _grad(top, bot, h=CH):
    a = np.linspace(0, 1, h)[:, None]
    col = (np.array(top)[None, :] * (1 - a) + np.array(bot)[None, :] * a).astype(np.uint8)
    strip = Image.fromarray(col[:, None, :].repeat(1, 1).reshape(h, 1, 3), "RGB")
    return strip.resize((CW, h), Image.NEAREST).convert("RGBA")


def sky(top, bot, cache=True):
    return _grad(tuple(top), tuple(bot)).copy() if cache else _grad.__wrapped__(tuple(top), tuple(bot))


@lru_cache(maxsize=32)
def glow_sprite(r, col, power=2.0):
    r = int(r * S)
    y, x = np.mgrid[-r:r, -r:r]
    d = np.clip(1 - np.sqrt(x * x + y * y) / r, 0, 1) ** power
    a = np.zeros((2 * r, 2 * r, 4), np.uint8)
    a[..., 0], a[..., 1], a[..., 2] = col
    a[..., 3] = (d * 255).astype(np.uint8)
    return Image.fromarray(a, "RGBA")


def glow(c, x, y, r, col, strength=1.0, power=2.0):
    sp = glow_sprite(int(r), tuple(col), power)
    if strength < 0.999:
        sp = sp.copy(); sp.putalpha(sp.getchannel("A").point(lambda v: int(v * max(0, strength))))
    c.alpha_composite(sp, (int(x * S - sp.width / 2), int(y * S - sp.height / 2)))


def layer_poly(c, polys, rgba):
    lay = Image.new("RGBA", c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for p in polys: d.polygon(pts(p), fill=rgba)
    c.alpha_composite(lay)


def circ(d, x, y, r, fill):
    d.ellipse([s(x - r), s(y - r), s(x + r), s(y + r)], fill=fill)


def limb(d, a, b, w, col):
    d.line([(s(a[0]), s(a[1])), (s(b[0]), s(b[1]))], fill=col, width=int(s(w)))
    circ(d, a[0], a[1], w / 2, col); circ(d, b[0], b[1], w / 2, col)


def stars(c, t, n=90, seed=1, top=0, bot=1100):
    d = ImageDraw.Draw(c)
    for i in range(n):
        x = hrand(i, seed) * W; y = lerp(top, bot, hrand(i, seed + 7) ** 1.4)
        tw = 0.5 + 0.5 * math.sin(t * (1.5 + 2 * hrand(i, 3)) + i)
        r = 1.2 + 1.8 * hrand(i, 9)
        v = int(120 + 135 * tw)
        circ(d, x, y, r, (v, v, min(255, v + 20), 255))


def embers(c, t, n=40, seed=3, col=(255, 150, 40), x0=0, x1=W, ybase=1300, rise=900, speed=140):
    d = ImageDraw.Draw(c)
    for i in range(n):
        ph = (t * speed / rise + hrand(i, seed)) % 1.0
        x = lerp(x0, x1, hrand(i, seed + 1)) + 30 * math.sin(t * 1.3 + i)
        y = ybase - ph * rise
        a = int(255 * (1 - ph))
        circ(d, x, y, 2.5 + 3 * hrand(i, seed + 2) * (1 - ph), (*col, a))


def fog(c, t, y=1150, alpha=60, col=(200, 200, 230)):
    lay = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for k in range(5):
        off = (t * (18 + 9 * k) + k * 300) % (W + 900) - 450
        yy = y + k * 45
        d.ellipse([s(off - 500), s(yy - 60), s(off + 500), s(yy + 60)], fill=(*col, alpha // (1 + k // 2)))
        d.ellipse([s(off - 500 - W - 900), s(yy - 60), s(off + 500 - W - 900), s(yy + 60)], fill=(*col, alpha // (1 + k // 2)))
    c.alpha_composite(lay)


def ground(c, col=(8, 6, 10), y=GROUND, hills=True, seed=2):
    d = ImageDraw.Draw(c)
    if hills:
        p = [(0, y)]
        for i in range(0, W + 60, 60):
            p.append((i, y - 40 - 50 * hrand(i // 60, seed)))
        p += [(W, H), (0, H)]
        d.polygon(pts(p), fill=lerpc(col, (40, 30, 40), 0.3) + (255,))
    d.rectangle([0, s(y), CW, CH], fill=col + (255,))


# ---------- characters ----------
def person(d, x, feet, h, pose="stand", ph=0.0, col=(6, 4, 8, 255), facing=1, kid=False, bun=False,
           talk=0.0, t=None, front=False, eyes=True, eye_col=(255, 240, 215), head_dx=0.0, seed=0):
    r = h * (0.085 if kid else 0.068)
    th = h * 0.075
    sitting = pose in ("sit", "meditate")
    if sitting:
        hip = (x, feet - h * 0.10); neck = (x, feet - h * 0.47)
    else:
        hip = (x, feet - h * 0.47); neck = (x, feet - h * 0.82)
    head = (neck[0] + facing * h * 0.01 + head_dx, neck[1] - r * 1.15 - talk * r * 0.12)
    sw, hw = h * 0.10, h * 0.075
    d.polygon(pts([(neck[0] - sw, neck[1] + th * 0.2), (neck[0] + sw, neck[1] + th * 0.2), (hip[0] + hw, hip[1] + th * 0.3), (hip[0] - hw, hip[1] + th * 0.3)]), fill=col)
    circ(d, head[0], head[1], r, col)
    limb(d, (neck[0], neck[1] + th * 0.3), (head[0], head[1] + r * 0.6), th * 0.9, col)
    if kid:  # shikha (top-knot tuft)
        d.polygon(pts([(head[0] - r * 0.2, head[1] - r * 0.9), (head[0] + r * 0.2, head[1] - r * 0.9), (head[0] - facing * r * 0.6, head[1] - r * 1.7)]), fill=col)
    if bun:  # jata bun for the sage/father
        circ(d, head[0] - facing * r * 0.1, head[1] - r * 1.05, r * 0.55, col)
    # legs
    if pose == "walk":
        for sg in (1, -1):
            a = 0.42 * math.sin(ph) * sg
            knee = (hip[0] + math.sin(a + 0.12 * sg) * h * 0.24, hip[1] + math.cos(a) * h * 0.24)
            foot = (hip[0] + math.sin(a) * h * 0.47, hip[1] + math.cos(a) * h * 0.47)
            limb(d, hip, knee, th, col); limb(d, knee, foot, th * 0.9, col)
    elif sitting:
        for sg in (1, -1):
            knee = (hip[0] + sg * h * 0.24, feet - h * 0.05)
            foot = (hip[0] - sg * h * 0.06, feet - h * 0.02)
            limb(d, hip, knee, th * 1.1, col); limb(d, knee, foot, th, col)
    else:
        for sg in (1, -1):
            knee = (hip[0] + sg * h * 0.05, feet - h * 0.24)
            foot = (hip[0] + sg * h * 0.07, feet)
            limb(d, hip, knee, th, col); limb(d, knee, foot, th * 0.9, col)
    # arms
    for sg in (1, -1):
        sh = (neck[0] + sg * sw * 0.85, neck[1] + th * 0.5)
        if pose == "walk":
            a = -0.35 * math.sin(ph) * sg
            el = (sh[0] + math.sin(a) * h * 0.17, sh[1] + math.cos(a) * h * 0.17)
            hd = (sh[0] + math.sin(a * 1.3) * h * 0.34, sh[1] + math.cos(a * 1.3) * h * 0.33)
        elif pose == "meditate":
            el = (sh[0] + sg * h * 0.12, sh[1] + h * 0.16); hd = (hip[0] + sg * h * 0.19, hip[1] - h * 0.02)
        elif pose == "sit":
            el = (sh[0] + sg * h * 0.1, sh[1] + h * 0.15)
            hd = (hip[0] + facing * h * 0.25, hip[1] - h * 0.12) if sg == facing else (hip[0] + sg * h * 0.2, hip[1] - h * 0.02)
        elif pose == "raise" and sg == facing:
            el = (sh[0] + sg * h * 0.08, sh[1] - h * 0.17); hd = (sh[0] + sg * h * 0.12, sh[1] - h * 0.36)
        elif pose == "raise":
            el = (sh[0] - facing * h * 0.1 * -1 + facing * h * 0.14, sh[1] + h * 0.05); hd = (sh[0] + facing * h * 0.36, sh[1] + h * 0.02)
        elif pose == "ask" and sg == facing:
            el = (sh[0] + sg * h * 0.12, sh[1] + h * 0.14); hd = (sh[0] + sg * h * 0.3, sh[1] + h * 0.1)
        else:
            el = (sh[0] + sg * h * 0.03, sh[1] + h * 0.18); hd = (sh[0] + sg * h * 0.04, sh[1] + h * 0.36)
        limb(d, sh, el, th * 0.85, col); limb(d, el, hd, th * 0.75, col)
    if eyes:
        face(d, head, r, facing, front, kid, talk, _G["t"] if t is None else t, eye_col, seed + x)


def face(d, head, r, facing, front, kid, talk, t, eye_col, seed):
    """Glowing shadow-puppet eyes that blink, plus a mouth that opens with the voice."""
    blink = ((t * 0.29 + seed * 0.013) % 1.0) < 0.05
    er = r * (0.21 if kid else 0.16)
    eh = er * (0.15 if blink else 1.0)
    dark = (25, 12, 10, 255)
    if front:
        for sg in (-1, 1):
            ex, ey = head[0] + sg * r * 0.36, head[1] - r * 0.08
            d.ellipse([s(ex - er), s(ey - eh), s(ex + er), s(ey + eh)], fill=eye_col)
            if not blink: circ(d, ex, ey + er * 0.18, er * 0.5, dark)
        mx, my = head[0], head[1] + r * 0.5
    else:
        ex, ey = head[0] + facing * r * 0.45, head[1] - r * 0.1
        d.ellipse([s(ex - er), s(ey - eh), s(ex + er), s(ey + eh)], fill=eye_col)
        if not blink: circ(d, ex + facing * er * 0.38, ey + er * 0.1, er * 0.5, dark)
        mx, my = head[0] + facing * r * 0.55, head[1] + r * 0.45
    if talk > 0.06:
        mw, mh = r * 0.24, r * (0.05 + 0.3 * talk)
        d.ellipse([s(mx - mw), s(my - mh), s(mx + mw), s(my + mh)], fill=(255, 140, 110, 255))


def cow(d, x, feet, sz, col=(14, 10, 12, 255), facing=-1, t=0.0):
    bw, bh = sz * 1.0, sz * 0.38
    by = feet - sz * 0.42 - bh / 2
    d.ellipse([s(x - bw / 2), s(by - bh / 2), s(x + bw / 2), s(by + bh / 2)], fill=col)
    circ(d, x + facing * bw * 0.28, by - bh * 0.45, sz * 0.09, col)  # hump
    hx = x + facing * bw * 0.58
    nod = math.sin(t * 1.1 + x) * sz * 0.03
    d.polygon(pts([(x + facing * bw * 0.38, by - bh * 0.3), (hx, by - bh * 0.1 + nod), (hx + facing * sz * 0.16, by + bh * 0.45 + nod),
                   (hx + facing * sz * 0.05, by + bh * 0.55 + nod), (x + facing * bw * 0.36, by + bh * 0.2)]), fill=col)
    limb(d, (hx, by - bh * 0.05 + nod), (hx - facing * sz * 0.06, by - bh * 0.6 + nod), sz * 0.03, col)  # horn
    for k, lx in enumerate((-0.34, -0.2, 0.22, 0.34)):
        limb(d, (x + lx * bw, by + bh * 0.2), (x + lx * bw + 0.02 * sz, feet), sz * 0.045, col)
    limb(d, (x - facing * bw * 0.5, by - bh * 0.1), (x - facing * bw * 0.58, by + bh * 0.9), sz * 0.025, col)


def fire(c, x, y, sz, t, strength=1.0):
    glow(c, x, y - sz * 0.6, sz * 3.2, (255, 120, 20), 0.55 * strength * (0.85 + 0.15 * math.sin(t * 9)))
    d = ImageDraw.Draw(c)
    for layer, (col, sc) in enumerate([((255, 80, 0), 1.0), ((255, 150, 20), 0.72), ((255, 225, 120), 0.42)]):
        for k in range(5):
            bx = x + (k - 2) * sz * 0.22 * sc
            hgt = sz * sc * (1.0 + 0.35 * math.sin(t * (7 + k) + k * 2 + layer) + 0.2 * math.sin(t * 13 + k))
            if k in (0, 4): hgt *= 0.6
            sway = sz * 0.12 * math.sin(t * 5 + k)
            wdt = sz * 0.22 * sc
            d.polygon(pts([(bx - wdt, y), (bx - wdt * 0.6, y - hgt * 0.45), (bx + sway, y - hgt), (bx + wdt * 0.6, y - hgt * 0.45), (bx + wdt, y)]), fill=col + (255,))
    # kund (fire altar)
    d.polygon(pts([(x - sz * 0.9, y - sz * 0.05), (x + sz * 0.9, y - sz * 0.05), (x + sz * 0.75, y + sz * 0.35), (x - sz * 0.75, y + sz * 0.35)]), fill=(40, 22, 14, 255))
    d.rectangle([s(x - sz * 0.95), s(y - sz * 0.12), s(x + sz * 0.95), s(y - sz * 0.02)], fill=(70, 38, 20, 255))


def gate(c, cx, base, scale, t, glow_amt=1.0):
    gw, gh = 520 * scale, 760 * scale
    glow(c, cx, base - gh * 0.42, gw * 1.4, (220, 30, 20), 0.85 * glow_amt * (0.85 + 0.15 * math.sin(t * 2.3)))
    d = ImageDraw.Draw(c)
    col = (10, 6, 10, 255)
    # inner fiery doorway
    d.rectangle([s(cx - gw * 0.26), s(base - gh * 0.72), s(cx + gw * 0.26), s(base)], fill=(150, 20, 10, 255))
    glow(c, cx, base - gh * 0.3, gw * 0.55, (255, 120, 40), 0.9 * glow_amt)
    d = ImageDraw.Draw(c)
    for sg in (-1, 1):
        px = cx + sg * gw * 0.38
        d.rectangle([s(px - gw * 0.12), s(base - gh * 0.86), s(px + gw * 0.12), s(base)], fill=col)
        d.rectangle([s(px - gw * 0.16), s(base - gh * 0.9), s(px + gw * 0.16), s(base - gh * 0.84)], fill=col)
        d.rectangle([s(px - gw * 0.16), s(base - gh * 0.06), s(px + gw * 0.16), s(base)], fill=col)
    d.rectangle([s(cx - gw * 0.56), s(base - gh), s(cx + gw * 0.56), s(base - gh * 0.86)], fill=col)
    d.rectangle([s(cx - gw * 0.26), s(base - gh * 0.86), s(cx + gw * 0.26), s(base - gh * 0.72)], fill=col)
    # stepped shikhara
    for k in range(5):
        w2 = gw * (0.5 - k * 0.085); y2 = base - gh - k * gh * 0.07
        d.rectangle([s(cx - w2), s(y2 - gh * 0.07), s(cx + w2), s(y2)], fill=col)
    d.polygon(pts([(cx - gw * 0.08, base - gh - gh * 0.35), (cx + gw * 0.08, base - gh - gh * 0.35), (cx, base - gh - gh * 0.52)]), fill=col)
    # two glowing eyes above the door
    for sg in (-1, 1):
        glow(c, cx + sg * gw * 0.09, base - gh * 0.79, 26 * scale, (255, 60, 30), 0.9)


def yama(c, cx, top, hgt, t, eyes=1.0, talk=0.0):
    glow(c, cx, top + hgt * 0.35, hgt * 0.75, (160, 10, 30), 0.75 + 0.25 * talk)
    d = ImageDraw.Draw(c)
    col = (4, 2, 6, 255)
    sw = hgt * 0.36
    sy = top + hgt * 0.30
    # crown
    for k, (dx, hh) in enumerate([(-0.11, 0.10), (0, 0.16), (0.11, 0.10)]):
        d.polygon(pts([(cx + dx * hgt - hgt * 0.05, top + hgt * 0.15), (cx + dx * hgt + hgt * 0.05, top + hgt * 0.15), (cx + dx * hgt, top + hgt * (0.15 - hh))]), fill=col)
    d.rectangle([s(cx - hgt * 0.12), s(top + hgt * 0.12), s(cx + hgt * 0.12), s(top + hgt * 0.17)], fill=col)
    d.ellipse([s(cx - hgt * 0.09), s(top + hgt * 0.14), s(cx + hgt * 0.09), s(top + hgt * 0.32)], fill=col)
    # body: broad shoulders tapering into robes
    d.polygon(pts([(cx - sw, sy + hgt * 0.06), (cx - sw * 0.3, sy - hgt * 0.02), (cx + sw * 0.3, sy - hgt * 0.02), (cx + sw, sy + hgt * 0.06),
                   (cx + sw * 0.75, top + hgt), (cx - sw * 0.75, top + hgt)]), fill=col)
    # mace (gada) in right hand
    mx = cx + sw * 1.05
    limb(d, (mx, sy + hgt * 0.05), (mx + hgt * 0.04, top + hgt * 0.85), hgt * 0.025, col)
    circ(d, mx - hgt * 0.005, sy, hgt * 0.07, col)
    for sg in (-1, 1):
        ex = cx + sg * hgt * 0.035
        glow(c, ex, top + hgt * 0.215, 30 + 40 * talk, (255, 40, 30), min(1, eyes * (0.8 + 0.2 * math.sin(t * 3) + 0.5 * talk)), 1.5)
        circ(ImageDraw.Draw(c), ex, top + hgt * 0.215, 5, (255, 200, 150, int(255 * eyes)))


def yama_eyes(c, x, y, scale, amt):
    """Yamraj watching from the sky: two burning eyes."""
    glow(c, x, y, 330 * scale, (150, 10, 30), 0.35 * amt)
    for sg in (-1, 1):
        ex = x + sg * 70 * scale
        glow(c, ex, y, 70 * scale, (255, 50, 30), min(1, amt), 1.4)
        d = ImageDraw.Draw(c)
        d.ellipse([s(ex - 26 * scale), s(y - 9 * scale * amt), s(ex + 26 * scale), s(y + 9 * scale * amt)], fill=(255, 210, 160, int(255 * min(1, amt))))


def pop_in(u):
    """0->1 with a little overshoot (ease-out-back)."""
    u = max(0.0, min(1.0, u)); k = 1.9
    return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2


@lru_cache(maxsize=1)
def mandala():
    r = 820
    im = Image.new("RGBA", (s(2 * r), s(2 * r)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx = cy = r
    for ring, (n, rr, pl, pw) in enumerate([(12, 260, 150, 40), (24, 470, 170, 34), (36, 680, 160, 26)]):
        for k in range(n):
            a = 2 * math.pi * k / n
            px, py = cx + math.cos(a) * rr, cy + math.sin(a) * rr
            ux, uy = math.cos(a), math.sin(a)
            p = [(px - ux * pl / 2, py - uy * pl / 2), (px - uy * pw / 2, py + ux * pw / 2), (px + ux * pl / 2, py + uy * pl / 2), (px + uy * pw / 2, py - ux * pw / 2)]
            d.polygon(pts(p), outline=(255, 190, 90, 150), width=s(3))
        d.ellipse([s(cx - rr - pl * 0.6), s(cy - rr - pl * 0.6), s(cx + rr + pl * 0.6), s(cy + rr + pl * 0.6)], outline=(255, 190, 90, 90), width=s(2))
    return im


def put_mandala(c, cx, cy, t, alpha=0.35, speed=4):
    """Draw the mandala straight at the current angle (rotating a 3k-px image every frame was the bottleneck)."""
    lay = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    rot = math.radians(t * speed)
    for n, rr, pl, pw in [(12, 260, 150, 40), (24, 470, 170, 34), (36, 680, 160, 26)]:
        for k in range(n):
            a = 2 * math.pi * k / n + rot
            px, py = cx + math.cos(a) * rr, cy + math.sin(a) * rr
            ux, uy = math.cos(a), math.sin(a)
            p = [(px - ux * pl / 2, py - uy * pl / 2), (px - uy * pw / 2, py + ux * pw / 2), (px + ux * pl / 2, py + uy * pl / 2), (px + uy * pw / 2, py - ux * pw / 2)]
            d.polygon(pts(p), outline=(255, 190, 90, int(150 * alpha)), width=s(3))
        R = rr + pl * 0.6
        d.ellipse([s(cx - R), s(cy - R), s(cx + R), s(cy + R)], outline=(255, 190, 90, int(90 * alpha)), width=s(2))
    c.alpha_composite(lay)


def big_text(c, txt, y, size, col, t_alpha=1.0, stroke=(20, 6, 0)):
    lay = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    f = font(int(size * S))
    w = f.getlength(txt)
    a = int(255 * max(0, min(1, t_alpha)))
    d.text(((CW - w) / 2, s(y)), txt, font=f, fill=(*col, a), stroke_width=int(6 * S), stroke_fill=(*stroke, a), language="hi")
    c.alpha_composite(lay)


# ---------- scenes ----------
def sc_gate(c, lt, dur, t):
    c.paste(sky((14, 6, 26), (80, 18, 24)), (0, 0))
    stars(c, t, 70, 1, 0, 700)
    put_mandala(c, W / 2, 640, t, 0.16)
    gate(c, W / 2, GROUND, 1.25, t)
    ground(c, (10, 6, 10))
    # red light spilling out of the gate onto the ground, so the boy reads against it
    lay = Image.new("RGBA", c.size, (0, 0, 0, 0)); ImageDraw.Draw(lay).polygon(
        pts([(W / 2 - 170, GROUND), (W / 2 + 170, GROUND), (W / 2 + 430, H), (W / 2 - 430, H)]), fill=(200, 40, 20, 95))
    c.alpha_composite(lay)
    glow(c, W / 2, GROUND + 120, 380, (230, 60, 30), 0.5)
    u = ease(lt / max(dur, 1))
    h = lerp(330, 190, u)
    person(ImageDraw.Draw(c), W / 2 + 20, lerp(1700, GROUND + 40, u), h, "walk", t * 6, kid=True)
    fog(c, t, 1130, 70, (220, 120, 120))
    embers(c, t, 35, 5, (255, 120, 60), 200, 880, 1200, 800, 90)


def sc_hook(c, lt, dur, t):
    """Cold open: a small boy, his back to us, facing a towering Yamraj."""
    c.paste(sky((6, 0, 10), (70, 8, 20)), (0, 0))
    stars(c, t, 50, 12, 0, 700)
    put_mandala(c, W / 2, 800, t, 0.12, 3)
    yama(c, W / 2, 520, 1000, t, ease((lt - 0.15) / 0.5), tk("yama"))
    ground(c, (6, 2, 8), hills=False)
    glow(c, W / 2, GROUND - 40, 300, (150, 190, 255), 0.55)
    person(ImageDraw.Draw(c), W / 2, GROUND + 120, 300, "stand", kid=True, eyes=False)
    fog(c, t, 1200, 60, (170, 50, 70))
    embers(c, t, 30, 13, (255, 90, 60), 100, 980, 1400, 1000, 80)


def sc_rewind(c, lt, dur, t):
    """VHS-style rewind back to how it all began."""
    sc_hook(c, max(0.0, 2.0 - lt * 2.5), 2.0, t - lt * 4)
    a = np.array(c)
    for k in range(9):   # torn horizontal bands
        y0 = int((hrand(k, int(t * 12)) * CH)); hgt = int(s(20 + 90 * hrand(k, 5)))
        a[y0:y0 + hgt] = np.roll(a[y0:y0 + hgt], int(s(-120 + 240 * hrand(k, int(t * 12) + 3))), axis=1)
    a[..., 0] = np.roll(a[..., 0], s(10), axis=1); a[..., 2] = np.roll(a[..., 2], -s(10), axis=1)
    a[::s(4)] = (a[::s(4)] * 0.55).astype(np.uint8)
    rgb = a[..., :3].astype(np.float32); rgb = rgb * 0.75 + np.array([10, 40, 60]) * 0.25 + 20
    a[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    c.paste(Image.fromarray(a, "RGBA"), (0, 0))
    d = ImageDraw.Draw(c)
    for k in range(2):   # rewind icon
        x0 = 120 + k * 60
        d.polygon(pts([(x0 + 60, 260), (x0 + 60, 340), (x0, 300)]), fill=(255, 255, 255, 230))
    big_text(c, "कुछ दिन पहले...", 760, 96, (255, 255, 255), ease(lt / 0.3), (0, 20, 40))


def yajna_base(c, t, father_pose="sit", boy=True, boy_pose="stand", fire_x=470):
    c.paste(sky((10, 10, 34), (95, 42, 14)), (0, 0))
    stars(c, t, 80, 2, 0, 800)
    ground(c, (12, 8, 8), seed=4)
    fire(c, fire_x, GROUND + 40, 120, t)
    d = ImageDraw.Draw(c)
    fe = (255, 80, 40) if father_pose == "raise" else (255, 230, 190)
    if father_pose == "sit":
        person(d, fire_x - 260, GROUND + 90, 430, "sit", bun=True, facing=1, talk=tk("father"), eye_col=fe, seed=3)
    else:
        person(d, fire_x - 250, GROUND + 110, 470, father_pose, bun=True, facing=1, talk=tk("father"), eye_col=fe, seed=3)
    if boy:
        person(d, fire_x + 330, GROUND + 100, 300, boy_pose, kid=True, facing=-1, talk=tk("boy"), seed=7)
    embers(c, t, 45, 3, (255, 160, 60), fire_x - 140, fire_x + 140, GROUND, 900, 160)


def sc_yajna(c, lt, dur, t):
    yajna_base(c, t, boy=False)
    d = ImageDraw.Draw(c)
    for k, x in enumerate((730, 960)):
        cow(d, x + 12 * math.sin(t * 0.4 + k), GROUND + 10 + k * 30, 290, facing=-1, t=t)


def sc_ask(c, lt, dur, t):
    yajna_base(c, t, boy=True, boy_pose="ask")


def sc_anger(c, lt, dur, t):
    shake = max(0.0, 1 - lt / 1.2)
    yajna_base(c, t * 1.6, father_pose="raise", boy=True, boy_pose="stand")
    flash = max(0.0, 1 - lt / 0.9)
    lay = Image.new("RGBA", c.size, (255, 40, 10, int(140 * flash + 50)))
    c.alpha_composite(lay)
    if shake > 0:
        dx, dy = int(s(18 * shake * math.sin(t * 70))), int(s(12 * shake * math.cos(t * 55)))
        c.paste(c.transform(c.size, Image.AFFINE, (1, 0, dx, 0, 1, dy)), (0, 0))


def sc_journey(c, lt, dur, t):
    c.paste(sky((4, 6, 26), (36, 30, 80)), (0, 0))
    stars(c, t, 120, 4, 0, 950)
    hy = 980
    glow(c, W / 2, hy - 10, 220, (220, 30, 20), 0.7)
    d = ImageDraw.Draw(c)
    d.rectangle([0, s(hy), CW, CH], fill=(10, 8, 16, 255))
    d.polygon(pts([(W / 2 - 18, hy), (W / 2 + 18, hy), (W / 2 + 560, H), (W / 2 - 560, H)]), fill=(38, 30, 42, 255))
    for k in range(14):  # stones moving toward camera
        u = ((k / 14) + lt * 0.18) % 1.0
        y = hy + (H - hy) * u ** 2.2
        half = 18 + 540 * u ** 2.2
        for sg in (-1, 1):
            circ(d, W / 2 + sg * half * 0.8, y, 3 + 14 * u ** 2, (70, 60, 76, 255))
    u = ease(lt / max(dur, 1))
    person(d, W / 2, lerp(1560, 1180, u), lerp(420, 190, u), "walk", t * 5, kid=True)
    fog(c, t, 1000, 45)


def sc_wait(c, lt, dur, t):
    cyc = (lt / max(dur, 1)) * 3
    day = 0.5 - 0.5 * math.cos(2 * math.pi * cyc)
    c.paste(sky(lerpc((6, 6, 28), (70, 120, 190), day), lerpc((40, 26, 60), (250, 170, 110), day), cache=False), (0, 0))
    if day < 0.5: stars(c, t, 80, 6, 0, 900)
    ph = cyc % 1.0
    ax, ay = lerp(100, W - 100, ph), 900 - 560 * math.sin(math.pi * ph)
    if day >= 0.5 or ph < 0.25 or ph > 0.75:
        glow(c, ax, ay, 170, (255, 220, 140) if day > 0.4 else (200, 210, 255), 0.8)
        circ(ImageDraw.Draw(c), ax, ay, 55, (255, 236, 180, 255) if day > 0.4 else (230, 235, 255, 255))
    gate(c, 760, GROUND, 0.9, t, 0.7)
    ground(c, (10, 6, 12))
    person(ImageDraw.Draw(c), 330, GROUND + 70, 330, "sit", kid=True, facing=1, seed=5)
    big_text(c, f"दिन {'१२३'[min(2, int(cyc))]}", 430, 92, (255, 214, 120))


def sc_yama(c, lt, dur, t):
    c.paste(sky((4, 0, 10), (50, 4, 24)), (0, 0))
    stars(c, t, 40, 8, 0, 600)
    rise = ease(lt / 1.6)
    yama(c, W / 2, lerp(520, 260, rise), 1050, t, rise, tk("yama"))
    ground(c, (6, 2, 8), hills=False)
    glow(c, 830, GROUND + 40, 200, (150, 190, 255), 0.4)
    person(ImageDraw.Draw(c), 830, GROUND + 140, 260, "stand", kid=True, facing=-1, seed=9)
    fog(c, t, 1180, 60, (160, 60, 90))


def sc_question(c, lt, dur, t):
    c.paste(sky((2, 2, 10), (18, 18, 44)), (0, 0))
    stars(c, t, 60, 9, 0, 900)
    layer_poly(c, [[(W / 2 - 60, 0), (W / 2 + 60, 0), (W / 2 + 330, GROUND + 120), (W / 2 - 330, GROUND + 120)]], (255, 240, 200, 38))
    ground(c, (6, 6, 12), hills=False)
    glow(c, W / 2, GROUND + 100, 300, (255, 230, 170), 0.35)
    person(ImageDraw.Draw(c), W / 2, GROUND + 110, 380, "stand", kid=True, facing=1, front=True, talk=tk("boy"), seed=2)
    pulse = 0.85 + 0.15 * math.sin(t * 4)
    glow(c, W / 2, 700, 260 * pulse, (120, 160, 255), 0.6)
    ln = [l for l in scene_lines("question") if l.get("who") == "boy"]
    qa = ease((t - ln[0]["start"]) / 0.4) if ln else ease(lt / 0.6)
    big_text(c, "?", 520, 300 * pulse * (0.6 + 0.4 * pop_in(qa)), (220, 235, 255), qa, (10, 20, 60))


def tempt_world(c, t, lt, line, gold=1.0, frozen=None):
    """Yamraj's offers appear phrase by phrase: gold -> kingdom -> long life."""
    p = phrase_idx(line, t) if line else 3
    since = lambda k: (t - line["ph"][k]) if line and k < len(line["ph"]) else 99.0
    c.paste(sky(lerpc((14, 12, 20), (40, 22, 6), gold), lerpc((40, 36, 50), (150, 96, 20), gold), cache=gold >= 0.999), (0, 0))
    yama_eyes(c, W / 2, 420, 1.6, (0.45 + 0.7 * tk("yama")) * (0.5 + 0.5 * gold))
    d = ImageDraw.Draw(c)
    pal = (30, 16, 6, 255)
    if p >= 2:   # kingdom: palaces rise out of the ground
        u = pop_in(since(2) / 0.6)
        for k, (x, w2, h2) in enumerate([(160, 120, 300), (380, 160, 420), (700, 170, 460), (930, 120, 320)]):
            hh = h2 * u
            d.rectangle([s(x - w2 / 2), s(GROUND - hh), s(x + w2 / 2), s(GROUND)], fill=pal)
            circ(d, x, GROUND - hh, w2 * 0.45, pal)
            d.polygon(pts([(x - 8, GROUND - hh - w2 * 0.45), (x + 8, GROUND - hh - w2 * 0.45), (x, GROUND - hh - w2 * 0.45 - 70)]), fill=pal)
            glow(c, x, GROUND - hh - w2 * 0.45 - 70, 40, (255, 220, 120), 0.8 * gold)
        d = ImageDraw.Draw(c)
    ground(c, lerpc((10, 8, 12), (24, 12, 4), gold), hills=False)
    d = ImageDraw.Draw(c)
    if p >= 1:   # gold: coins pour from the sky
        tt = since(1) if frozen is None else frozen
        for i in range(70):
            x = hrand(i, 11) * W
            y = -80 + (hrand(i, 12) * 600 + tt * (520 + 300 * hrand(i, 13))) % (GROUND + 200)
            rot = abs(math.cos((t if frozen is None else frozen) * (2 + 3 * hrand(i, 14)) + i))
            r = 16 + 14 * hrand(i, 15)
            a = int(255 * gold)
            d.ellipse([s(x - r * rot - 1), s(y - r), s(x + r * rot + 1), s(y + r)], fill=(255, 200, 60, a), outline=(170, 110, 20, a), width=s(2))
    if p >= 3:   # long life: a glowing hourglass
        u = pop_in(since(3) / 0.5)
        hx, hy, hs = W / 2, 640, 110 * u
        glow(c, hx, hy, 260 * u, (255, 210, 120), 0.7 * gold)
        d = ImageDraw.Draw(c)
        gcol = (255, 214, 120, int(255 * gold))
        d.polygon(pts([(hx - hs * 0.6, hy - hs), (hx + hs * 0.6, hy - hs), (hx, hy)]), fill=gcol)
        d.polygon(pts([(hx - hs * 0.6, hy + hs), (hx + hs * 0.6, hy + hs), (hx, hy)]), fill=gcol)
        d.rectangle([s(hx - hs * 0.75), s(hy - hs * 1.1), s(hx + hs * 0.75), s(hy - hs * 0.98)], fill=gcol)
        d.rectangle([s(hx - hs * 0.75), s(hy + hs * 0.98), s(hx + hs * 0.75), s(hy + hs * 1.1)], fill=gcol)
    if p >= 0 and line and since(0) < 0.5:   # 'ye mat poochho!' — red flash
        c.alpha_composite(Image.new("RGBA", c.size, (255, 30, 10, int(110 * (1 - since(0) / 0.5)))))


def sc_tempt(c, lt, dur, t):
    ln = scene_lines("tempt")
    tempt_world(c, t, lt, ln[0] if ln else None)
    glow(c, W / 2, GROUND - 80, 240, (255, 255, 230), 0.45)
    person(ImageDraw.Draw(c), W / 2, GROUND + 120, 360, "stand", kid=True, front=True, seed=4)


def sc_refuse(c, lt, dur, t):
    """'Nahin.' The boy shakes his head; the gold freezes and drains of colour."""
    tl = scene_lines("tempt")
    ln = scene_lines("refuse")
    tempt_world(c, t, lt, None, gold=1 - 0.8 * ease(lt / 1.2), frozen=(tl[0]["end"] - tl[0]["ph"][1] + 0.4) if tl else 3.0)
    shake = 0.0
    if ln:
        dt = t - ln[0]["start"]
        if 0 <= dt < 0.9: shake = 14 * math.sin(dt * 22) * (1 - dt / 0.9)
    glow(c, W / 2, GROUND - 120, 300, (150, 190, 255), 0.6)
    person(ImageDraw.Draw(c), W / 2, GROUND + 120, 400, "stand", kid=True, front=True, talk=tk("boy"), head_dx=shake, seed=4)


def sc_atman(c, lt, dur, t):
    c.paste(sky((8, 14, 50), (120, 90, 60)), (0, 0))
    cx, cy = W / 2, 640
    rays = []
    for k in range(18):
        a = 2 * math.pi * k / 18 + t * 0.15
        rays.append([(cx, cy), (cx + math.cos(a - 0.06) * 1500, cy + math.sin(a - 0.06) * 1500), (cx + math.cos(a + 0.06) * 1500, cy + math.sin(a + 0.06) * 1500)])
    layer_poly(c, rays, (255, 230, 160, 34))
    put_mandala(c, cx, cy, t, 0.3, 6)
    p = 0.9 + 0.1 * math.sin(t * 3)
    glow(c, cx, cy, 420 * p, (255, 220, 140), 0.9)
    glow(c, cx, cy, 160 * p, (255, 255, 240), 1.0, 1.2)
    ground(c, (14, 10, 20), seed=7)
    person(ImageDraw.Draw(c), cx, GROUND + 110, 380, "meditate", kid=True, facing=1, eyes=False)
    ya = tk("yama")
    if ya > 0 or any(l.get("who") == "yama" and l["start"] - 0.3 <= t for l in scene_lines("atman")):
        yama_eyes(c, cx, 300, 1.2, 0.35 + 0.65 * ya)
    big_text(c, "न जायते म्रियते वा विपश्चित्", 1000, 58, (255, 226, 150), ease((lt - 2.0) / 1.0))


@lru_cache(maxsize=1)
def mountains():
    layers = []
    for L, (base, amp, col) in enumerate([(1050, 220, (70, 40, 70)), (1150, 170, (40, 22, 44)), (1250, 120, (16, 10, 20))]):
        p = [(0, H)]
        for i in range(0, W + 40, 40):
            p.append((i, base - amp * (0.5 + 0.5 * math.sin(i / 160 + L * 2)) * (0.7 + 0.3 * hrand(i, L))))
        p.append((W, H)); layers.append((p, col))
    return layers


def sc_moral(c, lt, dur, t):
    u = ease(lt / max(dur, 1))
    c.paste(sky(lerpc((30, 24, 80), (90, 120, 200), u), lerpc((200, 90, 60), (255, 190, 110), u), cache=False), (0, 0))
    sy = lerp(1150, 820, u)
    glow(c, W / 2, sy, 520, (255, 190, 100), 0.8)
    circ(ImageDraw.Draw(c), W / 2, sy, 110, (255, 230, 160, 255))
    d = ImageDraw.Draw(c)
    for p, col in mountains():
        d.polygon(pts(p), fill=col + (255,))
    d.polygon(pts([(W / 2 - 220, H), (W / 2 - 40, 1120), (W / 2 + 40, 1120), (W / 2 + 220, H)]), fill=(10, 6, 12, 255))
    person(d, W / 2, 1125, 300, "stand", kid=True, facing=1)


def sc_cta(c, lt, dur, t):
    c.paste(sky((22, 8, 32), (100, 34, 20)), (0, 0))
    put_mandala(c, W / 2, 700, t, 0.5, 8)
    glow(c, W / 2, 700, 380, (255, 170, 60), 0.55)
    big_text(c, "नचिकेता", 540, 150, (255, 214, 120), ease(lt / 0.5))
    a = ease((lt - 0.6) / 0.5)
    lay = Image.new("RGBA", c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    bw, by = 520, 1020
    pop = 1 + 0.04 * math.sin(t * 5)
    d.rounded_rectangle([s(W / 2 - bw / 2 * pop), s(by), s(W / 2 + bw / 2 * pop), s(by + 130 * pop)], s(65), fill=(255, 176, 40, int(255 * a)))
    f = font(int(70 * S)); txt = "फ़ॉलो करें"
    d.text(((CW - f.getlength(txt)) / 2, s(by + 14)), txt, font=f, fill=(40, 10, 0, int(255 * a)), language="hi")
    f2 = font(int(46 * S), False); h2 = "@drip.bridge"
    d.text(((CW - f2.getlength(h2)) / 2, s(by + 160)), h2, font=f2, fill=(255, 230, 200, int(230 * a)))
    c.alpha_composite(lay)
    embers(c, t, 40, 9, (255, 190, 90), 100, 980, 1900, 1700, 120)


SCENES = {"hook": sc_hook, "rewind": sc_rewind, "refuse": sc_refuse, "gate": sc_gate, "yajna": sc_yajna, "ask": sc_ask, "anger": sc_anger, "journey": sc_journey, "wait": sc_wait,
          "yama": sc_yama, "question": sc_question, "tempt": sc_tempt, "atman": sc_atman, "moral": sc_moral, "cta": sc_cta}


# camera framing per scene: "wide" shot, plus a close-up for whoever speaks (x, y, zoom)
FOCUS = {
    "hook": {"wide": (540, 860, 1.0)},
    "yajna": {"wide": (600, 1060, 1.04)},
    "ask": {"wide": (470, 1080, 1.15), "boy": (760, 1130, 1.55)},
    "anger": {"wide": (470, 1080, 1.1), "father": (330, 1010, 1.5)},
    "journey": {"wide": (540, 1200, 1.0)},
    "yama": {"wide": (540, 900, 1.0), "yama": (540, 650, 1.38)},
    "question": {"wide": (540, 960, 1.02), "boy": (540, 1000, 1.45)},
    "tempt": {"wide": (540, 900, 1.0)},
    "refuse": {"wide": (540, 1040, 1.25), "boy": (540, 1080, 1.45)},
    "atman": {"wide": (540, 900, 1.0), "yama": (540, 800, 1.12)},
}


def _xyz(F, line):
    return F.get(line.get("who"), F["wide"]) if line else F["wide"]


def shot(name, lt, dur, t):
    F = FOCUS.get(name, {"wide": (540, 960, 1.0)}); F.setdefault("wide", (540, 960, 1.0))
    lines = scene_lines(name)
    prev = act = None
    for l in lines:
        if l["start"] - 0.15 <= t: prev, act = act, l
    cur = _xyz(F, act); pv = _xyz(F, prev) if prev else F["wide"]
    u = ease((t - act["start"] + 0.15) / 0.45) if act else 1.0
    x, y, z = (lerp(a, b, u) for a, b in zip(pv, cur))
    z *= 1 + 0.05 * min(1.0, lt / max(dur, 0.1))     # never static: slow push-in
    sx = sy = 0.0
    for l in lines:
        if l["start"] - 0.05 > t: continue
        if l.get("punch"):
            last = max([p for p in l.get("ph", []) if p <= t] or [None], key=lambda v: -1 if v is None else v)
            if last is not None and t - last < 1.0: z *= 1 + 0.08 * math.exp(-(t - last) * 6)
        cue = l.get("cue")
        at = l["end"] + 0.1 if cue == "sting" else l["start"]
        if cue in ("boom", "hit", "sting", "dhum") and 0 <= t - at < 1.5:
            k = math.exp(-(t - at) * 5)
            z *= 1 + (0.14 if cue in ("hit", "sting") else 0.08) * k
            if cue in ("hit", "sting"): sx, sy = 16 * k * math.sin(t * 80), 12 * k * math.cos(t * 63)
    if name == "hook": z *= 1 + 0.22 * math.exp(-t * 4)   # slam-in on the very first frame
    return x + sx, y + sy, z


def draw_scene(name, lt, dur, t, ctx):
    _G["ctx"], _G["t"] = ctx, t
    c = Image.new("RGBA", (CW, CH), (0, 0, 0, 255))
    SCENES[name](c, lt, dur, t)
    x, y, z = shot(name, lt, dur, t)
    cw, chh = W / z, H / z
    x0 = min(max(x - cw / 2, 0), W - cw); y0 = min(max(y - chh / 2, 0), H - chh)
    return c.convert("RGB").resize((W, H), Image.BICUBIC, box=(x0 * S, y0 * S, (x0 + cw) * S, (y0 + chh) * S), reducing_gap=2.0)
