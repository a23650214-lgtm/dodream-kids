# EP03 · Yummy Fish Bread! 🐟 — 제작 패키지 (붕어빵 먹방)

> EP01 눈사람 편의 **같은 아이**(검은 비니 + 하늘색 패딩)를 다시 써서 "Winter Fun ❄️" 시리즈로 이어 간다.

## 한 줄 콘셉트
눈 오는 밤, 포장마차에서 갓 구운 붕어빵을 받은 아이가 **"후~ 후~" 불고, 꼬리부터 바삭!** 그런데 너무 뜨거워서 볼이 새빨개지고 머리에서 김이 폭폭 🔥 → **우유를 꿀꺽꿀꺽** 마시니 열이 쏙 내려가고 → **"휴~" 안도의 한숨**으로 끝난다. 🐟🥛

- 길이: **17.2초** = 노래(`song.mp3`) 길이. 가사 한 줄(약 4초)마다 컷을 맞췄다: 1·2번 / 3번 / 4번 / 5·6번. 3·4번은 3초 영상을 0.74배속 슬로모션으로 늘렸다.
- 먹방 포인트: **김(steam), 바삭 소리, 팥 앙금, 볼 빵빵, 뜨거워서 빨개진 볼 + 머리 위 김 🔥**
- 결말: 뜨거움(🔥) → 시원함(🥛) → 안도(😌)로 감정이 확실히 풀리면서 끝난다. 마지막 "휴~" 직전에 음악을 줄여서 한숨 소리가 잘 들리게 한다.

---

## 타임라인

| # | 시간 | 장면 | 자막 (화면 글자) | 소리 |
|---|---|---|---|---|
| 1 | 0.0–2.0 | **훅** · 붕어빵 틀이 열리고 황금색 붕어빵이 김을 뿜으며 나온다 (클로즈업) | `Ta-da! 🐟` | 틀 여는 "철컥", 지글지글 |
| 2 | 2.0–4.0 | 아이가 종이봉투 속 붕어빵을 보고 눈이 커진다 | `Fish bread!` | "Wow!" |
| 3 | 4.0–8.0 | 붕어빵을 두 손으로 들고 "후~ 후~" 분다. 김이 날아간다 | `Hot! Fuu, fuu~ 💨` | 바람 소리 |
| 4 | 8.0–12.0 | **꼬리부터 앙!** 바삭! 그런데 앗 뜨거 → **볼이 새빨개지고 머리 위로 김이 폭폭** 🔥 | `HOT HOT! 🔥` | 바삭 + "앗 뜨거!" + 주전자 "삐~" 효과음 |
| 5 | 12.0–14.0 | 작은 우유팩을 두 손으로 잡고 **꿀꺽꿀꺽!** 빨간 볼이 원래대로 돌아오고 머리 위 김이 멈춘다 | `Gulp gulp 🥛` | 꿀꺽꿀꺽 소리 |
| 6 | 14.0–17.2 | 우유 수염을 단 채 어깨가 축 내려가며 **"휴~" 안도의 한숨**, 눈 감고 편안한 미소 (끝) | `Phew~ 😌` | 음악 줄이고 "휴우~" 한숨 |

---

## 장면별 프롬프트 (이미 있는 캐릭터 이미지 사용)

### 📸 만든 첫 프레임 (`frames/`)
| 파일 | 컷 | 상태 |
|---|---|---|
| `00_base.webp` | 0 기본 컷 | ✅ |
| `01_mold.webp` | 1 붕어빵 틀 클로즈업 | ✅ |
| `02_fishbread.webp` | 2 Fish bread! | ✅ |
| `03_fuu.webp` | 3 Fuu, fuu~ | ✅ |
| `04_bite.webp` | 4 HOT HOT! (꼬리 한 입, 볼은 아직 보통) | ✅ |
| `05_milk.webp` | 5 Gulp gulp | ✅ (빨간 볼로 다시 만듦) |
| `06_phew.webp` | 6 Phew~ (우유 수염) | ✅ |
| `../thumb_hot.jpg` | ⭐ 썸네일 (4번 영상 2.2초 캡처) | ✅ |

