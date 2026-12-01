# EP03 · Twinkle Twinkle Little Star ⭐ — 제작 기획서

> 상태: **완성 · 업로드 대기** (`ep03_twinkle_twinkle_little_star.mp4`, `UPLOAD.md` 참고)
> 목표 길이: 약 **26초** (1080×1920, 세로 쇼츠)

## 한 줄 줄거리
불 꺼진 트리에 **별 오너먼트**가 달려 있다. 아기가 손가락으로 별을 하나씩 가리킬 때마다 **별에 불이 켜진다.**
트리 꼭대기만 비어 있다. **아빠가 목마를 태워 주고**, 아기가 꼭대기에 **큰 별을 꽂으면** 트리 전체가 반짝인다.
마지막에 아기가 창밖 **밤하늘의 진짜 별**을 가리키면, 그 별이 **반짝 윙크하듯 빛나고 별똥별이 지나가며** 끝난다.

## 캐릭터와 배경 (시리즈 연결)
- **아기:** EP02 선물 편의 그 아이다. 갈색 곱슬머리, 빨강·초록 체크무늬 잠옷을 입었다. → `ref_boy_livingroom.jpg`를 참조 이미지로 넣는다.
- **배경:** EP02와 같은 거실이다(벽돌 벽난로, 눈 내리는 창문, 푹신한 러그). 단, 이번 편은 **저녁이라 조금 어둡고**, 트리 전구는 **꺼져 있다.**
- **아빠:** 이번 편에 처음 나온다. 다음 편에도 쓸 수 있도록 외모를 고정한다.
  > `friendly young dad, short dark brown hair, light stubble, cozy green knit sweater, jeans` *(친근한 젊은 아빠, 짧은 짙은 갈색 머리, 옅은 수염, 포근한 초록 니트, 청바지)*
- **별 오너먼트:** 금색 별 5개가 트리에 달려 있다. 처음에는 불이 꺼져 있다(무광 금색).
- **꼭대기 별:** 아기 손바닥 두 개만 한 큰 금색 별이다.

---

## 노래 · 가사 타이밍
**Twinkle Twinkle Little Star**의 가사와 멜로디는 **퍼블릭 도메인**이다. 그래도 **남이 녹음한 음원은 저작권이 있으니 쓰지 않는다.**
→ Suno 유료 요금제로 직접 만든다(EP02와 같은 방식).

**Suno 설정**
- Style: `gentle lullaby, toddler sing-along, music box, soft piano, glockenspiel, warm female vocal, 104 bpm, Christmas sleigh bells`
- Lyrics (1절만 사용):
```
Twinkle, twinkle, little star,
How I wonder what you are!
Up above the world so high,
Like a diamond in the sky.
Twinkle, twinkle, little star,
How I wonder what you are!
```
> 104bpm 기준으로 한 줄은 약 4.4초, 6줄은 약 26초다. 결과물의 앞뒤 무음은 잘라낸다.

| 시간 | 가사 | 장면 | 불 켜지는 별 |
|---|---|---|---|
| 0.0–4.4 | Twinkle, twinkle, little star | ① 아기가 첫 번째 별을 가리킨다 → 불이 켜진다. 두 번째 별 → 불이 켜진다 | ⭐⭐ (2/5) |
| 4.4–8.8 | How I wonder what you are | ② 세 번째, 네 번째 별을 가리킨다 → 불이 켜진다. "우와" 하는 표정 | ⭐⭐⭐⭐ (4/5) |
| 8.8–13.2 | Up above the world so high | ③ 다섯 번째 별 → 불이 켜진다. 고개를 들어 **빈 꼭대기**를 가리킨다. 까치발을 들어도 손이 닿지 않는다 | ⭐⭐⭐⭐⭐ |
| 13.2–17.6 | Like a diamond in the sky | ④ 아빠가 와서 큰 별을 건네고 **목마를 태운다** | — |
| 17.6–22.0 | Twinkle, twinkle, little star | ⑤ 아기가 꼭대기에 별을 꽂는다 → **트리 전체에 불이 켜진다** ✨ | 🌟 전체 |
| 22.0–26.4 | How I wonder what you are | ⑥ 목마를 탄 아기가 창밖 밤하늘의 별을 가리킨다 → **하늘의 별이 반짝 화답하고 별똥별이 지나간다.** 아기가 깜짝 놀라 아빠를 내려다본다 (끝) | 🌠 하늘의 별 |

