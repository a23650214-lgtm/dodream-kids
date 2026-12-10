# 🎂 EP03 · Make a Wish! — 제작 계획

> 생일 케이크 앞에서 **소원 빌기 → "후~" 촛불 끄기 → 선물 받기** 장면이 들어간 편.
> 아이 **양쪽에 엄마와 아빠**가 앉아 처음부터 끝까지 함께한다.
> 아이와 **초록 공룡 인형**은 EP02(gift)에 나온 것을 그대로 쓴다. 공룡 인형은 케이크 옆에서 고깔모자를 쓰고 함께 생일 파티를 한다.

- 목표 길이: **약 16초** (8초 클립 2개, EP02와 같은 구성)
- 화면: 세로 1080×1920, 30fps
- 참고 이미지: `ref_boy_face.jpg`(아이 얼굴·옷), `ref_dino.jpg`(아이+공룡 인형)

---

## 등장인물 (모든 프롬프트에 똑같이 적는다)

| 인물 | 위치 | 생김새 |
|---|---|---|
| 아이 | 가운데, 케이크 바로 뒤 | 3살쯤, 헝클어진 연갈색 머리, 큰 갈색 눈, 발그레한 볼, 빨강·초록 체크 잠옷 |
| 엄마 | **화면 왼쪽** | 어깨까지 오는 갈색 웨이브 머리, 크림색 니트 |
| 아빠 | **화면 오른쪽** | 짧은 갈색 머리, 짧은 수염, 진초록 니트 |
| 공룡 인형 | 케이크 옆 식탁 위 | EP02의 초록 티라노 인형, 작은 고깔모자 |

> ⚠️ 엄마와 아빠가 **클립마다 다른 얼굴로 나오기 쉽다.** 그래서 영상보다 **가족 사진 한 장을 먼저** 만든다(아래 0단계). 그 사진을 두 클립의 시작 이미지로 쓰면 얼굴이 맞춰진다.

---

## 스토리보드

| 시간 | 장면 | 포인트 |
|---|---|---|
| 0.0–2.5초 | 어두운 거실. 식탁 위 케이크에 초 3개가 반짝이고, 옆에 **고깔모자 쓴 공룡 인형**이 앉아 있다. 가운데 아이, **왼쪽 엄마, 오른쪽 아빠**가 촛불빛에 환하다. 엄마 아빠는 박수 치며 노래한다. | 첫 1초에 **촛불 + 세 가족 얼굴**이 다 보이게 |
| 2.5–5.0초 | 아이가 두 손을 모으고 눈을 꼭 감는다. 엄마 아빠는 조용히 미소 지으며 아이를 바라본다. | 엄마 아빠 시선이 아이에게 |
| 5.0–8.0초 | 아이가 볼을 빵빵하게 부풀려 **"후~"** 분다. 촛불 3개가 꺼지고 연기가 올라간다. 엄마 아빠가 "와!" 하고 손뼉 친다. | 볼 부풀리기를 크게 |
| 8.0–10.5초 | 불이 켜지고, 엄마와 아빠가 **양쪽에서 폭죽을 "팡!"** 터뜨린다. 색종이가 쏟아지고 아이가 두 팔을 번쩍 들며 웃는다. | 색종이가 공룡 인형 고깔모자 위에도 떨어진다 |
| 10.5–13.5초 | 엄마와 아빠가 **리본 달린 선물 상자를 함께 들어** 아이에게 건넨다. 아이가 열어 보니 **작은 장난감 기차**가 들어 있다. | 상자를 엄마 아빠가 한쪽씩 잡고 건넨다 |
| 13.5–16.0초 | 아이가 한 손에 기차, 한 손에 공룡 인형을 들고 두 팔을 벌린다. **엄마 아빠가 양쪽에서 꼭 안아 준다.** | 썸네일용 장면 |

---

## 영상 생성 프롬프트 (영어 그대로 붙여 넣기)

### 0단계: 가족 사진 먼저 만들기 (이미지 생성)
`ref_boy_face.jpg`, `ref_dino.jpg`를 참고 이미지로 함께 넣는다.
```
3D animated film style, Pixar-like, warm cozy lighting. A family birthday portrait in a living room at night. In the center, a cute toddler boy about 3 years old with messy light-brown hair, big brown eyes, rosy cheeks, wearing red-and-green plaid pajamas, sitting behind a round white birthday cake with strawberries and three lit candles on a wooden table. Next to the cake sits a small green toy T-rex wearing a tiny party hat. On the LEFT side of the boy sits his mother: shoulder-length wavy brown hair, cream knit sweater, gentle smile. On the RIGHT side sits his father: short brown hair, short beard, dark green knit sweater, warm smile. Both parents lean in close to the boy. Room is dim, faces glowing in the candlelight. Vertical 9:16. No text.
```
→ 마음에 드는 한 장을 고른다. 엄마 아빠 얼굴이 이 사진으로 정해진다.

### 공통 스타일 (두 클립 앞에 붙인다)
```
3D animated film style, Pixar-like, soft warm lighting. A toddler boy (messy light-brown hair, red-and-green plaid pajamas) sits in the center behind a birthday cake. His mother (shoulder-length wavy brown hair, cream knit sweater) sits on his LEFT, his father (short brown hair, short beard, dark green knit sweater) sits on his RIGHT. A small green toy T-rex with a tiny party hat sits next to the cake. Keep the same faces as the reference image. Vertical 9:16, gentle camera movement. No text, no subtitles.
```

