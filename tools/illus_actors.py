"""SVG actor library for illustrated explainer videos (whiteboard / flat / neon themes).

Coordinates: each actor is drawn around its ORIGIN = bottom-centre (feet / base) with y going UP as negative.
A standing person at scale 1 is ~400 units tall. Stage is 1000 x 1000 units.

Classes (styled per theme in illus_themes.py):
  k        stroked outline that can "draw itself on" (gets pathLength=1)
  f-*      fills: f-skin f-hair f-shirt f-paper f-a f-b f-c f-dark f-w f-coat f-soft
  fi       solid ink fill, no stroke (eyes, dots)
  tx       text (theme font);  acc = accent colour, acc2 = second accent
  m-open   talking mouth (toggled by "talk")
Every actor function takes keyword args only and returns an SVG fragment string.
"""
from __future__ import annotations

import html
import math
import random


def esc(t: str) -> str:
    return html.escape(str(t))


def P(d: str, cls: str = "k", extra: str = "") -> str:
    pl = ' pathLength="1"' if "k" in cls.split() else ""
    return f'<path d="{d}" class="{cls}"{pl} {extra}/>'


def C(cx, cy, r, cls="k", extra="") -> str:
    pl = ' pathLength="1"' if "k" in cls.split() else ""
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" class="{cls}"{pl} {extra}/>'


def E(cx, cy, rx, ry, cls="k") -> str:
    pl = ' pathLength="1"' if "k" in cls.split() else ""
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" class="{cls}"{pl}/>'


def R(x, y, w, h, rx=0, cls="k") -> str:
    pl = ' pathLength="1"' if "k" in cls.split() else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" class="{cls}"{pl}/>'


def L(x1, y1, x2, y2, cls="k") -> str:
    return P(f"M{x1},{y1} L{x2},{y2}", cls)


def T(x, y, text, size=40, cls="tx", anchor="middle", weight="") -> str:
    lines = str(text).split("\n")
    n = len(lines)
    out = []
    for i, ln in enumerate(lines):
        dy = (i - (n - 1) / 2) * size * 1.12
        out.append(f'<text x="{x}" y="{y + dy + size * 0.35:.1f}" font-size="{size}" text-anchor="{anchor}" class="{cls}"'
                   f'{" font-weight=" + chr(34) + weight + chr(34) if weight else ""}>{esc(ln)}</text>')
    return "".join(out)


