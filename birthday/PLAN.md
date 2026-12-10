# 🎂 EP03 · Make a Wish! — 제작 계획

> 생일 케이크 앞에서 **소원 빌기 → "후~" 촛불 끄기 → 선물 주기** 장면이 들어간 편.
> 주인공은 EP02(gift)에 나온 **갈색 머리 남자아이 + 하얀 강아지(빨간 목줄)**를 그대로 쓴다. 캐릭터가 이어지면 채널이 한 세계처럼 보인다.

- 목표 길이: **약 16초** (8초 클립 2개, EP02와 같은 구성)
- 화면: 세로 1080×1920, 30fps
- 참고 이미지: `ref_boy_face.jpg`(아이 얼굴·옷), `ref_boy_puppy.jpg`(아이+강아지)
  → 영상 생성 도구에 **참고 이미지(이미지 → 영상)**로 넣어서 캐릭터 얼굴을 맞춘다.

---

## 스토리보드

| 시간 | 장면 | 포인트 |
|---|---|---|
| 0.0–2.5초 | 어두운 거실, 식탁 위 케이크에 초 3개가 반짝인다. 아이 얼굴이 촛불빛에 환하다. | 첫 1초에 **촛불**이 보여야 스크롤이 멈춘다 |
| 2.5–5.0초 | 아이가 두 손을 모으고 눈을 꼭 감는다. 소원 비는 장면. | 입꼬리가 살짝 올라간 웃음 |
| 5.0–8.0초 | 볼을 빵빵하게 부풀려 **"후~"** 분다. 촛불 3개가 꺼지고 연기가 살랑 올라간다. | 볼 부풀리기를 크게, 연기는 천천히 |
| 8.0–10.5초 | 불이 켜지고 색종이가 떨어진다. 강아지가 **리본 달린 작은 선물 상자**를 입에 물고 총총 걸어온다. | 강아지가 선물을 **주는** 장면 |
| 10.5–13.5초 | 강아지가 아이 앞에 상자를 내려놓는다. 아이가 상자를 열자 **강아지와 똑같이 생긴 작은 인형**이 나온다. | 놀라는 표정 → 활짝 웃음 |
| 13.5–16.0초 | 아이가 인형과 강아지를 함께 꼭 안는다. 강아지가 아이 볼을 핥는다. | 썸네일용 장면 |

> 💡 **"선물 주기"를 바꾸고 싶다면:** 강아지 대신 **아이가 엄마에게 선물을 건네는** 장면으로 바꿀 수 있다. 다만 엄마 얼굴이 나오면 캐릭터를 하나 더 맞춰야 해서, 손만 화면에 들어오게 하는 것이 쉽다. (아래 클립 2 프롬프트의 대체안 참고)

---

## 영상 생성 프롬프트 (영어 그대로 붙여 넣기)

### 공통 스타일 (두 클립 앞에 붙인다)
```
3D animated film style, Pixar-like, soft warm lighting, cute toddler boy about 3 years old with messy light-brown hair, big brown eyes, rosy cheeks, wearing red-and-green plaid pajamas. Cozy living room with a wooden table, warm fairy lights. Vertical 9:16, shallow depth of field, gentle camera movement. No text, no subtitles.
```

### 클립 1 (0–8초) — 소원 빌기 + "후~"
```
The room is dim. A round birthday cake with white frosting, strawberries and three lit candles sits on the wooden table. The boy sits behind the cake, his face glowing in the candlelight. He presses his hands together, closes his eyes tightly and smiles, making a wish. Then he opens his eyes, takes a big breath, puffs out his cheeks very round, and blows "hoo" — all three candle flames go out and thin wisps of smoke curl upward. Slow push-in on his face.
```

