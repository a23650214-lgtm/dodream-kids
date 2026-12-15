# 학교 앞 횡단보도 360도 사진 만들기 (Blender Cycles) - 가상 거리, 브랜드·사람 없음
# 사용: python crosswalk.py <out_dir> <width> <samples> [node ...]
# 방향: +y = 북쪽(건너편 가게 쪽), 찻길은 x 방향으로 지나가요.
# 보행 신호등의 불빛(빨간 사람·초록 사람)은 사진에 넣지 않고, 웹에서 켜고 꺼요 (꺼진 신호등만 렌더).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

random.seed(31)
ROAD_S, ROAD_N = -4.0, 4.0  # 찻길 남쪽·북쪽 끝 (연석)
SHOP_Y = 10.0  # 북쪽 가게 앞면

# ══════════════ 바닥: 인도 · 찻길 · 횡단보도 ══════════════
walk = tile_mat('#8f897f', '#857f75', '#66615a', 0.35, 0.8, 'sidewalk')
box((90, 14, 0.15), (0, ROAD_S - 7, 0), walk)  # 남쪽 인도 (연석 높이 15cm)
box((90, SHOP_Y - ROAD_N + 2, 0.15), (0, (ROAD_N + SHOP_Y) / 2 + 1, 0), walk)  # 북쪽 인도
asph = mat('#3b3c40', 0.9)
box((90, ROAD_N - ROAD_S, 0.02), (0, 0, -0.02), asph)
curb = mat('#9c968d', 0.7)
for y in (ROAD_S, ROAD_N):
    box((90, 0.22, 0.16), (0, y, -0.01), curb)
# 차선: 가운데 노란 겹선, 양쪽 흰 점선
yel = mat('#e8b51a', 0.6)
for dy in (-0.08, 0.08):
    box((90, 0.1, 0.004), (0, dy, 0.0), yel)
white = mat('#ecebe6', 0.55)
for y in (-2.0, 2.0):
    for x in range(-44, 45, 6):
        if abs(x) < 4:
            continue
        box((3.0, 0.12, 0.004), (x, y, 0.0), white)
# 횡단보도 (폭 4m, 걷는 방향으로 띠를 건너요)
CW = 4.0
y = ROAD_S + 0.45
while y < ROAD_N - 0.3:
    box((CW, 0.5, 0.006), (0, y, 0.0), white)
    y += 1.0
# 정지선
box((0.3, 3.6, 0.006), (-CW / 2 - 1.6, -2.0, 0.0), white)
box((0.3, 3.6, 0.006), (CW / 2 + 1.6, 2.0, 0.0), white)
# 횡단보도 앞 점자 블록 (노란 블록)
for yy in (ROAD_S - 0.45, ROAD_N + 0.45):
    box((CW - 0.6, 0.6, 0.155), (0, yy, 0), mat('#e9b824', 0.7))
# 차량 진입 막는 볼라드
for x in (-2.45, 2.45, -3.6, 3.6):
    for yy in (ROAD_S - 0.6, ROAD_N + 0.6):
        cyl(0.1, 0.8, (x, yy, 0.15), mat('#6b7280', 0.4, 0.5))

# ══════════════ 보행 신호등 ══════════════
def ped_signal(x, yy, rot, button=False):
    F = frame((x, yy, 0), rot)
    cyl(0.07, 3.3, (0, 0, 0.15), mat('#8b9096', 0.35, 0.7), F)
    box((0.5, 0.3, 1.0), (0, 0.0, 2.1), mat('#202326', 0.4, 0.3), F)
    # 앞면 (꺼진 신호 그림) - 앞이 -y 방향 (frame 기준)
    label(0.42, 0.84, (0, -0.152, 2.18), 'sig_off', F, rough=0.25)
    # 차양
    for zz in (3.03, 2.61):
        box((0.46, 0.14, 0.03), (0, -0.2, zz), mat('#202326', 0.4, 0.3), F)
    if button:
        label(0.18, 0.25, (0.0, -0.08, 1.05), 'sig_button', F)
        box((0.2, 0.12, 0.28), (0, -0.01, 1.03), mat('#e5b80b', 0.5), F)
    return F
