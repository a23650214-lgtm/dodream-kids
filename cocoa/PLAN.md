# EP03 · Melt, Melt, Marshmallow! ☕ — 제작 계획

> 사람은 나오지 않고 **코코아 컵만** 나온다.
> 위에서 눈사람 ☃️ → 하트 💗 → 별 ⭐ 마시멜로가 하나씩 퐁당 떨어지고,
> 각 마시멜로가 **자기 모양 그대로** 납작하게 녹아서 코코아 위에 그림처럼 남는다.

- 길이: **약 15초** · 세로 1080×1920 · 30fps
- 화면: 처음부터 끝까지 **같은 머그, 같은 구도** (위에서 살짝 비스듬히 내려다보는 클로즈업)
- 배경: 나무 식탁, 뒤쪽 창밖에 눈이 내리고 따뜻한 조명 (겨울 시리즈 분위기)
- 반복 구조: **떨어짐 → 퐁당 → 녹기 → 모양 공개**를 세 번 반복한다. 아이들이 다음 모양을 맞히며 본다.

---

## 1. 스토리보드

| # | 시간 | 화면 | 소리/가사 | 자막 |
|---|---|---|---|---|
| 1 | 0.0–4.0 | 김이 나는 빨간 머그. 위에서 눈사람 마시멜로가 바로 떨어져 퐁당 → 천천히 녹아 눈사람 모양(동그라미 두 개 + 웃는 얼굴) 그대로 퍼진다 | "Snowman marshmallow — plop! Melt, melt, melt… it's a snowman!" | Snowman? ☃️ |
| 2 | 4.0–8.0 | (휙 디졸브) 빈 코코아에 분홍 하트 마시멜로가 퐁당 → 하트 모양 그대로 녹는다 | "Heart marshmallow — plop! … it's a heart!" | Heart! 💗 |
| 3 | 8.0–12.0 | (휙 디졸브) 빈 코코아에 노란 별 마시멜로가 퐁당 → 별 모양 그대로 녹고 반짝 | "Star marshmallow — plop! … it's a star!" | Star! ⭐ |
| 4 | 12.0–15.0 | (휙 디졸브) 눈사람·하트·별이 한 컵에 모두 모였다! 김이 살랑, 천천히 살짝 다가가며 끝 | "Snowman, heart and star… yummy!" | ☃️💗⭐ |

> **훅**: 첫 프레임부터 마시멜로가 떨어지고 있어야 한다. 빈 컵만 보이는 시간이 길면 바로 넘겨 버린다.
> **루프 팁**: 마지막 장면에서 마시멜로 모양들이 천천히 흐려지며 빈 코코아로 돌아가게 하면, 첫 장면으로 자연스럽게 이어져 다시 재생된다.

---

## 2. 영상 생성 프롬프트 (Veo / Gemini, 영어로 입력)

### 만들어 둔 프레임 (`cocoa/frames/`)
| 파일 | 장면 | 상태 |
|---|---|---|
| `A_empty.png` | 빈 코코아 (소용돌이 무늬) | ✅ |
| `B_snowman.png` | 눈사람 모양으로 녹은 마시멜로 | ✅ |
| `C_heart.png` | 하트 모양으로 녹은 마시멜로 | ✅ |
| `D_star.png` | 별 모양으로 녹은 마시멜로 | ✅ |
| `E_all.png` | 눈사람·하트·별이 함께 떠 있음 | ✅ 마무리 컷 + 썸네일 |

### 구성: 모양마다 빈 컵에서 다시 시작
B와 D는 각각 마시멜로가 **하나만** 있는 그림이다. 그래서 모양이 하나씩 쌓이는 대신 **매번 빈 코코아(A)에서 시작**한다.
영상 도구의 **첫 프레임/마지막 프레임(Frames to video)** 기능에 아래처럼 두 장을 넣고, 각 클립의 영상 프롬프트를 쓴다.
- 클립 1: **A → B** (눈사람)
- 클립 2: **A → C** (하트)
- 클립 3: **A → D** (별)
- 클립 4: **E**에서 시작하는 마무리 컷
- 클립 사이에는 코코아를 살짝 휘젓는 듯한 **"휙" 효과음과 짧은 디졸브(0.2초)**를 넣는다. "새 마시멜로 차례!" 같은 느낌이 나서 아이들이 다음 모양을 더 기대하게 된다.

### C · 하트 이미지 만들기
`D_star.png`를 첨부하고 다음과 같이 수정을 요청한다. 별 그림과 같은 위치·크기로 나와야 클립들이 서로 잘 어울린다.
```
Same image, same mug, same framing and same swirl. Replace the star marshmallow with a pastel pink heart-shaped marshmallow that has melted flat and glossy, keeping the exact heart shape, in the same spot and the same size. Soft foamy edges.
```

