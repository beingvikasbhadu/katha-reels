"""Expressive Hindi audio drama with Gemini TTS (one voice per character) + word-level sync via faster-whisper.
Needs GEMINI_API_KEY in C:\\Thornbyte\\katha-reels\\.env  (free key: https://aistudio.google.com/apikey)
Usage: python tts_gemini.py stories/<id>
Uses the same script.json v2 as tts_edge.py ("cast", "who", "|" phrases, [w]/[s]/[f]/[l]/[d] tags) and writes
audio/narration.wav + timings.json in the same format, so music.py and the renderers work unchanged.
"""
import base64, difflib, hashlib, json, re, sys, time, wave
from pathlib import Path
import urllib.request, urllib.error
import numpy as np
from tts_edge import divine, shout, gap_after, clean, SR

ROOT = Path(__file__).parent
API = "https://generativelanguage.googleapis.com/v1beta"
CACHE = ROOT / ".tts_cache"
VOICES = {"narrator": "Charon", "boy": "Leda", "father": "Orus", "yama": "Algenib"}
# Short "Say ...:" prefix = the only direction style these models obey without reading it aloud.
ACTING = {
    "narrator": "Say in a deep, warm, gripping Hindi storyteller voice, full of suspense, at a lively pace with short dramatic pauses:",
    "boy": "Say as a calm, innocent but fearless young boy, clear and sincere:",
    "father": "Say as a proud old sage exploding in sudden anger at his son:",
    "yama": "Say as Yamraj, the god of death, in a slow, booming, ancient and commanding voice:",
}
# inline audio tags (not read aloud) for the [w]/[s]/[f]/[l]/[d] phrase marks
TAGS = {"w": "[whispering]", "s": "[slowly]", "f": "[quickly]", "l": "[excited]", "d": "[seriously]"}
LOUD = {"father": "[shouting]", "yama": "[shouting]"}


def keys():
    """All Gemini keys, in order: GEMINI_API_KEY, GEMINI_API_KEY_2, GEMINI_API_KEY_3 (env, else .env). Each key's project has its own daily quota."""
    import os
    names = ("GEMINI_API_KEY", "GEMINI_API_KEY_2", "GEMINI_API_KEY_3")
    ks = [os.environ.get(n, "").strip() for n in names]
    env = ROOT / ".env"
    if env.exists():
        for ln in env.read_text(encoding="utf-8").splitlines():
            n, _, v = ln.strip().partition("=")
            if n in names and not ks[names.index(n)]: ks[names.index(n)] = v.strip().strip('"')
    out = []
    for k in ks:
        if k and k not in out: out.append(k)
    return out


def key():
    import os
    if os.environ.get("GEMINI_API_KEY"): return os.environ["GEMINI_API_KEY"]
    for ln in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        if ln.strip().startswith("GEMINI_API_KEY="):
            return ln.split("=", 1)[1].strip().strip('"')
    raise SystemExit("GEMINI_API_KEY missing in .env")


