"""Download a stock asset for every scene in timeline.json that has a "query" but no "asset".

Usage:
  python tools/fetch_assets.py <project> [--force] [--only 3,4,7]
  python tools/fetch_assets.py --search "city night traffic" --media video --orientation landscape   (preview only)

Sources: Pexels (PEXELS_API_KEY) first, Pixabay (PIXABAY_API_KEY) fallback. Keys live in .env.
Picks clips at least as long as the scene when possible, matching orientation, ~1080p, never reusing a clip.
Writes scene.asset / scene.media / scene.assetDuration and assets/credits.json.
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

import requests

from common import load_env, project_dir, read_json, write_json

load_env()
PEXELS = os.getenv("PEXELS_API_KEY", "").strip()
PIXABAY = os.getenv("PIXABAY_API_KEY", "").strip()
UA = {"User-Agent": "audio-video-pipeline/1.0"}
PIXABAY_ORIENT = {"landscape": "horizontal", "portrait": "vertical", "square": "all"}


def pexels_videos(q: str, orientation: str) -> list[dict]:
    if not PEXELS:
        return []
    r = requests.get("https://api.pexels.com/videos/search", headers={"Authorization": PEXELS, **UA},
                     params={"query": q, "orientation": orientation, "per_page": 20, "size": "medium"}, timeout=30)
    r.raise_for_status()
    out = []
    for v in r.json().get("videos", []):
        files = [f for f in v["video_files"] if f.get("file_type") == "video/mp4" and f.get("width")]
        out.append({"id": f"pexels-v-{v['id']}", "duration": v["duration"], "files": [
            {"url": f["link"], "w": f["width"], "h": f["height"]} for f in files],
            "credit": f"Video by {v['user']['name']} on Pexels", "page": v["url"]})
    return out


def pixabay_videos(q: str, orientation: str) -> list[dict]:
    if not PIXABAY:
        return []
    r = requests.get("https://pixabay.com/api/videos/", headers=UA,
                     params={"key": PIXABAY, "q": q[:100], "per_page": 20, "safesearch": "true"}, timeout=30)
    r.raise_for_status()
    out = []
    for v in r.json().get("hits", []):
        files = [{"url": f["url"], "w": f["width"], "h": f["height"]} for f in v["videos"].values() if f.get("url")]
        if orientation == "portrait":
            files = [f for f in files if f["h"] > f["w"]] or files
        out.append({"id": f"pixabay-v-{v['id']}", "duration": v["duration"], "files": files,
                    "credit": f"Video by {v['user']} on Pixabay", "page": v["pageURL"]})
    return out


def pexels_photos(q: str, orientation: str) -> list[dict]:
    if not PEXELS:
        return []
    r = requests.get("https://api.pexels.com/v1/search", headers={"Authorization": PEXELS, **UA},
                     params={"query": q, "orientation": orientation, "per_page": 20}, timeout=30)
    r.raise_for_status()
    return [{"id": f"pexels-p-{p['id']}", "url": p["src"]["large2x"], "credit": f"Photo by {p['photographer']} on Pexels",
             "page": p["url"]} for p in r.json().get("photos", [])]


def pixabay_photos(q: str, orientation: str) -> list[dict]:
    if not PIXABAY:
        return []
    r = requests.get("https://pixabay.com/api/", headers=UA,
                     params={"key": PIXABAY, "q": q[:100], "image_type": "photo", "per_page": 20, "safesearch": "true",
                             "orientation": PIXABAY_ORIENT.get(orientation, "all")}, timeout=30)
    r.raise_for_status()
    return [{"id": f"pixabay-p-{p['id']}", "url": p["largeImageURL"], "credit": f"Image by {p['user']} on Pixabay",
             "page": p["pageURL"]} for p in r.json().get("hits", [])]


def best_file(files: list[dict], target_short: int) -> dict | None:
    if not files:
        return None
    short = lambda f: min(f["w"], f["h"])  # noqa: E731
    good = [f for f in files if short(f) >= target_short * 0.95]
    if good:
        return min(good, key=lambda f: f["w"] * f["h"])  # smallest file that is still full quality
    return max(files, key=lambda f: f["w"] * f["h"])


def search(q: str, media: str, orientation: str) -> list[dict]:
    fns = [pexels_videos, pixabay_videos] if media == "video" else [pexels_photos, pixabay_photos]
    results: list[dict] = []
    for fn in fns:
        try:
            results += fn(q, orientation)
        except requests.RequestException as e:
            print(f"   ! {fn.__name__} failed: {e}")
        if results:
            break
    return results


def download(url: str, dest: Path) -> None:
    with requests.get(url, headers=UA, stream=True, timeout=120) as r:
        r.raise_for_status()
        with open(dest, "wb") as f:
            for chunk in r.iter_content(1 << 20):
                f.write(chunk)


def fetch_scene(scene: dict, pdir: Path, orientation: str, target_short: int, used: set[str], credits: dict) -> bool:
    q = scene.get("query", "").strip()
    media = scene.get("media", "video")
    need = scene["end"] - scene["start"]
    queries = [q] + [" ".join(q.split()[:2])] if len(q.split()) > 2 else [q]
    for query in queries:
        for m in ([media, "image"] if media == "video" else [media]):
            hits = [h for h in search(query, m, orientation) if h["id"] not in used]
            if not hits:
                continue
            if m == "video":
                long_enough = [h for h in hits if h["duration"] >= need]
                pick = (long_enough or sorted(hits, key=lambda h: -h["duration"]))[0]
                f = best_file(pick["files"], target_short)
                if not f:
                    continue
                dest = pdir / "assets" / f"scene_{scene['id']:03}.mp4"
                download(f["url"], dest)
                scene.update({"asset": f"assets/{dest.name}", "media": "video", "assetDuration": pick["duration"]})
            else:
                pick = hits[0]
                dest = pdir / "assets" / f"scene_{scene['id']:03}.jpg"
                download(pick["url"], dest)
                scene.update({"asset": f"assets/{dest.name}", "media": "image"})
                scene.pop("assetDuration", None)
            scene["assetId"] = pick["id"]
            used.add(pick["id"])
            credits[pick["id"]] = {"credit": pick["credit"], "page": pick["page"], "scene": scene["id"]}
            print(f"  #{scene['id']:>3} [{scene['media']}] '{query}' -> {dest.name}  ({pick['credit']})")
            return True
    print(f"  #{scene['id']:>3} NO RESULT for '{q}' - give it a broader query")
    return False


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project", nargs="?")
    ap.add_argument("--force", action="store_true", help="re-fetch scenes that already have an asset")
    ap.add_argument("--only", help="comma-separated scene ids")
    ap.add_argument("--search", help="preview search results without downloading")
    ap.add_argument("--media", default="video")
    ap.add_argument("--orientation", default="landscape")
    a = ap.parse_args()

    if not PEXELS and not PIXABAY:
        sys.exit("No API keys. Add PEXELS_API_KEY and/or PIXABAY_API_KEY to .env (see .env.example).")

    if a.search:
        for h in search(a.search, a.media, a.orientation)[:10]:
            print(h["id"], h.get("duration", ""), h["credit"], h["page"])
        return

    pdir = project_dir(a.project)
    tl = read_json(pdir / "timeline.json")
    orientation = tl.get("orientation", "landscape")
    target_short = min(tl["width"], tl["height"])
    credits_path = pdir / "assets" / "credits.json"
    credits = read_json(credits_path) if credits_path.exists() else {}
    only = {int(x) for x in a.only.split(",")} if a.only else None
    used = {s["assetId"] for s in tl["scenes"] if s.get("assetId")}

    missing = 0
    for s in tl["scenes"]:
        if only and s["id"] not in only:
            continue
        if s.get("asset") and not a.force and (pdir / s["asset"]).exists():
            continue
        if not s.get("query"):
            print(f"  #{s['id']:>3} has no query - skipped")
            missing += 1
            continue
        if a.force and s.get("assetId"):
            used.discard(s["assetId"])
        if not fetch_scene(s, pdir, orientation, target_short, used, credits):
            missing += 1
        write_json(pdir / "timeline.json", tl)  # save progress after each scene
    write_json(credits_path, credits)
    print(f"\nDone. {missing} scene(s) still without assets." if missing else "\nAll scenes have assets.")


if __name__ == "__main__":
    main()
