"""Render a project with its engine (from timeline.json).

Usage: python tools/render.py <project> [--preview] [--engine remotion|ffmpeg|hyperframes]
  --preview  remotion: render only the first 10 s to output/preview.mp4
"""
from __future__ import annotations

import argparse
import subprocess
import sys

from common import ROOT, project_dir, read_json


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--engine")
    ap.add_argument("--preview", action="store_true")
    a, extra = ap.parse_known_args()

    pdir = project_dir(a.project)
    tl = read_json(pdir / "timeline.json")
    engine = a.engine or tl.get("engine", "remotion")
    missing = [s["id"] for s in tl["scenes"] if not s.get("asset") and tl["style"] != "kinetic-typography"]
    if missing and engine != "hyperframes":
        print(f"WARNING: scenes without assets: {missing} (they render as a dark gradient)")

    if engine == "remotion":
        cmd = ["node", str(ROOT / "engines" / "remotion" / "render.mjs"), str(pdir)]
        if a.preview:
            cmd += ["--frames", f"0-{tl['fps'] * 10 - 1}", "--out", str(pdir / "output" / "preview.mp4")]
        sys.exit(subprocess.run(cmd + extra).returncode)
    if engine == "ffmpeg":
        sys.exit(subprocess.run([sys.executable, str(ROOT / "tools" / "render_ffmpeg.py"), str(pdir)] + extra).returncode)
    if engine == "hyperframes":
        hf = pdir / "hyperframes"
        if not (hf / "index.html").exists():
            sys.exit("No HyperFrames composition yet. Author one in <project>/hyperframes (see CLAUDE.md, hyperframes skill).")
        out = pdir / "output" / "video.mp4"
        # The scaffolded package is itself named "hyperframes", so bare `npx hyperframes` fails inside it;
        # its npm scripts call the pinned CLI version.
        sys.exit(subprocess.run(f'npm run render -- -o "{out}"', cwd=hf, shell=True).returncode)
    sys.exit(f"Unknown engine {engine}")


if __name__ == "__main__":
    main()
