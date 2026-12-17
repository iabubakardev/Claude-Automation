"""Build an illustrated explainer (everything drawn in code) as a HyperFrames composition.

Usage:
  python tools/illustrate.py <project> [--theme whiteboard|flat|neon] [--no-captions]

Input:  projects/<slug>/visuals.json  (written by Claude from transcript.json)
Output: projects/<slug>/hyperframes/index.html  (+ fonts copied into hyperframes/assets/fonts)

visuals.json
{
  "theme": "whiteboard",
  "scenes": [
    { "start": 0.0, "cam": "zoom-in",            # zoom-in | zoom-out | pan-left | pan-right | none
      "items": [
        { "actor": "person", "x": 380, "y": 900, "scale": 1.2, "at": "understand",   # word cue / seconds / "+1.5"
          "pose": "think", "mood": "happy", "hair": "short", "color": "c1",
          "anim": "draw",                     # draw | pop | fade | grow | slide-left | slide-right | slide-up | none
          "dur": 1.0, "flip": false, "rot": 0,
          "talk": ["comes", "mess"],          # mouth flaps between two cues
          "move": [{"at": "late", "x": 600, "y": 900, "dur": 0.8}],
          "loop": "bob",                      # bob | float | pulse | shake | spin
          "out": {"at": "that's", "anim": "fade"} },
        ...
      ] }
  ]
}
Optional top-level keys: "transition": "cut" (default: short fade to the paper) | "crossfade" (scenes overlap and
dissolve with a small camera push), "lead": seconds a word-cued item starts before its word (default 0.08),
"breathe": true (people idle-breathe), "vignette": true (soft paper vignette).
Stage = 1000 x 1000 units, (0,0) top-left; item x,y = actor's bottom-centre. Scenes end where the next starts.
In 9:16 the visible area is roughly x -87..1087, y -300..1040; keep text inside x 40..760 below y 650
(TikTok's right-hand button rail) and below y ~60 at the top.
Word cues: "word" = first occurrence of that word at/after the scene start ("2006" is the spoken word), "word#2" = second, JSON numbers = seconds,
"+1.2" = seconds after the scene start. Actor kwargs (text, pose, mood, ...) are passed straight to the actor.
"""
from __future__ import annotations

import argparse
import html
import re
import shutil
from pathlib import Path

from common import project_dir, read_json
from illus_actors import DRAW_TIME, render_actor

WIN_FONTS = Path("C:/Windows/Fonts")

THEMES = {
    "whiteboard": {
        "bg": ["#FBFBF7"], "ink": "#1E1E22", "sw": 5, "accent": "#E63946", "accent2": "#1F6FEB",
        "fills": {"skin": "#FFFFFF", "hair": "#1E1E22", "shirt": "#FFFFFF", "paper": "#FFFFFF", "a": "#FFB4B4",
                  "b": "#BFD7FF", "c": "#FFE58A", "dark": "#1E1E22", "w": "#FFFFFF", "coat": "#FFFFFF", "soft": "#EEF3FA"},
        "people": {"c1": "#BFD7FF", "c2": "#FFC9C9", "c3": "#C8F0CF", "c4": "#FFE9A8"},
        "font": "Permanent Marker", "font_file": "PermanentMarker-Regular.ttf", "cap_font": "Permanent Marker",
        "entry": "draw", "exit": "fade",
    },
    "flat": {
        "bg": ["#FFF3E0", "#E7F3FF", "#FDEBEF", "#EAF7EE", "#F2EDFF"], "ink": "#2B2D42", "sw": 3.5,
        "accent": "#FF5D73", "accent2": "#3A86FF",
        "fills": {"skin": "#F6C8A6", "hair": "#3B2A26", "shirt": "#3A86FF", "paper": "#FFFFFF", "a": "#FF5D73",
                  "b": "#3A86FF", "c": "#FFC93C", "dark": "#2B2D42", "w": "#FFFFFF", "coat": "#FFFFFF", "soft": "#CDE7F0"},
        "people": {"c1": "#3A86FF", "c2": "#FF5D73", "c3": "#2EC4B6", "c4": "#FFC93C"},
        "font": "Poppins", "font_file": None, "cap_font": "Poppins",
        "entry": "pop", "exit": "slide",
    },
    "neon": {
        "bg": ["#070B14"], "ink": "#35F2FF", "sw": 4, "accent": "#FF2EC4", "accent2": "#A6FF00",
        "fills": {"skin": "rgba(53,242,255,0.06)", "hair": "rgba(255,46,196,0.25)", "shirt": "rgba(53,242,255,0.10)",
                  "paper": "rgba(255,255,255,0.05)", "a": "rgba(255,46,196,0.30)", "b": "rgba(53,242,255,0.25)",
                  "c": "rgba(255,192,46,0.35)", "dark": "#35F2FF", "w": "rgba(255,255,255,0.04)",
                  "coat": "rgba(255,255,255,0.06)", "soft": "rgba(53,242,255,0.10)"},
        "people": {"c1": "#35F2FF", "c2": "#FF2EC4", "c3": "#A6FF00", "c4": "#FFC02E"},
        "font": "Outfit", "font_file": None, "cap_font": "Outfit",
        "entry": "draw", "exit": "fade",
    },
}