# ----------------------------------------------------------------------------- people
MOUTHS = {
    "happy": "M-18,-325 Q0,-306 18,-325",
    "sad": "M-16,-312 Q0,-328 16,-312",
    "neutral": "M-14,-320 L14,-320",
    "confused": "M-16,-318 Q-8,-327 0,-318 Q8,-309 16,-318",
    "smirk": "M-12,-321 Q4,-313 18,-327",
    "worried": "M-15,-314 Q0,-322 15,-314",
}
BROWS = {
    "worried": "M-30,-372 L-10,-377 M10,-377 L30,-372",
    "confused": "M-30,-374 L-9,-370 M9,-380 L30,-374",
    "sad": "M-30,-370 L-10,-377 M10,-377 L30,-370",
    "happy": "M-29,-376 Q-19,-382 -9,-376 M9,-376 Q19,-382 29,-376",
    "surprised": "M-29,-382 Q-19,-388 -9,-382 M9,-382 Q19,-388 29,-382",
}
HAIR = {
    "short": "M-50,-350 Q-54,-406 0,-402 Q54,-406 50,-350 Q42,-382 0,-381 Q-42,-382 -50,-350 Z",
    "long": "M-52,-345 Q-62,-412 0,-404 Q62,-412 52,-345 L60,-282 Q42,-292 43,-345 Q32,-380 0,-380 Q-32,-380 -43,-345 Q-42,-292 -60,-282 Z",
    "curly": "M-50,-348 a15,15 0 0,1 8,-32 a15,15 0 0,1 22,-20 a15,15 0 0,1 30,0 a15,15 0 0,1 22,20 a15,15 0 0,1 8,32 Q0,-376 -50,-348 Z",
    "spiky": "M-50,-350 L-46,-392 L-28,-382 L-18,-410 L-2,-388 L12,-412 L24,-386 L42,-398 L50,-350 Q0,-378 -50,-350 Z",
}
ARMS = {  # (left arm path, right arm path, left hand xy, right hand xy)
    "stand": ("M-45,-272 Q-64,-220 -62,-160", "M45,-272 Q64,-220 62,-160", (-62, -160), (62, -160)),
    "wave": ("M-45,-272 Q-64,-220 -62,-160", "M45,-272 L98,-312 L118,-382", (-62, -160), (118, -382)),
    "point": ("M-45,-272 Q-64,-220 -62,-160", "M45,-272 L112,-262 L172,-276", (-62, -160), (172, -276)),
    "think": ("M-45,-272 Q-12,-212 40,-226", "M45,-272 Q88,-215 28,-304", (40, -226), (28, -304)),
    "talk": ("M-45,-272 L-96,-226 L-132,-252", "M45,-272 L96,-232 L130,-262", (-132, -252), (130, -262)),
    "shrug": ("M-45,-272 L-98,-236 L-122,-296", "M45,-272 L98,-236 L122,-296", (-122, -296), (122, -296)),
    "hold": ("M-45,-272 L-52,-206 L-14,-198", "M45,-272 L52,-206 L14,-198", (-14, -198), (14, -198)),
    "head": ("M-45,-272 L-98,-318 L-52,-372", "M45,-272 L98,-318 L52,-372", (-52, -372), (52, -372)),
    "present": ("M-45,-272 Q-64,-220 -62,-160", "M45,-272 L118,-248 L176,-292", (-62, -160), (176, -292)),
    "cheer": ("M-45,-272 L-82,-342 L-92,-414", "M45,-272 L82,-342 L92,-414", (-92, -414), (92, -414)),
    "write": ("M-45,-272 Q-64,-220 -62,-160", "M45,-272 L92,-214 L140,-226", (-62, -160), (140, -226)),
}
LEGS = {
    "stand": "M-20,-145 L-27,-6 L-50,-2 M20,-145 L27,-6 L50,-2",
    "walk": "M-20,-145 L-52,-6 L-72,-4 M20,-145 L44,-72 L34,-6 L56,-2",
    "sit": "M-24,-145 L52,-140 L52,-8 L74,-4 M14,-145 L84,-142 L84,-8 L106,-4",
}


def person(pose="stand", mood="neutral", hair="short", legs="stand", glasses=False, coat=False, tie=False,
           brows=None, **_):
    la, ra, lh, rh = ARMS.get(pose, ARMS["stand"])
    parts = []
    parts.append(P(LEGS.get(legs, LEGS["stand"]), "k limb"))
    if coat:
        parts.append(P("M-50,-288 Q-62,-200 -58,-108 L58,-108 Q62,-200 50,-288 Q0,-302 -50,-288 Z", "k f-coat"))
        parts.append(P("M-18,-292 L-2,-226 M18,-292 L2,-226 M-2,-226 L-2,-110", "k"))
    else:
        parts.append(P("M-46,-286 Q-56,-150 -40,-140 L40,-140 Q56,-150 46,-286 Q0,-300 -46,-286 Z", "k f-shirt"))
    if tie:
        parts.append(P("M0,-290 L-9,-272 L0,-214 L9,-272 Z", "k f-a"))
    parts.append(P(la, "k limb"))
    parts.append(P(ra, "k limb"))
    parts.append(C(lh[0], lh[1], 10, "k f-skin"))
    parts.append(C(rh[0], rh[1], 10, "k f-skin"))
    parts.append(P("M-10,-296 L-10,-282 M10,-296 L10,-282", "k"))  # neck
    parts.append(C(0, -345, 50, "k f-skin"))
    if hair in HAIR:
        parts.append(P(HAIR[hair], "k f-hair"))
    elif hair == "bun":
        parts.append(P(HAIR["short"], "k f-hair"))
        parts.append(C(0, -410, 18, "k f-hair"))
    parts.append(C(-17, -350, 5.5, "fi"))
    parts.append(C(17, -350, 5.5, "fi"))
    b = brows or (mood if mood in BROWS else None)
    if b:
        parts.append(P(BROWS[b], "k thin"))
    if glasses:
        parts.append(C(-18, -350, 14, "k thin") + C(18, -350, 14, "k thin") + P("M-4,-351 L4,-351", "k thin"))
    mouth = MOUTHS.get(mood, MOUTHS["neutral"]) if mood != "surprised" else None
    if mouth:
        parts.append(P(mouth, "k m-closed"))
    else:
        parts.append(E(0, -318, 9, 11, "k f-dark"))
    parts.append(f'<g class="m-open" opacity="0">{E(0, -318, 10, 12, "k f-dark")}</g>')
    return "".join(parts)


