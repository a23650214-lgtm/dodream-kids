# 편의점 360도 사진 만들기 (Blender Cycles)
# 사용: python store.py <out_dir> <width> <samples> [node ...]
import bpy, bmesh, math, random, json, sys, os
from math import radians, pi, atan2, degrees, hypot
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out')
WIDTH = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 32
ONLY = sys.argv[4:]
os.makedirs(OUT, exist_ok=True)
random.seed(11)
EYE = 1.5

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
COL = scene.collection

# ── 재질 ─────────────────────────────────────────
_mats = {}
def hexrgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1.0,)

def mat(color='#cccccc', rough=0.5, metal=0.0, emit=0.0, img=None, coat=0.0, key=None, spec=0.5):
    k = key or (color, rough, metal, emit, img, coat)
    if k in _mats:
        return _mats[k]
    m = bpy.data.materials.new(str(len(_mats)))
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = hexrgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if img:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.join(TEX, img + '.png'), check_existing=True)
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if emit:
            nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = emit
    elif emit:
        b.inputs['Emission Color'].default_value = hexrgb(color)
        b.inputs['Emission Strength'].default_value = emit
    _mats[k] = m
    return m

def glass_mat(tint='#eef6f8'):
    k = ('glass', tint)
    if k in _mats:
        return _mats[k]
    m = bpy.data.materials.new('glass')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    tr.inputs['Color'].default_value = hexrgb(tint)
    gl = nt.nodes.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = 0.02
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.12
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lw.outputs['Fresnel'], mx.inputs['Fac'])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(gl.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    _mats[k] = m
    return m

def tile_mat(c1, c2, mortar, size, rough, key):
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = 0.0
    br.inputs['Color1'].default_value = hexrgb(c1)
    br.inputs['Color2'].default_value = hexrgb(c2)
    br.inputs['Mortar'].default_value = hexrgb(mortar)
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Mortar Size'].default_value = 0.006
    br.inputs['Brick Width'].default_value = size
    br.inputs['Row Height'].default_value = size
    nt.links.new(geo.outputs['Position'], br.inputs['Vector'])
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    _mats[key] = m
    return m

# ── 기본 도형 (공유 메시) ────────────────────────────
def make_cube():
    me = bpy.data.meshes.new('cube')
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.z += 0.5
    bm.to_mesh(me)
    bm.free()
    return me

def make_cyl(seg=20):
    me = bpy.data.meshes.new('cyl')
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=0.5, radius2=0.5, depth=1.0)
    for v in bm.verts:
        v.co.z += 0.5
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return me

