---
name: make-video
description: Make a complete video for the user. Intake is always VOICE -> STYLE -> RATIO (asked with AskUserQuestion), then Claude does everything else - script, narration, transcription, visuals synced to every word, music, render. Covers the user's own recording or AI voices (Kokoro offline, Edge online), the 99 Lemo-Opuscar film styles, animated drawn styles (whiteboard/flat/neon), stock-footage styles and text styles. Use whenever the user wants a video, gives an audio file or a script/topic, or types /make-video.
---

# Make a video

Project root: `d:\Automation\Claude Automation` (folder with `CLAUDE.md`). Python: `.venv\Scripts\python.exe`.
Opuscar library: `engines/opuscar` (its own Python: `engines/opuscar/.venv/bin/python` from Git Bash).

## Intake: exactly three choices, in this order, then no more questions

Skip a question only when the user's message already answers it. Each is an **AskUserQuestion** call that stands on its own.

### 1. VOICE
Question "Who should narrate the video?":
- **My own recording**: they give an audio file (ask for the path in plain text if not given).
- **AI voice, offline (Kokoro)**: natural, runs on this PC.
- **AI voice, online (Edge neural)**: most natural, many accents, needs internet.

For an AI voice, ask a second question, "Which voice?", with 4 voices from `CURATED` in `tools/voice.py` for that engine
(e.g. Kokoro: af_heart, am_michael, bf_emma, bm_george; Edge: en-US-AndrewMultilingualNeural, en-US-AvaMultilingualNeural,
en-GB-RyanNeural, en-IN-PrabhatNeural). "Other" lets them type any voice (`tools/voice.py voices kokoro|edge --lang xx` lists all).
Also ask in plain text for the **script**: they paste it, or give a topic + length and Claude writes it (natural spoken English,
short sentences, about 150 words per minute). Offer a preview: `tools/voice.py preview --engine E --voice V`.

### 2. STYLE
Question "What kind of look?" (category first):
- **My reference style** (first, recommended): the look of `reference/refrence.mp4`, a soft 3D cartoon "what if" story. If the
  user already said "use the style from the reference folder", skip this question. Build per `reference/REFERENCE-STYLE.md`.
- **Paper Collage**: editorial paper-collage explainer (torn colour sheets, halftone cut-outs, tape, clippings, headline
  strips, ransom numbers, marker circles), drawn in code, free. Build per `~/lemo-my-styles/paper-collage/STYLE.md`.
- **Opuscar film styles (99)**: cinematic code-made films with music and sound design (painting, ukiyo-e, blueprint, neon, 3D miniature, data maps...). About 30-60 min per film.
- **Animated drawn**: everything drawn in code (people, homes, objects): whiteboard, flat colour or neon. Fast.
- **Stock footage**: real video clips (documentary, cinematic, shorts, audiogram). Needs a Pexels API key in `.env`.
- **Text & fast**: kinetic typography, motion explainer, simple slideshow.

Then:
- **Opuscar**: suggest 2-3 styles that fit the topic, then show the FULL list of 99 styles from `engines/opuscar/AGENTS.md`
  (between `style-list:start/end`, English names only) in your message, link the gallery https://lemomo-ai.github.io/lemo-opuscar/,
  and ask them to type the name (plain text, not AskUserQuestion). Map the name to its folder via `engines/opuscar/styles/README.md`.
  Styles marked ✦ need an image generator this PC doesn't have: don't offer them.
- **Other categories**: AskUserQuestion with that category's styles from `styles/styles.json`.

### 3. RATIO
Question "Which shape?": 16:9 landscape (YouTube) / 9:16 vertical (Shorts, Reels, TikTok) / 1:1 square / 4:5 portrait feed.

Then sum up the choices in 2-3 lines and start. Fill every other gap with a sensible default (language = the script's,
no storyboard stop, no extra questions). Go back to the user only if something fails that only they can fix.

## Production (Claude does all of it)

1. **Project**
   `.venv\Scripts\python.exe tools\new_project.py --name <slug> (--style <id> | --opuscar <slug>) --aspect <a> [--audio <file>] [--voice kokoro:<v>|edge:<v>] [--title ".."]`
2. **Narration**
   - Own recording: already copied in as `audio.*`.
   - AI voice: write `projects/<slug>/script.txt` (blank line between paragraphs; spell numbers as spoken), then
     `.venv\Scripts\python.exe tools\voice.py speak <slug> --engine kokoro|edge --voice <v> [--speed 1.0]`
     → `audio.wav` + per-line clips in `voice/` (`lines.json`, `dur.json`, `starts.json`).
3. **Word timings**: `.venv\Scripts\python.exe tools\transcribe.py <slug>` (offline Whisper `base`, never downloads).
   For AI voice, fix words in `transcript.json` to match `script.txt` exactly. Then `tools\plan_scenes.py <slug>` → `timeline.json`.
