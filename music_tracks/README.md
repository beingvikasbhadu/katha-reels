# Music pool for reel format v2

Real, human-composed recordings by **Kevin MacLeod (incompetech.com)**, licensed under **Creative Commons Attribution 3.0**
(https://creativecommons.org/licenses/by/3.0/). Files from Wikimedia Commons, re-encoded to 128 kbit/s MP3 (*Healing* trimmed to its first 4 minutes).

`music.py` picks one track per scene mood (`tracks.json`: moods, start point after any quiet intro, typical level), and `make_reel.py`
adds the required credit line to every caption, e.g.:
> 🎵 Music: "Dhaka", "Indore" by Kevin MacLeod (incompetech.com), licensed under CC BY 3.0 (creativecommons.org/licenses/by/3.0)

| Track | Moods | Licence | Source |
|---|---|---|---|
| Dhaka | calm | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3ADhaka_%28ISRC_USUAN1400003%29.mp3 |
| Teller of the Tales | calm | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3ATeller_of_the_Tales_%28ISRC_USUAN1400020%29.mp3 |
| Eastern Thought | mystery | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AEastern_Thought_%28ISRC_USUAN1100682%29.mp3 |
| Temple of the Manes | mystery | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3ATemple_of_the_Manes_%28ISRC_USUAN1100053%29.mp3 |
| Interloper | tense | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AInterloper_%28ISRC_USUAN1100401%29.mp3 |
| Himalayan Atmosphere | tense | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AHimalayan_Atmosphere_%28ISRC_USUAN1100204%29.mp3 |
| Indore | epic, anger | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AIndore_%28ISRC_USUAN1600041%29.mp3 |
| Clash Defiant | battle | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AClash_Defiant_%28ISRC_USUAN1600003%29.mp3 |
| Five Armies | battle | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AFive_Armies_%28ISRC_USUAN1100875%29.mp3 |
| Healing | divine | CC BY 3.0 us | https://commons.wikimedia.org/wiki/File%3AHealing_%28Kevin_MacLeod%29_%28ISRC_USUAN1200048%29.oga |
| Heroic Age | triumph | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AHeroic_Age_%28ISRC_USUAN1100848%29.mp3 |
| Lamentation | sad | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3ALamentation_%28ISRC_USUAN1100607%29.mp3 |
| For the Fallen | sad | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AFor_the_Fallen_%28ISRC_USUAN1100704%29.mp3 |
| Jalandhar | playful | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AJalandhar_%28ISRC_USUAN1400018%29.mp3 |
| Vadodora | playful | CC BY 3.0 | https://commons.wikimedia.org/wiki/File%3AVadodora_%28ISRC_USUAN1400049%29.mp3 |

To add a track: put the MP3 here, add an entry to `tracks.json` (title, moods, file, start, level_db, licence, source). Only CC0 / CC BY music.
