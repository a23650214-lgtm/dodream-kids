# 🔔 Jingle Bells Party! — DoDream 버전 제작 계획

- 원곡: *Jingle Bells* (J. Pierpont, 1857) — **퍼블릭 도메인**이라 멜로디를 써도 안전해요.
- 콘셉트: 트리 앞에서 아이와 친구들이 **박수 → 발 구르기 → 빙글빙글 → 포옹**을 하는 크리스마스 파티 율동송이에요.
- 길이: 약 **2분 44초**, 템포 128 BPM, 다장조(C)

## 파일

| 파일 | 용도 |
|---|---|
| `guide_melody.mp3` | 반주와 노래 멜로디(신스 소리)가 함께 들어 있어요. **Suno에 올릴 기준 음원**이에요. |
| `instrumental.mp3` | 같은 반주인데 멜로디가 빠져 있어요. 노래방 버전이나 최종 믹스에 써요. |
| `src/make_music.py` | 음원을 다시 만드는 스크립트예요. 가사나 템포를 바꿀 때 써요. |
| `src/timing.json` | 모든 음절이 몇 초에 나오는지 적혀 있어요. 자막과 영상 편집에 써요. |

---

## 1. 가사 (영어)

```
[Intro]  (sleigh bells, "Jingle bells, jingle bells" 실로폰)

[Chorus 1]
Jingle bells, jingle bells, clap your hands, clap, clap!
Oh what fun it is to sing and dance on Christmas Day, hooray!
Jingle bells, jingle bells, stomp your feet, stomp, stomp!
Oh what fun it is to spin around and round and round, WHEE!

[Verse 1]
Twinkle on the tree, see the lights so big and bright,
Presents underneath, waiting for tonight!
Santa's on his way, with his reindeer in the sky,
Everybody come and join our Christmas party, hooray!

[Chorus 1]  (반복)

[Verse 2]
Listen, can you hear? Jingle, jingle in the sky!
Reindeer on the roof, Santa's saying hi!
Cookies on a plate, and a cup of milk to share,
Ho, ho, ho, he laughs! Ho, ho, ho, he waves goodbye, bye-bye!

[Chorus 2]
Jingle bells, jingle bells, hug your friends, hug, hug!
Oh what fun it is to be with friends on Christmas Day, hooray!
Jingle bells, jingle bells, Merry Christmas, yay!
Oh what fun it is to sing together, Merry Christmas!

[Outro]  (빰! 마지막 화음)
```

> 모든 줄은 원곡 멜로디의 음표 수에 맞춰 한 음절씩 맞춰 놨어요. 그대로 부르면 박자에 딱 맞아요.

---

## 2. Suno로 노래 만들기

### 방법 A — 기준 음원 올리기 (멜로디를 정확하게 맞추고 싶을 때)
1. Suno에서 **오디오 업로드 → Cover**(또는 비슷한 이름의 기능)를 골라요.
2. `guide_melody.mp3`를 올려요.
3. Lyrics 칸에 위 가사를 붙여 넣어요. `[Chorus 1]` 같은 태그도 그대로 넣어요.
4. Style 칸에 아래 스타일을 넣어요.

> Suno 기능 이름이나 메뉴 위치는 버전마다 다를 수 있어요. 업로드한 음원이 거절되면 방법 B로 하세요.

### 방법 B — 가사와 스타일만 넣기
- Lyrics 칸에 위 가사를 넣어요.
- Style 칸 맨 앞에 `Jingle Bells melody,`를 붙여요.
- 결과물이 징글벨 멜로디와 다르면 몇 번 다시 생성해서 가장 비슷한 걸 골라요.

### Style 프롬프트
```
Jingle Bells melody, super bright upbeat Christmas party song for toddlers, 128 BPM, C major, sleigh bells, glockenspiel, bouncy piano, brass stabs, hand claps, cheerful female lead vocal with happy kids choir, shouted "hey!" and "hooray!", clear simple English pronunciation
```
- 노래가 완성되면 **MP3를 이 저장소에 올려 주세요.** 박자를 다시 맞춰서 편집해 드릴게요.

---

## 3. 캐릭터 설정 (모든 장면 프롬프트 앞에 붙여요)

장면마다 캐릭터 모습이 달라지지 않게, 아래 문장을 **모든 프롬프트 맨 앞에 똑같이** 붙여요.

```
3D Pixar-style animation, 16:9, warm cozy lighting.
DoDream boy: a cute 3-year-old boy with fluffy light-brown hair, big round brown eyes, rosy cheeks, wearing red-and-green plaid Christmas pajamas.
Puppy: a small fluffy white puppy with floppy ears and a red collar with a gold bell.
```
- 아이와 강아지는 EP02 "What's Inside?"에 나온 모습 그대로예요. 시리즈가 이어지는 느낌이 나요.
- 산타, 루돌프, 눈사람(EP01)은 필요한 장면에서만 추가해요.