### 공통 스타일 (모든 프롬프트 앞에 붙이기)
```
Cute 3D animated style, close-up of a big glossy red ceramic mug of smooth dark hot cocoa on a wooden table, seen from slightly above at a 60-degree angle so the cocoa surface fills most of the frame. Soft warm lighting, gentle steam rising, snow falling outside a blurry window in the background, shallow depth of field, vertical 9:16. No people, no hands, no text.
```

### 영상 프롬프트
**클립 1 · 눈사람 (A → B)**
```
[공통 스타일] A plump white snowman-shaped marshmallow (two stacked round balls with a tiny smiling face) falls from above into the cocoa with a small soft splash, bobs once, then slowly and smoothly melts and flattens, spreading into a creamy white snowman-shaped foam that keeps its exact outline. Static camera, satisfying slow motion, ASMR feeling.
```
**클립 2 · 하트 (A → C)**
```
[공통 스타일] A plump pastel pink heart-shaped marshmallow falls from above into the center of the cocoa with a soft plop, bobs once, then slowly melts and flattens into a pink heart-shaped foam that keeps its exact outline. Static camera, satisfying slow motion.
```
**클립 3 · 별 (A → D)**
```
[공통 스타일] A plump pale yellow star-shaped marshmallow falls from above into the cocoa with a soft plop, bobs once, then slowly melts and flattens into a yellow star-shaped foam that keeps all five points. A tiny twinkle sparkles on it. Static camera, satisfying slow motion.
```
**클립 4 · 마무리 (E를 첫 프레임으로)**
```
[공통 스타일] The cocoa with a white snowman, a pink heart and a yellow star melted marshmallow shapes floating side by side. Steam swirls gently, the star twinkles once, very slow push-in. Calm and cozy.
```

> 영상 도구가 세로 9:16 이미지를 잘라 낸다면 "vertical 9:16" 설정을 확인한다. 프레임 이미지는 756×1344(9:16)이다.

---

## 3. 노래 (Suno, 유료 요금제로 생성)

아이가 직접 부른 것처럼 밝고 중독성 있게, "Plop! Plop! Melty melt!"를 계속 반복한다.

**Style**
```
kids song sung by a cute little girl, 5 year old child vocal, playful kids choir backing, bright happy major key, bouncy catchy nursery pop, ukulele, glockenspiel, handclaps, boing and pop sounds, 128 bpm, short and repetitive
```

**Exclude styles** (Suno의 제외 스타일 칸이 있으면)
```
adult vocal, male vocal, rap, slow, sad, ballad, long intro
```

**Lyrics**
```
[Chorus]
Plop! Plop! Melty melt!
Snow-snow-snowman! (Snowman!)
Plop! Plop! Melty melt!
Heart-heart-heart! (Heart!)
Plop! Plop! Melty melt!
Star-star-star! (Star!)
Snowman, heart and star—
Yummy yummy cocoa! (Yay!)
```

| 가사 | 영상 (미리보기 기준) |
|---|---|
| Plop! Plop! Melty melt! / Snow-snow-snowman! | 0~3.8초 눈사람 (퐁당 0.75초) |
| Plop! Plop! Melty melt! / Heart-heart-heart! | 3.8~7.6초 하트 (퐁당 5.0초) |
| Plop! Plop! Melty melt! / Star-star-star! | 7.6~11.4초 별 (퐁당 8.7초) |
| Snowman, heart and star— / Yummy yummy cocoa! | 11.4~14.4초 마무리 (반짝 13초) |

> 여러 번 생성해서 가장 아이 목소리 같고 귀여운 버전을 고른다.
> 앞에 반주만 나오는 부분은 잘라 내고, 첫 "Plop!"을 0.75초에 맞춘다.

---

## 4. 편집 (CapCut 기준)

1. 클립 1~3은 마시멜로가 떨어지기 직전부터 모양이 다 퍼질 때까지 각 4초만 남긴다. 클립 4는 3초.
2. 녹는 부분은 **0.8배속**으로 살짝 느리게 하면 ASMR 느낌이 산다.
3. 효과음: 퐁당(plop) · 보글보글 녹는 소리 · 반짝(별). 노래 볼륨은 효과음보다 조금 낮게.
4. 자막은 화면 위쪽 1/3에 큰 이모지와 단어 하나만: `Snowman? ☃️` → `Heart! 💗` → `Star! ⭐`
   - 아래쪽은 쇼츠 버튼과 제목에 가려지므로 비워 둔다.
5. 내보내기: 1080×1920, 30fps, H.264 → `cocoa/ep03_melt_melt_marshmallow.mp4`
6. 썸네일: `frames/E_all.png`(세 모양이 모두 떠 있는 장면)를 그대로 쓰면 된다.
