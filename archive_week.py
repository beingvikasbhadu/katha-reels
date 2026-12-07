"""Keep every posted reel for the weekly YouTube compilation, as an asset on a GitHub release per ISO week (IST).
Usage: python archive_week.py stories/<id> [video]     (needs gh CLI + GH_TOKEN)
Asset name: <YYYYMMDD>-<HHMM>-<id>.mp4, so the compilation can sort them in posting order.
"""
import datetime as dt, subprocess, sys, shutil, tempfile
from pathlib import Path

IST = dt.timezone(dt.timedelta(hours=5, minutes=30))


def week_tag(d=None):
    d = d or dt.datetime.now(IST)
    y, w, _ = d.isocalendar()
    return f"week-{y}-W{w:02d}"


def gh(*a, check=True):
    return subprocess.run(["gh", *a], check=check, capture_output=True, text=True)


def ensure_release(tag):
    if gh("release", "view", tag, check=False).returncode != 0:
        gh("release", "create", tag, "--title", f"Reels {tag}", "--notes", "Posted reels of this week, kept for the weekly YouTube compilation.", "--latest=false")


def main(story, video=None, when=None):
    story = Path(story); sid = story.name
    src = Path(video) if video else story / "reel_post.mp4"
    now = when or dt.datetime.now(IST)
    tag = week_tag(now)
    ensure_release(tag)
    tmp = Path(tempfile.mkdtemp()) / f"{now:%Y%m%d-%H%M}-{sid}.mp4"
    shutil.copy(src, tmp)
    gh("release", "upload", tag, str(tmp), "--clobber")
    print("archived", tmp.name, "->", tag)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
