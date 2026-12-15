# 약국 · 햄버거 가게 · 횡단보도 그림 (브랜드 없는 일반 이름, 직접 그림)
# 사용: python textures2.py  → tex/*.png  (+ 웹에 올릴 물건 그림은 props/*.png)
from PIL import Image, ImageDraw, ImageFont
import random, json, os
random.seed(9)
F = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
def font(n): return ImageFont.truetype(F, n)
def center(d, xy, text, f, fill, stroke=0, sf=None):
    b = d.textbbox((0, 0), text, font=f, stroke_width=stroke)
    w, h = b[2] - b[0], b[3] - b[1]
    d.text((xy[0] - w / 2 - b[0], xy[1] - h / 2 - b[1]), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=sf)
os.makedirs('tex', exist_ok=True)
os.makedirs('props', exist_ok=True)
def save(name, im): im.save(f'tex/{name}.png')

# ═════════ 약국 ═════════
# 간판: 초록 바탕 + "약" 동그라미 + 이름
im = Image.new('RGB', (2048, 256), '#166534'); d = ImageDraw.Draw(im)
d.ellipse([60, 28, 260, 228], fill='#ffffff'); center(d, (160, 128), '약', font(150), '#166534')
center(d, (1100, 128), '동네 약국', font(160), '#ffffff')
save('ph_sign', im)
# 약 상자 앞면 (일반 이름)
MED = [('#dc2626', '감기약', '콧물 · 기침'), ('#2563eb', '해열제', '열 내림'), ('#16a34a', '소화제', '더부룩할 때'), ('#9333ea', '두통약', '머리 아플 때'),
       ('#ea580c', '파스', '근육통'), ('#0891b2', '밴드', '작은 상처'), ('#ca8a04', '연고', '상처 · 가려움'), ('#db2777', '비타민', '하루 한 알')]
for i, (c, t, s) in enumerate(MED):
    im = Image.new('RGB', (320, 220), '#ffffff'); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 320, 60], fill=c); d.rectangle([0, 190, 320, 220], fill=c)
    center(d, (160, 30), '일반의약품' if i < 4 else '생활 건강', font(30), '#ffffff')
    center(d, (160, 112), t, font(64), c); center(d, (160, 165), s, font(28), '#475569')
    save(f'med{i}', im)
# 조제실 약통·약병 라벨
for i, c in enumerate(['#e5e7eb', '#dbeafe', '#dcfce7', '#fef3c7']):
    im = Image.new('RGB', (200, 200), c); d = ImageDraw.Draw(im)
    for k in range(5): d.rectangle([20, 20 + k * 34, 180, 36 + k * 34], fill='#94a3b8' if k else '#475569')
    save(f'rx{i}', im)
# 진열대 분류 표지
for i, t in enumerate(['감기 · 해열', '소화 · 위장', '밴드 · 연고', '비타민 · 영양']):
    im = Image.new('RGB', (640, 110), '#166534'); d = ImageDraw.Draw(im)
    center(d, (320, 55), t, font(62), '#ffffff'); save(f'ph_cat{i}', im)
# 계산대 위 안내판
im = Image.new('RGB', (1024, 200), '#ffffff'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 1024, 70], fill='#166534'); center(d, (512, 35), '약 상담 · 계산', font(52), '#ffffff')
center(d, (512, 135), '어디가 아픈지 말해 주세요', font(56), '#1f2937')
save('ph_counter', im)
# 포스터
im = Image.new('RGB', (600, 840), '#f0fdf4'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 600, 190], fill='#16a34a'); center(d, (300, 95), '약 먹는 방법', font(76), '#ffffff')
for k, (t, ic) in enumerate([('정해진 양만', '1'), ('정해진 시간에', '2'), ('물과 함께', '3')]):
    y = 280 + k * 170
    d.ellipse([60, y - 50, 160, y + 50], fill='#16a34a'); center(d, (110, y), ic, font(64), '#ffffff')
    center(d, (370, y), t, font(54), '#14532d')
save('ph_poster0', im)
im = Image.new('RGB', (600, 840), '#eff6ff'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 600, 190], fill='#2563eb'); center(d, (300, 95), '손 씻기', font(90), '#ffffff')
d.ellipse([150, 260, 450, 560], fill='#bfdbfe'); center(d, (300, 410), '30초', font(110), '#1d4ed8')
center(d, (300, 680), '비누로 깨끗이', font(60), '#1e3a8a')
save('ph_poster1', im)
# 문 스티커
im = Image.new('RGB', (512, 256), '#ffffff'); d = ImageDraw.Draw(im)
center(d, (256, 80), '어서 오세요', font(70), '#166534'); center(d, (256, 180), '평일 9:00 ~ 21:00', font(44), '#334155')
save('ph_door', im)
# 혈압계 화면
im = Image.new('RGB', (300, 200), '#0f172a'); d = ImageDraw.Draw(im)
center(d, (150, 70), '혈압 재기', font(46), '#86efac'); center(d, (150, 145), '버튼을 누르세요', font(30), '#e2e8f0')
save('ph_bp', im)

