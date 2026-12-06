"""Audio-drama narration with free Microsoft Edge neural Hindi voices.
Usage: python tts_edge.py stories/<id>

script.json v2: "cast" maps speaker -> {voice, rate, pitch, volume, fx}; each line has "who" and a "text" split
into phrases with "|". A phrase may start with tags that change its delivery:
  [w] whisper   [s] slow   [f] fast   [l] loud/excited   [d] deep/dramatic
Each phrase is synthesised separately so the delivery changes inside a sentence.
Writes <story>/audio/narration.wav and <story>/timings.json (line, phrase and word timings in seconds).
"""
import asyncio, json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve, lfilter
import edge_tts, imageio_ffmpeg

SR = 44100
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
DEFAULT_CAST = {"narrator": {"voice": "hi-IN-MadhurNeural", "rate": 0, "pitch": 0, "volume": 0}}
TAGS = {"w": (-10, -4, -40), "s": (-14, 0, 0), "f": (14, 0, 0), "l": (6, 8, 25), "d": (-8, -6, 0)}  # rate%, pitch Hz, volume%
PUNCT = "।!?,.…'\"“”‘’-—"
rng = np.random.default_rng(3)


def decode(mp3: bytes) -> np.ndarray:
    p = subprocess.run([FFMPEG, "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", str(SR), "pipe:1"],
                       input=mp3, capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768


CACHE = Path(__file__).parent / ".tts_cache"


async def _synth_once(text, voice, rate, pitch, volume):
    c = edge_tts.Communicate(text, voice, rate=f"{rate:+d}%", pitch=f"{pitch:+d}Hz", volume=f"{volume:+d}%", boundary="WordBoundary")
    audio, words = bytearray(), []
    async for ch in c.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    return bytes(audio), words


async def synth(text, voice, rate, pitch, volume):
    """Cached + retried: the free service sometimes drops a request."""
    import hashlib
    key = hashlib.sha1(f"{text}|{voice}|{rate}|{pitch}|{volume}".encode()).hexdigest()[:16]
    CACHE.mkdir(exist_ok=True)
    mp3p, wp = CACHE / f"{key}.mp3", CACHE / f"{key}.json"
    if mp3p.exists() and wp.exists():
        return mp3p.read_bytes(), json.loads(wp.read_text(encoding="utf-8"))
    for attempt in range(6):
        try:
            audio, words = await _synth_once(text, voice, rate, pitch, volume)
            if audio: break
        except Exception as e:
            print(f"  retry {attempt + 1}: {type(e).__name__}", flush=True)
        await asyncio.sleep(2 + 3 * attempt)
    else:
        raise RuntimeError(f"TTS failed: {text}")
    mp3p.write_bytes(audio); wp.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return audio, words


def divine(a):
    """Yamraj: dark doubled echo + cave reverb. Returns the dry-aligned signal with its tail appended."""
    d = int(0.045 * SR)
    lp = lfilter([0.06], [1, -0.94], a)          # one-pole low-pass for a dark double
    dbl = np.concatenate([np.zeros(d), lp])[: len(a)]
    x = np.concatenate([a + 0.9 * dbl, np.zeros(int(1.4 * SR))])
    n = int(1.6 * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 6, n)); ir[: int(0.02 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum())
    y = 0.78 * x + 0.32 * fftconvolve(x, ir)[: len(x)]
    return y / (np.abs(y).max() + 1e-9) * np.abs(a).max()


def shout(a):
    return np.tanh(a * 2.2) / np.tanh(2.2) * np.abs(a).max()


def parse_phrase(p):
    tags = re.findall(r"\[(\w)\]", p)
    return re.sub(r"\[\w\]", "", p).strip(), tags


def gap_after(text):
    if text.endswith("...") or text.endswith("…"): return 0.32
    if text.endswith(","): return 0.14
    if text[-1:] in "।!?": return 0.2
    return 0.09


def clean(w): return w.strip(PUNCT + " ")


async def main(story: Path):
    script = json.loads((story / "script.json").read_text(encoding="utf-8"))
    cast = script.get("cast", DEFAULT_CAST)
    keys = set(script.get("keywords", []))
    places, out_lines, t = [], [], 0.35
    for i, ln in enumerate(script["lines"]):
        who = ln.get("who", "narrator"); cv = cast[who]
        phrases = [parse_phrase(p) for p in ln["text"].split("|") if p.strip()]
        line_words, ph_starts, line_start = [], [], t
        for k, (txt, tags) in enumerate(phrases):
            r, pi, v = cv.get("rate", 0), cv.get("pitch", 0), cv.get("volume", 0)
            r += ln.get("rate", 0)
            for tg in tags:
                dr, dp, dv = TAGS[tg]; r += dr; pi += dp; v += dv
            mp3, words = await synth(txt, cv["voice"], r, pi, max(-90, min(100, v)))
            a = decode(mp3)
            nz = np.flatnonzero(np.abs(a) > 0.008)
            lead = nz[0] / SR if len(nz) else 0
            a = a[nz[0]: nz[-1] + 1] if len(nz) else a
            dur = len(a) / SR
            if who == "father" and "l" in tags: a = shout(a)
            if cv.get("fx") == "divine": a = divine(a)   # tail runs into the following pause
            places.append((t, a))
            for w in words:
                line_words.append({"w": w["w"], "s": round(t + w["s"] - lead, 3), "e": round(t + w["e"] - lead, 3),
                                   **({"k": 1} if clean(w["w"]) in keys else {})})
            ph_starts.append(round(t, 3))
            t += dur
            if k < len(phrases) - 1: t += gap_after(txt)
        out_lines.append({"i": i, "scene": ln["scene"], "who": who, "text": " ".join(p[0] for p in phrases),
                          "start": round(line_start, 3), "end": round(t, 3), "cue": ln.get("cue"), "punch": ln.get("punch", False),
                          "ph": ph_starts, "words": line_words})
        print(f"line {i:2d} {who:8s} {t - line_start:5.2f}s  {len(line_words)} words", flush=True)
        t += ln.get("pause", 350) / 1000
    total = max(s + len(a) / SR for s, a in places) + 0.1
    audio = np.zeros(int(total * SR) + 1, np.float32)
    for s, a in places:
        i0 = int(s * SR); audio[i0: i0 + len(a)] += a.astype(np.float32)
    audio /= max(1.0, np.abs(audio).max() / 0.98)
    (story / "audio").mkdir(exist_ok=True)
    with wave.open(str(story / "audio" / "narration.wav"), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    (story / "timings.json").write_text(json.dumps({"voice": "edge-cast", "duration": round(len(audio) / SR, 3), "lines": out_lines},
                                                   ensure_ascii=False, indent=1), encoding="utf-8")
    print("total", round(len(audio) / SR, 2), "s")


if __name__ == "__main__":
    asyncio.run(main(Path(sys.argv[1])))