> 💡 **편집 팁:** "가리키면 → 켜지는" 순간을 **박자(twin-, kle, lit-, star)에 맞춰 컷**하면 아기들이 따라 하기 좋다.
> 불 켜지는 타이밍이 생성 영상에서 어긋나면, 편집기에서 **반짝임(✨) 효과와 '띵' 효과음**을 박자에 맞춰 덧입힌다.

---

## 시작 이미지 프롬프트 (이미지 먼저 만들 때)
각 클립의 **첫 장면**을 이미지로 먼저 만들고, 그 이미지를 영상 생성기의 시작 프레임으로 넣는다.
켜진 별 개수를 이미지마다 정해 두면 클립을 이어 붙였을 때 개수가 맞는다.
참조 이미지 `ref_boy_livingroom.jpg`를 넣고, 아래 **공통 스타일**을 각 프롬프트 앞에 붙인다.

| # | 켜진 별 | 프롬프트 |
|---|---|---|
| 1 | 0/5 | `The toddler stands in front of the dark Christmas tree, raising his index finger toward a gold star ornament, curious face, all five star ornaments unlit, tree top empty.` |
| 2 | 2/5 | `Close-up of the toddler's tiny index finger almost touching a matte gold star ornament on the tree, two other star ornaments already glowing warm gold nearby, soft glow on his cheek.` |
| 3 | 4/5 | `The toddler looking up at the tall tree, four star ornaments glowing, one star still unlit, the very top of the tree empty, low angle shot.` |
| 4 | 5/5 | `A friendly young dad (short dark brown hair, light stubble, green knit sweater, jeans) kneels beside the toddler, holding out a big shiny gold tree-topper star; all five star ornaments glowing, tree string lights still off, tree top empty.` |
| 5 | 5/5 | `The toddler sits on dad's shoulders, dad holding his legs securely, the toddler holds the big gold star up with both hands just below the empty top of the tree, excited face.` |
| 6 | 🌟 전체 | `The toddler on dad's shoulders beside the fully lit, twinkling Christmas tree with the gold star on top; he turns toward the window, pointing at one bright star in the clear starry night sky; snow has stopped.` |

> 이미지 1, 2, 3은 손가락 모양과 개수를 꼭 확인한다.
> 이미지 4에서 정한 아빠 얼굴이 마음에 들면 **그 이미지를 아빠 참조 이미지로 저장**해 두고, 이미지 5·6과 다음 편에도 넣는다.

---

### 이미지 진행 상황 (`frames/`)
> 🎬 `preview_animatic.mp4`: 이미지 7장 + 임시 오르골 반주로 만든 미리보기 (실제 영상 아님)

| 장면 | 파일 | 상태 |
|---|---|---|
| 1 | `scene1.webp` | ✅ 사용 · EP02의 자동차·공룡 장난감이 바닥에 있음 (시리즈 연결) |
| 2 | `scene2.webp` | ✅ 사용 |
| 3 | `scene3.webp` | ✅ 사용 · 장면 1과 같은 구도에서 별이 모두 켜진 버전 (예전 이미지는 `unused/`로 옮김) |
| 3 끝 | `scene3_end.webp` | ✅ 클립 3의 **끝 이미지** (꼭대기에 손이 안 닿아 삐죽) |
| 4 | `scene4.webp` | ✅ 사용 · 아빠 참조 이미지로 저장 |
| 5 | `scene5.webp` | ✅ 사용 |
| 6 | `scene6.webp` | ⚠️ 트리가 절정 이후처럼 환하지 않음 → 다시 만들거나, 클립 5 마지막 장면으로 시작 |

