"""Packs one story for the automatic v3 shadow-puppet player:  python shadow_v3/auto/plan.py stories/<id>  →  stories/<id>/build/v3/reel.json
Reads script.json (the writer's direction), timings.json (every spoken word's time, from tts_gemini.py), the optional stage.json
(word-anchored acts from shadow_v3/auto/director.py) and the mix length. Characters become full puppet specs (rig.py presets + custom fields)."""
import json, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT))
import rig  # noqa: E402

CTA_START = "ऐसी और"


def captions(lines, cta):
    """Short chunks (big vertical captions), each word lights up as it is spoken."""
    caps = []
    for l in lines:
        cur = []

        def flush():
            if cur: caps.append({"t0": cur[0]["s"], "words": [{"w": x["w"], "s": x["s"], "e": x["e"], "k": x.get("k", 0)} for x in cur], "who": l["who"]})
        for x in l["words"]:
            if cur and len(" ".join(y["w"] for y in cur + [x])) > 20: flush(); cur = []
            cur.append(x)
            if x["w"][-1] in ",।?!" and len(" ".join(y["w"] for y in cur)) >= 9: flush(); cur = []
        flush()
    for k, c in enumerate(caps):
        nxt = caps[k + 1]["t0"] if k + 1 < len(caps) else cta + 2.6
        c["t1"] = round(min(c["words"][-1]["e"] + .55, nxt - .03), 3)
    return caps


def spec_of(cv):
    base = dict(rig.PRESETS.get(cv.get("preset"), {}))
    base.update({k: v for k, v in cv.items() if k not in ("preset",)})
    return base


def word_time(line, n):
    ws = line["words"]
    if not ws: return line["t0"]
    return ws[max(0, min(len(ws) - 1, int(n)))]["s"]


def heuristic_acts(lines, scenes):
    """When there is no stage.json: the moves the script itself implies (a prop handed over, a look change)."""
    for l in lines:
        if l.get("acts"): continue
        acts = []
        chars = [c["id"] for c in scenes.get(l["scene"], {}).get("chars", [])]
        for cid, p in (l.get("pose") or {}).items():
            if p in ("offer", "hold2") and l.get("prop") and len(chars) > 1:
                acts.append({"id": cid, "act": "give", "t": round(word_time(l, len(l["words"]) * .55), 3)})
        if acts: l["acts"] = acts


def main(story):
    d = Path(story)
    sc = json.loads((d / "script.json").read_text(encoding="utf-8"))
    tm = json.loads((d / "timings.json").read_text(encoding="utf-8"))
    st = json.loads((d / "stage.json").read_text(encoding="utf-8")) if (d / "stage.json").exists() else {}
    if len(tm["lines"]) != len(sc["lines"]): raise SystemExit(f"timings has {len(tm['lines'])} lines, script {len(sc['lines'])}")
    lines = []
    for i, (l, t) in enumerate(zip(sc["lines"], tm["lines"])):
        o = {k: v for k, v in l.items() if k in ("scene", "who", "pose", "expr", "focus", "fx", "prop", "card", "cue", "punch", "set", "hang")}
        o.update({"i": i, "text": t["text"], "t0": t["start"], "t1": t["end"], "words": t.get("words") or [{"w": t["text"], "s": t["start"], "e": t["end"]}]})
        if o.get("hang"): o["hang"] = [{"item": h} if isinstance(h, str) else h for h in o["hang"]]
        for a in (st.get("lines", {}).get(str(i), {}).get("acts") or []):   # director: {"id", "act", "word": n, "target"?}
            o.setdefault("acts", []).append({k: v for k, v in {"id": a["id"], "act": a["act"], "t": round(word_time(o, a.get("word", 0)), 3), "target": a.get("target")}.items() if v is not None})
        for h in (st.get("lines", {}).get(str(i), {}).get("hang") or []):
            o.setdefault("hang", []).append({"item": h["item"], "t": round(word_time(o, h.get("word", 0)), 3)})
        lines.append(o)
    heuristic_acts(lines, sc["scenes"])
    cta = next((l["t0"] for l in lines if l["text"].startswith(CTA_START)), lines[-1]["t0"])
    dur = tm["duration"] + 2.4
    mix = d / "audio" / "mix.wav"
    if mix.exists():
        with wave.open(str(mix)) as w: dur = max(dur, w.getnframes() / w.getframerate())
    cast = {cid: {**spec_of(cv), "name": cv.get("name", "")} for cid, cv in sc["cast"].items()}
    reel = {"title": sc.get("title"), "series": sc.get("series"), "handle": sc.get("handle"), "dur": round(dur, 3), "cta": round(cta, 3),
            "cast": cast, "scenes": sc["scenes"], "lines": lines, "caps": captions(lines, cta)}
    out = d / "build" / "v3"; out.mkdir(parents=True, exist_ok=True)
    (out / "reel.json").write_text(json.dumps(reel, ensure_ascii=False), encoding="utf-8")
    n_acts = sum(len(l.get("acts", [])) for l in lines)
    print(f"reel.json: {len(lines)} lines, {len(sc['scenes'])} scenes, {len(cast)} puppets, {n_acts} acts, {dur:.1f}s", flush=True)
    return out / "reel.json"


if __name__ == "__main__":
    main(sys.argv[1])
