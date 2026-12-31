#!/usr/bin/env bash
# Render an episode to a finished Instagram Reel:  bash engine/build.sh <episode> [workers]
# Voice in episodes/<episode>/audio/voice.* -> word timings -> mix -> frames -> renders/<episode>.mp4
#   ALIGN=1 re-times the words even if words.js exists.  AUDIO_ONLY=1 keeps the last picture and only remixes the sound.
# Work files stay in renders/work/<episode> and are overwritten by the next build.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; KIT="$(cd "$ROOT/../../kit" 2>/dev/null && pwd || true)"
EP="${1:?usage: build.sh <episode> [workers]}"; WORKERS="${2:-4}"; DIR="$ROOT/episodes/$EP"; WORK="$ROOT/renders/work/$EP"
[ -f "$DIR/episode.js" ] || { echo "no such episode: $DIR/episode.js"; exit 1; }
PY="${PYTHON:-$KIT/.venv/bin/python}"; [ -x "$PY" ] || PY=python3
[ -d "$KIT/node_modules/playwright" ] && export NODE_PATH="$KIT/node_modules${NODE_PATH:+:$NODE_PATH}"
mkdir -p "$WORK" "$DIR/audio"
if compgen -G "$DIR/audio/voice.*" >/dev/null && { [ ! -f "$DIR/words.js" ] || [ "${ALIGN:-0}" = 1 ]; }; then echo "== word timings"; "$PY" "$ROOT/audio/align.py" "$DIR"; fi
N=$(node "$ROOT/engine/render.js" "$EP" total); DUR=$(awk "BEGIN{print $N/30}"); echo "== $EP: $N frames, $DUR s"
node "$ROOT/engine/render.js" "$EP" cues > "$DIR/audio/cues.json"; "$PY" "$ROOT/captions/export.py" "$DIR"
echo "== sound"; "$PY" "$ROOT/audio/mix.py" "$DIR" "$DUR"
if [ "${AUDIO_ONLY:-0}" != 1 ] || [ ! -f "$WORK/list.txt" ]; then
  echo "== picture ($WORKERS workers)"; pids=(); list=""
  for ((w = 0; w < WORKERS; w++)); do a=$((N * w / WORKERS)); b=$((N * (w + 1) / WORKERS)); [ "$b" -gt "$a" ] || continue; f=$(printf 'part_%02d.mkv' "$w"); node "$ROOT/engine/render.js" "$EP" frames "$a" "$b" "$WORK/$f" & pids+=($!); list+="file '$f'"$'\n'; done
  for p in "${pids[@]}"; do wait "$p" || { echo "a render worker failed"; exit 1; }; done
  printf '%s' "$list" > "$WORK/list.txt"
fi
echo "== final encode (H.264 High, 14 Mbps, Rec.709, AAC 256k)"
OUT="$ROOT/renders/$EP.mp4"
ffmpeg -v error -y -f concat -safe 0 -i "$WORK/list.txt" -i "$DIR/audio/mix.wav" -map 0:v -map 1:a -vf "format=yuv420p" \
  -c:v libx264 -preset slow -profile:v high -level 4.2 -b:v 14M -minrate 12M -maxrate 16M -bufsize 16M -x264-params "nal-hrd=vbr:qpmin=1" -g 30 -bf 2 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 256k -ar 48000 -frames:v "$N" -t "$DUR" -movflags +faststart "$OUT.part.mp4"
mv "$OUT.part.mp4" "$OUT"
ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,nb_frames,bit_rate,sample_rate,pix_fmt,color_space:format=duration,size -of compact "$OUT"
echo "done: $OUT"