### 🎬 Flow 영상 만들기: 이미지 + 필요한 초

> ⚠️ **Flow 안전 필터 주의:** 영상 프롬프트에 `boy`, `his face`, `mouth`, `gasps`처럼 아이의 몸·얼굴을 직접 묘사하는 말이 있으면 "미성년자 관련 정책 위반"으로 거절될 수 있어요. 그래서 영상 프롬프트는 **`3D cartoon animation`으로 시작하고, 아이는 `the cartoon character`로만** 부르고, 몸보다 **음식·김·눈·소품의 움직임**을 중심으로 써요.
Flow에서는 가장 짧은 길이로 만들고, 동작이 **앞쪽 N초 안에** 끝나게 프롬프트 끝에 `All of this happens within the first N seconds.`를 붙여요. 편집할 때 앞에서부터 N초만 잘라 써요.

| 컷 | 첫 프레임 | 필요한 초 |
|---|---|---|
| 1 | `01_mold.webp` | **2초** ✅ `clips/01.mp4` |
| 2 | `02_fishbread.webp` | **2초** ✅ `clips/02.mp4` |
| 3 | `03_fuu.webp` | **4초** (슬로모션) ✅ `clips/03.mp4` |
| 4 | `04_bite.webp` | **4초** (슬로모션) ✅ `clips/04.mp4` |
| 5 | `05_milk.webp` | **2초** ✅ `clips/05.mp4` |
| 6 | `06_phew.webp` | **3.2초** (슬로모션) ✅ `clips/06.mp4` |
| | **합계** | **17.2초** |

캐릭터 이미지는 이미 있으니까 **Flow에 캐릭터 이미지를 재료(참조 이미지)로 넣고**, 아래 프롬프트로 **배경과 동작만** 바꿔요.

1. 먼저 **기본 컷**으로 배경만 바꾼 이미지를 한 장 만들어요.
2. 마음에 들면 그 기본 컷을 참조로 넣고 2~6번을 만들어요. 그러면 배경도 계속 똑같이 유지돼요.
3. 각 이미지를 영상으로 만들 때는 **영상** 프롬프트를 써요.

### 0. 기본 컷 (배경만 바꾸기)
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. He stands smiling in front of the cart.
```

### 1. Ta-da! (훅 · 캐릭터 없음, 참조 이미지 넣지 않기)
**이미지**
```
3D Pixar-style animation, vertical 9:16, cinematic soft lighting, high detail, extreme close-up of a cast-iron fish-shaped bread mold opening on a Korean street food cart, golden crispy fish-shaped bungeoppang inside, thick steam rising, warm orange light, snow falling in background bokeh
```
**영상**
```
The mittened hand lifts the iron lid fully open, a big puff of steam bursts upward, the golden fish bread glistens, camera slowly pushes in
```

### 2. Fish bread!
**이미지**
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. He holds a small paper bag with two golden fish-shaped breads peeking out, eyes wide open in amazement, mouth open saying wow.
```
**영상**
```
3D cartoon animation. The cartoon character looks happily at the paper bag of fish-shaped bread, the bag rises a little, warm steam drifts up from the bread, snow falls gently, the street food cart glows in the background.
```

### 3. Fuu, fuu~
**이미지**
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. He holds a golden fish-shaped bread near his mouth with both mittens, lips pursed, blowing on it, steam rising from the bread.
```
**영상**
```
3D cartoon animation. Steam drifts away from the golden fish-shaped bread as the cartoon character blows on it, then smiles excitedly. Snow falls gently, warm cart lights.
```

### 4. HOT HOT! 🔥 (먹방 핵심)
**이미지**
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. He takes a big bite of the tail of a golden fish-shaped bread, crispy crumbs, cheeks full and round, happy eager face, close-up.
```
**영상**
```
3D cartoon animation, funny comedy moment. The cartoon character takes a crunchy bite of the fish-shaped bread tail, crumbs fall, then makes a comical 'too hot!' reaction: eyes go wide, cheeks turn bright red like a cartoon, little cartoon steam clouds pop out from the top of the hood like a tea kettle, and a mitten fans the air. Playful and silly.
```

