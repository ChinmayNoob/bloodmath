#!/bin/sh
# Makes the whole film: out/bloodmath-trailer.mp4. Needs Blood, Node 22, ffmpeg and Playwright's headless Chrome (or CHROME=path).
# About 40 minutes on eight threads and 8 GB of disk. Finished frames are kept, so it can be stopped and run again.
set -eu
cd "$(dirname "$0")"; FF=${FF:-ffmpeg}; JOBS=${JOBS:-7}; LAST=1619
if [ "${1:-}" = one ]; then
  [ -s "out/f/$2.png" ] && exit 0
  D=$(mktemp -d out/r.XXXXXX); ./out/draw 2304 1296 "$2" $(($2+1)) 1 out/h "$D"
  "$FF" -nostdin -v error -y -f rawvideo -pix_fmt rgb24 -s 2304x1296 -i "$D/$2.rgb" -vf scale=1920:1080:flags=lanczos "$D/a.png"
  mv "$D/a.png" "out/f/$2.png"; : > "$D/$2.rgb"; exit
fi
mkdir -p out/h out/f out/t out/all out/w
# 1. Carve the wall, the logo and its brush strokes, and set the words.
node prep/wall.mjs > out/glyphs.txt
node prep/words.mjs out/t
# 2. Compile.
for p in sim:flow draw:wall; do (cd "${p%:*}"; BLOOD_CPU=native blood build "${p#*:}.main" -o "../out/${p%:*}"); done
# 3. Run the blood. The wall and the name are separate, so they run side by side.
[ -s out/h/1079.h16 ] || ./out/sim 0 1080 out/h & [ -s out/h/$LAST.h16 ] || ./out/sim 1080 $((LAST+1)) out/h & wait
# 4. Draw.
seq 0 $LAST | nice -n 5 xargs -P "$JOBS" -n 1 ./build.sh one
# 5. Play the score.
./score/build.sh
# 6. Join.
"$FF" -nostdin -v error -y -f lavfi -i color=black@0:s=1920x1080,format=rgba -frames:v 1 out/none.png
i=0; while [ $i -le $LAST ]; do n=$(printf %04d $i); ln -sf ../f/$i.png out/all/$n.png; if [ -s out/t/$i.png ]; then ln -sf ../t/$i.png out/w/$n.png; else ln -sf ../none.png out/w/$n.png; fi; i=$((i+1)); done
"$FF" -nostdin -v error -y -framerate 60 -i out/all/%04d.png -framerate 60 -i out/w/%04d.png -i out/score.wav -filter_complex "[0][1]overlay=0:0:format=rgb,fade=t=out:st=26.4:d=0.5,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" -map "[v]" -map 2:a -c:v libx264 -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -t 27 out/bloodmath-trailer.mp4
ls -l out/bloodmath-trailer.mp4