# ----------------------------------------------------------------------------- bubbles
def _cloud_path(cx, cy, rx, ry, n=10, seed=1) -> str:
    rnd = random.Random(seed)
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        pts.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f} "
    for i in range(n):
        x2, y2 = pts[(i + 1) % n]
        x1, y1 = pts[i]
        r = math.hypot(x2 - x1, y2 - y1) * (0.55 + rnd.random() * 0.1)
        d += f"A{r:.1f},{r:.1f} 0 0,1 {x2:.1f},{y2:.1f} "
    return d + "Z"


def thought(w=360, h=240, text="", size=44, tail="left", **_):
    sx = 1 if tail == "left" else -1
    cx, cy = sx * w * 0.35, -(h / 2 + 70)
    s = [C(sx * 8, -10, 9, "k f-w"), C(sx * 26, -40, 15, "k f-w")]
    s.append(P(_cloud_path(cx, cy, w / 2, h / 2, n=11, seed=w + h), "k f-w"))
    if text:
        s.append(T(cx, cy, text, size))
    return "".join(s)


def speech(w=340, h=170, text="", size=44, tail="left", scribble=False, **_):
    sx = 1 if tail == "left" else -1
    cx = sx * (w / 2 - 40)
    top, bot = -(h + 45), -45
    x0 = cx - w / 2
    d = (f"M{x0 + 30},{top} L{x0 + w - 30},{top} Q{x0 + w},{top} {x0 + w},{top + 30} L{x0 + w},{bot - 30} "
         f"Q{x0 + w},{bot} {x0 + w - 30},{bot} L{sx * 70},{bot} L0,0 L{sx * 28},{bot} L{x0 + 30},{bot} "
         f"Q{x0},{bot} {x0},{bot - 30} L{x0},{top + 30} Q{x0},{top} {x0 + 30},{top} Z")
    s = [P(d, "k f-w")]
    if scribble:
        s.append(scribble_path(cx, (top + bot) / 2, w * 0.7, h * 0.6, seed=7))
    elif text:
        s.append(T(cx, (top + bot) / 2, text, size))
    return "".join(s)


def scribble_path(cx, cy, w, h, seed=3, n=22) -> str:
    rnd = random.Random(seed)
    x, y = cx - w / 2, cy
    d = f"M{x:.0f},{y:.0f} "
    for _ in range(n):
        x1, y1 = cx + (rnd.random() - 0.5) * w, cy + (rnd.random() - 0.5) * h
        x2, y2 = cx + (rnd.random() - 0.5) * w, cy + (rnd.random() - 0.5) * h
        d += f"Q{x1:.0f},{y1:.0f} {x2:.0f},{y2:.0f} "
    return P(d, "k acc-stroke")


def scribble(w=240, h=140, seed=3, **_):
    return scribble_path(0, -h / 2, w, h, seed=seed)


# ----------------------------------------------------------------------------- objects
def lightbulb(**_):
    s = [P("M-28,-60 Q-58,-95 -48,-135 Q-36,-178 0,-180 Q36,-178 48,-135 Q58,-95 28,-60 Z", "k f-c"),
         R(-24, -60, 48, 34, 6, "k f-w"), P("M-24,-48 L24,-48 M-24,-38 L24,-38", "k thin"),
         P("M-10,-26 L-6,-14 L6,-14 L10,-26", "k"),
         P("M-8,-80 L-8,-120 Q0,-135 8,-120 L8,-80", "k thin")]
    for a in range(-150, -20, 26):
        r1, r2 = 88, 118
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        s.append(L(ca * r1, -120 + sa * r1 + 0, ca * r2, -120 + sa * r2, "k acc-stroke"))
    return "".join(s)


