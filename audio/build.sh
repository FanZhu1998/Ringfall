#!/bin/sh
# makes every sound and every bar of music from scratch, then hands the new files and their timings to the game.
# Needs gcc, ffmpeg and python3 with numpy, scipy and pillow. Takes a few minutes. Give it "effects" or "music" to make only those
set -e; cd "$(dirname "$0")"; what=${1:-all}
if [ "$what" != music ]; then
  (cd effects && gcc -O3 -shared -fPIC dsp.c -o libdsp.so -lm && python3 bank.py && ffmpeg -y -loglevel error -i sounds.wav -c:a libmp3lame -b:a 128k -joint_stereo 1 -map_metadata -1 -id3v2_version 0 ../../sounds.mp3)
fi
if [ "$what" != effects ]; then
  (cd music && gcc -O3 -shared -fPIC studio.c -o libstudio.so -lm && for t in fight1 fight2 boss; do python3 $t.py; done && python3 pack.py && mv fight1.mp3 fight2.mp3 boss.mp3 ../..)
fi
python3 tables.py; sh ../build.sh
