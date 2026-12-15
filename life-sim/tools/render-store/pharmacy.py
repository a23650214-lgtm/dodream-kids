# 약국 360도 사진 만들기 (Blender Cycles) - 가상 약국, 브랜드·사람 없음
# 사용: python pharmacy.py <out_dir> <width> <samples> [node ...]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

random.seed(21)

def p_med(P, x, z, y0):
    img = f'med{random.randrange(8)}'
    w, h, d = 0.17, 0.12, 0.09
    for k in range(3):
        yy = y0 + 0.03 + k * 0.1
        label(w, h, (x, yy - 0.001, z), img, P)
        box((w, d * 0.95, h * 0.98), (x, yy + d / 2, z), mat('#f8fafc', 0.4), P)
    return w + 0.014

def p_bottle(P, x, z, y0):
    c = random.choice(['#f8fafc', '#fef3c7', '#e0f2fe', '#7c2d12'])
    for k in range(2):
        yy = y0 + 0.05 + k * 0.1
        cyl(0.04, 0.13, (x, yy, z), mat(c, 0.25, coat=0.6), P)
        cyl(0.03, 0.03, (x, yy, z + 0.13), mat('#f8fafc', 0.4), P)
    return 0.095

def p_rx(P, x, z, y0):
    img = f'rx{random.randrange(4)}'
    for k in range(2):
        yy = y0 + 0.04 + k * 0.12
        label(0.2, 0.2, (x, yy - 0.001, z), img, P)
        box((0.2, 0.11, 0.2), (x, yy + 0.055, z), mat('#e5e7eb', 0.5), P)
    return 0.215

def shelf_unit(P, L, depth, height, levels, makers, back='#eef2f1'):
    box((L, 0.03, height), (L / 2, depth, 0), mat(back, 0.6), P)
    box((L, depth, 0.1), (L / 2, depth / 2, 0), mat('#cbd5e1', 0.5), P)
    for sx in (0.015, L - 0.015):
        box((0.03, depth, height), (sx, depth / 2, 0), mat('#f1f5f9', 0.35, 0.2), P)
    for li, z in enumerate(levels):
        if li > 0:
            box((L, depth, 0.02), (L / 2, depth / 2, z - 0.02), mat('#f8fafc', 0.3, 0.3), P)
        mk = makers[li % len(makers)]
        x = 0.05
        while x < L - 0.12:
            x += mk(P, x + 0.06, z, 0.0)
    box((L, 0.02, 0.06), (L / 2, depth / 2, height), mat('#e2e8f0', 0.4, 0.3), P)

# ══════════════ 약국 안 ══════════════
W0, W1, D0, H = -4.0, 4.0, -6.6, 2.8
wall = mat('#f6f7f5', 0.8)
box((8, 6.6, 0.02), (0, -3.3, -0.02), tile_mat('#e9ece8', '#e2e5e1', '#b8bdb6', 0.6, 0.2, 'floor'))
box((8, 6.6, 0.05), (0, -3.3, H), mat('#fbfbfa', 0.85))
for x in (-2.4, 0.0, 2.4):
    for y in (-1.4, -3.4, -5.4):
        box((0.6, 1.2, 0.02), (x, y, H - 0.02), mat('#ffffff', emit=7.5, key=('panel',)))
box((0.2, 6.8, H + 0.6), (W0 - 0.1, -3.3, 0), wall)
box((0.2, 6.8, H + 0.6), (W1 + 0.1, -3.3, 0), wall)
box((8.4, 0.2, H + 0.6), (0, D0 - 0.1, 0), mat('#e8f3ec', 0.8))
for (s, l) in [((0.02, 6.6, 0.1), (W0 + 0.01, -3.3, 0)), ((0.02, 6.6, 0.1), (W1 - 0.01, -3.3, 0)), ((8, 0.02, 0.1), (0, D0 + 0.01, 0))]:
    box(s, l, mat('#3f6650', 0.5))
# 앞면 유리 + 문
alu = mat('#9ca3af', 0.3, 0.9)
box((8.2, 0.2, 0.45), (0, 0.05, 0), mat('#d6d3d1', 0.7))
for (xa, xb) in [(-4.0, -0.95), (0.95, 4.0)]:
    obj(PLANE, (xb - xa, 1, H - 0.5), ((xa + xb) / 2, 0.05, 0.45), glass_mat('#f1f7f9'))
    for xx in [xa + k * (xb - xa) / 2 for k in range(3)]:
        box((0.06, 0.12, H - 0.45), (xx, 0.05, 0.45), alu)
    box((xb - xa, 0.12, 0.06), ((xa + xb) / 2, 0.05, 0.42), alu)
box((8.2, 0.12, 0.08), (0, 0.05, H - 0.05), alu)
for x in (-0.95, 0.55):
    obj(PLANE, (0.4, 1, H - 0.4), (x + 0.2, 0.0, 0.05), glass_mat('#f1f7f9'))
    box((0.04, 0.08, H - 0.35), (x, 0.0, 0.0), alu)
    box((0.04, 0.08, H - 0.35), (x + 0.4, 0.0, 0.0), alu)
