# 상품 라벨·간판·포스터 이미지 (브랜드 없는 일반 이름)
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, json, math
random.seed(7)
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
def font(n): return ImageFont.truetype(F, n)
def center(d, xy, text, f, fill, stroke=0, sf=None):
    b = d.textbbox((0,0), text, font=f, stroke_width=stroke)
    w, h = b[2]-b[0], b[3]-b[1]
    d.text((xy[0]-w/2-b[0], xy[1]-h/2-b[1]), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=sf)
out = {}
def save(name, im):
    im.save(f'tex/{name}.png'); out[name] = im.size

# 우유팩 (앞면)
for i,(band,txt) in enumerate([('#1d4ed8','신선 우유'),('#0ea5e9','저지방 우유'),('#1d4ed8','신선 우유')]):
    im = Image.new('RGB',(256,640),'#f8fafc'); d = ImageDraw.Draw(im)
    d.rectangle([0,0,256,120], fill=band)
    d.ellipse([60,330,196,470], fill='#e0f2fe')
    center(d,(128,230),txt,font(50 if len(txt)<5 else 40),band)
    center(d,(128,400),'1A',font(56),'#1e3a8a')
    center(d,(128,560),'1000ml',font(40),'#334155')
    d.rectangle([0,610,256,640], fill=band)
    save(f'milk{i}', im)
# 바나나·딸기 우유 (작은 병)
for i,(c,t) in enumerate([('#facc15','바나나맛'),('#f472b6','딸기맛'),('#a16207','초코맛')]):
    im = Image.new('RGB',(200,260),c); d = ImageDraw.Draw(im)
    d.rectangle([0,90,200,170], fill='#ffffff')
    center(d,(100,130),t,font(36),'#1f2937'); center(d,(100,210),'우유',font(40),'#ffffff',3,'#1f2937')
    save(f'flav{i}', im)
# 음료 병 라벨
DR = [('#f97316','오렌지 주스'),('#16a34a','녹차'),('#38bdf8','생수'),('#7c3aed','포도 탄산'),('#dc2626','사과 주스'),('#0f766e','보리차'),('#eab308','레몬 탄산'),('#1e40af','이온 음료')]
for i,(c,t) in enumerate(DR):
    im = Image.new('RGB',(300,200),c); d = ImageDraw.Draw(im)
    d.rectangle([0,60,300,140], fill='#ffffff' if i%2==0 else '#fef3c7')
    center(d,(150,100),t,font(40 if len(t)<5 else 34),c)
    center(d,(150,172),'500ml',font(26),'#ffffff')
    save(f'drink{i}', im)
# 과자 봉지
SN = [('#facc15','감자칩','#b91c1c'),('#ef4444','새우맛 과자','#fff'),('#7c2d12','초코 쿠키','#fde68a'),('#22c55e','옥수수 스낵','#fff'),('#3b82f6','양파링','#fff'),('#a855f7','고구마칩','#fff'),('#f97316','매운맛 칩','#fff'),('#fde047','팝콘','#9a3412')]
for i,(c,t,tc) in enumerate(SN):
    im = Image.new('RGB',(320,400),c); d = ImageDraw.Draw(im)
    d.ellipse([60,170,260,370], fill=tuple(min(255,int(int(c[k:k+2],16)*1.25)) for k in (1,3,5)))
    center(d,(160,95),t,font(48 if len(t)<5 else 38),tc,3,'#1f2937')
    for k in range(5): d.ellipse([100+k*25,240+(k%2)*30,150+k*25,290+(k%2)*30], fill='#fbbf24' if i!=2 else '#451a03')
    save(f'snack{i}', im)
