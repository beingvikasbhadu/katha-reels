"""One reel, end to end: pick a story -> write -> voice -> music -> render -> compress.
Usage: python make_reel.py [story_id]        (env: GEMINI_API_KEY, IG_HANDLE, SERIES_NAME, RENDER_WORKERS)
Prints the final paths; writes stories/<id>/post.json with the caption for the poster.
"""
import json, shutil, os, subprocess, sys, time
from pathlib import Path
import imageio_ffmpeg
import common, story_writer

ROOT = Path(__file__).parent
PY = sys.executable
# Picture format (see VERSIONS.md): v2 = the coded-puppet picture posted since launch (default); v3 = the shadow-puppet theatre (shadow_v3/auto);
# v4 = the gold painting, first take (shadow_v3/gilded); v5 = Gilded Illumination, second take (shadow_v3/illum);
# v6 = pure Gilded Illumination built from scratch (shadow_v3/v6: own figures, painted worlds, gold leaf light).
REEL_VERSION = (os.environ.get("REEL_VERSION") or "v2").strip().lower()


def run(*args):
    print(">>", " ".join(map(str, args)), flush=True)
    subprocess.run([PY, *map(str, args)], check=True, cwd=ROOT, env={**os.environ, "PYTHONIOENCODING": "utf-8"})


def with_music_credit(caption, d):
    """v2 music is CC BY 3.0: the credit must travel with the post (Instagram, Facebook, YouTube all use this caption).
    It goes before the hashtags so the 2150-character cut in post_reel.py can never remove it."""
    f = d / "audio" / "music_credits.json"
    used = json.loads(f.read_text(encoding="utf-8")) if f.exists() else []
    if not used: return caption
    credit = "🎵 Music: " + ", ".join(f'"{t}"' for t in used) + " by Kevin MacLeod (incompetech.com), licensed under CC BY 3.0 (creativecommons.org/licenses/by/3.0)"
    lines = caption.rstrip().split("\n")
    k = len(lines)
    while k > 0 and (lines[k - 1].strip().startswith("#") or not lines[k - 1].strip()): k -= 1   # trailing hashtag block
    if k == len(lines): return caption.rstrip() + "\n\n" + credit
    return "\n".join(lines[:k]).rstrip() + "\n\n" + credit + "\n\n" + "\n".join(lines[k:]).strip()


def render_v3(d, page="auto/index.html"):
    """v3 shadow-puppet picture (or v4 gold painting: page gilded/index.html): staging director (Gemini, optional) → reel.json →
    headless-browser render with the narration + music mix."""
    try: run("shadow_v3/auto/director.py", d)
    except subprocess.CalledProcessError as e: print("director failed, staging from the script only:", e, flush=True)
    run("shadow_v3/auto/plan.py", d)
    out = d / "reel.mp4"
    env = {**os.environ, "FFMPEG": os.environ.get("FFMPEG") or imageio_ffmpeg.get_ffmpeg_exe()}
    cmd = ["node", "shadow_v3/render.mjs", "--page", page, "--data", str(d / "build" / "v3" / "reel.json"), "--audio", str(d / "audio" / "mix.wav"),
           "--out", str(out), "--fps", "30", "--workers", os.environ.get("RENDER_WORKERS", "4")]
    print(">>", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, cwd=ROOT, env=env)
    return out


def make_cover(d, out):
    """The reel's cover (1080x1920 JPEG, full HD): v6 paints its own (title board, hook scroll, the main characters in their scene);
    other formats use a frame just after the title appears. Never fatal: without a cover Instagram picks a frame itself."""
    cover = d / "cover.jpg"
    try:
        if REEL_VERSION == "v6":
            env = {**os.environ, "FFMPEG": os.environ.get("FFMPEG") or imageio_ffmpeg.get_ffmpeg_exe()}
            tmp = d / "build" / "cover"
            subprocess.run(["node", "shadow_v3/render.mjs", "--page", "v6/index.html", "--data", str(d / "build" / "v3" / "reel.json"), "--stills", "0",
                            "--q", "cover=1", "--stills-dir", str(tmp)], check=True, cwd=ROOT, env=env, timeout=600)
            shutil.copy(tmp / "still_000.00.jpg", cover)
        else:
            t = 4.0
            try: t = json.loads((d / "build" / "v3" / "reel.json").read_text(encoding="utf-8"))["lines"][0]["t1"] + 1.2
            except Exception: pass
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", str(out), "-frames:v", "1", "-q:v", "2", str(cover)], check=True, timeout=120)
        print("cover", cover, flush=True)
        return cover
    except Exception as e:
        print("cover failed (Instagram will pick a frame):", e, flush=True)
        return None


def main(story_id=None):
    t0 = time.time()
    story = story_writer.pick(story_id)
    d = ROOT / "stories" / story["id"]
    if not (d / "script.json").exists():
        story_writer.write(story)
    run("tts_gemini.py", d)
    run("music.py", d)
    print(f"picture format: {REEL_VERSION}", flush=True)
    if REEL_VERSION == "v3": out = render_v3(d)
    elif REEL_VERSION == "v4": out = render_v3(d, page="gilded/index.html")
    elif REEL_VERSION == "v5": out = render_v3(d, page="illum/index.html")
    elif REEL_VERSION == "v6": out = render_v3(d, page="v6/index.html")
    else: out = common.render(d, "style_auto", "reel.mp4", workers=int(os.environ.get("RENDER_WORKERS", 4)))
    post = d / "reel_post.mp4"
    # Instagram Reels spec: H.264 High, closed 2 s GOP, AAC 128k/48k stereo. The earlier 8M + copied 200k audio was rejected by IG processing.
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-i", str(out), "-c:v", "libx264", "-preset", "medium", "-profile:v", "high", "-level", "4.1",
                    "-b:v", "6M", "-maxrate", "8M", "-bufsize", "12M", "-g", "60", "-keyint_min", "60", "-sc_threshold", "0", "-r", "30", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", str(post)], check=True)
    cover = make_cover(d, out)
    sc = json.loads((d / "script.json").read_text(encoding="utf-8"))
    (d / "post.json").write_text(json.dumps({"id": story["id"], "title": sc.get("title"), "caption": with_music_credit(sc.get("caption", ""), d), "video": str(post.relative_to(ROOT)).replace("\\", "/"),
                                              **({"cover": str(cover.relative_to(ROOT)).replace("\\", "/")} if cover else {})},
                                            ensure_ascii=False, indent=1), encoding="utf-8")
    used = json.loads((ROOT / "used.json").read_text(encoding="utf-8")) if (ROOT / "used.json").exists() else {"used": []}
    if story["id"] not in used["used"]: used["used"].append(story["id"])
    (ROOT / "used.json").write_text(json.dumps(used, indent=1), encoding="utf-8")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f: f.write("story=stories/" + story["id"] + "\n")
    print(f"READY {post} ({post.stat().st_size / 1e6:.1f} MB) in {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
