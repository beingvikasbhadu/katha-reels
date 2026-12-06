"""Character rig v2 — a parametric library of flat-vector Indian-mythology puppets.
Bodies: man, elder, boy, woman, girl, monkey (Hanuman), demon. Headgear, jewellery, cloth colours, held items,
extra arms (Vishnu/Durga), ten heads (Ravana), tail, third eye, snake, kavach armour.
A cast entry is either {"preset": "krishna"} or a dict of the fields in make_spec(). Drawn with puppet.py's kit.
"""
import math
from puppet import Pen, glow, lerp, hrand, mix, clamp, catmull, oval, capsule, crescent

SKIN = {"fair": ((232, 186, 150), (198, 148, 112)), "wheat": ((216, 156, 110), (180, 120, 82)), "brown": ((192, 126, 84), (156, 94, 60)),
        "dark": ((142, 92, 64), (110, 68, 46)), "blue": ((84, 130, 200), (60, 100, 164)), "lightblue": ((122, 172, 222), (92, 138, 188)),
        "shiva": ((156, 182, 206), (120, 146, 172)), "yama": ((72, 98, 140), (50, 70, 108)), "green": ((92, 132, 92), (66, 100, 66)),
        "purple": ((112, 72, 122), (82, 50, 92)), "red": ((172, 72, 62), (132, 50, 42)), "gold": ((238, 182, 92), (204, 142, 62)),
        "orange": ((206, 112, 56), (170, 84, 38)), "grey": ((120, 120, 128), (90, 90, 98))}
CLOTH = {"white": ((246, 240, 228), (212, 202, 186)), "red": ((172, 28, 40), (122, 16, 28)), "saffron": ((246, 150, 42), (208, 110, 24)),
         "yellow": ((246, 202, 60), (206, 160, 30)), "blue": ((42, 72, 162), (28, 50, 122)), "green": ((42, 132, 82), (28, 98, 58)),
         "black": ((42, 34, 46), (22, 18, 26)), "purple": ((112, 42, 132), (82, 26, 98)), "pink": ((236, 112, 152), (198, 78, 118)),
         "maroon": ((122, 22, 42), (86, 14, 30)), "orange": ((240, 122, 42), (200, 90, 26)), "teal": ((32, 132, 142), (22, 98, 106)),
         "brown": ((132, 82, 52), (98, 58, 36)), "tiger": ((232, 152, 52), (186, 110, 30)), "gold": ((238, 188, 72), (178, 126, 38)),
         "grey": ((152, 152, 158), (112, 112, 118)), "cream": ((240, 226, 196), (210, 192, 160))}
HAIR = {"black": (24, 18, 22), "white": (232, 230, 224), "brown": (86, 54, 34), "grey": (160, 158, 156), "red": (150, 40, 30)}
GOLD, GOLD_D = (238, 188, 72), (178, 124, 38)

BODIES = ("man", "elder", "boy", "woman", "girl", "monkey", "demon")
HEADS = ("mukut", "krishna", "band", "jata", "shiva", "turban", "shikha", "sage", "hair", "horns", "tiara", "veil", "bun")
ITEMS = ("kavach", "crown", "bow", "trident", "mace", "sword", "chakra", "conch", "lotus", "flute", "kamandalu", "staff", "shield", "axe", "diya", "none")

PRESETS = {
    "krishna": dict(body="man", skin="blue", head="krishna", dhoti="yellow", top="green", jewelry="royal", halo="gold", tilak="u", item_l="flute", young=True),
    "ram": dict(body="man", skin="lightblue", head="mukut", dhoti="yellow", top="saffron", jewelry="royal", halo="gold", tilak="u", item_l="bow", quiver=True),
    "lakshman": dict(body="man", skin="fair", head="mukut", dhoti="saffron", top="yellow", jewelry="royal", tilak="u", item_l="bow", quiver=True),
    "sita": dict(body="woman", skin="fair", head="tiara", saree="red", blouse="gold", jewelry="royal", halo="gold"),
    "hanuman": dict(body="monkey", skin="orange", head="band", dhoti="red", top="saffron", jewelry="royal", item_l="mace", tail=True, halo="gold"),
    "ravana": dict(body="demon", skin="dark", head="mukut", dhoti="maroon", top="black", jewelry="royal", heads=10, mustache=True, item_r="sword", fangs=False),
    "shiva": dict(body="man", skin="shiva", head="shiva", dhoti="tiger", top="none", jewelry="beads", third_eye=True, snake=True, item_l="trident", halo="blue", tilak="3"),
    "parvati": dict(body="woman", skin="wheat", head="tiara", saree="red", blouse="green", jewelry="royal", halo="gold", item_r="lotus"),
    "vishnu": dict(body="man", skin="blue", head="mukut", dhoti="yellow", top="red", jewelry="royal", arms=4, item_l="mace", item_ur="chakra", item_ul="conch", halo="gold", tilak="u"),
    "lakshmi": dict(body="woman", skin="fair", head="tiara", saree="pink", blouse="gold", jewelry="royal", item_r="lotus", halo="gold"),
    "durga": dict(body="woman", skin="wheat", head="mukut", saree="red", blouse="gold", jewelry="royal", arms=4, item_l="trident", item_r="sword", item_ur="chakra", item_ul="conch", halo="red"),
    "brahma_sage": dict(body="elder", skin="wheat", head="sage", dhoti="white", top="saffron", beard="white", item_l="kamandalu", tilak="3"),
    "arjun": dict(body="man", skin="wheat", head="mukut", dhoti="red", top="gold", jewelry="royal", item_l="bow", quiver=True, tilak="u", mustache=False),
    "karna": dict(body="man", skin="fair", head="mukut", dhoti="maroon", top="black", jewelry="royal", armor=True, item_l="bow", quiver=True, halo="gold", tilak="u"),
    "bhishma": dict(body="elder", skin="wheat", head="band", dhoti="white", top="white", jewelry="royal", beard="white", hair="white", item_l="bow"),
    "drona": dict(body="elder", skin="brown", head="sage", dhoti="saffron", top="white", beard="white", hair="white", item_l="bow", tilak="3"),
    "yudhishthira": dict(body="man", skin="wheat", head="mukut", dhoti="white", top="gold", jewelry="royal", beard="black", item_l="staff"),
    "bhima": dict(body="man", skin="brown", head="band", dhoti="green", top="none", jewelry="royal", mustache=True, item_l="mace", broad=True),
    "duryodhana": dict(body="man", skin="wheat", head="mukut", dhoti="maroon", top="black", jewelry="royal", mustache=True, item_l="mace", broad=True),
    "draupadi": dict(body="woman", skin="dark", head="tiara", saree="maroon", blouse="gold", jewelry="royal"),
    "kunti": dict(body="woman", skin="wheat", head="veil", saree="white", blouse="cream", jewelry="simple"),
    "gandhari": dict(body="woman", skin="fair", head="veil", saree="purple", blouse="gold", jewelry="simple", blindfold=True),
    "indra": dict(body="man", skin="fair", head="mukut", dhoti="blue", top="gold", jewelry="royal", item_l="trident", halo="gold"),
    "yama": dict(body="man", skin="yama", head="mukut", dhoti="red", top="black", jewelry="royal", mustache=True, item_l="mace", halo="red", tilak="flame", broad=True),
    "surya": dict(body="man", skin="gold", head="mukut", dhoti="orange", top="red", jewelry="royal", halo="gold", item_r="lotus"),
    "narada": dict(body="man", skin="fair", head="shikha", dhoti="white", top="saffron", jewelry="beads", item_l="staff", tilak="u", beard="none"),
    "sage": dict(body="elder", skin="brown", head="sage", dhoti="white", top="saffron", beard="white", hair="white", jewelry="beads", item_l="kamandalu", tilak="3"),
    "king": dict(body="man", skin="wheat", head="mukut", dhoti="maroon", top="gold", jewelry="royal", mustache=True, beard="black"),
    "queen": dict(body="woman", skin="fair", head="tiara", saree="purple", blouse="gold", jewelry="royal"),
    "prince": dict(body="man", skin="wheat", head="band", dhoti="blue", top="gold", jewelry="royal", young=True),
    "princess": dict(body="woman", skin="fair", head="tiara", saree="pink", blouse="gold", jewelry="royal"),
    "brahmin_boy": dict(body="boy", skin="brown", head="shikha", dhoti="white", top="saffron", jewelry="beads", tilak="u"),
    "boy": dict(body="boy", skin="wheat", head="hair", dhoti="yellow", top="none", jewelry="simple"),
    "girl": dict(body="girl", skin="wheat", head="hair", saree="pink", blouse="yellow", jewelry="simple"),
    "prahlad": dict(body="boy", skin="fair", head="shikha", dhoti="yellow", top="saffron", jewelry="beads", tilak="u", halo="gold"),
    "dhruva": dict(body="boy", skin="wheat", head="hair", dhoti="saffron", top="none", jewelry="beads", tilak="u"),
    "ekalavya": dict(body="man", skin="dark", head="hair", dhoti="brown", top="none", jewelry="beads", item_l="bow", quiver=True, feather=True, young=True),
    "demon": dict(body="demon", skin="purple", head="horns", dhoti="black", top="none", jewelry="simple", fangs=True, item_r="sword", mustache=True),
    "soldier": dict(body="man", skin="wheat", head="turban", dhoti="red", top="none", jewelry="simple", item_l="shield", item_r="sword", mustache=True),
    "villager": dict(body="man", skin="brown", head="turban", dhoti="white", top="none", jewelry="none"),
    "village_woman": dict(body="woman", skin="brown", head="veil", saree="orange", blouse="green", jewelry="simple"),
    "savitri": dict(body="woman", skin="wheat", head="tiara", saree="yellow", blouse="red", jewelry="royal"),
    "nachiketa": dict(body="boy", skin="brown", head="shikha", dhoti="white", top="saffron", jewelry="beads", tilak="u"),
    "vajashravas": dict(body="elder", skin="brown", head="sage", dhoti="white", top="saffron", beard="white", hair="white", jewelry="beads", tilak="3"),
}