def brain(**_):
    return "".join([
        P("M-92,-62 Q-118,-150 -44,-174 Q0,-206 44,-174 Q118,-150 92,-62 Q62,-12 0,-30 Q-62,-12 -92,-62 Z", "k f-soft"),
        P("M0,-186 Q-12,-112 0,-30", "k"),
        P("M-62,-142 Q-38,-112 -70,-92 M52,-152 Q30,-122 62,-100 M-40,-72 Q-18,-94 -46,-114 M40,-62 Q18,-88 46,-112", "k"),
        P("M-20,-30 Q-10,0 -14,10 M14,10 Q10,0 20,-30", "k"),
    ])


def book(w=200, h=36, color="a", title="", **_):
    return R(-w / 2, -h, w, h, 6, f"k f-{color}") + L(-w / 2 + 16, -h, -w / 2 + 16, 0, "k thin") + (
        T(10, -h / 2, title, h * 0.55) if title else "")


def books(n=5, **_):
    out, y = [], 0
    widths = [210, 190, 220, 180, 200, 215, 185, 205]
    cols = ["a", "b", "c", "w", "a", "b", "c", "w"]
    for i in range(n):
        w = widths[i % 8]
        dx = ((i * 37) % 30) - 15
        out.append(f'<g transform="translate({dx},{y})">{book(w=w, h=38, color=cols[i % 8])}</g>')
        y -= 38
    return "".join(out)


def dictionary(text="WORDS", **_):
    return R(-80, -220, 160, 220, 10, "k f-b") + R(-62, -200, 124, 70, 6, "k f-w") + T(0, -165, text, 30) + \
        L(-80, -20, 80, -20, "k thin") + L(-66, -220, -66, 0, "k thin")


def open_book(**_):
    return P("M0,-20 Q-60,-60 -140,-40 L-140,-170 Q-60,-190 0,-150 Z", "k f-paper") + \
        P("M0,-20 Q60,-60 140,-40 L140,-170 Q60,-190 0,-150 Z", "k f-paper") + \
        P("M-115,-135 Q-60,-150 -20,-125 M-115,-105 Q-60,-120 -20,-95 M20,-125 Q60,-150 115,-135 M20,-95 Q60,-120 115,-105", "k thin")


def clock(label="", **_):
    s = [C(0, -80, 76, "k f-w"), C(0, -80, 6, "fi")]
    for i in range(12):
        a = math.radians(i * 30)
        s.append(L(math.sin(a) * 62, -80 - math.cos(a) * 62, math.sin(a) * 70, -80 - math.cos(a) * 70, "k thin"))
    s.append(P("M0,-80 L0,-132 M0,-80 L36,-62", "k"))
    if label:
        s.append(T(0, -190, label, 44, "tx acc"))
    return "".join(s)


def calendar(text="2006", **_):
    return R(-110, -220, 220, 220, 14, "k f-w") + R(-110, -220, 220, 56, 14, "k f-a") + \
        P("M-60,-238 L-60,-200 M60,-238 L60,-200", "k") + T(0, -90, text, min(70, int(250 / max(1, len(str(text))))))


def clipboard(rows=4, **_):
    s = [R(-90, -250, 180, 250, 12, "k f-c"), R(-74, -228, 148, 214, 6, "k f-paper"), R(-34, -266, 68, 36, 8, "k f-dark")]
    for i in range(rows):
        y = -195 + i * 46
        s.append(R(-58, y - 12, 22, 22, 4, "k thin"))
        s.append(L(-24, y, 54, y, "k thin"))
        s.append(P(f"M-54,{y} L-48,{y + 7} L-36,{y - 10}", "k acc-stroke"))
    return "".join(s)


def paper(title="", mark="", lines=5, **_):
    s = [P("M-90,0 L-90,-240 L50,-240 L90,-200 L90,0 Z", "k f-paper"), P("M50,-240 L50,-200 L90,-200", "k thin")]
    y0 = -200
    if title:
        s.append(T(-10, -205, title, min(38, int(250 / max(1, len(str(title))))), "tx", weight="700"))  # fit 150-wide band
        y0 = -170
    for i in range(lines):
        y = y0 + i * 30
        s.append(L(-66, y, 66 - (i % 3) * 22, y, "k thin"))
    if mark == "check":
        s.append(P("M-50,-70 L-10,-30 L70,-130", "k acc-stroke fat"))
    elif mark == "cross":
        s.append(P("M-50,-120 L50,-20 M50,-120 L-50,-20", "k acc-stroke fat"))
    return "".join(s)


