#!/bin/sh
# Katha reel shadow-puppet prototype: sh shadow_v3/build.sh  (audio = the posted Nachiketa reel's narration + v2 music mix)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-/c/Thornbyte/lemo-opuscar}; cd "$LIB"   # needs the Lemo-Opuscar library (core/render tools, /core/lib.js)
[ -d /c/Thornbyte/tools/ffmpeg-9.1-essentials_build/bin ] && PATH="/c/Thornbyte/tools/ffmpeg-9.1-essentials_build/bin:$PATH"
python "$HERE/tools/plan_reel.py"
node core/render/video.mjs "$HERE" --fps 30 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "${MIX:-$HERE/../stories/nachiketa/audio/mix.wav}" "$HERE/nachiketa_shadow_reel.mp4" 30 1
