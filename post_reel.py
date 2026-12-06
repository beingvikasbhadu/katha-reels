"""Post a finished reel to Instagram.
Usage: python post_reel.py stories/<id> <public_video_url>
Route A (preferred): Composio  — env COMPOSIO_API_KEY, COMPOSIO_IG_ACCOUNT (connected account id), IG_USER_ID, COMPOSIO_USER_ID (optional)
Route B: Instagram Graph API   — env IG_ACCESS_TOKEN, IG_USER_ID
Writes stories/<id>/posted.json with the media id and permalink.
"""
import json, os, sys, time, urllib.request, urllib.error
from pathlib import Path


def http(method, url, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=300) as r: return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {url.split('?')[0]} -> {e.code}: {e.read().decode(errors='ignore')[:500]}")


def composio(slug, args):
    body = {"arguments": args, "connected_account_id": os.environ["COMPOSIO_IG_ACCOUNT"]}
    if os.environ.get("COMPOSIO_USER_ID"): body["user_id"] = os.environ["COMPOSIO_USER_ID"]
    r = http("POST", f"https://backend.composio.dev/api/v3/tools/execute/{slug}", body, {"x-api-key": os.environ["COMPOSIO_API_KEY"]})
    if not r.get("successful", True): raise RuntimeError(f"{slug} failed: {r.get('error')}")
    return r.get("data", r)


def find(d, *keys):
    """Pull the first matching key out of a nested tool response."""
    if isinstance(d, dict):
        for k in keys:
            if d.get(k): return d[k]
        for v in d.values():
            r = find(v, *keys)
            if r: return r
    return None


def post_composio(url, caption, ig):
    c = composio("INSTAGRAM_POST_IG_USER_MEDIA", {"ig_user_id": ig, "media_type": "REELS", "video_url": url, "caption": caption, "share_to_feed": True})
    cid = find(c, "id", "creation_id"); print("container", cid, flush=True)
    p = composio("INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH", {"ig_user_id": ig, "creation_id": cid, "max_wait_seconds": 300})
    return find(p, "id", "media_id")


def post_graph(url, caption, ig):
    tok = os.environ["IG_ACCESS_TOKEN"]; G = "https://graph.instagram.com/v21.0"
    c = http("POST", f"{G}/{ig}/media?access_token={tok}", {"media_type": "REELS", "video_url": url, "caption": caption, "share_to_feed": True})
    cid = c["id"]
    for _ in range(60):   # wait for Instagram to finish processing the video
        st = http("GET", f"{G}/{cid}?fields=status_code,status&access_token={tok}")
        print("status", st.get("status_code"), flush=True)
        if st.get("status_code") == "FINISHED": break
        if st.get("status_code") == "ERROR": raise RuntimeError(f"processing failed: {st}")
        time.sleep(10)
    return http("POST", f"{G}/{ig}/media_publish?access_token={tok}", {"creation_id": cid})["id"]


def main(story, url):
    post = json.loads((story / "post.json").read_text(encoding="utf-8"))
    for _ in range(30):   # GitHub Pages needs a minute or two to serve a fresh push
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=30) as r:
                if r.status == 200: break
        except Exception: pass
        time.sleep(15)
    ig = os.environ["IG_USER_ID"]
    caption = post["caption"][:2150]
    for attempt in range(3):
        try:
            mid = post_composio(url, caption, ig) if os.environ.get("COMPOSIO_API_KEY") else post_graph(url, caption, ig)
            break
        except Exception as e:
            print("post attempt failed:", e, flush=True)
            if attempt == 2: raise
            time.sleep(60)
    (story / "posted.json").write_text(json.dumps({"media_id": mid, "url": url, "time": time.strftime("%Y-%m-%d %H:%M")}, indent=1), encoding="utf-8")
    print("POSTED", mid, flush=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2])