def make_spec(cast):
    p = dict(PRESETS.get(cast.get("preset", ""), {})); p.update({k: v for k, v in cast.items() if k != "preset"})
    body = p.get("body", "man") if p.get("body") in BODIES else "man"
    kid = body in ("boy", "girl"); fem = body in ("woman", "girl")
    sk = SKIN.get(p.get("skin"), SKIN["wheat"])
    def cl(name, default):
        return CLOTH.get(p.get(name), CLOTH[default])
    d, top, saree, blouse = cl("dhoti", "white"), p.get("top", "saffron"), cl("saree", "red"), cl("blouse", "gold")
    t = CLOTH.get(top, CLOTH["saffron"])
    head = p.get("head") if p.get("head") in HEADS else ("hair" if not kid else "shikha")
    beard = p.get("beard", "white" if body == "elder" else "none")
    hair = HAIR.get(p.get("hair"), HAIR["white"] if body == "elder" else HAIR["black"])
    royal = p.get("jewelry", "simple") == "royal"
    sp = dict(body=body, kid=kid, fem=fem, skin=sk[0], dk=sk[1], lip=(196, 70, 80) if fem else mix(sk[1], (90, 30, 30), 0.4),
              hair=hair, hair_dk=mix(hair, (0, 0, 0), 0.25) if hair != HAIR["white"] else (190, 188, 182),
              brow=hair if hair != HAIR["white"] or body == "elder" else (30, 22, 20),
              dhoti=d[0], dhoti_dk=d[1], hem=GOLD if royal else mix(d[1], (180, 40, 40), 0.5),
              sash=t[0], sash_dk=t[1], sash_hem=GOLD if royal else (196, 40, 40), top=top != "none" and not fem,
              saree=saree[0], saree_dk=saree[1], blouse=blouse[0], blouse_dk=blouse[1],
              beads=(118, 58, 34), gold=GOLD, gold_dk=GOLD_D, gem=(214, 30, 44), gem2=(30, 150, 90),
              head=head, royal=royal, jewelry=p.get("jewelry", "simple"), beard=beard if beard in HAIR else "none",
              beard_col=HAIR.get(beard, HAIR["white"]), mustache=bool(p.get("mustache")) or (beard in HAIR and beard != "none"),
              tilak=p.get("tilak", "none"), iris=(150, 20, 20) if body == "demon" else (74, 44, 26),
              broad=bool(p.get("broad")) or body == "demon", young=bool(p.get("young")),
              halo={"gold": (255, 196, 90), "red": (220, 50, 40), "blue": (120, 170, 255)}.get(p.get("halo")),
              arms=4 if p.get("arms") == 4 else 2, heads=10 if p.get("heads") == 10 else 1, tail=bool(p.get("tail")) or body == "monkey",
              third_eye=bool(p.get("third_eye")), snake=bool(p.get("snake")), armor=bool(p.get("armor")), quiver=bool(p.get("quiver")),
              feather=bool(p.get("feather")), fangs=bool(p.get("fangs")) or (body == "demon" and p.get("fangs") is not False),
              blindfold=bool(p.get("blindfold")), tiger=p.get("dhoti") == "tiger",
              item_l=p.get("item_l", "none"), item_r=p.get("item_r", "none"), item_ul=p.get("item_ul", "chakra"), item_ur=p.get("item_ur", "conch"),
              muzzle=(240, 196, 150))
    return sp


def tinted(sp, tint):
    if not tint: return sp
    tc, amt = tint
    return {k: (mix(v, tc, amt) if isinstance(v, tuple) and len(v) == 3 and all(isinstance(q, int) for q in v) else v) for k, v in sp.items()}


PROP = {
    "kid": dict(head=0.19, hw=0.072, sh=0.77, chest=0.69, waist=0.53, hip=0.47, knee=0.25, sw=0.112, ww=0.08, hpw=0.09, ua=0.16, fa=0.145, arm_w=0.042, hand=0.07),
    "man": dict(head=0.145, hw=0.055, sh=0.82, chest=0.72, waist=0.56, hip=0.5, knee=0.27, sw=0.13, ww=0.085, hpw=0.095, ua=0.19, fa=0.165, arm_w=0.045, hand=0.068),
    "fem": dict(head=0.145, hw=0.053, sh=0.82, chest=0.72, waist=0.57, hip=0.5, knee=0.27, sw=0.112, ww=0.068, hpw=0.1, ua=0.185, fa=0.16, arm_w=0.037, hand=0.062),
}


def props_of(sp):
    B = dict(PROP["kid" if sp["kid"] else ("fem" if sp["fem"] else "man")])
    if sp["broad"]: B.update(sw=0.15, ww=0.095, hpw=0.105, arm_w=0.05)
    return B


R = (0.13, -0.08, "relax", None)
HOLD = (0.12, 0.02, "fist", None)
POSES = {
    "rest": {1: R, -1: R},
    "hold": {1: R, -1: HOLD},
    "hold2": {1: HOLD, -1: HOLD},
    "hips": {1: (0.75, -2.1, "fist", None), -1: (0.75, -2.1, "fist", None)},
    "ask": {1: (0.42, 1.0, "open", None), -1: HOLD},
    "askL": {-1: (0.42, 1.0, "open", None), 1: R},
    "offer": {1: (0.55, 0.8, "open", None), -1: HOLD},
    "point": {1: (1.5, 0.05, "point", None), -1: HOLD},
    "pointL": {-1: (1.5, 0.05, "point", None), 1: R},
    "stop": {1: (0.3, 2.55, "open", math.pi), -1: HOLD},
    "bless": {1: (0.15, 2.95, "open", math.pi), -1: HOLD},
    "heart": {1: ("ik", "chest", 0.035, 0.0, "open", math.pi), -1: HOLD},
    "namaste": {1: ("ik", "chest", 0.012, 0.03, "open", math.pi), -1: ("ik", "chest", -0.012, 0.03, "open", math.pi)},
    "arms_up": {1: (2.5, 0.25, "open", None), -1: (2.5, 0.25, "open", None)},
    "think": {1: ("ik", "chin", 0.02, -0.005, "fist", None), -1: ("ik", "waist", 0.07, 0.06, "fist", None)},
    "shrug": {1: (0.6, 1.5, "open", None), -1: (0.6, 1.5, "open", None)},
    "fight": {1: (2.3, 0.6, "fist", None), -1: (0.9, 1.2, "fist", None)},
    "archer": {-1: (1.5, 0.0, "fist", None), 1: (1.35, -2.35, "fist", None)},
    "flute": {1: ("ik", "mouth", -0.1, -0.01, "fist", None), -1: ("ik", "mouth", -0.32, 0.015, "fist", None)},
    "weep": {1: ("ik", "eyes", 0.04, -0.01, "open", math.pi), -1: ("ik", "eyes", -0.04, -0.01, "open", math.pi)},
    "knees": {1: (0.28, 0.5, "relax", None), -1: (0.28, 0.5, "relax", None)},
    "dhyana": {1: (0.15, -0.9, "open", None), -1: (0.15, -0.9, "open", None)},
}
UPPER = {1: (1.95, 0.75, "fist", None), -1: (1.95, 0.75, "fist", None)}   # Vishnu/Durga's second pair of arms


def ik(sho, tgt, ua, fa, sg):
    """Two-bone IK -> (shoulder angle, elbow bend) in this rig's convention; elbow goes outward/down."""
    dx, dy = tgt[0] - sho[0], tgt[1] - sho[1]
    d = clamp(math.hypot(dx, dy), abs(ua - fa) + 1e-3, ua + fa - 1e-3)
    base = math.atan2(dy, dx)
    A = math.acos(clamp((ua * ua + d * d - fa * fa) / (2 * ua * d), -1, 1))
    best = None
    for s2 in (1, -1):
        el = (sho[0] + math.cos(base + s2 * A) * ua, sho[1] + math.sin(base + s2 * A) * ua)
        score = sg * (el[0] - sho[0]) + 0.5 * (el[1] - sho[1])
        if best is None or score > best[0]: best = (score, el)
    el = best[1]
    wr = (el[0] + (tgt[0] - el[0]) * fa / max(1e-6, math.hypot(tgt[0] - el[0], tgt[1] - el[1])), el[1] + (tgt[1] - el[1]) * fa / max(1e-6, math.hypot(tgt[0] - el[0], tgt[1] - el[1])))
    a = math.atan2(sg * (el[0] - sho[0]), el[1] - sho[1])
    a2 = math.atan2(sg * (wr[0] - el[0]), wr[1] - el[1])
    return a, a2 - a


def arms_of(p): return POSES.get(p, POSES["rest"]) if isinstance(p, str) else p


def blend_arms(p1, p2, u):
    a, b = arms_of(p1), arms_of(p2); u = clamp(u)
    out = {}
    if any(isinstance(q[sg][0], str) for q in (a, b) for sg in (1, -1)):
        return b if u > 0.5 else a
    for sg in (1, -1):
        a1, e1, h1, ha1 = a[sg]; a2, e2, h2, ha2 = b[sg]
        ha = None if ha1 is None and ha2 is None else lerp(ha1 if ha1 is not None else a1 + e1, ha2 if ha2 is not None else a2 + e2, u)
        out[sg] = (lerp(a1, a2, u), lerp(e1, e2, u), h2 if u > 0.5 else h1, ha)
    return out


# ---------- hands, arms, items ----------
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
        for b0, L in [(-0.3, 0.42), (-0.1, 0.52), (0.1, 0.55), (0.28, 0.47)]:
            finger(0.5, b0, 0.5 + L, b0 * 1.45, 0.1)
        pen.poly([Q(a, b) for a, b in catmull([(0, -0.36), (0.55, -0.42), (0.62, 0.0), (0.55, 0.4), (0, 0.34)], True, 4)], sk)
        finger(0.12, 0.32, 0.45, 0.72, 0.12)
        pen.line([Q(0.15, -0.1), Q(0.42, 0.15)], dk, 0.025 * hs, 150)
    elif kind in ("fist", "point"):
        pen.poly([Q(a, b) for a, b in oval(0.34, 0.0, 0.38, 0.38, 20)], dk)
        pen.poly([Q(a, b) for a, b in oval(0.34, 0.0, 0.34, 0.34, 20)], sk)
        if kind == "point": finger(0.5, 0.2, 1.2, 0.2, 0.1)
        for b in (-0.2, 0.0, 0.2): pen.line([Q(0.55, b), Q(0.66, b)], dk, 0.03 * hs, 160)
        finger(0.2, 0.32, 0.5, 0.12, 0.11)
    else:
        pen.poly([Q(a, b) for a, b in catmull([(0, -0.33), (0.45, -0.38), (0.85, -0.3), (1.0, 0.0), (0.85, 0.28), (0.45, 0.35), (0, 0.3)], True, 4)], sk)
        for b in (-0.14, 0.04, 0.2): pen.line([Q(0.62, b), Q(0.92, b * 0.9)], dk, 0.025 * hs, 150)
        finger(0.15, 0.3, 0.5, 0.46, 0.1)
    return Q(0.35, 0.0)


