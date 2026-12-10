#!/usr/bin/env bash
# 붕어빵 쇼츠 조립: clips/01~06.mp4 + song.mp3 -> fishbread.mp4
set -euo pipefail
cd "$(dirname "$0")"

DUR=(2.5 2.5 2.5 2.5 2.5 2.5)          # 컷별 길이(초)
CAPS=("Ta-da! 🐟" "Fish bread!" "Hot! Fuu, fuu~ 💨" "HOT HOT! 🔥" "Nom nom nom 🐟" "Yummy! 😋")
FONT="${FONT:-$(fc-match -f '%{file}' 'sans:bold' 2>/dev/null || true)}"
SONG="${SONG:-song.mp3}"
OUT="${OUT:-fishbread.mp4}"
W=1080; H=1920; FPS=30

inputs=(); filt=""; total=0
for i in "${!DUR[@]}"; do
  n=$(printf '%02d' $((i+1))); f="clips/$n.mp4"
  [[ -f $f ]] || { echo "없음: $f" >&2; exit 1; }
  inputs+=(-i "$f")
  d=${DUR[$i]}
  # 이모지는 일반 글꼴로 안 그려지므로 자막에서는 뺀다 (CapCut에서는 이모지 그대로 사용 가능)
  txt=$(printf '%s' "${CAPS[$i]}" | LC_ALL=C sed 's/[^ -~]//g; s/ *$//' | sed "s/[:']/\\\\&/g")
  cap=""
  if [[ -z ${NO_CAPTIONS:-} && -n $FONT ]]; then
    cap=",drawtext=fontfile='$FONT':text='$txt':fontsize=110:fontcolor=white:borderw=10:bordercolor=0x5a3a1a:x=(w-tw)/2:y=h*0.13"
  fi
  filt+="[$i:v]scale=$W:$H:force_original_aspect_ratio=increase,crop=$W:$H,fps=$FPS,setsar=1,trim=0:$d,setpts=PTS-STARTPTS$cap[v$i];"
  total=$(awk -v a="$total" -v b="$d" 'BEGIN{print a+b}')
done
for i in "${!DUR[@]}"; do filt+="[v$i]"; done
filt+="concat=n=${#DUR[@]}:v=1:a=0[v]"

audio=(); amap=()
if [[ -f $SONG ]]; then
  audio=(-i "$SONG")
  fo=$(awk -v t="$total" 'BEGIN{print t-0.5}')
  filt+=";[${#DUR[@]}:a]atrim=0:$total,afade=t=in:d=0.1,afade=t=out:st=$fo:d=0.5,aresample=44100[a]"
  amap=(-map "[a]" -c:a aac -b:a 160k)
else
  echo "참고: $SONG 없음 → 소리 없이 만듭니다" >&2
fi

ffmpeg -y -hide_banner -loglevel error "${inputs[@]}" "${audio[@]}" \
  -filter_complex "$filt" -map "[v]" "${amap[@]}" \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart \
  -t "$total" "$OUT"
echo "완성: $OUT (${total}초)"
