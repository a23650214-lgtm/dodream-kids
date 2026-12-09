set -e
cd "$(dirname "$0")"
export NODE_PATH=$(npm root -g) PAGE=shorts.html VW=1080 VH=1920
O=/home/user/dodream-kids/jinglebells/shorts
n=0
for seg in "0 33.46" "33.46 62.52" "62.52 86.424"; do
  n=$((n+1)); set -- $seg
  T0=$1 T1=$2 node render.js video raw_s$n.mp4 30 2>&1 | tail -1
  ffmpeg -v error -y -i raw_s$n.mp4 -c:v libx264 -preset medium -crf 22 -c:a aac -b:a 192k -movflags +faststart $O/short_$n.mp4
  ffprobe -v error -show_entries format=duration,size -of compact $O/short_$n.mp4
done