LAYOUT = {  # stage scale, origin y (px), caption top (px)
    "portrait": (0.92, 280, 1235),
    "landscape": (0.86, 40, 918),
    "square": (0.78, 36, 840),
    "tall": (0.9, 50, 1130),  # 4:5 (1080x1350)
}


def norm(t: str) -> str:
    return re.sub(r"[^\w']", "", t).lower()


class Cues:
    def __init__(self, words, lead=0.08):
        self.words = words
        self.lead = lead

    def resolve(self, spec, s_start, s_end, default):
        if spec is None:
            return default
        if isinstance(spec, (int, float)):
            return float(spec)
        spec = str(spec).strip()
        if spec.startswith("+"):
            return s_start + float(spec[1:])
        word, _, nth = spec.partition("#")
        nth = int(nth or 1)
        target = norm(word)
        seen = 0
        for w in self.words:
            if w["start"] < s_start - 0.35:
                continue
            if norm(w["text"]).startswith(target):
                seen += 1
                if seen == nth:
                    return max(s_start, w["start"] - self.lead)
        print(f"  ! cue '{spec}' not found after {s_start:.1f}s; using scene start")
        return default


def theme_css(th: dict, name: str) -> str:
    f = th["fills"]
    css = [f".k{{stroke:{th['ink']};stroke-width:{th['sw']};stroke-linecap:round;stroke-linejoin:round;fill:none;}}",
           f".k.limb{{stroke-width:{th['sw'] * 1.35}}} .k.thin{{stroke-width:{th['sw'] * 0.6}}} .k.fat{{stroke-width:{th['sw'] * 1.8}}}",
           f".fi{{fill:{th['ink']}}}",
           f".acc-stroke{{stroke:{th['accent']} !important}} .acc2-stroke{{stroke:{th['accent2']} !important}}"]
    for k, v in f.items():
        css.append(f".f-{k}{{fill:{v}}}")
    for c, v in th["people"].items():
        if name == "neon":
            css.append(f".{c} .k{{stroke:{v}}} .{c} .fi{{fill:{v}}}")
        else:
            css.append(f".{c} .f-shirt{{fill:{v}}}")
    css.append(f".tx{{fill:{th['ink']};font-family:'{th['font']}',sans-serif;font-weight:700}}")
    css.append(f".tx.acc{{fill:{th['accent']}}} .tx.acc2{{fill:{th['accent2']}}}")
    if name == "neon":
        css.append(".tx{fill:#EAFBFF}")
    return "\n      ".join(css)


