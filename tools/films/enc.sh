# enc.sh film site : frames -> scroll-ready mp4 (a full picture every 3 frames, so any moment opens at once) and posters
D=${SITE:?set SITE to the folder that holds samples/}/samples/$2
for v in ${3:-w: t:-tall}; do s=${v%%:*}; n=${v#*:}
ffmpeg -v error -y -framerate 30 -i out_$1_$s/%04d.jpg -an -c:v libx264 -preset slow -crf 23 -g 3 -keyint_min 3 -sc_threshold 0 -bf 0 -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart $D/film$n.mp4
ffmpeg -v error -y -i out_$1_$s/0000.jpg -q:v 4 $D/film$n.jpg; done