def _limb_geo(B, h, sho, sg, a, e):
    ua, fa = B["ua"] * h, B["fa"] * h
    el = (sho[0] + sg * math.sin(a) * ua, sho[1] + math.cos(a) * ua)
    a2 = a + e
    wr = (el[0] + sg * math.sin(a2) * fa, el[1] + math.cos(a2) * fa)
    return el, wr, a2


def _arm(pen, sp, B, h, sho, sg, a, e, hand, ha, sleeve=None):
    el, wr, a2 = _limb_geo(B, h, sho, sg, a, e)
    aw = B["arm_w"] * h
    sk, dk = sp["skin"], sp["dk"]
    pen.poly(capsule(sho, el, aw * 0.55, aw * 0.44), sk)
    pen.poly(capsule(el, wr, aw * 0.44, aw * 0.33), sk)
    for p0, p1, w0 in ((sho, el, aw * 0.55), (el, wr, aw * 0.44)):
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
    if sleeve:   # short blouse sleeve
        mid = (lerp(sho[0], el[0], 0.35), lerp(sho[1], el[1], 0.35))
        pen.poly(capsule(sho, mid, aw * 0.62, aw * 0.56), sleeve)
    if sp["royal"]:
        band(sho, el, 0.4 if sleeve else 0.32, aw * 0.56, sp["gold"], aw * 0.16)
        band(sho, el, 0.4 if sleeve else 0.32, aw * 0.56, sp["gold_dk"], aw * 0.04)
    if sp["fem"]:
        for u in (0.8, 0.86, 0.92): band(el, wr, u, aw * 0.38, (220, 40, 60) if u != 0.86 else sp["gold"], aw * 0.05)
    elif sp["jewelry"] != "none":
        band(el, wr, 0.86, aw * 0.4, sp["gold"] if sp["royal"] else sp["beads"], aw * 0.12)
    grip = _hand(pen, wr, a2 if ha is None else ha, sg, B["hand"] * h, hand, sp)
    return grip, a2


def item(c, kind, at, h, sg, t, sp, other=None):
    """Held objects, drawn at the hand's grip point."""
    if not kind or kind == "none": return
    pen = Pen(c); x, y = at
    wood, steel = (150, 92, 42), (214, 218, 228)
    if kind == "kavach":
        glow(c, x, y, 0.3 * h, (255, 210, 120), 0.7); pen = Pen(c)
        kv = catmull([(x - 0.16 * h, y - 0.14 * h), (x - 0.17 * h, y + 0.02 * h), (x - 0.1 * h, y + 0.16 * h), (x, y + 0.18 * h), (x + 0.1 * h, y + 0.16 * h), (x + 0.17 * h, y + 0.02 * h), (x + 0.16 * h, y - 0.14 * h), (x, y - 0.1 * h)], True, 4)
        pen.poly(kv, sp["gold"])
        for k in range(4): pen.line([(x - 0.14 * h, y - 0.08 * h + k * 0.06 * h), (x, y - 0.04 * h + k * 0.06 * h), (x + 0.14 * h, y - 0.08 * h + k * 0.06 * h)], sp["gold_dk"], 0.008 * h)
        pen.oval(x, y + 0.02 * h, 0.035 * h, 0.035 * h, (255, 120, 40))
        for sg in (-1, 1): pen.ring(x + sg * 0.26 * h, y - 0.05 * h, 0.05 * h, sp["gold"], 0.018 * h)
        return
    if kind == "crown":
        glow(c, x, y, 0.25 * h, (255, 210, 120), 0.6); pen = Pen(c)
        pen.poly([(x - 0.15 * h, y + 0.08 * h), (x - 0.17 * h, y - 0.08 * h), (x - 0.08 * h, y), (x, y - 0.14 * h), (x + 0.08 * h, y), (x + 0.17 * h, y - 0.08 * h), (x + 0.15 * h, y + 0.08 * h)], sp["gold"])
        for k in (-1, 0, 1): pen.oval(x + k * 0.08 * h, y + 0.04 * h, 0.018 * h, 0.018 * h, sp["gem"] if k else sp["gem2"])
        return
    if kind == "bow":
        if other:   # drawn bow: string pulled to the other hand, arrow nocked
            top, bot = (x - sg * 0.03 * h, y - 0.42 * h), (x - sg * 0.03 * h, y + 0.42 * h)
            pen.line(catmull([top, (x + sg * 0.06 * h, y - 0.26 * h), (x + sg * 0.09 * h, y), (x + sg * 0.06 * h, y + 0.26 * h), bot], False, 6), wood, 0.02 * h)
            pen.line([top, other, bot], (240, 236, 220), 0.004 * h)
            tip = (x + sg * 0.2 * h, y)
            pen.line([other, tip], wood, 0.008 * h)
            pen.poly([tip, (tip[0] - sg * 0.04 * h, tip[1] - 0.015 * h), (tip[0] - sg * 0.04 * h, tip[1] + 0.015 * h)], steel)
            glow(c, tip[0], tip[1], 0.06 * h, (255, 220, 150), 0.4)
        else:
            top, bot = (x, y - 0.42 * h), (x, y + 0.42 * h)
            pen.line(catmull([top, (x + sg * 0.08 * h, y - 0.25 * h), (x + sg * 0.11 * h, y), (x + sg * 0.08 * h, y + 0.25 * h), bot], False, 6), wood, 0.02 * h)
            pen.line([top, bot], (240, 236, 220), 0.004 * h)
        for p in (top, bot): pen.oval(p[0], p[1], 0.012 * h, 0.012 * h, sp["gold"])
    elif kind in ("trident", "staff", "axe"):
        top = (x + sg * 0.02 * h, y - 0.6 * h); bot = (x - sg * 0.01 * h, y + 0.32 * h)
        pen.line([bot, top], wood if kind != "trident" else (200, 200, 210), 0.016 * h)
        if kind == "trident":
            tx, ty = top
            pen.poly([(tx - 0.012 * h, ty), (tx + 0.012 * h, ty), (tx, ty - 0.13 * h)], steel)
            for s2 in (-1, 1):
                pen.line(catmull([(tx, ty + 0.02 * h), (tx + s2 * 0.07 * h, ty), (tx + s2 * 0.075 * h, ty - 0.09 * h)], False, 5), steel, 0.014 * h)
                pen.poly([(tx + s2 * 0.075 * h - 0.012 * h, ty - 0.085 * h), (tx + s2 * 0.075 * h + 0.012 * h, ty - 0.085 * h), (tx + s2 * 0.075 * h, ty - 0.12 * h)], steel)
            pen.oval(tx, ty + 0.06 * h, 0.025 * h, 0.018 * h, (150, 40, 40))   # damaru-like knot
        elif kind == "axe":
            tx, ty = top
            pen.poly(catmull([(tx, ty + 0.02 * h), (tx + sg * 0.13 * h, ty - 0.05 * h), (tx + sg * 0.15 * h, ty + 0.06 * h), (tx + sg * 0.12 * h, ty + 0.14 * h), (tx, ty + 0.1 * h)], True, 4), steel)
    elif kind == "mace":
        mh = (x - sg * 0.03 * h, y - 0.44 * h)
        pen.poly(capsule((x + sg * 0.01 * h, y + 0.12 * h), mh, 0.011 * h, 0.011 * h), sp["gold_dk"])
        pen.poly(oval(mh[0], mh[1], 0.075 * h, 0.085 * h, 24), sp["gold"])
        pen.poly(crescent([(mh[0] - 0.075 * h, mh[1]), (mh[0] - 0.05 * h, mh[1] - 0.06 * h), (mh[0], mh[1] - 0.085 * h)], 0.025 * h), sp["gold_dk"], 120)
        for v in (-0.03, 0.0, 0.03): pen.line([(mh[0] - 0.072 * h, mh[1] + v * h), (mh[0] + 0.072 * h, mh[1] + v * h)], sp["gold_dk"], 0.006 * h)
        pen.poly([(mh[0] - 0.012 * h, mh[1] - 0.08 * h), (mh[0] + 0.012 * h, mh[1] - 0.08 * h), (mh[0], mh[1] - 0.13 * h)], sp["gold"])
    elif kind == "sword":
        tip = (x + sg * 0.05 * h, y - 0.42 * h)
        pen.poly([(x - 0.012 * h, y - 0.04 * h), (x + 0.012 * h, y - 0.04 * h), (tip[0] + 0.004 * h, tip[1] + 0.04 * h), tip, (tip[0] - 0.006 * h, tip[1] + 0.04 * h)], steel)
        pen.line([(x - 0.04 * h, y - 0.035 * h), (x + 0.04 * h, y - 0.035 * h)], sp["gold"], 0.012 * h)
        pen.line([(x, y - 0.03 * h), (x, y + 0.04 * h)], sp["gold_dk"], 0.012 * h)
    elif kind == "chakra":
        cx, cy = x, y - 0.09 * h; r = 0.06 * h
        glow(c, cx, cy, r * 3, (255, 210, 120), 0.6)
        pen = Pen(c)
        pen.oval(cx, cy, r, r, sp["gold"]); pen.oval(cx, cy, r * 0.72, r * 0.72, (255, 236, 170))
        for k in range(10):
            a = t * 9 + k * math.pi / 5
            pen.line([(cx, cy), (cx + math.cos(a) * r * 0.72, cy + math.sin(a) * r * 0.72)], sp["gold_dk"], 0.005 * h)
            pen.poly([(cx + math.cos(a) * r, cy + math.sin(a) * r), (cx + math.cos(a + 0.2) * r * 1.25, cy + math.sin(a + 0.2) * r * 1.25), (cx + math.cos(a + 0.3) * r, cy + math.sin(a + 0.3) * r)], sp["gold"])
    elif kind == "conch":
        pen.poly(catmull([(x - 0.02 * h, y - 0.07 * h), (x + 0.05 * h, y - 0.05 * h), (x + 0.04 * h, y + 0.03 * h), (x - 0.01 * h, y + 0.05 * h), (x - 0.04 * h, y)], True, 5), (250, 246, 236))
        pen.line(catmull([(x - 0.01 * h, y - 0.04 * h), (x + 0.025 * h, y - 0.02 * h), (x + 0.01 * h, y + 0.02 * h)], False, 4), (200, 180, 160), 0.005 * h)
    elif kind == "lotus":
        cx, cy = x, y - 0.05 * h
        for k in range(7):
            a = math.pi + k * math.pi / 6
            px, py = cx + math.cos(a) * 0.045 * h, cy + math.sin(a) * 0.045 * h
            pen.poly(catmull([(cx, cy + 0.01 * h), (px - 0.015 * h, py + 0.01 * h), (px, py - 0.01 * h), (px + 0.015 * h, py + 0.01 * h)], True, 4), (244, 140, 170))
        pen.oval(cx, cy, 0.018 * h, 0.012 * h, (255, 210, 90))
    elif kind == "kamandalu":
        pen.poly(oval(x, y + 0.07 * h, 0.05 * h, 0.045 * h, 20), (170, 100, 50))
        pen.line([(x, y), (x, y + 0.03 * h)], (120, 70, 40), 0.008 * h)
        pen.line([(x + 0.04 * h, y + 0.06 * h), (x + 0.075 * h, y + 0.03 * h)], (170, 100, 50), 0.01 * h)
    elif kind == "shield":
        pen.oval(x, y - 0.01 * h, 0.09 * h, 0.09 * h, (120, 70, 40)); pen.ring(x, y - 0.01 * h, 0.09 * h, sp["gold"], 0.01 * h)
        for k in range(4): pen.oval(x + math.cos(k * 1.57 + 0.78) * 0.045 * h, y - 0.01 * h + math.sin(k * 1.57 + 0.78) * 0.045 * h, 0.008 * h, 0.008 * h, sp["gold"])
    elif kind == "diya":
        pen.poly(oval(x, y - 0.01 * h, 0.04 * h, 0.018 * h, 16, 0, math.pi), (190, 110, 50))
        glow(c, x, y - 0.04 * h, 0.08 * h, (255, 190, 90), 0.8)
        pen = Pen(c); pen.poly(catmull([(x - 0.01 * h, y - 0.02 * h), (x, y - 0.07 * h - 0.005 * h * math.sin(t * 9)), (x + 0.01 * h, y - 0.02 * h)], True, 4), (255, 200, 80))