### 5. Gulp gulp 🥛
**이미지**
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. His cheeks are glowing bright red and small cartoon steam clouds rise above his hood. Eyes squeezed shut, he drinks from a small white milk carton through a straw, the paper bag of fish bread tucked under his arm.
```
**영상**
```
3D cartoon animation. The cartoon character sips the milk carton, the bright red cartoon cheeks slowly fade back to normal, the little cartoon steam clouds above the hood shrink and disappear, the character relaxes happily.
```

### 6. Phew~ 😌 (마지막 컷)
**이미지**
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. Normal cheeks, a cute white milk mustache on his upper lip, holding the milk carton, eyes gently closed, relieved peaceful smile.
```
**영상**
```
3D cartoon animation. The cartoon character lowers the milk carton and lets out a big relieved 'phew' sigh, a small puff of white breath floats in the cold air, peaceful happy smile, camera slowly pulls back, snow falls gently.
```

### ⭐ 썸네일 (선택)
**이미지**
```
Keep the boy from the reference image exactly the same: same face, hair, navy hooded duffle coat with the hood up, grey knit mittens, cream fleece pants and black boots. Same 3D Pixar-style animation. Change the background to a snowy Korean street at night, in front of a small street food cart selling fish-shaped bread (bungeoppang), warm orange lights, soft falling snow. Vertical 9:16. Close-up. He holds a golden fish-shaped bread with a bite taken out of the tail, cheeks glowing bright red, big cartoon steam clouds puffing from the top of his hood, eyes wide, mouth open in a funny surprised 'too hot' face.
```

### 피해야 할 것 (Negative prompt)
```
real food photo, realistic human, text, watermark, logo, extra fingers, deformed hands,
scary face, dark mood, crying, burned food, fire, flames, sweating, pain
```

---

## 노래 (Suno) — 17.2초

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
Crunch, crunch, crunch! Uh-oh... HOT, HOT, HOT! 🔥
Gulp, gulp, milk! Phew... that hit the spot! 🥛
```
- ✅ 노래 완성: `song.mp3` (Suno, 17.2초). 영상 소리(Flow 효과음)는 노래 밑에 35% 크기로 깔린다.
- 노래 가사에 "Phew..."가 들어 있어서 한숨 소리는 없어도 된다. 그래도 넣고 싶으면 `sigh.mp3`로 저장하면 마지막 컷 시작 0.5초 뒤(14.5초)에 넣고 그동안 노래를 줄인다. (아이 목소리로 직접 녹음하거나, 오디오 보관함에서 `sigh`로 찾는다.)
- 바삭 소리(효과음)는 YouTube 오디오 보관함 → **효과음**에서 `crunch`, `sizzle` 로 찾는다.
- 4번 컷 머리 위 김에는 `kettle whistle`(주전자 삐~)이나 `steam puff` 효과음을 짧게(0.5초) 넣으면 귀엽다.

---

## 편집 (자동 조립)

1. 만든 영상을 `clips/` 폴더에 `01.mp4` ~ `06.mp4` 이름으로 넣는다. **영상이 없는 컷은 `frames/` 의 첫 프레임 이미지를 천천히 줌해서 대신 쓴다** (지금은 5·6번).
2. 노래 파일을 `song.mp3`로, 한숨 소리를 `sigh.mp3`로 넣는다 (한숨은 없어도 된다).
3. 실행:
   ```bash
   python3 assemble.py
   ```
4. `fishbread.mp4`가 만들어진다 (1080×1920 · 24fps · H.264/AAC · 자막 없음 · 17.2초).

- 컷 길이를 바꾸려면 `assemble.py` 맨 위의 `DUR=` 값을 고친다.
- 기본은 **자막 없이** 만든다. 자막을 넣고 싶으면 `CAPTIONS=1 python3 assemble.py` 로 실행한다.