box((1.9, 0.14, 0.3), (0, 0.06, H - 0.3), alu)
box((1.6, 1.0, 0.012), (0, -0.6, 0.0), mat('#374151', 0.95))
label(0.7, 0.35, (0, 0, 1.3), 'ph_door', frame((2.4, 0.11, 0), pi))  # 밖에서 보이는 문 스티커

# 뒤쪽 조제실 선반 (약사 뒤, 앞이 +y)
BK = frame((3.0, D0 + 0.4, 0), pi)
box((6.0, 0.4, 0.9), (3.0, 0.2, 0), mat('#f1f5f9', 0.5), BK)  # 아래 서랍장
for k in range(10):
    box((0.5, 0.01, 0.32), (0.32 + k * 0.6, -0.005, 0.45), mat('#e2e8f0', 0.4), BK)
    box((0.14, 0.02, 0.025), (0.32 + k * 0.6, -0.02, 0.58), mat('#94a3b8', 0.3, 0.8), BK)
shelf_unit(BK, 6.0, 0.35, 2.3, [0.95, 1.3, 1.65, 2.0], [p_rx, p_bottle, p_med, p_rx])
# 조제실 초록 띠 + 십자
box((8, 0.02, 0.18), (0, D0 + 0.02, 2.45), mat('#16a34a', 0.5))
CR = frame((0, D0 + 0.03, 0), pi)
box((0.5, 0.02, 0.16), (0, 0, 2.47), mat('#ffffff', emit=1.5, key=('crossw',)), CR)

# 계산대 (손님 쪽이 +y, x -2.2..2.2, y -4.1..-4.7)
CT = frame((2.2, -4.1, 0), pi)
L = 4.4
box((L, 0.6, 0.95), (L / 2, 0.3, 0), mat('#f8fafc', 0.5), CT)
box((L, 0.02, 0.14), (L / 2, -0.005, 0.62), mat('#16a34a', 0.5), CT)
box((L + 0.06, 0.68, 0.04), (L / 2, 0.32, 0.95), mat('#e7dcc8', 0.35, coat=0.3), CT)
# 계산대 위: 카드 단말기, 모니터(약사 쪽을 봐요), 작은 진열, 펜꽂이
box((0.09, 0.16, 0.05), (1.0, 0.12, 0.99), mat('#374151', 0.35), CT)
box((0.08, 0.02, 0.05), (1.0, 0.06, 1.03), mat('#60a5fa', emit=1.0, key=('screen2',)), CT)
box((0.5, 0.04, 0.33), (3.3, 0.5, 1.12), mat('#111827', 0.3), CT)
box((0.08, 0.12, 0.16), (3.3, 0.52, 0.99), mat('#374151', 0.3), CT)
for k in range(4):
    yy = 0.12
    label(0.14, 0.1, (3.9 + k * 0.03, yy - 0.001, 0.99), f'med{(k + 5) % 8}', CT)
cyl(0.04, 0.1, (0.6, 0.2, 0.99), mat('#1e3a8a', 0.4), CT)
for k in range(3):
    cyl(0.006, 0.15, (0.58 + k * 0.02, 0.2, 1.0), mat(['#ef4444', '#111827', '#2563eb'][k], 0.4), CT)
# 상담 안내판 (천장에 매달림)
label(1.4, 0.28, (0, 0, 2.15), 'ph_counter', frame((0, -4.0, 0), pi), emit=0.3)
for x in (-0.6, 0.6):
    cyl(0.005, 0.37, (x, -4.0, 2.43), mat('#9ca3af', 0.3, 0.9))

# 왼쪽 벽 진열대 (앞이 +x)
LF = frame((W0 + 0.45, -3.9, 0), radians(90))
shelf_unit(LF, 2.8, 0.45, 1.9, [0.12, 0.5, 0.88, 1.26, 1.64], [p_med])
label(1.4, 0.24, (1.4, -0.02, 2.0), 'ph_cat0', LF)
# 오른쪽 벽 진열대 (앞이 -x)
RT = frame((W1 - 0.45, -1.4, 0), radians(-90))
shelf_unit(RT, 2.5, 0.45, 1.9, [0.12, 0.5, 0.88, 1.26, 1.64], [p_med, p_bottle])
label(1.4, 0.24, (1.25, -0.02, 2.0), 'ph_cat2', RT)
# 가운데 낮은 진열대 (양쪽, 비타민·소화)
MID = frame((-1.9, -2.0, 0), radians(-90))
shelf_unit(MID, 1.0, 0.35, 1.05, [0.1, 0.45, 0.8], [p_med, p_bottle])
MID2 = frame((-1.9 + 0.71, -3.0, 0), radians(90))
shelf_unit(MID2, 1.0, 0.35, 1.05, [0.1, 0.45, 0.8], [p_bottle, p_med])
label(0.9, 0.16, (0.5, -0.02, 1.1), 'ph_cat3', MID)
label(0.9, 0.16, (0.5, -0.02, 1.1), 'ph_cat1', MID2)
# 기다리는 의자 + 혈압계 (오른쪽 앞)
for k in range(3):
    box((0.45, 0.45, 0.44), (3.1 - k * 0.5, -0.55, 0), mat('#5b8c6f', 0.6))
    box((0.45, 0.08, 0.4), (3.1 - k * 0.5, -0.36, 0.44), mat('#5b8c6f', 0.6))
