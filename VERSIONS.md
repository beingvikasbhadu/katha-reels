# Reel format versions — अनसुनी कथाएँ (@ansuni_.kathayein)

This file says what each version of the reel format is, so we can always go back to one we liked.
Every version is saved in git as a **tag** (a permanent bookmark of the exact code). The newest version is at the top.

**Reference videos:** one final video of every version is kept on the PC in `version_reels/` (videos are not stored in git):

| Version | Video |
|---|---|
| v1 | `version_reels/v1_sudama-chawal_posted-9dec-18h.mp4` (last v1 post) |
| v2 | `version_reels/v2_kunti-karna_posted-9dec-21h.mp4` (first v2 post) |
| v3 | `version_reels/v3_kena-yaksha_posted-10dec-11h.mp4` (first v3 post) |
| v4 | `version_reels/v4_karna-kavach_test.mp4` (test, never posted) |
| v5 | `version_reels/v5_karna-kavach_test.mp4` (test, never posted) |
| v6 | `version_reels/v6_karna-kavach_final.mp4` (final test before going live) |

---

## v6 — pure Gilded Illumination, built from scratch (LIVE from 10 Dec 2026, starting with the 21:00 reel)

**Saved as:** git tag `v6`. Code: `shadow_v3/v6/` (see `shadow_v3/README.md`).
**Reference video:** `version_reels/v6_karna-kavach_final.mp4`.
**Status:** live — repo variable `REEL_VERSION` = `v6` (set 10 Dec 2026, ~17:00 IST). To go back to the shadow puppets, set it to `v3`.
**Final polish (10 Dec):** brighter resting gold (a soft light always lies on the leaf), smaller and slimmer figures with a wider camera, a denser sky (more gold stars and white-lead dots), a meadow full of flowers with bushes and trees in front.