# ---------- head ----------
def _eye(pen, L, side, ex, ey, look, blink, expr, sp):
    def E(xe, ye): return L(side * xe * ex, ye * ey)
    lid = {"angry": (-0.15, -0.8), "weary": (-0.25, -0.25), "stern": (-0.55, -0.8), "sad": (-0.75, -0.3)}.get(expr)
    if blink > 0.75 or expr == "serene":
        pen.line([E(-1.0, 0.1), E(-0.4, 0.45), E(0.4, 0.45), E(1.05, 0.05)], (40, 22, 18), ey * 0.28)
        return
    o = (1 - blink) * (1.25 if expr in ("surprised", "fear") else 1.0)
    shape = catmull([(-1.0, 0.05), (-0.55, -0.85 * o), (0.15, -1.0 * o), (0.7, -0.78 * o), (1.0, -0.15), (0.7, 0.62 * o), (0.0, 0.85 * o), (-0.6, 0.55 * o)], True, 5)
    pen.poly([E(*p) for p in shape], (250, 244, 234))
    ri = ey * (0.72 if expr in ("surprised", "fear") else 0.9)
    ix, iy = L(look[0] * ex * 0.38, look[1] * ey * 0.3)
    pen.oval(ix, iy, ri * min(1, o * 1.05), ri * min(1, o * 1.05), sp["iris"])
    pen.oval(ix, iy, ri * 0.52 * o, ri * 0.52 * o, (12, 8, 8))
    pen.oval(ix - ri * 0.32, iy - ri * 0.36, ri * 0.24, ri * 0.24, (255, 255, 255), 230)
    if expr == "sad":   # a tear
        tx, ty = E(-0.2, 1.4); pen.oval(tx, ty, ey * 0.22, ey * 0.32, (170, 220, 255), 220)
    if lid:
        li, lo = lid
        pen.poly([E(-1.25, -1.7), E(1.3, -1.7), E(1.3, lo), E(-1.25, li)], sp["skin"] if sp["body"] != "monkey" else sp["skin"])
        pen.line([E(-1.05, li + 0.05), E(1.1, lo + 0.05)], (34, 20, 16), ey * 0.24)
    else:
        top = catmull([(-1.0, 0.05), (-0.55, -0.85 * o), (0.15, -1.0 * o), (0.7, -0.78 * o), (1.0, -0.15)], False, 5)
        flick = [E(1.35, -0.55), E(1.5, -0.85)] if sp["fem"] else [E(1.25, -0.42)]
        pen.line([E(*p) for p in top] + flick, (34, 20, 16), ey * (0.32 if sp["fem"] else 0.26))