# 웹 물건 그림: 약 봉투 (눕혀 놓는 종이 봉투, 위에서 본 모습)
W, H = 640, 440
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.rounded_rectangle([8, 8, W - 8, H - 8], 16, fill='#fbfbf7', outline='#d6d3cb', width=4)
d.rectangle([8, 8, W - 8, 92], fill='#16a34a')
center(d, (W / 2, 50), '약 봉투', font(56), '#ffffff')
center(d, (W / 2, 140), '하루 3번 · 밥 먹고 나서', font(42), '#14532d')
for k, t in enumerate(['아침', '점심', '저녁']):
    x = 130 + k * 190
    d.rounded_rectangle([x - 70, 190, x + 70, 330], 14, outline='#16a34a', width=5, fill='#f0fdf4')
    center(d, (x, 230), t, font(40), '#166534'); center(d, (x, 290), '✔', font(48), '#16a34a')
center(d, (W / 2, 385), '보호자와 함께 먹어요', font(36), '#475569')
im.save('props/medbag.png')

# ═════════ 햄버거 가게 ═════════
im = Image.new('RGB', (2048, 256), '#b91c1c'); d = ImageDraw.Draw(im)
d.rectangle([0, 210, 2048, 256], fill='#facc15')
center(d, (1024, 110), '버거 하우스', font(160), '#ffffff')
save('bg_sign', im)
# 메뉴판 (지어낸 메뉴, 그림은 단순한 도형)
def burger_icon(d, cx, cy, s, top='#d97706'):
    d.pieslice([cx - s, cy - s * 0.9, cx + s, cy + s * 0.5], 180, 360, fill=top)
    d.rectangle([cx - s, cy - 2, cx + s, cy + s * 0.12], fill='#16a34a')
    d.rectangle([cx - s, cy + s * 0.12, cx + s, cy + s * 0.32], fill='#facc15')
    d.rectangle([cx - s, cy + s * 0.32, cx + s, cy + s * 0.58], fill='#7c2d12')
    d.rounded_rectangle([cx - s, cy + s * 0.58, cx + s, cy + s * 0.85], 10, fill='#d97706')
MENU = [('불고기버거', '4,000원', '#d97706'), ('치즈버거', '4,500원', '#d97706'), ('새우버거', '4,500원', '#ea580c'), ('치킨버거', '5,000원', '#b45309')]
for i, (n, p, c) in enumerate(MENU):
    im = Image.new('RGB', (600, 600), '#1f2937'); d = ImageDraw.Draw(im)
    d.ellipse([110, 70, 490, 430], fill='#374151'); burger_icon(d, 300, 260, 150, c)
    center(d, (300, 480), n, font(64), '#ffffff'); center(d, (300, 550), p, font(50), '#fde68a')
    save(f'bg_menu{i}', im)
im = Image.new('RGB', (900, 600), '#1f2937'); d = ImageDraw.Draw(im)
center(d, (450, 60), '세트 메뉴', font(70), '#facc15')
d.rounded_rectangle([60, 120, 840, 470], 30, fill='#374151')
burger_icon(d, 250, 290, 120); d.polygon([(470, 200), (560, 200), (545, 420), (485, 420)], fill='#dc2626')
for k in range(7): d.rectangle([482 + k * 10, 160 + (k % 3) * 12, 489 + k * 10, 220], fill='#fde047')
d.rounded_rectangle([620, 180, 740, 420], 20, fill='#f8fafc'); d.rectangle([620, 250, 740, 320], fill='#ef4444')
center(d, (450, 530), '버거 + 감자튀김 + 음료  +2,000원', font(46), '#ffffff')
save('bg_set', im)
im = Image.new('RGB', (600, 600), '#1f2937'); d = ImageDraw.Draw(im)
center(d, (300, 70), '음료 · 사이드', font(64), '#facc15')
for k, (n, p) in enumerate([('콜라', '1,500원'), ('사이다', '1,500원'), ('오렌지 주스', '2,000원'), ('감자튀김', '2,000원'), ('치즈스틱', '2,500원')]):
    y = 160 + k * 90
    d.text((60, y), n, font=font(50), fill='#ffffff'); d.text((380, y), p, font=font(50), fill='#fde68a')
