# 직원 이미지 (가상 인물)

**직원 이미지는 Google Flow로 만든 가상 인물이에요. 실제 인물이 아니에요.**

| 파일 | 인물 | 쓰는 곳 |
|---|---|---|
| clerk_kind.webp | 청록색 조끼 여성 직원 | 편의점 (다정한 직원, 기본) |
| clerk_busy.webp | 남색 조끼 남성 직원 | 편의점 (바쁜 직원: 3~4단계 + '바쁨' 성격) |
| burger.webp | 빨간 모자 남성 직원 | 햄버거 가게 |
| pharmacist.webp | 흰 가운 약사 | 약국 |

- `*_cutout.webp`: 배경을 지운 사람 그림 (3D 화면 계산대에 세워요).
- `originals/`: 받은 원본 (PNG). 웹에는 WebP를 써요.
- 어떤 사진을 어디에 쓸지, 얼굴 위치(focus)는 장면 설정 파일에 적어요.
  - 편의점: `public/scenes/convenience.json`
  - 햄버거 가게: `public/scenes/burger.json` / 약국: `public/scenes/pharmacy.json` (`npcs`에 계산대 높이도 적어요)

## 영상으로 바꾸기
같은 폴더에 아래 이름으로 영상을 넣으면, 대화 화면에서 사진 대신 영상을 자동으로 써요.
- 가만히 있을 때: `clerk_kind_idle.mp4` / 말할 때: `clerk_kind_talk.mp4`
- 다른 사람도 같은 규칙: `clerk_busy_idle.mp4`, `burger_talk.mp4`, `pharmacist_idle.mp4` …
- 영상이 없으면 지금처럼 사진을 써요.

## 횡단보도 장면
- 편의점 앞 가게 직원: `clerk_kind_cutout.webp`를 매대 뒤에 세워요 (거리 장면이라 가게 안 사진 대화 화면은 쓰지 않아요).
- 경찰관: 아직 이미지가 없어서 3D 인물로 보여요. Google Flow로 만든 가상 경찰관(가슴 위, 안내 탁자 뒤, 정면) 이미지를 `police.webp`, 배경을 지운 그림을 `police_cutout.webp`로 넣고 `public/scenes/crosswalk.json`의 `people`에 `police`를 적으면 바뀌어요.