def axes(w=520, h=380, xlabel="", ylabel="", **_):
    s = [P(f"M0,{-h} L0,0 L{w},0", "k"), P(f"M-12,{-h + 16} L0,{-h} L12,{-h + 16} M{w - 16},-12 L{w},0 L{w - 16},12", "k")]
    if xlabel:
        s.append(T(w / 2, 46, xlabel, 36))
    if ylabel:
        s.append(f'<g transform="translate(-44,{-h / 2}) rotate(-90)">{T(0, 0, ylabel, 36)}</g>')
    return "".join(s)


def trend(w=520, h=380, direction="down", **_):
    pts = [(40, 0.15), (150, 0.35), (260, 0.5), (370, 0.72), (480, 0.9)]
    if direction == "down":
        pts = [(x, 1 - v) for x, v in pts]
    d = "M" + " L".join(f"{x},{-v * h:.0f}" for x, v in pts)
    return P(d, "k acc-stroke fat") + "".join(C(x, -v * h, 9, "k f-a") for x, v in pts)


def bars(values=(0.4, 0.7, 0.9), w=420, h=320, labels=(), **_):
    n = len(values)
    bw = w / (n * 1.6)
    s = [P(f"M0,{-h} L0,0 L{w},0", "k")]
    cols = ["a", "b", "c"]
    for i, v in enumerate(values):
        x = 30 + i * bw * 1.6
        s.append(R(x, -v * h, bw, v * h, 4, f"k f-{cols[i % 3]}"))
        if i < len(labels):
            s.append(T(x + bw / 2, 34, labels[i], 38))
    return "".join(s)


def arrow(length=200, bend=0, **_):
    d = f"M0,0 Q{length / 2},{-bend} {length},0"
    return P(d, "k fat") + P(f"M{length - 26},-18 L{length},0 L{length - 26},18", "k fat")


def check(size=1, **_):
    return P("M-60,-70 L-15,-20 L70,-130", "k acc2-stroke fat")


def cross(**_):
    return P("M-70,-140 L70,0 M70,-140 L-70,0", "k acc-stroke fat")


def trophy(**_):
    return "".join([
        P("M-70,-250 L70,-250 Q74,-140 0,-120 Q-74,-140 -70,-250 Z", "k f-c"),
        P("M-70,-230 Q-120,-230 -110,-185 Q-100,-155 -58,-160 M70,-230 Q120,-230 110,-185 Q100,-155 58,-160", "k"),
        P("M-12,-120 L-16,-60 L16,-60 L12,-120", "k f-c"),
        R(-60, -60, 120, 26, 6, "k f-dark"), R(-80, -34, 160, 34, 6, "k f-c"),
        P("M0,-228 L9,-206 L32,-205 L14,-191 L20,-168 L0,-181 L-20,-168 L-14,-191 L-32,-205 L-9,-206 Z", "k f-w"),
    ])


def question(**_):
    return P("M-40,-210 Q-40,-262 0,-262 Q44,-262 44,-218 Q44,-186 8,-170 Q0,-160 0,-120", "k fat acc-stroke") + C(0, -70, 12, "k f-a")


def rewind(**_):
    return C(0, -80, 78, "k f-w") + P("M-6,-80 L46,-118 L46,-42 Z M-52,-80 L0,-118 L0,-42 Z", "k f-a")


def gem(**_):
    return P("M-80,-160 L-40,-200 L40,-200 L80,-160 L0,-30 Z", "k f-b") + \
        P("M-80,-160 L80,-160 M-40,-200 L-20,-160 L0,-30 L20,-160 L40,-200 M-20,-160 L0,-200 L20,-160", "k thin")


def tag(text="WORD", size=40, color="w", **_):
    w = max(90, len(text) * size * 0.62 + 40)
    return R(-w / 2, -size * 1.7, w, size * 1.7, 14, f"k f-{color}") + T(0, -size * 0.85, text, size)


