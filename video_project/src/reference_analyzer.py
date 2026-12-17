"""Extract fixed-interval frames and candidate cut timings from a reference video."""
import argparse
import os
import re
import subprocess
from pathlib import Path

from pipeline import ffmpeg, probe, save


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--output", type=Path, default=Path("reference_analysis"))
    args = parser.parse_args()
    media = probe(args.reference)
    frames = args.output / "frames"
    frames.mkdir(parents=True, exist_ok=True)
    # Each sample targets the midpoint of a five-second bin.
    ffmpeg("-i", args.reference, "-vf", "fps=1/5,scale=256:144,tile=4x12",
           "-an", "-q:v", "3", frames / "sheet_%02d.jpg")
    result = subprocess.run([
        os.getenv("TOON_FFMPEG", "ffmpeg"), "-hide_banner", "-nostats", "-i", str(args.reference),
        "-an", "-vf", "scale=320:-2,select='gt(scene,0.30)',showinfo", "-f", "null", "-",
    ], capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)
    duration = float(media["format"]["duration"])
    cuts = [float(value) for value in re.findall(r"pts_time:(\d+(?:\.\d+)?)", result.stderr)]
    boundaries = [0, *cuts, duration]
    save(args.output / "reference_scene_analysis.json", {
        "source": args.reference.name, "duration": duration, "streams": media["streams"],
        "sample_spacing_seconds": 5, "candidate_threshold": .30,
        "candidate_shots": [{"start": begin, "end": end, "duration": round(end - begin, 3)}
                            for begin, end in zip(boundaries, boundaries[1:])],
        "method": "Pixel-change candidates include false positives and can miss subtle cuts."
    })


if __name__ == "__main__":
    main()
