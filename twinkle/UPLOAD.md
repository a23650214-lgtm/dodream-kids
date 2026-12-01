# ⭐ EP03 Twinkle Twinkle Little Star — 업로드 패키지

> 🎵 **아기 노래 버전.** 주인공 아기가 Twinkle 멜로디를 가사 없이 "와~ 와~ / 음~ 음~"으로 부른다. 자막은 없다.
> 목소리는 클립 속 아기 원본 소리("Wow", 웃음, "Hmm")에서 뽑아 멜로디에 맞췄다(`tools/babysing.py`). 반주는 F장조 오르골이다(`tools/music_bed_F.py`).

## 파일
| 파일 | 설명 |
|---|---|
| `ep03_twinkle_twinkle_little_star.mp4` | ⭐ 최종 영상 · 1080×1920 · 28.9초 · 아기 노래(가사 없음) + 오르골 반주 · -14 LUFS |
| `thumb_star_top.jpg` | ⭐ 추천 썸네일: 목마를 탄 아기가 꼭대기에 별을 꽂는 장면 |
| `thumb_wow.jpg` | 썸네일 후보 2: 손끝에서 별이 켜지고 "우와" 하는 장면 |
| `thumb_glow_tree.jpg` | 썸네일 후보 3: 트리 전체에 불이 켜진 장면 |

## 제목 (하나 골라서 사용)
1. `Twinkle Twinkle Little Star ⭐ Light Up the Christmas Tree! #shorts` ⭐ 추천
2. `Daddy, Help Me Reach the Star! 🎄⭐ #shorts`
3. `Point & Twinkle! Magic Christmas Stars ✨ #shorts`

## 설명
```
Twinkle, twinkle, little star ⭐
Point... and the stars light up! ✨
But the top is too high! 🎄
Daddy, up we go! 💛
And look... the sky star winks back! 🌠

Sing along with DoDream this Christmas! 🎄
Can you point to the stars too? 👆⭐

🎵 Twinkle Twinkle Little Star (Traditional) · Arranged by DoDream

#shorts #twinkletwinklelittlestar #christmas #nurseryrhymes #kidssongs #toddler #christmastree #dodream
```

## 태그
```
twinkle twinkle little star, nursery rhymes, christmas tree, christmas for kids, kids songs, toddler songs, sing along, lullaby, daddy and baby, 3d animation, dodream
```

## 업로드 설정
- [ ] 시청자층: **"예, 아동용입니다"**
- [ ] 변경되거나 합성된 콘텐츠: **아니요**
  - 3D 애니메이션이고, 노래 목소리도 실제 인물 행세를 하지 않는다.
- [ ] 언어: 영어
- [ ] 재생목록: **"Christmas with DoDream 🎄"** (EP02와 같은 재생목록)
- [ ] 확인(Checks) 단계에서 **저작권 문제 없음**을 확인한다.
  - 노래의 멜로디와 가사는 퍼블릭 도메인이다.
  - 반주와 효과음은 코드로 직접 합성했다(`tools/`).
- [ ] 예약 업로드: EP02 다음 순서로, **한국 시간 오전 7~9시**

## 음원 출처 메모
- **반주:** `tools/music_bed.py`로 만든 오르골, 피아노, 방울 소리다. 남의 녹음은 쓰지 않았다.
- **노래 목소리:** 영상 클립에 원래 들어 있던 주인공 아기 소리를 멜로디에 맞춰 다시 합성했다. 외부 음성 모델은 쓰지 않았다.
- **효과음:** `tools/mix.py`로 별이 켜지는 "띵" 소리, 꼭대기 별이 켜지는 반짝임, 별똥별 소리를 클립 장면에 맞춰 넣었다.
- 나중에 Suno 곡으로 바꾸려면 오디오만 교체하면 된다. 영상 컷은 104bpm, 가사 한 줄 4.6초에 맞춰져 있다.