> **의상 변경 (확정):** 이번 편의 아기는 EP02의 체크 잠옷 대신 **주황빛 곱슬머리, 빨강·크림 줄무늬 티셔츠, 청 멜빵바지** 차림이다. 장면 1과 다시 만드는 장면에도 이 모습을 맞춘다.
> `toddler with curly ginger-brown hair, red and cream striped long-sleeve shirt, denim overalls`
> **별 오너먼트:** 실제 이미지에는 6개가 달려 있다. 마지막까지 꺼져 있는 별 1개는 꼭대기 별을 꽂을 때 트리 전체와 함께 켜진다.

---

### 영상 클립 진행 상황 (`clips/`)
| 클립 | 파일 | 상태 |
|---|---|---|
| 1 | `clip1.mp4` | ✅ 사용. 장면 1 구도 그대로, 별이 하나씩 켜짐 |
| 1 (예비) | `clip1_puppy.mp4` | 강아지 나오는 버전. 쓸 경우 0~3.2초만 (3.25초부터 꼭대기 근처가 번쩍임) |
| 2 | `clip2.mp4` | ✅ 사용. 손끝에서 별이 켜지고 "우와" 표정 |
| 3 | `clip3.mp4` | ✅ 사용. 꼭대기를 가리키다 삐죽 |
| 4 | `clip4.mp4` | ✅ 사용. 2.2~3.0초에 아기가 들리는 동작이 빠르고 아빠 얼굴이 잠깐 가려짐 (재생 속도로는 거의 안 보임) |
| 5 | `clip5.mp4` | ✅ 사용. 별을 꽂자 빛이 나선형으로 트리를 감싸며 켜짐. 트리가 알록달록한 장식 트리로 변신 |
| 6 | `clip6.mp4` | ✅ 사용. 하늘의 별이 반짝이고 별똥별이 지나간 뒤 아빠를 내려다봄. 단, 예전 `scene6.webp`에서 시작해 트리가 클립 5보다 어둡고 창문 방향이 반대 → 편집에서 창문 쪽으로 12% 확대해 트리를 덜 보이게 함. 다시 만들 땐 `frames/scene6_start.jpg`에서 시작 |

> 🎬 `roughcut_v2.mp4`: 클립 1~6 전체 가편집본 (임시 반주). `roughcut_v1.mp4`: 클립 1~5를 가사 한 줄(4.6초)에 하나씩 맞춘 가편집본. 임시 반주 사용.

---

## 클립별 영상 생성 프롬프트
공통으로 참조 이미지 `ref_boy_livingroom.jpg`를 넣는다. 각 클립은 5~6초로 생성한 뒤 잘라 쓴다.

**공통 스타일 (모든 프롬프트 앞에 붙인다)**
```
3D animated Pixar-style, vertical 9:16, cozy living room at evening, brick fireplace glowing softly, snowy window, fluffy beige rug, Christmas tree with its string lights OFF, five matte gold star ornaments hanging on the tree, tree top is EMPTY, same toddler boy as reference: messy light-brown hair, big eyes, red-green plaid pajamas, soft warm lighting, gentle camera
```
*(3D 픽사풍, 세로 9:16, 저녁의 아늑한 거실, 은은하게 빛나는 벽돌 벽난로, 눈 오는 창문, 푹신한 베이지 러그. 트리 전구는 꺼져 있고, 무광 금색 별 오너먼트 5개가 달려 있으며, 꼭대기는 비어 있다. 참조 이미지와 같은 아기: 헝클어진 연갈색 머리, 큰 눈, 빨강·초록 체크 잠옷. 부드럽고 따뜻한 조명, 잔잔한 카메라)*

