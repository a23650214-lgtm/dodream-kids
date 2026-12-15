# 여러 장면이 같이 쓰는 Blender 도우미 (재질, 도형, 렌더 설정)
# 사용: from common import *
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

def sphere(r, loc, m, sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.active_object
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def tree(x, y, h=2.6, r=1.3):
    cyl(0.14, h, (x, y, 0), mat('#57534e', 0.9))
    sphere(r, (x, y, h + 0.8), mat('#3f7d3a', 0.9))

# ── 하늘·해·렌더 설정 ───────────────────────────────
def setup_render(sun_elev=38, sun_rot=200, sky_strength=0.35, sun_energy=3.2):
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
        sky.sun_elevation = radians(sun_elev)
        sky.sun_rotation = radians(sun_rot)
    except Exception:
        pass
    wn.links.new(sky.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = sky_strength
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = sun_energy
    sun.angle = radians(1.0)
    so = bpy.data.objects.new('sun', sun)
    so.rotation_euler = Euler((radians(90 - sun_elev), 0, radians(sun_rot)))
    COL.objects.link(so)
    r = scene.render
    r.engine = 'CYCLES'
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
    return co

# 위치 사전: { 이름: (x, y, 보는 방향(z 회전), 노출) }
def make_ang(NODES):
    def ang(node, p):
        x, y, th, _ = NODES[node]
        f = Vector((-math.sin(th), math.cos(th)))
        rt = Vector((math.cos(th), math.sin(th)))
        d = Vector((p[0] - x, p[1] - y))
        yaw = degrees(atan2(d.dot(rt), d.dot(f)))
        pitch = degrees(atan2(p[2] - EYE, d.length))
        return round(yaw, 1), round(pitch, 1)
    return ang

def make_link(NODES, ang):
    def link(a, b, dist=3.0):
        xa, ya, _, _ = NODES[a]
        xb, yb, _, _ = NODES[b]
        d = min(dist, hypot(xb - xa, yb - ya) * 0.8)
        yaw, _ = ang(a, (xb, yb, 0))
        return {'yaw': yaw, 'pitch': round(-degrees(atan2(EYE, d)), 1)}
    return link

# 다른 자리에서 본 거리·각도 (사람 그림·물건을 그 자리 사진 위에 세울 때)
def make_place(NODES, ang):
    def place(node, p):
        x, y, _, _ = NODES[node]
        yaw, _ = ang(node, (p[0], p[1], EYE))
        return {'yaw': yaw, 'dist': round(hypot(p[0] - x, p[1] - y), 2)}
    return place

def render_nodes(co, NODES, meta):
    import time
    json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1, ensure_ascii=False)
    print('META', json.dumps(meta, ensure_ascii=False))
    r = scene.render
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
