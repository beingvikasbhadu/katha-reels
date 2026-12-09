"""Score + sound effects synced to the narration.
Usage: python music.py stories/<id>
Reads timings.json + audio/narration.wav, writes audio/music.wav, audio/mix.wav (voice + ducked music) and audio/music_credits.json.
MUSIC_VERSION (env, GitHub repo variable): "v2" (default) = real recorded tracks from music_tracks/ chosen by scene mood (see VERSIONS.md);
"v1" = the original procedural score synthesised in code. The sound effects (booms, hits, risers, whooshes, wind, fire) are the same in both.
"""
import hashlib, json, os, subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve

SR = 44100
rng = np.random.default_rng(7)
ROOT = Path(__file__).parent
MUSIC_VERSION = (os.environ.get("MUSIC_VERSION") or "v2").strip().lower()


def read_wav(p):
    with wave.open(str(p)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def write_wav(p, x):
    x = np.atleast_2d(x.T).T if x.ndim == 1 else x
    ch = 1 if x.ndim == 1 else x.shape[1]
    with wave.open(str(p), "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def movavg(x, n):
    """Centered moving average via cumulative sum (O(N))."""
    c = np.concatenate([[0.0], np.cumsum(x)])
    h = n // 2
    idx = np.arange(len(x))
    lo, hi = np.clip(idx - h, 0, len(x)), np.clip(idx + h + 1, 0, len(x))
    return (c[hi] - c[lo]) / (hi - lo)


def reverb(x, secs=2.8, wet=0.35):
    n = int(secs * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir[:int(0.012 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum())
    y = fftconvolve(x, ir)[: len(x)]
    return (1 - wet) * x + wet * y


def tanpura_pluck(f0, dur=4.2):
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for n in range(1, 24):
        # jawari: upper harmonics bloom then fade, giving the buzzing shimmer
        bloom = np.exp(-t * (0.9 + 0.05 * n)) * (1 + 0.6 * np.sin(2 * np.pi * (0.35 + 0.02 * n) * t + n))
        out += (1.0 / n ** 0.9) * bloom * np.sin(2 * np.pi * f0 * n * t * (1 + 0.0004 * np.sin(2 * np.pi * 0.2 * t)))
    att = np.minimum(1, t / 0.008)
    return out * att * 0.08


def tanpura_bed(total, sa=146.83):
    out = np.zeros(int(total * SR))
    seq = [sa * 0.75, sa, sa, sa / 2]  # Pa, Sa', Sa', Sa (low)
    step, t, i = 1.25, 0.0, 0
    while t < total:
        p = tanpura_pluck(seq[i % 4])
        s = int(t * SR); e = min(len(out), s + len(p))
        out[s:e] += p[: e - s]
        t += step; i += 1
    return out


def drone(total, sa=73.42):
    t = np.arange(int(total * SR)) / SR
    lfo = 0.75 + 0.25 * np.sin(2 * np.pi * 0.07 * t)
    x = (np.sin(2 * np.pi * sa * t) + 0.5 * np.sin(2 * np.pi * sa * 1.5 * t + 1) + 0.3 * np.sin(2 * np.pi * sa * 2.003 * t))
    return x * lfo * 0.05


def dhum(at, out, gain=0.35):
    """Low tabla/dhol 'dhum' stroke."""
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 55 + 70 * np.exp(-t * 18)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.5)
    x += 0.15 * rng.standard_normal(n) * np.exp(-t * 60)
    s = int(at * SR); e = min(len(out), s + n)
    if s < len(out): out[s:e] += gain * x[: e - s]


def boom(at, out):
    n = int(3.5 * SR); t = np.arange(n) / SR
    f = 30 + 60 * np.exp(-t * 3)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.3) * 0.9
    x += 0.25 * rng.standard_normal(n) * np.exp(-t * 9)
    x = reverb(x, 3.5, 0.5)
    s = int(at * SR); e = min(len(out), s + n)
    if s < len(out): out[s:e] += 0.55 * x[: e - s]


def hit(at, out):
    dhum(at, out, 0.7); dhum(at + 0.16, out, 0.45)
    n = int(1.2 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t * 14) * 0.35  # cymbal-ish crack
    s = int(at * SR); e = min(len(out), s + n)
    if s < len(out): out[s:e] += reverb(x, 2.0, 0.6)[: e - s]


def bell(at, out, f=880.0, gain=0.22):
    n = int(5 * SR); t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in
            [(1, 1, 0.8), (2.76, 0.5, 1.4), (5.4, 0.25, 2.2), (8.93, 0.12, 3.5), (0.5, 0.4, 0.6)])
    s = int(at * SR); e = min(len(out), s + n)
    if s < len(out): out[s:e] += gain * x[: e - s]


def swell(at, out, dur=5.0):
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    x = sum(np.sin(2 * np.pi * f * t) for f in (587.3, 880, 1174.7, 1318.5)) * env * 0.05
    s = int(at * SR); e = min(len(out), s + n)
    if s < len(out): out[s:e] += x[: e - s]
    for k, f in enumerate((1174.7, 1568, 1760)):
        bell(at + 0.6 + 0.5 * k, out, f, 0.07)


def place(out, at, x, gain=1.0):
    s = int(max(0, at) * SR); e = min(len(out), s + len(x))
    if s < len(out): out[s:e] += gain * x[: e - s]


def whoosh(at, out, dur=0.7, gain=0.32):
    """Band-swept noise rushing past, centred on a scene cut."""
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.sin(np.pi * t / dur) ** 3
    x = rng.standard_normal(n)
    y = np.zeros(n); lo = 0.0; a_lo = np.exp(-2 * np.pi * (300 + 2600 * env) / SR)
    for i in range(n):   # time-varying one-pole low-pass = the sweep
        lo = a_lo[i] * lo + (1 - a_lo[i]) * x[i]; y[i] = lo
    place(out, at - dur / 2, y * env / (np.abs(y).max() + 1e-9), gain)


def riser(start, end, out):
    n = int((end - start) * SR); t = np.arange(n) / SR; u = t / max(t[-1], 1e-3)
    f = 110 * 2 ** (u * 3)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)
    x += 0.6 * rng.standard_normal(n) * u
    place(out, start, x * u ** 2.2 * 0.22)


