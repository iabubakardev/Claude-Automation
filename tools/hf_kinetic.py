"""Generate a kinetic-typography HyperFrames composition from timeline.json.

Usage:
  python tools/hf_kinetic.py <project> [--palette "#0B0F1A,#F72585,#FFD166"] [--bgs "#0B0F1A,#14213D,#1A1A2E"]
                                       [--emphasis "word1,word2,..."]
Requires <project>/hyperframes/ (npx hyperframes init ...). Overwrites hyperframes/index.html.
- Every phrase is a timed clip at its exact spoken time; each word pops in at its own word timestamp.
- Emphasis words (chosen by Claude from the transcript) get the accent colour and a bigger size.
- Background colour changes per sentence. Portrait text stays inside the TikTok/Reels/Shorts safe zone.
- Frame 0 already shows the first phrase (it is the thumbnail).
Also provides phrases(), reused by illustrate.py for captions.
"""
from __future__ import annotations

import argparse
import html
import re
import shutil

from common import project_dir, read_json


def norm(t: str) -> str:
    return re.sub(r"[^\w]", "", t).lower()


def phrases(words: list[dict], max_words: int, hard_cap: int | None = None) -> list[tuple[list[dict], bool]]:
    """Group words into (words, ends_sentence) phrases that stay on screen long enough to read."""
    out, cur = [], []
    for w in words:
        if cur and w["start"] - cur[-1]["end"] > 0.6:
            out.append((cur, False))
            cur = []
        cur.append(w)
        span = w["end"] - cur[0]["start"]
        if re.search(r"[.!?]$", w["text"]) and (span >= 0.8 or len(cur) >= 3):
            out.append((cur, True))
            cur = []
        elif (len(cur) >= max_words or re.search(r"[,;:]$", w["text"])) and span >= 1.1:
            out.append((cur, False))
            cur = []
        elif len(cur) >= (hard_cap or max_words + 3):  # hard cap so text still fits
            out.append((cur, False))
            cur = []
    if cur:
        out.append((cur, True))
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--palette", default="#0B0F1A,#F72585,#FFD166", help="base bg, accent, accent2")
    ap.add_argument("--bgs", default="", help="background colours cycled per sentence")
    ap.add_argument("--emphasis", default="", help="comma-separated words to emphasise")
    a = ap.parse_args()

    pdir = project_dir(a.project)
    tl = read_json(pdir / "timeline.json")
    hf = pdir / "hyperframes"
    if not hf.exists():
        raise SystemExit("Run `npx hyperframes init hyperframes ...` inside the project first.")
    shutil.copy2(pdir / tl["audio"], hf / tl["audio"])
    bg, accent, accent2 = a.palette.split(",")
    bgs = a.bgs.split(",") if a.bgs else [bg, "#14213D", "#1B1035"]
    emphasis = {norm(x) for x in a.emphasis.split(",") if x.strip()}
    W, H, D = tl["width"], tl["height"], tl["duration"]
    portrait = H > W
    groups = phrases(tl["words"], 5 if portrait else 7)

    # Text box: portrait = platform safe zone; landscape = 90% action-safe.
    if portrait:
        box = dict(left=130, top=300, width=630, height=930)
    else:
        box = dict(left=int(W * 0.08), top=int(H * 0.1), width=int(W * 0.84), height=int(H * 0.8))
    max_font = 140 if portrait else 130

    clips, anims = [], []
    sentence = 0
    for gi, (g, ends) in enumerate(groups):
        start = 0.0 if gi == 0 else g[0]["start"]
        end = groups[gi + 1][0][0]["start"] if gi + 1 < len(groups) else D
        dur = max(0.3, end - start)
        # Fit the widest word on one line (Montserrat 900 uppercase ~0.74em per char; emphasis words are 1.15x).
        widest = max(len(norm(w["text"])) * (1.15 if norm(w["text"]) in emphasis else 1.0) for w in g)
        font = int(min(max_font, box["width"] / (0.74 * max(widest, 4))))
        spans = []
        for wi, w in enumerate(g):
            em = norm(w["text"]) in emphasis
            cls = "w em" if em else "w"
            if em and wi % 2:
                cls += " em2"
            spans.append(f'<span id="p{gi}w{wi}" class="{cls}">{html.escape(w["text"])}</span>')
            t = max(0.0, w["start"] - 0.04)
            if gi == 0:
                continue  # first phrase fully on screen at frame 0 (it is the thumbnail)
            if em:
                anims.append(f'tl.from("#p{gi}w{wi}", {{opacity: 0, scale: 1.35, duration: 0.3, ease: "expo.out"}}, {t:.3f});')
            else:
                anims.append(f'tl.from("#p{gi}w{wi}", {{opacity: 0, y: 50, duration: 0.22, ease: "back.out(2)"}}, {t:.3f});')
        clips.append(
            f'<div id="p{gi}" class="clip phrase" style="background:{bgs[sentence % len(bgs)]}" '
            f'data-start="{start:.3f}" data-duration="{dur:.3f}" data-track-index="1">'
            f'<div class="line" style="font-size:{font}px">{" ".join(spans)}</div></div>'
        )
        if gi + 1 < len(groups):
            anims.append(f'tl.to("#p{gi} .line", {{opacity: 0, y: -30, duration: 0.15, ease: "power2.in"}}, {start + dur - 0.15:.3f});')
        if ends:
            sentence += 1

    doc = f"""<!doctype html>
<html lang="en" data-resolution="{'portrait' if portrait else 'landscape'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {W}px; height: {H}px; overflow: hidden; background: {bg}; }}
      body {{ font-family: "Montserrat", sans-serif; }}
      .clip {{ position: absolute; inset: 0; }}
      .line {{ position: absolute; left: {box['left']}px; top: {box['top']}px; width: {box['width']}px; height: {box['height']}px;
              display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 0.08em 0.24em;
              font-weight: 900; line-height: 1.08; color: #fff; text-align: center; text-transform: uppercase; }}
      .w {{ display: inline-block; }}
      .em {{ color: {accent}; font-size: 1.15em; }}
      .em2 {{ color: {accent2}; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-width="{W}" data-height="{H}">
{chr(10).join('      ' + c for c in clips)}
      <audio id="voice" src="{tl['audio']}" data-start="0" data-duration="{D}" data-track-index="2" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join('      ' + x for x in anims)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
"""
    (hf / "index.html").write_text(doc, encoding="utf-8")
    print(f"Wrote {hf / 'index.html'}: {len(groups)} phrases, {sentence} sentences, {len(tl['words'])} timed words, "
          f"{len(emphasis)} emphasis words")


if __name__ == "__main__":
    main()