save('bg_drinks', im)
# 키오스크 화면
im = Image.new('RGB', (400, 640), '#fff7ed'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 400, 90], fill='#b91c1c'); center(d, (200, 45), '주문하기', font(52), '#ffffff')
for r in range(3):
    for c in range(2):
        x, y = 30 + c * 180, 120 + r * 150
        d.rounded_rectangle([x, y, x + 160, y + 130], 14, fill='#ffffff', outline='#fca5a5', width=3)
        burger_icon(d, x + 80, y + 60, 40)
d.rounded_rectangle([30, 570, 370, 625], 14, fill='#16a34a'); center(d, (200, 597), '결제하기', font(40), '#ffffff')
save('bg_kiosk', im)
# 안내판
for name, (t1, t2, c) in {'bg_order': ('주문하는 곳', 'ORDER', '#b91c1c'), 'bg_pick': ('받는 곳', '진동벨이 울리면 오세요', '#1d4ed8')}.items():
    im = Image.new('RGB', (1024, 256), '#ffffff'); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 1024, 110], fill=c); center(d, (512, 55), t1, font(80), '#ffffff')
    center(d, (512, 180), t2, font(60), '#1f2937')
    save(name, im)
# 주문 번호 화면 (기본: 준비 중)
im = Image.new('RGB', (800, 400), '#111827'); d = ImageDraw.Draw(im)
center(d, (400, 80), '주문 번호', font(70), '#fde68a'); center(d, (400, 250), '준비 중', font(110), '#ffffff')
save('bg_screen', im)
# 포스터
im = Image.new('RGB', (600, 840), '#fef3c7'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 600, 200], fill='#dc2626'); center(d, (300, 100), '오늘의 추천', font(80), '#ffffff')
burger_icon(d, 300, 430, 190); center(d, (300, 720), '치즈버거 세트', font(64), '#7c2d12')
save('bg_poster', im)
# 쓰레기·쟁반 반납대 표지
im = Image.new('RGB', (512, 200), '#e5e7eb'); d = ImageDraw.Draw(im)
center(d, (256, 100), '쟁반 놓는 곳', font(64), '#374151'); save('bg_return', im)

