"""Shared reel engine: scene timing, crossfades, camera, captions, parallel render + mux.
A style module must define:  draw_scene(name, lt, dur, t, ctx) -> PIL RGB image (W x H)
where lt = seconds since the scene started, dur = scene length, t = global time.
"""
import json, math, os, subprocess, importlib, wave
from functools import lru_cache
from pathlib import Path
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio_ffmpeg

W, H, FPS = 1080, 1920, 30
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
_FD = Path(__file__).parent / "fonts"
_WB, _WR = r"C:\Windows\Fonts\NirmalaB.ttf", r"C:\Windows\Fonts\Nirmala.ttf"
_NOTO = "/usr/share/fonts/truetype/noto/"
def _pick(*c): return next((x for x in c if os.path.exists(x)), c[-1])
FONT_BOLD = _pick(_WB, str(_FD / "NotoSansDevanagari-Bold.ttf"), _NOTO + "NotoSansDevanagari-Bold.ttf")
FONT_REG = _pick(_WR, str(_FD / "NotoSansDevanagari-Regular.ttf"), _NOTO + "NotoSansDevanagari-Regular.ttf")
XF = 0.38            # crossfade seconds
CAP_Y = 1490         # caption centre line: below the characters, above Instagram's bottom UI
CAP_MAXW = 820
SERIES = "वेदों की कहानियाँ"
ACCENT = {"narrator": (255, 196, 46), "boy": (110, 215, 255), "father": (255, 120, 60), "yama": (255, 70, 70)}
TAG = {"boy": "नचिकेता", "father": "पिता", "yama": "यमराज"}


@lru_cache(maxsize=32)
def font(size, bold=True):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size, layout_engine=ImageFont.Layout.RAQM)


def load(story: Path):
    script = json.loads((story / "script.json").read_text(encoding="utf-8"))
    tm = json.loads((story / "timings.json").read_text(encoding="utf-8"))
    total = tm["duration"] + 2.5
    segs = []
    for l in tm["lines"]:
        if segs and segs[-1]["scene"] == l["scene"]:
            segs[-1]["lines"].append(l)
        else:
            segs.append({"scene": l["scene"], "lines": [l]})
    for i, s in enumerate(segs):
        s["start"] = 0.0 if i == 0 else s["lines"][0]["start"] - 0.2
        s["end"] = segs[i + 1]["lines"][0]["start"] - 0.2 if i + 1 < len(segs) else total
    return {"script": script, "tm": tm, "segs": segs, "total": total, "story": story, "env": voice_env(story, total)}


def voice_env(story: Path, total):
    """Loudness of the narration per video frame, 0..1 (drives mouths, eyes, glows)."""
    with wave.open(str(story / "audio" / "narration.wav")) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    hop = sr // FPS; n = int(total * FPS) + 2
    x = np.pad(x, (0, max(0, n * hop - len(x))))[: n * hop]
    rms = np.sqrt((x.reshape(n, hop) ** 2).mean(1))
    ref = np.percentile(rms[rms > 0.01], 90) if (rms > 0.01).any() else 1.0
    e = np.clip(rms / ref, 0, 1) ** 0.8
    return np.maximum(e, np.concatenate([[0], e[:-1]]) * 0.6)   # quick attack, short release


PALETTE = [(110, 215, 255), (255, 120, 60), (255, 90, 90), (150, 255, 140), (230, 140, 255), (255, 220, 90)]


def accent(ctx, who):
    if who in ACCENT or who not in ctx["script"].get("cast", {}): return ACCENT.get(who, ACCENT["narrator"])
    ids = [k for k in ctx["script"]["cast"]]
    return tuple(ctx["script"]["cast"][who].get("accent") or PALETTE[ids.index(who) % len(PALETTE)])


def tag_of(ctx, who):
    c = ctx["script"].get("cast", {}).get(who)
    if isinstance(c, dict) and c.get("name"): return c["name"]
    return TAG.get(who)


def line_at(ctx, t, pre=0.05, post=0.15):
    for l in ctx["tm"]["lines"]:
        if l["start"] - pre <= t <= l["end"] + post: return l
    return None


def talk(ctx, who, t):
    l = line_at(ctx, t, 0.0, 0.05)
    if not l or l.get("who", "narrator") != who: return 0.0
    i = min(len(ctx["env"]) - 1, int(t * FPS))
    return float(ctx["env"][i])


