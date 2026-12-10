# Reel format v3 — shadow-puppet theatre

Every story is played as a **shadow-puppet show**: carved, coloured hide puppets on sticks, pressed against a white cloth lit by oil lamps
from behind. Made entirely in code, vertical 1080×1920, 30 fps. The look was approved on the Nachiketa prototype (9 Dec 2026);
`auto/` stages **any** story the writer produces. Which format posts is chosen in `VERSIONS.md` (repo variable `REEL_VERSION`).

## How an automatic v3 reel is made (`make_reel.py` with `REEL_VERSION=v3`)
1. `story_writer.py`, `tts_gemini.py`, `music.py` — exactly as in v2 (script.json, the Fenrir voice with every word's time, real music).
2. `auto/director.py` — one Gemini call: what each puppet does on which spoken word, which pieces hang on strings → `stories/<id>/stage.json`.
   If it fails, the reel is staged from the script alone.
3. `auto/plan.py` — script + word timings + stage → `stories/<id>/build/v3/reel.json` (puppet specs, acts as times, caption chunks).
4. `render.mjs` — opens `auto/index.html` in headless Chrome, renders every frame (4 browsers in parallel), muxes the narration + music mix → `reel.mp4`.

## Files
| File | What it does |
|---|---|
| `auto/main.js` | the player: entrances and exits, positions, facing, gestures and acts on words, scene changes (lamps dip, sets swap), camera, lamps, effects, props, captions, the closing pull-back |
| `auto/puppet.js` | the puppet library: builds a jointed carved puppet from any character description (`rig.py` presets or custom: body, skin, headgear, clothes, items, halo, four arms, ten heads, tail, armour…) |
| `auto/sets.js` | the 19 sets (one per background the writer can name), the sky piece per time of day, the lamp colour per time of day |
| `auto/items.js` | carved props: bow, trident, mace, sword, chakra, conch, lotus, flute, kamandalu, staff, shield, axe, diya, kavach, crown; hanging sun, moon, cloud, star, lamp |
| `auto/director.py`, `auto/plan.py` | staging (Gemini) and packing, see above |
| `auto/sheet.html` | model sheet of every preset puppet (for checking the library) |
| `render.mjs`, `package.json` | the renderer (needs Node and `npm install` here; GitHub installs the browser itself) |
| `carve.js`, `gl.js`, `stage_v.js`, `scenery.js`, `lib.js` | hide-carving toolkit, lamp/cloth compositor, vertical stage, captions, plaques (`carve.js`/`gl.js` from the Lemo-Opuscar library, MIT, see `LICENSE-engine-MIT.txt`) |
| `main.js`, `puppets.js`, `story.js`, `timing.js`, `index.html`, `tools/plan_reel.py`, `build.sh` | the hand-directed Nachiketa prototype (tag `v3`) |
| `fonts/` | Tiro Devanagari Hindi (captions), Rozha One (plaques), SIL Open Font License |

## Run it on the PC
```
cd shadow_v3 && npm install                       # once (browser: node node_modules/playwright-core/cli.js install chromium-headless-shell)
python shadow_v3/auto/director.py stories/<id>    # optional (Gemini)
python shadow_v3/auto/plan.py stories/<id>
node shadow_v3/render.mjs --page auto/index.html --data stories/<id>/build/v3/reel.json --audio stories/<id>/audio/mix.wav --out stories/<id>/reel_v3.mp4
node shadow_v3/render.mjs --page auto/index.html --data stories/<id>/build/v3/reel.json --stills 2,10,30 --stills-dir out/   # quick check frames
```
Speed: ~3.7 frames/s on the PC's Intel GPU (a reel in ~10 min); ~1.6 frames/s on GitHub's free machines with `V3_ANGLE=swiftshader` (~25 min).

## v4 — gold painting (`shadow_v3/gilded/`, `REEL_VERSION=v4`)
The same story engine (`plan.py`, `director.py`, `build/v3/reel.json`, acting, camera), painted instead of lit:
- `gilded/paint.js` is imported first and switches the shared carving code (`carve.js` `MODE`): every carved piece becomes a painted piece
  (flat colour, darker rim, ink outline, white-lead highlight, pigment grain); gold-dyed parts and round cut-outs become gold leaf,
  thin slits become ink lines. v3 is unchanged when this module is not loaded.
- `gilded/render_part.js` holds the picture: painted skies per time of day, the gold-light pass (gold leaf is drawn into a screen mask
  and lit by bands of light and the gods' glow), the vellum-scroll captions, back-to-front set drawing and the gilded border at the end.
- `gilded/main.js` is generated: `python shadow_v3/gilded/build.py` (takes `auto/main.js` and swaps in the painted parts). Rebuild after editing either.
- Stills: `node shadow_v3/render.mjs --page gilded/index.html --data stories/<id>/build/v3/reel.json --stills 5,20,40 --stills-dir shadow_v3/out/g4`
- Model sheet: `--page gilded/sheet.html --data shadow_v3/out/presets.json --stills 0,1,2,3`

## v5 — pure Gilded Illumination (`shadow_v3/illum/`, `REEL_VERSION=v5`)
Same story engine again; the picture follows the gallery's Gilded Illumination rules:
- `illum/paint.js` (imported first): painted pieces; slits → ink, small round holes → white-lead pearls, larger cuts → the pigment's dark,
  plaque lettering → gold. While a character is built (`MODE.figure`), pieces get no outline: the player outlines the whole figure per frame.
- `illum/world.js`: the painted world per background (`LAND`) and sky per time of day (`SKYG`, `SUN`), and the screen border.
- `illum/render_part.js`: brush-laid scene changes, made-things-only set pieces, `drawFigure` (one body, rim, white lead, one outline),
  gold-light pass, scroll captions. `illum/build.py` generates `illum/main.js` from `auto/main.js` (also: roundel halos, matte yellow clothes,
  wider camera, higher closing frame).
- Stills: `node shadow_v3/render.mjs --page illum/index.html --data stories/<id>/build/v3/reel.json --stills 5,20,40 --stills-dir shadow_v3/out/g5`

## v6 — pure Gilded Illumination from scratch (`shadow_v3/v6/`, `REEL_VERSION=v6`)
Built on the Lemo-Opuscar Gilded Illumination demo techniques (MIT, `v6/LICENSE-lemo-MIT.txt`); only the story engine is shared:
- `lib6.js`: pigments, gold leaf in squares, gold mask (`GL.MK`, `GL.PRE`), paint/rim/ink, white lead (triads, pearls), paths, spires.
- `fig6.js`: the figure library (same `buildCharacter` / `drawPuppet` interface and skeleton as `auto/puppet.js`); `items6.js`: held and hanging things.
- `world6.js`: a painted landscape per background (`LAND6`) under a sky per time of day (`SKY6`), painted once per scene (`sceneWorld`).
- `ui6.js`: gold-lettered plaques and the frame border; `render_part.js`: world laying, light and glint, scroll captions.
- `v6/build.py` generates `v6/main.js` from `auto/main.js`. Previews: `--page v6/sheet.html` (figures), `--page v6/worldtest.html` (worlds), with `--data shadow_v3/out/presets.json`.