# 웹 물건 그림: 진동벨 (서 있는 둥근 원반)
im = Image.new('RGBA', (300, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.ellipse([20, 40, 280, 280], fill='#111827'); d.ellipse([40, 55, 260, 255], fill='#1f2937')
d.ellipse([70, 80, 230, 230], fill='#dc2626'); center(d, (150, 155), '27', font(80), '#ffffff')
im.save('props/buzzer.png')
# 진동벨 울릴 때 (불빛)
im2 = Image.new('RGBA', (300, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(im2)
for r, a in [(150, 60), (130, 110), (110, 170)]:
    d.ellipse([150 - r, 160 - r, 150 + r, 160 + r], outline=(250, 204, 21, a), width=12)
im2.alpha_composite(im)
im2.save('props/buzzer_on.png')

# 웹 물건 그림: 음식 쟁반 (위에서 본 모습, 받는 곳 선반 위에 눕혀요)
im = Image.new('RGBA', (720, 500), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.rounded_rectangle([6, 6, 714, 494], 36, fill='#8b5a2b', outline='#6b4220', width=8)
d.rounded_rectangle([40, 40, 680, 460], 20, fill='#fef3c7')
d.ellipse([70, 110, 330, 370], fill='#d97706'); d.ellipse([90, 128, 310, 350], fill='#f59e0b')
for k in range(14):
    x, y = 120 + (k * 37) % 170, 160 + (k * 53) % 150
    d.ellipse([x, y, x + 14, y + 8], fill='#fff7ed')
d.rectangle([370, 120, 510, 330], fill='#dc2626')
for k in range(9): d.rectangle([378 + k * 14, 70 + (k % 3) * 12, 388 + k * 14, 140], fill='#fde047')
d.ellipse([540, 130, 670, 260], fill='#e5e7eb'); d.ellipse([560, 150, 650, 240], fill='#f8fafc'); d.line([(605, 195), (640, 120)], fill='#ef4444', width=10)
center(d, (360, 420), '27번', font(48), '#92400e')
im.save('props/tray.png')

# ═════════ 횡단보도 ═════════
# 보행 신호등 불빛 (빨간 사람 / 초록 사람) - 웹에서 켜고 끄는 그림
def walker(d, cx, cy, s, col, walking):
    d.ellipse([cx - s * 0.18, cy - s * 0.95, cx + s * 0.18, cy - s * 0.6], fill=col)
    if walking:
        d.polygon([(cx - s * 0.15, cy - s * 0.55), (cx + s * 0.2, cy - s * 0.55), (cx + s * 0.1, cy), (cx - s * 0.2, cy)], fill=col)
        d.line([(cx - s * 0.05, cy), (cx - s * 0.4, cy + s * 0.9)], fill=col, width=int(s * 0.16))
        d.line([(cx + 0.05 * s, cy), (cx + s * 0.35, cy + s * 0.9)], fill=col, width=int(s * 0.16))
        d.line([(cx, cy - s * 0.45), (cx + s * 0.45, cy - s * 0.1)], fill=col, width=int(s * 0.13))
        d.line([(cx, cy - s * 0.45), (cx - s * 0.4, cy - s * 0.05)], fill=col, width=int(s * 0.13))
    else:
        d.rectangle([cx - s * 0.22, cy - s * 0.55, cx + s * 0.22, cy + s * 0.05], fill=col)
        d.rectangle([cx - s * 0.2, cy + 0.05 * s, cx - s * 0.05, cy + s * 0.9], fill=col)
        d.rectangle([cx + s * 0.05, cy + 0.05 * s, cx + s * 0.2, cy + s * 0.9], fill=col)
        d.rectangle([cx - s * 0.36, cy - s * 0.5, cx - s * 0.24, cy], fill=col)
        d.rectangle([cx + s * 0.24, cy - s * 0.5, cx + s * 0.36, cy], fill=col)
for name, col, walking in [('sig_red', '#ff3b30', False), ('sig_green', '#30ff7a', True)]:
    im = Image.new('RGBA', (240, 240), (10, 10, 10, 255)); d = ImageDraw.Draw(im)
    walker(d, 120, 110, 110, col, walking)
    im.save(f'props/{name}.png')
# 꺼진 신호 (렌더용 텍스처)
im = Image.new('RGB', (240, 480), '#0a0a0a'); d = ImageDraw.Draw(im)
walker(d, 120, 110, 110, '#3a1513', False); walker(d, 120, 350, 110, '#0f2a17', True)
save('sig_off', im)
# 남은 시간 숫자 (초록불 깜빡일 때 쓰는 그림)
for n in (9, 3):
    im = Image.new('RGBA', (160, 240), (10, 10, 10, 255)); d = ImageDraw.Draw(im)
    center(d, (80, 120), str(n), font(170), '#30ff7a')
    im.save(f'props/sig_n{n}.png')
# 보행 신호 버튼 상자
im = Image.new('RGB', (300, 420), '#facc15'); d = ImageDraw.Draw(im)
center(d, (150, 60), '보행 신호', font(48), '#1f2937'); center(d, (150, 120), '버튼', font(48), '#1f2937')
d.ellipse([75, 180, 225, 330], fill='#1f2937'); d.ellipse([95, 200, 205, 310], fill='#e5e7eb')
center(d, (150, 380), '누르고 기다리세요', font(30), '#1f2937')
save('sig_button', im)
# 버튼 눌림 불빛 (웹)
im = Image.new('RGBA', (160, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.ellipse([8, 8, 152, 152], fill=(34, 197, 94, 230)); center(d, (80, 80), '기다려요', font(30), '#ffffff')
im.save('props/btn_on.png')
# 가게 간판들
for name, (t, c, fg) in {'cw_shop0': ('편의점', '#15803d', '#ffffff'), 'cw_shop1': ('꽃집', '#db2777', '#ffffff'), 'cw_shop2': ('분식', '#f59e0b', '#1f2937'),
                          'cw_shop3': ('안경점', '#1d4ed8', '#ffffff'), 'cw_police': ('경찰 치안센터', '#1e3a8a', '#ffffff'), 'cw_school': ('학교 앞 · 천천히', '#facc15', '#1f2937')}.items():
    im = Image.new('RGB', (1024, 200), c); d = ImageDraw.Draw(im); center(d, (512, 100), t, font(110), fg); save(name, im)
# 표지판: 어린이 보호구역
im = Image.new('RGB', (400, 400), '#ffffff'); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 400, 400], outline='#dc2626', width=30); center(d, (200, 150), '어린이', font(90), '#1f2937'); center(d, (200, 260), '보호구역', font(80), '#dc2626')
save('cw_zone', im)
print('ok')
