# Paper Collage (纸片拼贴) — Style Prompt

Made from a blank page; techniques from Vintage Engraving Collage (vintage-collage), halftone from Halftone Dossier (halftone-dossier) in Lemo-Opuscar.
A free, offline, code-drawn take on the editorial paper-collage explainer look (no AI generation, no paid services).

> Every beat is a collage being made on a table: bold torn sheets of flat colour, cut-outs with white paper margins and halftone shading, a taped newspaper clipping, headline words on torn paper strips, a number slapped down letter by letter, a red marker that circles the point. Pieces slide, drop and slap in on twos; the camera drifts across the board.

## 1. Essence, and what it is not
- **Everything is paper on a board**: no floating type, no gradients, no glows. Type always sits on its own slip.
- **One idea per beat, said by one piece**: the piece the narrator names is the one that arrives, on the word.
- **Cut-outs, not illustrations**: subjects are flat-colour shapes with halftone shading and a white cut margin, cast a paper shadow and sit on the board.
- **Proper objects, never abstract shapes**: when the narrator says house, money, loan, rate or bank, the board shows a house, a dollar bill or cash brick, a contract, a padlock, a bank. Every subject must be recognisable at a glance (doors, windows, bills with portrait and corner values, coins with $). A plain circle, square or bar never stands in for a thing.
Not Vintage Engraving Collage (no antique engravings or old-paper grade), not flat motion graphics (no vector UI animation, no smooth scaling), not photo realism.

## 2. Materials & rendering (`demo/collage.js`)
- `sheet` torn colour paper with fibre fringe and grain; `cutout` + `place` baked sprites with white margin, cut edge and lift-dependent shadow; `halftone` dot shading inside any shape; `tape`; `clipping` (newsprint with halftone photo box and text rows); `slip` headline/typed strips; `ransom` one slip per character; `marker` circle / arrow / underline drawn on.
- Subjects come from `demo/icons.js` (`ICONS`, grouped in `OBJECT_LIST`; see `objects.jpg`, rebuilt from `demo/objects.html`):
  - money: dollar, bills, cash (banded brick), cashpile, coin, coins (stacks), moneybag, piggy, wallet, card
  - home: house, house2 (two-storey + garage), key (house keychain), forsale, sold, truck (moving), box, sofa, plant, hammer
  - finance: padlock, padlockOpen, bank, scale, calculator, contract (mortgage, signed), receipt, chartUp, chartDown, arrowUp, arrowDown, percent, safe, shield, umbrella, hourglass, calendar, magnifier, tag, stamp
  - office: briefcase, laptop, phone, clock, chart, bulb, globe · people: person, man, woman, banker, kid, family · places: skyline, car, bicycle
  - Use: `place(g, cutout(k, ICONS[k].w, ICONS[k].h, ICONS[k].draw, { margin: 11, seed: k.length }), x, y, { rot, scale, lift })`. Numbers or labels on an object go on a `slip` taped over it.
  - New subjects: same grammar (flat colour paper + `fs()` halftone shading, small real details that name the thing, helpers `rr`, `smooth`, `bill`, `coinStack`, `figure`). Faces: light halftone only (k ≈ .3).
- Optional real photos (public domain, Wikimedia Commons) enter only as halftone clippings, credited.

## 3. Colour logic
Bold flat sheets: yellow #f5c33b, teal #2f8f8a, red #e2553f, blue #3e6fb6, cream #f4ecd8; ink #1d1b1a. One colour per beat dominates the board; red is reserved for marker strokes and the one key fact.

## 4. Type
- Headlines: Bahnschrift SemiBold Condensed (system font) on cream or black strips, 80–110 px at 1080p.
- Data and captions: Courier New typewriter slips that type on; hero numbers as ransom letters (rotating papers and faces).
- Subtitles only if asked: a typed slip bottom-left.

## 5. Motion quality
On twos (12 drawings/s) for paper; camera every frame. Slides with overshoot and hand jitter, slaps in two drawings (1.18 → 1.05 → 1), drops, tape and marker on the beat. Never fades or smooth scaling of pieces.

## 6. Camera grammar
A slow drift over one big board (1920×1080 board units, zoom 1–1.8): push to the piece that is speaking, pan to the next cluster, pull back to the whole collage at the end of a section. Hard cuts only between sections (a new board colour).

## 7. Sound palette
Light plucky score (synth marimba, soft bass, clap) under the voice; paper foley: slides, slaps, tape rips, marker squeaks, typewriter clicks. −14 LUFS.

## 8. Native moves
The slap (a headline lands), the roll-in (a cut-out slides in with jitter), the circle (marker on the key piece), the ransom number, the board pull-back.

## 9. Pitfalls
Layer order: headlines over cut-outs. Ransom commas get hidden under the next letter. Halftone too dense on small faces reads as dirt. Keep pieces inside the camera frame when they land.

## 10. Engine
`demo/collage.js`, `demo/icons.js`, `demo/film.js` (beats, camera keys, `arrive/at/slap` helpers, `EV`), `demo/mix.py`, `demo/build.sh`.

## 11. Variation space
Any topic, any board colours per section, any subjects (new icons), maps as torn-paper shapes, timelines as strips of tape. Openings: a headline slap; an empty board filling up; a clipping taped down. Endings: the whole board; one last red circle; a sheet torn away.