def head(c, pen, sp, hc, hw, hh, talk, look, expr, blink, tilt, turn, t, seed, back=False, side=False, layer="front"):
    kid, fem, monkey = sp["kid"], sp["fem"], sp["body"] == "monkey"
    ca, sa = math.cos(tilt), math.sin(tilt)
    piv = (hc[0], hc[1] + hh)
    def L(px, py):
        x, y = px, py - hh
        return (piv[0] + x * ca - y * sa, piv[1] + x * sa + y * ca)
    def U(u, v): return L(u * hw, v * hh)
    def UP(pts): return [U(u, v) for u, v in pts]
    sk, dk, hg = sp["skin"], sp["dk"], sp["head"]
    long_hair = fem or hg in ("mukut", "krishna", "band", "hair") and not kid or sp["body"] == "demon"
    if layer == "back":
        if long_hair and not back and not side:   # hair falling behind the shoulders
            L2 = 4.2 if fem else 2.6
            pen.poly(UP(catmull([(-1.0, -0.7), (-1.2, 0.4), (-1.55, 1.6), (-1.9, L2 - 0.4), (-1.3, L2), (-0.5, 2.3), (0.5, 2.3), (1.3, L2), (1.9, L2 - 0.4), (1.55, 1.6), (1.2, 0.4), (1.0, -0.7), (0, -1.05)], True, 4)), sp["hair"])
        if hg == "veil" and not side:
            pen.poly(UP(catmull([(-1.25, -0.8), (-1.45, 0.6), (-1.8, 2.6), (1.8, 2.6), (1.45, 0.6), (1.25, -0.8), (0, -1.35)], True, 4)), sp["saree_dk"])
        return None
    if False:
        L2 = 0
        pen.poly(UP(catmull([(-1.0, -0.7), (-1.2, 0.4), (-1.55, 1.6), (-1.9, L2 - 0.4), (-1.3, L2), (-0.5, 2.3), (0.5, 2.3), (1.3, L2), (1.9, L2 - 0.4), (1.55, 1.6), (1.2, 0.4), (1.0, -0.7), (0, -1.05)], True, 4)), sp["hair"])
    # ears
    if monkey:
        for sg in (-1, 1):
            pen.poly(UP(oval(sg * 1.05, 0.0, 0.34, 0.36, 18)), dk); pen.poly(UP(oval(sg * 1.02, 0.0, 0.22, 0.24, 16)), sp["muzzle"])
    else:
        for sg in (-1, 1):
            pen.poly(UP(oval(sg * 0.98, 0.08, 0.2, 0.3, 16)), dk); pen.poly(UP(oval(sg * 0.95, 0.06, 0.15, 0.24, 16)), sk)
    if kid:
        face = [(0, -1.0), (0.78, -0.82), (1.0, -0.25), (0.95, 0.3), (0.72, 0.74), (0.35, 0.97), (0, 1.02), (-0.35, 0.97), (-0.72, 0.74), (-0.95, 0.3), (-1.0, -0.25), (-0.78, -0.82)]
    elif fem:
        face = [(0, -1.0), (0.8, -0.86), (1.0, -0.3), (0.95, 0.2), (0.74, 0.62), (0.38, 0.92), (0, 1.0), (-0.38, 0.92), (-0.74, 0.62), (-0.95, 0.2), (-1.0, -0.3), (-0.8, -0.86)]
    elif monkey:
        face = [(0, -1.0), (0.85, -0.85), (1.05, -0.2), (1.0, 0.4), (0.8, 0.85), (0.4, 1.05), (0, 1.08), (-0.4, 1.05), (-0.8, 0.85), (-1.0, 0.4), (-1.05, -0.2), (-0.85, -0.85)]
    else:
        face = [(0, -1.0), (0.8, -0.86), (1.0, -0.3), (0.97, 0.25), (0.8, 0.62), (0.45, 0.92), (0, 1.0), (-0.45, 0.92), (-0.8, 0.62), (-0.97, 0.25), (-1.0, -0.3), (-0.8, -0.86)]
    fp = catmull(face, True, 5)
    pen.poly(UP(fp), sk)
    if back:
        pen.poly(UP(fp), sp["hair"] if hg not in ("shikha",) else mix(sk, (60, 40, 30), 0.3))
    else:
        left = sorted([p for p in fp if p[0] <= 0.02], key=lambda p: p[1])
        pen.poly(UP(crescent(left, 0.2)), dk, 120)
    # ---- hair caps ----
    if hg == "shikha":
        if not back: pen.poly(UP(catmull([(-0.99, -0.3), (-0.8, -0.84), (0, -1.03), (0.8, -0.84), (0.99, -0.3), (0.75, -0.48), (0.38, -0.6), (0, -0.63), (-0.38, -0.6), (-0.75, -0.48)], True, 4)), mix(sk, (60, 40, 30), 0.3), 150)
        sw_ = 0.12 * math.sin(t * 2.2 + seed)
        pen.poly(UP(catmull([(-0.14, -0.92), (0.14, -0.94), (0.3 + sw_, -1.3), (0.5 + sw_ * 1.5, -1.6), (0.24 + sw_, -1.38)], True, 4)), HAIR["black"])
    elif hg in ("sage", "jata", "shiva", "bun"):
        cap = catmull([(-1.02, -0.1), (-0.85, -0.86), (0, -1.06), (0.85, -0.86), (1.02, -0.1), (0.85, -0.42), (0.45, -0.66), (0, -0.7), (-0.45, -0.66), (-0.85, -0.42)], True, 4)
        pen.poly(UP(cap), sp["hair"]); pen.poly(UP(crescent([(-1.0, -0.1), (-0.85, -0.86), (0, -1.06)], 0.12)), sp["hair_dk"], 160)
        big = hg in ("jata", "shiva")
        pen.poly(UP(oval(0, -1.3 if big else -1.22, 0.5 if big else 0.46, 0.5 if big else 0.32, 24)), sp["hair"])
        if big:
            for k in range(5): pen.line(UP([(-0.4 + k * 0.2, -0.9), (-0.3 + k * 0.15, -1.6)]), sp["hair_dk"], hw * 0.04, 150)
            if hg == "shiva":
                pen.poly(UP(oval(0.25, -1.55, 0.2, 0.2, 16, -2.2, 1.6)), (250, 250, 240))   # crescent moon
                pen.line(UP([(-0.1, -1.75), (-0.25, -2.3), (-0.15, -2.6)]), (140, 200, 255), hw * 0.05, 200)   # Ganga
                glow(c, *U(-0.18, -2.5), hw * 0.4, (170, 220, 255), 0.6)
        for k in range(9):
            a = math.pi + math.pi * k / 8
            pen.oval(*U(0.46 * math.cos(a) * 0.95, -1.05 + 0.1 * math.sin(a)), hw * 0.06, hw * 0.06, sp["beads"])
    elif hg in ("mukut", "krishna", "band", "hair", "tiara", "horns"):
        if fem:
            pen.poly(UP(catmull([(-1.04, 0.1), (-0.9, -0.82), (0, -1.06), (0.9, -0.82), (1.04, 0.1), (0.8, -0.35), (0.3, -0.62), (0, -0.55), (-0.3, -0.62), (-0.8, -0.35)], True, 4)), sp["hair"])
            pen.line(UP([(0, -0.56), (0, -1.0)]), (200, 30, 40), hw * 0.05)   # sindoor parting
        else:
            pen.poly(UP(catmull([(-1.02, -0.2), (-0.85, -0.82), (0, -1.0), (0.85, -0.82), (1.02, -0.2), (0.8, -0.5), (0, -0.6), (-0.8, -0.5)], True, 4)), sp["hair"])
    elif hg == "turban":
        pen.poly(UP(catmull([(-1.08, -0.35), (-1.0, -1.05), (0, -1.35), (1.0, -1.05), (1.08, -0.35), (0, -0.55)], True, 5)), sp["sash"])
        for k in range(3): pen.line(UP([(-1.0, -0.5 - k * 0.25), (0, -0.7 - k * 0.28), (1.0, -0.5 - k * 0.25)]), sp["sash_dk"], hh * 0.03)
        pen.oval(*U(0, -0.8), hw * 0.12, hw * 0.12, sp["gold"])
        pen.line(UP([(0, -0.85), (0.2, -1.5), (0.35, -1.7)]), (240, 240, 230), hw * 0.06)
    elif hg == "veil" and not back:
        pen.poly(UP(catmull([(-1.04, 0.1), (-0.9, -0.82), (0, -1.06), (0.9, -0.82), (1.04, 0.1), (0.8, -0.35), (0.3, -0.62), (0, -0.55), (-0.3, -0.62), (-0.8, -0.35)], True, 4)), sp["hair"])
    if not back:
        tx = turn * 0.12
        if monkey:
            pen.poly(UP(catmull([(-0.85, 0.15), (-0.6, -0.05), (0, 0.05), (0.6, -0.05), (0.85, 0.15), (0.8, 0.7), (0.4, 1.02), (0, 1.06), (-0.4, 1.02), (-0.8, 0.7)], True, 5)), sp["muzzle"])
            pen.poly(UP(catmull([(-0.95, -0.12), (0, -0.35), (0.95, -0.12), (0.9, 0.02), (0, -0.18), (-0.9, 0.02)], True, 4)), dk)
        if (kid or fem) and not monkey:
            for sg in (-1, 1): pen.poly(UP(oval(sg * 0.56 + tx, 0.38, 0.2, 0.12, 16)), (236, 112, 92), 50)
        ex = hw * (0.23 if kid else 0.2 if fem else 0.18); ey = ex * 0.62
        ev = 0.12 if kid else (-0.15 if monkey else 0.06)
        if sp["blindfold"]:
            pen.poly(UP([(-1.05, -0.12), (1.05, -0.12), (1.05, 0.22), (-1.05, 0.22)]), sp["saree"])
        for sg in (-1, 1):
            if sp["blindfold"]: break
            far = (sg * turn) < 0
            exs = ex * (1 - 0.18 * abs(turn) if far else 1)
            ecx = (sg * 0.4 + tx) * hw
            Le = lambda px, py, ecx=ecx: L(ecx + px, ev * hh + py)
            _eye(pen, Le, sg, exs, ey, (look[0] + turn * 0.5, look[1]), blink, expr, sp)
            base = -1.95 if kid else -1.8 if fem else -1.7
            bi, bo = {"angry": (-0.9, -2.3), "surprised": (-2.9, -2.6), "fear": (-2.8, -2.0), "weary": (-2.5, -1.6), "sad": (-2.7, -1.7), "stern": (-1.3, -2.0)}.get(expr, (base, base - 0.15))
            bp = [(-0.95, bi), (0.15, (bi + bo) / 2 - 0.35), (1.18, bo)]
            th = ey * (0.3 if fem else 0.5 if sp["beard"] != "none" or sp["body"] == "demon" else 0.42)
            top = [(x, y - th / ey * (0.9 - 0.5 * (x + 1) / 2.2)) for x, y in bp]
            pen.poly([Le(sg * x * ex, y * ey) for x, y in catmull(bp, False, 4) + list(reversed(catmull(top, False, 4)))], sp["brow"] if not monkey else mix(dk, (0, 0, 0), 0.3))
        nx = turn * 0.2
        if monkey:
            pen.poly(UP(oval(nx, 0.28, 0.2, 0.12, 14)), (60, 34, 28))
        else:
            ns = 0.8 if kid else 0.9 if fem else 1.0
            pen.poly(UP([(0.06 * ns + nx, -0.12), (0.13 * ns + nx, 0.14 * ns + 0.05), (0.17 * ns + nx, 0.27), (0.0 + nx, 0.33), (-0.15 * ns + nx, 0.28)]), dk, 140)
            for sg in (-1, 1): pen.oval(*U(sg * 0.08 * ns + nx, 0.29), hw * 0.04, hh * 0.025, (90, 40, 30), 150)
            if fem and sp["royal"]:   # nath
                pen.ring(*U(0.15 + nx, 0.36), hw * 0.09, sp["gold"], hw * 0.025)
        bc = sp["beard"] != "none"
        mv = 0.62 if monkey else 0.6 if kid else (0.72 if bc else 0.6)
        if bc:
            beard = catmull([(-0.97, 0.0), (-0.9, 0.6), (-0.62, 1.2), (-0.3, 1.7), (0, 1.9), (0.3, 1.7), (0.62, 1.2), (0.9, 0.6), (0.97, 0.0), (0.72, 0.36), (0.4, 0.48), (0, 0.46), (-0.4, 0.48), (-0.72, 0.36)], True, 5)
            if sp["body"] != "elder": beard = [(u * 0.95, 0.2 + (v - 0.2) * 0.55) for u, v in beard]
            pen.poly(UP(beard), sp["beard_col"])
            for k in range(7):
                u = -0.6 + k * 0.2
                pen.line(UP([(u, 0.7), (u * 0.8, 1.05), (u * 0.5, 1.3)]), mix(sp["beard_col"], (0, 0, 0), 0.2), hw * 0.025, 140)
        mw = hw * (0.24 if kid else 0.22 if fem else 0.28)
        def M(px, py): return L(nx * 0.7 * hw + px, mv * hh + py)
        shout = expr == "angry"
        if talk > 0.06 or shout or expr in ("fear", "laugh"):
            k = max(talk, 0.6 if shout else 0.45 if expr == "fear" else 0.4 if expr == "laugh" else 0)
            mww = mw * (1.25 if shout else 1.0)
            mh = mw * (0.15 + 0.8 * k)
            pen.poly([M(*p) for p in catmull([(-mww, 0), (-0.5 * mww, -0.22 * mh), (0.5 * mww, -0.22 * mh), (mww, 0), (0.55 * mww, mh), (-0.55 * mww, mh)], True, 4)], (86, 24, 28))
            if mh > mw * 0.35:
                pen.poly([M(*p) for p in [(-0.62 * mww, -0.12 * mh), (0.62 * mww, -0.12 * mh), (0.55 * mww, 0.12 * mh), (-0.55 * mww, 0.12 * mh)]], (245, 240, 230))
            pen.oval(*M(0, 0.68 * mh), 0.42 * mww, 0.22 * mh, (196, 92, 92))
            if sp["fangs"]:
                for sg in (-1, 1): pen.poly([M(sg * 0.55 * mww, -0.1 * mh), M(sg * 0.3 * mww, -0.1 * mh), M(sg * 0.42 * mww, 0.45 * mh)], (250, 250, 240))
        else:
            curve = {"smile": 0.22, "serene": 0.16, "angry": -0.15, "stern": -0.06, "surprised": 0.0, "weary": -0.08, "sad": -0.14, "evil": 0.2}.get(expr, 0.07)
            if fem:
                pen.poly([M(*p) for p in catmull([(-0.75 * mw, 0), (-0.3 * mw, -0.14 * mw + curve * mw * 0.3), (0, -0.08 * mw), (0.3 * mw, -0.14 * mw + curve * mw * 0.3), (0.75 * mw, 0), (0, 0.22 * mw + curve * mw * 0.4)], True, 4)], sp["lip"])
            else:
                pen.line([M(-0.8 * mw, 0), M(0, curve * mw), M(0.8 * mw, 0)], sp["lip"], mw * 0.14)
                pen.oval(*M(0, 0.32 * mw), 0.32 * mw, 0.08 * mw, dk, 90)
            if sp["fangs"]:
                for sg in (-1, 1): pen.poly([M(sg * 0.6 * mw, -0.02 * mw), M(sg * 0.4 * mw, -0.02 * mw), M(sg * 0.5 * mw, 0.3 * mw)], (250, 250, 240))
        if sp["mustache"]:
            pen.poly(UP(catmull([(-0.72, 0.46), (-0.4, 0.42), (0, 0.47), (0.4, 0.42), (0.72, 0.46), (0.85, 0.32), (0.62, 0.56), (0.2, 0.55), (0, 0.52), (-0.2, 0.55), (-0.62, 0.56), (-0.85, 0.32)], True, 4)),
                     sp["beard_col"] if bc else sp["hair"] if sp["hair"] != HAIR["white"] or sp["body"] == "elder" else HAIR["black"])
        tl = sp["tilak"]
        if sp["third_eye"]:
            pen.poly(UP(catmull([(0, -0.78), (0.1, -0.58), (0, -0.38), (-0.1, -0.58)], True, 4)), (250, 240, 230))
            pen.oval(*U(0, -0.58), hw * 0.05, hh * 0.08, (190, 40, 30))
        elif tl == "u":
            pen.poly(UP([(-0.08, -0.66), (0.08, -0.66), (0.05, -0.38), (-0.05, -0.38)]), (240, 236, 226)); pen.oval(*U(0, -0.36), hw * 0.06, hw * 0.06, (214, 40, 36))
        elif tl == "3":
            for k in range(3): pen.line(UP([(-0.5, -0.7 + k * 0.1), (0, -0.74 + k * 0.1), (0.5, -0.7 + k * 0.1)]), (246, 244, 236), hh * 0.035)
            pen.oval(*U(0, -0.42), hw * 0.07, hw * 0.07, (214, 40, 36))
        elif tl == "flame":
            pen.poly(UP(catmull([(0, -0.82), (0.1, -0.55), (0, -0.36), (-0.1, -0.55)], True, 4)), (226, 40, 40))
        elif fem:
            pen.oval(*U(0, -0.42), hw * 0.07, hw * 0.07, (210, 30, 50))
    # ---- crowns / headgear on top ----
    gold, gd = sp["gold"], sp["gold_dk"]
    if hg in ("mukut", "krishna"):
        tall = 1.0 if hg == "mukut" else 0.62
        for sg in (-1, 1): pen.poly(UP([(sg * 0.95, -0.62), (sg * 1.45, -0.6 - 0.75 * tall), (sg * 1.22, -0.6 - 0.6 * tall), (sg * 1.12, -0.6)]), gold)
        muk = [(-0.9, -0.78), (-0.84, -0.78 - 0.57 * tall), (-0.56, -0.78 - 1.08 * tall), (-0.26, -0.78 - 1.48 * tall), (0, -0.78 - 1.94 * tall),
               (0.26, -0.78 - 1.48 * tall), (0.56, -0.78 - 1.08 * tall), (0.84, -0.78 - 0.57 * tall), (0.9, -0.78)]
        if hg == "krishna":
            fx_ = 0.45 + 0.04 * math.sin(t * 1.5 + seed)   # peacock feather
            pen.line(UP([(0.3, -1.4), (fx_, -2.3), (fx_ + 0.05, -2.9)]), (60, 120, 60), hw * 0.04)
            for r_, col in ((0.42, (40, 140, 90)), (0.3, (40, 110, 190)), (0.18, (230, 190, 60)), (0.09, (20, 40, 120))):
                pen.poly(UP(oval(fx_ + 0.05, -2.75, r_ * 0.75, r_, 18)), col)
        pen.poly(UP(muk), gold); pen.poly(UP(muk[:5] + [(0, -0.78)]), gd, 90)
        for v, wdt in ((-0.78 - 0.47 * tall, 0.86), (-0.78 - 0.9 * tall, 0.66), (-0.78 - 1.3 * tall, 0.44)):
            pen.line(UP([(-wdt, v), (0, v + 0.1), (wdt, v)]), gd, hh * 0.045)
        pen.poly(UP(catmull([(-1.06, -0.52), (-0.95, -0.86), (0, -1.0), (0.95, -0.86), (1.06, -0.52), (0, -0.66)], True, 4)), gold)
        for u in (-0.62, 0.62): pen.oval(*U(u, -0.72), hw * 0.08, hh * 0.06, sp["gem2"])
        pen.poly(UP(oval(0, -0.78 - 0.64 * tall, 0.2, 0.22, 20)), sp["gem"]); pen.oval(*U(-0.06, -0.84 - 0.64 * tall), hw * 0.06, hw * 0.06, (255, 220, 220), 220)
        pen.oval(*U(0, -0.76), hw * 0.1, hh * 0.07, sp["gem"]); pen.poly(UP(oval(0, -0.86 - 1.94 * tall, 0.1, 0.1, 12)), gold)
    elif hg == "band":
        pen.poly(UP(catmull([(-1.05, -0.5), (-0.95, -0.8), (0, -0.92), (0.95, -0.8), (1.05, -0.5), (0, -0.66)], True, 4)), gold)
        pen.oval(*U(0, -0.74), hw * 0.12, hh * 0.08, sp["gem"])
    elif hg == "tiara":
        pen.poly(UP([(-0.6, -0.86), (-0.3, -1.25), (0, -1.05), (0.3, -1.25), (0.6, -0.86), (0, -0.95)]), gold)
        pen.line(UP([(0, -0.95), (0, -0.62)]), gold, hw * 0.03); pen.oval(*U(0, -0.58), hw * 0.08, hw * 0.08, sp["gem"])   # maang tikka
    elif hg == "horns":
        for sg in (-1, 1):
            pen.poly(UP(catmull([(sg * 0.55, -0.75), (sg * 0.95, -1.25), (sg * 1.25, -1.9), (sg * 0.95, -1.35), (sg * 0.3, -0.85)], True, 4)), (230, 220, 200))
    elif hg == "veil" and not back:
        pen.poly(UP(catmull([(-1.2, 0.4), (-1.18, -0.6), (-0.7, -1.12), (0, -1.25), (0.7, -1.12), (1.18, -0.6), (1.2, 0.4), (1.05, 0.2), (0.95, -0.45), (0.55, -0.88), (0, -0.98), (-0.55, -0.88), (-0.95, -0.45), (-1.05, 0.2)], True, 4)), sp["saree"])
        pen.line(UP(catmull([(-1.05, 0.2), (-0.95, -0.45), (-0.55, -0.88), (0, -0.98), (0.55, -0.88), (0.95, -0.45), (1.05, 0.2)], False, 4)), sp["gold"], hw * 0.05)
    if sp["feather"]:
        pen.line(UP([(0.2, -0.85), (0.5, -1.7)]), (240, 236, 220), hw * 0.09)
        pen.line(UP([(0.2, -0.85), (0.5, -1.7)]), (60, 40, 30), hw * 0.02)
        pen.poly(UP(catmull([(-1.02, -0.45), (0, -0.6), (1.02, -0.45), (1.0, -0.33), (0, -0.48), (-1.0, -0.33)], True, 4)), (170, 40, 40))
    if not back:
        for sg in (-1, 1):
            ex_, ey_ = U(sg * 1.0, 0.42)
            if sp["armor"]:
                glow(c, ex_, ey_ + hw * 0.2, hw * 0.5, (255, 210, 120), 0.6); pen = Pen(c)
                pen.ring(ex_, ey_ + hw * 0.2, hw * 0.22, gold, hw * 0.09)
            elif fem:
                pen.oval(ex_, ey_, hw * 0.05, hw * 0.05, gold)
                pen.poly([(ex_ - hw * 0.12, ey_ + hw * 0.28), (ex_, ey_ + hw * 0.05), (ex_ + hw * 0.12, ey_ + hw * 0.28)], gold)
            elif kid or monkey: pen.oval(ex_, ey_, hw * 0.06, hw * 0.06, gold)
            elif sp["royal"] or sp["jewelry"] == "beads": pen.ring(ex_, ey_ + hw * 0.12, hw * 0.16, gold, hw * 0.06)
    return {"eyes": [U(-0.4, 0.06), U(0.4, 0.06)], "mouth": U(0, 0.62), "top": U(0, -1.0)}