# 컵라면 / 봉지라면
for i,(c,t) in enumerate([('#dc2626','매운 라면'),('#f59e0b','튀김 우동'),('#16a34a','김치 라면'),('#ea580c','짜장 라면')]):
    im = Image.new('RGB',(400,240),c); d = ImageDraw.Draw(im)
    d.rectangle([0,170,400,240], fill='#ffffff')
    center(d,(200,85),t,font(58),'#ffffff',4,'#1f2937'); center(d,(200,205),'큰 컵',font(34),c)
    save(f'ramen{i}', im)
# 가격표 띠
im = Image.new('RGB',(1024,64),'#fef9c3'); d = ImageDraw.Draw(im)
for k in range(8):
    x = k*128; d.rectangle([x+4,6,x+124,58], fill='#ffffff', outline='#ca8a04', width=2)
    center(d,(x+64,32),random.choice(['1,200원','1,500원','1,800원','2,000원','2,500원','900원']),font(26),'#111827')
save('price', im)
# 간판 (브랜드 없음)
im = Image.new('RGB',(2048,256),'#15803d'); d = ImageDraw.Draw(im)
d.rectangle([0,200,2048,256], fill='#facc15')
center(d,(1024,105),'편의점  24시',font(150),'#ffffff')
save('sign', im)
# 냉장고 위 표지판
for i,t in enumerate(['우유 · 유제품','음료','물 · 차']):
    im = Image.new('RGB',(640,96),'#1e3a8a'); d = ImageDraw.Draw(im)
    center(d,(320,48),t,font(56),'#ffffff'); save(f'fsign{i}', im)
# 포스터
im = Image.new('RGB',(600,840),'#fff7ed'); d = ImageDraw.Draw(im)
d.rectangle([0,0,600,200], fill='#ef4444'); center(d,(300,100),'이달의 행사',font(84),'#ffffff')
center(d,(300,360),'1 + 1',font(180),'#dc2626'); center(d,(300,560),'음료 · 과자',font(72),'#1f2937'); center(d,(300,700),'행사 상품을 확인하세요',font(40),'#475569')
save('poster0', im)
im = Image.new('RGB',(600,840),'#ecfeff'); d = ImageDraw.Draw(im)
d.rectangle([0,0,600,200], fill='#0891b2'); center(d,(300,100),'따뜻한 도시락',font(70),'#ffffff')
d.rounded_rectangle([90,260,510,560],40,fill='#fde68a'); d.ellipse([130,300,300,450],fill='#ffffff'); d.rectangle([330,300,470,520],fill='#16a34a'); d.ellipse([150,460,290,540],fill='#b45309')
center(d,(300,680),'전자레인지 있어요',font(50),'#0e7490')
save('poster1', im)
# 계산대 앞 안내판
im = Image.new('RGB',(512,256),'#ffffff'); d = ImageDraw.Draw(im)
d.rectangle([0,0,512,70], fill='#15803d'); center(d,(256,35),'계산하는 곳',font(48),'#ffffff')
center(d,(256,160),'줄을 서 주세요',font(52),'#1f2937')
save('paysign', im)
# 맞은편 건물 창문 / 이웃 가게
im = Image.new('RGB',(512,512),'#cbd5e1'); d = ImageDraw.Draw(im)
for r in range(4):
    for c in range(4):
        d.rectangle([20+c*125,20+r*125,120+c*125,110+r*125], fill=random.choice(['#475569','#64748b','#94a3b8','#334155']))
save('windows', im)
im = Image.new('RGB',(1024,512),'#9ca3af'); d = ImageDraw.Draw(im)
for y in range(0,512,18): d.line([0,y,1024,y], fill='#6b7280', width=4)
save('shutter', im)
im = Image.new('RGB',(1024,200),'#7c2d12'); d = ImageDraw.Draw(im); center(d,(512,100),'빵집',font(120),'#fde68a'); save('bakery', im)
im = Image.new('RGB',(1024,200),'#1e3a8a'); d = ImageDraw.Draw(im); center(d,(512,100),'문구점',font(120),'#ffffff'); save('stationery', im)
json.dump(out, open('tex/sizes.json','w'))
print(len(out),'textures')
