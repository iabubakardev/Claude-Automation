# Setting up Claude Automation on a new PC (Windows)

This repo turns a voiceover into a finished animated video, with Claude Code doing the work.
The repo holds the tools, styles and Claude skills. The big installs (about 3 GB) you install yourself with the steps below.

## 1. Install these programs first
| Program | Notes |
|---|---|
| **Git for Windows** | Includes Git Bash. Several steps run in Git Bash. |
| **Python 3.11** | Tick "Add to PATH". |
| **Node.js 22+** | Through nvm-windows (`nvm install 22`, then `nvm use 22`) or the installer. |
| **ffmpeg 7+** | Must be on PATH. Check with `ffmpeg -version`. |
| **Google Chrome** | Used to render frames. Must be at `C:\Program Files\Google\Chrome\Application\chrome.exe`. |
| **Claude Code** | The VS Code extension or the CLI. Sign in with your own Claude account. |

An NVIDIA GPU is optional: encoding can use it, and everything else runs on the CPU.

## 2. Get the repo
Clone it into **`D:\Automation\Claude Automation`**. A few scripts and docs use that exact path, so the same folder saves trouble.

```powershell
git clone <repo-url> "D:\Automation\Claude Automation"
cd "D:\Automation\Claude Automation"
```

## 3. Python environment
```powershell
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
```
Always use `python -m pip`, not `pip.exe`.

On a PC without an NVIDIA GPU, delete the two `nvidia-*` lines from `requirements.txt` before installing.

Then download the speech-to-text model once (about 150 MB). Run this with any project that has an audio file:
`.venv\Scripts\python.exe tools\transcribe.py <project> --model base --allow-download`
Or ask Claude to do it the first time you make a video.

## 4. Remotion (stock-footage styles)
```powershell
cd engines\remotion
npm install
cd ..\..
```

## 5. Opuscar film library (the 3D cartoon and paper-collage styles use it)
Run this in **Git Bash**, from the repo folder:
```bash
git clone https://github.com/lemomo-ai/lemo-opuscar.git engines/opuscar
cd engines/opuscar
git checkout 8ca0dd805e214bcc1d30714cd5b9d21cc02a454b   # the version this repo was built with
sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice music
```
This installs the library's own Python environment, the Kokoro offline voice (about 340 MB) and the piano samples (about 220 MB).

If it fails while downloading "Chrome Headless Shell", that is fine. Renders use your installed Chrome through:
`export PLAYWRIGHT_CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe"`

## 6. The two custom styles
Copy them to your home folder, where the Opuscar library looks for them:
```bash
mkdir -p ~/lemo-my-styles && cp -r my-styles/* ~/lemo-my-styles/
```
- **What-If Toon 3D:** soft 3D cartoon with glossy black ball-head characters.
- **Paper Collage:** editorial cut-paper look.

The demo videos (`test.mp4`) are not in the repo.

## 7. Claude skills
Only this repo's own `make-video` skill is included. Install the official ones from GitHub, in the repo folder:
```powershell
npx skills add remotion-dev/skills
npx skills add heygen-com/hyperframes
```
When asked, choose **Claude Code** and **this project**, not global.
The Remotion skills are pinned in `skills-lock.json`. The HyperFrames set brings `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `remotion-to-hyperframes`, `slideshow` and `style-sampling`.
Afterwards, check that `.claude/skills/` has these folders.

## 8. Your own API keys (free)
Stock-footage styles need these:
```powershell
copy .env.example .env
```
Then fill in your own `PEXELS_API_KEY` (https://www.pexels.com/api/) and `PIXABAY_API_KEY` (https://pixabay.com/api/docs/).
Never commit `.env`; `.gitignore` already blocks it.

## 9. Reference video (optional)
`reference/refrence.mp4` is the example the 3D cartoon style was based on, and it is not in the repo. If you want it, get the file separately and put it in `reference/`. The style itself is fully described in `reference/REFERENCE-STYLE.md` and `my-styles/whatif-toon/STYLE.md`.

## 10. Check it works
Open the folder in Claude Code and say:

> Make a video from `D:\voice\test.mp3`

Claude asks for the voice, then the style, then the shape, and does the rest. Finished videos go to `projects/<name>/output/`.

## Windows notes
- If **Smart App Control** is on, it can block new unsigned DLLs. That is why the setup pins `ctranslate2==4.6.0` and uses `python -m pip`.
- If something is blocked, tell Claude the exact error. Don't turn off security features.
- Folder paths contain a space, so always quote them.
