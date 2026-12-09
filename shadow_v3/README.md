# Reel format v3 — shadow-puppet theatre (prototype)

The approved look for v3 (9 Dec 2026): the story is played as a **shadow-puppet show** — carved, coloured hide puppets on sticks, pressed
against a white cloth lit by oil lamps from behind. Made entirely in code (puppets, lamps, camera), vertical 1080×1920, 30 fps.

**Prototype video:** `stories/nachiketa/reel_shadow_v3.mp4` on the PC (not in git — videos are too big). It is the same Nachiketa reel that was
posted, with the same Gemini Fenrir voice and v2 real music; only the picture is new.

## What's in this folder
| File | What it does |
|---|---|
| `main.js` | the reel: lamps, puppet acting, camera, timed to the narration's words |
| `puppets.js`, `scenery.js`, `stage_v.js` | the carved puppets (Nachiketa, father, Yama, cows), sets (altar, Yama's gate, sun/moon, temptations), the vertical stage, captions, follow plaque |
| `carve.js`, `gl.js` | hide-carving toolkit and the lamp/cloth compositor, from the Lemo-Opuscar library (MIT, see `LICENSE-engine-MIT.txt`) |
| `tools/plan_reel.py` | reads the reel's `timings.json` (from `tts_gemini.py`) → `timing.js`: every beat placed on a spoken word, caption chunks |
| `fonts/` | Tiro Devanagari Hindi (captions) and Rozha One (plaques), SIL Open Font License |

## Run it (on the PC)
Needs the Lemo-Opuscar library at `C:\Thornbyte\lemo-opuscar` (headless-browser renderer) and ffmpeg:
`sh shadow_v3/build.sh` → plans the timing, renders 2200 frames (~9 min), muxes with the narration + music mix.

## Not automatic yet
This prototype only knows the Nachiketa story. To post v3 reels automatically, still to build:
1. a **puppet library** the story writer can pick from (sage, king, queen, warrior, child, demon, gods, animals);
2. **set pieces** (palace, forest, river, battlefield, temple, …) and a scene "act" format in `script.json`;
3. **rendering on GitHub Actions** (no graphics card there: needs a speed test).
