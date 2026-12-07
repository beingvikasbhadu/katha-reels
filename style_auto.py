"""Style AUTO: renders any story written in the director JSON format (see story_writer.py) with the rig + background library.

script.json:
  cast:   {id: {"preset": "karna", "name": "कर्ण", ...overrides}}
  scenes: {sid: {"bg": "battlefield", "tod": "sunset", "mood": 0, "music": "epic", "fx": ["dust"],
                 "chars": [{"id": "karna", "at": "left|center|right|farleft|farright", "size": "close|medium|full|far|giant",
                            "pose": "rest", "expr": "calm", "sit": false, "back": false, "enter": "rise|left|right|fade", "walk": false}]}}
  lines:  [{"scene": sid, "who": "narrator|<cast id>", "text": "...|...", "cue": "...", "punch": bool,
            "pose": {id: pose}, "expr": {id: expr}, "focus": id|"wide", "fx": [...], "prop": item, "card": "text"}]
"""
import math
from functools import lru_cache
import numpy as np
from PIL import Image, ImageFilter
import common
from common import W, H
import puppet as P
import rig
import backgrounds as BG
from puppet import S, CW, CH, lerp, ease, hrand, clamp, pop_in, Pen

OWN_CAMERA = True
_G = {"ctx": None, "t": 0.0, "cam": (0.0, 0.0, 1.0), "specs": {}}
SLOT = {"center": 540, "left": 285, "right": 795, "farleft": 160, "farright": 920}
SIZE = {"close": (1500, 780), "medium": (1080, 820), "full": (720, None), "far": (340, None), "giant": (2300, 640)}
DEPTH = {"giant": 0, "far": 1, "full": 2, "medium": 3, "close": 4}
BEHIND_FX = {"divine_light", "coins"}
TALK_GESTURES = ["ask", "rest", "offer", "ask"]


def setup(ctx):
    _G["ctx"] = ctx
    _G["beats"] = {}; _G["spec_cache"] = {}; _G["plans"] = {}
    _G["specs"] = {cid: rig.make_spec(cv if isinstance(cv, dict) else {"preset": str(cv)}) for cid, cv in ctx["script"].get("cast", {}).items()}


def spec_at(cid, line):
    """Character spec with every 'set' change from the lines spoken so far applied (e.g. Karna loses his kavach)."""
    base = _G["ctx"]["script"]["cast"].get(cid, {})
    base = dict(base) if isinstance(base, dict) else {"preset": str(base)}
    upto = line["i"] if line else -1
    changed = False
    for l in _G["ctx"]["script"]["lines"][: upto + 1]:
        ch = (l.get("set") or {}).get(cid)
        if isinstance(ch, dict): base.update(ch); changed = True
    if not changed: return _G["specs"][cid]
    key = (cid, upto)
    if key not in _G.setdefault("spec_cache", {}): _G["spec_cache"][key] = rig.make_spec(base)
    return _G["spec_cache"][key]


def scene_lines(name):
    return [l for l in _G["ctx"]["tm"]["lines"] if l["scene"] == name]


def script_line(l):
    return _G["ctx"]["script"]["lines"][l["i"]] if "i" in l and l["i"] < len(_G["ctx"]["script"]["lines"]) else {}


def cur(name, t, lead=0.12):
    ls = scene_lines(name)
    li = 0
    for i, l in enumerate(ls):
        if l["start"] - lead <= t: li = i
    l = ls[li] if ls else None
    if not l: return 0, None, 0
    pi = max(0, sum(1 for p in l.get("ph", [l["start"]]) if p - lead <= t) - 1)
    return li, l, pi


def px(depth): return _G["cam"][0] * (1 - depth)


def place(cid, ch, ground):
    sp = _G["specs"][cid]
    size = ch.get("size", "medium") if ch.get("size") in SIZE else "medium"
    x = SLOT.get(ch.get("at"), ch.get("at") if isinstance(ch.get("at"), (int, float)) else 540)
    if size == "giant": x = 540
    h, head_y = SIZE[size]
    if sp["kid"]: h *= 0.8
    hf = rig.head_y_frac(sp)
    if ch.get("sit"): hf -= rig.props_of(sp)["hip"] - 0.13
    if head_y is None:
        feet = ground if size == "full" else ground - 200
    else:
        feet = head_y + hf * h + (90 if sp["kid"] and size == "medium" else 0)
    return x, feet, h, feet - hf * h