**클립 1 — 별이 하나씩 켜짐 (①)** · 시작 `scene1.webp` → 끝 `scene3.webp`
```
3D animated Pixar-style, vertical 9:16, cozy living room at evening. The same toddler (curly ginger-brown hair, red and cream striped long-sleeve shirt, denim overalls) stands in front of a dark Christmas tree. He points his index finger at one gold star ornament and it softly lights up with a warm golden glow and a few tiny sparkles. He giggles, then points at the next star, and it lights up too. One by one, the star ornaments glow as he points. The small string lights on the tree stay OFF the whole time. The very top of the tree stays EMPTY and DARK, no star or light appears at the top. Gentle, calm glow, no bright flare. Slow, steady camera.
```
*(3D 픽사풍, 세로 9:16, 저녁의 아늑한 거실. 같은 아기(주황빛 곱슬머리, 빨강·크림 줄무늬 긴팔 티, 청 멜빵바지)가 어두운 트리 앞에 서 있다. 아기가 검지로 금색 별 오너먼트 하나를 가리키면, 별이 따뜻한 금빛으로 은은하게 켜지고 작은 반짝임이 조금 인다. 아기가 키득 웃고 다음 별을 가리키면 그 별도 켜진다. 아기가 가리키는 대로 별이 하나씩 빛난다. 트리의 꼬마전구는 끝까지 꺼져 있다. 트리 맨 꼭대기는 끝까지 비어 있고 어두우며, 꼭대기에 별이나 빛이 나타나지 않는다. 눈부신 섬광 없이 잔잔하게 빛난다. 카메라는 천천히, 흔들림 없이 움직인다.)*

**클립 2 — 손가락 클로즈업 (②)** · 시작 `scene2.webp`
```
3D animated Pixar-style, vertical 9:16, close-up. The same toddler (curly ginger-brown hair, red and cream striped long-sleeve shirt) slowly reaches his tiny index finger toward a matte gold star ornament hanging on the Christmas tree. The moment his fingertip almost touches it, the star softly lights up with a warm golden glow and a small puff of sparkles. The warm light reflects on his face, his eyes go wide and sparkly, and he opens his mouth in a round "wow". The small string lights on the tree stay OFF. Gentle, calm glow, no bright flare. Fireplace softly blurred in the background, slow steady camera.
```
*(3D 픽사풍, 세로 9:16, 클로즈업. 같은 아기(주황빛 곱슬머리, 빨강·크림 줄무늬 긴팔 티)가 트리에 매달린 무광 금색 별에 작은 검지를 천천히 뻗는다. 손끝이 거의 닿는 순간 별이 따뜻한 금빛으로 은은하게 켜지고 작은 반짝임이 퐁 하고 퍼진다. 따뜻한 빛이 얼굴에 비치고, 아기의 눈이 동그래지며 반짝이고, 입을 동그랗게 벌려 "우와" 한다. 트리의 꼬마전구는 꺼진 채로 둔다. 눈부신 섬광 없이 잔잔하게 빛난다. 배경의 벽난로는 부드럽게 흐리고, 카메라는 천천히 흔들림 없이 움직인다.)*

**클립 3 — 빈 꼭대기, 손이 안 닿음 (③)** · 시작 `scene3.webp` → 끝 `scene3_end.webp`
```
3D animated Pixar-style, vertical 9:16, cozy living room at evening. The same toddler (curly ginger-brown hair, red and cream striped long-sleeve shirt, denim overalls) stands beside the Christmas tree. All the gold star ornaments are already glowing softly. He slowly looks up at the very top of the tree, which is EMPTY and DARK with no star. He points up at it, then rises on his tiptoes and stretches his arm as high as he can, but he is far too small to reach. He lowers back down and makes a cute puzzled pout, still pointing up. The small string lights on the tree stay OFF. No new lights, no star appears at the top. Slow camera tilt up toward the empty treetop.
```
*(3D 픽사풍, 세로 9:16, 저녁의 아늑한 거실. 같은 아기(주황빛 곱슬머리, 빨강·크림 줄무늬 긴팔 티, 청 멜빵바지)가 트리 옆에 서 있다. 금색 별 오너먼트는 이미 모두 은은하게 빛나고 있다. 아기가 천천히 트리 맨 꼭대기를 올려다보는데, 꼭대기는 별 없이 비어 있고 어둡다. 아기가 꼭대기를 가리키고, 까치발을 들어 팔을 힘껏 뻗지만 키가 너무 작아 닿지 않는다. 다시 발을 내리고, 여전히 위를 가리키며 갸우뚱 귀엽게 입을 삐죽인다. 트리의 꼬마전구는 꺼진 채로 둔다. 새로 켜지는 불빛은 없고, 꼭대기에 별이 생기지 않는다. 카메라는 비어 있는 꼭대기 쪽으로 천천히 올려다본다.)*

