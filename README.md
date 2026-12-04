# Claude Automation — Audio → Video

Give Claude an audio file, pick a style, and get a finished video with stock footage, captions and motion synced to every word.

## Use it
Open Claude Code in this folder and say, for example:

> Make a video from `D:\voice\episode1.mp3`

or type `/make-video`. Claude will **always ask which style** you want, then run the pipeline:

```
audio ─► new_project ─► transcribe (Whisper, word timestamps) ─► plan_scenes ─► Claude writes a search query per scene
      ─► fetch_assets (Pexels / Pixabay) ─► render (Remotion | HyperFrames | ffmpeg) ─► projects/<name>/output/video.mp4
```

## Styles (`styles/styles.json`)
| Style | Engine | Aspect |
|---|---|---|
| Documentary B-roll | Remotion | 16:9 |
| Cinematic (letterbox, film grade) | Remotion | 16:9 |
| Shorts / Reels (word-highlight captions) | Remotion | 9:16 |
| Podcast Audiogram (waveform) | Remotion | 1:1 |
| Kinetic Typography | HyperFrames | 16:9 / 9:16 |
| Motion-Graphics Explainer | HyperFrames | 16:9 |
| Simple Slideshow (fast) | ffmpeg | 16:9 |

Add a style by adding an entry to `styles/styles.json` (Remotion styles only need a new `remotion` config block).

## One-time setup
1. Free stock API keys: copy `.env.example` to `.env` and fill in `PEXELS_API_KEY` (https://www.pexels.com/api/) and/or `PIXABAY_API_KEY` (https://pixabay.com/api/docs/).
2. Already installed: Python venv (`.venv`, see `requirements.txt`), Remotion (`engines/remotion`, `npm install` done), HyperFrames CLI (via `npx`), ffmpeg, Node 22+.

## Manual commands
```powershell
.venv\Scripts\python.exe tools\styles.py
.venv\Scripts\python.exe tools\new_project.py "D:\audio.mp3" --name my-video --style documentary
.venv\Scripts\python.exe tools\transcribe.py my-video
.venv\Scripts\python.exe tools\plan_scenes.py my-video      # then fill "query" per scene in timeline.json
.venv\Scripts\python.exe tools\fetch_assets.py my-video
.venv\Scripts\python.exe tools\render.py my-video --preview # 10 s preview
.venv\Scripts\python.exe tools\render.py my-video
node engines\remotion\render.mjs projects\my-video --studio # live Remotion Studio editor
```

## Notes for this PC
- Windows **Smart App Control** is on: it blocks unsigned, new DLLs. Hence `python -m pip` (not `pip.exe`), `ctranslate2==4.6.0` pinned, and PyAV replaced by ffmpeg decoding in `tools/transcribe.py`.
- Whisper runs offline on CPU with the best fully cached model (`base` today; `--model auto`). GPU Whisper would need `nvidia-cublas-cu12`/`nvidia-cudnn-cu12` (not installed by choice).
- HuggingFace downloads (only with `--allow-download`) use plain HTTP (`HF_HUB_DISABLE_XET=1`) because the xet backend stalls on this network.
