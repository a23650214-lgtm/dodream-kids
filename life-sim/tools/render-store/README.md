# 360도 장면 이미지 만들기 (Blender)

`public/assets/store/*.jpg`는 이 스크립트로 만든 **가상 편의점 3D 렌더 이미지**예요. 실제 브랜드나 사람은 없어요.

```bash
python -m venv bvenv && bvenv/bin/pip install bpy
python textures.py                           # 상품 라벨 이미지 만들기 (tex/)
bvenv/bin/python store.py out 4096 40        # 4곳 렌더 + 각도 정보(meta.json)
```
`meta.json`에는 이동 표시·우유 영역·직원 자리의 각도가 들어 있어요. 이 값을 `public/scenes/convenience.json`에 옮겨 적으면 돼요.

## 다른 장면
```bash
mkdir -p tex && python textures.py && python textures2.py   # 간판·신호등 그림 (tex/, props/)
bvenv/bin/python burger.py out 4096 40      # 햄버거 가게 → public/scenes/burger.json
bvenv/bin/python pharmacy.py out 4096 40    # 약국 → public/scenes/pharmacy.json
bvenv/bin/python crosswalk.py out 4096 40   # 횡단보도 → public/scenes/crosswalk.json
```
- 횡단보도 사진의 신호등은 불이 꺼진 모습이에요. 빨간불·초록불은 웹에서 사진 위에 그림(`props/sig_red.png`, `sig_green.png`)을 겹쳐서 켜고 꺼요. 자리는 `meta.json`의 `sig_curb_red`·`sig_curb_green` (y = 불빛 가운데 높이, 웹 설정의 y는 그림 아래 끝 높이).
- 마지막에 위치 이름을 적으면 그 위치만 다시 렌더해요: `crosswalk.py out 1024 8 shop police`
