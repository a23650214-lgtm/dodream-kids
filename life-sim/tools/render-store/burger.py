# 햄버거 가게 360도 사진 만들기 (Blender Cycles) - 가상 가게, 브랜드·사람 없음
# 사용: python burger.py <out_dir> <width> <samples> [node ...]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

random.seed(33)
W0, W1, D0, H = -5.0, 5.0, -7.0, 3.0
wood = mat('#a0673a', 0.55)
dark = mat('#3b2a20', 0.6)
steel = mat('#c7ccd1', 0.25, 0.85)
red = mat('#b91c1c', 0.5)
cream = mat('#fff4e0', 0.7)

# ══════════ 가게 안 ══════════
box((10, 7, 0.02), (0, -3.5, -0.02), tile_mat('#7a3e2a', '#6e3726', '#4a2419', 0.45, 0.35, 'bfloor'))
box((10, 7, 0.05), (0, -3.5, H), mat('#efe4d2', 0.85))
for x in (-3.0, -1.0, 1.0, 3.0):
    for y in (-1.2, -2.8):
        box((0.9, 0.9, 0.02), (x, y, H - 0.02), mat('#fff7e6', emit=6.5, key=('bpanel',)))
for x in (-3.0, -0.6, 1.8, 4.0):
    box((0.5, 1.0, 0.02), (x, -5.7, H - 0.02), mat('#fff7e6', emit=6.5, key=('bpanel',)))
# 벽: 아래는 나무, 위는 크림색
for side, x in (('L', W0 - 0.1), ('R', W1 + 0.1)):
    box((0.2, 7.2, H + 0.6), (x, -3.5, 0), cream)
    box((0.04, 7.0, 1.0), (x + (0.12 if side == 'L' else -0.12), -3.5, 0), wood)
box((10.4, 0.2, H + 0.6), (0, D0 - 0.1, 0), mat('#e9d8bd', 0.7))
# 앞 유리 + 문
alu = mat('#4b5563', 0.35, 0.8)
box((10.2, 0.2, 0.45), (0, 0.05, 0), dark)
for (xa, xb) in [(-5.0, -0.95), (0.95, 5.0)]:
    obj(PLANE, (xb - xa, 1, H - 0.5), ((xa + xb) / 2, 0.05, 0.45), glass_mat('#f1f7f9'))
    for xx in [xa + k * (xb - xa) / 3 for k in range(4)]:
        box((0.06, 0.12, H - 0.45), (xx, 0.05, 0.45), alu)
    box((xb - xa, 0.12, 0.06), ((xa + xb) / 2, 0.05, 0.42), alu)
box((10.2, 0.12, 0.08), (0, 0.05, H - 0.05), alu)
for x in (-0.95, 0.55):
    obj(PLANE, (0.4, 1, H - 0.4), (x + 0.2, 0.0, 0.05), glass_mat('#f1f7f9'))
    box((0.04, 0.08, H - 0.35), (x, 0.0, 0.0), alu)
    box((0.04, 0.08, H - 0.35), (x + 0.4, 0.0, 0.0), alu)
box((1.9, 0.14, 0.3), (0, 0.06, H - 0.3), alu)
box((1.6, 1.0, 0.012), (0, -0.6, 0.0), mat('#1f2937', 0.95))

# 주문 계산대 (손님 쪽 +y): x -3.6 .. 2.8, 앞면 y=-4.2
CT = frame((2.8, -4.2, 0), pi)
L = 6.4
box((L, 0.7, 1.02), (L / 2, 0.35, 0), red, CT)
for k in range(16):
    box((0.03, 0.01, 0.8), (0.2 + k * 0.4, -0.004, 0.12), mat('#7f1d1d', 0.5), CT)