| Part | v6 |
|---|---|
| **How it was made** | A new painter built on the techniques of the gallery's own Gilded Illumination engine (MIT licence, notice in `shadow_v3/v6/LICENSE-lemo-MIT.txt`): gold leaf laid in squares with seams, bole and burnish; every shape a flat pigment with a darker inner rim, a firm ink line and white-lead strokes, triads and pearls. Only the story engine (timing, acting on spoken words, camera plan) is shared with v3. |
| **Figures** | New figure library, drawn as illuminated-miniature figures: long almond eyes, painted dhotis, robes and sarees with pearl hems, gold-leaf crowns (mukut, tiara, Krishna's peacock feather), armlets and necklaces, Shiva's jata and moon, sages' beards, Hanuman's face and tail, Ravana's ten heads, four-armed gods; gods carry a gold glory with a vermilion ring and pearls. |
| **World** | For every background a painted landscape: granular ultramarine sky with raised gold stars and white-lead dots, a rayed gold sun with a punched disc (or a crescent moon), scalloped clouds, clumps of stepped leaning rock spires, a patchwork meadow full of flowers, a winding path, river or sea, orchards with gold fruit, and Indian buildings (pavilions with domes, temple towers, huts, banners and chariots, Lanka's gold domes, Yamlok's gate, heaven on clouds against a gold ground). |
| **Light** | Gold rests warm; when a band of light crosses the picture (scene changes, punch lines, the title, the ending) or near a god, the leaf under it lights up with small star flashes. |
| **Frame and text** | A patterned border (vermilion and ultramarine panels, white waves, gold stars and corner blocks) on every frame; title and follow boards with gold lettering on vellum; captions on a vellum scroll. |
| **Story, voice, music, acting** | Same as v3. |

### Switch
`REEL_VERSION` = `v6`. Try once without posting: Actions → *daily-reel* → Run workflow → `reel_version` = `v6`, `dry_run` ticked.

---

## v5 — Gilded Illumination, second take (SAVED, never posted)

**Saved as:** git tag `v5` (commit `ca022ba`). Code: `shadow_v3/illum/` (see `shadow_v3/README.md`).
**Reference video:** `version_reels/v5_karna-kavach_test.mp4`.
**Status:** saved on 10 Dec 2026, not posting. About 70% of the gallery look: right border, sky, spires, hills and gold, but the figures are still the
painted v3 puppet designs, the gold is dull and the world is sparse — so v6 rebuilds the picture from scratch. Still usable: `REEL_VERSION` = `v5`.

| Part | v5 compared with v4 |
|---|---|
| **Picture** | The whole frame is one gilded miniature painting, as in the gallery style: a **patterned border** (vermilion and ultramarine panels with a white zigzag, gold fillets and corner blocks) always around the frame; a **painted world** behind every scene — granular ultramarine sky with gold stars and scalloped clouds, clusters of stepped leaning rock spires, rolling hills with white-lead flowers, round trees with gold fruit, little pavilions, a river, sea or cloud bank depending on the background; a gold sun with rays, a crescent moon; heaven scenes on a punched gold ground. |
| **Figures** | Painted as one body with one ink outline (no puppet joints), white-lead pearls on hems and jewellery, gold-dyed clothes turned to matte yellow; gods carry a **gold roundel** ringed with vermilion and pearls behind them. |
| **Gold** | Kept for halos, crowns, ornaments, the sun, stars and the border; it shines only when a band of light crosses it or near a god. |
| **Camera** | Stands further back, so figures live inside the painted world. |
| **Captions, ending, story, voice, music, acting** | Same as v4 (scroll captions, pull-back with the follow board). |

### Switch
`REEL_VERSION` = `v5`. Try once without posting: Actions → *daily-reel* → Run workflow → `reel_version` = `v5`, `dry_run` ticked.

---

## v4 — gold painting, first take (SAVED, never posted)

**Saved as:** git tag `v4` (commit `7f64e75`). Code: `shadow_v3/gilded/` (see `shadow_v3/README.md`).
**Reference video:** `version_reels/v4_karna-kavach_test.mp4`.
**Status:** saved on 10 Dec 2026, not posting. It only partly follows the Gilded Illumination style (painted v3 puppets and sets on flat skies, lots of gold), so v5 rebuilds the picture as a pure Gilded Illumination painting. v4 can still be used: `REEL_VERSION` = `v4`.

| Part | v4 compared with v3 |
|---|---|
| **Picture** | New: the same story staging as v3, painted as an **Indian gold-leaf painting** (Gilded Illumination style from the film-style gallery): flat mineral colours inside firm ink outlines, white-lead highlights, and real-looking **gold leaf** on halos, crowns, armour, jewellery and ornament. Skies are flat painted grounds: ultramarine by day, saffron at dawn, vermilion at sunset, deep lapis with gold stars at night, a whole gold ground for heavenly scenes. The gold lights up when a band of light crosses the picture (scene changes, punch lines, the title, the ending) or near a god. |
| **Scene changes** | New sky laid across the old one with a brush stroke; figures pop in with a small spring (no sticks, no strings, no lamps). |
| **Captions** | Same timing as v3, written on a **vellum scroll** at the top: words inked in as they are spoken, keywords in vermilion, the speaker's name on a vermilion seal. |
| **Ending** | Pulls back to the whole painting inside a gilded border, with the "अनसुनी कथाएँ — फ़ॉलो करें" board lettered in gold. |
| **Story, voice, music, posting, acting** | Same as v3. |

### Switch the picture between v3 and v4
Same variable as before: `REEL_VERSION` = `v4` (gold painting), `v3` (shadow puppets), `v2` (coded puppets).
To try v4 once without changing what posts: Actions → *daily-reel* → Run workflow → `reel_version` = `v4`, `dry_run` ticked.

---

## v3 — shadow-puppet theatre (live 10 Dec 2026, 11:00 and 18:00 reels; replaced by v6 from 21:00)

**Saved as:** git tag `v3` (the automatic version, code in `shadow_v3/auto/`, see `shadow_v3/README.md`). The hand-made Nachiketa prototype that the look was approved on is tag `v3-prototype`.
**Videos on the PC:** `stories/nachiketa/reel_shadow_v3.mp4` (prototype, hand-directed) and `stories/karna-kavach/reel_v3_auto.mp4` (first fully automatic one).
**Status:** not posting since v6 went live. To use it again, set `REEL_VERSION` = `v3`.

| Part | v3 compared with v2 |
|---|---|
| **Picture** | New: every story is played as a **shadow-puppet show** — carved, coloured hide puppets on sticks pressed against a white cloth, lit by oil lamps from behind. Any character the writer describes becomes a puppet (gods with halos and four arms, kings, queens, sages, warriors, boys, demons, Hanuman, ten-headed Ravana…), on one of 19 carved sets (palace, court, forest, river, ocean, battlefield, Kailash, Lanka, Yamlok…), lit by the time of day (dawn, day, sunset, night, storm, divine, blood). |
| **Acting** | New: a staging step (one extra Gemini call, `shadow_v3/auto/director.py`) decides what each puppet does on which spoken word — enters, appears in a glow, points, kneels, gives the kavach, strikes, falls, blesses — and which pieces are lowered on strings (sun, moon, star, the object named). Scene changes dip the lamps and swap the set. Opens with a crash-in on the hook, ends by pulling back to the theatre with the "अनसुनी कथाएँ — फ़ॉलो करें" plaque. |
| **Captions** | New: one short phrase at a time at the top, each word lights up as it is spoken, a small seal names the speaker. |
| **Story, voice, music, posting** | Same as v2 (Gemini story, Fenrir storyteller, real music with credit, 3 posts a day). |
| **Render time** | About 25 minutes per reel on GitHub's free machines (software graphics, 4 parallel browsers) — fits the schedule. |

### Story choice update (10 Dec 2026)
- **More unheard stories:** 51 little-known stories added to `backlog.json` and put first (e.g. why Ravana never touched Sita, the night the dead warriors rose from the Ganga, the sage who drank the ocean, when Arjuna almost killed Yudhishthira, Lakshmana's last sacrifice). The famous TV stories (Govardhan, Lanka Dahan, Sanjeevani…) moved to the end of the list.
- **Scripts:** the writer now builds every reel around the least-known true detail of the story and teases it in the hook; famous stories are told from their lesser-known side. The editor pass rejects a script without a "ये तो मुझे पता ही नहीं था" moment.
- **Go back:** the story list and writer from before this change are in tag `v3` (`git checkout v3 -- backlog.json story_writer.py`), or ask Claude.

### Switch the picture between v2 and v3
GitHub → repo **katha-reels** → Settings → Secrets and variables → Actions → **Variables** → `REEL_VERSION`:
- `v3` → the next reels use the shadow-puppet theatre.
- `v2` or no variable → the coded-puppet picture of v1/v2 (default).
To try v3 once without changing what posts: Actions → *daily-reel* → Run workflow → `reel_version` = `v3`, `dry_run` ticked.
The music switch (`MUSIC_VERSION`) works the same with either picture.

---|---|
| **Picture** | New: the story is a **shadow-puppet show** — carved, coloured hide puppets on sticks pressed against a white cloth, lit by oil lamps from behind. The lamps tell the story (the curse snuffs them, Yama puts them all out, the boy's inner flame relights them). Every action lands on a spoken word (the father points on "जा!", the gold appears on "सोना"). It opens on the climax as a hook, and ends by pulling back to the theatre with an "अनसुनी कथाएँ — फ़ॉलो करें" plaque. |
| **Captions** | New: one short phrase at a time at the top (above Instagram's buttons), each word lights up as it is spoken, a small seal names the speaker (नचिकेता / पिता / यमराज). |
| **Story, voice, music, posting** | Same as v2 (Gemini story, Fenrir storyteller, real music with credit, 3 posts a day). |

**To make v3 the posting format:** build the automatic version first (a puppet library, set pieces, and rendering on GitHub — see `shadow_v3/README.md`).
Then v3 replaces `style_auto` in `make_reel.py`, and v2 stays available as the fallback.

---

## v1 — the original format (live from 7 Dec 2026 to 9 Dec 2026)

**Saved as:** git tag `v1` → commit `e028c0a` (9 Dec 2026, right after the *Sudama* reel was posted).
**Example reels made with v1:** Eklavya (first post), Karna Kavach, Draupadi Cheerharan, Yaksha Prashna, Arjun Bird-Eye, Sudama Chawal.

### What a v1 reel is
| Part | How it's made in v1 |
|---|---|
| **Story** | Gemini (free text model) writes a ~60 s Hindi script from the backlog of Indian mythology stories (`story_writer.py`). Each scene gets a mood: calm, epic, battle, tense, mystery, divine, triumph, anger, sad or playful. |
| **Voice** | One storyteller voice: Gemini text-to-speech, voice **Fenrir**, "popular Hindi Instagram story narrator" style, slowed to 90 % (`tts_gemini.py`). One request per reel. |
| **Picture** | Flat illustrated cut-out puppets drawn in code, living backgrounds, camera v3 (crane-downs, over-the-shoulder, whip-pans, close-up blur), keyword captions (`style_auto.py`). Vertical 1080×1920, 30 fps. |
| **Music** | **Synthesised in code** (`music.py` v3): strings, choir, taiko, tabla, sitar, bansuri, tanpura and drone, arranged per scene mood, plus sound effects (booms, hits, risers, whooshes, wind, fire). Ducked under the voice. *No real recordings — this is the part that can sound "AI".* |
| **Encode** | H.264 6 Mbit/s, AAC 128k, Instagram Reels spec (`make_reel.py`). |
| **Posting** | 3 reels a day at **11:00, 18:00 and 21:00 IST** to Instagram, Facebook (Page "Ansuni.kathayein") and YouTube Shorts (`post_reel.py`). Started by cron-job.org → `kick.yml` → `reel.yml` in GitHub Actions. |

### How to go back to v1
- **Easiest:** ask Claude: *"switch the katha reels back to v1"*.
- **By hand (only the music):** from v2 on, the repo variable `MUSIC_VERSION` chooses the music. Set it to `v1` in GitHub → Settings → Secrets and variables → Actions → Variables, and the next reel uses the v1 synthesised music again. Delete the variable (or set `v2`) to return to the new music.
- **Look at the exact v1 code:** `git checkout v1` (read only; `git checkout main` to come back).

---

## v2 — real music (live from 9 Dec 2026, starting with the 21:00 reel)

**Saved as:** git tag `v2`. **Only the music changed** — story, voice, picture, captions, schedule and posting are exactly as in v1.

| Part | What changed |
|---|---|
| **Music** | The synthesised score is replaced by **15 real, human-composed recordings** by Kevin MacLeod (incompetech.com, CC BY 3.0), in `music_tracks/`. Each scene's mood picks a track: calm → *Dhaka* / *Teller of the Tales*, mystery → *Eastern Thought* / *Temple of the Manes*, tense → *Interloper* / *Himalayan Atmosphere*, epic & anger → *Indore*, battle → *Clash Defiant* / *Five Armies*, divine → *Healing*, triumph → *Heroic Age*, sad → *Lamentation* / *For the Fallen*, playful → *Jalandhar* / *Vadodora*. Tracks crossfade between scenes and are ducked a bit more under the voice than v1, so the narration stays clear. |
| **Sound effects** | Same as v1 (booms, hits, risers, whooshes, wind, fire), except v1's synthesised heartbeat drum under tense scenes, which the real tracks replace. |
| **Caption** | Every post now carries the credit the licence requires, just before the hashtags: *🎵 Music: "…" by Kevin MacLeod (incompetech.com), licensed under CC BY 3.0*. It goes to Instagram, Facebook and YouTube. |

### Switch between v1 and v2 music
GitHub → repo **katha-reels** → Settings → Secrets and variables → Actions → **Variables** → `MUSIC_VERSION`:
- `v1` → the next reels use the original synthesised music (and no credit line).
- `v2` or no variable → real music (default).

No code change is needed; the setting applies from the next reel.