**클립 4 — 아빠의 목마 (④)** · 시작 `scene4.webp` → 끝 `scene5.webp`
```
3D animated Pixar-style, vertical 9:16, cozy living room at evening. A friendly young dad (short dark brown hair, light stubble, green knit sweater, jeans) kneels beside the toddler (curly ginger-brown hair, red and cream striped long-sleeve shirt, denim overalls) and gently hands him a big shiny gold tree-topper star. The toddler takes it with both hands, eyes wide, and hugs it to his chest with a big happy smile. The dad smiles, carefully lifts him up and sets him on his shoulders, holding his legs securely with both hands. The toddler laughs, holding the star high. All the gold star ornaments on the tree keep glowing softly, the small string lights stay OFF, and the very top of the tree stays EMPTY. Warm, safe, tender moment, slow steady camera.
```
*(3D 픽사풍, 세로 9:16, 저녁의 아늑한 거실. 친근한 젊은 아빠(짧은 짙은 갈색 머리, 옅은 수염, 초록 니트, 청바지)가 아기(주황빛 곱슬머리, 빨강·크림 줄무늬 긴팔 티, 청 멜빵바지) 옆에 무릎을 꿇고, 반짝이는 큰 금색 꼭대기 별을 살며시 건넨다. 아기가 두 손으로 받아 눈이 동그래지고, 별을 가슴에 꼭 안으며 활짝 웃는다. 아빠가 미소 지으며 아기를 조심스럽게 들어 어깨 위에 앉히고, 두 손으로 아기 다리를 단단히 잡는다. 아기가 웃으며 별을 높이 든다. 트리의 금색 별 오너먼트는 계속 은은하게 빛나고, 꼬마전구는 꺼진 채이며, 트리 맨 꼭대기는 계속 비어 있다. 따뜻하고 안전하고 다정한 순간, 카메라는 천천히 흔들림 없이 움직인다.)*

**클립 5 — 꼭대기 별 + 전체 점등 (⑤)** ⭐ 하이라이트 · 시작 `scene5.webp`
```
3D animated Pixar-style, vertical 9:16, cozy living room at evening. The toddler (curly ginger-brown hair, red and cream striped long-sleeve shirt, denim overalls) sits on his dad's shoulders; the dad (short dark brown hair, light stubble, green knit sweater) holds his legs securely with both hands. The toddler reaches up and carefully places the big gold star on the very top of the Christmas tree. The moment it touches, the top star bursts into bright warm light, and a wave of golden light flows down the whole tree: all the small string lights turn on from top to bottom, every ornament glows, and magical golden sparkles float in the air. The toddler gasps with pure joy, the dad looks up smiling. The room fills with warm golden light. Slow camera pull-back to show the whole glowing tree.
```
*(3D 픽사풍, 세로 9:16, 저녁의 아늑한 거실. 아기(주황빛 곱슬머리, 빨강·크림 줄무늬 긴팔 티, 청 멜빵바지)가 아빠 어깨 위에 앉아 있고, 아빠(짧은 짙은 갈색 머리, 옅은 수염, 초록 니트)가 두 손으로 아기 다리를 단단히 잡고 있다. 아기가 손을 뻗어 큰 금색 별을 트리 맨 꼭대기에 조심스럽게 꽂는다. 별이 닿는 순간 꼭대기 별이 따뜻하고 환하게 빛나고, 금빛 물결이 트리 전체로 흘러내린다. 꼬마전구가 위에서부터 아래로 차례차례 켜지고, 모든 오너먼트가 빛나며, 마법 같은 금빛 반짝임이 공중에 떠다닌다. 아기는 기쁨에 차서 숨을 들이켜고, 아빠는 올려다보며 웃는다. 방 안이 따뜻한 금빛으로 가득 찬다. 카메라가 천천히 뒤로 빠지며 빛나는 트리 전체를 보여 준다.)*