box((L + 0.06, 0.78, 0.05), (L / 2, 0.37, 1.02), mat('#3b2a20', 0.3, coat=0.4), CT)
label(1.4, 0.32, (3.4, -0.01, 0.56), 'bg_order', CT)
label(1.4, 0.32, (1.0, -0.01, 0.56), 'bg_pick', CT)
# 계산기 (손님 쪽 화면) - 계산대 x=-0.6 근처
POS = 3.4
box((0.4, 0.32, 0.1), (POS + 0.3, 0.45, 1.07), mat('#1f2937', 0.4), CT)
box((0.36, 0.03, 0.26), (POS + 0.3, 0.52, 1.17), mat('#111827', 0.3), CT)
box((0.28, 0.02, 0.18), (POS - 0.45, 0.16, 1.07), mat('#111827', 0.3), CT)  # 손님용 작은 화면
box((0.24, 0.005, 0.14), (POS - 0.45, 0.152, 1.11), mat('#93c5fd', emit=1.2, key=('screen',)), CT)
box((0.09, 0.15, 0.05), (POS - 0.75, 0.12, 1.07), mat('#374151', 0.35), CT)  # 카드 단말기
# 받는 곳: 금속 선반 + 냅킨·빨대
box((1.6, 0.6, 0.02), (1.0, 0.3, 1.075), steel, CT)
for k in range(2):
    box((0.14, 0.1, 0.16), (0.4 + k * 1.2, 0.55, 1.07), mat('#f8fafc', 0.6), CT)
cyl(0.05, 0.18, (1.9, 0.55, 1.07), mat('#e5e7eb', 0.3), CT)
# 주문 번호 화면 (받는 곳 위)
SC = frame((3.55, -4.6, 0), pi)
box((1.2, 0.08, 0.66), (0, 0.04, 2.1), mat('#111827', 0.3), SC)
label(1.1, 0.55, (0, -0.005, 2.15), 'bg_screen', SC, emit=1.2)
for x in (3.15, 3.95):
    cyl(0.01, 0.26, (x, -4.56, 2.76), mat('#6b7280', 0.3, 0.9))

# 주방 (계산대 뒤)
KB = frame((3.5, D0 + 0.4, 0), pi)
box((7.0, 0.8, 0.92), (3.5, 0.4, 0), steel, KB)
box((7.0, 0.82, 0.04), (3.5, 0.41, 0.92), mat('#d1d5db', 0.2, 0.9), KB)
# 튀김기 2개, 그릴, 후드
for k in range(2):
    box((0.6, 0.7, 0.95), (1.0 + k * 0.7, 0.4, 0), mat('#9ca3af', 0.25, 0.9), KB)
    box((0.5, 0.5, 0.06), (1.0 + k * 0.7, 0.45, 0.95), mat('#a16207', 0.15, coat=1.0), KB)
box((1.4, 0.7, 0.06), (3.2, 0.4, 0.95), mat('#1f2937', 0.3, 0.6), KB)
box((4.0, 0.9, 0.4), (2.6, 0.45, 2.4), mat('#9ca3af', 0.2, 0.9), KB)
# 주방 뒤 선반 + 포장 봉투·컵
box((7.0, 0.3, 0.03), (3.5, 0.15, 1.6), steel, KB)
for k in range(10):
    cyl(0.05, 0.14, (4.3 + k * 0.25, 0.15, 1.63), mat(['#f8fafc', '#dc2626'][k % 2], 0.4), KB)
# 메뉴판 (계산대 뒤 위에 매달림, 손님 쪽을 봐요)
MB = frame((2.6, -4.9, 0), pi)
box((6.4, 0.08, 0.95), (3.2, 0.06, 1.98), dark, MB)
for k, img in enumerate(['bg_menu0', 'bg_menu1', 'bg_set', 'bg_menu2', 'bg_menu3', 'bg_drinks']):
    w = 1.3 if img == 'bg_set' else 0.86
    x = [0.55, 1.5, 2.7, 3.9, 4.85, 5.8][k]
    label(w, 0.86, (x, 0.0, 2.02), img, MB, emit=1.1)
