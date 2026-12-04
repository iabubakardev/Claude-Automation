"""Run Lemo-Opuscar's voice check (core/tts/asr_check.py) on this PC.

Usage (with the Opuscar venv's Python):
  engines/opuscar/.venv/Scripts/python.exe tools/asr_check.py <lines.json> <voices_dir> [--lang en] [...asr_check args]

Why a wrapper: Windows Smart App Control blocks PyAV's DLL here. faster-whisper imports PyAV at import time but
asr_check.py never uses it (it reads audio with soundfile and passes arrays), so PyAV is replaced by an empty
placeholder module instead of being loaded. Also defaults --model to the locally cached multilingual Whisper "base"
so nothing is downloaded (the library's default "base.en" is not on this PC).
"""
import os
import runpy
import sys
import types
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent / "engines" / "opuscar"

try:
    import av  # noqa: F401
except ImportError:
    sys.modules["av"] = types.ModuleType("av")
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
for stream in (sys.stdout, sys.stderr):  # the Windows console code page can't print the check's arrows
    stream.reconfigure(encoding="utf-8", errors="replace")

args = sys.argv[1:]
if "--model" not in args and "WHISPER_MODEL" not in os.environ:
    from faster_whisper.utils import download_model
    try:
        args += ["--model", download_model("base", local_files_only=True)]
    except Exception:  # noqa: BLE001
        pass  # let asr_check report its own model error

sys.argv = [str(LIB / "core" / "tts" / "asr_check.py")] + args
runpy.run_path(sys.argv[0], run_name="__main__")