def tape_rewind(at, out, dur=1.1):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    f = 300 + 2400 * np.sin(np.pi * u) ** 0.7
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + 0.35 * rng.standard_normal(n)
    x *= (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 34 * t))) * np.sin(np.pi * u) ** 0.5
    place(out, at, lfilter_lp(x, 0.25), 0.25)


def lfilter_lp(x, a):
    from scipy.signal import lfilter
    return lfilter([a], [1, a - 1], x)


def crackle(total, spans, out):
    """Fire: low roar + random pops, only inside the given (start, end) spans."""
    n = len(out)
    roar = lfilter_lp(rng.standard_normal(n), 0.02) * 6
    pops = np.zeros(n)
    idx = rng.integers(0, n, int(total * 26))
    pops[idx] = rng.standard_normal(len(idx)) * rng.random(len(idx)) ** 2
    pops = fftconvolve(pops, np.exp(-np.arange(int(0.004 * SR)) / (0.0008 * SR)))[:n]
    gate = np.zeros(n)
    for s, e in spans:
        i0, i1 = int(s * SR), min(n, int(e * SR)); f = int(0.4 * SR)
        g = np.ones(i1 - i0); g[:f] = np.linspace(0, 1, min(f, len(g)))[: len(g[:f])]; g[-f:] = np.minimum(g[-f:], np.linspace(1, 0, len(g[-f:])))
        gate[i0:i1] = g
    out += (roar * 0.05 + pops * 0.5) * gate


def wind(total, spans, out):
    n = len(out); t = np.arange(n) / SR
    x = lfilter_lp(rng.standard_normal(n), 0.015) * 9
    x *= 0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t) * np.sin(2 * np.pi * 0.051 * t + 1)
    gate = np.zeros(n)
    for s, e in spans:
        i0, i1 = int(s * SR), min(n, int(e * SR)); f = int(0.6 * SR)
        g = np.ones(i1 - i0); g[:f] = np.linspace(0, 1, min(f, len(g)))[: len(g[:f])]; g[-f:] = np.minimum(g[-f:], np.linspace(1, 0, len(g[-f:])))
        gate[i0:i1] = g
    out += x * 0.06 * gate


# ================= v3 cinematic instruments (stereo score) =================
from scipy.signal import butter, sosfilt, lfilter

