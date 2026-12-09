# Reel format versions — अनसुनी कथाएँ (@ansuni_.kathayein)

This file says what each version of the reel format is, so we can always go back to one we liked.
Every version is saved in git as a **tag** (a permanent bookmark of the exact code). The newest version is at the top.

---

## v3 — shadow-puppet theatre (approved prototype, NOT live yet)

**Saved as:** git tag `v3`, code in `shadow_v3/` (see its README). **Prototype video:** `stories/nachiketa/reel_shadow_v3.mp4` on the PC.
**Status:** the look is approved (9 Dec 2026), but the page still posts **v2** — the prototype can only make the Nachiketa story so far.

| Part | v3 compared with v2 |
|---|---|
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
