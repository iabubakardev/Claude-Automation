# What-If Toon 3D (假如卡通 3D) — Style Prompt

Made from a blank page; techniques from Brick Toy (brick-toy) in Lemo-Opuscar, with crowd handling borrowed from Blob Simulation (pip-simulation).
Reference look: the user's film `D:/Automation/Claude Automation/reference/refrence.mp4` (grammar only: never copy its characters, story or lines).

> A soft 3D cartoon told by a calm second-person narrator ("You…"). Every narrated line gets one shot that shows it literally; a gag holds a beat longer. Round-headed kids in coloured hoodies fill institutional rooms; pink callout tags, a DAY stamp and white speech bubbles carry the facts and the dialogue.

## 1. Essence, and what it is not
- A **story told line by line**: one narrated sentence = one shot that shows exactly that action, in order; the joke is the literalness and the deadpan timing.
- **Soft toy-like 3D**: simple rounded models, matte plastic, thin dark outlines, soft overhead light, gentle occlusion, a warm grade with light vignette and grain.
- **A readable cast**: big round heads, huge white eyes, small brows and mouth, pink cheeks; thin limbs, ball hands, white sneakers; told apart by hoodie colour and a hat or hair cap. The hero always wears the hero colour (yellow by default).
- **Facts on top of the picture**: callout tags, DAY stamps, speech and thought bubbles; never subtitles over the action.

Not Brick Toy (no bricks, no macro desk), not a flat 2D cartoon (it is lit 3D), not photoreal, not anime.

## 2. Materials & rendering
- three.js, `MeshStandardMaterial` (roughness .5–.95, almost no metal except steel props), inverted-hull outlines (`outlined(mesh, w)`, w .004–.012, ink #1c1a22).
- Light: warm hemisphere + one soft key with PCF soft shadows + a cool fill (`lights()`); emissive strip lights in the ceiling.
- Post (`core/three/post.js`): ssaa 2, GTAO amount .8, light depth of field (aper ≈ 2, maxCoc ≈ 6, focus on the subject), bloom .12, vignette .42 warm .25, saturation .92; mux grain 1.
- Cast (`demo/cast.js`): `makePerson({ skin, hoodie, pants, hat: 'beanie'|'cap', hair: 'bun'|'curly'|'short', adult, lanyard })`, posed with `set({ look, armL, armR, brow, mouth, headX, headY, blink, bob })`.
- Sets (`demo/set.js`): rooms with a two-tone wall (beige over mint band), hazard-striped posts, steel doors and panels, lockers, signs, props built from rounded boxes and cylinders.

## 3. Colour logic
- Ground: muted pastels (wall #e6dcc4 over band #a9cdb5, floor #b9bdb3, ceiling #d9d4c6), steel greys.
- **The hero colour is the only saturated hue** (hoodie #f5c518); the crowd wears muted teal, red, green, orange, blue, slate, plum.
- Signal colour for graphics: pink #ff3d8b (tag borders, leaders, anchor dots).
- Skin tones vary across the cast (`SKIN`).

## 4. Type & graphics
- **Callout tag**: dark plate rgba(24,22,32,.88), 3 px pink border, rounded 8 px, monospace caps 34 px (1080p), white; a pink leader line and dot to the exact object; builds in 0.5 s (line, then tag).
- **DAY stamp**: small dark box top-left, bold sans caps ("DAY 3", "MONDAY"), appears at a new day.
- **Speech bubble**: white rounded box, 3 px ink outline, tail to the speaker's head, bold sans 32 px, pops in and types on; only for lines a character says.
- **Thought bubble** with an icon for wishes and ideas.
- Narration is not subtitled by default (the graphics carry the facts); add burned-in captions only if the user asks.

## 5. Motion quality
- 24 fps on ones. Characters: idle bob, blinks, eye darts, head turns; actions with anticipation and a little overshoot; crowd reactions staggered by 0–0.4 s.
- Graphics land on the word they illustrate; a gag beat holds 0.5–1 s longer than the line.

## 6. Camera grammar
| Move | Expresses | Can serve |
|---|---|---|
| wide crowd shot, slow push | the situation, scale | the opening; a new day; a crowd reaction |
| medium on the hero + one other | the exchange | dialogue; a decision |
| big close-up on a face, eyes moving | thinking, the hero's genius | "you look at it for one second" |
| insert on an object + callout | the fact that matters | a broken part, a number, a time |
| over-the-shoulder / POV hands | doing it yourself | reading, fixing, writing |
| top-down | a table, a game, a plan | cards, a map, a test paper |
| pull back | consequence | the ending of a beat |
Hard cuts on the line; slow drifts inside a shot; never shaky.

## 7. Sound palette
- The narrator on top (the user's voice); light plucky music (synth marimba, soft bass, small percussion) ~10 dB under, ducked; real silences before a reveal.
- Cartoon foley: clicks, pops for graphics, thumps, whooshes on cuts, crowd murmur and cheers, machine whirrs. −14 LUFS.

## 8. Native moves
- **The literal cut**: the line says it, the next frame shows exactly it.
- **The callout lands on the word**: a pink tag names the one fact ("FUSE 3: DEAD", "3:12 AM").
- **Eyes that compute**: a close-up where only the pupils move, then the fix.
- **The crowd reacts at once**: dozens of heads turn or arms go up in a ripple.
- **DAY stamp time-skips**: a new stamp and a new room.

## 9. Pitfalls
- Crowd members blocking the camera: keep clear zones around every camera path (`CLEAR` in the demo).
- Characters seen from behind in key beats: turn the speaker toward camera.
- Graphics off-frame: compute positions from `toScreen()` and clamp to the frame.
- Over-strong depth of field blurs everything: aper ≈ 2, focus on the subject per shot.
- Vertical (9:16) needs a wider FOV and graphics placed in the safe middle.

## 10. Engine
`demo/cast.js` (people), `demo/set.js` (set kit), `demo/overlay.js` (tags, stamps, bubbles, projection), `demo/film.js` (shots table + per-shot animation + `EV`), `demo/mix.py` (score + foley), `demo/build.sh`. Techniques: `$LIB/styles/brick-toy/DEMO.md`, `$LIB/core/three/post.js`.

## 11. Variation space
Story, rooms, cast, number of days, hero colour, music: free per film. Structures: a day-by-day list ("On day two…"); one problem solved in escalating steps; a before/after of one place. Openings: a crowd in motion; a close-up on one object; a black screen with one sound. Endings: a number held in a callout; the crowd reacting; a pull back to the whole room.