SIG_N = (2.5, ROAD_N + 0.5)  # 건너편 신호등 (남쪽을 봐요)
SIG_S = (-2.5, ROAD_S - 0.5)  # 이쪽 신호등 (북쪽을 봐요)
ped_signal(*SIG_N, 0.0)  # frame 앞(-y)이 남쪽
ped_signal(*SIG_S, pi, button=True)  # 북쪽을 봐요
# 차량 신호등 (찻길 위로 뻗은 팔) - 빨간불 켜짐은 차 쪽이라 보행자에게는 옆모습만 보여요
for (x, yy, rot) in [(-6.0, ROAD_S - 0.6, 0), (6.0, ROAD_N + 0.6, pi)]:
    F = frame((x, yy, 0), rot)
    cyl(0.12, 5.4, (0, 0, 0.15), mat('#8b9096', 0.35, 0.7), F)
    box((0.12, 4.2, 0.12), (0, 2.1, 5.3), mat('#8b9096', 0.35, 0.7), F)
    box((1.2, 0.35, 0.4), (0, 3.6, 5.05), mat('#202326', 0.4, 0.3), F)

# ══════════════ 차 ══════════════
def car(x, yy, color, rot=0.0, dark=False):
    F = frame((x, yy, 0), rot)
    body = mat(color, 0.25, 0.4, coat=0.8)
    box((4.2, 1.75, 0.75), (0, 0, 0.3), body, F)
    box((2.3, 1.6, 0.6), (-0.2, 0, 1.03), body, F)
    win = mat('#1c2530' if dark else '#4b5d6e', 0.05, 0.3)
    box((2.2, 1.62, 0.46), (-0.2, 0, 1.08), win, F)
    box((0.05, 1.5, 0.42), (0.98, 0, 1.08), win, F)
    for wx in (-1.35, 1.35):
        for wy in (-0.86, 0.86):
            w = cyl(0.33, 0.24, (wx, wy + 0.12, 0.33), mat('#141414', 0.8), F)
            w.rotation_euler = (pi / 2, 0, 0)
    for wy in (-0.6, 0.6):
        box((0.04, 0.28, 0.14), (2.1, wy, 0.75), mat('#fff6d8', emit=0.6, key=('hl',)), F)
        box((0.04, 0.28, 0.12), (-2.1, wy, 0.75), mat('#b91c1c', 0.4), F)
    box((0.04, 0.5, 0.12), (2.11, 0, 0.45), mat('#e5e7eb', 0.4), F)  # 번호판 (글자 없음)
    return F
car(-11.5, -2.0, '#c8ccd2', 0.0)  # 서쪽 차선, 정지선 뒤에서 기다리는 차
car(-17.0, -2.0, '#7f1d1d', 0.0)
car(14.0, 2.0, '#1e3a8a', pi)
car(21.0, 2.0, '#f4f4f5', pi)
STRANGER = (8.5, 3.0)  # 건너편 연석 옆에 서 있는 모르는 사람의 차 (회색, 창문 어둡게)
car(*STRANGER, '#55595f', pi, dark=True)

# ══════════════ 북쪽 가게들 ══════════════
def shop(cx, w, wall, sign, glass=True, door=True, depth=8):
    box((w, depth, 4.2), (cx, SHOP_Y + depth / 2, 0), mat(wall, 0.85))
    box((w + 0.1, depth, 5.5), (cx, SHOP_Y + depth / 2 + 0.3, 4.2), mat('#d8d2c6', 0.85))
    label(w * 0.8, w * 0.8 / 5.12, (0, 0, 3.4), sign, frame((cx, SHOP_Y - 0.03, 0), 0), emit=0.25)
    box((w, 0.25, 0.12), (cx, SHOP_Y - 0.1, 3.25), mat('#4b5563', 0.4))
    if glass:
        obj(PLANE, (w - 1.0, 1, 2.6), (cx, SHOP_Y - 0.02, 0.35), mat('#2c3a46', 0.06, 0.25))
        for xx in (cx - (w - 1.0) / 2, cx, cx + (w - 1.0) / 2):
            box((0.07, 0.08, 2.7), (xx, SHOP_Y - 0.04, 0.3), mat('#9ca3af', 0.3, 0.9))
    for kx in (-w / 2 + 0.6, w / 2 - 0.6):
        for z in (5.0, 7.2):
            box((1.3, 0.05, 1.2), (cx + kx, SHOP_Y - 0.03, z), mat('#5b6b7a', 0.12, 0.3))