def has_fills(body: str) -> bool:
    # fills outside the hidden talking mouth
    return bool(re.search(r'class="[^"]*\bf-[a-z]+|class="fi"', body.split('class="m-open"')[0]))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--theme")
    ap.add_argument("--no-captions", action="store_true")
    a = ap.parse_args()

    pdir = project_dir(a.project)
    tl = read_json(pdir / "timeline.json")
    vis = read_json(pdir / "visuals.json")
    theme_name = a.theme or vis.get("theme", "whiteboard")
    th = THEMES[theme_name]
    hf = pdir / "hyperframes"
    if not hf.exists():
        raise SystemExit("Run `npx hyperframes init hyperframes ...` inside the project first.")
    shutil.copy2(pdir / tl["audio"], hf / tl["audio"])
    font_face = ""
    if th["font_file"] and (WIN_FONTS / th["font_file"]).exists():
        (hf / "assets" / "fonts").mkdir(parents=True, exist_ok=True)
        shutil.copy2(WIN_FONTS / th["font_file"], hf / "assets" / "fonts" / th["font_file"])
        font_face = (f"@font-face {{ font-family: '{th['font']}'; src: url('assets/fonts/{th['font_file']}'); "
                     f"font-weight: 100 900; }}")

    W, H, D = tl["width"], tl["height"], tl["duration"]
    orient = "portrait" if H > W * 1.5 else "tall" if H > W else "square" if H == W else "landscape"
    ss, oy, cap_top = LAYOUT[orient]
    ox = (W - 1000 * ss) / 2
    clip = (-ox / ss, -oy / ss, W / ss, cap_top / ss)  # x, y, w, h in stage units: whole frame above captions
    cues = Cues(tl["words"], float(vis.get("lead", 0.08)))
    xfade = vis.get("transition") == "crossfade"
    XF = 0.6  # crossfade overlap (s)
    scenes = sorted(vis["scenes"], key=lambda s: s["start"])

    clips_html, anims = [], []
    for si, sc in enumerate(scenes):
        s0 = float(sc["start"])
        s1 = float(scenes[si + 1]["start"]) if si + 1 < len(scenes) else D
        dur = s1 - s0
        bg = th["bg"][si % len(th["bg"])]
        items_svg = []
        for ii, it in enumerate(sc.get("items", [])):
            iid = it.get("id") or f"s{si}i{ii}"
            actor = it["actor"]
            kw = {k: v for k, v in it.items() if k not in {
                "actor", "id", "x", "y", "scale", "rot", "flip", "at", "anim", "dur", "out", "move", "talk", "loop", "color"}}
            if actor != "person" and "color" in it:  # label/tag/book colours; for people it is the shirt class below
                kw["color"] = it["color"]
            body = render_actor(actor, **kw)
            if it.get("flip"):
                body = f'<g transform="scale(-1,1)">{body}</g>'
            x, y, sc_ = it.get("x", 500), it.get("y", 900), it.get("scale", 1)
            rot = it.get("rot", 0)
            color = it.get("color", "c1")
            items_svg.append(f'<g transform="translate({x},{y}) rotate({rot}) scale({sc_})">'
                             f'<g id="{iid}" class="it {color}">{body}</g></g>')

            t = cues.resolve(it.get("at"), s0, s1, s0)
            # the origin must be in BOTH from- and to-vars: if only the to-vars set it, GSAP's smoothOrigin keeps a
            # permanent offset (the item's bbox corner) on SVG elements that start at scale 0
            org = 'transformOrigin: "50% 100%"'
            t = min(max(t, s0), s1 - 0.2)
            anim = it.get("anim") or ("none" if t <= 0.01 and si == 0 else th["entry"])
            if actor in ("label", "tag", "speech", "thought") and anim == "draw" and theme_name == "flat":
                anim = "pop"
            if anim == "draw" and 'class="k' not in body:
                anim = "fade"
            d = float(it.get("dur", DRAW_TIME.get(actor, 0.7)))
            sel = f"#{iid}"
            if anim == "draw":
                anims.append(f'tl.fromTo("{sel} .k", {{strokeDashoffset: 1, strokeDasharray: 1}}, {{strokeDashoffset: 0, '
                             f'duration: {d * 0.55:.2f}, stagger: {{amount: {d * 0.45:.2f}}}, ease: "power1.inOut"}}, {t:.3f});')
                if has_fills(body):
                    anims.append(f'tl.fromTo("{sel} [class*=\' f-\']:not(.m-open *), {sel} .fi", {{fillOpacity: 0}}, '
                                 f'{{fillOpacity: 1, duration: 0.3}}, {t + d * 0.55:.3f});')
                if "<text" in body:
                    anims.append(f'tl.fromTo("{sel} text", {{opacity: 0, y: 12}}, {{opacity: 1, y: 0, duration: 0.3, '
                                 f'stagger: 0.08}}, {t + d * 0.3:.3f});')
            elif anim == "pop":
                anims.append(f'tl.fromTo("{sel}", {{scale: 0, opacity: 0, {org}}}, {{scale: 1, opacity: 1, duration: 0.45, '
                             f'ease: "back.out(1.8)", {org}}}, {t:.3f});')
            elif anim == "fade":
                anims.append(f'tl.fromTo("{sel}", {{opacity: 0}}, {{opacity: 1, duration: 0.4}}, {t:.3f});')
            elif anim == "grow":
                anims.append(f'tl.fromTo("{sel}", {{scaleY: 0, {org}}}, {{scaleY: 1, duration: {d:.2f}, ease: "power2.out", '
                             f'{org}}}, {t:.3f});')
            elif anim.startswith("slide"):
                dx = {"slide-left": 260, "slide-right": -260}.get(anim, 0)
                dy = 220 if anim == "slide-up" else 0
                anims.append(f'tl.fromTo("{sel}", {{x: {dx / sc_:.0f}, y: {dy / sc_:.0f}, opacity: 0}}, {{x: 0, y: 0, opacity: 1, '
                             f'duration: 0.5, ease: "power3.out"}}, {t:.3f});')
            entry_end = t + (d if anim == "draw" else 0.45)

            if it.get("talk") and "m-open" in body:
                t0 = cues.resolve(it["talk"][0], s0, s1, t)
                t1 = cues.resolve(it["talk"][1], s0, s1, s1) + 0.3
                n = max(1, int((t1 - t0) / 0.32))
                anims.append(f'tl.to("{sel} .m-open", {{opacity: 1, duration: 0.16, repeat: {n * 2 - 1}, yoyo: true, '
                             f'ease: "steps(1)"}}, {t0:.3f});')
            for mv in it.get("move", []):
                mt = cues.resolve(mv.get("at"), s0, s1, entry_end)
                dx = (mv.get("x", x) - x) / sc_
                dy = (mv.get("y", y) - y) / sc_
                anims.append(f'tl.to("{sel}", {{x: {dx:.1f}, y: {dy:.1f}, duration: {mv.get("dur", 0.8)}, '
                             f'ease: "power2.inOut"}}, {mt:.3f});')
            loop = it.get("loop")
            if vis.get("breathe") and actor == "person" and not loop:
                lt = entry_end + 0.05
                span = s1 - lt - 0.2
                if span > 2.0:
                    reps = max(2, int(span / 1.6))
                    reps -= reps % 2
                    anims.append(f'tl.fromTo("{sel}", {{scaleY: 1, {org}}}, {{scaleY: 1.018, duration: 1.6, repeat: {reps - 1}, '
                                 f'yoyo: true, ease: "sine.inOut", {org}}}, {lt:.3f});')
            if loop:
                lt = entry_end + 0.05
                span = max(0.0, s1 - lt - 0.3)
                if span > 0.6:
                    per = {"bob": 0.55, "float": 1.1, "pulse": 0.5, "shake": 0.08, "spin": span}[loop]
                    reps = max(1, int(span / per))
                    reps -= reps % 2  # even -> ends at rest
                    if loop == "spin":
                        anims.append(f'tl.to("{sel}", {{rotation: 360, duration: {span:.2f}, ease: "none", '
                                     f'transformOrigin: "50% 50%"}}, {lt:.3f});')
                    elif reps > 0:
                        prop = {"bob": "y: -10", "float": "y: -18", "pulse": "scale: 1.07",
                                "shake": "rotation: 4"}[loop]
                        extra = f', {org}' if loop in ("pulse", "shake") else ""
                        reps = min(reps, 12) if loop == "shake" else reps
                        anims.append(f'tl.to("{sel}", {{{prop}, duration: {per}, repeat: {reps - 1}, yoyo: true, '
                                     f'ease: "sine.inOut"{extra}}}, {lt:.3f});')
            if it.get("out"):
                o = it["out"]
                ot = cues.resolve(o.get("at"), s0, s1, s1 - 0.3)
                if o.get("anim") == "pop":
                    anims.append(f'tl.to("{sel}", {{scale: 0, opacity: 0, duration: 0.3, ease: "back.in(1.6)", '
                                 f'{org}}}, {ot:.3f});')
                else:
                    anims.append(f'tl.to("{sel}", {{opacity: 0, duration: 0.3}}, {ot:.3f});')

        # camera drift + scene exit
        cam = sc.get("cam", "zoom-in")
        cam_props = {"zoom-in": ("scale: 1", "scale: 1.06"), "zoom-out": ("scale: 1.07", "scale: 1"),
                     "pan-left": ("x: 25", "x: -25"), "pan-right": ("x: -25", "x: 25")}.get(cam)
        if cam_props:
            anims.append(f'tl.fromTo("#cam{si}", {{{cam_props[0]}}}, {{{cam_props[1]}, duration: {dur:.2f}, ease: "none", '
                         f'transformOrigin: "50% 50%"}}, {s0:.3f});')
        if si + 1 < len(scenes) and xfade:
            anims.append(f'tl.to("#stage{si}", {{opacity: 0, x: -36, duration: {XF:.2f}, ease: "power2.inOut"}}, {s1 - 0.1:.3f});')
            anims.append(f'tl.fromTo("#stage{si + 1}", {{x: 36}}, {{x: 0, duration: {XF + 0.2:.2f}, ease: "power2.out"}}, {s1 - 0.1:.3f});')
        elif si + 1 < len(scenes):
            if th["exit"] == "slide":
                anims.append(f'tl.to("#stage{si}", {{x: -140, opacity: 0, duration: 0.3, ease: "power2.in"}}, {s1 - 0.3:.3f});')
            else:
                anims.append(f'tl.to("#stage{si}", {{opacity: 0, duration: 0.25}}, {s1 - 0.25:.3f});')

        glow = glow_attr = grid = ""
        if theme_name == "neon":
            glow = (f'<filter id="glow{si}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" '
                    f'result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
            glow_attr = f' filter="url(#glow{si})"'
            lines = "".join(f'<path d="M{gx},0 L{gx},{H}"/>' for gx in range(0, W + 1, 90)) + \
                "".join(f'<path d="M0,{gy} L{W},{gy}"/>' for gy in range(0, H + 1, 90))
            grid = f'<g stroke="rgba(53,242,255,0.06)" stroke-width="1">{lines}</g>'
        cx, cy, cw, chh = clip
        svg = (f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{glow}<clipPath id="clip{si}">'
               f'<rect x="{cx:.0f}" y="{cy:.0f}" width="{cw:.0f}" height="{chh:.0f}"/></clipPath></defs>{grid}'
               f'<g id="stage{si}"><g transform="translate({ox:.1f},{oy}) scale({ss})"><g clip-path="url(#clip{si})">'
               f'<g id="cam{si}"{glow_attr}>{"".join(items_svg)}</g></g></g></g></svg>')
        if xfade:
            cdur = dur + (XF if si + 1 < len(scenes) else 0)
            clips_html.append(f'<div id="sc{si}" class="clip scene" data-start="{s0:.3f}" '
                              f'data-duration="{cdur:.3f}" data-track-index="{1 if si % 2 == 0 else 4}">{svg}</div>')
        else:
            clips_html.append(f'<div id="sc{si}" class="clip scene" style="background:{bg}" data-start="{s0:.3f}" '
                              f'data-duration="{dur:.3f}" data-track-index="1">{svg}</div>')

    # captions: short phrases, current word highlighted
    caps = []
    if not a.no_captions:
        from hf_kinetic import phrases
        if orient == "portrait":
            groups = phrases(tl["words"], 4, hard_cap=5)
        else:
            groups = phrases(tl["words"], 6, hard_cap=8)
        base_col = "#EAFBFF" if theme_name == "neon" else th["ink"]
        for gi, (g, _) in enumerate(groups):
            c0 = g[0]["start"]
            c1 = groups[gi + 1][0][0]["start"] if gi + 1 < len(groups) else D
            spans = []
            for wi, w in enumerate(g):
                wid = f"cw{gi}_{wi}"
                spans.append(f'<span id="{wid}" class="cw">{html.escape(w["text"])}</span>')
                anims.append(f'tl.set("#{wid}", {{color: "{th["accent"]}"}}, {max(c0, w["start"]):.3f});')
                if wi + 1 < len(g):
                    anims.append(f'tl.set("#{wid}", {{color: "{base_col}"}}, {g[wi + 1]["start"]:.3f});')
            caps.append(f'<div id="cap{gi}" class="clip cap" data-start="{c0:.3f}" data-duration="{max(0.2, c1 - c0):.3f}" '
                        f'data-track-index="3"><div class="capline">{" ".join(spans)}</div></div>')

    cap_bg = {"whiteboard": "transparent", "flat": "rgba(255,255,255,0.92)", "neon": "rgba(7,11,20,0.75)"}[theme_name]
    cap_col = "#EAFBFF" if theme_name == "neon" else th["ink"]
    if orient == "portrait":  # TikTok rail: keep captions inside x 120..780
        cap_left, cap_box_w, cap_w, cap_size, cap_h = 120, 660, 650, 50, 1430 - cap_top
    elif orient == "tall":
        cap_left, cap_box_w, cap_w, cap_size, cap_h = 60, W - 120, W - 160, 44, H - cap_top - 20
    else:
        cap_left, cap_box_w, cap_w, cap_size, cap_h = 0, W, int(W * 0.7), 44, H - cap_top - 30
    vignette = ""
    if vis.get("vignette"):
        vignette = (f'      <div id="vignette" class="clip" data-start="0" data-duration="{D}" data-track-index="5" '
                    f'style="pointer-events:none;background:radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, '
                    f'rgba(60,50,30,0.10) 100%)"></div>')
    doc = f"""<!doctype html>
<html lang="en" data-resolution="{"portrait" if orient == "tall" else orient}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      {font_face}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {W}px; height: {H}px; overflow: hidden; background: {th['bg'][0]}; }}
      .clip {{ position: absolute; inset: 0; }}
      .scene svg {{ position: absolute; inset: 0; }}
      {theme_css(th, theme_name)}
      .cap {{ inset: auto; left: {cap_left}px; width: {cap_box_w}px; top: {cap_top}px; height: {cap_h}px;
              display: flex; justify-content: center; align-items: flex-start; }}
      .capline {{ max-width: {cap_w}px; text-align: center; font-family: '{th['cap_font']}', sans-serif; font-weight: 700;
                  font-size: {cap_size}px; line-height: 1.2; color: {cap_col}; background: {cap_bg};
                  padding: 6px 18px; border-radius: 14px; }}
      .cw {{ display: inline-block; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-width="{W}" data-height="{H}">
{chr(10).join('      ' + c for c in clips_html)}
{vignette}
{chr(10).join('      ' + c for c in caps)}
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
    n_items = sum(len(s.get("items", [])) for s in scenes)
    print(f"Wrote {hf / 'index.html'}: theme={theme_name}, {len(scenes)} scenes, {n_items} drawn items, "
          f"{len(caps)} caption groups")


if __name__ == "__main__":
    main()
