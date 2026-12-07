"""Weekly YouTube compilation: all reels posted this ISO week -> one 16:9 video with chapters -> YouTube.
Usage: python compile_week.py [week-tag] [--no-upload]
Needs gh CLI + GH_TOKEN (reels are assets on the week's release, see archive_week.py), COMPOSIO_* for the upload.
"""
import json, os, re, subprocess, sys, tempfile, textwrap
from pathlib import Path
from PIL import Image, ImageDraw
import common, archive_week, yt

ROOT = Path(__file__).parent
FF = common.FFMPEG
SERIES = os.environ.get("SERIES_NAME") or "अनसुनी कथाएँ"
HANDLE = os.environ.get("IG_HANDLE") or "@ansuni_.kathayein"
FG_W = 608            # a 1080x1920 reel scaled to 1080 high
SIDE = (1920 - FG_W) // 2


def duration(p):
    err = subprocess.run([FF, "-i", str(p)], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


def stamp(sec):
    sec = int(sec); h, m, s = sec // 3600, sec // 60 % 60, sec % 60
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def panel(i, n, title, out):
    """Transparent 1920x1080 overlay: chapter + title on the left, series + handle on the right."""
    im = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx = SIDE // 2
    d.rounded_rectangle((cx - 150, 330, cx + 150, 400), 34, fill=(255, 196, 46, 235))
    f = common.font(44); d.text((cx, 366), f"कथा {i} / {n}", font=f, fill=(30, 20, 10), anchor="mm")
    y = 470
    for ln in textwrap.wrap(title, 14)[:4]:
        f = common.font(70); d.text((cx, y), ln, font=f, fill=(255, 255, 255), anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0)); y += 96
    rx = 1920 - SIDE // 2
    f = common.font(64); d.text((rx, 470), SERIES, font=f, fill=(255, 214, 120), anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    f = common.font(38, bold=False); d.text((rx, 560), "हर दिन 3 नई कथाएँ", font=f, fill=(255, 255, 255), anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
    f = common.font(34, bold=False); d.text((rx, 620), "Subscribe करें", font=f, fill=(255, 255, 255), anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
    im.save(out)


def landscape(src, png, out):
    fc = ("[0:v]split[a][b];[a]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=40:3,eq=brightness=-0.22:saturation=1.1[bg];"
          f"[b]scale={FG_W}:1080[fg];[bg][fg]overlay=(W-w)/2:0[v1];[v1][1:v]overlay=0:0,format=yuv420p[v]")
    subprocess.run([FF, "-y", "-v", "error", "-i", str(src), "-i", str(png), "-filter_complex", fc, "-map", "[v]", "-map", "0:a",
                    "-c:v", "libx264", "-preset", "veryfast", "-b:v", "3M", "-maxrate", "4M", "-bufsize", "8M", "-r", "30", "-g", "60",
                    "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", str(out)], check=True)


def main(tag=None, upload=True):
    tag = tag or archive_week.week_tag()
    done = json.loads((ROOT / "compilations.json").read_text(encoding="utf-8")) if (ROOT / "compilations.json").exists() else {}
    if tag in done: print("already uploaded:", tag, done[tag]); return
    work = Path(tempfile.mkdtemp())
    archive_week.gh("release", "download", tag, "-p", "2*.mp4", "-D", str(work))
    reels = sorted(work.glob("2*.mp4"))
    if len(reels) < 3: print("only", len(reels), "reels this week; skipping"); return
    segs, chapters, t = [], [], 0.0
    titles = []
    for i, r in enumerate(reels, 1):
        sid = r.stem.split("-", 2)[2]
        post = ROOT / "stories" / sid / "post.json"
        title = json.loads(post.read_text(encoding="utf-8")).get("title", sid) if post.exists() else sid
        titles.append(title)
        png = work / f"p{i}.png"; panel(i, len(reels), title, png)
        seg = work / f"s{i:02d}.mp4"; landscape(r, png, seg)
        chapters.append(f"{stamp(t)} {title}"); t += duration(seg); segs.append(seg)
        print("segment", i, title, flush=True)
    lst = work / "list.txt"; lst.write_text("".join(f"file '{s.as_posix()}'\n" for s in segs), encoding="utf-8")
    out = work / f"compilation-{tag}.mp4"
    subprocess.run([FF, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(out)], check=True)
    print("compiled", out.name, f"{t / 60:.1f} min", f"{out.stat().st_size / 1e6:.0f} MB", flush=True)
    title = f"{len(reels)} अनसुनी पौराणिक कथाएँ | {titles[0]}, {titles[1]} और भी | {SERIES}"
    if len(title) > 100: title = f"{len(reels)} अनसुनी पौराणिक कथाएँ | {titles[0]} और भी | {SERIES}"[:100]
    desc = (f"इस हफ्ते की {len(reels)} अनसुनी कथाएँ — वेद, पुराण, रामायण और महाभारत से। एक साथ, बिना रुके।\n\n"
            "⏱️ कथाएँ:\n" + "\n".join(chapters) +
            f"\n\nहर दिन 3 नई कथाएँ — Subscribe करें 🔔\nInstagram: {HANDLE}\n\n"
            "#पौराणिककथा #hindimythology #mahabharat #ramayan #puranas #hindukahani #sanatandharma #kahani")
    tags = ["पौराणिक कथा", "hindi kahani", "mythology", "mahabharat", "ramayan", "puran", "sanatan dharma", "hindu stories"] + titles[:10]
    if not upload: print(title); print(desc); return out
    archive_week.gh("release", "upload", tag, str(out), "--clobber")
    url = f"https://github.com/{os.environ.get('GITHUB_REPOSITORY', 'beingvikasbhadu/katha-reels')}/releases/download/{tag}/{out.name}"
    vid = yt.upload(url, title, desc, tags, timeout=5400)
    done[tag] = vid
    (ROOT / "compilations.json").write_text(json.dumps(done, indent=1), encoding="utf-8")
    print("UPLOADED", vid)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    main(a[0] if a else None, upload="--no-upload" not in sys.argv)