def make_plane():
    # 앞면이 -Y 를 보는 1×1 판 (아래 가운데가 원점)
    me = bpy.data.meshes.new('plane')
    me.from_pydata([(-0.5, 0, 0), (0.5, 0, 0), (0.5, 0, 1), (-0.5, 0, 1)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, co in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = co
    return me

CUBE, CYL, PLANE = make_cube(), make_cyl(), make_plane()
_count = [0]

def obj(mesh, size, loc, m, parent=None, rot=0.0):
    _count[0] += 1
    o = bpy.data.objects.new(f'o{_count[0]}', mesh)
    o.scale = size
    o.location = loc
    o.rotation_euler = (0, 0, rot)
    if not mesh.materials:
        mesh.materials.append(None)
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = m
    COL.objects.link(o)
    if parent:
        o.parent = parent
    return o

def box(size, loc, m, parent=None, rot=0.0):
    return obj(CUBE, size, loc, m, parent, rot)

def cyl(r, h, loc, m, parent=None):
    return obj(CYL, (2 * r, 2 * r, h), loc, m, parent)

def label(w, h, loc, img, parent=None, rot=0.0, rough=0.4, emit=0.0):
    return obj(PLANE, (w, 1, h), loc, mat(img=img, rough=rough, emit=emit, key=('img', img, emit)), parent, rot)

def frame(loc, rotz):
    e = bpy.data.objects.new(f'f{_count[0]}', None)
    e.location = loc
    e.rotation_euler = (0, 0, rotz)
    COL.objects.link(e)
    return e

# ── 상품 ─────────────────────────────────────────
SNACK = [f'snack{i}' for i in range(8)]
DRINK = [f'drink{i}' for i in range(8)]
RAMEN = [f'ramen{i}' for i in range(4)]

def p_snack(P, x, z, y0):
    img = random.choice(SNACK)
    w, h, d = 0.15, 0.21 + random.uniform(-0.01, 0.01), 0.07
    for k in range(2):
        yy = y0 + 0.04 + k * 0.08
        label(w, h, (x, yy - 0.001, z), img, P)
        box((w, d * 0.9, h * 0.97), (x, yy + d / 2, z), mat('#d4d4d4', 0.35), P)
    return w + 0.012

def p_ramen(P, x, z, y0):
    img = random.choice(RAMEN)
    for k in range(3):
        yy = y0 + 0.08 + k * 0.12
        cyl(0.058, 0.11, (x, yy, z), mat('#f8fafc', 0.4), P)
        box((0.118, 0.004, 0.012), (x, yy, z + 0.105), mat('#e5e7eb', 0.3), P)
    label(0.1, 0.065, (x, y0 + 0.08 - 0.06, z + 0.02), img, P)
    return 0.125

def p_bottle(P, x, z, y0, img=None, tall=0.23):
    img = img or random.choice(DRINK)
    i = int(img[-1])
    liquid = ['#fb923c', '#bbf7d0', '#e0f2fe', '#7c3aed', '#fde68a', '#a16207', '#fef08a', '#bfdbfe'][i]
    for k in range(4):
        yy = y0 + 0.05 + k * 0.08
        cyl(0.032, tall, (x, yy, z), mat(liquid, 0.08, coat=1.0), P)
        cyl(0.014, 0.025, (x, yy, z + tall), mat(['#f97316', '#16a34a', '#0ea5e9', '#6d28d9', '#dc2626', '#78350f', '#ca8a04', '#1e3a8a'][i], 0.3), P)
    label(0.066, 0.06, (x, y0 + 0.05 - 0.034, z + tall * 0.42), img, P)
    return 0.078

def p_milk(P, x, z, y0, img=None):
    img = img or random.choice(['milk0', 'milk1', 'milk2'])
    for k in range(3):
        yy = y0 + 0.06 + k * 0.1
        box((0.095, 0.095, 0.2), (x, yy, z), mat('#f8fafc', 0.45), P)
        box((0.095, 0.012, 0.035), (x, yy, z + 0.2), mat('#f1f5f9', 0.45), P)
    label(0.094, 0.2, (x, y0 + 0.06 - 0.0485, z), img, P)
    return 0.105

def p_flav(P, x, z, y0):
    img = random.choice(['flav0', 'flav1', 'flav2'])
    for k in range(4):
        yy = y0 + 0.05 + k * 0.08
        cyl(0.036, 0.12, (x, yy, z), mat('#fef9c3', 0.3), P)
        cyl(0.018, 0.02, (x, yy, z + 0.12), mat('#16a34a', 0.4), P)
    label(0.07, 0.09, (x, y0 + 0.05 - 0.037, z + 0.015), img, P)
    return 0.08


# ── 진열대 (앞이 -Y) ─────────────────────────────────
def shelf_unit(P, L, depth, height, levels, makers, back='#e5e7eb'):
    box((L, 0.03, height), (L / 2, depth, 0), mat(back, 0.6), P)
    box((L, depth, 0.1), (L / 2, depth / 2, 0), mat('#475569', 0.5), P)
    for sx in (0.015, L - 0.015):
        box((0.03, depth, height), (sx, depth / 2, 0), mat('#cbd5e1', 0.35, 0.4), P)
    for li, z in enumerate(levels):
        if li > 0:
            box((L, depth, 0.02), (L / 2, depth / 2, z - 0.02), mat('#e2e8f0', 0.3, 0.6), P)
        label(L, 0.04, (L / 2, -0.003, z - 0.045 if li > 0 else 0.03), 'price', P)
        mk = makers[li % len(makers)]
        x = 0.05
        while x < L - 0.1:
            w = mk(P, x + 0.06, z, 0.0)
            x += w
    box((L, 0.02, 0.06), (L / 2, depth / 2, height), mat('#cbd5e1', 0.4, 0.3), P)

# ── 냉장고 (앞이 -Y, 문 여러 개) ───────────────────────
def fridge(P, doors, depth=0.72, height=2.05):
    L = 0.8 * len(doors)
    box((L, 0.04, height), (L / 2, depth, 0), mat('#f1f5f9', 0.5), P)
    box((L, depth, 0.28), (L / 2, depth / 2, 0), mat('#1f2937', 0.5), P)
    box((L + 0.04, depth + 0.05, 0.32), (L / 2, depth / 2, height), mat('#111827', 0.5), P)
    for sx in (0, L):
        box((0.04, depth, height), (sx, depth / 2, 0), mat('#111827', 0.4, 0.3), P)
    levels = [0.32, 0.68, 1.04, 1.40, 1.76]
    for di, (content, sign) in enumerate(doors):
        x0 = di * 0.8
        for li, z in enumerate(levels):
            if li > 0:
                box((0.78, depth - 0.1, 0.015), (x0 + 0.4, depth / 2, z - 0.015), mat('#94a3b8', 0.25, 0.8), P)
            label(0.78, 0.035, (x0 + 0.4, 0.05, z - 0.04 if li else 0.29), 'price', P)
            x = x0 + 0.04
            while x < x0 + 0.72:
                w = content[li % len(content)](P, x + 0.05, z, 0.07)
                x += w
        # 안쪽 불빛
        box((0.02, 0.03, height - 0.35), (x0 + 0.03, 0.06, 0.3), mat('#f8fafc', emit=18.0, key=('led',)), P)
        # 문틀·유리·손잡이
        box((0.04, 0.05, height), (x0, -0.02, 0), mat('#111827', 0.35, 0.5), P)
        box((0.8, 0.05, 0.04), (x0 + 0.4, -0.02, 0.28), mat('#111827', 0.35, 0.5), P)
        box((0.8, 0.05, 0.04), (x0 + 0.4, -0.02, height - 0.04), mat('#111827', 0.35, 0.5), P)
        obj(PLANE, (0.76, 1, height - 0.32), (x0 + 0.4, -0.045, 0.3), glass_mat(), P)
        box((0.025, 0.04, 0.75), (x0 + 0.72, -0.08, 0.75), mat('#e5e7eb', 0.15, 1.0), P)
        if sign:
            label(0.76, 0.12, (x0 + 0.4, -0.06, height + 0.1), sign, P, emit=2.5)
    box((0.04, 0.05, height), (L, -0.02, 0), mat('#111827', 0.35, 0.5), P)

# ══════════════════ 가게 ══════════════════
W0, W1, D0 = -5.0, 5.0, -6.0  # 가게 안: x -5..5, y -6..0
H = 2.9
wall = mat('#f4f4f2', 0.8)
# 바닥 (가게 안 타일)
box((10, 6, 0.02), (0, -3, -0.02), tile_mat('#dedbd5', '#d3d0ca', '#a8a39b', 0.6, 0.16, 'floor'))
# 천장
box((10, 6, 0.05), (0, -3, H), mat('#fafaf9', 0.85))
for x in (-3.2, -1.1, 1.1, 3.2):
    for y in (-1.3, -2.9, -4.5):
        box((0.6, 1.2, 0.02), (x, y, H - 0.02), mat('#ffffff', emit=7.0, key=('panel',)))
# 벽 (두께 있게: 밖에서도 보여요)
box((0.2, 6.2, H + 0.6), (W0 - 0.1, -3, 0), wall)
box((0.2, 6.2, H + 0.6), (W1 + 0.1, -3, 0), wall)
box((10.4, 0.2, H + 0.6), (0, D0 - 0.1, 0), wall)
# 걸레받이
for (s, l) in [((0.02, 6, 0.1), (W0 + 0.01, -3, 0)), ((0.02, 6, 0.1), (W1 - 0.01, -3, 0)), ((10, 0.02, 0.1), (0, D0 + 0.01, 0))]:
    box(s, l, mat('#57534e', 0.5))
# 앞면 유리창 + 자동문 (y=0)
alu = mat('#9ca3af', 0.3, 0.9)
box((10.2, 0.2, 0.45), (0, 0.05, 0), mat('#d6d3d1', 0.7))  # 창 아래 벽
for (xa, xb) in [(-5.0, -0.95), (0.95, 5.0)]:
    obj(PLANE, (xb - xa, 1, H - 0.5), ((xa + xb) / 2, 0.05, 0.45), glass_mat('#f1f7f9'))
    for xx in [xa + k * (xb - xa) / 3 for k in range(4)]:
        box((0.06, 0.12, H - 0.45), (xx, 0.05, 0.45), alu)
    box((xb - xa, 0.12, 0.06), ((xa + xb) / 2, 0.05, 0.42), alu)
box((10.2, 0.12, 0.08), (0, 0.05, H - 0.05), alu)
# 문: 반쯤 열린 자동문 두 짝
for x in (-0.95, 0.55):
    obj(PLANE, (0.4, 1, H - 0.4), (x + 0.2, 0.0, 0.05), glass_mat('#f1f7f9'))
    box((0.04, 0.08, H - 0.35), (x, 0.0, 0.0), alu)
    box((0.04, 0.08, H - 0.35), (x + 0.4, 0.0, 0.0), alu)
box((1.9, 0.14, 0.3), (0, 0.06, H - 0.3), alu)
box((1.6, 1.0, 0.012), (0, -0.6, 0.0), mat('#374151', 0.95))  # 발판
# 계산대 위 안내판
label(0.9, 0.45, (0, 0, 2.05), 'paysign', frame((2.95, -2.1, 0), radians(-90)), emit=0.4)

# 왼쪽 벽: 냉장고 (앞이 +x)
FR = frame((W0 + 0.75, -5.5, 0), radians(90))
fridge(FR, [
    ([lambda P, x, z, y: p_bottle(P, x, z, y, img=random.choice(['drink2', 'drink5', 'drink1']))], 'fsign2'),
    ([lambda P, x, z, y: p_bottle(P, x, z, y, img=random.choice(['drink0', 'drink4', 'drink7']))], 'fsign1'),
    ([lambda P, x, z, y: p_milk(P, x, z, y)], 'fsign0'),
    ([p_flav, lambda P, x, z, y: p_milk(P, x, z, y, img='milk1')], None),
    ([lambda P, x, z, y: p_bottle(P, x, z, y, img=random.choice(['drink3', 'drink6']))], None),
])

# 가운데 진열대 2줄 (양쪽 면)
def gondola(cx, y0, y1, makers_a, makers_b):
    L = y0 - y1
    A = frame((cx - 0.45, y0, 0), radians(-90))
    shelf_unit(A, L, 0.45, 1.55, [0.1, 0.48, 0.86, 1.24], makers_a)
    B = frame((cx + 0.45, y1, 0), radians(90))
    shelf_unit(B, L, 0.45, 1.55, [0.1, 0.48, 0.86, 1.24], makers_b)
    # 끝 진열 (행사 상품)
    E = frame((cx + 0.45, y0 + 0.4, 0), radians(180))
    shelf_unit(E, 0.9, 0.4, 1.3, [0.1, 0.5, 0.9], [p_snack, p_ramen])
gondola(-1.9, -2.3, -5.1, [p_snack, p_snack, p_ramen, p_snack], [p_ramen, p_snack, p_snack, p_ramen])
gondola(0.9, -2.3, -5.1, [p_ramen, p_snack, p_snack, p_snack], [p_snack, p_ramen, p_snack, p_snack])

# 뒷벽 진열대 (앞이 +y)
BK = frame((3.0, D0 + 0.45, 0), radians(180))
shelf_unit(BK, 7.2, 0.45, 2.0, [0.1, 0.5, 0.9, 1.3, 1.7], [p_ramen, p_snack, p_snack, p_ramen, p_snack])
# 오른쪽 벽 진열대 (앞이 -x)
RT = frame((W1 - 0.45, -3.7, 0), radians(-90))
shelf_unit(RT, 1.7, 0.45, 2.0, [0.1, 0.5, 0.9, 1.3, 1.7], [p_snack, p_ramen, p_snack])

# 계산대 (손님 쪽 앞이 -x, x=3.2, y -1.0..-3.2)
CT = frame((3.2, -1.0, 0), radians(-90))
L = 2.2
box((L, 0.62, 0.92), (L / 2, 0.31, 0), mat('#f8fafc', 0.5), CT)
box((L, 0.02, 0.12), (L / 2, -0.005, 0.6), mat('#15803d', 0.5), CT)
box((L + 0.06, 0.7, 0.04), (L / 2, 0.33, 0.92), mat('#d6c3a5', 0.35, coat=0.3), CT)
# 계산기·화면·카드 단말기
box((0.36, 0.3, 0.1), (0.75, 0.42, 0.96), mat('#1f2937', 0.4), CT)
box((0.32, 0.03, 0.24), (0.75, 0.5, 1.1), mat('#111827', 0.3), CT)
box((0.24, 0.02, 0.15), (0.75, 0.25, 1.06), mat('#93c5fd', emit=1.2, key=('screen',)), CT)
box((0.08, 0.14, 0.05), (1.15, 0.15, 0.96), mat('#374151', 0.35), CT)
box((0.07, 0.02, 0.05), (1.15, 0.09, 1.0), mat('#60a5fa', emit=1.0, key=('screen2',)), CT)
# 계산대 앞 작은 진열 (껌·사탕)
for k in range(3):
    box((0.26, 0.18, 0.06), (1.55 + k * 0.28, 0.12, 0.96), mat(['#f472b6', '#38bdf8', '#facc15'][k], 0.4), CT)
# 직원 뒤 선반 (벽 쪽)
BS2 = frame((W1 - 0.3, -1.0, 0), radians(-90))
shelf_unit(BS2, 2.2, 0.3, 2.0, [0.95, 1.3, 1.65], [p_snack, p_ramen])
box((2.2, 0.3, 0.95), (1.1, 0.15, 0), mat('#e7e5e4', 0.6), BS2)
# 커피 머신 (뒤 오른쪽 구석)
box((0.9, 0.55, 0.9), (3.6, -5.25, 0), mat('#78350f', 0.5))
box((0.4, 0.35, 0.55), (3.6, -5.3, 0.9), mat('#111827', 0.25, 0.5))
# 포스터
label(0.6, 0.84, (0.0, 0, 1.15), 'poster0', frame((W0 + 0.02, -0.95, 0), radians(90)))
label(0.6, 0.84, (0.0, 0, 1.2), 'poster1', frame((W1 - 0.02, -0.6, 0), radians(-90)))
# 쓰레기통·우산꽂이
cyl(0.2, 0.75, (-0.9 - 0.4, -0.5, 0), mat('#4b5563', 0.4, 0.6))
cyl(0.15, 0.55, (1.3, -0.5, 0), mat('#94a3b8', 0.3, 0.8))

# ══════════════════ 바깥 ══════════════════
box((60, 30, 0.02), (0, 15.0, -0.03), tile_mat('#b9b2a7', '#a9a297', '#7d776e', 0.3, 0.75, 'sidewalk'))
box((60, 8, 0.03), (0, 8.2, -0.02), mat('#3f3f46', 0.85))  # 차도
for x in range(-28, 30, 4):
    box((2.0, 0.15, 0.005), (x, 8.2, 0.01), mat('#f8fafc', 0.6))
box((60, 0.25, 0.15), (0, 4.1, -0.02), mat('#a8a29e', 0.6))  # 연석
box((60, 0.25, 0.15), (0, 12.3, -0.02), mat('#a8a29e', 0.6))
# 건물 위층과 간판띠
box((10.4, 0.3, 6.0), (0, 0.15, H + 0.6), mat('#c9b79c', 0.8))
box((10.4, 0.1, 0.65), (0, 0.33, H + 0.05), mat('#15803d', 0.5))
SG = frame((0, 0.39, 0), pi)
label(6.0, 0.6, (0, 0, H + 0.08), 'sign', SG, emit=1.2)
for x in (-3.5, -1.2, 1.2, 3.5):
    for z in (4.5, 6.5):
        box((1.4, 0.05, 1.2), (x, 0.32, z), mat('#64748b', 0.15, 0.3))
# 이웃 가게
for (x0, x1, col, sign, shut) in [(-14, -5.2, '#d6cfc4', 'bakery', False), (5.2, 14, '#cbd5e1', 'stationery', True)]:
    cx = (x0 + x1) / 2
    box((x1 - x0, 6, 9.0), (cx, -3, 0), mat(col, 0.85))
    SGn = frame((cx, 0.03, 0), pi)
    label(4.0, 0.7, (0, 0, 3.0), sign, SGn)
    if shut:
        label(5.0, 2.6, (0, 0, 0.0), 'shutter', frame((cx, 0.02, 0), pi))
    else:
        obj(PLANE, (5.0, 1, 2.4), (cx, 0.02, 0.3), mat('#334155', 0.08, 0.2))
    for x in (cx - 2.5, cx, cx + 2.5):
        for z in (4.8, 6.8):
            box((1.3, 0.05, 1.1), (x, 0.02, z), mat('#64748b', 0.15, 0.3))
# 맞은편 건물들
for i, x in enumerate(range(-30, 31, 10)):
    hh = random.choice([8, 11, 14, 9])
    box((9.5, 6, hh), (x, 18, 0), mat(random.choice(['#c8b8a2', '#a8a29e', '#9a5b45', '#d6c7b0', '#8d9aa6']), 0.85))
    label(9.0, hh - 3.5, (0, 0, 3.0), 'windows', frame((x, 14.98, 0), 0))
    box((9.0, 0.05, 2.6), (x, 14.97, 0), mat('#475569', 0.1, 0.2))
# 가로수
for x in (-7, 7, -18, 18):
    cyl(0.14, 2.6, (x, 3.2, 0), mat('#57534e', 0.9))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.3, location=(x, 3.2, 3.4))
    t = bpy.context.active_object
    t.data.materials.append(mat('#3f7d3a', 0.9))
    for p in t.data.polygons:
        p.use_smooth = True
# 바깥 벤치·화분
box((1.4, 0.45, 0.45), (-3.2, 1.2, 0), mat('#92400e', 0.6))
for x in (-4.6, 4.6):
    cyl(0.3, 0.6, (x, 0.7, 0), mat('#78716c', 0.7))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.45, location=(x, 0.7, 0.95))
    bpy.context.active_object.data.materials.append(mat('#4d7c0f', 0.9))

