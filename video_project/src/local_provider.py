"""Render a structured scene with the workspace's original Three.js cast and sets."""
import argparse
import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "engines" / "opuscar" / "core" / "render"
TEMPLATE = ROOT / "projects" / "speed"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("image", "video"))
    parser.add_argument("request", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    scene = json.loads(args.request.read_text(encoding="utf-8"))
    shot = scene["local_shot"]
    require_token = re.compile(r"[a-zA-Z0-9_+-]+").fullmatch
    if not all(require_token(shot[key]) for key in ("set", "action")):
        parser.error("Set and action must be names from the template renderer.")
    cast = "".join(r["rig"] for r in scene["cast_refs"])
    props = "+".join(r["rig"] for r in scene["prop_refs"])
    columns = ["0", shot["set"], cast, shot["action"], props,
               str(shot.get("value", "")), shot.get("label", "")]
    if any(re.search(r"[|\r\n]", item) for item in columns):
        parser.error("The renderer's shot fields cannot contain pipes or line breaks.")
    env = os.environ.copy()
    ffmpeg = env.get("TOON_FFMPEG", "ffmpeg")
    ffmpeg_path = shutil.which(ffmpeg)
    if not ffmpeg_path:
        parser.error("Install FFmpeg or set TOON_FFMPEG.")
    env["PATH"] = str(Path(ffmpeg_path).parent) + os.pathsep + env["PATH"]
    with TemporaryDirectory(prefix="scene-", dir=args.output.parent) as folder:
        project = Path(folder)
        for name in ("index.html", "film.js", "world.js", "cast.js", "set.js", "overlay.js"):
            shutil.copyfile(TEMPLATE / name, project / name)
        page = project / "index.html"
        page.write_text(page.read_text(encoding="utf-8").replace(' src="audio.mp3"', ""), encoding="utf-8")
        film = project / "film.js"
        source = film.read_text(encoding="utf-8")
        source = re.sub(r"^  const stamp=storySections.*\n", "", source, flags=re.MULTILINE)
        source = re.sub(r"^  if\(t>duration-\.17\).*\n", "", source, flags=re.MULTILINE)
        if shot["action"] == "overtake":
            anchor = "  if(a==='ride'&&!background)"
            if source.count(anchor) != 1:
                parser.error("The template renderer's movement hook has changed.")
            movement = """  if(a==='overtake'&&!background){
    x=i===0?mix(-1.45,1.65,u):mix(-.3,.54,u);
    z=i===0?.14:-.68;
    activity=i===0?1:.36;
    rotation=1.02;
    lean=i===0?.19:.02;
  }
"""
            source = source.replace(anchor, movement + anchor)
        film.write_text(source, encoding="utf-8")
        (project / "project.json").write_text(json.dumps({"duration": scene["duration"]}), encoding="utf-8")
        (project / "shots.txt").write_text("|".join(columns) + "\n", encoding="utf-8")
        if args.stage == "image":
            time = f"{scene['duration'] / 2:.4f}"
            subprocess.run(["node", str(ENGINE / "still.mjs"), str(project), time,
                            "--out", str(project), "--size", "960x540"], env=env, check=True)
            subprocess.run([ffmpeg_path, "-v", "error", "-y", "-i", str(project / f"t_{time}.jpg"),
                            str(args.output)], env=env, check=True)
        else:
            subprocess.run(["node", str(ENGINE / "video.mjs"), str(project),
                            "--fps", "25", "--workers", "1", "--size", "1920x1080",
                            "--out", str(args.output)], env=env, check=True)


if __name__ == "__main__":
    main()
