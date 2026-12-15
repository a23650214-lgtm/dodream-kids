# 녹화 확인용 모아 보기: python3 sheet.py 녹화이름 초1 초2 ... → work/sheet_이름.jpg
import json, sys, bisect
from PIL import Image, ImageDraw
name = sys.argv[1]; ts = [float(x) for x in sys.argv[2:]]
m = json.load(open(f'work/rec/{name}/meta.json'))
T = [f['t'] for f in m['frames']]
W, H = 640, 360
sheet = Image.new('RGB', (W * 3, H * ((len(ts) + 2) // 3)), 'white')
for i, t in enumerate(ts):
    k = max(0, bisect.bisect_right(T, t * 1000) - 1)
    im = Image.open(f"work/rec/{name}/{m['frames'][k]['file']}").resize((W, H))
    ImageDraw.Draw(im).text((8, 8), f'{t:.1f}s', fill='red')
    sheet.paste(im, ((i % 3) * W, (i // 3) * H))
sheet.save(f'work/sheet_{name}.jpg', quality=85)
