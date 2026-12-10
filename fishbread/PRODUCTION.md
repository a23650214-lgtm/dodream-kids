# EP03 · Yummy Fish Bread! 🐟 — 제작 패키지 (붕어빵 먹방)

> EP01 눈사람 편의 **같은 아이**(검은 비니 + 하늘색 패딩)를 다시 써서 "Winter Fun ❄️" 시리즈로 이어 간다.
> 마지막 장면에 EP01 눈사람이 다시 나와서, 시리즈를 계속 본 시청자에게 재미를 준다.

## 한 줄 콘셉트
눈 오는 밤, 포장마차에서 갓 구운 붕어빵을 받은 아이가 **"후~ 후~" 불고, 꼬리부터 바삭! 앙~** 먹는다.
그리고 한 입을 눈사람 친구에게 나눠 준다. 🐟❄️☃️

- 길이: **약 15초** (6컷 × 2.5초) · 1080×1920 세로
- 먹방 포인트: **김(steam), 바삭 소리, 팥 앙금, 볼 빵빵**
- 반복 재생(루프): 마지막 컷의 "Yummy!"가 첫 컷의 "Ta-da!"로 자연스럽게 이어지도록 만든다.

---

## 타임라인

| # | 시간 | 장면 | 자막 (화면 글자) | 소리 |
|---|---|---|---|---|
| 1 | 0.0–2.5 | **훅** · 붕어빵 틀이 열리고 황금색 붕어빵이 김을 뿜으며 나온다 (클로즈업) | `Ta-da! 🐟` | 틀 여는 "철컥", 지글지글 |
| 2 | 2.5–5.0 | 아이가 종이봉투 속 붕어빵을 보고 눈이 커진다 | `Fish bread!` | "Wow!" |
| 3 | 5.0–7.5 | 붕어빵을 두 손으로 들고 "후~ 후~" 분다. 김이 날아간다 | `Hot! Fuu, fuu~ 💨` | 바람 소리 |
| 4 | 7.5–10.0 | **꼬리부터 앙!** 바삭, 팥이 보이고 볼이 빵빵. 눈을 감고 행복 | `CRUNCH! 😋` | 바삭 ASMR |
| 5 | 10.0–12.5 | 옆의 눈사람(EP01)에게 한 입 내민다 | `Share? ☃️` | "Here you go!" |
| 6 | 12.5–15.0 | 붕어빵을 꼭 안고 엄지척, 활짝 웃음 | `Yummy! 💛` | "Yummy!" + 음악 끝 |

---

## 공통 캐릭터 설명 (모든 프롬프트 맨 앞에 붙이기)

```
3D Pixar-style animation, cute 3-year-old boy with short brown hair, rosy cheeks, big round eyes,
wearing a black knit beanie and a shiny light-blue puffer jacket with a black vest, black mittens,
cream pants, snowy Korean street at night, warm orange lights from a street food cart,
soft falling snow, cozy, vertical 9:16, cinematic soft lighting, high detail
```

> 💡 이미지 AI에 EP01 썸네일(`../snowman/thumb_13.2.jpg`)을 **참조 이미지**로 함께 넣으면 얼굴이 훨씬 비슷하게 나온다.

## 장면별 프롬프트

각 장면은 **① 이미지 프롬프트로 첫 프레임을 만든 뒤 → ② 영상 프롬프트로 움직이게(image-to-video)** 한다.

### 1. Ta-da! (훅)
- 이미지: `Extreme close-up of a cast-iron fish-shaped bread mold opening on a street food cart, golden crispy fish-shaped bungeoppang inside, thick steam rising, warm orange light, snow falling in background bokeh`
- 영상: `The iron mold slowly opens, steam bursts upward, a vendor's hand lifts the golden fish bread out with a skewer, camera slowly pushes in`

### 2. Fish bread!
- 이미지: `[캐릭터] holding a small paper bag with two golden fish-shaped breads peeking out, eyes wide open in amazement, mouth open "wow", standing in front of the street food cart`
- 영상: `The boy gasps, eyes sparkle, he lifts the paper bag closer to his face, steam rising from the bread, gentle snowfall`

### 3. Fuu, fuu~
- 이미지: `[캐릭터] holding a golden fish-shaped bread with both mittens near his mouth, cheeks puffed, lips pursed, blowing on it, visible steam`
- 영상: `The boy blows on the hot fish bread twice, his cheeks puff in and out, the steam drifts away, he smiles`

### 4. CRUNCH! (먹방 핵심)
- 이미지: `[캐릭터] taking a big bite of the tail of a fish-shaped bread, sweet red bean paste visible inside, crispy crust crumbs, cheeks full and round, eyes closed in happiness`
- 영상: `The boy bites the tail with a crunch, small crumbs fall, he chews happily with puffy cheeks, closes his eyes and wiggles with joy`

### 5. Share? ☃️
- 이미지: `[캐릭터] turning to a small cute snowman with coal eyes, carrot nose and stick arms next to him on the snowy sidewalk, holding out the fish bread toward the snowman's face`
- 영상: `The boy gently holds the fish bread up to the snowman's mouth, tilts his head and smiles, snow falls softly`

### 6. Yummy! 💛
- 이미지: `[캐릭터] hugging the paper bag of fish bread to his chest with one arm and giving a thumbs up with the other mitten, huge happy smile, snowman beside him, warm cart lights`
- 영상: `The boy hugs the bag, gives a big thumbs up, giggles and bounces once, camera slowly pulls back`

### 피해야 할 것 (Negative prompt)
```
real food photo, realistic human, text, watermark, logo, extra fingers, deformed hands,
scary face, dark mood, crying, burned food
```

---

## 노래 (Suno) — 약 15초

**스타일 프롬프트**
```
cheerful kids song, toddler nursery rhyme, ukulele and xylophone, bouncy, 120 bpm,
cute child vocal, short jingle, winter, happy
```

**가사**
```
[Verse]
Fish bread, fish bread, hot and sweet! 🐟
Fuu, fuu, fuu... it's time to eat!
Crunch, crunch, crunch! Mmm, so yummy!
One for you, and one for my tummy! 💛
```
- 노래가 15초보다 길면 앞의 15초만 쓰고 끝에 0.5초 페이드아웃한다 (`assemble.sh`가 자동으로 처리).
- 바삭 소리(효과음)는 YouTube 오디오 보관함 → **효과음**에서 `crunch`, `sizzle` 로 찾는다.

---

## 편집 (자동 조립)

1. 만든 영상 6개를 `clips/` 폴더에 `01.mp4` ~ `06.mp4` 이름으로 넣는다.
2. 노래 파일을 `song.mp3`로 넣는다.
3. 실행:
   ```bash
   ./assemble.sh
   ```
4. `fishbread.mp4`가 만들어진다 (1080×1920 · 30fps · H.264/AAC · 자막 포함).

- 컷 길이를 바꾸려면 `assemble.sh` 맨 위의 `DUR=` 값을 고친다.
- 자막 없이 뽑아서 CapCut에서 직접 넣고 싶으면 `NO_CAPTIONS=1 ./assemble.sh` 로 실행한다.
