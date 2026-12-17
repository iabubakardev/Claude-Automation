# Narration-led 3D animation

The pipeline takes an original recording, a script, word timings, and an asset library. It creates a shot plan, passes individual requests to a renderer, validates each clip and assembles a 1920 × 1080, 25 fps H.264/AAC MP4. Dialogue always comes from the supplied recording. The [reference analysis](../reference_analysis/visual_style_bible.md) documents the look and editing choices observed across the French reference.

## Run a production

Use Python 3.11 or newer and FFmpeg with FFprobe. On this workstation the Shutter Encoder install provides both executables. The bundled procedural provider also needs Node, the existing Opuscar dependencies, and Chrome. The commands below run from the workspace root in PowerShell.

```powershell
$env:TOON_FFMPEG = 'C:/Program Files/Shutter Encoder/Library/ffmpeg.exe'
$env:TOON_FFPROBE = 'C:/Program Files/Shutter Encoder/Library/ffprobe.exe'
$env:PLAYWRIGHT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$py = '.venv/Scripts/python.exe'
$cli = 'video_project/src/pipeline.py'
$project = 'video_project'

& $py $cli transcribe --audio "$project/input/narration.mp3" --output "$project/input/timed.json"
& $py $cli --project $project analyze --audio "$project/input/narration.mp3" --script "$project/input/script.txt" --transcript "$project/input/timed.json"
& $py $cli --project $project plan --beats "$project/input/beats.json" --library "$project/input/library.json" --style reference_analysis/visual_style_bible.md
& $py $cli --project $project generate --provider "$project/input/provider.json"
& $py $cli --project $project review
& $py $cli --project $project render --evidence "$project/input/review.json"
```

Use one sentence per script line and blank lines between paragraphs. The audio can use any format FFmpeg decodes. The transcriber estimates word timestamps using the repo's Whisper installation. Review the timings or import forced-alignment output using the same JSON shape with a `language` string and a `words` array of `text`, `start`, and `end`. The analysis stops on a script/transcript disagreement. Resolve digit spellings, omissions or other transcription errors in the timed transcript after checking the recording. Each cut begins on the first output frame at or after its spoken cue. The visual track covers the narration through its last audio sample, rounded to a whole video frame.

Use the pilot project under `projects/reference-animation-pilot/input/` as a working example of `library.json`, `beats.json`, and `provider.json`. Each beat references a sentence and an inclusive word range. Use separate beats for successive actions, inserts, or reveals within the same sentence. Define recurring characters, sets and props once and list their reference files relative to the project directory. Optional sound effects use project-relative assets, offsets measured from the shot start, and linear gain. The render command accepts `--music` for a quiet background track.

## Providers and review

Provider configs use JSON argument arrays, executed directly. Image and video adapters receive an absolute `{request}` JSON path and write to `{output}`. The video adapter also receives `{keyframe}` when its command includes that argument. The request contains original narration context, shot timing, camera and animation direction, and permanent asset references. To automate drafting, configure a `direction` command using `{request}` and `{output}`, then use `direct --library … --style … --provider … --output …` in place of `plan`. Review the draft before generating clips. The repository has no connected text-to-video service.

The local provider renders actual 3D animation using the workspace's original SPEED rigs. Its `local_shot` field names a supported set and action in the existing renderer. Character and prop records specify the renderer's rig codes. The image and video stages use the same rigs, lighting and scene direction. For a new setting, cast member, or action beyond the existing kit, extend the renderer or connect a compatible provider.

The initial `review` command writes technical checks and the hashes needed for editorial review. Inspect the entire clip against its shot request, then record a per-scene object in `review.json` with the exact `plan_sha256` and `clip_sha256` from the report, plus a boolean for each of `cast`, `identity`, `action`, `props`, `location`, `camera`, `spoken_coverage`, `continuity`, and `artifacts`. For a failed check, fix or replace the shot and review the new version. Assembly independently rechecks every clip and rejects stale approvals. Watch the assembled output to verify the spoken cues, graphic values, movement and mix.

Pass `generate --scene SC0004` to regenerate one scene. The generated keyframe, scene clip, original direction request, validation report and final render are stored under the project directory.

To analyze a new reference, run `python video_project/src/reference_analyzer.py <reference.mp4> --output <analysis-directory>`. It samples the full duration and writes candidate cut timings. Use those artifacts and the source itself to document staging, characters, sets and editing.
