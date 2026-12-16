# Explainer video

A narrated overview of XACT for prospective users, generated from a script
so it can be rebuilt when the interface changes. It uses the same pipeline
as the Traffic Studio tutorials (`../traffic-studio/docs/video`).

`episodes/00-explainer.js` is a list of steps. A step has a line of
narration (`say`) and the actions performed while it is spoken (`do`):
screencasts of a running XACT, and cards with text or screenshots.

```bash
docs/video/build.sh docs/video/episodes/00-explainer.js
```

1. Prepares stills: `screenshots/*.png` from this repository, frames from
   the Traffic Studio overview video (`../traffic-studio/build/video/00-overview/00-overview.mp4`)
   and the fleet-tracking bus explainer previews
   (`../fleet-tracking/artifacts/public-bus-explainer/preview-0*.png`).
2. Synthesizes each narration line with Kokoro TTS (`tools/narrate.py`),
   reusing clips whose text has not changed.
3. Drives XACT in headless Chromium with Playwright (`tools/record.js`),
   pacing each step by its narration, capturing 1920×1080 frames.
4. Mixes the narration, writes subtitles, and encodes an H.264/AAC MP4 with
   a soft subtitle track to `build/video/00-explainer/00-explainer.mp4`
   (plus a separate `.srt`).

## Before building

- XACT running on `http://127.0.0.1:8080/xact/` with the demo data (the
  scenes use the WaterWorks, Buses, Tag Calcs, Testing and Help dashboards
  of the `default` organisation).
- The water network simulation running, so tag values are live. The full
  demo (`demo/run.sh`) does this; it needs MQTT credentials that match the
  local organisation's ingest key.
- A login in `build/video/.credentials` (gitignored):

  ```
  XACT_VIDEO_USER=admin
  XACT_VIDEO_PASSWORD=...
  ```

The recording changes nothing: edit mode is left without saving and the
theme change only affects the recording browser.

## Requirements

Shared with the Traffic Studio tutorials, under `~/.local/share/ts-video`
(override with `XACT_VIDEO_HOME`): a Python venv with `kokoro-onnx` and
`soundfile`, the Kokoro model files in `models/`, a static `ffmpeg` in
`bin/`, and the `playwright` npm package in `node/`. Chromium comes from
`~/.cache/ms-playwright` (override with `XACT_VIDEO_CHROME`).

## Voice

Kokoro `bm_lewis` (`XACT_VIDEO_VOICE`, `XACT_VIDEO_SPEED`). Words the voice
gets wrong go in `pronunciations.json` as IPA; "XACT" is said "exact".
Write numbers in words in narration.

## Checking actions quickly

Record with zero narration time and look at the frames:

```bash
node docs/video/tools/record.js lines docs/video/episodes/00-explainer.js /tmp/lines.json
node -e "const l=require('/tmp/lines.json');console.log(JSON.stringify(Object.fromEntries(l.map(x=>[x.id,0]))))" > /tmp/zero.json
mkdir -p /tmp/dry && ln -sfn "$PWD/build/video/00-explainer/assets" /tmp/dry/assets
node docs/video/tools/record.js record docs/video/episodes/00-explainer.js /tmp/zero.json /tmp/dry
```

`XACT_VIDEO_UNTIL=<step id>` stops before that step. A failing step saves
`error.png` in the output directory.
