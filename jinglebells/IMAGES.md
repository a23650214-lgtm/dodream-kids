# 🖼️ 징글벨 파티송 — 필요한 이미지 목록

이미지를 먼저 만들고 그 이미지로 영상을 만들면(이미지→영상), 장면마다 캐릭터와 거실이 **똑같이** 나와요.

모든 프롬프트 앞에 공통으로 붙여요:
```
3D Pixar-style animation still, soft warm lighting, high detail, cute and cozy,
```

---

## 1. 캐릭터 기준 이미지 ⭐ 가장 중요

흰 배경에 서 있는 전신 이미지예요. 영상 도구의 "캐릭터 참조"나 "첫 프레임"으로 써요.

| 파일 이름 | 캐릭터 | 프롬프트 |
|---|---|---|
| `char_boy.png` | 주인공 아이 | `a cute 3-year-old boy with fluffy light-brown hair, big round brown eyes, rosy cheeks, wearing red-and-green plaid Christmas pajamas and fuzzy slippers, standing and smiling, full body, front view, plain white background` |
| `char_puppy.png` | 강아지 | `a small fluffy white puppy with floppy ears and a red collar with a tiny gold bell, sitting and wagging its tail, full body, plain white background` |
| `char_santa.png` | 산타 | `a friendly chubby Santa Claus with rosy cheeks, round glasses, fluffy white beard, classic red suit, waving, full body, plain white background` |
| `char_reindeer.png` | 아기 루돌프 | `a cute baby reindeer with big shiny eyes, small antlers, glowing red nose, standing, full body, plain white background` |
| `char_snowman.png` | 눈사람 | EP01 눈사람과 같게: `a cheerful snowman with a carrot nose, coal eyes and smile, red scarf, stick arms, full body, plain white background` |
| `char_teddy.png` | 곰인형 | `a soft brown teddy bear with a red bow tie, sitting, full body, plain white background` |

> 아이와 강아지는 EP02 썸네일(`gift/thumb_puppy.jpg`)을 참조 이미지로 같이 넣으면 기존 영상과 똑같이 나와요.

---

## 2. 배경 이미지 (캐릭터 없이)

| 파일 이름 | 쓰는 장면 | 프롬프트 |
|---|---|---|
| `bg_livingroom.png` | ⭐ 메인 무대 (#1~7, 9~11, 13~18) | `a magical cozy Christmas living room at night, big decorated Christmas tree with glowing lights and gold star in the center, presents under the tree, fireplace with stockings on the left, large window with falling snow on the right, soft rug, 16:9, no characters` |
| `bg_night_sky.png` | #8 산타 썰매 | `night sky over a small snowy village, huge glowing full moon, twinkling stars, houses with warm lit windows, 16:9, no characters` |
| `bg_rooftop.png` | #12 지붕 위 루돌프 | `snowy rooftop with a brick chimney at night, moon and stars, village lights below, 16:9, no characters` |
| `bg_fireplace.png` | #13~14 쿠키 | `close-up of a cozy fireplace with stockings, a small table with a plate of cookies and a glass of milk, warm glow, 16:9, no characters` |
| `bg_house_outside.png` | #19 마지막 장면 | `a cute snowy house at night with glowing Christmas lights and a wreath on the door, snow falling, 16:9, no characters` |

---

## 3. 썸네일 (유튜브 업로드용)

| 파일 이름 | 크기 | 프롬프트 |
|---|---|---|
| `thumb_main.png` | 1280×720 (16:9) | `the boy and the white puppy jumping with joy in front of a glowing Christmas tree, arms up, big happy open-mouth smiles, golden bells and confetti flying, bright saturated colors, close-up, empty space on the right side for title text` |
| `thumb_short_1.png` | 1080×1920 (9:16) | `the boy clapping his hands and laughing in front of the Christmas tree, vertical` |
| `thumb_short_2.png` | 1080×1920 (9:16) | `Santa winking and holding a cookie by the fireplace, the boy peeking with a surprised face, vertical` |
| `thumb_short_3.png` | 1080×1920 (9:16) | `the boy hugging the white puppy tightly, both eyes closed and smiling, warm glow, vertical` |

> 썸네일 글자("Jingle Bells Party! 🔔")는 이미지 생성기에 맡기지 말고 비워 두세요. 제가 나중에 깔끔하게 넣어 드릴게요.

---

## 4. 만들지 않아도 되는 것

- 제목 카드, 가사 자막, 끝 화면 "Sing again with DoDream!"은 제가 편집할 때 넣어요.
- 장면마다 첫 프레임을 따로 만들 필요는 없어요. **캐릭터 이미지와 배경 이미지를 함께 참조로 넣고** 영상을 만들면 돼요.

## 만드는 순서

1. 캐릭터 6개를 먼저 만들어요. 아이와 강아지가 제일 중요해요.
2. 거실 배경을 만들어요. 영상의 대부분이 이 장면이에요.
3. 나머지 배경 4개를 만들어요.
4. 썸네일은 영상이 완성된 뒤에, 영상 속 장면을 캡처해서 써도 돼요.

완성된 이미지는 `jinglebells/images/`에 올려 주세요.