def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={"Content-Type": "application/json"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            body = e.read()[:600].decode(errors="ignore")
            if e.code == 429 and "per day" in body:
                raise SystemExit("Gemini free-tier DAILY limit reached for this model (resets in ~24h). " + body[:300])
            if e.code in (429, 500, 503) and attempt < 5:
                wait = 20 * (attempt + 1); print(f"  HTTP {e.code}, waiting {wait}s", flush=True); time.sleep(wait); continue
            raise SystemExit(f"Gemini error {e.code}: {body[:400]}")


def tts_model(k):
    names = [m["name"].split("/")[-1] for m in call(f"{API}/models?key={k}&pageSize=1000").get("models", [])]
    tts = [n for n in names if "tts" in n]
    import os
    if os.environ.get("GEMINI_TTS_MODEL", "gemini-3.1-flash-tts-preview") in tts: return os.environ.get("GEMINI_TTS_MODEL", "gemini-3.1-flash-tts-preview")
    def ver(n):
        m = re.search(r"gemini-(\d+(?:\.\d+)?)", n); return float(m.group(1)) if m else 0
    # newest stable flash first (free tier friendly), then previews, then anything
    ranked = sorted(tts, key=lambda n: (("lite" not in n), ("preview" not in n), ("flash" in n), ver(n)), reverse=True)
    if ranked: return ranked[0]
    if not tts: raise SystemExit(f"No TTS model available for this key. Models: {names[:20]}")
    return tts[0]


TTS_CHAIN = ["gemini-3.1-flash-tts-preview", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts", "gemini-3.8-flash-lite-tts", "gemini-2.5-pro-preview-tts"]


SPENT = set()   # (key, model) pairs whose daily quota is used up in this run


def speak_any(k, model, voice, prompt):
    """Try the preferred model on every key (so the approved voice survives one key's daily limit), then the rest of the chain.
    A daily quota moves on to the next key; a safety block is retried once, then moves on."""
    ks = [k] + [x for x in keys() if x != k]
    for m in [model] + [x for x in TTS_CHAIN if x != model]:
        for ki, kk in enumerate(ks):
            if (kk, m) in SPENT: continue
            for attempt in range(2):
                try:
                    return speak(kk, m, voice, prompt), m
                except SystemExit as e:
                    msg = str(e); print(f"  {m} (key {ki + 1}) failed: {msg[:110]}", flush=True)
                    if "DAILY" in msg or "limit" in msg or "404" in msg:
                        SPENT.add((kk, m)); break
    raise SystemExit("all Gemini TTS models failed on every key")


def speak(k, model, voice, prompt):
    h = hashlib.sha1(f"{model}|{voice}|{prompt}".encode()).hexdigest()[:16]
    CACHE.mkdir(exist_ok=True); cp = CACHE / f"g_{h}.npy"
    if cp.exists(): return np.load(cp)
    res = call(f"{API}/models/{model}:generateContent?key={k}", {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["AUDIO"],
                             "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}})
    cand = res.get("candidates", [{}])[0]
    if "content" not in cand:
        raise SystemExit(f"Gemini returned no audio: {json.dumps(res, ensure_ascii=False)[:400]}")
    part = cand["content"]["parts"][0]["inlineData"]
    raw = base64.b64decode(part["data"]); mime = part.get("mimeType", "")
    if raw[:4] == b"RIFF":   # newer models send a WAV file
        import io
        with wave.open(io.BytesIO(raw)) as wf:
            sr = wf.getframerate(); ch = wf.getnchannels()
            pcm = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768
            if ch > 1: pcm = pcm.reshape(-1, ch).mean(1)
    elif "rate=" in mime:    # raw 16-bit PCM
        sr = int(re.search(r"rate=(\d+)", mime).group(1))
        pcm = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    else:                    # anything else (mp3/ogg): let ffmpeg decode
        from tts_edge import decode
        pcm, sr = decode(raw), SR
    a = np.interp(np.linspace(0, len(pcm) - 1, int(len(pcm) * SR / sr)), np.arange(len(pcm)), pcm).astype(np.float32)
    nz = np.flatnonzero(np.abs(a) > 0.008)
    a = a[nz[0]: nz[-1] + 1] if len(nz) else a
    np.save(cp, a)
    return a


def norm(w):
    w = re.sub(r"[^\u0900-\u097F]", "", w)
    return w.replace("\u093c", "").replace("ँ", "ं")


_SIM = str.maketrans({"ब": "व", "ष": "स", "श": "स", "ण": "न", "छ": "च", "थ": "त", "ठ": "ट", "ढ": "ड", "ध": "द", "भ": "ब", "फ": "प", "घ": "ग", "ख": "क", "झ": "ज", "ऋ": "र", "य": "ए"})


def skel(w):
    """Consonant skeleton of a Hindi word: drops vowel signs/halant/nasals and merges look-alike sounds,
    so Whisper's spelling (करन, कवछ) matches the script (कर्ण, कवच)."""
    w = re.sub(r"[^ऀ-ॿ]", "", w).replace("़", "")
    w = re.sub(r"[ा-्ऀ-ःॢॣ]", "", w)
    w = re.sub(r"[अआइईउऊएऐओऔ]", "", w) or w[:1]
    return w.translate(_SIM)


def stretch(a, tempo):
    """Pitch-preserving time stretch (ffmpeg atempo): tempo 0.9 = 10% slower narration."""
    import subprocess, imageio_ffmpeg
    raw = (np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-filter:a", f"atempo={tempo}", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-"], input=raw, capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768


def transcribe(wm, a16, sr=16000, target=14.0):
    """Whisper on short chunks cut at the quietest moments (one long pass skips whole sentences)."""
    env = np.sqrt(np.convolve(a16 ** 2, np.ones(sr // 50) / (sr // 50), mode="same"))
    cuts, pos = [0], 0
    while len(a16) - pos > (target + 6) * sr:
        lo, hi = pos + int((target - 4) * sr), pos + int((target + 4) * sr)
        pos = lo + int(np.argmin(env[lo:hi])); cuts.append(pos)
    cuts.append(len(a16))
    heard = []
    for c0, c1 in zip(cuts, cuts[1:]):
        segs, _ = wm.transcribe(a16[c0:c1], language="hi", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
        heard += [(w.word.strip(), c0 / sr + w.start, c0 / sr + w.end) for sg in segs for w in sg.words if w.word.strip()]
    return heard


def align_chars(script_words, heard, dur):
    """Character-level alignment of script words onto Whisper's timed words. Returns [(start, end)] per script word."""
    S, s_owner = [], []
    for i, w in enumerate(script_words):
        for ch in skel(w): S.append(ch); s_owner.append(i)
    Hc, h_time = [], []
    for w, t0, t1 in heard:
        k = skel(w)
        for j, ch in enumerate(k):
            Hc.append(ch); h_time.append(t0 + (t1 - t0) * (j + 0.5) / max(1, len(k)))
    got = [[] for _ in script_words]
    sm = difflib.SequenceMatcher(None, S, Hc, autojunk=False)
    for blk in sm.get_matching_blocks():
        if blk.size < 2: continue
        for q in range(blk.size): got[s_owner[blk.a + q]].append(h_time[blk.b + q])
    times = [(min(g) - 0.06, max(g) + 0.06) if g else None for g in got]
    for ii in range(len(times)):   # unmatched words: share the gap between their neighbours
        if times[ii] is None:
            j0 = ii
            while j0 < len(times) and times[j0] is None: j0 += 1
            prv = next((times[j][1] for j in range(ii - 1, -1, -1) if times[j]), 0.0)
            nxt = times[j0][0] if j0 < len(times) else dur
            n = j0 - ii; span = max(0.05 * n, nxt - prv)
            for q in range(n): times[ii + q] = (prv + span * q / n, prv + span * (q + 1) / n)
    for ii in range(1, len(times)):   # keep monotonic
        if times[ii][0] < times[ii - 1][0]: times[ii] = (times[ii - 1][1], max(times[ii - 1][1] + 0.05, times[ii][1]))
    print(f"   chars matched {sum(len(g) for g in got)}/{len(S)}, words timed {sum(1 for g in got if g)}/{len(script_words)}", flush=True)
    return times


def phrases_of(ln):
    out = []
    for p in ln["text"].split("|"):
        if p.strip():
            out.append((re.sub(r"\[\w\]", "", p).strip(), re.findall(r"\[(\w)\]", p)))
    return out


def tagged(ln, who):
    parts = []
    for txt, tags in phrases_of(ln):
        t = " ".join((LOUD.get(who) if g == "l" and who in LOUD else TAGS[g]) for g in tags)
        parts.append((t + " " if t else "") + txt)
    return " ".join(parts)


def main(story: Path):
    k = key()
    script = json.loads((story / "script.json").read_text(encoding="utf-8"))
    keys = set(script.get("keywords", []))
    lines = script["lines"]
    model = tts_model(k); print("model:", model, flush=True)
    from faster_whisper import WhisperModel
    wm = WhisperModel("small", device="cpu", compute_type="int8")
    cast = script.get("cast", {})
    clips = {}   # line index -> (audio, words relative to clip start, phrase starts relative)
    import os
    single = script.get("narration") == "single"   # one storyteller reads everything (trending-reel style)
    if single:
        groups = {"narrator": list(range(len(lines)))}
    else:
        groups = {w: [i for i, l in enumerate(lines) if l.get("who", "narrator") == w]
                  for w in dict.fromkeys(l.get("who", "narrator") for l in lines)}
    for who, idx in groups.items():
        voice = os.environ.get("GEMINI_VOICE") or (script.get("narrator_voice", "Charon") if single
                                                   else cast.get(who, {}).get("gemini_voice", VOICES.get(who, "Charon")))
        if single:   # whole reel in ONE request; plain text, one line per row
            prompt = script.get("voice_prompt", ACTING["narrator"]) + "\n\n" + "\n".join(" ".join(p for p, _ in phrases_of(lines[i])) for i in idx)
        else:        # one request per character: their lines separated by paragraph breaks
            prompt = ACTING.get(who, ACTING["narrator"]) + "\n\n" + "\n\n".join(tagged(lines[i], who) for i in idx)
        a, model = speak_any(k, model, voice, prompt)
        tempo = float(os.environ.get("SPEECH_TEMPO") or script.get("tempo") or 0.9)
        if single and abs(tempo - 1.0) > 0.01: a = stretch(a, tempo)   # slower, same voice pitch
        print(f"{who:8s} {voice:8s} {len(idx)} lines -> {len(a) / SR:.1f}s", flush=True)
        a16 = np.interp(np.linspace(0, len(a) - 1, int(len(a) * 16000 / SR)), np.arange(len(a)), a).astype(np.float32)
        heard = transcribe(wm, a16)
        sw = [(i, pi, w) for i in idx for pi, (txt, _) in enumerate(phrases_of(lines[i])) for w in txt.split()]
        times = align_chars([w for _, _, w in sw], heard, len(a) / SR)
        # cut between lines at the quietest point of the gap
        env = np.sqrt(np.convolve(a ** 2, np.ones(441) / 441, mode="same"))
        first = {i: min(t[0] for (li, _, _), t in zip(sw, times) if li == i) for i in idx}
        last = {i: max(t[1] for (li, _, _), t in zip(sw, times) if li == i) for i in idx}
        cuts = [0]
        for i, j in zip(idx, idx[1:]):
            g0, g1 = int(last[i] * SR), int(first[j] * SR)
            if g1 - g0 > 400:
                cuts.append(g0 + int(np.argmin(env[g0:g1])))
            else:
                cuts.append(int((last[i] + first[j]) / 2 * SR))
        cuts.append(len(a))
        for n, i in enumerate(idx):
            c0, c1 = cuts[n], cuts[n + 1]
            seg = a[c0:c1]
            nz = np.flatnonzero(np.abs(seg) > 0.01)
            lead = nz[0] if len(nz) else 0
            seg = seg[lead: (nz[-1] + 1) if len(nz) else len(seg)]
            off = (c0 + lead) / SR
            ws, ph = [], {}
            for (li, pi, w), (s0, s1) in zip(sw, times):
                if li != i: continue
                ph.setdefault(pi, round(max(0.0, s0 - off), 3))
                cw = re.sub(r"[.।,!?…]+$", "", w) or w
                ws.append({"w": cw, "s": round(max(0.0, s0 - off), 3), "e": round(max(0.0, s1 - off), 3), **({"k": 1} if clean(w) in keys else {})})
            clips[i] = (seg, ws, [ph[p] for p in sorted(ph)])
    places, out_lines, t = [], [], 0.35
    for i, ln in enumerate(lines):
        who = ln.get("who", "narrator")
        seg, ws, ph = clips[i]
        if who == "father" and not single: seg = shout(seg)
        dur = len(seg) / SR
        if cast.get(who, {}).get("fx") == "divine" and not single: seg = divine(seg)
        places.append((t, seg))
        words = [{**w, "s": round(t + w["s"], 3), "e": round(t + w["e"], 3)} for w in ws]
        out_lines.append({"i": i, "scene": ln["scene"], "who": who, "text": " ".join(p for p, _ in phrases_of(ln)),
                          "start": round(t, 3), "end": round(t + dur, 3), "cue": ln.get("cue"), "punch": ln.get("punch", False),
                          "ph": [round(t + p, 3) for p in ph], "words": words})
        print(f"line {i:2d} {who:8s} {dur:5.2f}s", flush=True)
        t += dur + ln.get("pause", 350) / 1000
    total = max(s + len(a) / SR for s, a in places) + 0.1
    audio = np.zeros(int(total * SR) + 1, np.float32)
    for s, a in places:
        i0 = int(s * SR); audio[i0: i0 + len(a)] += a.astype(np.float32)
    audio /= max(1.0, np.abs(audio).max() / 0.98)
    (story / "audio").mkdir(exist_ok=True)
    with wave.open(str(story / "audio" / "narration.wav"), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    (story / "timings.json").write_text(json.dumps({"voice": f"gemini:{model}:{voice}", "duration": round(len(audio) / SR, 3), "lines": out_lines},
                                                   ensure_ascii=False, indent=1), encoding="utf-8")
    print("total", round(len(audio) / SR, 2), "s")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