### 클립 1 (0–8초) — 소원 빌기 + "후~"
시작 이미지: 0단계 가족 사진
```
The room is dim; three candles glow on the cake. Mom and dad clap softly and sing, smiling at the boy. The boy presses his hands together, closes his eyes tightly and smiles, making a wish, while mom and dad watch him lovingly. Then he takes a big breath, puffs out his cheeks very round, and blows "hoo" — all three candle flames go out and thin wisps of smoke curl upward. Mom and dad cheer and clap. Slow push-in.
```

### 클립 2 (8–16초) — 폭죽 + 선물 + 포옹
시작 이미지: 클립 1의 **마지막 프레임**
```
The lights turn on. Mom and dad pop party poppers from both sides and colorful confetti showers down, landing on the toy dinosaur's party hat too. The boy throws both arms up and laughs. Then mom and dad hold a blue gift box with a yellow ribbon together and hand it to him. The boy opens it and lifts out a small red toy train, gasping with joy. Holding the train in one hand and the green toy dinosaur in the other, he opens his arms and mom and dad hug him tightly from both sides.
```

### 생성 팁
- **엄마는 왼쪽, 아빠는 오른쪽**이 클립 중간에 바뀌지 않았는지 확인한다.
- 촛불이 다 안 꺼지거나 다시 켜지는 결과가 나오면 다시 생성한다. 이 장면이 영상의 핵심이다.
- 손가락 개수, 초 개수(3개)를 확인한다. 사람이 셋이라 손이 엉키기 쉽다.
- 클립 2가 너무 바쁘면 **폭죽 장면을 빼고** 선물 → 포옹만 남긴다.
- 공룡 인형이 **살아 움직이면** 다시 생성한다. 인형은 가만히 앉아 있어야 한다.

---

## 노래 (Suno)

**스타일:** `cheerful kids birthday song, toddler, ukulele and glockenspiel, handclaps, warm female and male vocal duet, 100 bpm, short`

**가사**
```
[Verse]
Mommy here, Daddy there
Candles glow, one, two, three
Close your eyes and make a wish
Hmm, hmm, hmm...

[Drop]
Big breath in... HOO!
(Yay!)

[Chorus]
Pop, pop! Here's a gift!
Happy, happy birthday!
Hug, hug, hug!
We love you!
```
- **"HOO!"**가 5~6초에 촛불이 꺼지는 순간과 맞게 편집한다.
- **"Pop, pop!"**은 엄마 아빠가 폭죽을 터뜨리는 8초쯤에 맞춘다.
- 정식 "Happy Birthday to You" 멜로디는 쓰지 않는다. 새 멜로디로 만들어야 저작권 문제가 없다.
- EP02와 같이 **Suno 유료 요금제**로 만든다.

---

## 편집 체크
- [ ] "HOO!" 소리와 촛불이 꺼지는 순간 맞추기
- [ ] 마지막 0.5초는 세 가족이 안은 장면에서 멈춤 화면(또는 슬로우)으로 끝내기
- [ ] 16초 안팎, 1080×1920, H.264/AAC로 내보내기
- [ ] 썸네일 2장 뽑기: ① 엄마 아빠 사이에서 볼 빵빵하게 "후~" 부는 장면 ⭐ ② 색종이 속에서 두 팔 번쩍 든 장면

---

## 업로드 패키지 (영상이 완성되면 UPLOAD.md로 옮긴다)

### 제목
1. `Make a Wish! 🎂 Blow the Candles... HOO! #shorts`  ⭐ 추천
2. `Happy Birthday with Mommy & Daddy! 🎂💛 #shorts`
3. `One, Two, Three... HOO! 🕯️ Family Birthday #shorts`

### 설명
```
Mommy here, Daddy there 💛
Candles glow, one, two, three 🕯️🕯️🕯️
Close your eyes and make a wish...
Big breath in... HOO! 🎂
Pop, pop! Here's a gift! 🎁
Hug, hug, hug! We love you!

Can you blow out the candles too? Hoo! 💨

🎵 Original song by DoDream

#shorts #happybirthday #birthday #kidssongs #toddler #makeawish #family #dinosaur #nurseryrhymes #dodream
```

### 태그
```
happy birthday, birthday song for kids, make a wish, blow out candles, birthday cake, family birthday, mommy and daddy, kids songs, nursery rhymes, toddler songs, birthday gift, dinosaur, sing along, 3d animation, dodream
```

### 업로드 설정
- [ ] 시청자층: **"예, 아동용입니다"**
- [ ] 변경되거나 합성된 콘텐츠: **아니요** (3D 애니메이션)
- [ ] 언어: 영어
- [ ] 재생목록: **"Happy Birthday 🎂"** 새로 만들기 (생일 영상은 1년 내내 검색되므로 시즌 재생목록과 분리)
- [ ] 확인(Checks) 단계에서 **저작권 문제 없음** 확인
- [ ] 예약 업로드: 한국 시간 오전 7~9시
