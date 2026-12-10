"""Writes a viral Hindi mythology reel script (director JSON for style_auto) with the free Gemini text API.
Usage: python story_writer.py [story_id]      -> stories/<id>/script.json   (picks the next unused backlog story if no id)
Two passes: (1) writer, (2) editor that fact-checks against the scripture and sharpens the hook. Then strict validation/repair.
"""
import json, os, re, sys, time, urllib.request, urllib.error
from pathlib import Path
import rig, backgrounds as BG

ROOT = Path(__file__).parent
API = "https://generativelanguage.googleapis.com/v1beta"
MODELS = [m for m in os.environ.get("WRITER_MODELS", "gemini-3.8-flash,gemini-flash-latest,gemini-3.7-flash,gemini-3.6-flash").split(",") if m]
SERIES = os.environ.get("SERIES_NAME") or "अनसुनी कथाएँ"
HANDLE = os.environ.get("IG_HANDLE") or "@ansuni_.kathayein"
CTA_LINE = "ऐसी और कहानियों के लिए, फ़ॉलो करो।"
POSES = [p for p in rig.POSES if p not in ("knees", "dhyana")] + ["knees", "dhyana"]
EXPRS = ["calm", "smile", "serene", "angry", "stern", "surprised", "fear", "sad", "weary", "evil", "laugh"]
MUSIC = ["epic", "battle", "calm", "tense", "mystery", "divine", "sad", "triumph", "anger", "playful"]
CUES = ["boom", "hit", "sting", "riser", "swell", "dhum", "rewind"]
VOICE_PROMPT = ("Say like a popular Hindi Instagram story narrator: natural, conversational and confident, at an unhurried storytelling pace with small pauses, "
                "like telling a gripping story to a friend; change your tone slightly for each character's lines:")


def key():
    if os.environ.get("GEMINI_API_KEY"): return os.environ["GEMINI_API_KEY"]
    for ln in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        if ln.startswith("GEMINI_API_KEY="): return ln.split("=", 1)[1].strip()
    raise SystemExit("GEMINI_API_KEY missing")


def keys():
    """All Gemini keys in order (GEMINI_API_KEY, _2, _3), from the env or .env; each key's project has its own daily quota."""
    names = ("GEMINI_API_KEY", "GEMINI_API_KEY_2", "GEMINI_API_KEY_3")
    ks = [os.environ.get(n, "").strip() for n in names]
    env = ROOT / ".env"
    if env.exists():
        for ln in env.read_text(encoding="utf-8").splitlines():
            n, _, v = ln.strip().partition("=")
            if n in names and not ks[names.index(n)]: ks[names.index(n)] = v.strip().strip('"')
    out = [k for i, k in enumerate(ks) if k and k not in ks[:i]]
    return out or [key()]


