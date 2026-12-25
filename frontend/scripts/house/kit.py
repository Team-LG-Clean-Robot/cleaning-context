"""집 모형을 만드는 데 쓰는 작은 도구들 — 상자, 원통, 쿠션, 커튼, 화분, 사람, 재질."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

COLL = {"now": None}


def collection(name):
    """이 이름의 묶음을 만들고, 앞으로 만드는 물건을 거기에 넣는다."""
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    COLL["now"] = c
    return c


def link(obj):
    COLL["now"].objects.link(obj)
    return obj


# ── 재질 ────────────────────────────────────────────────────────────
MATS = {}


def srgb(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def _new(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes["Principled BSDF"]


def plain(name, color, rough=0.6, metal=0.0, coat=0.0, sheen=0.0, spec=0.5):
    if name in MATS:
        return MATS[name]
    m, nt, b = _new(name)
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Specular IOR Level"].default_value = spec
    MATS[name] = m
    return m


def fabric(name, color, color2=None, scale=260, bump=0.25, sheen=0.35):
    """천 — 잔결이 보이는 거친 면."""
    if name in MATS:
        return MATS[name]
    m, nt, b = _new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = 3
    big = nt.nodes.new("ShaderNodeTexNoise")
    big.inputs["Scale"].default_value = 2.4
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = srgb(color)
    mix.inputs[7].default_value = srgb(color2 or color)
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    bp.inputs["Distance"].default_value = 0.004
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], big.inputs["Vector"])
    nt.links.new(big.outputs["Fac"], mix.inputs[0])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.92
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Specular IOR Level"].default_value = 0.2
    MATS[name] = m
    return m


def wood(name, c1, c2, rough=0.5, scale=3.0, axis="X"):
    """가구용 나무 — 한 방향으로 늘인 결."""
    if name in MATS:
        return MATS[name]
    m, nt, b = _new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    s = {"X": (0.35, 6, 6), "Y": (6, 0.35, 6), "Z": (6, 6, 0.35)}[axis]
    mp.inputs["Scale"].default_value = tuple(v * scale for v in s)
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Detail"].default_value = 6
    n.inputs["Roughness"].default_value = 0.6
    n.inputs["Distortion"].default_value = 0.6
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position = 0.32
    r.color_ramp.elements[1].position = 0.72
    r.color_ramp.elements[0].color = srgb(c1)
    r.color_ramp.elements[1].color = srgb(c2)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = 0.35
    MATS[name] = m
    return m


def planks(name, tones, gap="#7d6448", rough=0.42, w=1.35, h=0.145):
    """마루 — 널마다 색이 조금씩 다르고 결이 있다."""
    if name in MATS:
        return MATS[name]
    m, nt, b = _new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.41
    br.offset_frequency = 2
    br.inputs["Color1"].default_value = (0, 0, 0, 1)
    br.inputs["Color2"].default_value = (1, 1, 1, 1)
    br.inputs["Mortar"].default_value = (0.5, 0.5, 0.5, 1)
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.0022
    br.inputs["Mortar Smooth"].default_value = 0.3
    br.inputs["Bias"].default_value = 0.0
    br.inputs["Brick Width"].default_value = w
    br.inputs["Row Height"].default_value = h
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(tones[0])
    ramp.color_ramp.elements[1].color = srgb(tones[-1])
    for i, t in enumerate(tones[1:-1], 1):
        e = ramp.color_ramp.elements.new(i / (len(tones) - 1))
        e.color = srgb(t)
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.1, 17, 1)
    gr = nt.nodes.new("ShaderNodeTexNoise")
    gr.inputs["Scale"].default_value = 2.2
    gr.inputs["Detail"].default_value = 7
    gr.inputs["Distortion"].default_value = 0.8
    gm = nt.nodes.new("ShaderNodeMapRange")
    gm.inputs["From Min"].default_value = 0.3
    gm.inputs["From Max"].default_value = 0.75
    gm.inputs["To Min"].default_value = 0.84
    gm.inputs["To Max"].default_value = 1.07
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs[0].default_value = 1.0
    seam = nt.nodes.new("ShaderNodeMix")
    seam.data_type = "RGBA"
    seam.inputs[7].default_value = srgb(gap)
    sf = nt.nodes.new("ShaderNodeMath")
    sf.operation = "MULTIPLY"
    sf.inputs[1].default_value = 0.6
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], gm.inputs["Value"])
    nt.links.new(ramp.outputs["Color"], mul.inputs[6])
    nt.links.new(gm.outputs["Result"], mul.inputs[7])
    nt.links.new(br.outputs["Fac"], sf.inputs[0])
    nt.links.new(sf.outputs[0], seam.inputs[0])
    nt.links.new(mul.outputs[2], seam.inputs[6])
    nt.links.new(seam.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = 0.4
    MATS[name] = m
    return m


def tiles(name, c1, c2, grout, size=0.3, rough=0.32, bw=None):
    if name in MATS:
        return MATS[name]
    m, nt, b = _new(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0 if bw is None else 0.5
    br.inputs["Color1"].default_value = srgb(c1)
    br.inputs["Color2"].default_value = srgb(c2)
    br.inputs["Mortar"].default_value = srgb(grout)
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.005
    br.inputs["Mortar Smooth"].default_value = 0.2
    br.inputs["Brick Width"].default_value = bw or size
    br.inputs["Row Height"].default_value = size
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    bp.inputs["Distance"].default_value = 0.004
    bp.invert = True
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(br.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough
    MATS[name] = m
    return m


def glass(name="glass", tint="#dfe9ec", alpha=0.18, rough=0.03):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr.inputs["Color"].default_value = srgb(tint)
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = rough
    mix.inputs[0].default_value = alpha
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    MATS[name] = m
    return m


def glow(name, color, strength):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Emission Color"].default_value = srgb(color)
    b.inputs["Emission Strength"].default_value = strength
    MATS[name] = m
    return m


# ── 모양 ────────────────────────────────────────────────────────────
def _finish(obj, mat, bevel=0.0, seg=3, smooth=True, subsurf=0):
    if mat:
        obj.data.materials.append(mat)
    if smooth and not (bevel == 0 and len(obj.data.polygons) <= 6):
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    if bevel > 0:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = seg
        b.limit_method = "ANGLE"
        b.harden_normals = subsurf == 0
    if subsurf:
        s = obj.modifiers.new("sub", "SUBSURF")
        s.levels = s.render_levels = subsurf
    return obj


def mesh_obj(name, verts, faces, mat, **kw):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    return _finish(link(bpy.data.objects.new(name, me)), mat, **kw)


def box(name, x0, y0, z0, x1, y1, z1, mat, bevel=0.008, seg=3, rot=0.0, subsurf=0):
    """두 모서리로 정한 상자. rot 는 가운데를 축으로 도는 각도(도)."""
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
    hx, hy, hz = abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2
    v = [(sx * hx, sy * hy, sz * hz) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    o = mesh_obj(name, v, f, mat, bevel=min(bevel, hx * 0.95, hy * 0.95, hz * 0.95), seg=seg, subsurf=subsurf)
    o.location = (cx, cy, cz)
    o.rotation_euler[2] = math.radians(rot)
    return o


def cushion(name, x0, y0, z0, x1, y1, z1, mat, puff=0.035, rot=(0, 0, 0)):
    """쿠션 — 가운데가 도톰하게 부푼 상자."""
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
    hx, hy, hz = abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=5, use_grid_fill=True)
    for v in bm.verts:
        a, b, c = v.co
        k = (1 - abs(a) ** 3) * (1 - abs(b) ** 3) * (1 - abs(c) ** 3 * 0.0)
        r = 1 - 0.10 * (abs(a) ** 6 * abs(b) ** 6 + abs(a) ** 6 * abs(c) ** 6 + abs(b) ** 6 * abs(c) ** 6)
        v.co = Vector((a * hx * r, b * hy * r, c * (hz + puff * k) * (1 - 0.18 * max(abs(a), abs(b)) ** 8)))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = _finish(link(bpy.data.objects.new(name, me)), mat, subsurf=2)
    o.location = (cx, cy, cz)
    o.rotation_euler = [math.radians(r) for r in rot]
    return o


def cyl(name, cx, cy, z0, z1, r, mat, r2=None, bevel=0.004, n=48, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=z1 - z0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = _finish(link(bpy.data.objects.new(name, me)), mat, bevel=bevel, seg=3)
    o.location = (cx, cy, (z0 + z1) / 2)
    o.rotation_euler = [math.radians(a) for a in rot]
    return o


def ball(name, x, y, z, r, mat, scale=(1, 1, 1), n=32, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = _finish(link(bpy.data.objects.new(name, me)), mat)
    o.location = (x, y, z)
    o.scale = scale
    o.rotation_euler = [math.radians(a) for a in rot]
    return o


def tube(name, pts, r, mat, closed=False):
    """점을 잇는 둥근 관. r 은 한 값이거나 점마다의 값."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 1.0
    cu.bevel_resolution = 5
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS" if len(pts) > 2 else "POLY")
    sp.points.add(len(pts) - 1)
    rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    for p, co, rr in zip(sp.points, pts, rs):
        p.co = (*co, 1)
        p.radius = rr
    if len(pts) > 2:
        sp.order_u = min(4, len(pts))
        sp.use_endpoint_u = True
        sp.resolution_u = 10
    sp.use_cyclic_u = closed
    cu.materials.append(mat)
    return link(bpy.data.objects.new(name, cu))


