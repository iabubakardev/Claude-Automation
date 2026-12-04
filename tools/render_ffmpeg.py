"""Fast ffmpeg-only renderer: Ken Burns stills / trimmed clips + crossfades + burned subtitles + audio.

Usage: python tools/render_ffmpeg.py <project> [--no-subs] [--nvenc] [--out output/video.mp4]
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
from pathlib import Path

from common import get_style, project_dir, read_json


def run(cmd: list[str], cwd: Path) -> None:
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-3000:])
        raise SystemExit(f"ffmpeg failed: {' '.join(cmd[:6])} ...")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--no-subs", action="store_true")
    ap.add_argument("--nvenc", action="store_true", help="use NVIDIA h264_nvenc encoder")
    ap.add_argument("--out", default="output/video.mp4")
    a = ap.parse_args()

    pdir = project_dir(a.project)
    tl = read_json(pdir / "timeline.json")
    cfg = get_style(tl["style"]).get("ffmpeg", {"crossfade": 0.5, "zoom": 1.12, "subtitles": True})
    W, H, fps = tl["width"], tl["height"], tl["fps"]
    X = float(cfg.get("crossfade", 0.5))
    zoom = float(cfg.get("zoom", 1.12))
    tmp = pdir / "output" / "tmp"
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir(parents=True)
    enc = ["-c:v", "h264_nvenc", "-preset", "p5", "-cq", "20"] if a.nvenc else ["-c:v", "libx264", "-preset", "medium", "-crf", "19"]

    scenes = tl["scenes"]
    clips = []
    for i, s in enumerate(scenes):
        length = s["end"] - s["start"] + (X if i < len(scenes) - 1 else 0)
        frames = max(1, round(length * fps))
        out = tmp / f"c{i:03}.mp4"
        asset = s.get("asset")
        if not asset or not (pdir / asset).exists():
            src = ["-f", "lavfi", "-i", f"color=c=0x1b1b2f:s={W}x{H}:r={fps}"]
            vf = "format=yuv420p"
        elif s.get("media") == "video":
            src = ["-stream_loop", "-1", "-i", asset]
            vf = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={fps},setsar=1,format=yuv420p"
        else:
            inc = (zoom - 1) / frames
            z = f"min(zoom+{inc:.6f},{zoom})" if i % 2 == 0 else f"if(eq(on,0),{zoom},max(zoom-{inc:.6f},1))"
            src = ["-loop", "1", "-i", asset]
            vf = (f"scale={W * 2}:{H * 2}:force_original_aspect_ratio=increase,crop={W * 2}:{H * 2},"
                  f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps={fps},setsar=1,format=yuv420p")
        run(["ffmpeg", "-y", *src, "-t", f"{length:.3f}", "-vf", vf, "-an", *enc, str(out.relative_to(pdir))], pdir)
        clips.append(out)
        print(f"  clip {i + 1}/{len(scenes)}")

    # Chain crossfades: transition into clip k starts exactly at scene k's start time.
    inputs = sum((["-i", str(c.relative_to(pdir))] for c in clips), [])
    if len(clips) == 1:
        fc, last = "[0:v]null[v]", "[v]"
    else:
        parts, prev = [], "[0:v]"
        for k in range(1, len(clips)):
            label = f"[x{k}]"
            parts.append(f"{prev}[{k}:v]xfade=transition=fade:duration={X}:offset={scenes[k]['start']:.3f}{label}")
            prev = label
        fc, last = ";".join(parts), prev
    subs = cfg.get("subtitles", True) and not a.no_subs and (pdir / "captions.srt").exists()
    if subs:
        style = "FontName=Arial,FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H80000000,BorderStyle=3,Outline=1,Shadow=0,MarginV=40"
        fc += f";{last}subtitles=captions.srt:force_style='{style}'[vs]"
        last = "[vs]"
    out = Path(a.out)
    (pdir / out).parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-y", *inputs, "-i", tl["audio"], "-filter_complex", fc, "-map", last, "-map", f"{len(clips)}:a",
         *enc, "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(out)], pdir)
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"Rendered: {pdir / out}")


if __name__ == "__main__":
    main()
