"""Shared helpers for the audio -> video pipeline."""
from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "projects"
STYLES_FILE = ROOT / "styles" / "styles.json"


def load_env() -> None:
    try:
        from dotenv import load_dotenv
        load_dotenv(ROOT / ".env")
    except ImportError:
        pass


def read_json(path: Path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_json(path: Path, data) -> None:
    Path(path).write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def load_styles() -> dict:
    return read_json(STYLES_FILE)


def get_style(style_id: str) -> dict:
    cat = load_styles()
    for s in cat["styles"]:
        if s["id"] == style_id:
            return s
    ids = ", ".join(s["id"] for s in cat["styles"])
    raise SystemExit(f"Unknown style '{style_id}'. Available: {ids}")


def project_dir(name_or_path: str) -> Path:
    p = Path(name_or_path)
    if p.exists() and p.is_dir():
        return p.resolve()
    p = PROJECTS / name_or_path
    if not p.exists():
        raise SystemExit(f"Project not found: {name_or_path}")
    return p


def probe_duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return float(out)


def fmt_srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