### 클립 2 (8–16초) — 강아지가 선물을 준다
```
The lights turn on and colorful confetti falls gently. A small fluffy white puppy with a red collar trots in, carrying a tiny blue gift box with a yellow ribbon in its mouth. The puppy places the box in front of the boy and wags its tail. The boy gasps, opens the box and pulls out a small plush toy that looks exactly like the puppy. He laughs and hugs both the plush and the puppy together; the puppy licks his cheek. Birthday cake with smoking candles in the foreground.
```

**대체안 (아이가 엄마에게 선물 주기)**
```
The lights turn on and confetti falls. The boy picks up a small red gift box with a white ribbon and holds it out with both hands toward the camera, smiling shyly. A woman's hands enter the frame and gently take the box. The boy claps and jumps happily, then a woman's arms hug him from the side. Show only her hands and arms, not her face.
```

### 생성 팁
- 클립 1의 **마지막 프레임**을 클립 2의 시작 이미지로 넣으면 두 클립이 자연스럽게 이어진다.
- 촛불이 다 안 꺼지거나 다시 켜지는 결과가 나오면 다시 생성한다. 이 장면이 영상의 핵심이다.
- 손가락 개수, 케이크 위 초 개수(3개)를 꼭 확인한다.

---

## 노래 (Suno)

**스타일:** `cheerful kids birthday song, toddler, ukulele and glockenspiel, handclaps, bright female vocal, 100 bpm, short`

**가사**
```
[Verse]
Candles glow, one, two, three
Close your eyes and make a wish with me
Hmm, hmm, hmm...

[Drop]
Big breath in... HOO!
(Yay!)

[Chorus]
Happy, happy birthday!
Here's a gift for you!
Hug, hug, hug!
Happy birthday to you!
```
- **"HOO!"**가 5~6초에 촛불이 꺼지는 순간과 맞게 편집한다.
- 정식 "Happy Birthday to You" 멜로디는 쓰지 않는다. 새 멜로디로 만들어야 저작권 문제가 없다.
- EP02와 같이 **Suno 유료 요금제**로 만든다.

---

## 편집 체크
- [ ] "HOO!" 소리와 촛불이 꺼지는 순간 맞추기
- [ ] 마지막 0.5초는 끌어안은 장면에서 멈춤 화면(또는 슬로우)으로 끝내기
- [ ] 16초 안팎, 1080×1920, H.264/AAC로 내보내기
- [ ] 썸네일 2장 뽑기: ① 볼 빵빵하게 "후~" 부는 장면 ⭐ ② 강아지랑 안는 장면

---

## 업로드 패키지 (영상이 완성되면 UPLOAD.md로 옮긴다)

### 제목
1. `Make a Wish! 🎂 Blow the Candles... HOO! #shorts`  ⭐ 추천
2. `Happy Birthday! 🎂 Puppy Brings a Gift 🐶🎁 #shorts`
3. `One, Two, Three... HOO! 🕯️ Birthday Surprise #shorts`

### 설명
```
Candles glow, one, two, three 🕯️🕯️🕯️
Close your eyes and make a wish...
Big breath in... HOO! 🎂
And a gift from puppy! 🐶🎁

Can you blow out the candles too? Hoo! 💨

🎵 Original song by DoDream

#shorts #happybirthday #birthday #kidssongs #toddler #makeawish #puppy #nurseryrhymes #dodream
```

### 태그
```
happy birthday, birthday song for kids, make a wish, blow out candles, birthday cake, kids songs, nursery rhymes, toddler songs, puppy, birthday gift, sing along, 3d animation, dodream
```

### 업로드 설정
- [ ] 시청자층: **"예, 아동용입니다"**
- [ ] 변경되거나 합성된 콘텐츠: **아니요** (3D 애니메이션)
- [ ] 언어: 영어
- [ ] 재생목록: **"Happy Birthday 🎂"** 새로 만들기 (생일 영상은 1년 내내 검색되므로 시즌 재생목록과 분리)
- [ ] 확인(Checks) 단계에서 **저작권 문제 없음** 확인
- [ ] 예약 업로드: 한국 시간 오전 7~9시
