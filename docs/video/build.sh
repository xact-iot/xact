#!/usr/bin/env bash
# Builds one XACT explainer video:  docs/video/build.sh episodes/00-explainer.js
# Needs XACT running on 127.0.0.1:8080 and a login in build/video/.credentials
# (XACT_VIDEO_USER=..., XACT_VIDEO_PASSWORD=...). Uses the same tools as the
# Traffic Studio tutorials, under ~/.local/share/ts-video (Kokoro, ffmpeg,
# Playwright); see README.md.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
tools="${XACT_VIDEO_HOME:-$HOME/.local/share/ts-video}"
py="$tools/venv/bin/python"
ffmpeg="$tools/bin/ffmpeg"
export XACT_VIDEO_CHROME="${XACT_VIDEO_CHROME:-$(ls -d "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux64/chrome 2>/dev/null | sort -V | tail -1)}"

episode="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
name="$(basename "$episode" .js)"
out="$root/build/video/$name"
mkdir -p "$out/clips" "$out/assets"

echo "== $name: stills"
# Screenshots from this repository and frames from the companion projects'
# own videos, scaled for the cards.
still() { [ -s "$out/assets/$2" ] || "$ffmpeg" -hide_banner -loglevel error -y -i "$1" -vf "scale='min(1800,iw)':-2" -q:v 3 "$out/assets/$2"; }
frame() { [ -s "$out/assets/$3" ] || "$ffmpeg" -hide_banner -loglevel error -y -ss "$2" -i "$1" -frames:v 1 -vf "scale=1600:-2" -q:v 3 "$out/assets/$3"; }
for f in "$root"/screenshots/*.png; do still "$f" "$(basename "$f" .png).jpg"; done
ts="$root/../traffic-studio"
bus="$root/../fleet-tracking/artifacts/public-bus-explainer"
if [ -f "$ts/build/video/00-overview/00-overview.mp4" ]; then
  for s in 75 150 200 260; do frame "$ts/build/video/00-overview/00-overview.mp4" "$s" "ts-$s.jpg"; done
fi
for i in 0 1 4 5; do [ -f "$bus/preview-0$i.png" ] && still "$bus/preview-0$i.png" "bus-$i.jpg"; done

echo "== $name: narration"
node "$here/tools/record.js" lines "$episode" "$out/lines.json"
"$py" -I "$here/tools/narrate.py" lines "$out/lines.json" "$out/clips" > "$out/durations.json" 2> >(grep -v -i warning >&2)

echo "== $name: recording"
node "$here/tools/record.js" record "$episode" "$out/durations.json" "$out"
"$py" -I "$here/tools/narrate.py" mix "$out/timeline.json" "$out/clips" "$out/narration.wav"

echo "== $name: encoding"
title="$(node -e "console.log(require(process.argv[1]).title)" "$episode")"
duration="$(node -e "console.log(require(process.argv[1]).duration)" "$out/timeline.json")"
"$ffmpeg" -hide_banner -loglevel error -y \
  -f concat -safe 0 -i "$out/frames.ffconcat" -i "$out/narration.wav" -i "$out/subtitles.srt" \
  -map 0:v -map 1:a -map 2:s \
  -vf "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 18 -tune animation \
  -c:a aac -b:a 160k -c:s mov_text -metadata:s:s:0 language=eng \
  -metadata title="XACT – $title" -movflags +faststart -t "$duration" \
  "$out/$name.mp4"
cp "$out/subtitles.srt" "$out/$name.srt"
echo "== $out/$name.mp4"
