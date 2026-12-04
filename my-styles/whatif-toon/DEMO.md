# What-If Toon 3D: the demo film "The Snack Machine" (20 s, 1920×1080)

One example among many. Don't reuse its story, arc, shots, props or timings.

- Story: a hallway vending machine eats a kid's coin; the hero scans it, a callout shows the bent slot, one tap and seven snacks drop; the crowd cheers.
- Shots (`film.js` `SHOTS`): wide push (0–5), hero close-up with scanning eyes (5–8.5), insert on the coin slot with the tapping hand (8.5–12.5), medium on the tray and the cheering kid (12.5–17), pull back (17–20).
- Graphics: MONDAY stamp, "It ate my quarter!" bubble, "COIN SLOT: BENT 2 mm" and "SNACKS: 7" callouts, "LEGEND." bubble.
- Score (`mix.py`): 112 BPM synth marimba + soft bass, a held breath during the close-up, silence before the drop; foley from `EV`.
- Build: `sh demo/build.sh` (Git Bash; LIB = the Opuscar library). Style frame: `demo/styleframe.html` (rename to index.html to render a still).