def scene_cfg(name):
    return _G["ctx"]["script"].get("scenes", {}).get(name, {"bg": "plain", "chars": []})


def focus_of(name, li):
    """Camera target (x, y, zoom) for the li-th line of a scene."""
    sc = scene_cfg(name); ls = scene_lines(name)
    if not ls: return (540, 960, 1.0)
    l = ls[min(li, len(ls) - 1)]; sl = script_line(l)
    f = sl.get("focus") or (l.get("who") if l.get("who") != "narrator" else None)
    chars = {c["id"]: c for c in sc.get("chars", []) if c.get("id") in _G["specs"]}
    if not f or f == "wide" or f not in chars or len(chars) == 1 and chars[f].get("size") in ("close", "giant"):
        return (540, 960, 1.0)
    ch = chars[f]; x, feet, h, hy = place(f, ch, 1460)
    z = {"close": 1.08, "medium": 1.32, "full": 1.75, "far": 1.0, "giant": 1.15}.get(ch.get("size", "medium"), 1.3)
    return (x, hy + 260 / z, z)


# ---------- motion v2: beats synced to the voice ----------
BEAT = 1.7            # seconds between shot / gesture changes (cut on the nearest spoken word)
ACTING = {"rest", "hold", "ask", "askL", "offer", "point", "pointL", "hips", "shrug", "stop", "bless", "heart", "think"}
GEST = {"calm": ["ask", "offer", "askL", "heart", "hold", "shrug"], "serene": ["bless", "offer", "heart", "ask"],
        "angry": ["point", "hips", "pointL", "stop", "point"], "stern": ["hips", "point", "stop", "askL"],
        "sad": ["heart", "rest", "think", "askL"], "weary": ["think", "heart", "rest", "shrug"],
        "fear": ["stop", "shrug", "heart", "ask"], "surprised": ["shrug", "stop", "ask", "offer"],
        "laugh": ["offer", "ask", "shrug", "askL"], "happy": ["offer", "ask", "bless", "askL"]}


def chars_in(name):
    return [c["id"] for c in scene_cfg(name).get("chars", []) if c.get("id") in _G["specs"]]


def actor_of(name, li):
    """Who the story is about during line li: the speaker, else the line's focus, else characters take turns."""
    ls = scene_lines(name); ids = chars_in(name)
    if not ls or not ids: return None
    l = ls[min(li, len(ls) - 1)]; sl = script_line(l)
    if l.get("who") in ids: return l["who"]
    if sl.get("focus") in ids: return sl["focus"]
    return ids[li % len(ids)]


def beats(name):
    """[(time, line index, beat index in line, beat index in scene)] - a new beat every ~BEAT s, landing on a word onset."""
    bc = _G.setdefault("beats", {})
    if name in bc: return bc[name]
    out = []
    for li, l in enumerate(scene_lines(name)):
        last = l["start"]; out.append((l["start"], li, 0, len(out)))
        for w in l.get("words") or []:
            if w["s"] - last >= BEAT and l["end"] - w["s"] > 0.9:
                out.append((w["s"], li, out[-1][2] + 1, len(out))); last = w["s"]
    bc[name] = out
    return out


def beat_at(name, t, lead=0.12):
    bs = beats(name); k = 0
    for i, b in enumerate(bs):
        if b[0] - lead <= t: k = i
    return k, bs


TENSE_EXPR = {"angry", "fear", "stern", "surprised"}
TENSE_MUSIC = {"tense", "battle", "anger", "mystery"}
HERO_MUSIC = {"epic", "triumph", "divine"}
DUTCH = 5.0           # degrees of camera roll on tense beats


def char_cfg(name, cid):
    return next((c for c in scene_cfg(name).get("chars", []) if c.get("id") == cid), None)