---

## 4. 장면별 AI 영상 프롬프트

- 한 줄이 4마디라서 **7.5초**예요. 한 줄마다 **8초짜리 클립 1개**를 만들면 돼요.
- 박수, 발 구르기 같은 동작은 **노래 박자보다 조금 빠르게** 움직이는 게 좋아요. 편집할 때 박자에 맞춰 잘라요.

| # | 시간 | 가사 | 장면 프롬프트 (캐릭터 설정 뒤에 붙여요) |
|---|---|---|---|
| 1 | 0:00–0:07 | (Intro) | `Slow push-in on a magical Christmas living room at night, glowing Christmas tree, fireplace, snow falling outside the window, golden sparkles swirl in the air` |
| 2 | 0:07–0:15 | clap your hands | `The boy stands in front of the Christmas tree and claps his hands happily to the music, the puppy jumps beside him, front view, full body` |
| 3 | 0:15–0:22 | sing and dance… hooray! | `The boy and the puppy dance side to side and throw their arms up cheering "hooray", confetti and sparkles burst` |
| 4 | 0:22–0:30 | stomp your feet | `Close-up of the boy's feet in fuzzy slippers stomping on a soft rug, then pull back to show him stomping and laughing, the puppy copies him` |
| 5 | 0:30–0:37 | spin around… WHEE! | `The boy spins around and around with arms open, the camera circles him, twinkling lights blur around, he laughs` |
| 6 | 0:37–0:45 | Twinkle on the tree | `The boy points up at the Christmas tree as the lights turn on one by one from bottom to top, the star on top shines bright` |
| 7 | 0:45–0:52 | Presents underneath | `Close-up of colorful wrapped presents under the tree, the puppy sniffs a red gift box and wags its tail` |
| 8 | 0:52–1:00 | Santa's on his way | `Night sky over a snowy village, Santa in his red sleigh pulled by reindeer flies across a big full moon` |
| 9 | 1:00–1:07 | Everybody come… party! | `Friends arrive at the door: a snowman, a little reindeer and a teddy bear, the boy welcomes them, everyone cheers` |
| 10 | 1:07–1:37 | (Chorus 1 반복) | **#2~#5 클립을 다시 쓰되**, 이번에는 친구들(눈사람, 아기 루돌프, 곰인형)이 함께 춤추는 버전으로 새로 만들면 더 좋아요 |
| 11 | 1:37–1:45 | Listen, can you hear? | `The boy cups his hand to his ear and looks up at the ceiling in surprise, the puppy tilts its head, faint golden sparkles fall` |
| 12 | 1:45–1:52 | Reindeer on the roof | `Snowy rooftop at night, cute reindeer tap their hooves, Santa waves hello toward the camera` |
| 13 | 1:52–2:00 | Cookies on a plate | `The boy carefully places a plate of cookies and a cup of milk by the fireplace, smiling` |
| 14 | 2:00–2:07 | Ho ho ho… bye-bye! | `Santa laughs "ho ho ho" by the tree, takes a cookie, winks and waves goodbye, then flies up the chimney in a puff of sparkles` |
| 15 | 2:07–2:15 | hug your friends | `The boy hugs the puppy tightly, the snowman and reindeer join in a big group hug, warm glow` |
| 16 | 2:15–2:22 | be with friends… hooray! | `All friends hold hands in a circle around the Christmas tree and dance` |
| 17 | 2:22–2:30 | Merry Christmas, yay! | `Morning light, the boy finds a present from Santa under the tree, opens it and jumps with joy` |
| 18 | 2:30–2:38 | sing together | `Everyone sings together in front of the tree, wide shot, snow falling outside the window` |
| 19 | 2:38–2:44 | (Outro) | `The camera pulls back out through the window to the snowy house with glowing lights, "Merry Christmas" sparkles in the sky` |

---

## 5. 편집 계획 (클립과 노래가 오면 제가 해요)

- **가로 본편 (2분 44초)**
  - 박자에 맞춰 컷을 전환하고, 가사가 노래방처럼 채워지는 자막을 넣어요. (`src/timing.json` 사용)
  - 인트로 제목 카드와 아웃트로 "Sing again with DoDream!"을 넣어요.
- **세로 쇼츠 3개** (각 약 30초)
  1. Chorus 1 — 박수, 발 구르기, 빙글빙글
  2. Verse 2 — 산타가 왔다 가는 장면
  3. Chorus 2 — 포옹, Merry Christmas
  - 쇼츠마다 "관련 동영상"을 가로 본편으로 연결해요.
- 제목 후보: `Jingle Bells Party! 🔔 Christmas Dance Song for Kids | DoDream`
