#!/bin/sh
# The score, on the game's own instruments, to ../out/score.wav
set -eu
cd "$(dirname "$0")"; FF=${FF:-ffmpeg}; mkdir -p ../out
for f in sound tune; do sed 's/^namespace bloodmath/namespace score/' ../../$f.blood > $f.blood; done
for n in slam thud thud-2 tick tick-2 latch swell; do "$FF" -nostdin -v error -y -i sfx/$n.wav -ac 1 -ar 48000 -f f32le $n.f32; done
blood build score.main -o score.bin; ./score.bin
R="-f f32le -ar 48000 -ac 2"
"$FF" -nostdin -v error -y $R -i dry.f32 $R -i far.f32 $R -i hall.f32 -filter_complex "[1][2]afir=gtype=none,volume=0.03,highpass=f=70,lowpass=f=7500[w];[0][w]amix=inputs=2,volume=1.0,highpass=f=28,alimiter=limit=0.84:attack=3:release=70:level=0,afade=t=out:st=26.5:d=0.5,atrim=0:27" -c:a pcm_s24le ../out/score.wav
