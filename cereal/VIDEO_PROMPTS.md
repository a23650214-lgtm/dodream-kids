# 🥣 Crunch Crunch Cereal! — 영상 프롬프트

장면마다 **고른 이미지를 첫 프레임으로 넣고** 아래 프롬프트로 영상을 만든다.

## 길이 맞추기
BGM(`bgm_14s.mp3`)은 **14.4초**이고, 한 마디가 **2.4초**이다.
장면을 마디 단위로 자르면 화면이 바뀌는 순간이 박자에 딱 맞는다.

| 장면 | 영상에 쓰는 길이 | 들어가는 시간 | 생성 길이 |
|---|---|---|---|
| 1. 기대하는 얼굴 | **2.4초** | 0.0 ~ 2.4초 | 5초 |
| 2. 시리얼 쏟기 | **2.4초** | 2.4 ~ 4.8초 | 5초 |
| 3. 우유 붓기 | **2.4초** | 4.8 ~ 7.2초 | 5초 |
| 4. 바삭! 한 입 ⭐ | **4.8초** | 7.2 ~ 12.0초 | 5초 |
| 5. 우유 수염 + 빈 그릇 | **2.4초** | 12.0 ~ 14.4초 | 5초 |
| **합계** | **14.4초** | | |

- 영상 AI는 보통 5초부터 만들 수 있다. 5초로 만들고, **가장 움직임이 좋은 구간**만 잘라 쓴다.
- 영상 AI가 소리를 만들어 주더라도 쓰지 않는다. 효과음은 따로 넣는다.

## 1. 기대하는 얼굴 — 2.4초
```
The character taps the empty bowl twice with the spoon, bounces happily in the seat, and looks at the camera with a big excited grin. Bear ears on the hood wiggle slightly. Static camera, gentle morning light. Keep the character's face and outfit exactly the same. No text.
```

## 2. 시리얼 쏟기 — 2.4초
```
Colorful ring cereal pours into the bowl from above, pieces bouncing and rolling. The character leans forward with wide eyes and slowly opens the mouth in amazement. Slow push-in toward the bowl. Keep the character's face and outfit exactly the same. No text, no logos.
```

## 3. 우유 붓기 — 2.4초
```
Milk pours smoothly into the bowl and the cereal floats up. One small milk drop splashes up and lands on the character's nose. The character blinks, scrunches the nose, and giggles. Close-up, static camera. Keep the character's face and outfit exactly the same. No text, no logos.
```

## 4. 바삭! 한 입 — 4.8초 ⭐
```
The character scoops a big spoonful of cereal, takes a huge bite, and chews happily with puffed cheeks, eyes squeezed shut in delight, head bobbing side to side with each chew. A few cereal crumbs fall. Close-up on the face, slight slow-motion on the bite. Keep the character's face and outfit exactly the same. No text.
```

## 5. 우유 수염 + 빈 그릇 — 2.4초
```
The character lowers the bowl after drinking, revealing a white milk mustache, then pushes the empty bowl toward the camera with both hands and smiles big, as if asking for more. Slight push-in toward the camera. Keep the character's face and outfit exactly the same. No text.
```

## 편집할 때
- 효과음 위치: 0.3초·0.9초 그릇 톡톡 / 2.4초 시리얼 차르르 / 4.8초 우유 쪼르르 / 약 6초 방울 톡 / **7.5초 아삭!** 이후 바삭바삭 / 12초 꿀꺽 / 13.5초 "음~!"
- 소리 크기: 효과음 100%, BGM 20~30%.