# ---------- full figure ----------
def figure(c, sp, x, feet, h, pose="rest", arms=None, talk=0.0, look=(0.0, 0.0), expr="calm", t=0.0, seed=0,
           back=False, tilt=0.0, turn=0.0, tint=None, sit=False, walk=None, blink=None, shadow=True, halo=1.0):
    sp = tinted(sp, tint)
    kid, fem = sp["kid"], sp["fem"]; B = props_of(sp)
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
    if sp["halo"] and halo > 0:
        glow(c, hc[0], hc[1] - hh * 0.3, hh * 4.2, sp["halo"], 0.55 * halo)
        pen = Pen(c); pen.ring(hc[0], hc[1] - hh * 0.3, hh * 2.1, sp["gold"], hh * 0.06, 200 * halo)
    ar = arms_of(arms if arms is not None else pose)
    HEAVY = ("bow", "mace", "trident", "sword", "staff", "shield", "axe", "kamandalu")
    def hand_kind(sg_):
        e_ = ar[sg_]; return e_[4] if e_[0] == "ik" else e_[2]
    held = {}
    for sg_ in (-1, 1):
        it_ = sp["item_l"] if sg_ == -1 else sp["item_r"]
        held[sg_] = it_ if not (it_ in HEAVY and hand_kind(sg_) != "fist") else None
    bow_on_back = "bow" in (sp["item_l"], sp["item_r"]) and "bow" not in held.values()
    if blink is None:
        ph_ = ((t * 0.31 + seed * 0.137) % 1.0) / 0.045
        blink = math.sin(math.pi * ph_) if ph_ < 1 else 0.0
    tl = tilt + 0.025 * math.sin(t * 1.3 + seed) + 0.03 * talk * math.sin(t * 7 + seed)
    head(c, pen, sp, hc, hw, hh, talk, look, expr, blink, tl, turn, t, seed, back, layer="back")
    # behind the body: tail, quiver, extra arms
    if sp["tail"]:
        sw_ = 0.03 * math.sin(t * 1.4 + seed)
        pts_ = [P(0.08, hp - 0.02), P(0.25, hp - 0.05), P(0.33 + sw_, hp + 0.15), P(0.27 + sw_, sh + 0.05), P(0.33 + sw_ * 1.5, sh + 0.2), P(0.4 + sw_ * 2, sh + 0.17)]
        pen.line(catmull(pts_, False, 6), sp["dk"], 0.03 * h); pen.line(catmull(pts_, False, 6), sp["skin"], 0.02 * h)
    if bow_on_back and not back:   # bow slung across the back when the hands are busy
        a_, b_ = P(-0.9 * sw, sh + 0.12), P(0.9 * sw, hp - 0.02)
        Pen(c).line(catmull([a_, ((a_[0] + b_[0]) / 2 - 0.06 * h, (a_[1] + b_[1]) / 2 - 0.06 * h), b_], False, 6), (150, 92, 42), 0.018 * h)
        Pen(c).line([a_, b_], (240, 236, 220), 0.004 * h)
    if sp["quiver"] and not back:
        qa = P(0.75 * sw, sh + 0.06); qb = P(0.35 * sw, wa + 0.05)
        pen.poly(capsule(qa, qb, 0.03 * h, 0.026 * h), (120, 60, 30))
        for k in range(4): pen.poly([(qa[0] - 0.02 * h + k * 0.013 * h, qa[1]), (qa[0] - 0.012 * h + k * 0.013 * h, qa[1] - 0.06 * h), (qa[0] - 0.004 * h + k * 0.013 * h, qa[1])], (240, 236, 220))
    if sp["arms"] == 4:
        for sg in (1, -1):
            a, e, hand_, ha = UPPER[sg]
            sho = P(sg * 0.8 * sw, sh - 0.05, br)
            grip, a2 = _arm(pen, sp, B, h * 0.95, sho, sg, a + 0.05 * math.sin(t + sg), e, hand_, ha)
            item(c, sp["item_ur"] if sg == 1 else sp["item_ul"], grip, h, sg, t, sp); pen = Pen(c)
    # legs / lower garment
    k2 = B["knee"] - (0.1 if kid else 0.12)
    if not sit:
        for sg in (-1, 1):
            lift = max(0.0, math.sin(walk + (0 if sg > 0 else math.pi))) * 0.05 if walk is not None else 0.0
            if not fem:
                a, b = G(sg * 0.045, k2 + 0.03), G(sg * 0.05, 0.03 + lift)
                pen.poly(capsule(a, b, 0.024 * h, 0.017 * h), sp["skin"])
                pen.poly(capsule((a[0] - 0.008 * h, a[1]), (b[0] - 0.006 * h, b[1]), 0.012 * h, 0.009 * h), sp["dk"], 120)
            pen.oval(*G(sg * 0.065, 0.014 + lift), 0.04 * h, 0.015 * h, sp["skin"])
            if sp["royal"] or fem: pen.poly(capsule(G(sg * 0.05 - 0.012, 0.05 + lift), G(sg * 0.05 + 0.012, 0.05 + lift), 0.008 * h, 0.008 * h), sp["gold"])
        sway = 0.01 * math.sin(walk) if walk is not None else 0.0
        if fem:   # saree skirt to the ankles
            sk_ = catmull([(-ww * 1.1, wa), (-hpw * 1.12, hp), (-hpw * 1.25 - sway, B["knee"]), (-0.15, 0.04), (0, 0.035), (0.15, 0.04), (hpw * 1.25 + sway, B["knee"]), (hpw * 1.12, hp), (ww * 1.1, wa)], True, 4)
            pen.poly([G(*p) for p in sk_], sp["saree"])
            pen.poly([G(*p) for p in crescent([(-ww * 1.1, wa), (-hpw * 1.12, hp), (-hpw * 1.25, B["knee"]), (-0.15, 0.04)], 0.035)], sp["saree_dk"], 150)
            for k in range(5): pen.line([G(-0.03 + k * 0.015, wa - 0.02), G(-0.06 + k * 0.03, 0.05)], sp["saree_dk"], 0.005 * h, 170)
            pen.line([G(-0.15, 0.055), G(0, 0.05), G(0.15, 0.055)], sp["gold"], 0.022 * h)
        else:
            dh = catmull([(-ww * 1.07, wa), (-hpw * 1.1, hp + 0.01), (-hpw * 1.2 - sway, B["knee"] + 0.04), (-hpw * 1.12 - sway, k2), (-0.02, k2 + 0.015),
                          (0.02, k2 + 0.015), (hpw * 1.12 + sway, k2), (hpw * 1.2 + sway, B["knee"] + 0.04), (hpw * 1.1, hp + 0.01), (ww * 1.07, wa)], True, 4)
            pen.poly([G(*p) for p in dh], sp["dhoti"])
            pen.poly([G(*p) for p in crescent([(-ww * 1.07, wa), (-hpw * 1.1, hp + 0.01), (-hpw * 1.2, B["knee"] + 0.04), (-hpw * 1.12, k2)], 0.03)], sp["dhoti_dk"], 140)
            if sp["tiger"]:
                for k in range(8):
                    u = -hpw + k * hpw * 0.28; v = hp - 0.02 - (k % 3) * 0.06
                    pen.poly([G(u, v), G(u + 0.03, v - 0.01), G(u + 0.01, v - 0.05)], (40, 22, 14))
            if not back:
                pen.poly([G(-0.028, wa - 0.01), G(0.028, wa - 0.01), G(0.05, k2 + 0.02), G(-0.05, k2 + 0.02)], sp["dhoti_dk"], 170)
                for sg in (-1, 1): pen.line([G(sg * hpw * 0.95, hp), G(sg * 0.05, B["knee"]), G(sg * 0.06, k2 + 0.04)], sp["dhoti_dk"], 0.006 * h, 150)
            for sg in (-1, 1): pen.line([G(sg * hpw * 1.12, k2 + 0.006), G(sg * 0.02, k2 + 0.02)], sp["hem"], 0.016 * h)
            if sp["royal"] and not back:
                pen.poly([G(-0.035, wa - 0.02), G(0.035, wa - 0.02), G(0.045, B["knee"] - 0.02), G(-0.045, B["knee"] - 0.02)], sp["gold"])
                pen.poly([G(-0.025, wa - 0.03), G(0.025, wa - 0.03), G(0.033, B["knee"] - 0.005), G(-0.033, B["knee"] - 0.005)], sp["dhoti_dk"])
    # torso
    T = [(-0.3 * sw, sh + 0.012), (-0.75 * sw, sh + 0.004), (-sw, sh - 0.03), (-0.9 * sw, sh - 0.11), (-0.82 * sw, chst - 0.035), (-ww, wa), (-hpw, hp),
         (hpw, hp), (ww, wa), (0.82 * sw, chst - 0.035), (0.9 * sw, sh - 0.11), (sw, sh - 0.03), (0.75 * sw, sh + 0.004), (0.3 * sw, sh + 0.012)]
    if sp["body"] == "monkey": T = [(u * 1.08, v) for u, v in T]
    pen.poly([P(*p, br) for p in catmull(T, True, 5)], sp["skin"])
    pen.poly([P(*p, br) for p in crescent(catmull(T[:7], False, 5), 0.035 if not kid else 0.03)], sp["dk"], 120)
    if fem:   # blouse
        bl = catmull([(-0.75 * sw, sh + 0.004), (-sw, sh - 0.03), (-0.9 * sw, sh - 0.11), (-0.84 * sw, chst - 0.06), (0, chst - 0.075), (0.84 * sw, chst - 0.06), (0.9 * sw, sh - 0.11), (sw, sh - 0.03), (0.75 * sw, sh + 0.004), (0.3 * sw, sh - 0.03), (0, sh - 0.05), (-0.3 * sw, sh - 0.03)], True, 4)
        pen.poly([P(*p, br) for p in bl], sp["blouse"])
        pen.line([P(-0.84 * sw, chst - 0.065, br), P(0, chst - 0.08, br), P(0.84 * sw, chst - 0.065, br)], sp["blouse_dk"], 0.008 * h)
    elif not back and sp["body"] != "monkey":
        if not kid:
            for sg in (-1, 1): pen.line([P(*p, br) for p in catmull([(sg * 0.72 * sw, chst + 0.015), (sg * 0.4 * sw, chst - 0.025), (sg * 0.06 * sw, chst - 0.005)], False, 4)], sp["dk"], 0.006 * h, 130)
            pen.line([P(0, chst - 0.04, br), P(0, wa + 0.04, br)], sp["dk"], 0.004 * h, 70)
    if not back and not fem: pen.oval(*P(0, wa + 0.03, br), 0.007 * h, 0.009 * h, sp["dk"], 200)
    if sp["armor"] and not back:   # Karna's kavach
        kv = catmull([(-0.85 * sw, sh - 0.02), (-0.9 * sw, chst - 0.05), (-ww * 1.05, wa + 0.02), (0, wa - 0.005), (ww * 1.05, wa + 0.02), (0.9 * sw, chst - 0.05), (0.85 * sw, sh - 0.02), (0, sh - 0.03)], True, 4)
        glow(c, *P(0, chst - 0.05, br), 0.25 * h, (255, 210, 120), 0.45 + 0.1 * math.sin(t * 3)); pen = Pen(c)
        pen.poly([P(*p, br) for p in kv], sp["gold"])
        for k in range(4): pen.line([P(-0.8 * sw + k * 0.02, sh - 0.06 - k * 0.04, br), P(0, sh - 0.1 - k * 0.04, br), P(0.8 * sw - k * 0.02, sh - 0.06 - k * 0.04, br)], sp["gold_dk"], 0.006 * h)
        pen.oval(*P(0, chst - 0.04, br), 0.03 * h, 0.03 * h, (255, 120, 40))
    # waist band
    belt = [(-ww * 1.1, wa + 0.014), (ww * 1.1, wa + 0.014), (ww * 1.12, wa - 0.016), (-ww * 1.12, wa - 0.016)]
    pen.poly([P(*p) for p in belt], sp["gold"] if sp["royal"] else (sp["saree_dk"] if fem else sp["sash_dk"]))
    if sp["royal"]: pen.oval(*P(0, wa), 0.022 * h, 0.016 * h, sp["gem"])
    if sit:
        _lap(c, sp, x, feet, h)
        pen = Pen(c)
    nw = 0.55 * B["hw"] * (1.3 if sp["body"] == "monkey" else 1.0)
    chin = 1 - B["head"] + 0.01
    pen.poly([P(-nw, chin, br), P(nw, chin, br), P(nw * 1.18, sh + 0.004, br), P(-nw * 1.18, sh + 0.004, br)], sp["skin"])
    pen.oval(*P(0, chin - 0.004, br), nw * h * 1.05, 0.014 * h, sp["dk"], 150)
    # sash / pallu
    if (sp["top"] or fem):
        A = (-0.68 * sw, sh - 0.01); Bp = (0.85 * ww, wa + 0.02) if not fem else (ww * 1.1, wa - 0.01)
        wd = (0.05 if kid else 0.058) * (1.6 if fem else 1.0)
        col, cold, hem = (sp["saree"], sp["saree_dk"], sp["gold"]) if fem else (sp["sash"], sp["sash_dk"], sp["sash_hem"])
        dx, dy_ = Bp[0] - A[0], Bp[1] - A[1]; Lg = math.hypot(dx, dy_)
        nx, ny = -dy_ / Lg * wd / 2, dx / Lg * wd / 2
        bend = (0.012, -0.02)
        mid = ((A[0] + Bp[0]) / 2 + bend[0], (A[1] + Bp[1]) / 2 + bend[1])
        sash = catmull([(A[0] - nx, A[1] - ny), (mid[0] - nx, mid[1] - ny), (Bp[0] - nx, Bp[1] - ny), (Bp[0] + nx, Bp[1] + ny), (mid[0] + nx, mid[1] + ny), (A[0] + nx, A[1] + ny)], True, 4)
        if fem and not back:   # pallu hanging behind the left shoulder
            pen.poly([P(-0.95 * sw, sh, br), P(-0.7 * sw, sh, br), P(-0.9 * sw, B["knee"], br), P(-1.25 * sw, B["knee"] + 0.03, br)], cold)
        pen.poly([P(*p, br) for p in sash], col)
        pen.line([P(A[0] - nx * 0.8, A[1] - ny * 0.8, br), P(mid[0] - nx * 0.8, mid[1] - ny * 0.8, br), P(Bp[0] - nx * 0.8, Bp[1] - ny * 0.8, br)], hem, 0.008 * h)
        pen.line([P(*A, br), P(*mid, br), P(*Bp, br)], cold, 0.005 * h, 150)
        pen.poly([P(*p, br) for p in oval(-0.78 * sw, sh - 0.02, 0.26 * sw, 0.035, 20)], col)
    # necklaces
    if sp["royal"]:
        col_ = catmull([(-0.42 * sw, sh), (-0.3 * sw, sh - 0.05), (0, sh - 0.075), (0.3 * sw, sh - 0.05), (0.42 * sw, sh), (0.3 * sw, sh - 0.025), (0, sh - 0.045), (-0.3 * sw, sh - 0.025)], True, 4)
        pen.poly([P(*p, br) for p in col_], sp["gold"])
        for k in range(7):
            u = -0.3 + k * 0.1
            pen.oval(*P(u * sw, sh - 0.055 - 0.02 * (1 - abs(u) / 0.3), br), 0.008 * h, 0.009 * h, sp["gem"] if k % 2 == 0 else sp["gem2"])
        if not fem:
            pen.line([P(*p, br) for p in catmull([(-0.45 * sw, sh), (-0.25 * sw, sh - 0.12), (0, sh - 0.15), (0.25 * sw, sh - 0.12), (0.45 * sw, sh)], False, 5)], sp["gold"], 0.006 * h)
            pen.oval(*P(0, sh - 0.155, br), 0.014 * h, 0.018 * h, sp["gem"])
    elif sp["jewelry"] in ("beads", "simple") and not fem:
        L_ = 0.11 if kid else 0.13
        for k, p in enumerate(catmull([(-0.4 * sw, sh + 0.004), (-0.28 * sw, sh - L_ * 0.7), (0, sh - L_), (0.28 * sw, sh - L_ * 0.7), (0.4 * sw, sh + 0.004)], False, 6)):
            if k % 2 == 0: pen.oval(*P(*p, br), 0.0075 * h, 0.0075 * h, sp["beads"])
    elif fem:
        pen.line([P(*p, br) for p in catmull([(-0.35 * sw, sh), (0, sh - 0.06), (0.35 * sw, sh)], False, 5)], sp["gold"], 0.007 * h)
    if sp["snake"]:
        pts_ = catmull([(-0.5 * sw, sh + 0.0), (-0.3 * sw, sh - 0.05), (0, sh - 0.06), (0.3 * sw, sh - 0.05), (0.55 * sw, sh - 0.01), (0.7 * sw, sh + 0.06)], False, 5)
        pen.line([P(*p, br) for p in pts_], (40, 110, 60), 0.022 * h)
        hx, hy = P(0.72 * sw, sh + 0.085 + 0.006 * math.sin(t * 2), br)
        pen.poly(oval(hx, hy, 0.04 * h, 0.03 * h, 18), (40, 110, 60)); pen.poly(oval(hx, hy + 0.004 * h, 0.022 * h, 0.018 * h, 14), (200, 200, 140))
        for s2 in (-1, 1): pen.oval(hx + s2 * 0.012 * h, hy - 0.008 * h, 0.004 * h, 0.004 * h, (200, 30, 30))
    # head(s)
    if sp["heads"] == 10:   # Ravana: four heads each side and one above
        for k in (4, 3, 2, 1):
            s_ = 0.86 ** k
            for sg in (-1, 1):
                head(c, pen, sp, (hc[0] + sg * hw * (1.5 * k), hc[1] + hh * 0.18 * k), hw * s_, hh * s_, talk * 0.5, look, expr, blink, tl, turn, t, seed + k, side=True)
        head(c, pen, sp, (hc[0], hc[1] - hh * 2.4), hw * 0.7, hh * 0.7, 0, look, expr, blink, tl, turn, t, seed + 9, side=True)
    hd = head(c, pen, sp, hc, hw, hh, talk, look, expr, blink, tl, turn, t, seed, back)
    # arms + held items
    hands = {}
    grips = {}
    anchors = {"mouth": (1 - B["head"] / 2) - 0.3 * B["head"], "chin": 1 - B["head"] + 0.01, "eyes": 1 - B["head"] / 2,
               "chest": chst - 0.02, "waist": wa, "shoulder": sh}
    if (pose if isinstance(pose, str) else "") == "flute" or (isinstance(ar[-1][0], str) and ar[-1][1] == "mouth"):
        my = anchors["mouth"]
        Pen(c).line([P(0.03, my + 0.004, br), P(-0.44, my + 0.03, br)], (150, 90, 40), 0.014 * h)
        for k in range(5): Pen(c).oval(*P(-0.16 - k * 0.045, my + 0.016 + k * 0.0028, br), 0.003 * h, 0.003 * h, (60, 30, 20))
    for sg in (-1, 1):
        a, e, hand_, ha = ar[sg][:4] if ar[sg][0] != "ik" else (None, None, ar[sg][4], ar[sg][5])
        sho = P(sg * 0.9 * sw, sh - 0.035, br)
        if ar[sg][0] == "ik":
            _, anc, fx_, dfy, _, _ = ar[sg]
            a, e = ik(sho, P(fx_, anchors[anc] + dfy, br), B["ua"] * h, B["fa"] * h, sg)
        if talk > 0.05 and sg == 1 and hand_ == "open": e += 0.15 * talk * math.sin(t * 6)
        grip, a2 = _arm(pen, sp, B, h, sho, sg, a, e, hand_, ha, sleeve=sp["blouse"] if fem else None)
        grips[sg] = grip; hands[sg] = grip
    for sg in (-1, 1):
        it = held[sg]
        if not it or it == "flute": continue
        draw_item = it
        if it == "bow" and not isinstance(ar[-1][0], str) and ar[-1][0] > 1.2 and sg == -1:   # archer pose: drawn bow
            item(c, "bow", grips[-1], h, -1, t, sp, other=grips[1]); continue
        if sg == 1 and it == "bow": continue
        item(c, draw_item, grips[sg], h, sg, t, sp)
    return {"head": hc, "hh": hh, "hw": hw, "eyes": hd["eyes"], "hands": hands, "heart": P(-0.03, chst - 0.02, br), "top": hd["top"]}


