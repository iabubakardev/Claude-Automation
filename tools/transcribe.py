"""Transcribe a project's audio with word-level timestamps (faster-whisper, GPU if available).

Usage: python tools/transcribe.py <project> [--model auto] [--language en] [--cpu] [--allow-download]
Writes: transcript.json (segments + words) and captions.srt in the project folder.
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
import types
from pathlib import Path

import numpy as np

# HuggingFace's "xet" transfer backend hangs on this network; plain HTTP works.
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")

from common import fmt_srt_time, project_dir, read_json, write_json

# Windows Smart App Control blocks PyAV's unsigned DLLs. faster-whisper only uses PyAV to decode
# audio, so stub it out and decode with ffmpeg ourselves (see decode_audio below).
try:
    import av  # noqa: F401
except ImportError:
    sys.modules["av"] = types.ModuleType("av")


def decode_audio(path: Path, sr: int = 16000) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def add_cuda_dlls() -> None:
    """Make pip-installed NVIDIA cuBLAS/cuDNN DLLs visible to ctranslate2 on Windows."""
    site = Path(sys.prefix) / "Lib" / "site-packages" / "nvidia"
    for sub in ("cublas", "cudnn", "cuda_runtime", "cuda_nvrtc"):
        b = site / sub / "bin"
        if b.exists():
            os.add_dll_directory(str(b))
            os.environ["PATH"] = str(b) + os.pathsep + os.environ.get("PATH", "")


MODEL_PREFERENCE = ["large-v3", "medium", "small", "base", "tiny"]


def resolve_model(name: str, allow_download: bool = False) -> str:
    """Return a local model path from the HuggingFace cache. Never downloads unless allow_download.
    name="auto" picks the best model that is fully cached."""
    from faster_whisper.utils import download_model
    candidates = MODEL_PREFERENCE if name == "auto" else [name]
    for m in candidates:
        try:
            path = download_model(m, local_files_only=True)
            print(f"Whisper model: {m} (local)")
            return path
        except Exception:  # noqa: BLE001
            continue
    if allow_download and name != "auto":
        print(f"Model '{name}' not cached; downloading...")
        return download_model(name)
    if name != "auto":
        print(f"Model '{name}' is not fully downloaded; using best local model instead.")
        return resolve_model("auto")
    raise SystemExit("No Whisper model found locally. Re-run with --model base --allow-download.")


def has_cuda_libs() -> bool:
    return (Path(sys.prefix) / "Lib" / "site-packages" / "nvidia" / "cudnn").exists()


def load_model(name: str, cpu: bool, allow_download: bool = False):
    from faster_whisper import WhisperModel
    path = resolve_model(name, allow_download)
    if not cpu and has_cuda_libs():
        try:
            add_cuda_dlls()
            m = WhisperModel(path, device="cuda", compute_type="float16")
            print("Using GPU (cuda, float16)")
            return m
        except Exception as e:  # noqa: BLE001
            print(f"GPU unavailable ({e}); falling back to CPU")
    print("Using CPU (int8)")
    return WhisperModel(path, device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 8)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--model", default="auto", help="auto (best local) | tiny|base|small|medium|large-v3")
    ap.add_argument("--allow-download", action="store_true", help="download the model if not cached")
    ap.add_argument("--language", default=None)
    ap.add_argument("--cpu", action="store_true")
    a = ap.parse_args()

    pdir = project_dir(a.project)
    proj = read_json(pdir / "project.json")
    audio = decode_audio(pdir / proj["audio"])
    model = load_model(a.model, a.cpu, a.allow_download)
    opts = dict(language=a.language, word_timestamps=True, vad_filter=True, beam_size=5)
    try:
        segments_iter, info = model.transcribe(audio, **opts)
        segments_iter = list(segments_iter)
    except RuntimeError as e:
        if a.cpu:
            raise
        print(f"GPU transcription failed ({e}); retrying on CPU")
        model = load_model(a.model, True, a.allow_download)
        segments_iter, info = model.transcribe(audio, **opts)
        segments_iter = list(segments_iter)

    segments, words = [], []
    for s in segments_iter:
        ws: list[dict] = []
        for w in s.words or []:
            # Whisper marks a new word with a leading space; tokens without one ("%", "'s", "-based")
            # continue the previous word.
            if ws and not w.word.startswith(" ") and w.word.strip():
                ws[-1]["text"] += w.word.strip()
                ws[-1]["end"] = round(w.end, 3)
            elif w.word.strip():
                ws.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
        segments.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip(), "words": ws})
        words.extend(ws)
        print(f"[{s.start:7.2f} -> {s.end:7.2f}] {s.text.strip()}")

    write_json(pdir / "transcript.json", {"language": info.language, "duration": proj["duration"], "segments": segments, "words": words})

    lines = []
    for i, s in enumerate(segments, 1):
        lines += [str(i), f"{fmt_srt_time(s['start'])} --> {fmt_srt_time(s['end'])}", s["text"], ""]
    (pdir / "captions.srt").write_text("\n".join(lines), encoding="utf-8")
    print(f"\nLanguage: {info.language}. {len(segments)} segments, {len(words)} words -> transcript.json, captions.srt")


if __name__ == "__main__":
    main()
