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


def composio(mcp, slug, args, account=None):
    """Run one Composio tool through the Connect MCP endpoint, pinned to the page's connected account."""
    account = account or os.environ.get("COMPOSIO_IG_ACCOUNT", "ansuni_kathayein")
    r = mcp.tool("COMPOSIO_MULTI_EXECUTE_TOOL", {"tools": [{"tool_slug": slug, "arguments": args, "account": account}],
                                                  "sync_response_to_workbench": False, "thought": "post the daily reel", "current_step": slug})
    txt = json.dumps(r)
    if '"successful": false' in txt and not find(r, "id", "creation_id", "media_id"): raise RuntimeError(f"{slug} failed: {txt[:600]}")
    return r


def find(d, *keys):
    """Pull the first matching key out of a nested tool response."""
    if isinstance(d, dict):
        for k in keys:
            if d.get(k) and not isinstance(d.get(k), (dict, list)): return d[k]
        for v in d.values():
            r = find(v, *keys)
            if r: return r
    elif isinstance(d, list):
        for v in d:
            r = find(v, *keys)
            if r: return r
    return None


def post_composio(url, caption, ig):
    from composio_mcp import MCP
    mcp = MCP()
    cap = caption.replace("#", "%23") if os.environ.get("CAPTION_HASH_ENCODE", "0") == "1" else caption   # plain '#' renders correctly (verified 2026-12-07)
    c = composio(mcp, "INSTAGRAM_POST_IG_USER_MEDIA", {"ig_user_id": ig, "media_type": "REELS", "video_url": url, "caption": cap, "share_to_feed": True})
    cid = find(c, "id", "creation_id"); print("container", cid, flush=True)
    if not cid: raise RuntimeError(f"no container id: {json.dumps(c)[:600]}")
    for i in range(3):   # Composio caps the wait at 300 s; a big video can need longer, so retry the same container
        try:
            p = composio(mcp, "INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH", {"ig_user_id": ig, "creation_id": str(cid), "max_wait_seconds": 300, "poll_interval_seconds": 10})
            break
        except RuntimeError as e:
            print("publish try", i + 1, "failed:", str(e)[:300], flush=True)
            if i == 2 or "processing failed" in str(e): raise   # a rejected file won't fix itself; only a slow one is worth waiting on
    mid = find(p, "id", "media_id")
    try:   # read it back: confirms the post and shows how the caption rendered
        g = composio(mcp, "INSTAGRAM_GET_IG_MEDIA", {"ig_media_id": str(mid), "fields": "id,caption,permalink"})
        print("permalink", find(g, "permalink"), "| caption starts:", " ".join(str(find(g, "caption"))[:80].split()), flush=True)
    except Exception as e: print("read-back skipped:", e)
    return mid


def post_facebook(url, caption, page):
    """Same reel as a Facebook Page Reel (env FB_PAGE_ID, COMPOSIO_FB_ACCOUNT)."""
    from composio_mcp import MCP
    acct = os.environ.get("COMPOSIO_FB_ACCOUNT", "facebook_winona-bousy")
    r = composio(MCP(), "FACEBOOK_PUBLISH_PAGE_REEL", {"page_id": page, "file_url": url, "description": caption, "video_state": "PUBLISHED"}, acct)
    vid = find(r, "video_id", "id", "post_id"); print("facebook reel", vid, flush=True)
    if not vid: raise RuntimeError(f"no facebook video id: {json.dumps(r)[:600]}")
    return vid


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
    for _ in range(40):   # GitHub Pages needs a minute or two to serve a fresh push
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=30) as r:
                if r.status == 200: break
        except Exception: pass
        time.sleep(15)
    else:
        raise RuntimeError(f"video URL never became reachable: {url} (is GitHub Pages on for the gh-pages branch?)")
    caption = post["caption"][:2150]
    done = json.loads((story / "posted.json").read_text(encoding="utf-8")) if (story / "posted.json").exists() else {}
    errors = []
    if os.environ.get("IG_USER_ID") and not done.get("media_id") and os.environ.get("SKIP_IG") != "1":
        ig = os.environ["IG_USER_ID"]
        for attempt in range(3):
            try:
                done["media_id"] = post_composio(url, caption, ig) if os.environ.get("COMPOSIO_API_KEY") else post_graph(url, caption, ig)
                print("POSTED instagram", done["media_id"], flush=True); break
            except Exception as e:
                print("instagram attempt failed:", e, flush=True)
                if attempt == 2: errors.append(f"instagram: {e}")
                else: time.sleep(60)
    if os.environ.get("FB_PAGE_ID") and not done.get("fb_video_id"):   # Facebook is independent: an IG failure doesn't stop it, and vice versa
        for attempt in range(2):
            try:
                done["fb_video_id"] = post_facebook(url, caption, os.environ["FB_PAGE_ID"])
                print("POSTED facebook", done["fb_video_id"], flush=True); break
            except Exception as e:
                print("facebook attempt failed:", e, flush=True)
                if attempt == 1: errors.append(f"facebook: {e}")
                else: time.sleep(60)
    if os.environ.get("COMPOSIO_YT_ACCOUNT") and not done.get("yt_short_id"):   # YouTube Short (vertical + under 3 min = Short)
        import yt
        title, desc, tags = yt.short_meta(post, os.environ.get("SERIES_NAME") or "अनसुनी कथाएँ")
        for attempt in range(2):
            try:
                done["yt_short_id"] = yt.upload(url, title, desc, tags)
                print("POSTED youtube short", done["yt_short_id"], flush=True); break
            except Exception as e:
                print("youtube attempt failed:", e, flush=True)
                if attempt == 1: errors.append(f"youtube: {e}")
                else: time.sleep(60)
    done.update({"url": url, "time": time.strftime("%Y-%m-%d %H:%M")})
    (story / "posted.json").write_text(json.dumps(done, indent=1), encoding="utf-8")
    if errors: raise RuntimeError(" | ".join(e[:300] for e in errors))


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2])
