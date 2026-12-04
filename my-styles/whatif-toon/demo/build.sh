#!/bin/sh
# Build the reference-style test film: sh build.sh   (Git Bash)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); OUTD=${OUT:-$HERE/../out}; mkdir -p "$OUTD/out"
LIB="/d/Automation/Claude Automation/engines/opuscar"; export LIB
export LEMO_OPUSCAR_HOME="$LIB" PLAYWRIGHT_CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe" LEMO_FETCH=0
cd "$LIB"
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"
"$LIB/.venv/Scripts/python.exe" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/test.mp4" 24 1
ffmpeg -v error -y -ss 14.8 -i "$HERE/test.mp4" -frames:v 1 "$HERE/test.jpg"
echo "done: $HERE/test.mp4"
