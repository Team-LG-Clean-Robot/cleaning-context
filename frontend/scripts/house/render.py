"""blender -b -P render.py -- <일> [옵션]  — 집을 짓고 원하는 장면을 굽는다."""
import argparse
import json
import math
import pathlib
import sys
import time

import bpy
from mathutils import Vector

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
import house  # noqa: E402
from kit import COLL, collection, link, srgb  # noqa: E402

QUIET = "--quiet" in sys.argv
AZ, EL = 20.0, 52.0          # 남쪽에서 서쪽으로 돈 각도, 올려다본 높이
CENTER = Vector((5.45, 4.0, 0.45))
SPAN = 15.4                  # 화면 가로에 들어오는 미터
ASPECT = 1.25

# 시각마다의 빛. sun = (방위각, 높이, 세기, 색, 부드러움), sky = (색, 세기)
LIGHT = {
    "morning": dict(sun=(118, 33, 4.9, "#ffdcb4", 3.0), sky=("#cfdcec", 0.85), lamps=(), expo=0.0),
    "day": dict(sun=(228, 50, 4.5, "#fff0da", 4.0), sky=("#dbe5ee", 0.88), lamps=(), expo=0.0),
    "evening": dict(sun=(268, 13, 2.0, "#ff9e63", 4.0), sky=("#8c97b8", 0.42), lamps=("kitchen", "living", "hall"), expo=0.12),
    "night": dict(sun=(300, 40, 0.24, "#8fa9d8", 8.0), sky=("#3a4c74", 0.30), lamps=("kitchen_dim", "living", "sofa", "hall"), expo=0.28),
    "late": dict(sun=(300, 40, 0.42, "#8fa9d8", 6.0), sky=("#33466f", 0.34), lamps=("bed",), expo=0.45),
}


GEO = {}
SKY = {"morning": ("#bcd6ea", "#fff0d8", 1.5), "day": ("#a9cdea", "#eaf4fa", 1.5), "evening": ("#6f7fb0", "#ffb07a", 0.95),
       "night": ("#101a33", "#22345c", 0.8), "late": ("#0c1428", "#1a2847", 0.8)}


def gpu():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "OPTIX"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPTIX"
    sc.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    sc.cycles.max_bounces = 10
    sc.cycles.diffuse_bounces = 5
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.sample_clamp_indirect = 6
    sc.render.use_persistent_data = True