4. **Visuals by engine**
   - **opuscar** — follow the library as a studio would:
     read `engines/opuscar/AGENTS.md` (Workflow from step 2 **Treatment**: the brief is already settled by the intake),
     `DIRECTOR.md`, `TECHNIQUE.md` and `styles/<style>/STYLE.md`. The film's project folder is `projects/<slug>/`
     (wherever the guides say `films/<name>/`). Run library tools from `engines/opuscar` with the project's absolute path,
     in Git Bash, with these env vars:
     `export LEMO_OPUSCAR_HOME="/d/Automation/Claude Automation/engines/opuscar"; export PLAYWRIGHT_CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe"`
     (the renderer uses the installed Chrome; its own headless shell is not downloaded).
     Size = `project.json` width x height (not the library's 1920x1080 default); 24 fps unless the style says otherwise.
     Voice: use the existing narration (`audio.*`, or the per-line WAVs in `voice/` for AI voices) — never re-cast it;
     check lines when the guide asks with `engines/opuscar/.venv/Scripts/python.exe tools/asr_check.py <lines.json> <voices_dir> --lang en`
     (never call core/tts/asr_check.py directly: PyAV is blocked by Smart App Control here; the wrapper avoids loading it and uses the cached Whisper model). Music: the Salamander piano library is installed
     (`core/audio/sampler.py`); numba/pluck.py and other sample libraries are NOT installed (ask before fetching any).
     Demo source for techniques (after TREATMENT.md): `sh plugin/skills/lemo-opuscar/scripts/setup.sh demo <slug>`.
     Never edit `core/` or `styles/`. Deliver what DIRECTOR.md §11 lists, final video in `projects/<slug>/output/`.
   - **hyperframes, animated drawn** (illustrated-whiteboard / -flat / -neon): `cd projects\<slug>` and
     `npx --yes hyperframes@0.9.94 init hyperframes --example blank --audio .\<audio> --non-interactive --skip-transcribe --skip-skills --resolution <landscape|portrait|square>`,
     then write `projects/<slug>/visuals.json` from the transcript (print words with times per sentence first): one scene per
     sentence or idea (3-8 s), 3-8 items each, every item's `at` on the WORD it illustrates. Actors (`tools/illus_actors.py`):
     person (pose stand/wave/point/think/talk/shrug/hold/head/present/cheer/write; mood happy/sad/neutral/confused/smirk/worried/surprised;
     hair short/long/curly/spiky/bun/none; legs stand/walk/sit; glasses/coat/tie; color c1-c4), thought, speech (text or scribble),
     label, tag, lightbulb, brain, books, book, open_book, dictionary, clock, calendar, clipboard, paper (title, mark check/cross),
     axes + trend (up/down), bars, arrow (rot/bend), check, cross, trophy, question, rewind, gem, magnifier, podium, desk, couch,
     window (night), lamp, picture, plant, floor, bed, house, emoji (laugh/shock), sparkle, burst, heart, phone, mic.
     Same "you" character across scenes; use `talk`, `move`, `loop`, `out`. Stage 1000x1000 (x,y = bottom-centre);
     in 9:16 keep text inside x 40..760 below y 650. Build: `.venv\Scripts\python.exe tools\illustrate.py <slug> --theme <theme>`.
   - **hyperframes, kinetic-typography**: init as above, then `tools\hf_kinetic.py <slug> --emphasis "w1,w2,..."`.
   - **hyperframes, explainer-motion**: author `hyperframes/index.html` per scene from `timeline.json` (load the `hyperframes` skill).
   - **remotion** (documentary, cinematic, shorts-captions, podcast-audiogram): write a stock `query` per scene in
     `timeline.json`, `tools\fetch_assets.py <slug>` (needs PEXELS_API_KEY in `.env`; ask for it if missing), then
     `tools\render.py <slug> --preview`, check, `tools\render.py <slug>`.
   - **ffmpeg** (slideshow-simple): fetch assets as above, `tools\render.py <slug> --nvenc`.
   Inside `projects\<slug>\hyperframes` always use `npm run check` / `npm run render` (bare `npx hyperframes` fails there).
   Snapshot the end of every scene and fix overlaps before the final render; render with `tools\render.py <slug>`.
5. **Verify & deliver**
   - `ffprobe` the output: duration = narration ±0.2 s, resolution = chosen ratio.
   - Extract 4-6 frames at known word times and look at them (Read) to confirm sync and layout.
   - Tell the user: output path, voice, style, ratio, length, anything skipped, and asset/music credits.

## Rules
- No downloads beyond what's installed and approved (see CLAUDE.md); stock clips for footage styles are the exception.
- Files outside `projects/<slug>/` are shared tools: change them only to fix a real bug, never for one video.
- Long steps (Opuscar films, renders) run in the background; keep the user posted in one-line updates.
