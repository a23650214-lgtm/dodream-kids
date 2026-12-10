# 🎂 EP03 · Make a Wish! — 제작 계획

> 생일 케이크 앞에서 **소원 빌기 → "후~" 촛불 끄기 → 선물 받기** 장면이 들어간 편.
> 아이 **양쪽에 엄마와 아빠**가 앉아 처음부터 끝까지 함께한다.
> 아이와 **초록 공룡 인형**은 EP02(gift)에 나온 것을 그대로 쓴다. 공룡 인형은 케이크 옆에서 고깔모자를 쓰고 함께 생일 파티를 한다.
> 노래 없이 **인물들이 짧게 말하는 대사 + 잔잔한 BGM**으로 만든다.

- 목표 길이: **약 16초** (8초 클립 2개, EP02와 같은 구성)
- 화면: 세로 1080×1920, 30fps
- 참고 이미지: `ref_boy_face.jpg`(아이 얼굴·옷), `ref_dino.jpg`(아이+공룡 인형)

---

## 등장인물 (모든 프롬프트에 똑같이 적는다)

| 인물 | 위치 | 생김새 | 목소리 |
|---|---|---|---|
| 아이 | 가운데, 케이크 바로 뒤 | 3살쯤, 헝클어진 연갈색 머리, 큰 갈색 눈, 발그레한 볼, 빨강·초록 체크 잠옷 | 높고 귀여운 아기 목소리 |
| 엄마 | **화면 왼쪽** | 어깨까지 오는 갈색 웨이브 머리, 크림색 니트 | 부드럽고 다정한 목소리 |
| 아빠 | **화면 오른쪽** | 짧은 갈색 머리, 짧은 수염, 진초록 니트 | 낮고 따뜻한 목소리 |
| 공룡 인형 | 케이크 옆 식탁 위 | EP02의 초록 티라노 인형, 작은 고깔모자 | 말하지 않음 (인형) |

> ⚠️ 엄마와 아빠가 **클립마다 다른 얼굴로 나오기 쉽다.** 그래서 영상보다 **가족 사진 한 장을 먼저** 만든다(아래 0단계). 그 사진을 두 클립의 시작 이미지로 쓰면 얼굴이 맞춰진다.

---

## 대본 + 스토리보드

대사는 **영어**로 하고, 한 사람이 한 번에 **3~4단어**만 말한다. 아이 시청자가 따라 말하기 쉽고, 8초 안에 입 모양도 잘 맞는다.

| 시간 | 장면 | 대사 (뜻) |
|---|---|---|
| 0.0–2.5초 | 어두운 거실. 케이크 위 초 3개가 반짝이고, 옆에 **고깔모자 쓴 공룡 인형**이 앉아 있다. 가운데 아이, **왼쪽 엄마, 오른쪽 아빠**가 촛불빛에 환하다. | 엄마·아빠: **"Happy birthday, buddy!"** (생일 축하해!) |
| 2.5–5.0초 | 아빠가 말하자 아이가 두 손을 모으고 눈을 꼭 감는다. 엄마 아빠는 미소 지으며 바라본다. | 아빠: **"Make a wish!"** (소원 빌어!)<br>아이: **"Hmmm..."** (눈 감고 웃으며) |
| 5.0–8.0초 | 엄마가 신호를 주자 아이가 볼을 빵빵하게 부풀려 분다. 촛불 3개가 꺼지고 연기가 올라간다. | 엄마: **"Ready? Blow!"** (준비? 후~!)<br>아이: **"Hoooo!"**<br>엄마·아빠: **"Yaaay!"** (와~!) |
| 8.0–10.5초 | 불이 켜지고 엄마 아빠가 **양쪽에서 폭죽을 "팡!"** 터뜨린다. 색종이가 쏟아지고 아이가 두 팔을 번쩍 든다. | 엄마·아빠: **"Surprise!"** (짜잔!) |
| 10.5–13.5초 | 엄마와 아빠가 **선물 상자를 함께 들어** 건넨다. 아이가 열어 보니 **작은 장난감 기차**. | 엄마: **"This is for you!"** (너를 위한 선물이야!)<br>아이: **"A choo-choo train!"** (칙칙폭폭 기차다!) |
| 13.5–16.0초 | 아이가 한 손에 기차, 한 손에 공룡 인형을 들고 두 팔을 벌린다. **엄마 아빠가 양쪽에서 꼭 안아 준다.** | 아이: **"Thank you! I love you!"** (고마워! 사랑해!) |

