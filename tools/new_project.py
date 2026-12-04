"""Create a video project.

Usage:
  # with the user's own recording
  python tools/new_project.py --audio <file> --name my-video --style documentary [--aspect 9:16] [--title "..."]
  # AI voice: no audio yet (tools/voice.py speak fills it in from script.txt)
  python tools/new_project.py --name my-video --style illustrated-whiteboard --aspect 9:16 --voice kokoro:am_michael
  # a Lemo-Opuscar film style (engines/opuscar, 99 styles)
  python tools/new_project.py --name my-video --opuscar watercolor --aspect 16:9 --voice edge:en-US-AndrewMultilingualNeural
"""
from __future__ import annotations

import argparse
import re
import shutil
from pathlib import Path

from common import PROJECTS, ROOT, get_style, load_styles, probe_duration, write_json

OPUSCAR = ROOT / "engines" / "opuscar"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("audio_pos", nargs="?", help=argparse.SUPPRESS)  # old form: audio as first argument
    ap.add_argument("--audio", help="the user's own recording (omit for an AI voice)")
    ap.add_argument("--name", required=True)
    ap.add_argument("--style", help="a style id from styles/styles.json")
    ap.add_argument("--opuscar", help="a Lemo-Opuscar style folder name (engines/opuscar/styles/<slug>)")
    ap.add_argument("--aspect", help="16:9 | 9:16 | 1:1 | 4:5 (default: the style's)")
    ap.add_argument("--engine", help="override: remotion | hyperframes | ffmpeg")
    ap.add_argument("--voice", help="own | kokoro:<voice> | edge:<voice>")
    ap.add_argument("--title", default="")
    ap.add_argument("--fps", type=int, default=30)
    a = ap.parse_args()
    audio_in = a.audio or a.audio_pos

    aspects = load_styles()["aspects"]
    if a.opuscar:
        if not (OPUSCAR / "styles" / a.opuscar / "STYLE.md").exists():
            raise SystemExit(f"Unknown Opuscar style '{a.opuscar}'. Folder names: engines/opuscar/styles/README.md")
        style_id, engine, default_aspect = f"opuscar:{a.opuscar}", "opuscar", "16:9"
    else:
        if not a.style:
            raise SystemExit("Give --style <id> or --opuscar <slug>.")
        style = get_style(a.style)
        style_id, engine, default_aspect = style["id"], a.engine or style["engine"], style["aspect"].split(" ")[0]
    aspect = a.aspect or default_aspect
    if aspect not in aspects:
        raise SystemExit(f"Unknown aspect {aspect}; use one of {list(aspects)}")
    dims = aspects[aspect]

    name = re.sub(r"[^a-zA-Z0-9_-]+", "-", a.name).strip("-").lower()
    pdir = PROJECTS / name
    if pdir.exists():
        raise SystemExit(f"Project already exists: {pdir}")
    (pdir / "assets").mkdir(parents=True)
    (pdir / "output").mkdir()

    audio_name, duration = None, 0.0
    if audio_in:
        src = shutil.copy2(audio_in, pdir / ("audio" + Path(audio_in).suffix.lower()))
        audio_name = Path(src).name
        duration = probe_duration(pdir / audio_name)

    voice = {"source": "own"} if audio_in else None
    if a.voice and a.voice != "own":
        src_name, _, vname = a.voice.partition(":")
        voice = {"source": src_name, "name": vname}

    project = {
        "name": name, "title": a.title, "style": style_id, "engine": engine,
        "opuscar_style": a.opuscar, "aspect": aspect, "width": dims["width"], "height": dims["height"],
        "orientation": dims["orientation"], "fps": a.fps if engine != "opuscar" else 24,
        "audio": audio_name, "duration": round(duration, 3), "voice": voice,
    }
    write_json(pdir / "project.json", project)
    print(f"Created {pdir}")
    print(f"  style={style_id} engine={engine} {dims['width']}x{dims['height']}"
          + (f" duration={duration:.1f}s" if audio_in else " (no audio yet: write script.txt, then tools/voice.py speak)"))


if __name__ == "__main__":
    main()
