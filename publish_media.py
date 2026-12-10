"""Publish a reel video to the repo's gh-pages branch so Instagram can fetch it from a direct, public .mp4 URL.
Keeps only the newest KEEP videos and a single commit (force-pushed) so the repo never grows.
Usage: python publish_media.py stories/<id>   -> prints the public URL
"""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path

KEEP = 4
story = Path(sys.argv[1]); post = json.loads((story / "post.json").read_text(encoding="utf-8"))
repo = os.environ["GITHUB_REPOSITORY"]; owner, name = repo.split("/")
remote = f"https://x-access-token:{os.environ['GITHUB_TOKEN']}@github.com/{repo}.git"
tmp = Path(tempfile.mkdtemp())
def git(*a, cwd=tmp): subprocess.run(["git", *a], cwd=cwd, check=True)
if subprocess.run(["git", "clone", "--depth", "1", "--branch", "gh-pages", remote, str(tmp)]).returncode != 0:
    shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(); git("init"); git("checkout", "-b", "gh-pages")
media = tmp / "media"; media.mkdir(exist_ok=True)
shutil.copy(Path(post["video"]), media / f"{post['id']}.mp4")
if post.get("cover") and Path(post["cover"]).exists(): shutil.copy(Path(post["cover"]), media / f"{post['id']}.jpg")   # the reel's cover
for ext in ("*.mp4", "*.jpg"):
    old_files = sorted(media.glob(ext), key=lambda p: p.stat().st_mtime)
    for old in old_files[:-KEEP]: old.unlink()
(tmp / ".nojekyll").write_text("")
(tmp / "index.html").write_text("<!doctype html><title>media</title>")
git("config", "user.name", "reel-bot"); git("config", "user.email", "reel-bot@users.noreply.github.com")
git("checkout", "--orphan", "fresh"); git("add", "-A"); git("commit", "-m", f"media {post['id']}")
git("push", "-f", remote, "fresh:gh-pages")
url = f"https://{owner}.github.io/{name}/media/{post['id']}.mp4"
print(url)
if os.environ.get("GITHUB_OUTPUT"):
    with open(os.environ["GITHUB_OUTPUT"], "a") as f: f.write(f"url={url}\n")