BPM = 84
BEAT = 60 / BPM
BAR = 4 * BEAT
MIN = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]   # Dm  Bb  Gm  A
MAJ = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]   # D   Bm  G   A


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def _sos(kind, f, order=2):
    return butter(order, f, kind, fs=SR, output="sos")


def lp(x, fc): return sosfilt(_sos("low", fc), x)
def hp(x, fc): return sosfilt(_sos("high", fc), x)
def bp(x, lo, hi): return sosfilt(_sos("band", [lo, hi]), x)


def adsr(n, a, r, hold=1.0):
    e = np.ones(n) * hold
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] = np.linspace(0, hold, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def saw(f, n, ph=0.0):
    t = np.arange(n) / SR
    return 2 * ((f * t + ph) % 1.0) - 1


class Bus:
    """Stereo bus with constant-power panning."""
    def __init__(self, n): self.L = np.zeros(n); self.R = np.zeros(n)

    def add(self, at, x, gain=1.0, pan=0.0):
        s = int(max(0.0, at) * SR); e = min(len(self.L), s + len(x))
        if s >= len(self.L) or e <= s: return
        a = (pan + 1) * np.pi / 4
        self.L[s:e] += gain * np.cos(a) * x[: e - s]; self.R[s:e] += gain * np.sin(a) * x[: e - s]


def strings_note(m, dur, seed):
    n = int((dur + 1.2) * SR)
    r = np.random.default_rng(seed)
    x = sum(saw(hz(m) * 2 ** (c / 1200), n, r.random()) for c in (-11, -4, 0, 5, 12)) / 5
    t = np.arange(n) / SR
    x = lp(x, 1500 + 300 * np.sin(seed)) * (1 + 0.06 * np.sin(2 * np.pi * 5.2 * t))
    return x * adsr(n, 0.45, 1.1)


def choir_note(m, dur, seed):
    n = int((dur + 1.4) * SR); t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.0 * t + seed)
    ph = np.cumsum(hz(m) * vib) / SR
    r = np.random.default_rng(seed)
    x = sum(2 * ((ph * 2 ** (c / 1200) + r.random()) % 1.0) - 1 for c in (-8, 0, 7)) / 3
    y = 1.0 * bp(x, 600, 900) + 0.55 * bp(x, 1000, 1350) + 0.25 * bp(x, 2400, 2900)   # "aah" formants
    return y * adsr(n, 0.9, 1.3) * 1.6


def pluck(m, dur=1.6, bright=0.6, seed=0):
    """Karplus-Strong string with a jawari-style buzz (sitar-ish)."""
    f = hz(m); N = max(2, int(SR / f)); n = int(dur * SR)
    r = np.random.default_rng(seed)
    exc = np.zeros(n); exc[:N] = lp(r.standard_normal(N), 1500 + 6000 * bright)[:N]
    a = np.zeros(N + 2); a[0] = 1; a[N] = -0.4985; a[N + 1] = -0.4985
    y = lfilter([1.0], a, exc)
    y = y + 0.35 * np.tanh(4 * y) - 0.35 * y   # buzz
    y += 0.25 * pluck_sym(f * 2, n)
    return y / (np.abs(y).max() + 1e-9) * adsr(n, 0.002, 0.3)


def pluck_sym(f, n):
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 2.5) * np.minimum(1, t / 0.05)


def bansuri(notes, base):
    """Bamboo-flute phrase: notes = [(semitone above base, beats)]; glides (meend) between notes, growing vibrato, breath."""
    durs = [b * BEAT for _, b in notes]; total = sum(durs) + 0.8
    n = int(total * SR); t = np.arange(n) / SR
    f = np.zeros(n); amp = np.zeros(n); vib = np.zeros(n)
    pos = 0.0
    for k, ((s, _), d) in enumerate(zip(notes, durs)):
        i0, i1 = int(pos * SR), int((pos + d) * SR)
        f[i0:i1] = hz(base + s)
        g = int(0.07 * SR)   # glide in from the previous note
        if k and i0 + g < i1: f[i0:i0 + g] = np.linspace(hz(base + notes[k - 1][0]), hz(base + s), g)
        lt = np.arange(i1 - i0) / SR
        vib[i0:i1] = np.clip((lt - 0.25) / 0.5, 0, 1) * 0.012
        amp[i0:i1] = np.minimum(1, lt / 0.05) * (0.85 + 0.15 * np.exp(-lt * 3))
        pos += d
    f[int(pos * SR):] = f[int(pos * SR) - 1]
    rel = int(0.5 * SR); end = int(pos * SR)
    amp[end - rel:end] *= np.linspace(1, 0.0, rel)
    amp = np.convolve(amp, np.ones(400) / 400, "same")
    ph = 2 * np.pi * np.cumsum(f * (1 + vib * np.sin(2 * np.pi * 5.4 * t))) / SR
    tone = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    breath = bp(rng.standard_normal(n), 1200, 5000) * 0.12
    return (tone + breath) * amp * 0.5


