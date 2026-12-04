# Reference style: `refrence.mp4`

The user's chosen style. When a voiceover comes with "use the style from the reference folder", build the video in this look.
Analysis of the 165 s reference (frames in `_analysis/`, narration in `_analysis/transcript.txt`).

## What makes it work
1. **Soft 3D cartoon, lit like a toy set.** Simple 3D models with smooth shading and thin dark outlines; matte plastic
   materials; soft overhead light, gentle ambient occlusion, a warm film grade, a light vignette and fine grain. No
   realism, no hard shadows.
2. **A simple, readable cast.** Round heads, huge white eyes (black pupils, a highlight), thin white brow arcs, pink cheeks,
   a small mouth; thin cylinder arms and legs, ball hands, white sneakers; each person told apart by one coloured hoodie
   and a hat or hair cap. The hero always wears the same bright colour (yellow), everyone else in muted teal, red, green,
   orange, blue. Crowds of dozens fill the frame.
   *Our cast is our own design in this family* (head/face/proportions of our own), never a copy of the channel's characters.
3. **One shot per narrated line, shown literally.** The narration is a second-person "what if" story ("You…", "On day
   two…"), calm and deadpan, a line every ~3 s; each line gets its own shot that shows exactly that action, with a gag
   beat held a moment longer.
4. **Institutional sets.** Interiors with a beige upper wall and a mint-green lower band, yellow-and-black hazard stripes,
   steel doors and panels, shelving, long tables, strip lights, small safety signs. Muted pastel palette, the hero's
   colour is the only saturated thing.
5. **Info graphics on top.** Pink-bordered dark callout tags in monospace caps with a thin pink leader line to the object
   ("FUSE 3: DEAD", "3:12 AM", "12 / 12"); a small dark "DAY 3" stamp top-left; white rounded speech bubbles with bold
   sans text for spoken lines; thought bubbles with an icon; item labels ("+ TOMATO SOUP").
6. **Camera.** Wide crowd shots, mid shots, big close-ups on faces, over-the-shoulder, inserts on objects (a fuse box, a
   test paper), POV hands holding a book, a top-down card table; slow push-ins and drifts; hard cuts on the line.

## Sound (from the reference)
Narrator on top, light background music, small cartoon foley (button press, door roll, crowd murmur, cheer).

## How we build it
A Lemo-Opuscar "my style" made from a blank page (`engines/opuscar/MY-STYLES.md`), technique base: a three.js 3D style
from the library (characters, soft light, depth of field, ambient occlusion via `core/three/post.js`). Everything drawn in
code; no stock footage, no image generation.

**Built so far (approved style frame 2026-11-28)** in `projects/ref-style/`:
- `cast.js`: `makePerson({skin, hoodie, pants, hat, hatColor, hair, adult, lanyard})` → poseable person (`set({look, armL, armR, brow, mouth, headX/Y, blink, bob})`), toon outline, `SKIN`, `HOODIE` palettes (hero = yellow).
- `set.js`: `room`, `hazardPost`, `vaultDoor`, `controlPanel`, `beacon`, `sign`, `lockers`, `vendingMachine`, `lights`.
- `overlay.js`: `callout` (pink tag + leader), `dayStamp`, `speech`, `toScreen`.
- `film.js` + `index.html` + `mix.py` + `build.sh`: the 20 s test film "The Snack Machine" (`test.mp4`), the pattern for a real
  video: shots table (camera from/to, look, focus), per-shot character animation, overlay per shot, `EV` sound events.
- Renderer settings: three.js + `core/three/post.js` (ssaa 2, GTAO .8, light DoF aper 2 / maxCoc 6, warm vignette .42, sat .92), NeutralToneMapping, PCF soft shadows; mux grain 1.

For a voiceover: transcribe → one shot per narrated line (camera, action, callouts, bubbles on its words) → build new set
pieces in `set.js` as the story needs → render at the chosen ratio (`--size`) → mix the user's voice with light music and foley.

**Saved as my-style:** What-If Toon 3D, `C:/Users/PC/lemo-my-styles/whatif-toon/` (listed in `~/lemo-my-styles/README.md`).
