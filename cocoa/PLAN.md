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
| 2 | 4.0–8.0 | 분홍 하트 마시멜로가 눈사람 옆에 퐁당 → 하트 모양 그대로 녹는다 | "Heart marshmallow — plop! … it's a heart!" | Heart! 💗 |
| 3 | 8.0–12.0 | 노란 별 마시멜로가 퐁당 → 별 모양 그대로 녹고 반짝 | "Star marshmallow — plop! … it's a star!" | Star! ⭐ |
| 4 | 12.0–15.0 | 코코아 위에 눈사람·하트·별이 나란히 떠 있다. 김이 살랑, 천천히 살짝 다가가며 끝 | "Snowman, heart and star… yummy!" | ☃️💗⭐ |

> **훅**: 첫 프레임부터 마시멜로가 떨어지고 있어야 한다. 빈 컵만 보이는 시간이 길면 바로 넘겨 버린다.
> **루프 팁**: 마지막 장면에서 마시멜로 모양들이 천천히 흐려지며 빈 코코아로 돌아가게 하면, 첫 장면으로 자연스럽게 이어져 다시 재생된다.

---

## 2. 영상 생성 프롬프트 (Veo / Gemini, 영어로 입력)

### 핵심 팁: "모양대로 녹기"는 첫 프레임 + 마지막 프레임으로 만든다
AI 영상은 "녹는다"고만 쓰면 모양이 흐물흐물 뭉개지기 쉽다. 그래서 다음 순서로 만든다.
1. **이미지 생성**으로 아래 이미지 4장을 만든다. 2~4번은 앞 이미지를 첨부하고 "같은 장면에서 ○○만 추가해 줘"라고 수정해야 컵과 구도가 그대로 유지된다.
   - **A** 빈 코코아 머그
   - **B** A + 눈사람 모양으로 녹은 거품
   - **C** B + 하트 모양으로 녹은 거품
   - **D** C + 별 모양으로 녹은 거품
2. 영상 도구의 **첫 프레임/마지막 프레임(Frames to video)** 기능으로 A→B, B→C, C→D 세 클립을 만든다.
3. 세 클립의 끝과 시작이 같은 이미지라서 이어 붙이면 한 번에 찍은 것처럼 매끄럽다.

### 공통 스타일 (모든 프롬프트 앞에 붙이기)
```
Cute 3D animated style, close-up of a big glossy red ceramic mug of smooth dark hot cocoa on a wooden table, seen from slightly above at a 60-degree angle so the cocoa surface fills most of the frame. Soft warm lighting, gentle steam rising, snow falling outside a blurry window in the background, shallow depth of field, vertical 9:16. No people, no hands, no text.
```

### 이미지 프롬프트
**A · 빈 머그**
```
[공통 스타일] The cocoa surface is smooth and empty.
```
**B · 눈사람**
```
Same image, same mug and framing. Add a flat, glossy, creamy white melted marshmallow on the left side of the cocoa surface that keeps the exact snowman silhouette — two connected circles, with tiny dot eyes and a little smile still visible. Soft foamy edges.
```
**C · 하트**
```
Same image, same mug and framing. Keep the white snowman shape. Add a flat, glossy pastel pink melted marshmallow on the right side that keeps the exact heart shape. Soft foamy edges.
```
**D · 별**
```
Same image, same mug and framing. Keep the snowman and heart shapes. Add a flat, glossy pale yellow melted marshmallow at the bottom center that keeps the exact five-pointed star shape, with a tiny sparkle. Soft foamy edges.
```

### 영상 프롬프트
**클립 1 · 눈사람 (A → B)**
```
[공통 스타일] A plump white snowman-shaped marshmallow (two stacked round balls with a tiny smiling face) falls from above into the cocoa with a small soft splash, bobs once, then slowly and smoothly melts and flattens, spreading into a creamy white snowman-shaped foam that keeps its exact outline. Static camera, satisfying slow motion, ASMR feeling.
```
**클립 2 · 하트 (B → C)**
```
[공통 스타일] A plump pastel pink heart-shaped marshmallow falls from above into the cocoa next to the melted snowman with a soft plop, bobs once, then slowly melts and flattens into a pink heart-shaped foam that keeps its exact outline. The snowman shape stays unchanged. Static camera, satisfying slow motion.
```
**클립 3 · 별 (C → D)**
```
[공통 스타일] A plump pale yellow star-shaped marshmallow falls from above into the cocoa with a soft plop, bobs once, then slowly melts and flattens into a yellow star-shaped foam that keeps all five points. A tiny twinkle sparkles on it. The snowman and heart shapes stay unchanged. Static camera, satisfying slow motion.
```
**클립 4 · 마무리 (D에서 시작)**
```
[공통 스타일] The cocoa with a white snowman, a pink heart and a yellow star melted marshmallow shapes floating side by side. Steam swirls gently, the star twinkles once, very slow push-in. Calm and cozy.
```

> 컵 모양이 클립마다 달라지면, 각 클립을 만들 때 A 이미지를 참고 이미지로 함께 넣는다.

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
Snowman, heart and star… yummy!
```
> 노래가 15초보다 길면 처음 15초만 쓰고, 끝에 살짝 페이드아웃한다.
> "plop!" 소리에 맞춰 마시멜로가 떨어지도록 클립 위치를 맞추면 훨씬 재미있다.

---

## 4. 편집 (CapCut 기준)

1. 클립 1~3은 마시멜로가 떨어지기 직전부터 모양이 다 퍼질 때까지 각 4초만 남긴다. 클립 4는 3초.
2. 녹는 부분은 **0.8배속**으로 살짝 느리게 하면 ASMR 느낌이 산다.
3. 효과음: 퐁당(plop) · 보글보글 녹는 소리 · 반짝(별). 노래 볼륨은 효과음보다 조금 낮게.
4. 자막은 화면 위쪽 1/3에 큰 이모지와 단어 하나만: `Snowman? ☃️` → `Heart! 💗` → `Star! ⭐`
   - 아래쪽은 쇼츠 버튼과 제목에 가려지므로 비워 둔다.
5. 내보내기: 1080×1920, 30fps, H.264 → `cocoa/ep03_melt_melt_marshmallow.mp4`
6. 썸네일: 이미지 **D**(세 모양이 모두 떠 있는 장면)를 그대로 쓰면 된다.