def drum(f0, f1, decay, noise=0.2, dur=1.2, nd=40):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 25)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay)
    return x + noise * rng.standard_normal(n) * np.exp(-t * nd)


TAIKO = drum(110, 48, 4.0, 0.35, 1.6, 30)
TOM = drum(180, 95, 7.0, 0.25, 0.8, 50)
DHUM = drum(130, 62, 6.0, 0.08, 1.0)


def tabla_na(gain=1.0):
    n = int(0.5 * SR); t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * 620 * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 9), (2.01, 0.5, 14), (3.02, 0.3, 20), (4.1, 0.15, 30)))
    return (x + 0.3 * rng.standard_normal(n) * np.exp(-t * 300)) * gain


def tabla_ti(gain=1.0):
    n = int(0.12 * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 2500) * np.exp(-t * 70) * gain


THEKA = [("dha", 1.0), ("ge", 0.5), ("na", 0.6), ("ti", 0.5), ("na", 0.7), ("ke", 0.4), ("dhi", 0.8), ("na", 0.6)]   # keherwa


def woodblock(f=1400):
    n = int(0.15 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 45)


def cello_stac(m, dur):
    n = int(dur * SR)
    x = lp(saw(hz(m), n) + 0.5 * saw(hz(m) * 1.005, n), 900)
    return x * adsr(n, 0.01, dur * 0.6)


def sub(m, dur):
    n = int((dur + 0.5) * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * hz(m) * t) + 0.3 * lp(saw(hz(m), n), 300)) * adsr(n, 0.3, 0.6)


def shimmer_bell(m):
    n = int(2.5 * SR); t = np.arange(n) / SR; f = hz(m)
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 1.6), (2.0, 0.35, 2.5), (3.0, 0.15, 4)))


ARR = {   # what plays in each scene
    "hook": dict(key=MIN, strings=0.7, choir=0.55, taiko="epic", ost=0.8, sitar=[0, 1, 0, -5, 0, 3, 1, 0], sub=1.0),
    "rewind": dict(),
    "yajna": dict(key=MIN, strings=0.35, tabla=1.0, flute=([(7, 1), (8, 0.5), (7, 0.5), (5, 1), (3, 0.5), (1, 0.5), (0, 2)], 74), tanpura=1, sub=0.6),
    "ask": dict(key=MIN, strings=0.45, tabla=0.8, tanpura=1, sub=0.6, flute=([(0, 1.5), (1, 0.5), (3, 1), (1, 1), (0, 2)], 74)),
    "anger": dict(key=MIN, strings=0.9, choir=0.5, taiko="stab", sub=1.0),
    "journey": dict(key=MIN, strings=0.5, choir=0.7, ost=0.7, shimmer=0.6, sub=0.8),
    "wait": dict(key=MIN, strings=0.55, ost=0.6, clock=1.0, sub=0.7, flute=([(0, 1.5), (1, 0.5), (3, 1), (1, 1), (0, 2), (-2, 1), (0, 2)], 62)),
    "yama": dict(key=MIN, strings=1.0, choir=1.0, taiko="epic", brass=1.0, sub=1.0),
    "question": dict(key=MIN, strings=0.5, choir=0.45, sub=0.8, ost=0.4),
    "tempt": dict(key=MIN, strings=0.55, sitar=[7, 8, 7, 5, 3, 5, 7, 12], tabla=1.0, fast=True, shimmer=0.8, sub=0.7),
    "refuse": dict(key=MIN, strings=0.55, choir=0.35, sub=0.7),
    "atman": dict(key=MAJ, strings=0.85, choir=1.0, shimmer=0.7, tanpura=1, sub=0.8, flute=([(4, 1), (7, 1), (9, 1), (7, 0.5), (4, 0.5), (2, 1), (0, 2)], 74)),
    "moral": dict(key=MAJ, strings=1.0, choir=0.5, taiko="soft", sub=0.9, tanpura=1,
                  flute=([(7, 0.5), (9, 0.5), (12, 1.5), (11, 0.5), (9, 0.5), (7, 1), (9, 0.5), (7, 0.5), (4, 2)], 74)),
    "cta": dict(key=MAJ, strings=0.7, choir=0.6, sub=0.7),
}