> 💡 대사가 많다고 느껴지면 줄이는 순서: ① "Surprise!" → 폭죽 소리만 ② "Ready? Blow!" → 바로 "Hoooo!"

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
3D animated film style, Pixar-like, soft warm lighting. A toddler boy (messy light-brown hair, red-and-green plaid pajamas) sits in the center behind a birthday cake. His mother (shoulder-length wavy brown hair, cream knit sweater) sits on his LEFT, his father (short brown hair, short beard, dark green knit sweater) sits on his RIGHT. A small green toy T-rex with a tiny party hat sits next to the cake and never moves. Keep the same faces as the reference image. The boy has a high, cute toddler voice; mom has a soft, warm voice; dad has a deep, gentle voice. Lip-synced dialogue in English. No background music, no singing. Vertical 9:16, gentle camera movement. No text, no subtitles.
```
> **"No background music, no singing"**을 꼭 넣는다. 영상 도구가 자체 음악을 넣으면 나중에 BGM과 겹친다.

### 클립 1 (0–8초) — 소원 빌기 + "후~"
시작 이미지: 0단계 가족 사진
```
The room is dim; three candles glow on the cake. Mom and dad smile and say together: "Happy birthday, buddy!" Dad says: "Make a wish!" The boy presses his hands together, closes his eyes tightly, smiles and hums: "Hmmm..." Mom says softly: "Ready? Blow!" The boy takes a big breath, puffs out his cheeks very round and blows: "Hoooo!" All three candle flames go out and thin wisps of smoke curl upward. Mom and dad cheer: "Yaaay!" and clap. Slow push-in.
```

### 클립 2 (8–16초) — 폭죽 + 선물 + 포옹
시작 이미지: 클립 1의 **마지막 프레임**
```
The lights turn on. Mom and dad pop party poppers from both sides and shout: "Surprise!" Colorful confetti showers down, landing on the toy dinosaur's party hat too. The boy throws both arms up and laughs. Mom and dad hold a blue gift box with a yellow ribbon together and hand it to him. Mom says: "This is for you!" The boy opens it, lifts out a small red toy train and gasps: "A choo-choo train!" Holding the train in one hand and the green toy dinosaur in the other, he opens his arms and says: "Thank you! I love you!" Mom and dad hug him tightly from both sides.
```

### 생성 팁
- **대사가 맞는 사람 입에서 나오는지** 확인한다. 엄마 대사를 아빠가 하는 결과가 자주 나온다.
- 아이 목소리가 어른처럼 나오면 다시 생성한다. 프롬프트에 `very young toddler voice, 3 years old`를 더 넣는다.
- **엄마는 왼쪽, 아빠는 오른쪽**이 클립 중간에 바뀌지 않았는지 확인한다.
- 촛불이 다 안 꺼지거나 다시 켜지는 결과가 나오면 다시 생성한다. 이 장면이 영상의 핵심이다.
- 손가락 개수, 초 개수(3개)를 확인한다. 사람이 셋이라 손이 엉키기 쉽다.
- 공룡 인형이 **살아 움직이면** 다시 생성한다. 인형은 가만히 앉아 있어야 한다.
- 클립 2가 너무 바쁘면 **폭죽 장면을 빼고** 선물 → 포옹만 남긴다.

---

## BGM (Suno · 노래 없는 연주곡)

Suno에서 **Instrumental**을 켜고 만든다.

**스타일:**
```
soft warm instrumental, kids birthday party, music box and ukulele, light glockenspiel, gentle and cozy, 100 bpm, no vocals
```
- 곡 제목 칸 예시: `Make a Wish (BGM)`
- 대사가 잘 들리도록 **조용한 악기** 위주로 고른다. 드럼이 큰 곡은 피한다.
- "Happy Birthday to You" 멜로디가 들어간 결과는 쓰지 않는다. 저작권 문제가 생긴다.
- EP02와 같이 **Suno 유료 요금제**로 만든다.

---

## 편집 체크
- [ ] 영상에서 나온 대사 소리는 그대로 두고, BGM을 그 아래에 깐다
- [ ] BGM 볼륨: 대사가 나올 때는 **작게(약 20~30%)**, 대사 없는 순간은 조금 크게
- [ ] **"Hoooo!"에서 촛불이 꺼질 때** BGM을 0.5초쯤 멈췄다가 "Yaaay!"와 함께 다시 시작하면 더 신난다
- [ ] 폭죽 "팡!" 소리가 약하면 효과음 추가
- [ ] 자막: 대사를 **크고 짧게** 화면에 띄운다 (예: `Make a wish! ✨`, `HOOOO! 💨`). 소리를 끄고 보는 부모도 이해할 수 있다
- [ ] 마지막 0.5초는 세 가족이 안은 장면에서 멈춤 화면(또는 슬로우)으로 끝내기
- [ ] 16초 안팎, 1080×1920, H.264/AAC로 내보내기
- [ ] 썸네일 2장 뽑기: ① 엄마 아빠 사이에서 볼 빵빵하게 "후~" 부는 장면 ⭐ ② 색종이 속에서 두 팔 번쩍 든 장면

---

## 업로드 패키지 (영상이 완성되면 UPLOAD.md로 옮긴다)

### 제목
1. `Make a Wish! 🎂 Ready? Blow... HOOO! #shorts`  ⭐ 추천
2. `Happy Birthday with Mommy & Daddy! 🎂💛 #shorts`
3. `Surprise! 🎉 A Choo-Choo Train for My Birthday 🚂 #shorts`

### 설명
```
"Happy birthday, buddy!" 🎂
"Make a wish!" ✨
"Ready? Blow!" ... HOOOO! 💨
"Surprise!" 🎉
"A choo-choo train!" 🚂
"Thank you! I love you!" 💛

Can you blow out the candles too? Hoo! 💨

🎵 Music by DoDream

#shorts #happybirthday #birthday #toddler #makeawish #family #dinosaur #kidsvideo #dodream
```

### 태그
```
happy birthday, make a wish, blow out candles, birthday cake, family birthday, mommy and daddy, birthday surprise, birthday gift, toy train, dinosaur, toddler, kids video, 3d animation, dodream
```

### 업로드 설정
- [ ] 시청자층: **"예, 아동용입니다"**
- [ ] 변경되거나 합성된 콘텐츠: **아니요** (3D 애니메이션)
- [ ] 언어: 영어 (대사가 영어이므로 **자막 언어도 영어**로 설정)
- [ ] 재생목록: **"Happy Birthday 🎂"** 새로 만들기 (생일 영상은 1년 내내 검색되므로 시즌 재생목록과 분리)
- [ ] 확인(Checks) 단계에서 **저작권 문제 없음** 확인
- [ ] 예약 업로드: 한국 시간 오전 7~9시