**클립 6 — 엔딩 (⑥)**
```
On dad's shoulders next to the glowing tree, the toddler turns to the window and points his finger at one bright star in the clear night sky outside; that real star twinkles brightly back at him like a wink, then a shooting star streaks across the sky; the toddler gasps with a big open-mouth smile and looks down at dad, eyes sparkling. Camera slowly pushes toward the window.
```
*(빛나는 트리 옆, 아빠 어깨 위의 아기가 창문 쪽으로 몸을 돌려 맑은 밤하늘의 밝은 별 하나를 손가락으로 가리킨다. 하늘의 진짜 별이 윙크하듯 환하게 반짝이고, 별똥별이 하늘을 가로지른다. 아기가 입을 크게 벌리고 활짝 웃으며 아빠를 내려다본다. 눈이 반짝인다. 카메라가 창문 쪽으로 천천히 다가간다.)*

### 생성할 때 주의할 점
- **꼭대기가 비어 있어야 한다.** EP02의 트리에는 꼭대기 별이 있으니, 클립 1~4 프롬프트에 `tree top is EMPTY, no star on top`(꼭대기가 비어 있고, 위에 별이 없음)을 꼭 넣는다.
- **켜진 별 개수를 이어지게 한다.** 클립 2·3을 생성할 때는 앞 클립의 마지막 프레임을 시작 이미지로 넣으면 이미 켜진 별이 그대로 유지된다.
- **목마 장면은 안전하게 보여야 한다.** 아빠가 아기의 다리를 두 손으로 잡고 있어야 한다. 프롬프트에 `dad holding his legs securely`(아빠가 아기 다리를 단단히 잡고 있음)를 추가해도 좋다.
- 클립 6은 창밖 하늘이 **눈 오는 하늘이 아니라 맑은 밤하늘**이어야 별이 보인다. 프롬프트에 `snow has stopped, clear starry night sky`(눈이 그치고 별이 보이는 맑은 밤하늘)를 넣는다.
- 손가락이 6개이거나 뭉개진 컷은 버린다(손 클로즈업인 클립 2에서 특히 확인).

---

## 썸네일 후보 (영상 완성 후 추출)
1. ⭐ 목마를 탄 아기가 꼭대기에 별을 꽂고, 트리 전체에 불이 켜지는 순간 (클립 5)
2. 손가락 끝에서 별이 반짝 켜지는 클로즈업 (클립 2)
3. 창밖 별을 가리키는데 별똥별이 지나가는 장면 (클립 6)

## 업로드 정보 (초안)

**제목**
1. `Twinkle Twinkle Little Star ⭐ Light Up the Christmas Tree! #shorts` ⭐ 추천
2. `Daddy, Help Me Reach the Star! 🎄⭐ #shorts`
3. `Point & Twinkle! Magic Christmas Stars ✨ #shorts`

**설명**
```
Twinkle, twinkle, little star ⭐
Point... and the stars light up! ✨
One, two, three, four, five...
But the top is too high! 🎄
Daddy, up we go! 💛
And look... the sky star winks back! 🌠

Sing along with DoDream this Christmas! 🎄
Can you point to the stars too? 👆⭐

🎵 Twinkle Twinkle Little Star (Traditional) · Arranged by DoDream

#shorts #twinkletwinklelittlestar #christmas #nurseryrhymes #kidssongs #toddler #christmastree #dodream
```

**태그**
```
twinkle twinkle little star, nursery rhymes, christmas tree, christmas for kids, kids songs, toddler songs, sing along, lullaby, daddy and baby, 3d animation, dodream
```

**업로드 설정**
- [ ] 시청자층: **"예, 아동용입니다"**
- [ ] 변경되거나 합성된 콘텐츠: **아니요** (3D 애니메이션)
- [ ] 언어: 영어
- [ ] 재생목록: **"Christmas with DoDream 🎄"** (EP02와 같은 재생목록)
- [ ] 확인(Checks) 단계에서 **저작권 문제 없음** 확인
  - 동요 자체는 퍼블릭 도메인이지만, 음원은 반드시 직접 만든 Suno 음원을 쓴다.
- [ ] 예약 업로드: EP02 다음 순서로, **한국 시간 오전 7~9시**