def magnifier(**_):
    return C(-20, -130, 66, "k f-soft") + P("M27,-84 L92,-14", "k fat") + P("M-56,-150 Q-46,-178 -16,-184", "k thin")


def podium(**_):
    return P("M-130,0 L-110,-230 L110,-230 L130,0 Z", "k f-b") + R(-150, -262, 300, 34, 8, "k f-w") + \
        P("M40,-262 L64,-330", "k") + E(70, -342, 14, 18, "k f-dark")


def desk(laptop=True, **_):
    s = [R(-220, -150, 440, 26, 6, "k f-c"), P("M-200,-124 L-200,0 M200,-124 L200,0", "k")]
    if laptop:
        s.append(P("M-70,-150 L-60,-250 L70,-250 L80,-150 Z", "k f-dark") + L(-100, -150, 110, -150, "k fat"))
    return "".join(s)


def couch(**_):
    return "".join([
        R(-240, -170, 480, 110, 30, "k f-b"), R(-280, -130, 70, 110, 24, "k f-b"), R(210, -130, 70, 110, 24, "k f-b"),
        R(-215, -95, 430, 60, 16, "k f-soft"), P("M0,-95 L0,-35", "k thin"),
        P("M-250,-20 L-250,0 M250,-20 L250,0", "k"),
    ])


def window(night=True, **_):
    s = [R(-120, -260, 240, 260, 8, "k f-soft"), P("M0,-260 L0,0 M-120,-130 L120,-130", "k"),
         R(-140, -8, 280, 16, 4, "k f-w")]
    if night:
        s.append(P("M-50,-215 A34,34 0 1,0 -14,-160 A26,26 0 1,1 -50,-215 Z", "k f-c"))
        s.append(P("M60,-210 l4,10 l10,2 l-8,6 l2,10 l-8,-6 l-8,6 l2,-10 l-8,-6 l10,-2 Z", "k f-c"))
        s.append(P("M70,-70 l3,7 l7,1 l-5,4 l1,7 l-6,-4 l-6,4 l1,-7 l-5,-4 l7,-1 Z", "k f-c"))
    else:
        s.append(C(-55, -195, 30, "k f-c"))
    return "".join(s)


def lamp(**_):
    return P("M-50,-330 L50,-330 L32,-400 L-32,-400 Z", "k f-c") + P("M0,-330 L0,-10", "k") + E(0, -6, 50, 10, "k f-dark")


def picture(**_):
    return R(-90, -150, 180, 150, 6, "k f-w") + P("M-70,-20 L-20,-90 L20,-50 L45,-80 L70,-20 Z", "k f-b") + C(40, -115, 14, "k f-c")


def plant(**_):
    return P("M-40,0 L-50,-80 L50,-80 L40,0 Z", "k f-a") + \
        P("M0,-80 Q-10,-160 -60,-190 M0,-80 Q10,-170 50,-200 M0,-80 Q0,-140 5,-230", "k") + \
        E(-60, -190, 24, 12, "k f-c") + E(50, -200, 24, 12, "k f-c") + E(5, -235, 12, 24, "k f-c")


def floor(w=1000, **_):
    return L(-w / 2, 0, w / 2, 0, "k")


def bed(**_):
    return R(-260, -110, 520, 70, 12, "k f-w") + R(-280, -200, 40, 200, 10, "k f-c") + \
        R(-230, -150, 120, 44, 18, "k f-soft") + P("M-100,-110 Q40,-150 250,-110", "k f-b") + P("M240,-40 L240,0 M-240,-40 L-240,0", "k")


def house(**_):
    return "".join([R(-170, -260, 340, 260, 4, "k f-w"), P("M-200,-250 L0,-420 L200,-250 Z", "k f-a"),
                    R(-40, -150, 80, 150, 6, "k f-b"), C(24, -76, 6, "fi"),
                    R(-140, -210, 80, 70, 4, "k f-soft"), R(60, -210, 80, 70, 4, "k f-soft"),
                    P("M-100,-210 L-100,-140 M100,-210 L100,-140 M-140,-175 L-60,-175 M60,-175 L140,-175", "k thin"),
                    R(90, -380, 40, 80, 4, "k f-w")])