# ── 하늘·해 ───────────────────────────────────────
world = bpy.data.worlds.new('w')
scene.world = world
world.use_nodes = True
wn = world.node_tree
bg = wn.nodes.get('Background')
sky = wn.nodes.new('ShaderNodeTexSky')
for t in ('NISHITA', 'MULTIPLE_SCATTERING', 'SINGLE_SCATTERING', 'HOSEK_WILKIE'):
    try:
        sky.sky_type = t
        break
    except Exception:
        pass
try:
    sky.sun_elevation = radians(38)
    sky.sun_rotation = radians(200)
except Exception:
    pass
wn.links.new(sky.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.35
sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 3.2
sun.angle = radians(1.0)
so = bpy.data.objects.new('sun', sun)
so.rotation_euler = Euler((radians(52), 0, radians(200)))
COL.objects.link(so)

# ── 렌더 설정 ─────────────────────────────────────
r = scene.render
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.transparent_max_bounces = 16
r.resolution_x = WIDTH
r.resolution_y = WIDTH // 2
r.image_settings.file_format = 'JPEG'
r.image_settings.quality = 90
scene.view_settings.view_transform = 'AgX'
try:
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass

cam = bpy.data.cameras.new('cam')
cam.type = 'PANO'
try:
    cam.panorama_type = 'EQUIRECTANGULAR'
except Exception:
    cam.cycles.panorama_type = 'EQUIRECTANGULAR'
co = bpy.data.objects.new('cam', cam)
COL.objects.link(co)
scene.camera = co

# 위치: (x, y, 보는 방향 각도(z 회전), 노출)
NODES = {
    'outside': (0.0, 3.4, pi, -0.9),
    'entrance': (0.0, -1.3, pi, -0.9),
    'fridge': (-3.0, -3.5, pi / 2, -0.9),
    'counter': (2.45, -2.1, -pi / 2, -0.9),
}

def ang(node, p):
    x, y, th, _ = NODES[node]
    f = Vector((-math.sin(th), math.cos(th)))
    rt = Vector((math.cos(th), math.sin(th)))
    d = Vector((p[0] - x, p[1] - y))
    yaw = degrees(atan2(d.dot(rt), d.dot(f)))
    pitch = degrees(atan2(p[2] - EYE, d.length))
    return round(yaw, 1), round(pitch, 1)

def area(node, corners):
    a = [ang(node, c) for c in corners]
    ys = [v[0] for v in a]
    ps = [v[1] for v in a]
    return {'yaw': round((min(ys) + max(ys)) / 2, 1), 'pitch': round((min(ps) + max(ps)) / 2, 1),
            'w': round(max(ys) - min(ys), 1), 'h': round(max(ps) - min(ps), 1)}

def link(a, b, dist=3.0):
    xa, ya, _, _ = NODES[a]
    xb, yb, _, _ = NODES[b]
    d = min(dist, hypot(xb - xa, yb - ya) * 0.8)
    yaw, _ = ang(a, (xb, yb, 0))
    return {'yaw': yaw, 'pitch': round(-degrees(atan2(EYE, d)), 1)}

# 냉장고 문 위치: 문 i 는 y = -5.5 + 0.8 i .. +0.8, 앞면 x = W0 + 0.75 - 0.05
fx = W0 + 0.79
def door_area(i, z0=0.3, z1=1.78):
    ya, yb = -5.5 + 0.8 * i + 0.04, -5.5 + 0.8 * (i + 1) - 0.04
    return area('fridge', [(fx, ya, z0), (fx, yb, z0), (fx, ya, z1), (fx, yb, z1)])

meta = {
    'eye': EYE,
    'pos': {k: [v[0], round(-v[1], 2)] for k, v in NODES.items()},
    'links': {
        'outside': {'entrance': {'yaw': 0.0, 'pitch': -26.0}},
        'entrance': {'fridge': link('entrance', 'fridge'), 'counter': link('entrance', 'counter'), 'outside': {'yaw': 180.0, 'pitch': -26.0}},
        'fridge': {'counter': link('fridge', 'counter'), 'entrance': link('fridge', 'entrance')},
        'counter': {'fridge': link('counter', 'fridge'), 'entrance': link('counter', 'entrance')},
    },
    'milk': door_area(2, 0.3, 1.78),
    'drink': door_area(1, 0.3, 1.78),
    'clerk': {**dict(zip(('yaw', 'pitch'), ang('counter', (4.25, -2.1, 1.28)))), 'dist': round(4.25 - 2.45, 2)},
}
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)
print('META', json.dumps(meta))

import time
for name, (x, y, th, expo) in NODES.items():
    if ONLY and name not in ONLY:
        continue
    co.location = (x, y, EYE)
    co.rotation_euler = (pi / 2, 0, th)
    scene.view_settings.exposure = expo
    r.filepath = os.path.join(OUT, name + '.jpg')
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print('RENDER', name, round(time.time() - t, 1), 's')
