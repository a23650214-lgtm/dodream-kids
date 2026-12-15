# 편의점 360도 이미지 만들기 (Blender)

`public/assets/store/*.jpg`는 이 스크립트로 만든 **가상 편의점 3D 렌더 이미지**예요. 실제 브랜드나 사람은 없어요.

```bash
python -m venv bvenv && bvenv/bin/pip install bpy
python textures.py                           # 상품 라벨 이미지 만들기 (tex/)
bvenv/bin/python store.py out 4096 40        # 4곳 렌더 + 각도 정보(meta.json)
```
`meta.json`에는 이동 표시·우유 영역·직원 자리의 각도가 들어 있어요. 이 값을 `public/scenes/convenience.json`에 옮겨 적으면 돼요.