def emoji(kind="laugh", **_):
    s = [C(0, -100, 100, "k f-c")]
    if kind == "laugh":
        s.append(P("M-55,-130 Q-35,-150 -15,-130 M15,-130 Q35,-150 55,-130", "k fat"))
        s.append(P("M-55,-85 Q0,-85 55,-85 Q50,-25 0,-25 Q-50,-25 -55,-85 Z", "k f-dark"))
        s.append(P("M-72,-118 Q-90,-95 -80,-80 M72,-118 Q90,-95 80,-80", "k acc2-stroke"))
    elif kind == "shock":
        s.append(C(-35, -125, 14, "fi") + C(35, -125, 14, "fi") + E(0, -60, 22, 28, "k f-dark"))
    else:
        s.append(C(-35, -125, 10, "fi") + C(35, -125, 10, "fi") + P("M-40,-60 L40,-60", "k fat"))
    return "".join(s)


def sparkle(**_):
    return P("M0,-90 Q6,-51 40,-45 Q6,-39 0,0 Q-6,-39 -40,-45 Q-6,-51 0,-90 Z", "k f-c")


def burst(r1=110, r2=160, n=12, **_):
    return "".join(L(math.cos(2 * math.pi * i / n) * r1, -r2 + math.sin(2 * math.pi * i / n) * r1,
                     math.cos(2 * math.pi * i / n) * r2, -r2 + math.sin(2 * math.pi * i / n) * r2, "k acc-stroke")
                   for i in range(n))


def label(text="", size=64, color="ink", underline=False, **_):
    cls = {"ink": "tx", "accent": "tx acc", "accent2": "tx acc2"}.get(color, "tx")
    s = T(0, -size * 0.6, text, size, cls + " big")
    if underline:
        w = max(len(l) for l in str(text).split("\n")) * size * 0.55
        s += P(f"M{-w / 2},10 Q0,0 {w / 2},6", "k acc-stroke fat")
    return s


def heart(**_):
    return P("M0,-20 C-90,-80 -70,-170 0,-130 C70,-170 90,-80 0,-20 Z", "k f-a")


def phone(**_):
    return R(-60, -220, 120, 220, 18, "k f-dark") + R(-48, -200, 96, 170, 6, "k f-soft") + C(0, -16, 6, "k f-w")


def mic(**_):
    return E(0, -150, 30, 40, "k f-dark") + P("M-44,-150 Q-44,-90 0,-90 Q44,-90 44,-150 M0,-90 L0,-30 M-36,-30 L36,-30", "k")


def sleeper(eyes="open", mood="neutral", hair="short", blanket="b", **_):
    """A person lying in bed (bed included), head on the pillow at the left. eyes: open | closed | wide."""
    s = [R(-260, -110, 520, 70, 12, "k f-w"), R(-280, -200, 40, 200, 10, "k f-c"),
         P("M240,-40 L240,0 M-240,-40 L-240,0", "k"), R(-235, -160, 130, 50, 20, "k f-soft")]
    hx, hy = -165, -158
    s.append(C(hx, hy, 40, "k f-skin"))
    hair_d = {"short": f"M{hx - 40},{hy - 4} Q{hx - 40},{hy - 46} {hx},{hy - 44} Q{hx + 40},{hy - 46} {hx + 40},{hy - 6} "
                       f"Q{hx + 30},{hy - 28} {hx},{hy - 28} Q{hx - 30},{hy - 28} {hx - 40},{hy - 4} Z",
              "long": f"M{hx - 42},{hy + 10} Q{hx - 48},{hy - 50} {hx},{hy - 46} Q{hx + 48},{hy - 50} {hx + 42},{hy - 4} "
                      f"Q{hx + 30},{hy - 30} {hx},{hy - 30} Q{hx - 30},{hy - 30} {hx - 34},{hy + 10} Z"}.get(hair)
    if hair_d:
        s.append(P(hair_d, "k f-hair"))
    ey = hy - 4
    if eyes == "closed":
        s.append(P(f"M{hx - 22},{ey} Q{hx - 14},{ey + 7} {hx - 6},{ey} M{hx + 6},{ey} Q{hx + 14},{ey + 7} {hx + 22},{ey}", "k thin"))
    else:
        r = 6.5 if eyes == "wide" else 4.5
        s.append(C(hx - 14, ey, r, "fi") + C(hx + 14, ey, r, "fi"))
        if mood in BROWS:
            s.append(P(f"M{hx - 24},{ey - 14} L{hx - 6},{ey - 17} M{hx + 6},{ey - 17} L{hx + 24},{ey - 14}", "k thin"))
    mouth = {"happy": f"M{hx - 10},{hy + 16} Q{hx},{hy + 24} {hx + 10},{hy + 16}",
             "worried": f"M{hx - 9},{hy + 21} Q{hx},{hy + 15} {hx + 9},{hy + 21}",
             "sad": f"M{hx - 9},{hy + 22} Q{hx},{hy + 14} {hx + 9},{hy + 22}"}.get(mood, f"M{hx - 8},{hy + 18} L{hx + 8},{hy + 18}")
    s.append(P(mouth, "k thin"))
    s.append(P("M-122,-130 Q-40,-185 70,-160 Q160,-150 250,-122 L250,-100 L-122,-100 Z", f"k f-{blanket}"))
    s.append(P("M-122,-130 Q-110,-112 -122,-100", "k thin"))
    return "".join(s)


