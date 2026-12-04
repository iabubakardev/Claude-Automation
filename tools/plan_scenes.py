"""Split the transcript into timed scenes and write a draft timeline.json.

Usage: python tools/plan_scenes.py <project> [--min 3] [--max 7]
Each scene gets start/end/text and an EMPTY "query". Claude then fills in a stock-search
"query" (and optionally "media": video|image, "headline") per scene by reading the text.
Scenes are contiguous: scene[i].end == scene[i+1].start, first starts at 0, last ends at duration.
"""
from __future__ import annotations

import argparse
import re

from common import get_style, project_dir, read_json, write_json

# Shorter cuts for vertical/short-form styles.
DEFAULT_RANGE = {"shorts-captions": (1.8, 3.5), "podcast-audiogram": (9999, 9999)}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--min", type=float)
    ap.add_argument("--max", type=float)
    a = ap.parse_args()

    pdir = project_dir(a.project)
    proj = read_json(pdir / "project.json")
    tr = read_json(pdir / "transcript.json")
    style = get_style(proj["style"])
    lo, hi = DEFAULT_RANGE.get(proj["style"], (3.0, 7.0))
    lo, hi = a.min or lo, a.max or hi
    words = tr["words"]
    duration = proj["duration"]

    scenes: list[dict] = []
    cur: list[dict] = []
    start = 0.0
    for i, w in enumerate(words):
        cur.append(w)
        length = w["end"] - start
        nxt = words[i + 1] if i + 1 < len(words) else None
        pause = (nxt["start"] - w["end"]) if nxt else 99
        sentence_end = bool(re.search(r"[.!?]$", w["text"]))
        clause_end = bool(re.search(r"[,;:]$", w["text"]))
        cut = (
            nxt is None
            or length >= hi
            or (sentence_end and length >= lo * 0.6)  # prefer cutting on sentence boundaries
            or (length >= lo and (pause > 0.5 or clause_end))
        )
        if cut:
            end = duration if nxt is None else round((w["end"] + nxt["start"]) / 2, 3)
            scenes.append({"start": round(start, 3), "end": end, "text": " ".join(x["text"] for x in cur)})
            start, cur = end, []
    if not scenes:
        scenes = [{"start": 0.0, "end": duration, "text": ""}]
    scenes[-1]["end"] = duration
    # Merge a tiny trailing scene into the previous one.
    if len(scenes) > 1 and scenes[-1]["end"] - scenes[-1]["start"] < lo * 0.6:
        last = scenes.pop()
        scenes[-1]["end"] = last["end"]
        scenes[-1]["text"] += " " + last["text"]

    default_media = "image" if proj["engine"] == "ffmpeg" or proj["style"] == "podcast-audiogram" else "video"
    for i, s in enumerate(scenes, 1):
        s.update({"id": i, "query": "", "media": default_media})

    timeline = {
        "name": proj["name"],
        "style": proj["style"],
        "engine": proj["engine"],
        "fps": proj["fps"],
        "width": proj["width"],
        "height": proj["height"],
        "orientation": proj["orientation"],
        "duration": duration,
        "audio": proj["audio"],
        "title": proj.get("title", ""),
        "styleConfig": style.get("remotion", {}),
        "scenes": [{k: s[k] for k in ("id", "start", "end", "text", "query", "media")} for s in scenes],
        "words": words,
    }
    write_json(pdir / "timeline.json", timeline)
    print(f"{len(scenes)} scenes written to timeline.json (range {lo}-{hi}s). Fill in each scene's 'query' next.")
    for s in timeline["scenes"]:
        print(f"  #{s['id']:>3} {s['start']:7.2f}-{s['end']:7.2f}  {s['text'][:90]}")


if __name__ == "__main__":
    main()
