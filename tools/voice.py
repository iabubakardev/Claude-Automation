"""Narration voices: list, preview, and generate a project's voiceover from a script.

Uses the Lemo-Opuscar voice tools in engines/opuscar (Kokoro = offline, Edge = Microsoft online neural voices).

  python tools/voice.py voices kokoro                      # all Kokoro voices (offline)
  python tools/voice.py voices edge [--lang en]            # Edge voices for a language (needs internet)
  python tools/voice.py preview --engine kokoro --voice am_michael [--text "..."]
  python tools/voice.py speak <project> --engine kokoro|edge --voice <name> [--speed 1.0]
      reads projects/<slug>/script.txt (one paragraph per block; Claude writes it), speaks it sentence by sentence,
      writes projects/<slug>/voice/<id>.wav + lines.json + dur.json (for Opuscar films) and the joined
      projects/<slug>/audio.wav, then updates project.json (audio, duration, voice).
      Run tools/transcribe.py afterwards for word timings.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from common import PROJECTS, ROOT, probe_duration, project_dir, read_json, write_json

LIB = ROOT / "engines" / "opuscar"
OPY = LIB / ".venv" / "Scripts" / "python.exe"

# A short, good-sounding starting list for the voice question; `voices` lists everything.
CURATED = {
    "kokoro": [
        ("af_heart", "American female, warm (best quality)"), ("af_bella", "American female, bright"),
        ("am_michael", "American male, calm"), ("am_fenrir", "American male, deep"),
        ("bf_emma", "British female"), ("bm_george", "British male, documentary"),
    ],
    "edge": [
        ("en-US-AndrewMultilingualNeural", "American male, natural storyteller"),
        ("en-US-AvaMultilingualNeural", "American female, natural, expressive"),
        ("en-US-BrianNeural", "American male, casual"), ("en-US-EmmaNeural", "American female, friendly"),
        ("en-GB-RyanNeural", "British male"), ("en-GB-SoniaNeural", "British female"),
        ("en-IN-PrabhatNeural", "Indian English male"), ("en-IN-NeerjaNeural", "Indian English female"),
    ],
}


def need_lib() -> None:
    if not OPY.exists():
        sys.exit("Opuscar voice tier is not installed (engines/opuscar/.venv missing). "
                 "Run: cd engines/opuscar && LEMO_OPUSCAR_HOME=$PWD sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice")


def run_tts(engine: str, lines_json: Path, out_dir: Path) -> None:
    need_lib()
    script = "core/tts/tts.py" if engine == "kokoro" else "core/tts/tts_zh.py"
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    r = subprocess.run([str(OPY), script, str(lines_json), str(out_dir)], cwd=LIB, env=env)
    if r.returncode != 0:
        sys.exit(f"{engine} TTS failed (exit {r.returncode})" + (" - Edge needs an internet connection." if engine == "edge" else ""))


def split_sentences(text: str) -> list[tuple[str, bool]]:
    """Return (sentence, ends_paragraph) pairs."""
    out = []
    for para in re.split(r"\n\s*\n", text.strip()):
        para = " ".join(para.split())
        parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"'(])", para) if p.strip()]
        for i, p in enumerate(parts):
            out.append((p, i == len(parts) - 1))
    return out


def cmd_voices(a) -> None:
    if a.engine == "kokoro":
        need_lib()
        code = ("import kokoro_onnx,sys;k=kokoro_onnx.Kokoro('core/tts/kokoro-v1.0.onnx','core/tts/voices-v1.0.bin');"
                "print('\\n'.join(sorted(k.get_voices())))")
        subprocess.run([str(OPY), "-c", code], cwd=LIB)
        print("\nPrefixes: af/am = American female/male, bf/bm = British, others = other languages.")
    else:
        need_lib()
        r = subprocess.run([str(OPY), "-m", "edge_tts", "--list-voices"], cwd=LIB, capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        if r.returncode != 0:
            sys.exit("Could not reach Microsoft's voice service (Edge voices need internet).")
        for line in r.stdout.splitlines():
            name = line.split()[0] if line.strip() else ""
            if not a.lang or name.lower().startswith(a.lang.lower() + "-"):
                print(line)


def cmd_preview(a) -> None:
    text = a.text or "Here's a quick sample of how I sound. I'll narrate your whole video in this voice."
    out = PROJECTS / "_voice_previews"
    out.mkdir(parents=True, exist_ok=True)
    lines = out / f"{a.voice}.json"
    item = {"id": a.voice, "text": text, "voice": a.voice}
    if a.engine == "kokoro":
        item.update(speed=a.speed, lang="en-gb" if a.voice[:1] == "b" else "en-us")
    else:
        item["speed"] = a.speed
    lines.write_text(json.dumps([item]), encoding="utf-8")
    run_tts(a.engine, lines, out)
    print(f"Preview: {out / (a.voice + '.wav')}")


def cmd_speak(a) -> None:
    import numpy as np
    import wave

    pdir = project_dir(a.project)
    script = pdir / "script.txt"
    if not script.exists():
        sys.exit(f"Write the narration to {script} first.")
    sents = split_sentences(script.read_text(encoding="utf-8"))
    vdir = pdir / "voice"
    vdir.mkdir(exist_ok=True)
    lines = []
    for i, (s, _) in enumerate(sents, 1):
        item = {"id": f"l{i:03}", "text": s, "voice": a.voice, "speed": a.speed}
        if a.engine == "kokoro":
            item["lang"] = "en-gb" if a.voice[:1] == "b" else "en-us"
        lines.append(item)
    write_json(vdir / "lines.json", lines)
    run_tts(a.engine, vdir / "lines.json", vdir)

    # Join with natural pauses: short between sentences, longer between paragraphs.
    sr, pieces, starts, t = 24000, [], [], 0.0
    for (s, end_para), L in zip(sents, lines):
        with wave.open(str(vdir / f"{L['id']}.wav"), "rb") as w:
            sr = w.getframerate()
            frames = w.readframes(w.getnframes())
            sw = w.getsampwidth()
        data = np.frombuffer(frames, dtype=np.int16 if sw == 2 else np.int32).astype(np.float32)
        data /= 32768.0 if sw == 2 else 2147483648.0
        starts.append(round(t, 3))
        pieces.append(data)
        gap = 0.65 if end_para else 0.32
        pieces.append(np.zeros(int(sr * gap), dtype=np.float32))
        t += len(data) / sr + gap
    audio = np.concatenate([np.zeros(int(sr * 0.25), dtype=np.float32)] + pieces[:-1] + [np.zeros(int(sr * 0.5), dtype=np.float32)])
    peak = float(np.max(np.abs(audio))) or 1.0
    audio = (audio / peak * 0.89 * 32767).astype(np.int16)
    out = pdir / "audio.wav"
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(audio.tobytes())
    write_json(vdir / "starts.json", {L["id"]: s + 0.25 for L, s in zip(lines, starts)})

    proj = read_json(pdir / "project.json")
    proj.update(audio="audio.wav", duration=round(probe_duration(out), 3),
                voice={"source": a.engine, "name": a.voice, "speed": a.speed})
    write_json(pdir / "project.json", proj)
    print(f"Narration: {out} ({proj['duration']:.1f}s, {len(lines)} lines, {a.engine}:{a.voice})")


def main() -> None:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("voices")
    v.add_argument("engine", choices=["kokoro", "edge"])
    v.add_argument("--lang", default="en")
    p = sub.add_parser("preview")
    p.add_argument("--engine", choices=["kokoro", "edge"], required=True)
    p.add_argument("--voice", required=True)
    p.add_argument("--text")
    p.add_argument("--speed", type=float, default=1.0)
    s = sub.add_parser("speak")
    s.add_argument("project")
    s.add_argument("--engine", choices=["kokoro", "edge"], required=True)
    s.add_argument("--voice", required=True)
    s.add_argument("--speed", type=float, default=1.0)
    a = ap.parse_args()
    {"voices": cmd_voices, "preview": cmd_preview, "speak": cmd_speak}[a.cmd](a)


if __name__ == "__main__":
    main()