def moon(**_):
    return P("M-20,-180 A90,90 0 1,0 60,-30 A70,70 0 1,1 -20,-180 Z", "k f-c")


def sun(**_):
    rays = "".join(L(math.cos(a) * 80, -100 + math.sin(a) * 80, math.cos(a) * 115, -100 + math.sin(a) * 115, "k")
                   for a in [i * math.pi / 6 for i in range(12)])
    return C(0, -100, 60, "k f-c") + rays


def zzz(**_):
    return T(-40, -30, "z", 44, "tx acc2") + T(0, -80, "z", 60, "tx acc2") + T(50, -145, "Z", 80, "tx acc2")


def campfire(**_):
    return (P("M-90,-10 L90,-40 M-90,-40 L90,-10", "k fat") +
            P("M0,-40 Q-60,-90 -20,-170 Q-10,-120 10,-130 Q0,-180 40,-230 Q40,-160 60,-120 Q70,-80 0,-40 Z", "k f-a") +
            P("M0,-45 Q-25,-80 -5,-115 Q5,-90 20,-95 Q30,-70 0,-45 Z", "k f-c"))


ACTORS = {
    "sleeper": sleeper, "moon": moon, "sun": sun, "zzz": zzz, "campfire": campfire,
    "person": person, "thought": thought, "speech": speech, "scribble": scribble, "lightbulb": lightbulb,
    "brain": brain, "book": book, "books": books, "dictionary": dictionary, "open_book": open_book, "clock": clock,
    "calendar": calendar, "clipboard": clipboard, "paper": paper, "axes": axes, "trend": trend, "bars": bars,
    "arrow": arrow, "check": check, "cross": cross, "trophy": trophy, "question": question, "rewind": rewind,
    "gem": gem, "tag": tag, "magnifier": magnifier, "podium": podium, "desk": desk, "couch": couch,
    "window": window, "lamp": lamp, "picture": picture, "plant": plant, "floor": floor, "bed": bed, "house": house,
    "emoji": emoji, "sparkle": sparkle, "burst": burst, "label": label, "heart": heart, "phone": phone, "mic": mic,
}

# How long each actor takes to draw itself on (seconds), before the theme's speed factor.
DRAW_TIME = {"sleeper": 1.0, "campfire": 0.7, "person": 1.0, "couch": 1.0, "bed": 0.9, "house": 1.1, "desk": 0.8, "window": 0.8, "trophy": 0.9,
             "books": 0.9, "clipboard": 0.8, "brain": 0.9, "thought": 0.6, "speech": 0.5, "label": 0.5, "tag": 0.4,
             "check": 0.35, "cross": 0.35, "arrow": 0.4, "sparkle": 0.3, "burst": 0.4, "axes": 0.6, "trend": 0.9}


def render_actor(name: str, **kw) -> str:
    if name not in ACTORS:
        raise SystemExit(f"Unknown actor '{name}'. Available: {', '.join(sorted(ACTORS))}")
    return ACTORS[name](**kw)