def lathe(name, x, y, z, profile, mat, n=48):
    """옆모습(반지름, 높이)을 돌려 그릇·화분·갓을 만든다."""
    verts, faces = [], []
    for r, h in profile:
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append((r * math.cos(a), r * math.sin(a), h))
    for j in range(len(profile) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    o = mesh_obj(name, verts, faces, mat)
    o.location = (x, y, z)
    return o


def curtain(name, x0, x1, y, z0, z1, mat, waves=9, depth=0.045, axis="x"):
    """주름진 커튼. axis 가 y 면 동쪽 벽에 건다."""
    cols, rows = waves * 10, 10
    verts, faces = [], []
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols + 1):
            s = i / cols
            w = math.sin(s * waves * 2 * math.pi + 0.5 * math.sin(s * 11)) * depth * (0.65 + 0.35 * (1 - t))
            u = x0 + (x1 - x0) * s
            verts.append((u, y + w, z0 + (z1 - z0) * t) if axis == "x" else (y + w, u, z0 + (z1 - z0) * t))
    for j in range(rows):
        for i in range(cols):
            a = j * (cols + 1) + i
            faces.append((a, a + 1, a + cols + 2, a + cols + 1))
    o = mesh_obj(name, verts, faces, mat)
    s = o.modifiers.new("solid", "SOLIDIFY")
    s.thickness = 0.006
    return o