MOODS = {
    "epic": ARR["hook"], "battle": dict(key=MIN, strings=1.0, choir=0.8, taiko="epic", brass=1.0, ost=1.0, sub=1.0),
    "calm": ARR["yajna"], "tense": dict(key=MIN, strings=0.55, ost=0.7, sub=0.8, choir=0.3), "mystery": ARR["journey"],
    "divine": ARR["atman"], "triumph": ARR["moral"], "anger": ARR["anger"],
    "sad": dict(key=MIN, strings=0.8, choir=0.4, sub=0.6, flute=([(0, 2), (1, 1), (3, 1), (1, 2), (0, 3)], 62)),
    "playful": dict(key=MAJ, strings=0.4, tabla=1.0, fast=True, sub=0.5, sitar=[0, 4, 7, 9, 7, 4, 2, 0], flute=ARR["moral"]["flute"]),
}
SCENE_MUSIC = {}


def arr_for(scene):
    if scene in ARR: return ARR[scene]
    return MOODS.get(SCENE_MUSIC.get(scene, "calm"), MOODS["calm"])


def score(segs, total, n):
    """Arrange the stereo score scene by scene on an 84-BPM grid."""
    bus = Bus(n); seed = 0
    for sg in segs:
        A = arr_for(sg["scene"])
        s0, s1 = sg["start"], sg["end"]
        if not A: continue
        b0, b1 = int(s0 // BAR), int(np.ceil(s1 / BAR))
        for b in range(b0, b1):   # harmony per bar
            ts, te = max(s0, b * BAR), min(s1, (b + 1) * BAR)
            if te - ts < 0.15: continue
            ch = A["key"][b % 4]
            for k, m in enumerate(ch):
                seed += 1
                if A.get("strings"):
                    bus.add(ts, strings_note(m, te - ts, seed), 0.055 * A["strings"], -0.6 + 0.4 * k)
                if A.get("choir") and k < 3:
                    bus.add(ts, choir_note(m + 12, te - ts, seed), 0.05 * A["choir"], 0.5 - 0.35 * k)
                if A.get("brass") and k < 3:
                    nn = int((te - ts + 0.8) * SR)
                    bus.add(ts, lp(saw(hz(m - 12), nn) + saw(hz(m - 12) * 1.004, nn), 650) * adsr(nn, 0.6, 0.8), 0.05 * A["brass"], 0.0)
            if A.get("sub"): bus.add(ts, sub(ch[0] - 24, te - ts), 0.16 * A["sub"])
            if A.get("shimmer"):
                for j in range(4):
                    at = ts + j * BEAT
                    if at < te: bus.add(at, shimmer_bell(ch[j % len(ch)] + 24 + (12 if j == 3 else 0)), 0.03 * A["shimmer"], -0.7 + 0.45 * j)
        # rhythm on the eighth-note grid
        e0 = int(np.ceil(s0 / (BEAT / 2)))
        k = e0
        while k * BEAT / 2 < s1 - 0.05:
            at = k * BEAT / 2; i = k % 8
            if A.get("taiko") == "epic":
                g = {0: 1.0, 3: 0.5, 4: 0.8, 6: 0.55, 7: 0.7}.get(i)
                if g: bus.add(at, TAIKO if i in (0, 4) else TOM, 0.32 * g, -0.15 if i % 2 else 0.15)
            elif A.get("taiko") == "soft" and i in (0, 4):
                bus.add(at, TAIKO, 0.16)
            if A.get("tabla"):
                steps = (0, 0.5) if A.get("fast") else (0,)
                for st in steps:
                    bol, g = THEKA[(i * len(steps) + (1 if st else 0)) % 8]
                    tt = at + st * BEAT / 2
                    g *= 0.2 * A["tabla"]
                    if bol in ("dha", "ge", "dhi"): bus.add(tt, DHUM, g * (1.0 if bol != "ge" else 0.8), -0.2)
                    if bol in ("dha", "na", "dhi"): bus.add(tt, tabla_na(), g * 0.55, -0.25)
                    if bol in ("ti", "ke"): bus.add(tt, tabla_ti(), g * 0.7, -0.3)
            if A.get("ost"):
                pat = [38, 38, 38, 41, 38, 38, 39, 38]
                bus.add(at, cello_stac(pat[i], BEAT * 0.45), 0.09 * A["ost"], 0.35)
            if A.get("clock") and i % 2 == 0:
                bus.add(at, woodblock(1500 if i % 4 == 0 else 1150), 0.12 * A["clock"], 0.5 if i % 4 else -0.5)
            if A.get("sitar"):
                pat = A["sitar"]
                if i < len(pat) and (A.get("fast") or k % 16 < 8):
                    bus.add(at, pluck(62 + pat[i], 1.4, 0.6, k), 0.11, -0.45)
            k += 1
        if A.get("flute"):
            notes, base = A["flute"]
            st = np.ceil((s0 + 0.3) / BEAT) * BEAT
            ph = bansuri(notes, base)
            room = s1 + 0.6 - st
            if room > 1.0:
                ph = ph[: int(room * SR)]; f = min(len(ph), int(0.4 * SR)); ph[-f:] *= np.linspace(1, 0, f)
                bus.add(st, ph, 0.22, 0.3)
    return bus


# ================= v2: real recorded tracks (music_tracks/tracks.json) =================
SCENE_MOOD = {"hook": "epic", "rewind": None, "yajna": "calm", "ask": "calm", "anger": "anger", "journey": "mystery", "wait": "tense",
              "yama": "epic", "question": "tense", "tempt": "mystery", "refuse": "tense", "atman": "divine", "moral": "triumph", "cta": "triumph"}


def mood_of(scene):
    return SCENE_MOOD[scene] if scene in SCENE_MOOD else SCENE_MUSIC.get(scene, "calm")


def decode(path):
    """any audio file -> stereo float64 at SR (ffmpeg from imageio-ffmpeg, already a dependency)"""
    import imageio_ffmpeg
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(np.float64)


def real_score(segs, total, n, story_id, xfade=1.0, min_block=4.5, level=-20.0):
    """Lay real tracks on the timeline: one track per mood (picked by story id, so each story gets its own mix of the pool),
    a scene shorter than min_block seconds keeps the previous track, a track that comes back continues where it stopped,
    1 s crossfades between tracks, every track brought to the same level. Returns (L, R, titles used)."""
    T = json.loads((ROOT / "music_tracks" / "tracks.json").read_text(encoding="utf-8"))
    by_mood = {}
    for slug, m in T.items():
        for md in m["moods"]: by_mood.setdefault(md, []).append(slug)
    h = int(hashlib.md5(story_id.encode()).hexdigest(), 16)
    pick = lambda md: (by_mood.get(md) or by_mood["calm"])[h % len(by_mood.get(md) or by_mood["calm"])] if md else None
    blocks = []
    for sg in segs:
        slug = pick(mood_of(sg["scene"]))
        if blocks and (blocks[-1]["slug"] == slug or (sg["end"] - sg["start"] < min_block and blocks[-1]["slug"] and slug)):
            blocks[-1]["end"] = sg["end"]
        else:
            blocks.append({"slug": slug, "start": sg["start"], "end": sg["end"]})
    L, R = np.zeros(n), np.zeros(n)
    cache, cursor, used = {}, {}, []
    for i, b in enumerate(blocks):
        s = b["slug"]
        if not s: continue                      # e.g. the "rewind" scene: no music, like v1
        m = T[s]
        if s not in cache: cache[s] = decode(ROOT / m["file"])
        y = cache[s]
        a0 = max(0.0, b["start"] - (xfade / 2 if i else 0)); a1 = min(total, b["end"] + (xfade / 2 if i + 1 < len(blocks) else 0))
        need = int((a1 - a0) * SR); st = int(m.get("start", 0) * SR); off = int(cursor.get(s, m.get("start", 0)) * SR)
        seg = y[off:off + need]
        while len(seg) < need: seg = np.concatenate([seg, y[st:]])[:need]    # loop from its start point if the story outlasts the track
        cursor[s] = (off + need) / SR
        seg = seg * 10 ** ((level - m.get("level_db", level)) / 20)
        f, f0 = int(xfade * SR), int(0.05 * SR)
        if i and blocks[i - 1]["slug"]: seg[:f] *= np.linspace(0, 1, f)[:, None]
        else: seg[:f0] *= np.linspace(0, 1, f0)[:, None]
        if i + 1 < len(blocks): seg[-f:] *= np.linspace(1, 0, f)[:, None]
        i0 = int(a0 * SR); k = min(len(seg), n - i0)
        L[i0:i0 + k] += seg[:k, 0]; R[i0:i0 + k] += seg[:k, 1]
        if m["title"] not in used: used.append(m["title"])
        print(f"  music {b['start']:5.1f}-{b['end']:5.1f}s  {m['title']}", flush=True)
    return L, R, used


def segments(lines, total):
    segs = []
    for l in lines:
        if segs and segs[-1]["scene"] == l["scene"]: segs[-1]["lines"].append(l)
        else: segs.append({"scene": l["scene"], "lines": [l]})
    for i, s in enumerate(segs):
        s["start"] = 0.0 if i == 0 else s["lines"][0]["start"] - 0.2
        s["end"] = segs[i + 1]["lines"][0]["start"] - 0.2 if i + 1 < len(segs) else total
    return segs


def gate_spans(n, spans, fade=0.5):
    g = np.zeros(n); f = int(fade * SR)
    for s, e in spans:
        i0, i1 = int(s * SR), min(n, int(e * SR))
        if i1 <= i0: continue
        w = np.ones(i1 - i0); k = min(f, len(w) // 2)
        if k: w[:k] = np.linspace(0, 1, k); w[-k:] = np.minimum(w[-k:], np.linspace(1, 0, k))
        g[i0:i1] = np.maximum(g[i0:i1], w)
    return g


def stereo_reverb(L, R, secs=2.6, wet=0.28):
    out = []
    for ch, seed in ((L, 11), (R, 23)):
        r = np.random.default_rng(seed); nn = int(secs * SR)
        ir = r.standard_normal(nn) * np.exp(-np.linspace(0, 6.5, nn)); ir[: int(0.015 * SR)] = 0
        ir = lp(ir, 6000); ir /= np.sqrt((ir ** 2).sum())
        out.append((1 - wet) * ch + wet * fftconvolve(ch, ir)[: len(ch)])
    return out


def main(story: Path):
    tm = json.loads((story / "timings.json").read_text(encoding="utf-8"))
    voice = read_wav(story / "audio" / "narration.wav")
    total = len(voice) / SR + 2.5
    n = int(total * SR)
    lines = tm["lines"]
    segs = segments(lines, total)
    span = lambda names: [(s["start"], s["end"]) for s in segs if s["scene"] in names]
    script = json.loads((story / "script.json").read_text(encoding="utf-8"))
    scn = script.get("scenes", {})
    SCENE_MUSIC.clear(); SCENE_MUSIC.update({k: v.get("music", "calm") for k, v in scn.items()})
    by = lambda pred: [s["scene"] for s in segs if pred(s["scene"], scn.get(s["scene"], {}))]
    v2 = MUSIC_VERSION != "v1"
    credits = []
    print("music version:", "v2 (real tracks)" if v2 else "v1 (synthesised score)", flush=True)
    if v2:
        mL, mR, credits = real_score(segs, total, n, story.name)
    else:
        bus = score(segs, total, n)
        # Indian colour + low drone under everything
        tp = tanpura_bed(total)[:n] * gate_spans(n, span(by(lambda k, v: arr_for(k).get("tanpura"))), 1.0)
        dr = drone(total)[:n]
        bus.L += tp * 0.8 + dr * 0.7; bus.R += tp * 0.6 + dr * 0.7
    # cues (mono, centre)
    m = np.zeros(n)
    for l in lines:
        if v2: break   # v1's synthesised heartbeat drum under tense scenes; the real tracks carry the tension in v2
        if l["scene"] in ("journey", "wait", "question") or SCENE_MUSIC.get(l["scene"]) in ("tense", "mystery"):
            t = l["start"]
            while t < l["end"] + 0.3:
                dhum(t, m, 0.14); dhum(t + 0.28, m, 0.09); t += 0.86
    silences = []
    for k, l in enumerate(lines):
        c = l.get("cue")
        if c == "boom": boom(max(0, l["start"] - 0.05), m)
        elif c == "hit": hit(l["start"] + 0.02, m)
        elif c == "sting": hit(l["end"] + 0.12, m); boom(l["end"] + 0.1, m)
        elif c == "swell": swell(l["start"], m)
        elif c == "dhum": dhum(l["start"], m, 0.8); dhum(l["start"] + 0.2, m, 0.5)
        elif c == "riser":
            riser(l["start"], l["end"], m)
            if k + 1 < len(lines): silences.append((l["end"] + 0.05, lines[k + 1]["start"] + 0.05))
    bell(lines[-1]["start"], m, 880, 0.2)
    bell(span(["atman"])[0][0] if span(["atman"]) else 0, m, 587.3, 0.18)
    if v2:   # real recordings already have their own room: only the effects go through the reverb
        rL, rR = stereo_reverb(m, m); L, R = mL + rL, mR + rR
    else:
        L, R = stereo_reverb(bus.L + m, bus.R + m)
    for s_, e_ in silences:   # suspense: everything drops out before the big question
        i0, i1 = int(s_ * SR), int(e_ * SR); f = int(0.06 * SR)
        for ch in (L, R):
            ch[i0:i1] *= 0.02; ch[i0 - f:i0] *= np.linspace(1, 0.02, f)
    for s_, e_ in span(["rewind"]):   # the score "rewinds" too: drop it under the tape effect
        i0, i1 = int(s_ * SR), int(e_ * SR)
        for ch in (L, R): ch[i0:i1] *= np.linspace(0.3, 0.6, i1 - i0)
    fi, fo = int(0.05 * SR), int(2.0 * SR)
    peak = max(np.abs(L).max(), np.abs(R).max()) + 1e-9
    for ch in (L, R):
        ch[:fi] *= np.linspace(0, 1, fi); ch[-fo:] *= np.linspace(1, 0, fo)
    drive = 1.2 if v2 else 2.6   # glue / soft-limit (gentle on real recordings, which are already mastered)
    L, R = (np.tanh(ch / peak * drive) / np.tanh(drive) for ch in (L, R))
    fx = np.zeros(n)
    for s_ in segs[1:]: whoosh(s_["start"] + 0.1, fx)
    for l in lines:
        if l.get("cue") == "rewind": tape_rewind(l["start"] - 0.35, fx)
    crackle(total, span(["yajna", "ask", "anger"] + by(lambda k, v: v.get("bg") in ("cave", "ashram") or "fire" in (v.get("fx") or []))), fx)
    wind(total, span(["hook", "journey", "wait", "moral"] + by(lambda k, v: v.get("bg") in ("plain", "mountain", "kailash", "battlefield", "night", "gate", "yamlok", "ocean"))), fx)
    for s_, e_ in span(by(lambda k, v: "rain" in (v.get("fx") or []) or v.get("tod") == "storm")):   # rain hiss
        i0, i1 = int(s_ * SR), min(n, int(e_ * SR))
        fx[i0:i1] += hp(rng.standard_normal(i1 - i0), 1500) * 0.05 * gate_spans(i1 - i0, [(0, (i1 - i0) / SR)], 0.6)
    hit(0.0, fx)
    L = L + fx * 0.9; R = R + fx * 0.9
    # side-chain duck under the voice
    v = np.pad(voice, (0, n - len(voice)))[:n]
    env = movavg(np.abs(v), int(0.05 * SR))
    env = movavg((env > 0.02).astype(float), int(0.25 * SR))
    g = (0.55 - 0.43 * np.clip(env, 0, 1)) if v2 else (0.5 - 0.31 * np.clip(env, 0, 1))   # real music is denser: duck it ~12.5 dB under the voice (v1: ~8 dB)
    vv = v / (np.abs(v).max() + 1e-9) * 0.9
    mixL, mixR = vv + L * g, vv + R * g
    pk = max(np.abs(mixL).max(), np.abs(mixR).max())
    mixL /= max(1.0, pk / 0.97); mixR /= max(1.0, pk / 0.97)
    write_wav(story / "audio" / "music.wav", np.stack([L, R], 1) * 0.8)
    write_wav(story / "audio" / "mix.wav", np.stack([mixL, mixR], 1))
    # titles of the CC BY tracks used: make_reel.py adds the required credit line to the caption
    (story / "audio" / "music_credits.json").write_text(json.dumps(credits, ensure_ascii=False), encoding="utf-8")
    print(f"music + mix written: {n / SR:.1f}s")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