# 경찰 치안센터 (왼쪽)
POLICE_X = -7.5
box((6.0, 6, 3.6), (POLICE_X, SHOP_Y + 3, 0), mat('#e8eef7', 0.7))
box((6.2, 6.2, 0.25), (POLICE_X, SHOP_Y + 3, 3.6), mat('#1e3a8a', 0.5))
label(4.6, 0.9, (0, 0, 2.65), 'cw_police', frame((POLICE_X, SHOP_Y - 0.03, 0), 0), emit=0.4)
obj(PLANE, (1.6, 1, 2.3), (POLICE_X, SHOP_Y - 0.02, 0.15), mat('#2c3a46', 0.06, 0.25))
for xx in (POLICE_X - 2.0, POLICE_X + 2.0):
    obj(PLANE, (1.4, 1, 1.2), (xx, SHOP_Y - 0.02, 1.0), mat('#2c3a46', 0.06, 0.25))
box((0.5, 0.06, 0.5), (POLICE_X + 1.3, SHOP_Y - 0.06, 2.0), mat('#1e3a8a', 0.4))  # 작은 경찰 표시판
box((0.26, 0.07, 0.26), (POLICE_X + 1.3, SHOP_Y - 0.1, 2.12), mat('#facc15', emit=0.3, key=('pstar',)))
box((10.0, 8, 9.0), (POLICE_X - 1, SHOP_Y + 10, 0), mat('#b9ad9b', 0.85))
label(9.0, 5.0, (0, 0, 3.6), 'windows', frame((POLICE_X - 1, SHOP_Y + 5.97, 0), 0))
shop(-1.0, 6.0, '#f3e8e2', 'cw_shop1')  # 꽃집
SHOP_X = 5.5
shop(SHOP_X, 6.0, '#eef5ef', 'cw_shop0')  # 편의점 (가게 직원)
shop(11.5, 5.5, '#e7e5e4', 'cw_shop2')  # 분식
shop(17.5, 6.0, '#e5e7eb', 'cw_shop3', glass=False)
label(5.0, 2.6, (0, 0, 0.0), 'shutter', frame((17.5, SHOP_Y - 0.02, 0), 0))
shop(-14.5, 7.0, '#ded6cb', 'bakery')
# 꽃집 앞 화분
for k in range(5):
    cyl(0.22, 0.35, (-3.2 + k * 0.55, SHOP_Y - 0.6, 0.15), mat('#a16207', 0.7))
    sphere(0.28, (-3.2 + k * 0.55, SHOP_Y - 0.6, 0.72), mat(random.choice(['#db2777', '#f59e0b', '#e11d48', '#a3e635']), 0.8), 2)
# 편의점 앞 파라솔 탁자
cyl(0.03, 2.2, (SHOP_X + 2.0, SHOP_Y - 1.6, 0.15), mat('#e5e7eb', 0.4))
cyl(1.1, 0.05, (SHOP_X + 2.0, SHOP_Y - 1.6, 2.3), mat('#15803d', 0.6))
cyl(0.45, 0.04, (SHOP_X + 2.0, SHOP_Y - 1.6, 0.85), mat('#e5e7eb', 0.4))

# ══════════════ 남쪽: 학교 담장 · 표지판 ══════════════
box((90, 0.35, 1.8), (0, ROAD_S - 7.5, 0.15), mat('#c9b79c', 0.85))
for x in range(-40, 41, 4):
    box((0.4, 0.45, 2.1), (x, ROAD_S - 7.5, 0.15), mat('#b8a487', 0.85))
label(4.0, 0.78, (0, 0, 1.0), 'cw_school', frame((-6.0, ROAD_S - 7.3, 0), pi))
box((60, 30, 12), (0, ROAD_S - 24, 0), mat('#e2ddd3', 0.85))  # 학교 건물 (앞면 y = ROAD_S - 9)
label(40, 7, (0, 0, 2.5), 'windows', frame((0, ROAD_S - 8.97, 0), pi))
# 어린이 보호구역 표지판
F = frame((-4.8, ROAD_S - 0.6, 0), 0)
cyl(0.05, 2.8, (0, 0, 0.15), mat('#8b9096', 0.35, 0.7), F)
label(0.7, 0.7, (0, -0.03, 2.2), 'cw_zone', F)
F2 = frame((6.5, ROAD_N + 0.6, 0), pi)
cyl(0.05, 2.8, (0, 0, 0.15), mat('#8b9096', 0.35, 0.7), F2)
label(0.7, 0.7, (0, -0.03, 2.2), 'cw_zone', F2)
# 나무 · 가로등
for x in (-12, -18, 12, 18, 24, -24):
    tree(x, ROAD_S - 1.6)
    tree(x + 3, ROAD_N + 1.6, 3.0, 1.1)
