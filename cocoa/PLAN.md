# EP03 · Melt, Melt, Marshmallow! ☕ — 제작 계획

> 코코아에 눈사람 ☃️ → 하트 💗 → 별 ⭐ 마시멜로를 하나씩 퐁당 넣으면,
> 마시멜로가 **자기 모양 그대로** 납작하게 녹아서 코코아 위에 그림처럼 남는다.
> 마지막엔 아이가 한 모금 마시고 우유 거품 콧수염이 생기며 끝.

- 길이: **약 17초** · 세로 1080×1920 · 30fps
- 캐릭터: EP01 눈사람 편 남자아이 (갈색 머리, 파란 눈, 볼 빨간 3D 아기 스타일)
- 장소: 눈 내리는 창가의 따뜻한 부엌 식탁 (겨울 시리즈 분위기를 이어 간다)
- 반복 구조: **보여 주기 → 퐁당 → 녹기 → 모양 공개**를 세 번 반복한다. 아이들이 다음 모양을 맞히며 볼 수 있다.

---

## 1. 스토리보드

| # | 시간 | 화면 | 소리/가사 | 자막 |
|---|---|---|---|---|
| 1 | 0.0–2.0 | 아이가 김이 나는 코코아 머그 앞에서 눈사람 마시멜로를 들어 보이며 활짝 웃는다 | "Snowman marshmallow!" | ☃️ |
| 2 | 2.0–5.5 | **위에서 내려다본 클로즈업**: 눈사람 마시멜로가 퐁당 → 천천히 녹아서 눈사람 모양(동그라미 두 개 + 웃는 얼굴) 그대로 코코아 위에 퍼진다 | "Plop! Melt, melt, melt…" | |
| 3 | 5.5–6.5 | 아이 얼굴: 눈 동그랗게 "Whoa!" | "It's a snowman!" | ☃️ |
| 4 | 6.5–9.5 | 하트 마시멜로 퐁당 → 하트 모양 그대로 녹음 (분홍빛) | "Heart! Plop! Melt, melt…" | 💗 |
| 5 | 9.5–10.5 | 아이가 두 손을 볼에 대고 "Aww~" | "It's a heart!" | 💗 |
| 6 | 10.5–13.5 | 별 마시멜로 퐁당 → 별 모양 그대로 녹음 (노란빛, 반짝) | "Star! Plop! Melt, melt…" | ⭐ |
| 7 | 13.5–17.0 | 코코아 위에 눈사람·하트·별이 나란히 떠 있다 → 아이가 한 모금 → 거품 콧수염, 깔깔 웃음 | "Sip, sip… Mmm, yummy!" | |

> **루프 팁**: 마지막 프레임을 첫 장면(아이 + 머그)과 같은 구도로 끝내면 쇼츠가 자연스럽게 다시 재생되어 시청 지속 시간이 늘어난다.

---

## 2. 영상 생성 프롬프트 (Veo / Gemini, 영어로 입력)

### 핵심 팁: "모양대로 녹기"는 첫 프레임 + 마지막 프레임으로 만든다
AI 영상은 "녹는다"고만 쓰면 모양이 흐물흐물 뭉개지기 쉽다. 그래서 녹는 장면(2·4·6번)은 다음 순서로 만든다.
1. **이미지 생성**으로 *시작 이미지*(코코아 위에 통통한 마시멜로가 떠 있는 장면)와 *끝 이미지*(같은 구도에서 같은 모양이 납작하게 녹은 장면)를 만든다.
2. 영상 도구의 **첫 프레임/마지막 프레임(Frames to video)** 기능에 두 이미지를 넣고 아래 영상 프롬프트를 쓴다.
3. 같은 머그·같은 구도를 유지하도록 끝 이미지는 시작 이미지를 첨부하고 "같은 장면에서 마시멜로만 녹은 모습으로 바꿔 줘"라고 수정해 만든다.

### 공통 스타일 (모든 프롬프트 앞에 붙이기)
```
Cute 3D animated style like a modern family animation film, soft warm lighting, cozy winter kitchen, snow falling outside the window behind, shallow depth of field, vertical 9:16, no text, no subtitles.
```

### 캐릭터 고정 (아이가 나오는 컷에 붙이기)
```
A 3-year-old toddler boy with short brown hair, big blue eyes, rosy cheeks, wearing a cream knit sweater, sitting at a wooden kitchen table.
```
> EP01 썸네일(`snowman/thumb_10.9.jpg`)을 참고 이미지로 함께 넣으면 얼굴이 더 비슷하게 나온다.

---

**컷 1 · 인트로 (0–2초)**
```
[공통 스타일] [캐릭터]
The boy holds up a small white snowman-shaped marshmallow with a tiny smiling face toward the camera, beaming with excitement. In front of him is a big red mug of hot cocoa with gentle steam rising. Medium close-up, slight slow push-in.
```