# ---------- captions ----------
def chunks(words, maxw=3, maxc=22):
    out, cur = [], []
    for i, w in enumerate(words):
        if cur and (len(cur) >= maxw or sum(len(words[j]["w"]) for j in cur) + len(w["w"]) > maxc):
            out.append(cur); cur = []
        cur.append(i)
    if cur: out.append(cur)
    return out


def draw_captions(img, t, ctx):
    line = None
    for l in ctx["tm"]["lines"]:
        if l["start"] - 0.05 <= t <= l["end"] + 0.3:
            line = l
    if not line or not line["words"]:
        return
    who = line.get("who", "narrator"); acc = accent(ctx, who)
    words = line["words"]
    cur = max([i for i, w in enumerate(words) if w["s"] <= t + 0.03] or [0])
    ch = next(c for c in chunks(words) if cur in c)
    since = t - words[ch[0]]["s"]
    pop = 1.0 if since > 0.12 else 0.86 + 0.14 * max(0, since) / 0.12
    base = 84 * pop
    def wfont(i): return font(int(base * (1.22 if words[i].get("k") else 1.0)))
    sp = font(int(base)).getlength(" ")
    rows, row, rw = [], [], 0
    for i in ch:
        wl = wfont(i).getlength(words[i]["w"])
        if row and rw + sp + wl > CAP_MAXW:
            rows.append((row, rw)); row, rw = [], 0
        rw += (sp if row else 0) + wl; row.append(i)
    rows.append((row, rw))
    d = ImageDraw.Draw(img)
    lh = int(122 * pop)
    y = CAP_Y - lh * len(rows) // 2 + int(base * 0.95)    # baseline of first row
    tag = tag_of(ctx, who)
    if tag:   # speaker name tag
        tf = font(40); tw = tf.getlength(tag)
        ty = CAP_Y - lh * len(rows) // 2 - 96
        d.rounded_rectangle([(W - tw) / 2 - 24, ty, (W + tw) / 2 + 24, ty + 60], 30, fill=acc)
        d.text(((W - tw) / 2, ty + 4), tag, font=tf, fill=(20, 8, 4), language="hi")
    for row, rw in rows:
        x = (W - rw) / 2
        for i in row:
            wtxt = words[i]["w"]; f = wfont(i)
            spoken = words[i]["s"] <= t + 0.03
            col = acc if i == cur else ((255, 236, 200) if not words[i].get("k") else (255, 255, 255))
            jx = jy = 0
            if words[i].get("k") and i == cur:   # keyword lands with a little shake
                k = max(0.0, 1 - (t - words[i]["s"]) / 0.25)
                jx, jy = 6 * k * math.sin(t * 90), 5 * k * math.cos(t * 75)
            d.text((x + jx, y + jy), wtxt, font=f, fill=col, stroke_width=9 if words[i].get("k") else 8, stroke_fill=(10, 6, 4),
                   language="hi", anchor="ls")
            if words[i].get("k") and spoken:
                ul = f.getlength(wtxt)
                d.rounded_rectangle([x + 4, y + 12, x + ul - 4, y + 20], 4, fill=acc)
            x += f.getlength(wtxt) + sp
        y += lh


def draw_title(img, t, ctx):
    d = ImageDraw.Draw(img)
    sf = font(40)
    s = ctx["script"].get("series", SERIES)
    w = sf.getlength(s)
    d.rounded_rectangle([(W - w) / 2 - 28, 118, (W + w) / 2 + 28, 186], 34, fill=(0, 0, 0, 0), outline=(255, 196, 46), width=3)
    d.text(((W - w) / 2, 124), s, font=sf, fill=(255, 220, 150), language="hi")
    if t < 4.2:
        a = 1.0 if t < 3.4 else max(0.0, 1 - (t - 3.4) / 0.8)
        tf = font(104)
        title = ctx["script"]["title"]
        tw = tf.getlength(title)
        col = tuple(int(c * a) for c in (255, 205, 90))
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        ld.text(((W - tw) / 2, 250), title, font=tf, fill=(255, 205, 90, int(255 * a)), stroke_width=9,
                stroke_fill=(30, 8, 0, int(255 * a)), language="hi")
        src = ctx["script"].get("source", "")
        if src:
            sf2 = font(46, bold=False)
            ld.text(((W - sf2.getlength(src)) / 2, 395), src, font=sf2, fill=(255, 235, 200, int(230 * a)),
                    stroke_width=5, stroke_fill=(0, 0, 0, int(230 * a)), language="hi")
        img.paste(Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB"))


@lru_cache(maxsize=1)
def vignette():
    y, x = np.mgrid[0:H, 0:W]
    r = np.sqrt(((x - W / 2) / (W * 0.62)) ** 2 + ((y - H * 0.46) / (H * 0.62)) ** 2)
    a = np.clip((r - 0.55) / 0.6, 0, 1) ** 1.6 * 200
    v = np.zeros((H, W, 4), np.uint8); v[..., 3] = a.astype(np.uint8)
    return Image.fromarray(v, "RGBA")


# ---------- frame assembly ----------
def camera(img, lt, dur, seed):
    z = 1.0 + 0.07 * min(1.0, lt / max(dur, 0.1))
    dx = math.sin(seed * 1.7) * 0.3
    cw, chh = W / z, H / z
    x0 = (W - cw) / 2 + dx * (W - cw) / 2
    y0 = (H - chh) / 2
    return img.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + chh))