for x in (-0.4, 1.8):
    cyl(0.012, 0.1, (x, -4.86, 2.93), mat('#6b7280', 0.3, 0.9))

# 키오스크 (입구 왼쪽)
KI = frame((-3.6, -1.6, 0), radians(90))
box((0.5, 0.35, 1.0), (0, 0.18, 0), mat('#e5e7eb', 0.4), KI)
box((0.55, 0.12, 0.95), (0, 0.1, 1.0), mat('#f8fafc', 0.4), KI)
label(0.44, 0.7, (0, 0.035, 1.12), 'bg_kiosk', KI, emit=0.8)
KI2 = frame((-3.6, -2.4, 0), radians(90))
box((0.5, 0.35, 1.0), (0, 0.18, 0), mat('#e5e7eb', 0.4), KI2)
box((0.55, 0.12, 0.95), (0, 0.1, 1.0), mat('#f8fafc', 0.4), KI2)
label(0.44, 0.7, (0, 0.035, 1.12), 'bg_kiosk', KI2, emit=0.8)

# 식탁과 의자 (오른쪽, 왼쪽 앞)
def table(x, y, seats=4):
    cyl(0.04, 0.72, (x, y, 0), mat('#1f2937', 0.3, 0.8))
    cyl(0.25, 0.02, (x, y, 0), mat('#1f2937', 0.3, 0.8))
    box((1.1, 0.75, 0.04), (x, y, 0.72), wood)
    for dx in (-0.35, 0.35):
        for dy in (-0.55, 0.55):
            if seats == 2 and dx > 0:
                continue
            box((0.42, 0.42, 0.04), (x + dx, y + dy, 0.45), red)
            box((0.04, 0.04, 0.45), (x + dx, y + dy, 0), mat('#1f2937', 0.3, 0.8))
            box((0.42, 0.04, 0.45), (x + dx, y + dy + (0.21 if dy > 0 else -0.21), 0.47), red)
for (x, y) in [(2.6, -1.2), (4.1, -1.2), (2.6, -2.8), (4.1, -2.8), (-1.9, -1.5), (-2.0, -3.0)]:
    table(x, y)
# 쟁반 반납대 + 쓰레기통
box((0.9, 0.5, 1.0), (4.4, -4.3, 0), wood)
label(0.7, 0.27, (0, 0, 1.15), 'bg_return', frame((4.4, -4.05, 0), pi))
box((0.8, 0.3, 0.03), (4.4, -4.3, 1.0), steel)
# 포스터·화분
label(0.6, 0.84, (0, 0, 1.3), 'bg_poster', frame((W1 - 0.02, -5.2, 0), radians(-90)))
cyl(0.22, 0.5, (-4.4, -0.5, 0), mat('#7c2d12', 0.7))
sphere(0.45, (-4.4, -0.5, 0.85), mat('#4d7c0f', 0.9), 2)

# ══════════ 바깥 ══════════
box((60, 30, 0.02), (0, 15.0, -0.03), tile_mat('#b9b2a7', '#a9a297', '#7d776e', 0.3, 0.75, 'sidewalk'))
box((60, 8, 0.03), (0, 8.2, -0.02), mat('#3f3f46', 0.85))
for x in range(-28, 30, 4):
    box((2.0, 0.15, 0.005), (x, 8.2, 0.01), mat('#f8fafc', 0.6))
box((60, 0.25, 0.15), (0, 4.1, -0.02), mat('#a8a29e', 0.6))
box((60, 0.25, 0.15), (0, 12.3, -0.02), mat('#a8a29e', 0.6))
box((10.4, 0.3, 6.0), (0, 0.15, H + 0.6), mat('#c9b79c', 0.8))
box((10.4, 0.1, 0.75), (0, 0.33, H + 0.05), mat('#b91c1c', 0.5))
label(6.0, 0.72, (0, 0, H + 0.06), 'bg_sign', frame((0, 0.39, 0), pi), emit=1.0)
# 차양
AW = frame((0, 0.6, 0), 0)
for k in range(10):
    box((1.0, 1.0, 0.04), (-4.5 + k * 1.0, 0.55, H - 0.25), mat(['#b91c1c', '#fff4e0'][k % 2], 0.6))