**컷 2 · 눈사람 녹기 (2–5.5초)** — 첫/마지막 프레임 사용
- 시작 이미지:
```
[공통 스타일] Top-down macro shot looking straight into a red mug of smooth dark hot cocoa. A plump white snowman-shaped marshmallow (two stacked round balls, tiny dot eyes and a smile) floats in the center. Light steam.
```
- 끝 이미지:
```
Same shot, same mug and framing. The snowman marshmallow has melted into a flat, glossy, creamy white puddle on the cocoa surface that keeps the exact snowman silhouette — two connected circles with the little smiling face still visible. Soft foamy edges.
```
- 영상 프롬프트:
```
A snowman marshmallow drops into the cocoa with a small soft splash, bobs once, then slowly and smoothly melts and flattens, spreading into a creamy white snowman-shaped foam that keeps its exact outline. Static top-down camera, satisfying slow motion, ASMR feeling.
```

**컷 3 · 리액션 (5.5–6.5초)**
```
[공통 스타일] [캐릭터]
Close-up of the boy looking down into his mug, eyes widening and mouth open in a delighted "whoa!" expression.
```

**컷 4 · 하트 녹기 (6.5–9.5초)** — 컷 2와 같은 방법
- 시작: `...A plump pastel pink heart-shaped marshmallow floats beside the melted snowman foam.`
- 끝: `...The heart marshmallow has melted into a flat glossy pink puddle that keeps the exact heart shape, next to the white snowman shape.`
- 영상: `A pink heart marshmallow drops into the cocoa with a soft plop, then slowly melts and flattens into a pink heart-shaped foam that keeps its exact outline. Static top-down camera.`

**컷 5 · 리액션 (9.5–10.5초)**
```
[공통 스타일] [캐릭터]
The boy puts both hands on his cheeks and smiles sweetly, "aww", tilting his head.
```

**컷 6 · 별 녹기 (10.5–13.5초)** — 컷 2와 같은 방법
- 시작: `...A plump pale yellow star-shaped marshmallow floats beside the white snowman foam and the pink heart foam.`
- 끝: `...The star marshmallow has melted into a flat glossy yellow puddle that keeps the exact five-pointed star shape, with tiny sparkles. Snowman, heart and star shapes float side by side.`
- 영상: `A yellow star marshmallow drops into the cocoa with a soft plop, then slowly melts and flattens into a yellow star-shaped foam that keeps all five points. A tiny twinkle sparkles on it. Static top-down camera.`

**컷 7 · 마무리 (13.5–17초)**
```
[공통 스타일] [캐릭터]
The boy lifts the red mug with both hands and takes a big sip. He lowers the mug revealing a funny white foam mustache, then giggles happily at the camera. Ends on the same framing as the opening shot.
```

---

## 3. 노래 (Suno, 유료 요금제로 생성)

**Style**
```
cheerful toddler nursery rhyme, playful xylophone and ukulele, soft bells, cozy winter, gentle kid-friendly female vocal, 110 bpm, short
```

**Lyrics**
```
[Verse]
Snowman marshmallow — plop! (plop!)
Melt, melt, melt… it's a snowman!

Heart marshmallow — plop! (plop!)
Melt, melt, melt… it's a heart!

Star marshmallow — plop! (plop!)
Melt, melt, melt… it's a star!

[Outro]
Sip, sip… mmm, yummy!
```
> 노래가 17초보다 길면 처음 17초만 쓰고, 끝에 살짝 페이드아웃한다.
> "plop!" 소리에 맞춰 마시멜로가 떨어지도록 편집하면 훨씬 재미있다.

---

## 4. 편집 (CapCut 기준)

1. 컷 1~7을 위 표의 시간대로 이어 붙인다. 녹는 컷은 가장 만족스럽게 퍼지는 3~3.5초만 남긴다.
2. 녹는 컷은 **0.8배속**으로 살짝 느리게 하면 ASMR 느낌이 산다.
3. 효과음: 퐁당(plop) · 보글 녹는 소리 · 반짝(별) · 아이 웃음. 노래 볼륨은 효과음보다 조금 낮게.
4. 자막은 화면 위쪽 1/3에 큰 이모지와 단어 하나만: `Snowman? ☃️` → `Heart! 💗` → `Star! ⭐`
   - 아래쪽은 쇼츠 버튼과 제목에 가려지므로 비워 둔다.
5. 내보내기: 1080×1920, 30fps, H.264 → `cocoa/ep03_melt_melt_marshmallow.mp4`
6. 썸네일 후보: ① 코코아 위에 눈사람·하트·별이 나란히 떠 있는 장면 ② 거품 콧수염으로 웃는 장면