for x in (-9, 9):
    cyl(0.08, 6, (x, ROAD_S - 1.0, 0.15), mat('#6b7280', 0.35, 0.7))
    box((1.2, 0.2, 0.15), (x + 0.5, ROAD_S - 1.0, 6.0), mat('#6b7280', 0.35, 0.7))
# 먼 건물들 (동서쪽 끝)
for x in (-44, 44):
    box((6, 40, 16), (x, 2, 0), mat('#a8a29e', 0.85))

co = setup_render(sun_elev=42, sun_rot=150, sky_strength=0.4)

NODES = {
    'curb': (0.0, ROAD_S - 1.5, 0.0, -1.5),  # 이쪽 인도, 건너편을 봐요
    'across': (0.0, ROAD_N + 1.6, 0.0, -1.7),  # 건넌 뒤
    'police': (POLICE_X, SHOP_Y - 2.4, 0.0, -1.7),  # 치안센터 앞
    'shop': (SHOP_X, SHOP_Y - 2.4, 0.0, -1.7),  # 편의점 앞
}
OFFICER = (POLICE_X, SHOP_Y - 0.9)
CLERK = (SHOP_X - 1.2, SHOP_Y - 0.9)
# 사람이 설 자리 앞 매대 (위쪽 끝 높이 1.0 m): 상반신 사람 그림을 세워도 자연스러워요
box((1.5, 0.55, 0.85), (CLERK[0], CLERK[1] - 0.55, 0.15), mat('#f4f6f3', 0.5))
box((1.52, 0.04, 0.22), (CLERK[0], CLERK[1] - 0.84, 0.7), mat('#2e8a6e', 0.5))
for k in range(6):
    box((0.16, 0.16, 0.22), (CLERK[0] - 0.55 + k * 0.22, CLERK[1] - 0.6, 1.0), mat(['#f59e0b', '#38bdf8', '#f472b6', '#a3e635', '#fde047', '#fb923c'][k], 0.6))
box((1.2, 0.55, 0.85), (OFFICER[0], OFFICER[1] - 0.55, 0.15), mat('#e8edf5', 0.5))
box((1.22, 0.04, 0.2), (OFFICER[0], OFFICER[1] - 0.84, 0.72), mat('#1e3a8a', 0.5))
ang = make_ang(NODES)
link = make_link(NODES, ang)
place = make_place(NODES, ang)
def sig_lamp(node, sx, sy, z):
    # 신호 불빛 자리: 신호등 앞면에서 조금 앞
    d = place(node, (sx, sy - 0.16 if sy > 0 else sy + 0.16))
    return {**d, 'y': z}
def area_of(node, p, half_len, top):
    yaw, pitch = ang(node, (p[0], p[1], top / 2))
    dist = hypot(p[0] - NODES[node][0], p[1] - NODES[node][1])
    return {'yaw': yaw, 'pitch': pitch, 'w': round(degrees(2 * atan2(half_len, dist)), 1), 'h': round(degrees(2 * atan2(top / 2 + 0.1, dist)), 1)}
meta = {
    'pos': {k: [v[0], round(-v[1], 2)] for k, v in NODES.items()},
    'links': {
        'curb': {'across': link('curb', 'across', 4.0)},
        'across': {'curb': link('across', 'curb', 4.0), 'police': link('across', 'police'), 'shop': link('across', 'shop')},
        'police': {'across': link('police', 'across'), 'shop': link('police', 'shop')},
        'shop': {'across': link('shop', 'across'), 'police': link('shop', 'police')},
    },
    # 신호 불빛 (위쪽 = 빨간 사람, 아래쪽 = 초록 사람), 높이는 바닥 기준
    'sig_curb_red': sig_lamp('curb', *SIG_N, 2.63),
    'sig_curb_green': sig_lamp('curb', *SIG_N, 2.21),
    'sig_across_red': sig_lamp('across', *SIG_S, 2.63),
    'officer': {'at': 'police', **dict(zip(('yaw', 'pitch'), ang('police', (OFFICER[0], OFFICER[1], 1.3)))), 'dist': place('police', OFFICER)['dist']},
    'officer_from_across': place('across', OFFICER),
    'clerk': {'at': 'shop', **dict(zip(('yaw', 'pitch'), ang('shop', (CLERK[0], CLERK[1], 1.3)))), 'dist': place('shop', CLERK)['dist']},
    'clerk_from_across': place('across', CLERK),
    'strangerCar_across': area_of('across', STRANGER, 1.6, 1.6),
    'strangerCar_shop': area_of('shop', STRANGER, 1.6, 1.6),
}
render_nodes(co, NODES, meta)
