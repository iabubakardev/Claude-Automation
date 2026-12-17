# Claude Automation — Audio → Video pipeline

The user provides an audio file; Claude produces a complete video with assets synced to each timestamp.

**Whenever the user asks for a video (or gives an audio file), use the `make-video` skill.**
**Intake is ALWAYS, with AskUserQuestion, in this order: 1) VOICE (own recording / Kokoro offline AI / Edge online AI, then which voice), 2) STYLE (category, then style: the user's reference style, Paper Collage, Opuscar's 99 styles, animated drawn, stock footage, text), 3) RATIO (16:9 / 9:16 / 1:1 / 4:5). Then Claude does everything else without further questions. Every project, no exceptions.**

**Reference style:** `reference/refrence.mp4` is the user's chosen look (soft 3D cartoon "what if" story). When they give a voiceover and ask for "the style from the reference folder", that is the STYLE answer: follow `reference/REFERENCE-STYLE.md` and the saved Opuscar my-style **What-If Toon 3D** (`~/lemo-my-styles/whatif-toon/STYLE.md`, code in its `demo/`; own cast in that visual family, never copies of the channel's characters).

**Paper Collage:** the user's second own style (Vox-like editorial paper collage, free and code-drawn; chosen over the paid AI `vox-director`). Follow `~/lemo-my-styles/paper-collage/STYLE.md`, engine in its `demo/` (`collage.js`, `icons.js`, `film.js` pattern). Working copy: `projects/collage-style/`.

**Ink & Light Toon** (alias **Ink and Light Toon**, slug `ink-light-toon`) uses indigo-outlined characters in softly lit 3D environments. Load `my-styles/ink-light-toon/STYLE.md` when this style is named. The preset defines visual beats, transitions, and word-level narration synchronization.

**Not usable here:** `cinematic-skill` (its skia-python DLL is blocked by Smart App Control; uninstalled, files kept in `engines/cinematic-skill/` for reference). Ollama (installed, `qwen3:8b`) is a text LLM only — no image/video generation.

**Repo copies:** `my-styles/` holds the user's own Opuscar styles (whatif-toon, paper-collage); the live copies are in `~/lemo-my-styles/` — when a style is updated there, copy it back to `my-styles/`. `SETUP.md` is the new-PC install guide.

## Layout
- `styles/styles.json` — supported styles (id, engine, aspect, look config). Add new styles here.
- `tools/` — Python pipeline: `styles.py`, `new_project.py`, `transcribe.py`, `plan_scenes.py`, `fetch_assets.py`, `render.py`, `render_ffmpeg.py`, `hf_kinetic.py` (kinetic text), `illustrate.py` + `illus_actors.py` (animated "everything drawn" videos: whiteboard / flat / neon themes, driven by `projects/<slug>/visuals.json`).
- `engines/remotion/` — Remotion project; one `Main` composition driven by a project's `timeline.json`.
- HyperFrames — via `npx hyperframes` (Node 22+), composition authored per project in `projects/<slug>/hyperframes/`.
- `engines/opuscar/` — Lemo-Opuscar library (99 film styles, `AGENTS.md`/`DIRECTOR.md`/`TECHNIQUE.md`, `core/` render, TTS, sampler). Own venv `engines/opuscar/.venv`. Run its tools from that folder with `LEMO_OPUSCAR_HOME` set to it and `PLAYWRIGHT_CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe"` (its own headless browser is not installed). Films go in `projects/<slug>/`. Installed extras: Kokoro voice model, edge-tts, Salamander piano samples. Not installed: numba (pluck.py), other sample libraries, HDRIs, image generator (styles marked ✦ can't be used).
- `tools/voice.py` — list/preview voices and turn `script.txt` into narration (`audio.wav` + per-line clips in `voice/`).
- `projects/<slug>/` — one folder per video: `audio.*`, `project.json`, `transcript.json`, `captions.srt`, `timeline.json`, `assets/`, `output/`.
- `.claude/skills/` — `make-video` (workflow), `remotion-*` (official Remotion skills), `hyperframes*`, `media-use`, `slideshow`, `style-sampling` (official HyperFrames skills).

## Environment rules (Windows)
- Python: `.venv\Scripts\python.exe` (Python 3.11). Install packages with `.venv\Scripts\python.exe -m pip install ...` — `pip.exe` shims are blocked by Application Control.
- Node 22+ via nvm-windows; ffmpeg 9 on PATH; GPU: RTX 5070 (ffmpeg can use `h264_nvenc`; Whisper runs on CPU with the locally cached `base` model).
- **No extra downloads**: the user does not want new packages/models installed. Work with what is installed (incl. the approved Opuscar core/voice/piano set); ask before downloading anything else (stock assets for a video and Opuscar demo sources via `setup.sh demo` are the only expected downloads).
- API keys in `.env` (`PEXELS_API_KEY`, `PIXABAY_API_KEY`). Never print or commit them.
- Paths contain a space ("Claude Automation") — always quote them.

## timeline.json contract (shared by all engines)
`{ name, style, engine, fps, width, height, orientation, duration, audio, title, styleConfig, scenes[], words[] }`
- `scenes[]`: `{ id, start, end, text, query, media: "video"|"image", asset, assetDuration, assetId, headline? }` — contiguous, seconds.
- `words[]`: `{ text, start, end }` — word-level timestamps from Whisper; use them for captions and any animation sync.