for x in (-3.5, -1.2, 1.2, 3.5):
    for z in (4.6, 6.6):
        box((1.4, 0.05, 1.2), (x, 0.32, z), mat('#64748b', 0.15, 0.3))
for (x0, x1, col, sign, shut) in [(-14, -5.2, '#d6cfc4', 'bakery', True), (5.2, 14, '#cbd5e1', 'stationery', False)]:
    cx = (x0 + x1) / 2
    box((x1 - x0, 6, 9.0), (cx, -3, 0), mat(col, 0.85))
    label(4.0, 0.7, (0, 0, 3.0), sign, frame((cx, 0.03, 0), pi))
    if shut:
        label(5.0, 2.6, (0, 0, 0.0), 'shutter', frame((cx, 0.02, 0), pi))
    else:
        obj(PLANE, (5.0, 1, 2.4), (cx, 0.02, 0.3), mat('#334155', 0.08, 0.2))
    for x in (cx - 2.5, cx, cx + 2.5):
        for z in (4.8, 6.8):
            box((1.3, 0.05, 1.1), (x, 0.02, z), mat('#64748b', 0.15, 0.3))
for i, x in enumerate(range(-30, 31, 10)):
    hh = random.choice([8, 11, 14, 9])
    box((9.5, 6, hh), (x, 18, 0), mat(random.choice(['#c8b8a2', '#a8a29e', '#9a5b45', '#d6c7b0', '#8d9aa6']), 0.85))
    label(9.0, hh - 3.5, (0, 0, 3.0), 'windows', frame((x, 14.98, 0), 0))
    box((9.0, 0.05, 2.6), (x, 14.97, 0), mat('#475569', 0.1, 0.2))
for x in (-7, 7, -18, 18):
    tree(x, 3.2)
for x in (-4.6, 4.6):
    cyl(0.3, 0.6, (x, 0.9, 0), mat('#78716c', 0.7))
    sphere(0.45, (x, 0.9, 0.95), mat('#4d7c0f', 0.9), 2)

co = setup_render(sun_elev=42, sun_rot=160)

NODES = {
    'outside': (0.0, 3.2, pi, -0.9),
    'entrance': (0.0, -0.9, pi, -0.5),
    'counter': (-0.6, -3.1, pi, -0.5),
    'table': (3.3, -2.0, pi / 2, -0.5),
}
ang = make_ang(NODES)
link = make_link(NODES, ang)
place = make_place(NODES, ang)
CASHIER = (-0.6, -5.15)
meta = {
    'pos': {k: [v[0], round(-v[1], 2)] for k, v in NODES.items()},
    'links': {
        'outside': {'entrance': {'yaw': 0.0, 'pitch': -26.0}},
        'entrance': {'counter': link('entrance', 'counter'), 'table': link('entrance', 'table'), 'outside': {'yaw': 180.0, 'pitch': -26.0}},
        'counter': {'table': link('counter', 'table'), 'entrance': link('counter', 'entrance')},
        'table': {'counter': link('table', 'counter'), 'entrance': link('table', 'entrance')},
    },
    'cashier': {**dict(zip(('yaw', 'pitch'), ang('counter', (CASHIER[0], CASHIER[1], 1.3)))), 'dist': place('counter', CASHIER)['dist']},
    'cashier_from_entrance': place('entrance', CASHIER),
    'cashier_from_table': place('table', CASHIER),
    'buzzer': place('counter', (-0.15, -4.45)),
    'tray': place('counter', (1.0, -4.5)),
    'kiosk_entrance': place('entrance', (-3.45, -2.0)),
}
render_nodes(co, NODES, meta)
