"""Staging director for the v3 shadow-puppet reels: one Gemini call reads the finished, voiced lines (with every spoken word numbered)
and decides what the puppets DO on which word, so each line SHOWS what is being said.
  python shadow_v3/auto/director.py stories/<id>      →  stories/<id>/stage.json   (plan.py turns word numbers into times)
Strictly validated; if Gemini fails, nothing is written and plan.py falls back to the moves the script itself implies."""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT))
import rig  # noqa: E402

ACTS = ["appear", "vanish", "enter_left", "enter_right", "exit_left", "exit_right", "walk", "rise", "fall", "sleep", "kneel", "stand", "shrink", "grow", "fly", "land",
        "bow", "shoot", "strike", "give", "point", "offer", "pray", "bless", "lift", "think", "weep", "stop", "ask", "fight", "meditate", "hips", "heart"]
HANG = ["sun", "moon", "cloud", "star", "lamp"] + [i for i in rig.ITEMS if i != "none"]

PROMPT = """You are the puppeteer of a traditional Indian shadow-puppet theatre. The story below is already written and voiced.
Decide what the puppets DO, word by word, so every line SHOWS what is being said (the audience must understand the story even without sound).

CAST (puppet id: who): {cast}
SCENES (scene id: background, puppets on stage at the start): {scenes}

LINES (line number, scene, speaker, then the spoken words numbered from 0):
{lines}

Return ONLY JSON: {{"lines": {{"<line number>": {{"acts": [{{"id": "<puppet id>", "act": "<ACT>", "word": <word number>, "target": "<puppet id, optional>"}}],
                                     "hang": [{{"item": "<HANG>", "word": <word number>}}] }} }} }}
ACT = {acts}
  appear/vanish: a god or magic arrival / disappearance (glow). enter_left/enter_right: walks in from that side (puppet must not be on stage yet).
  exit_left/exit_right: walks out. walk: steps toward the middle. fall: collapses (defeat, death, fainting). sleep: lies down. rise/stand: gets up.
  kneel, bow, shrink/grow (magic size), fly/land, shoot (arrow at target), strike (lunges at target), give (hands the line's object to target);
  gestures: point (accuse, order, curse), offer, pray, bless, lift (arms raised in joy or power), think, weep, stop (refuse), ask, fight, meditate, hips (pride), heart (love, sincerity).
HANG = {hang}  (set pieces lowered on strings from above: sun/moon = time passing, cloud = dream or omen, star = destiny, lamp = home/worship, an item = the object the line names)
RULES:
- Put each act on the exact word where it happens (e.g. "fall" on the word for falling, "give" on "दिया", "appear" on "प्रकट").
- At least 2 of every 3 lines get an act; a speaking puppet usually gestures on its key word. 1 or 2 acts per line, never more than 3.
- Only puppets that are on stage (scene list, or already brought in by an enter/appear act) can act; a puppet leaving (exit/vanish) is gone afterwards.
- Gods arrive with "appear" and leave with "vanish"; mortals use enter/exit.
- Use "hang" on 3-6 lines in the whole story, only for things the words name or for time passing.
- No acts in the last line (the follow request).
"""


def main(story):
    import story_writer   # reuse its Gemini call and key handling
    d = Path(story)
    sc = json.loads((d / "script.json").read_text(encoding="utf-8"))
    tm = json.loads((d / "timings.json").read_text(encoding="utf-8"))
    cast = {cid: (cv.get("name") or cid) for cid, cv in sc["cast"].items()}
    scenes = {sid: f'{s.get("bg")}, on stage: {", ".join(c["id"] for c in s.get("chars", [])) or "nobody"}' for sid, s in sc["scenes"].items()}
    rows = []
    for i, (l, t) in enumerate(zip(sc["lines"], tm["lines"])):
        words = t.get("words") or []
        rows.append(f'{i} [{l["scene"]}] {l["who"]}: ' + " ".join(f"{k}:{w['w']}" for k, w in enumerate(words)))
    prompt = PROMPT.format(cast=json.dumps(cast, ensure_ascii=False), scenes=json.dumps(scenes, ensure_ascii=False), lines="\n".join(rows),
                           acts=", ".join(ACTS), hang=", ".join(HANG))
    try:
        res, model = story_writer.gemini(prompt, .6)
    except SystemExit as e:
        print("director: Gemini failed, staging from the script only:", e); return None
    out, n = {"lines": {}}, 0
    for k, v in (res.get("lines") or {}).items():
        try: i = int(k)
        except ValueError: continue
        if not (0 <= i < len(tm["lines"]) - 1) or not isinstance(v, dict): continue
        nw = len(tm["lines"][i].get("words") or [1])
        acts = [{"id": a["id"], "act": a["act"], "word": max(0, min(nw - 1, int(a.get("word", 0)))), **({"target": a["target"]} if a.get("target") in cast else {})}
                for a in (v.get("acts") or []) if isinstance(a, dict) and a.get("id") in cast and a.get("act") in ACTS and str(a.get("word", 0)).lstrip("-").isdigit()][:3]
        hang = [{"item": h["item"], "word": max(0, min(nw - 1, int(h.get("word", 0))))} for h in (v.get("hang") or [])
                if isinstance(h, dict) and h.get("item") in HANG and str(h.get("word", 0)).isdigit()][:2]
        if acts or hang: out["lines"][str(i)] = {k2: v2 for k2, v2 in (("acts", acts), ("hang", hang)) if v2}; n += len(acts)
    out["model"] = model
    (d / "stage.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"director ({model}): {n} acts on {len(out['lines'])} lines", flush=True)
    return d / "stage.json"


if __name__ == "__main__":
    main(sys.argv[1])