box((0.5, 0.5, 1.0), (3.5, -4.4, 0), mat('#e5e7eb', 0.4))
label(0.3, 0.2, (0, 0, 1.05), 'ph_bp', frame((3.5, -4.66 + 0.5, 0), radians(-90)), emit=0.6)
box((0.35, 0.3, 0.12), (3.5, -4.4, 1.0), mat('#cbd5e1', 0.4))
# 포스터
label(0.5, 0.7, (0, 0, 1.2), 'ph_poster0', frame((W0 + 0.02, -0.7, 0), radians(90)))
label(0.5, 0.7, (0, 0, 1.2), 'ph_poster1', frame((W1 - 0.02, -5.2, 0), radians(-90)))
# 화분
cyl(0.22, 0.45, (-3.5, -0.5, 0), mat('#a16207', 0.7))
sphere(0.4, (-3.5, -0.5, 0.75), mat('#4d7c0f', 0.9), 2)

# ══════════════ 바깥 ══════════════
box((60, 30, 0.02), (0, 15.0, -0.03), tile_mat('#b9b2a7', '#a9a297', '#7d776e', 0.3, 0.75, 'sidewalk'))
box((60, 8, 0.03), (0, 8.2, -0.02), mat('#3f3f46', 0.85))
for x in range(-28, 30, 4):
    box((2.0, 0.15, 0.005), (x, 8.2, 0.01), mat('#f8fafc', 0.6))
box((60, 0.25, 0.15), (0, 4.1, -0.02), mat('#a8a29e', 0.6))
box((60, 0.25, 0.15), (0, 12.3, -0.02), mat('#a8a29e', 0.6))
box((8.4, 0.3, 6.0), (0, 0.15, H + 0.6), mat('#d8cfc0', 0.8))
box((8.4, 0.1, 0.65), (0, 0.33, H + 0.05), mat('#166534', 0.5))
label(5.0, 0.62, (0, 0, H + 0.06), 'ph_sign', frame((0, 0.39, 0), pi), emit=1.0)
# 돌출 간판 (초록 십자)
PG = frame((3.9, 0.9, 0), pi)
box((0.08, 0.6, 0.6), (0, 0, 3.2), mat('#ffffff', 0.4), PG)
box((0.1, 0.42, 0.13), (0, 0, 3.43), mat('#16a34a', emit=1.2, key=('gcross',)), PG)
box((0.1, 0.13, 0.42), (0, 0, 3.29), mat('#16a34a', emit=1.2, key=('gcross',)), PG)
for x in (-2.8, -0.9, 0.9, 2.8):
    for z in (4.5, 6.5):
        box((1.3, 0.05, 1.2), (x, 0.32, z), mat('#64748b', 0.15, 0.3))
for (x0, x1, col, sign, shut) in [(-13, -4.2, '#d6cfc4', 'bakery', False), (4.2, 13, '#cbd5e1', 'stationery', True)]:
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
for x in (-3.6, 3.6):
    cyl(0.3, 0.6, (x, 0.7, 0), mat('#78716c', 0.7))
    sphere(0.45, (x, 0.7, 0.95), mat('#4d7c0f', 0.9), 2)

co = setup_render(sun_elev=40, sun_rot=210)

NODES = {
    'outside': (0.0, 3.2, pi, -0.9),
    'entrance': (0.0, -0.9, pi, -0.9),
    'counter': (0.0, -3.3, pi, -0.9),
}
ang = make_ang(NODES)
link = make_link(NODES, ang)
place = make_place(NODES, ang)
PH = (0.0, -5.0)  # 약사가 서는 자리
meta = {
    'pos': {k: [v[0], round(-v[1], 2)] for k, v in NODES.items()},
    'links': {
        'outside': {'entrance': {'yaw': 0.0, 'pitch': -26.0}},
        'entrance': {'counter': link('entrance', 'counter'), 'outside': {'yaw': 180.0, 'pitch': -26.0}},
        'counter': {'entrance': link('counter', 'entrance')},
    },
    'pharmacist': {**dict(zip(('yaw', 'pitch'), ang('counter', (PH[0], PH[1], 1.3)))), 'dist': place('counter', PH)['dist']},
    'pharmacist_from_entrance': place('entrance', PH),
    'medbag': place('counter', (-0.45, -4.38)),
}
render_nodes(co, NODES, meta)