def _lap(c, sp, x, feet, h):
    pen = Pen(c); kid = sp["kid"]
    k = 0.66 if kid else 0.72
    def G(fx, fy): return (x + fx * h * k, feet - fy * h)
    col, cold = (sp["saree"], sp["saree_dk"]) if sp["fem"] else (sp["dhoti"], sp["dhoti_dk"])
    lap = catmull([(-0.12, 0.2), (-0.26, 0.14), (-0.31, 0.06), (-0.25, 0.0), (0, 0.025), (0.25, 0.0), (0.31, 0.06), (0.26, 0.14), (0.12, 0.2)], True, 5)
    pen.poly([G(*p) for p in lap], col)
    pen.poly([G(*p) for p in crescent([(-0.31, 0.06), (-0.25, 0.0), (0, 0.025), (0.25, 0.0), (0.31, 0.06)], 0, 0.035)], cold, 150)
    for sg in (-1, 1):
        pen.line([G(sg * 0.24, 0.13), G(sg * 0.1, 0.08), G(sg * 0.02, 0.07)], cold, 0.006 * h, 150)
        pen.line([G(sg * 0.3, 0.03), G(sg * 0.32, 0.09)], sp["gold"] if sp["royal"] or sp["fem"] else sp["hem"], 0.014 * h)
    for sg, fy in ((-1, 0.05), (1, 0.065)):
        fp = G(sg * 0.1, fy)
        pen.oval(fp[0], fp[1], 0.05 * h * k, 0.019 * h, sp["dk"])
        pen.oval(fp[0] + sg * 0.004 * h, fp[1] - 0.002 * h, 0.045 * h * k, 0.015 * h, mix(sp["skin"], (255, 214, 190), 0.35))


def head_y_frac(sp):
    B = props_of(sp); return 1 - B["head"] / 2