def frame(t, ctx, style):
    segs = ctx["segs"]
    k = max(i for i, s in enumerate(segs) if s["start"] <= t or i == 0)
    s = segs[k]
    lt = t - s["start"]; dur = s["end"] - s["start"]
    cam = (lambda im, *_: im) if getattr(style, "OWN_CAMERA", False) else camera
    img = cam(style.draw_scene(s["scene"], lt, dur, t, ctx), lt, dur, k)
    if k > 0 and lt < XF:
        p = segs[k - 1]
        plt = t - p["start"]; pdur = p["end"] - p["start"]
        prev = cam(style.draw_scene(p["scene"], plt, pdur, t, ctx), plt, pdur, k - 1)
        a = lt / XF
        img = Image.blend(prev, img, a * a * (3 - 2 * a))
    img = Image.alpha_composite(img.convert("RGBA"), vignette())
    draw_title(img, t, ctx)
    draw_captions(img, t, ctx)
    return img.convert("RGB")


def _render_range(args):
    story, style_name, f0, f1, out = args
    done = Path(out + ".ok")
    if done.exists() and Path(out).exists():   # resumable: keep chunks finished by an earlier run
        return out
    ctx = load(Path(story))
    style = importlib.import_module(style_name)
    if hasattr(style, "setup"): style.setup(ctx)
    p = subprocess.Popen([FFMPEG, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                          "-profile:v", "high", out], stdin=subprocess.PIPE)
    for fi in range(f0, f1):
        p.stdin.write(frame(fi / FPS, ctx, style).tobytes())
    p.stdin.close(); p.wait()
    if p.returncode == 0: done.write_text("ok")
    return out


def render(story: Path, style_name: str, out_name: str, workers=None):
    ctx = load(story)
    n = int(ctx["total"] * FPS)
    workers = workers or int(os.environ.get("RENDER_WORKERS", 5))   # each worker needs ~0.6 GB
    tmp = story / "build" / style_name; tmp.mkdir(parents=True, exist_ok=True)
    step = math.ceil(n / (workers * 4))   # many small chunks so slow scenes are shared across cores
    jobs = [(str(story), style_name, i, min(n, i + step), str(tmp / f"seg_{i:05d}_{min(n, i + step):05d}.mp4")) for j, i in enumerate(range(0, n, step))]   # named by frame range so a resume never reuses a mismatched chunk
    with Pool(workers) as pool:
        segs = list(pool.imap(_render_range, jobs, chunksize=1))
        for k, _ in enumerate(segs): pass
    print(f"rendered {len(segs)} chunks", flush=True)
    lst = tmp / "list.txt"
    lst.write_text("".join(f"file '{Path(s).resolve().as_posix()}'\n" for s in segs), encoding="utf-8")
    out = story / out_name
    subprocess.run([FFMPEG, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(story / "audio" / "mix.wav"),
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(out)], check=True)
    return out


def stills(story: Path, style_name: str, times, prefix):
    ctx = load(story)
    style = importlib.import_module(style_name)
    if hasattr(style, "setup"): style.setup(ctx)
    outs = []
    for t in times:
        p = story / "build" / f"{prefix}_{t:05.1f}.jpg"; p.parent.mkdir(parents=True, exist_ok=True)
        frame(t, ctx, style).save(p, quality=88); outs.append(p)
    return outs