def framing(name, kind, cid, other=None, dutch=0.0):
    ch = char_cfg(name, cid)
    if kind in ("wide", "crane") or not ch: return (540, 960, 1.0)
    x, feet, h, hy = place(cid, ch, 1460)
    zm = {"close": 1.0, "medium": 1.25, "full": 1.6, "far": 1.9, "giant": 1.0}.get(ch.get("size", "medium"), 1.25)
    if kind == "med": z = max(1.08, zm); fr = (x, hy + 300 / z, z)
    elif kind == "low": z = max(1.15, zm * 1.1); fr = (x, hy + 360 / z, z)
    elif kind == "ots":   # speaker sits off-centre, the listener's shoulder fills the other side
        z = min(1.9, max(1.35, zm * 1.25)); oc = char_cfg(name, other)
        side = 1 if oc and place(other, oc, 1460)[0] >= x else -1
        fr = (x + side * (W / z) * 0.17, hy + 200 / z, z)
    else: z = min(2.0, max(1.35, zm * 1.4)); fr = (x, hy + 130 / z, z)   # close on the face
    if dutch: fr = (fr[0], fr[1], max(fr[2], 1.2))   # a rolled frame needs spare canvas round the edges
    return fr


def plans(name):
    """One shot per beat: {kind, cid, other, dutch, whip}. Narration cycles wide/med/close/low; dialogue uses
    over-the-shoulder + close; scenes open with a crane-down; tense beats get a dutch roll; a change of subject whip-pans."""
    pc = _G.setdefault("plans", {})
    if name in pc: return pc[name]
    sc = scene_cfg(name); ids = chars_in(name); ls = scene_lines(name); out = []
    music = sc.get("music", "")
    for k, (_, li, b, n) in enumerate(beats(name)):
        l = ls[li]; sl = script_line(l); a = actor_of(name, li)
        ch = char_cfg(name, a) or {}
        expr = (sl.get("expr") or {}).get(a) or ch.get("expr", "calm")
        tense = expr in ("angry", "fear") or l.get("cue") in ("hit", "sting") or ((expr in TENSE_EXPR or music in TENSE_MUSIC) and n % 3 == 1)
        hero = music in HERO_MUSIC or ch.get("size") == "giant"
        other = next((o for o in ids if o != a), None)
        if not ids or sl.get("focus") == "wide" or sl.get("prop") or sl.get("card"):   # props/cards sit centre-top: keep them in frame
            kind = "crane" if n == 0 and not (sl.get("prop") or sl.get("card")) else "wide"
        elif l.get("who") in ids:
            kind = ("ots", "close", "ots", "med")[b % 4] if other else ("med", "close", "low")[b % 3]
        else:
            kind = "crane" if n == 0 else ("wide", "med", "close", "low", "med", "close")[n % 6]
            if kind == "low" and not hero and n % 12 != 3: kind = "med"
        dutch = (DUTCH if n % 2 else -DUTCH) if tense and kind in ("close", "med", "low", "ots") else 0.0
        prev = out[-1] if out else None
        whip = bool(prev and prev["cid"] != a and kind not in ("wide", "crane") and prev["kind"] not in ("wide", "crane"))
        out.append({"kind": kind, "cid": a, "other": other, "dutch": dutch, "whip": whip})
    pc[name] = out
    return out


def kb(n, u, kind, el):
    """Movement inside a beat so the frame is never still: drift, crane-down, or a low-angle tilt up to the face."""
    if kind == "crane":
        c = 1 - ease(el / 1.8); return (0.0, -420 * c, 1 + 0.28 * c)
    if kind == "low":
        e = ease(u); return (0.0, 380 * (1 - e), 1 + 0.06 * e)
    d = 1 if n % 2 else -1
    return (d * 46 * (u - 0.5), -18 * u, 1 + 0.05 * u)


