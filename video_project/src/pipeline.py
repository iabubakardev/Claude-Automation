"""Narration-led animation planning, asset handoff, review and assembly."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[2] / "tools"
sys.path.insert(0, str(TOOLS))
from common import read_json, write_json

FPS = 25
CHECKS = ("cast", "identity", "action", "props", "location", "camera",
          "spoken_coverage", "continuity", "artifacts")
FIELDS = ("action", "expression", "movement", "shot", "camera_move", "lighting",
          "background", "animation", "transition")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=path.parent, prefix=".writing-") as folder:
        pending = Path(folder) / path.name
        write_json(pending, data)
        pending.replace(path)


def run(command):
    return subprocess.run([str(x) for x in command], check=True)


def probe(path):
    require(path.is_file(), f"Missing media: {path}")
    command = [os.getenv("TOON_FFPROBE", "ffprobe"), "-v", "error",
               "-show_streams", "-show_format", "-of", "json", str(path)]
    return json.loads(subprocess.check_output(command))


def ffmpeg(*args):
    run([os.getenv("TOON_FFMPEG", "ffmpeg"), "-hide_banner", "-v", "error", "-y", *args])


def digest(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def canon(value):
    return "".join(c for c in value.casefold() if c.isalnum())


def transcribe(audio, output, model_name, language, allow_download):
    import numpy as np
    from transcribe import load_model

    command = [os.getenv("TOON_FFMPEG", "ffmpeg"), "-v", "error", "-i", str(audio),
               "-map", "0:a:0", "-f", "f32le", "-ac", "1", "-ar", "16000", "-"]
    samples = np.frombuffer(subprocess.check_output(command), dtype=np.float32).copy()
    model = load_model(model_name, cpu=True, allow_download=allow_download)
    segments, info = model.transcribe(samples, language=language, word_timestamps=True, vad_filter=True)
    words = [{"text": word.word.strip(), "start": round(word.start, 3), "end": round(word.end, 3)}
             for segment in segments for word in segment.words or [] if word.word.strip()]
    save(output, {"language": info.language, "words": words, "method": "Whisper word estimates"})


def analyze(project, audio, script, transcript):
    metadata = probe(audio)
    require(any(stream["codec_type"] == "audio" for stream in metadata["streams"]),
            "The narration input requires an audio stream.")
    duration = float(metadata["format"]["duration"])
    source = read_json(transcript)
    words = source["words"]
    previous = 0
    for word in words:
        require(previous <= word["start"] <= word["end"] <= duration,
                f"Invalid or overlapping word timing: {word}")
        previous = word["end"]
    require(words, "The timing transcript contains no words.")

    # Convention: one complete script sentence per line. Empty lines delimit paragraphs.
    sentences = []
    cursor = 0
    paragraph = 1
    for line in script.read_text(encoding="utf-8-sig").splitlines():
        if not line.strip():
            paragraph += 1
            continue
        target = canon(line)
        start = cursor
        match = ""
        while cursor < len(words) and len(match) < len(target):
            match += canon(words[cursor]["text"])
            cursor += 1
        require(match == target and cursor > start,
                f"Script and timed transcript differ near word {start + 1}: {line.strip()}")
        sentences.append({"id": f"S{len(sentences) + 1:03}", "paragraph": paragraph,
                          "text": line.strip(), "start": words[start]["start"],
                          "end": words[cursor - 1]["end"], "first_word": start,
                          "last_word": cursor - 1})
    require(cursor == len(words), "The timed transcript includes speech beyond the script.")
    analysis = project / "analysis"
    save(analysis / "word_timestamps.json", words)
    save(analysis / "narration_transcript.json", {
        "audio": str(audio.resolve()), "audio_sha256": digest(audio), "duration": duration,
        "language": source.get("language"), "sentences": sentences,
        "pauses": [{"start": left["end"], "end": right["start"]} for left, right in
                   zip(words, words[1:]) if right["start"] - left["end"] >= .30],
        "words_per_minute": round(len(words) * 60 / duration, 1),
        "timing_source": str(transcript.resolve())
    })


def references(project, library, kind, keys):
    records = []
    for key in keys:
        record = library[kind][key]
        require(record["description"].strip() and record["references"],
                f"{kind}/{key} requires a description and reference assets.")
        files = [project / name for name in record["references"]]
        require(all(file.is_file() for file in files), f"Missing reference for {kind}/{key}")
        records.append({"id": key, **record, "references": [str(file.resolve()) for file in files],
                        "reference_sha256": [digest(file) for file in files]})
    return records


def plan(project, beats_path, library_path, style_path):
    analysis = project / "analysis"
    voice = read_json(analysis / "narration_transcript.json")
    words = read_json(analysis / "word_timestamps.json")
    beats = read_json(beats_path)
    library = read_json(library_path)
    style = style_path.read_text(encoding="utf-8")
    require(style.strip() and beats, "A style guide and semantic beats are required.")
    scenes = []
    last_word = -1
    sentences = {s["id"]: s for s in voice["sentences"]}
    for beat in beats:
        sentence = sentences[beat["sentence_id"]]
        first, last = beat["first_word"], beat["last_word"]
        require(last_word + 1 == first <= last and
                sentence["first_word"] <= first <= last <= sentence["last_word"],
                f"Beat words must cover the transcript in order and stay in {sentence['id']}.")
        last_word = last
        require(all(beat.get(key, "").strip() for key in FIELDS), f"Incomplete direction for word {first}.")
        cast = references(project, library, "characters", beat["characters"])
        place, = references(project, library, "environments", [beat["environment"]])
        props = references(project, library, "props", beat["props"])
        direction = "\n".join(f"{key.replace('_', ' ')}: {beat[key]}" for key in FIELDS)
        scene = {**beat, "id": f"SC{len(scenes) + 1:04}", "narration": sentence["text"],
                 "spoken_words": " ".join(word["text"] for word in words[first:last + 1]),
                 "audio_start": words[first]["start"], "audio_end": words[last]["end"],
                 "cast_refs": cast, "environment_ref": place, "prop_refs": props,
                 "prompt": f"{style}\n\n{direction}\n"
                           + "\n".join(f"{r['id']}: {r['description']}" for r in [place, *cast, *props])
                           + "\nShow this part of the narration: "
                           + " ".join(word["text"] for word in words[first:last + 1])}
        scenes.append(scene)
    require(last_word == len(words) - 1, "Uncovered narration at the end of the plan.")
    # A reveal begins on the first frame at or after its spoken cue.
    boundaries = [0, *(math.ceil(s["audio_start"] * FPS - 1e-9) for s in scenes[1:]),
                  math.ceil(voice["duration"] * FPS - 1e-9)]
    for scene, first, last in zip(scenes, boundaries, boundaries[1:]):
        require(first < last, f"{scene['id']} is shorter than the 25 fps timeline can represent.")
        scene.update(start_frame=first, end_frame=last, duration=(last - first) / FPS)
    save(analysis / "narration_beats.json", beats)
    save(analysis / "scene_plan.json", {
        "fps": FPS, "narration": voice["audio"], "narration_sha256": voice["audio_sha256"],
        "duration": voice["duration"], "scenes": scenes,
    })


def generate(project, scene_plan, provider_path, selected):
    provider = read_json(provider_path)
    require(set(selected) <= {scene["id"] for scene in scene_plan["scenes"]}, "Unknown scene ID.")
    for scene in scene_plan["scenes"]:
        scene_id = scene["id"]
        if selected and scene_id not in selected:
            continue
        request = project / "generated" / "requests" / f"{scene_id}.json"
        keyframe = project / "generated" / "keyframes" / f"{scene_id}.png"
        clip = project / "generated" / "scene_videos" / f"{scene_id}.mp4"
        save(request, scene)
        for stage, target in (("image", keyframe), ("video", clip)):
            argv = provider[stage]
            require(isinstance(argv, list) and argv and all(isinstance(arg, str) for arg in argv),
                    f"Configure a command array for provider stage {stage}.")
            target.parent.mkdir(parents=True, exist_ok=True)
            with TemporaryDirectory(dir=target.parent, prefix=".generating-") as folder:
                pending = Path(folder) / target.name
                values = {"request": str(request), "output": str(pending), "keyframe": str(keyframe)}
                run([arg.format_map(values) for arg in argv])
                probe(pending)
                pending.replace(target)


def scene_fingerprint(scene):
    return hashlib.sha256(json.dumps(scene, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def direct(project, library, style, provider, output):
    analysis = project / "analysis"
    request = analysis / "direction_request.json"
    save(request, {
        "transcript": read_json(analysis / "narration_transcript.json"),
        "words": read_json(analysis / "word_timestamps.json"),
        "library": read_json(library),
        "style": style.read_text(encoding="utf-8"),
        "direction_fields": FIELDS,
        "instruction": "Return a JSON array of ordered beats, one per distinct visible action. "
                       "Use sentence_id and inclusive zero-based first_word/last_word indices. "
                       "Cover each word exactly once without crossing sentence boundaries. "
                       "Use library IDs for characters (array), environment (one ID), and props (array). "
                       "Describe literal visible actions in the direction fields. "
                       "Place reveals only at their narrated cues. Include sound_effects when assets "
                       "are available, with asset, offset and gain. Use only hard cuts."
    })
    argv = read_json(provider)["direction"]
    require(isinstance(argv, list) and argv and all(isinstance(arg, str) for arg in argv),
            "Configure a command array for provider stage direction.")
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    pending = output.with_stem(output.stem + ".pending")
    pending.unlink(missing_ok=True)
    run([arg.format(request=request, output=pending) for arg in argv])
    plan(project, pending, library, style)
    pending.replace(output)


def review(project, scene_plan, evidence_path):
    evidence = read_json(evidence_path) if evidence_path else {}
    results = {}
    for scene in scene_plan["scenes"]:
        scene_id = scene["id"]
        clip = project / "generated" / "scene_videos" / f"{scene_id}.mp4"
        editorial = evidence.get(scene_id, {})
        current_plan = scene_fingerprint(scene)
        result = {"plan_sha256": current_plan, "clip_sha256": None, "errors": []}
        errors = result["errors"]
        results[scene_id] = result
        if not clip.is_file():
            errors.append("Missing clip")
            continue
        result["clip_sha256"] = digest(clip)
        try:
            info = probe(clip)
            streams = [s for s in info["streams"] if s["codec_type"] == "video"]
            require(len(streams) == 1, "Expected one video stream.")
            stream, = streams
            require(stream["width"] * 9 == stream["height"] * 16, "Expected 16:9 footage.")
            length = float(stream.get("duration", info["format"]["duration"]))
            require(length + .001 >= scene["duration"], "Clip is shorter than its scene.")
            ffmpeg("-xerror", "-i", clip, "-map", "0:v:0", "-f", "null", "-")
        except (ValueError, KeyError, subprocess.CalledProcessError) as error:
            errors.append(str(error))
        if editorial.get("plan_sha256") != current_plan or editorial.get("clip_sha256") != result["clip_sha256"]:
            errors.append("Semantic review required for this version of the plan and clip.")
        else:
            errors.extend(f"Review failed: {key}" for key in CHECKS if editorial.get(key) is not True)
    qc = project / "quality_control"
    save(qc / "scene_validation.json", results)
    save(qc / "synchronization_report.json", [
        {"id": s["id"], "first_frame": s["start_frame"], "last_frame_exclusive": s["end_frame"],
         "audio_start": s["audio_start"], "audio_end": s["audio_end"],
         "onset_offset_seconds": s["start_frame"] / FPS - s["audio_start"]}
        for s in scene_plan["scenes"]])
    save(qc / "character_consistency_report.json", {
        s["id"]: {"characters": s["characters"], "approved": not results[s["id"]]["errors"]}
        for s in scene_plan["scenes"]})
    return all(not result["errors"] for result in results.values())


def render(project, scene_plan, evidence, music):
    narration = Path(scene_plan["narration"])
    require(digest(narration) == scene_plan["narration_sha256"], "Narration changed after planning.")
    require(review(project, scene_plan, evidence), "See quality_control/scene_validation.json.")
    out = project / "output"
    temp = out / "work"
    temp.mkdir(parents=True, exist_ok=True)
    sound = []
    for scene in scene_plan["scenes"]:
        name = scene["id"]
        frames = scene["end_frame"] - scene["start_frame"]
        clip = project / "generated" / "scene_videos" / f"{name}.mp4"
        ffmpeg("-i", clip, "-an", "-vf", "fps=25,scale=1920:1080:flags=lanczos,setsar=1",
               "-frames:v", frames, "-c:v", "libx264", "-preset", "fast", "-crf", "18",
               "-pix_fmt", "yuv420p", temp / f"{name}.mp4")
        for cue in scene.get("sound_effects", []):
            offset, gain = cue["offset"], cue.get("gain", .12)
            require(0 <= offset < scene["duration"] and 0 <= gain <= .25, f"Invalid SFX cue in {name}")
            sound.append((project / cue["asset"], scene["start_frame"] / FPS + offset, gain))
    manifest = temp / "concat.txt"
    manifest.write_text("".join(f"file '{s['id']}.mp4'\n" for s in scene_plan["scenes"]), encoding="ascii")
    inputs = ["-f", "concat", "-safe", "1", "-i", manifest, "-i", narration]
    if music:
        sound.append((music, 0, .07))
    filters = ["[1:a]aformat=sample_rates=48000:channel_layouts=stereo[voice]"]
    mix = "[voice]"
    for i, (asset, at, gain) in enumerate(sound, 2):
        require(asset.is_file(), f"Missing sound asset: {asset}")
        inputs.extend(["-i", asset])
        filters.append(f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                       f"volume={gain},adelay={round(at * 1000)}:all=1[a{i}]")
        mix += f"[a{i}]"
    filters.append(f"{mix}amix=inputs={len(sound)+1}:duration=first:normalize=0,"
                   "alimiter=limit=0.98:level=false:latency=true[a]" if sound else "[voice]anull[a]")
    pending = temp / "final.mp4"
    ffmpeg(*inputs, "-filter_complex", ";".join(filters), "-map", "0:v", "-map", "[a]",
           "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", pending)
    result = probe(pending)
    video, = [s for s in result["streams"] if s["codec_type"] == "video"]
    audio, = [s for s in result["streams"] if s["codec_type"] == "audio"]
    require((video["width"], video["height"], video["avg_frame_rate"], video["codec_name"],
             audio["codec_name"]) == (1920, 1080, "25/1", "h264", "aac"), "Unexpected export format.")
    require(abs(float(audio["duration"]) - scene_plan["duration"]) < 1 / FPS and
            int(video["nb_frames"]) == scene_plan["scenes"][-1]["end_frame"], "Export duration mismatch.")
    ffmpeg("-xerror", "-i", pending, "-f", "null", "-")
    pending.replace(out / "final_video.mp4")
    save(project / "quality_control" / "export.json", result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    commands = parser.add_subparsers(dest="command", required=True)
    timing = commands.add_parser("transcribe")
    timing.add_argument("--audio", required=True, type=Path)
    timing.add_argument("--output", required=True, type=Path)
    timing.add_argument("--model", default="auto")
    timing.add_argument("--language")
    timing.add_argument("--allow-download", action="store_true")
    for name, required, optional in (
        ("analyze", ("audio", "script", "transcript"), ()),
        ("direct", ("library", "style", "provider", "output"), ()),
        ("plan", ("beats", "library", "style"), ()),
        ("generate", ("provider",), ()),
        ("review", (), ("evidence",)),
        ("render", ("evidence",), ("music",)),
    ):
        command = commands.add_parser(name)
        for arg in (*required, *optional):
            command.add_argument(f"--{arg}", required=arg in required, type=Path)
        if name == "generate":
            command.add_argument("--scene", action="append", default=[], help="Regenerate a single scene ID.")
    args = parser.parse_args()
    project = args.project.resolve()
    if args.command == "transcribe":
        transcribe(args.audio, args.output, args.model, args.language, args.allow_download)
    elif args.command == "analyze":
        analyze(project, args.audio, args.script, args.transcript)
    elif args.command == "plan":
        plan(project, args.beats, args.library, args.style)
    elif args.command == "direct":
        direct(project, args.library, args.style, args.provider, args.output)
    else:
        scene_plan = read_json(project / "analysis" / "scene_plan.json")
        if args.command == "generate":
            generate(project, scene_plan, args.provider, args.scene)
        elif args.command == "review":
            return 0 if review(project, scene_plan, args.evidence) else 1
        else:
            render(project, scene_plan, args.evidence, args.music)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
