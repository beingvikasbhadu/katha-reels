"""One reel, end to end: pick a story -> write -> voice -> music -> render -> compress.
Usage: python make_reel.py [story_id]        (env: GEMINI_API_KEY, IG_HANDLE, SERIES_NAME, RENDER_WORKERS)
Prints the final paths; writes stories/<id>/post.json with the caption for the poster.
"""
import json, os, subprocess, sys, time
from pathlib import Path
import imageio_ffmpeg
import common, story_writer

ROOT = Path(__file__).parent
PY = sys.executable


def run(*args):
    print(">>", " ".join(map(str, args)), flush=True)
    subprocess.run([PY, *map(str, args)], check=True, cwd=ROOT, env={**os.environ, "PYTHONIOENCODING": "utf-8"})


def main(story_id=None):
    t0 = time.time()
    story = story_writer.pick(story_id)
    d = ROOT / "stories" / story["id"]
    if not (d / "script.json").exists():
        story_writer.write(story)
    run("tts_gemini.py", d)
    run("music.py", d)
    out = common.render(d, "style_auto", "reel.mp4", workers=int(os.environ.get("RENDER_WORKERS", 4)))
    post = d / "reel_post.mp4"
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-i", str(out), "-c:v", "libx264", "-preset", "slow", "-b:v", "8M",
                    "-maxrate", "11M", "-bufsize", "16M", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", str(post)], check=True)
    sc = json.loads((d / "script.json").read_text(encoding="utf-8"))
    (d / "post.json").write_text(json.dumps({"id": story["id"], "title": sc.get("title"), "caption": sc.get("caption", ""), "video": str(post.relative_to(ROOT)).replace("\\", "/")},
                                            ensure_ascii=False, indent=1), encoding="utf-8")
    used = json.loads((ROOT / "used.json").read_text(encoding="utf-8")) if (ROOT / "used.json").exists() else {"used": []}
    if story["id"] not in used["used"]: used["used"].append(story["id"])
    (ROOT / "used.json").write_text(json.dumps(used, indent=1), encoding="utf-8")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f: f.write("story=stories/" + story["id"] + "\n")
    print(f"READY {post} ({post.stat().st_size / 1e6:.1f} MB) in {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