def leaf_plant(name, x, y, z, height, spread, n, mat_leaf, mat_stem, seed=1, leaf=(0.13, 0.24)):
    """넓은 잎 화초 — 줄기 끝마다 휘어진 잎 한 장."""
    rng = random.Random(seed)
    for i in range(n):
        a = i * 2.399 + rng.uniform(-0.3, 0.3)
        t = (i + 1) / n
        h = height * (0.42 + 0.58 * t) * rng.uniform(0.9, 1.05)
        d = spread * (1.05 - 0.55 * t) * rng.uniform(0.8, 1.1)
        tip = Vector((x + math.cos(a) * d, y + math.sin(a) * d, z + h))
        mid = Vector((x + math.cos(a) * d * 0.25, y + math.sin(a) * d * 0.25, z + h * 0.62))
        tube(f"{name}-stem{i}", [(x, y, z), tuple(mid), tuple(tip)], [0.007, 0.006, 0.004], mat_stem)
        w, l = leaf[0] * rng.uniform(0.85, 1.15), leaf[1] * rng.uniform(0.85, 1.15)
        verts, faces, cols, rows = [], [], 6, 10
        for j in range(rows + 1):
            s = j / rows
            half = w * (math.sin(math.pi * min(1, s * 0.94 + 0.06)) ** 0.75)
            for k in range(cols + 1):
                q = (k / cols - 0.5) * 2
                verts.append((q * half, s * l, -0.55 * l * s * s + 0.18 * abs(q) * half))
        for j in range(rows):
            for k in range(cols):
                p = j * (cols + 1) + k
                faces.append((p, p + 1, p + cols + 2, p + cols + 1))
        o = mesh_obj(f"{name}-leaf{i}", verts, faces, mat_leaf)
        o.location = tip
        o.rotation_euler = (math.radians(rng.uniform(5, 30)), 0, a - math.pi / 2)


def skin(name, joints, bones, mat, sub=2):
    """관절과 뼈로 몸을 만든다. joints = {이름: (x, y, z, 굵기)}"""
    keys = list(joints)
    me = bpy.data.meshes.new(name)
    me.from_pydata([joints[k][:3] for k in keys], [(keys.index(a), keys.index(b)) for a, b in bones], [])
    o = link(bpy.data.objects.new(name, me))
    o.modifiers.new("skin", "SKIN").use_smooth_shade = True
    for v, k in zip(me.skin_vertices[0].data, keys):
        r = joints[k][3]
        v.radius = r if isinstance(r, tuple) else (r, r)
    me.skin_vertices[0].data[0].use_root = True
    s = o.modifiers.new("sub", "SUBSURF")
    s.levels = s.render_levels = sub
    me.materials.append(mat)
    return o


def group(objs, loc=(0, 0, 0), rot=0.0, name="group"):
    """여러 물건을 한 축에 묶어 옮기고 돌린다."""
    e = link(bpy.data.objects.new(name, None))
    for o in objs:
        o.parent = e
    e.location = loc
    e.rotation_euler[2] = math.radians(rot)
    return e