def shot(name, lt, dur, t):
    ls = scene_lines(name)
    k, bs = beat_at(name, t)
    _G["roll"] = _G["whip"] = 0.0; _G["plan"] = None
    if bs:
        pl = plans(name); cp = pl[k]; _G["plan"] = cp
        bt = bs[k][0] - 0.12; nt = bs[k + 1][0] - 0.12 if k + 1 < len(bs) else bt + max(1.0, dur - lt + (t - bt))
        u = clamp((t - bt) / max(nt - bt, 0.3))
        cv = framing(name, cp["kind"], cp["cid"], cp["other"], cp["dutch"]); ck = kb(bs[k][3], u, cp["kind"], t - bt)
        if k > 0:
            pp = pl[k - 1]; pu_dur = bt - (bs[k - 1][0] - 0.12)
            pv = framing(name, pp["kind"], pp["cid"], pp["other"], pp["dutch"]); pk = kb(bs[k - 1][3], 1.0, pp["kind"], pu_dur)
        else:
            pp, pv, pk = cp, cv, ck
        cut = "ots" in (cp["kind"], pp["kind"]) and k > 0   # the foreground shoulder must not slide in, so cut
        tr = 0.24 if cp["whip"] else 0.55
        e = 1.0 if cut else ease((t - bt) / tr)
        if cp["whip"] and not cut and 0 < (t - bt) < tr: _G["whip"] = math.sin(math.pi * (t - bt) / tr) * (1 if cv[0] >= pv[0] else -1)
        x, y, z = (lerp(a, b_, e) for a, b_ in zip(pv, cv))
        dx, dy, dz = (lerp(a, b_, e) for a, b_ in zip(pk, ck))
        x += dx / z; y += dy / z; z *= dz
        _G["roll"] = lerp(pp["dutch"], cp["dutch"], e) + (0.6 * math.sin(t * 0.9) if cp["dutch"] else 0.0)
    else:
        x, y, z = 540, 960, 1 + 0.06 * min(1.0, lt / max(dur, 0.1))
    x += 10 * math.sin(t * 0.35)
    sx = sy = 0.0
    for l in ls:
        if l["start"] - 0.05 > t: continue
        if l.get("punch"):
            last = max([p for p in l.get("ph", []) if p <= t] or [-99.0])
            if t - last < 1.0: z *= 1 + 0.08 * math.exp(-(t - last) * 6)
        cue = l.get("cue"); ct = l["end"] + 0.1 if cue == "sting" else l["start"]
        if cue in ("boom", "hit", "sting", "dhum") and 0 <= t - ct < 1.5:
            k = math.exp(-(t - ct) * 5)
            z *= 1 + (0.14 if cue in ("hit", "sting") else 0.08) * k
            if cue in ("hit", "sting"): sx, sy = 16 * k * math.sin(t * 80), 12 * k * math.cos(t * 63)
    if t < 1.0 and _G["ctx"]["segs"][0]["scene"] == name: z *= 1 + 0.22 * math.exp(-t * 4)
    return x + sx, y + sy, z


def char_state(name, cid, ch, li, line, pi, t):
    ls = scene_lines(name)
    default = ch.get("pose", "rest") if ch.get("pose") in rig.POSES else "rest"
    def pose_at(k):
        if k < 0: return default
        for j in range(k, -1, -1):
            p_ = (script_line(ls[j]).get("pose") or {}).get(cid)
            if p_ in rig.POSES: return p_
        if ls[k].get("who") == cid and default in ("rest", "hold"): return TALK_GESTURES[k % len(TALK_GESTURES)]
        return default
    def expr_at(k):
        for j in range(k, -1, -1):
            e_ = (script_line(ls[j]).get("expr") or {}).get(cid)
            if e_: return e_
        return ch.get("expr", "calm")
    def pose_beat(bk):
        if bk < 0: return default
        _, k, b, _n = bs[bk]
        base = pose_at(k)
        if b == 0 and k > 0 and actor_of(name, k) == cid and base in ACTING and not (script_line(ls[k]).get("pose") or {}).get(cid):
            b = 1   # a narrated line still gets a fresh gesture at its start
        if b == 0 or actor_of(name, k) != cid or base not in ACTING: return base
        cyc = GEST.get(expr_at(k), GEST["calm"])
        return cyc[(k * 2 + b + hash(cid)) % len(cyc)]
    bk, bs = beat_at(name, t)
    if not bs:
        return pose_at(li), pose_at(li), expr_at(li)
    cur_p, prev_p = pose_beat(bk), pose_beat(bk - 1)
    u = ease((t - bs[bk][0] + 0.12) / 0.4)
    arms = rig.blend_arms(prev_p, cur_p, u) if prev_p != cur_p else cur_p
    return arms, cur_p, expr_at(li)