def gemini(prompt, temperature=0.9):
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": temperature, "responseMimeType": "application/json"}}
    last = None
    for model in MODELS:
      for kk in keys():   # a model's daily limit on one key → the same model on the next key
        for attempt in range(3):
            req = urllib.request.Request(f"{API}/models/{model}:generateContent?key={kk}", data=json.dumps(body).encode(),
                                         headers={"Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=600) as r:
                    res = json.load(r)
                txt = "".join(p.get("text", "") for p in res["candidates"][0]["content"]["parts"] if not p.get("thought"))
                return json.loads(re.sub(r"^```(json)?|```$", "", txt.strip()).strip()), model
            except urllib.error.HTTPError as e:
                last = f"{model} {e.code} {e.read().decode()[:200]}"
                if e.code == 429 and ("limit: 0" in last or "per day" in last.lower() or "PerDay" in last) or e.code in (400, 404): break
                time.sleep(20 * (attempt + 1))
            except Exception as e:   # bad JSON / timeout
                last = f"{model} {e}"; time.sleep(5)
    raise SystemExit(f"writer failed: {last}")


SPEC = f"""
OUTPUT: one JSON object, no markdown. Schema:
{{
 "title": "short Hindi title (max 4 words)",
 "source": "exact scripture reference in Hindi, e.g. महाभारत, वन पर्व",
 "keywords": ["5-10 important Hindi words from the narration that should pop on screen"],
 "cast": {{"<id>": {{"preset": "<one of PRESETS>", "name": "Hindi display name"}} }},
 "scenes": {{"<sid>": {{"bg": "<BG>", "tod": "<TOD>", "music": "<MUSIC>", "fx": ["<FX>"], "chars": [{{"id": "<cast id>", "at": "left|center|right|farleft|farright", "size": "close|medium|full|far|giant", "pose": "<POSE>", "expr": "<EXPR>", "sit": false, "back": false, "enter": "rise|left|right|none"}}]}} }},
 "lines": [{{"scene": "<sid>", "who": "narrator|<cast id>", "text": "Hindi, phrases separated by |", "pause": 150-500, "cue": "<CUE or omit>", "punch": true/false,
            "pose": {{"<cast id>": "<POSE>"}}, "expr": {{"<cast id>": "<EXPR>"}}, "focus": "<cast id>|wide", "fx": ["<FX>"], "prop": "<ITEM or omit>", "card": "short on-screen text or omit", "set": {{"<cast id>": {{"armor": false}} }} }}],
 "caption": "Instagram caption in Hindi: 1 hook line with emoji, 2-3 lines of story tease, the key shloka/quote with reference if any, a question that makes people comment, 'ऐसी ही कहानियों के लिए फ़ॉलो करो 🙏', then 12-15 hashtags (mix Hindi/English: #mahabharat #krishna #hindumythology #sanatandharma #kahani #storytime #reelsindia ...)"
}}
ALLOWED VALUES (use ONLY these):
PRESETS = {sorted(rig.PRESETS)}
  (or instead of a preset give a custom character: {{"body": "{'|'.join(rig.BODIES)}", "skin": "{'|'.join(rig.SKIN)}", "head": "{'|'.join(rig.HEADS)}", "dhoti": "<CLOTH>", "top": "<CLOTH>|none", "saree": "<CLOTH>", "blouse": "<CLOTH>", "beard": "none|black|white", "mustache": true, "jewelry": "royal|simple|beads|none", "item_l": "<ITEM>", "item_r": "<ITEM>", "halo": "gold|red|blue", "name": "..."}} with CLOTH = {sorted(rig.CLOTH)})
BG = {sorted(BG.PRESET)}      TOD = {list(BG.TODS)}
FX = {list(BG.FX)}
POSE = {POSES}   (archer/flute need a bow/flute in item_l; sit:true scenes use knees or dhyana)
EXPR = {EXPRS}
ITEM = {list(rig.ITEMS)}
MUSIC = {MUSIC}
CUE = {CUES}  (boom = deep impact on line start, hit = shocking slap moment, riser = tension build that cuts to silence before the NEXT line, sting = shock after a line, swell = divine reveal, dhum = drum stomp, rewind = flashback jump)
"""

RULES = f"""
You are the head writer of India's most viral Hindi mythology Instagram page. Write ONE reel script.

STORY: "{{title}}" — source: {{source}}. Core: {{hint}}

THIS PAGE IS "अनसुनी कथाएँ" (UNHEARD STORIES): viewers think they already know Indian mythology. Surprise them.
- Build the reel around the least-known TRUE detail of this story (a hidden reason, a curse behind an event, a forgotten character, an unexpected consequence) and tease it in the hook.
- If the story is famous, tell it from its lesser-known side; never just retell the version everyone saw on TV.
- Give the viewer at least one "ये तो मुझे पता ही नहीं था" moment, always faithful to the source. The title must make people curious (a question or a surprising claim).

VIRAL RULES (follow exactly):
1. Line 1 = HOOK, spoken in under 4 seconds: a shocking claim, a paradox or a question that makes people stop scrolling
   (e.g. "इस योद्धा को भगवान भी नहीं हरा सकते थे…", "महाभारत का सबसे बड़ा धोखा एक इंसान ने नहीं, भगवान ने किया था।"). Never start with "एक बार की बात है".
   Line 1 must use cue "boom" and start the most dramatic scene (often a flash-forward to the climax); then use cue "rewind" on a short line like "कुछ साल पहले," to jump back — optional but powerful.
2. Total narration 115-145 Hindi words (never more than 145), 13-18 lines → about 60 seconds at a relaxed storytelling pace. Short punchy sentences, natural spoken Hindustani like a friend telling a story (not heavy Sanskrit, no English words).
3. Story beats: hook → who is it about → the setup → rising tension → the twist / the moment nobody expects → climax → one-line powerful takeaway (not preachy) → final line exactly: "{CTA_LINE}".
4. Characters SPEAK their key lines (who = cast id) — 3 to 7 dialogue lines total. Dialogue makes reels feel alive.
5. Use "|" to split a line into 2-4 phrases where the narrator would naturally pause.
6. Be FAITHFUL to the scripture version. Do not invent events, boons or names. If versions differ, use the most widely known one.
7. Respectful tone for all deities. No graphic gore words (blood, flesh, skin cutting, beheading details): describe sacrifice and violence in a clean, dignified way — the voice engine refuses gory text.
8. In the caption, quote a Sanskrit shloka ONLY if you are certain of its exact wording and reference; otherwise quote a line from your own narration instead. Never fabricate verses.

DIRECTION RULES:
- 4 to 7 scenes. Each scene: one background that fits the place and a time of day that fits the mood; background changes are what keep viewers watching.
- VARIETY: use at least 3 different backgrounds, and never give two consecutive scenes the same bg AND tod. If the story stays in one place, change the time of day (dawn → day → sunset → night) or cut to a symbolic background (cosmic, devlok, mountain) for the climax.
- Characters on screen: 1-3 per scene. One character alone → size "close" at center. Two characters talking → "medium", one "left" one "right". Gods towering over mortals → "giant" at center. Crowds/distance → "far".
- Speaking character should be on screen in that scene. Put "pose"/"expr" changes on the lines where the emotion changes (anger → "angry", shock → "surprised", grief → "sad"/"weep" pose, blessing → "bless", fighting → "fight"/"archer").
- Use "punch": true on 2-4 lines with a dramatic beat. Use "fx" for spectacle (arrows in battle, rain/lightning in storms, petals when gods bless, fire, coins for wealth).
- Use "set" on the line where a character's look changes for the rest of the story (e.g. {{"karna": {{"armor": false}}}} after giving the kavach, {{"x": {{"head": "jata", "jewelry": "beads"}}}} when a prince becomes an ascetic).
- Use "prop" when a special object is central (kavach, crown, bow, chakra, lotus, sword, diya...). Use "card" for time jumps like "14 साल बाद".
- music per scene: epic/battle for action, tense/mystery for suspense, calm for everyday life, sad for loss, divine for gods' revelation, triumph for the ending, anger for fury.
- The LAST scene must be {{"bg": "cosmic", "tod": "night", "music": "triumph", "chars": []}} containing ONLY the final line "{CTA_LINE}".
- Cast ids: short lowercase ascii (e.g. "karna", "indra"). Prefer PRESETS; build a custom character only if no preset fits (e.g. Shakuni = king preset with "beard":"black").
- No animals, birds or snakes on screen (narrate them instead). Ganesha, Brahma and Narasimha cannot be drawn: keep them off screen.
{SPEC}
"""

EDITOR = """You are the editor and fact-checker. Here is a draft reel script JSON for the story "{title}" ({source}):
{draft}

Improve it and return the FULL corrected JSON (same schema, same allowed values):
1. FACT-CHECK every event, name, number and quote against the actual scripture ({source}). Fix anything invented or wrong.
2. Make the hook (line 1) as scroll-stopping as possible, under 4 seconds.
3. Keep 115-145 words (hard limit 145), 13-18 lines, natural spoken Hindi, no English words. Cut any boring line.
4. Make sure the twist lands with a "punch" and a cue, and the takeaway line is memorable and short.
5. The final line must be exactly "{cta}" in the last scene (bg cosmic, no chars).
6. Remove any Sanskrit quote in the caption whose exact wording you cannot verify.
7. Check every value is from the allowed lists given before: presets, bg, tod, pose, expr, fx, item, music, cue.
Also: the reel must reveal at least one true detail most viewers have never heard, and the hook must tease it; if it does not, rewrite the hook and the twist.
Return JSON only."""


def validate(sc, story):
    """Repair anything the model got wrong so the renderer never crashes."""
    cast = {}
    for cid, cv in (sc.get("cast") or {}).items():
        cid = re.sub(r"[^a-z0-9_]", "", cid.lower()) or f"c{len(cast)}"
        cv = cv if isinstance(cv, dict) else {"preset": str(cv)}
        if cv.get("preset") not in rig.PRESETS: cv.pop("preset", None)
        if "preset" not in cv and cv.get("body") not in rig.BODIES: cv["body"] = "man"
        cast[cid] = cv
    sc["cast"] = cast
    scenes = {}
    for sid, s in (sc.get("scenes") or {}).items():
        s["bg"] = s.get("bg") if s.get("bg") in BG.PRESET else "plain"
        s["tod"] = s.get("tod") if s.get("tod") in BG.TODS else "sunset"
        s["music"] = s.get("music") if s.get("music") in MUSIC else "calm"
        s["fx"] = [f for f in (s.get("fx") or []) if f in BG.FX]
        chars = []
        for ch in s.get("chars") or []:
            if ch.get("id") not in cast or any(c["id"] == ch["id"] for c in chars): continue
            ch["pose"] = ch.get("pose") if ch.get("pose") in rig.POSES else "rest"
            ch["expr"] = ch.get("expr") if ch.get("expr") in EXPRS else "calm"
            ch["size"] = ch.get("size") if ch.get("size") in ("close", "medium", "full", "far", "giant") else "medium"
            ch["at"] = ch.get("at") if ch.get("at") in ("left", "center", "right", "farleft", "farright") else "center"
            if ch.get("enter") not in ("rise", "left", "right"): ch.pop("enter", None)
            chars.append(ch)
        if len(chars) == 1 and chars[0]["size"] == "medium": chars[0]["size"] = "close"; chars[0]["at"] = "center"
        s["chars"] = chars[:3]
        scenes[str(sid)] = s
    lines = []
    for l in sc.get("lines") or []:
        if not isinstance(l, dict) or not str(l.get("text", "")).strip(): continue
        l["text"] = re.sub(r"[A-Za-z]+", "", str(l["text"])).strip()
        if l.get("scene") not in scenes: l["scene"] = lines[-1]["scene"] if lines else next(iter(scenes), "s1")
        if l.get("who") not in cast: l["who"] = "narrator"
        if l.get("cue") not in CUES: l.pop("cue", None)
        l["pause"] = int(min(600, max(80, int(l.get("pause", 200) or 200))))
        for k, allowed in (("pose", rig.POSES), ("expr", EXPRS)):
            if isinstance(l.get(k), dict): l[k] = {c: v for c, v in l[k].items() if c in cast and v in allowed}
            else: l.pop(k, None)
        if l.get("fx"): l["fx"] = [f for f in l["fx"] if f in BG.FX]
        if l.get("prop") not in rig.ITEMS or l.get("prop") == "none": l.pop("prop", None)
        if l.get("focus") not in list(cast) + ["wide"]: l.pop("focus", None)
        if isinstance(l.get("set"), dict): l["set"] = {c: v for c, v in l["set"].items() if c in cast and isinstance(v, dict)}
        else: l.pop("set", None)
        lines.append(l)
    # make sure a speaking character is on screen in its scene
    for l in lines:
        if l["who"] != "narrator" and not any(c["id"] == l["who"] for c in scenes[l["scene"]]["chars"]):
            sc_ = scenes[l["scene"]]
            if len(sc_["chars"]) < 3:
                sc_["chars"].append({"id": l["who"], "at": "right" if sc_["chars"] else "center", "size": "medium" if sc_["chars"] else "close", "pose": "rest", "expr": "calm"})
                if len(sc_["chars"]) == 2:
                    sc_["chars"][0]["at"] = "left"; sc_["chars"][0]["size"] = "medium"
    # the CTA ending
    while lines and CTA_LINE[:10] in lines[-1]["text"]: lines.pop()
    scenes["cta"] = {"bg": "cosmic", "tod": "night", "music": "triumph", "fx": [], "chars": []}
    lines.append({"scene": "cta", "who": "narrator", "text": CTA_LINE, "pause": 500})
    if lines and lines[0].get("cue") is None: lines[0]["cue"] = "boom"
    used = {l["scene"] for l in lines}
    sc["scenes"] = {k: v for k, v in scenes.items() if k in used}
    sc["lines"] = lines
    kw = [k for k in (sc.get("keywords") or []) if isinstance(k, str) and k.strip()]
    sc.update({"id": story["id"], "version": 4, "title": sc.get("title") or story["title"], "source": sc.get("source") or story["source"],
               "series": SERIES, "handle": HANDLE, "narration": "single", "narrator_voice": os.environ.get("NARRATOR_VOICE", "Fenrir"),
               "voice_prompt": VOICE_PROMPT, "keywords": kw[:12]})
    words = sum(len(l["text"].replace("|", " ").split()) for l in lines)
    return sc, words


def pick(story_id=None):
    back = json.loads((ROOT / "backlog.json").read_text(encoding="utf-8"))["stories"]
    qf = ROOT / "queue.json"
    if not story_id and qf.exists():   # a hand-picked story waiting to go out next
        q = json.loads(qf.read_text(encoding="utf-8")).get("next", [])
        while q:
            sid = q.pop(0)
            qf.write_text(json.dumps({"next": q}, indent=1), encoding="utf-8")
            if not (ROOT / "stories" / sid / "posted.json").exists() and any(s["id"] == sid for s in back):
                return next(s for s in back if s["id"] == sid)
    used = set(json.loads((ROOT / "used.json").read_text(encoding="utf-8"))["used"]) if (ROOT / "used.json").exists() else set()
    if story_id: return next(s for s in back if s["id"] == story_id)
    for s in back:
        if s["id"] not in used: return s
    raise SystemExit("backlog exhausted")


def write(story):
    t0 = time.time()
    draft, m1 = gemini(RULES.replace("{title}", story["title"]).replace("{source}", story["source"]).replace("{hint}", story["hint"]))
    print(f"draft by {m1} in {time.time() - t0:.0f}s", flush=True)
    try:
        final, m2 = gemini(EDITOR.format(title=story["title"], source=story["source"], draft=json.dumps(draft, ensure_ascii=False), cta=CTA_LINE) + "\n" + SPEC, 0.5)
        print(f"edited by {m2} in {time.time() - t0:.0f}s", flush=True)
    except SystemExit as e:
        print("editor pass failed, using draft:", e); final = draft
    sc, words = validate(final, story)
    if words < 110:   # too short: fall back to the draft if it was better
        sc2, w2 = validate(draft, story)
        if w2 > words: sc, words = sc2, w2
    out = ROOT / "stories" / story["id"]; (out / "audio").mkdir(parents=True, exist_ok=True)
    (out / "script.json").write_text(json.dumps(sc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {out / 'script.json'}: {len(sc['lines'])} lines, {words} words, {len(sc['scenes'])} scenes", flush=True)
    return out


if __name__ == "__main__":
    write(pick(sys.argv[1] if len(sys.argv) > 1 else None))