def camera(az=AZ, el=EL, span=SPAN, center=CENTER, aspect=ASPECT):
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = span if aspect >= 1 else span / aspect
    o = bpy.data.objects.new("cam", cam)
    bpy.context.scene.collection.objects.link(o)
    a, e = math.radians(az), math.radians(el)
    d = Vector((-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    # 집 전체가 가운데 오도록 여덟 꼭짓점을 화면에 내려 보고 맞춘다
    right = Vector((math.cos(a), -math.sin(a), 0))
    up = d.cross(right)
    pts = [Vector((x, y, z)) for x in (-0.16, 11.38) for y in (-0.16, 8.25) for z in (-0.3, 2.45)]
    u, v = [p.dot(right) for p in pts], [p.dot(up) for p in pts]
    center = right * ((min(u) + max(u)) / 2 + 0.25) + up * ((min(v) + max(v)) / 2 - 0.1)
    GEO.update(right=list(right), up=list(up), cu=center.dot(right), cv=center.dot(up), span=span, aspect=aspect, view=list(d))
    o.location = center + d * 40
    o.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    cam.clip_end = 200
    return o


def lamp(kind, name, loc, energy, color, size=0.1, rot=(0, 0, 0), size_y=None, spread=None):
    li = bpy.data.lights.new(name, kind)
    li.energy = energy
    li.color = srgb(color)[:3]
    if kind == "POINT":
        li.shadow_soft_size = size
    elif kind == "AREA":
        li.size = size
        if size_y:
            li.shape = "RECTANGLE"
            li.size_y = size_y
        if spread:
            li.spread = math.radians(spread)
    o = bpy.data.objects.new(name, li)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = [math.radians(r) for r in rot]
    o["lamp"] = 1
    return o


WARM, SOFT = "#ffb870", "#ffd2a1"


def lamps(names):
    for n in names:
        if n == "kitchen":
            lamp("POINT", "l-pend", (5.27, 5.73, 1.58), 62, WARM, 0.07)
            lamp("AREA", "l-hood", (5.81, 7.60, 1.61), 9, SOFT, 0.4, size_y=0.2)
            lamp("AREA", "l-kceil", (4.9, 6.9, 2.6), 34, SOFT, 1.6, size_y=0.6)
        elif n == "kitchen_dim":
            lamp("POINT", "l-pend", (5.27, 5.73, 1.58), 26, WARM, 0.07)
        elif n == "living":
            lamp("POINT", "l-floor", (3.72, 3.40, 1.42), 46, WARM, 0.08)
            lamp("POINT", "l-book", (0.46, 5.74, 1.05), 12, WARM, 0.05)
        elif n == "sofa":
            lamp("AREA", "l-sofa", (2.2, 2.1, 2.7), 20, SOFT, 1.2)
        elif n == "hall":
            lamp("AREA", "l-hall", (5.9, 3.0, 2.7), 30, SOFT, 0.9)
            lamp("AREA", "l-entry", (5.6, 0.9, 2.5), 17, SOFT, 0.4)
        elif n == "bed":
            lamp("POINT", "l-bed", (10.80, 4.78, 0.73), 15, WARM, 0.05)
        elif n == "bath":
            lamp("AREA", "l-bath", (9.1, 1.4, 2.6), 42, "#fff0dc", 0.8)
        elif n == "tv":
            lamp("AREA", "l-tv", (0.42, 2.13, 0.88), 14, "#8fb7ff", 1.4, rot=(0, 90, 0), size_y=0.75)


def light(state, extra=()):
    cfg = LIGHT[state]
    for o in [o for o in bpy.data.objects if o.get("lamp")]:
        bpy.data.objects.remove(o, do_unlink=True)
    az, el, power, color, soft = cfg["sun"]
    li = bpy.data.lights.new("sun", "SUN")
    li.energy = power
    li.color = srgb(color)[:3]
    li.angle = math.radians(soft)
    o = bpy.data.objects.new("sun", li)
    bpy.context.scene.collection.objects.link(o)
    o["lamp"] = 1
    a, e = math.radians(az), math.radians(el)      # 방위각: 북 0 · 동 90 · 남 180 · 서 270
    d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    w = bpy.context.scene.world or bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = srgb(cfg["sky"][0])
    bg.inputs["Strength"].default_value = cfg["sky"][1]
    lamps([*cfg["lamps"], *extra])
    top, low, k = SKY[state]
    nt = bpy.data.materials["sky"].node_tree
    nt.nodes["ramp"].color_ramp.elements[0].color = srgb(low)
    nt.nodes["ramp"].color_ramp.elements[1].color = srgb(top)
    nt.nodes["em"].inputs["Strength"].default_value = k
    vs = bpy.context.scene.view_settings
    vs.view_transform = "AgX"
    vs.look = "AgX - Medium High Contrast"
    vs.exposure = cfg["expo"]


def catcher():
    collection("ground")
    me = bpy.data.meshes.new("ground")
    s = 30
    me.from_pydata([(-s, -s, -0.3), (s, -s, -0.3), (s, s, -0.3), (-s, s, -0.3)], [], [(0, 1, 2, 3)])
    o = link(bpy.data.objects.new("ground", me))
    o.is_shadow_catcher = True
    return o


def to_px(x, y, z, w):
    q = Vector((x, y, z))
    u, v = q.dot(Vector(GEO["right"])) - GEO["cu"], q.dot(Vector(GEO["up"])) - GEO["cv"]
    k = w / GEO["span"]
    return w / 2 + u * k, w / GEO["aspect"] / 2 - v * k


def border(rect, w, h):
    """rect(px, 위가 0) 만 굽는다."""
    r = bpy.context.scene.render
    r.use_border = rect is not None
    r.use_crop_to_border = False
    if rect:
        x0, y0, x1, y1 = rect
        r.border_min_x, r.border_max_x = max(0, x0 / w), min(1, x1 / w)
        r.border_min_y, r.border_max_y = max(0, 1 - y1 / h), min(1, 1 - y0 / h)


def hide(objs, on):
    for o in objs:
        o.hide_render = on


# 사람 자리와 물건. box = (x0, y0, x1, y1, 높이) — 구울 범위를 잡는 데 쓴다
PEOPLE = {
    "living": (lambda: house.person("sit", 3.02, 1.92, -90), (2.2, 1.5, 3.4, 2.3, 1.4)),
    "kitchen": (lambda: house.person("cook", 5.70, 6.93, 180), (5.2, 6.5, 6.2, 7.5, 1.75)),
    "bedroom": (lambda: house.person("sleep", 10.58, 5.66, 0, 0.60), (8.7, 5.0, 11.0, 7.1, 1.0)),
    "bedroom_up": (lambda: house.person("sit", 9.06, 6.12, -90, 0.10), (8.3, 5.6, 9.5, 6.6, 1.5)),
    "entrance": (lambda: house.person("enter", 5.52, 1.02, 180), (5.0, 0.6, 6.0, 1.5, 1.75)),
    "bathroom": (lambda: house.person("stand", 9.26, 0.98, 0), (8.8, 0.5, 9.8, 1.4, 1.75)),
}
PROPS = {
    "cook": (house.prop_cooking, (4.9, 7.0, 6.2, 7.8, 1.1), ()),
    "dishes": (house.prop_dishes, (4.8, 5.0, 5.8, 6.5, 0.9), ()),
    "package": (house.prop_package, (5.5, 0.2, 6.3, 0.9, 0.55), ()),
    "package_out": (lambda: house.prop_package(-0.29, -0.90, -0.107), (5.2, -0.7, 6.0, -0.1, 0.45), ()),
    "umbrella": (house.prop_umbrella, (5.2, 0.2, 6.4, 1.5, 0.6), ()),
    "guest": (house.prop_guest, (4.8, 5.0, 5.8, 6.4, 1.15), ()),
    "shower": (house.prop_shower, (8.0, 0.3, 9.7, 2.3, 0.6), ()),
    "tv": (lambda: house.box("tv-on", 0.3955, 1.43, 0.50, 0.3985, 2.83, 1.26, house.glow("tv_on", "#9fc2ff", 2.2), bevel=0), (0.3, 0.6, 3.5, 3.6, 1.3), ("tv",)),
}


def patch_rect(b, state, w, h):
    x0, y0, x1, y1, z1 = b
    az, el, power = LIGHT[state]["sun"][:3]
    pts = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (0, z1)]
    if power > 1:
        L = min(3.2, z1 / math.tan(math.radians(el)))
        a = math.radians(az)
        pts += [(x - math.sin(a) * L, y - math.cos(a) * L, 0) for x, y, _ in list(pts)]
    m = 0.75 if power <= 2.5 else 0.3
    pts += [(x0 - m, y0 - m, 0), (x1 + m, y0 - m, 0), (x0 - m, y1 + m, 0), (x1 + m, y1 + m, 0)]
    q = [to_px(*p, w) for p in pts]
    return (max(0, min(a for a, _ in q) - 8), max(0, min(b for _, b in q) - 8), min(w, max(a for a, _ in q) + 8), min(h, max(b for _, b in q) + 8))


def made(fn):
    before = set(bpy.data.objects)
    fn()
    return [o for o in bpy.data.objects if o not in before]


def out(path, w, h, samples, fmt="PNG"):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = fmt
    sc.render.image_settings.color_mode = "RGBA"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.015
    sc.render.filepath = str(path)
    t = time.time()
    bpy.ops.render.render(write_still=True)
    if not QUIET: print(f"[구움] {pathlib.Path(path).name} {w}x{h} {time.time() - t:.1f}초", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument("job")
    ap.add_argument("--w", type=int, default=1200)
    ap.add_argument("--samples", type=int, default=96)
    ap.add_argument("--out", default=str(HERE / "out"))
    ap.add_argument("--states", default="day")
    ap.add_argument("--az", type=float, default=AZ)
    ap.add_argument("--el", type=float, default=EL)
    ap.add_argument("--cams", default="")
    ap.add_argument("--only", default="")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args(argv)
    od = pathlib.Path(a.out).resolve()
    od.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gpu()
    t = time.time()
    house.build()
    print(f"[지음] 물건 {len(bpy.data.objects)}개 {time.time() - t:.1f}초", flush=True)
    catcher()
    camera(a.az, a.el)
    h = int(a.w / ASPECT)
    if a.job == "look":
        collection("actors")
        house.person("sit", 3.02, 1.92, -90, 0.0)
        house.robot(6.0, 3.0, 200)
        cams = [tuple(map(float, c.split("/"))) for c in a.cams.split(",")] if a.cams else [(a.az, a.el)]
        for az, el in cams:
            camera(az, el)
            for s in a.states.split(","):
                light(s)
                out(od / f"look_{s}_{int(az)}_{int(el)}.png", a.w, h, a.samples)
    if a.job == "plates":
        # 시간대마다 빈 집 한 장, 그 위에 얹을 사람과 물건은 달라진 자리만 다시 굽는다
        collection("actors")
        acts = {("p", k): (made(f), b, ()) for k, (f, b) in PEOPLE.items()}
        acts |= {("o", k): (made(f), b, l) for k, (f, b, l) in PROPS.items()}
        for objs, _, _ in acts.values():
            hide(objs, True)
        only = set(a.only.split(",")) if a.only else None
        rects = {}
        for s in a.states.split(","):
            light(s)
            border(None, a.w, h)
            if not only or "base" in only:
                out(od / f"base_{s}.png", a.w, h, a.samples)
            for (kind, k), (objs, b, extra) in acts.items():
                if only and k not in only:
                    continue
                if extra:
                    light(s, extra)
                hide(objs, False)
                rc = patch_rect(b, s, a.w, h)
                border(rc, a.w, h)
                rects[f"{k}_{s}"] = rc
                out(od / f"part_{k}_{s}.png", a.w, h, a.samples)
                hide(objs, True)
                if extra:
                    light(s)
        (od / f"rects_{a.states.replace(',', '-')}.json").write_text(json.dumps(rects))
    if a.job == "masks":
        sc = bpy.context.scene
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.look = "None"
        sc.cycles.use_denoising = False
        white, black = house.glow("m_white", "#ffffff", 1.0), house.plain("m_black", "#000000", 1.0, spec=0.0)
        bpy.data.objects["ground"].hide_render = True
        for o in bpy.data.objects:
            if o.type in ("MESH", "CURVE") and o.name != "ground":
                if o.name.startswith("skycard"):
                    o.hide_render = True
                    continue
                o.data = o.data.copy()
                o.data.materials.clear()
                o.data.materials.append(white if o.get("part") == "floor" else black)
                if o.type == "MESH":
                    for f in o.data.polygons:
                        f.material_index = 0
        w = bpy.data.worlds.new("w")
        sc.world = w
        w.use_nodes = True
        w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0
        out(od / "mask_floor.png", a.w, h, 32)
        (od / "geo.json").write_text(json.dumps(dict(GEO, w=a.w, h=h)))
        cam = bpy.data.cameras.new("top")
        cam.type = "ORTHO"
        cam.ortho_scale = 12.0
        o = bpy.data.objects.new("top", cam)
        sc.collection.objects.link(o)
        o.location = (5.6, 4.0, 30)
        sc.camera = o
        out(od / "mask_top.png", 480, 360, 16)
    if a.job == "robot":
        for o in list(bpy.data.objects):
            if o.type in ("MESH", "CURVE", "EMPTY") and o.name != "ground":
                bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.objects["ground"].location.z = 0.3
        collection("actors")
        g = house.robot(0, 0, 0)
        cam = bpy.context.scene.camera
        d = Vector(GEO["view"])
        n = a.w
        cam.data.ortho_scale = n / 2000 * GEO["span"]
        cam.location = Vector((0, 0, 0.05)) + d * 40
        for s in a.states.split(","):
            light(s if s != "night" else "late")
            for o in [o for o in bpy.data.objects if o.get("lamp") and o.type == "LIGHT" and o.data.type != "SUN"]:
                bpy.data.objects.remove(o, do_unlink=True)
            if s in ("evening", "night"):
                lamp("AREA", "l-top", (-0.3, 0.6, 2.4), 60 if s == "evening" else 34, SOFT, 1.0)
            for i in range(32):
                g.rotation_euler[2] = math.radians(i * 360 / 32)
                out(od / f"robot_{s}_{i:02d}.png", n, n, a.samples)


main()