def word_beat(line, t):
    """0..1 accent that kicks on every spoken word, for nods and body bounce; also returns the word index."""
    best, wi = 0.0, 0
    for i, w in enumerate((line or {}).get("words") or []):
        if w["s"] - 0.03 <= t: best, wi = math.exp(-(t - w["s"] + 0.03) * 7), i
    return best, wi


def draw_scene(name, lt, dur, t, ctx):
    if _G["ctx"] is not ctx: setup(ctx)
    _G["t"] = t
    x, y, z = shot(name, lt, dur, t)
    cw, chh = W / z, H / z
    x0 = min(max(x - cw / 2, 0), W - cw); y0 = min(max(y - chh / 2, 0), H - chh)
    _G["cam"] = (x0 + cw / 2 - 540, y0 + chh / 2 - 960, z)
    sc = scene_cfg(name)
    li, line, pi = cur(name, t)
    sl = script_line(line) if line else {}
    c = Image.new("RGB", (CW, CH), (0, 0, 0))
    ground = BG.bg(sc.get("bg", "plain"), c, t, sc.get("tod", "sunset"), float(sc.get("mood", 0) or 0), px)
    fxs = list(dict.fromkeys((sc.get("fx") or []) + (sl.get("fx") or [])))
    for f in fxs:
        if f in BEHIND_FX: BG.fx(c, f, t)
    pl = _G.get("plan")
    dof = clamp((z - 1.3) / 0.5) if pl and pl["kind"] in ("close", "ots") else 0.0
    if dof > 0.05:   # shallow depth of field: soften the background behind a close-up
        bl = c.resize((CW // 4, CH // 4), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2 + 3 * dof)).resize((CW, CH), Image.BILINEAR)
        c = Image.blend(c, bl, min(1.0, 0.35 + 0.65 * dof))
    chars = [ch for ch in sc.get("chars", []) if ch.get("id") in _G["specs"]]
    chars.sort(key=lambda ch: DEPTH.get(ch.get("size", "medium"), 3))
    pos = {ch["id"]: place(ch["id"], ch, ground) for ch in chars}
    speaker = line.get("who") if line else None
    t0 = scene_lines(name)[0]["start"] - 0.2 if scene_lines(name) else t - lt
    ots = pl["other"] if pl and pl["kind"] == "ots" and pl["other"] in pos else None
    for ch in chars:
        cid = ch["id"]; sp = spec_at(cid, line)
        if cid == ots: continue   # drawn below as the foreground shoulder instead
        cx, feet, h, hy = pos[cid]
        arms, pose_name, expr = char_state(name, cid, ch, li, line, pi, t)
        talk = common.talk(ctx, cid, t)
        others = [o for o in pos if o != cid]
        look, turn = (0.0, 0.0), 0.0
        tgt = speaker if speaker in pos and speaker != cid else (min(others, key=lambda o: abs(pos[o][0] - cx)) if others and speaker == cid else None)
        if tgt:
            d = pos[tgt][0] - cx
            look = (0.6 if d > 0 else -0.6, clamp((pos[tgt][3] - hy) / 600, -0.6, 0.6)); turn = 0.3 if d > 0 else -0.3
        ent = ch.get("enter"); ue = ease((t - t0) / 0.9)
        if ent == "rise": feet += (1 - ue) * 700
        elif ent == "left": cx -= (1 - ue) * 800
        elif ent == "right": cx += (1 - ue) * 800
        tilt = 0.0
        if line and cid == actor_of(name, li) and pose_name in ACTING | {"namaste", "bless", "arms_up", "fight"}:
            wb, wi = word_beat(line, t)   # nod + small dip on every word of the narration/dialogue
            tilt = 0.045 * wb * (1 if wi % 2 else -1)
            feet += 7 * wb * h / 1000
            cx += 5 * math.sin(t * 1.1 + hash(cid) % 7)
        else:
            cx += 6 * math.sin(t * 0.7 + hash(cid) % 11)   # idle weight shift
        walk = None
        if ch.get("walk"):
            walk = t * 6.5; cx += lerp(-120, 120, clamp(lt / max(dur, 1)))
            arms = {1: (0.15 + 0.25 * math.sin(walk), -0.1, "relax", None), -1: (0.15 - 0.25 * math.sin(walk), -0.1, "relax", None)}
        rig.figure(c, sp, cx, feet, h, pose=pose_name, arms=arms, talk=talk, look=look, expr=expr, t=t, seed=hash(cid) % 97,
                   back=bool(ch.get("back")), turn=turn if not ch.get("back") else 0.0, sit=bool(ch.get("sit")), walk=walk, tilt=tilt)
        if ent == "fade" and ue < 1:
            pass
    if ots:   # over-the-shoulder: the listener, seen from behind, big and dark at the frame edge
        sp_o = spec_at(ots, line); spk = pl["cid"]
        side = 1 if pos[ots][0] >= pos[spk][0] else -1
        hl = max(pos[spk][2] * 1.5, chh * 1.15)
        hf = rig.head_y_frac(sp_o)
        rig.figure(c, sp_o, x0 + cw * (0.5 + side * 0.43), y0 + chh * 0.6 + hf * hl, hl, pose="rest", t=t, seed=hash(ots) % 97,
                   back=True, tint=((14, 10, 24), 0.5), shadow=False, halo=0.0, tilt=0.02 * math.sin(t * 0.8))
    bokeh(c, sc, t, x0, y0, cw, chh)
    for f in fxs:
        if f not in BEHIND_FX: BG.fx(c, f, t)
    if sl.get("prop") and line and t > 4.4:
        u = pop_in((t - line["start"]) / 0.4)
        if u > 0.02:
            P.glow(c, 540, 420, 220 * u, (255, 220, 140), 0.7)
            rig.item(c, sl["prop"], (540, 440), (800 if sl["prop"] in ("kavach", "crown") else 600) * u, 1, t, rig.make_spec({"preset": "king"}))
    if sl.get("card") and line:
        P.big_text(c, str(sl["card"])[:28], 250, 90, (255, 214, 120), ease((t - line["start"]) / 0.3))
    if line and line.get("cue") == "rewind":
        vhs(c, t)
    if sc.get("chars") == [] and name == _G["ctx"]["segs"][-1]["scene"]:
        cta(c, lt, t)
    roll = _G.get("roll", 0.0)
    if abs(roll) > 0.2:   # dutch angle: crop a larger box, rotate, centre-crop; shrink the roll if there is no spare canvas
        ra = math.radians(abs(roll)); f = math.cos(ra) + (H / W) * math.sin(ra)
        if z < f: roll *= max(0.0, (z - 1) / (f - 1)); ra = math.radians(abs(roll)); f = math.cos(ra) + (H / W) * math.sin(ra)
    if abs(roll) > 0.2:
        bw, bh = cw * f, chh * f
        bx = min(max(x0 + cw / 2 - bw / 2, 0), W - bw); by = min(max(y0 + chh / 2 - bh / 2, 0), H - bh)
        Wf, Hf = int(W * f) + 2, int(H * f) + 2
        big = c.resize((Wf, Hf), Image.BICUBIC, box=(bx * S, by * S, (bx + bw) * S, (by + bh) * S), reducing_gap=2.0).rotate(roll, Image.BICUBIC)
        img = big.crop(((Wf - W) // 2, (Hf - H) // 2, (Wf - W) // 2 + W, (Hf - H) // 2 + H))
    else:
        img = c.resize((W, H), Image.BICUBIC, box=(x0 * S, y0 * S, (x0 + cw) * S, (y0 + chh) * S), reducing_gap=2.0)
    a = np.asarray(img).astype(np.int16)
    wh = _G.get("whip", 0.0)
    if abs(wh) > 0.05:   # whip-pan: horizontal motion blur while the camera swings between characters
        sh = int(70 * abs(wh)); acc = a.astype(np.int32)
        for s_ in (sh // 3, 2 * sh // 3, sh):
            acc += np.roll(a, s_, axis=1) + np.roll(a, -s_, axis=1)
        a = (acc // 7).astype(np.int16)
    a = a + grains()[int(t * 30) % 4]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


BOKEH_BG = {"forest", "ashram", "river", "devlok", "cosmic", "palace", "court", "city", "lanka", "kailash", "night", "village"}
BOKEH_TOD = {"sunset": (255, 190, 110), "dawn": (255, 205, 150), "night": (170, 195, 255), "divine": (255, 225, 150)}


def bokeh(c, sc, t, x0, y0, cw, chh):
    """Soft out-of-focus light specks drifting in front of the camera (they ride with the frame, so they read as foreground)."""
    tod = sc.get("tod", "sunset")
    if tod not in BOKEH_TOD and sc.get("bg") not in BOKEH_BG or tod in ("storm", "blood"): return
    col = BOKEH_TOD.get(tod, (255, 215, 150))
    for i in range(6):
        sp = 0.012 + 0.01 * hrand(i, 3)
        fx = (hrand(i, 1) + t * sp * (1 if i % 2 else -1)) % 1.2 - 0.1
        fy = (hrand(i, 2) - t * sp * 0.6) % 1.2 - 0.1
        r = cw * (0.035 + 0.05 * hrand(i, 4))
        k = 0.16 + 0.12 * (0.5 + 0.5 * math.sin(t * (0.6 + hrand(i, 5)) + i))
        P.glow(c, x0 + fx * cw, y0 + fy * chh, r, col, k)


def vhs(c, t):
    a = np.array(c); fr = int(t * 12)
    for k in range(9):
        y0 = int(hrand(k, fr) * CH); hg = int(S * (20 + 90 * hrand(k, 5)))
        a[y0:y0 + hg] = np.roll(a[y0:y0 + hg], int(S * (-120 + 240 * hrand(k, fr + 3))), axis=1)
    a[..., 0] = np.roll(a[..., 0], S * 10, axis=1); a[..., 2] = np.roll(a[..., 2], -S * 10, axis=1)
    a[::S * 4] = (a[::S * 4] * 0.55).astype(np.uint8)
    c.paste(Image.fromarray(np.clip(a.astype(np.float32) * 0.75 + np.array([10, 40, 60]) * 0.25 + 20, 0, 255).astype(np.uint8), "RGB"))


def cta(c, lt, t):
    sc = _G["ctx"]["script"]
    ttl = sc.get("title", ""); size = 110
    while size > 50 and common.font(int(size * S)).getlength(ttl) > 960 * S: size -= 6
    P.big_text(c, ttl, 560, size, (255, 214, 120), ease(lt / 0.5))
    a = ease((lt - 0.6) / 0.5)
    pen = Pen(c); bw, by = 520, 1020; pop = 1 + 0.04 * math.sin(t * 5)
    pen.d.rounded_rectangle([S * (W / 2 - bw / 2 * pop), S * by, S * (W / 2 + bw / 2 * pop), S * (by + 130 * pop)], S * 65, fill=(255, 176, 40, int(255 * a)))
    P.big_text(c, "फ़ॉलो करें", by + 10, 70, (40, 10, 0), a, (255, 176, 40))
    f2 = common.font(int(46 * S), False); h2 = sc.get("handle", "@handle")
    pen.d.text(((CW - f2.getlength(h2)) / 2, S * (by + 160)), h2, font=f2, fill=(255, 230, 200, int(230 * a)))


@lru_cache(maxsize=1)
def grains():
    rng = np.random.default_rng(7)
    return [rng.integers(-7, 8, (H, W, 1), dtype=np.int16) for _ in range(4)]
