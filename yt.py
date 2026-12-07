"""YouTube uploads through Composio.
YOUTUBE_MULTIPART_UPLOAD_VIDEO needs the file staged in Composio storage (an s3key), so the upload runs inside the
Composio workbench: download our public video URL -> upload_local_file -> YouTube upload. Big files take longer than one
180 s workbench cell, so the work runs in a background thread and we poll for it.
env: COMPOSIO_API_KEY, COMPOSIO_YT_ACCOUNT
"""
import json, os, re, time, uuid
from composio_mcp import MCP

START = r'''
import urllib.request, threading, json, os, time
JOBS = globals().setdefault("JOBS", {})
def _yt_job(jid, url, args, account):
    try:
        p = f"/home/user/{jid}.mp4"
        urllib.request.urlretrieve(url, p)
        res, err = upload_local_file(p)
        if err: raise RuntimeError(f"stage: {err}")
        args["videoFile"] = {"name": os.path.basename(p), "mimetype": "video/mp4", "s3key": res["s3key"]}
        r, e = run_composio_tool("YOUTUBE_MULTIPART_UPLOAD_VIDEO", args, account=account)
        JOBS[jid] = {"done": True, "result": r, "error": e}
        try: os.remove(p)
        except Exception: pass
    except Exception as ex:
        JOBS[jid] = {"done": True, "error": repr(ex)}
JID = __JID__
JOBS[JID] = {"done": False}
threading.Thread(target=_yt_job, args=(JID, __URL__, __ARGS__, __ACCOUNT__), daemon=True).start()
print("STARTED", JID)
'''

POLL = r'''
import time, json
JOBS = globals().setdefault("JOBS", {})
def _vid(d):
    if isinstance(d, dict):
        if d.get("kind") == "youtube#video" and d.get("id"): return d["id"]
        for k in ("videoId", "id"):
            if isinstance(d.get(k), str) and len(d[k]) == 11: return d[k]
        for v in d.values():
            r = _vid(v)
            if r: return r
    elif isinstance(d, list):
        for v in d:
            r = _vid(v)
            if r: return r
    return None
for _ in range(32):
    if JOBS.get(__JID__, {}).get("done"): break
    time.sleep(5)
j = JOBS.get(__JID__, {"done": True, "error": "job not found (sandbox restarted?)"})
res = j.get("result")
print("JOBRESULT" + json.dumps({"done": j.get("done"), "id": _vid(res), "error": str(j["error"])[:1500] if j.get("error") else None,
                                "privacy": (res or {}).get("data", {}).get("status", {}).get("privacyStatus") if isinstance(res, dict) else None}))
'''


def _fill(code, **kv):
    for k, v in kv.items(): code = code.replace(f"__{k}__", repr(v))
    return code


def _bench(mcp, code, step):
    """Run a workbench cell; returns its stdout (plus error text if the cell failed)."""
    r = mcp.tool("COMPOSIO_REMOTE_WORKBENCH", {"code_to_execute": code, "thought": "youtube upload", "current_step": step})
    return (_find(r, "stdout") or "") + ("\nERR " + (_find(r, "error", "stderr") or "") if not _find(r, "stdout") else "")


def _find(d, *keys):
    if isinstance(d, dict):
        for k in keys:
            if isinstance(d.get(k), str) and d.get(k): return d[k]
        for v in d.values():
            r = _find(v, *keys)
            if r: return r
    elif isinstance(d, list):
        for v in d:
            r = _find(v, *keys)
            if r: return r
    return None


def upload(url, title, description, tags, category="24", privacy="public", timeout=1800):
    """Upload the video at a public URL; returns the YouTube video id."""
    account = os.environ.get("COMPOSIO_YT_ACCOUNT")
    args = {"title": title[:100], "description": description[:4900], "tags": tags[:30], "categoryId": category, "privacyStatus": privacy}
    jid = "yt_" + uuid.uuid4().hex[:10]
    mcp = MCP()
    out = _bench(mcp, _fill(START, JID=jid, URL=url, ARGS=args, ACCOUNT=account), "YT_START")
    if "STARTED" not in out: raise RuntimeError(f"youtube job did not start: {out[:600]}")
    t0 = time.time()
    while time.time() - t0 < timeout:
        out = _bench(mcp, _fill(POLL, JID=jid), "YT_POLL")
        m = re.search(r"JOBRESULT(\{.*\})", out, re.S)
        if m:
            try: job = json.loads(m.group(1))
            except Exception: job = {"done": True, "error": "unparsable: " + m.group(1)[:500]}
            if job.get("done"):
                if not job.get("id") or job.get("error"): raise RuntimeError(f"youtube upload failed: {json.dumps(job, ensure_ascii=False)[:800]}")
                print("youtube video", job["id"], "privacy", job.get("privacy"), flush=True)
                return job["id"]
        print("youtube: uploading...", int(time.time() - t0), "s", flush=True)
    raise RuntimeError("youtube upload timed out")


def short_meta(post, series):
    """Title / description / tags for a Short from post.json."""
    cap = post.get("caption", "")
    tags = [t.lstrip("#") for t in re.findall(r"#\w+", cap)]
    title = f"{post.get('title', '')} | {series} #shorts"
    body = re.sub(r"(\s*#\w+)+\s*$", "", cap).strip()
    desc = f"{body}\n\n#shorts " + " ".join("#" + t for t in tags)
    return title, desc, tags + ["shorts", "hindi kahani", "mythology", "पौराणिक कथा"]
