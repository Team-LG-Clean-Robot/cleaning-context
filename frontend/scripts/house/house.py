"""생활 맥락 로봇청소기의 집 — 사이트가 쓰던 평면도(100px = 1m)를 그대로 세운 모형.

x 는 동쪽, y 는 북쪽. 카메라는 남서쪽 위에서 내려다본다.
북쪽·동쪽 바깥벽은 온전한 높이, 나머지는 방이 보이도록 자른 높이로 둔다.
"""
import math
import random

import bpy

from kit import (ball, box, collection, curtain, cushion, cyl, fabric, glass, glow, group, lathe, leaf_plant, link,
                 mesh_obj, plain, planks, skin, srgb, tiles, tube, wood)

FULL, MID, LOW = 2.45, 0.80, 0.34      # 온전한 벽 · 안쪽 벽 · 카메라 쪽 벽
ENT = 0.52                             # 현관을 두르는 벽 — 안이 보이게 더 낮다
W, D = 11.22, 8.09                     # 집 바깥 크기


def materials():
    return dict(
        wall=plain("wall", "#efece6", 0.92, spec=0.2),
        cap=plain("cap", "#b9b1a3", 0.9, spec=0.2),
        trim=plain("trim", "#f6f4ef", 0.6),
        base=plain("base", "#e4e0d8", 0.85, spec=0.25),
        oak=planks("oak", ["#b98d5f", "#c99d6e", "#d3aa7c", "#c19567"]),
        tile_k=tiles("tile_entry", "#a9a49b", "#b3aea5", "#8b867e", 0.42, 0.42),
        tile_b=tiles("tile_bath", "#c9d3d3", "#d3dcdb", "#a9b4b4", 0.24, 0.22),
        tile_u=tiles("tile_util", "#cfccc6", "#d6d3cd", "#b4b0a9", 0.3, 0.4),
        splash=tiles("splash", "#e9e6df", "#efece6", "#d2cdc3", 0.075, 0.18, bw=0.15),
        cabinet=plain("cabinet", "#5d6f67", 0.55),
        cabinet_up=plain("cabinet_up", "#ece8e0", 0.55),
        counter=plain("counter", "#f1eee8", 0.22, coat=0.3),
        steel=plain("steel", "#c9cbcc", 0.28, metal=1.0),
        dark=plain("dark", "#1d1f21", 0.35),
        black_glass=plain("black_glass", "#0c0d0f", 0.06, coat=1.0),
        walnut=wood("walnut", "#5a3d29", "#7d583c", 0.45, axis="X"),
        walnut_y=wood("walnut_y", "#5a3d29", "#7d583c", 0.45, axis="Y"),
        oak_f=wood("oak_f", "#b98f63", "#d6b186", 0.5, axis="Y"),
        oak_fx=wood("oak_fx", "#b98f63", "#d6b186", 0.5, axis="X"),
        oak_fz=wood("oak_fz", "#b98f63", "#d6b186", 0.5, axis="Z"),
        sofa=fabric("sofa", "#c7c1b5", "#bdb6a9"),
        rug=fabric("rug", "#e3dccd", "#d8cfbd", scale=120, bump=0.7),
        rug_b=fabric("rug_b", "#8fa09a", "#83958f", scale=120, bump=0.6),
        mustard=fabric("mustard", "#c8953f", "#bd8a36"),
        navy=fabric("navy", "#34455a", "#2e3d50"),
        rust=fabric("rust", "#b4583b", "#a94f34"),
        linen=fabric("linen", "#f0ece3", "#e8e2d6", scale=320, bump=0.15),
        duvet=fabric("duvet", "#8ea3b0", "#8499a7", scale=320, bump=0.15),
        curtain=fabric("curtain", "#ebe5d8", "#e2dbcb", scale=300, bump=0.1, sheen=0.5),
        porcelain=plain("porcelain", "#f7f7f5", 0.12, coat=0.6),
        leaf=plain("leaf", "#4d6b43", 0.45, sheen=0.1),
        leaf2=plain("leaf2", "#6b8551", 0.45),
        stem=plain("stem", "#5d6b3d", 0.6),
        clay=plain("clay", "#c47a55", 0.8),
        pot_w=plain("pot_w", "#e9e4da", 0.6),
        soil=plain("soil", "#3b2c22", 1.0),
        brass=plain("brass", "#b98d4a", 0.3, metal=1.0),
        shade=plain("shade", "#f3e9d6", 0.8),
        glass=glass(),
        paper=plain("paper", "#f4f1ea", 0.8),
        red=plain("red", "#d8432f", 0.45),
        skin=plain("skin", "#e0ab88", 0.6),
        hair=plain("hair", "#2c211c", 0.7),
        cardboard=plain("cardboard", "#b98a5b", 0.85),
        tape=plain("tape", "#d9b98f", 0.4),
        wet=plain("wet", "#54504a", 0.08, coat=1.0),
        water=plain("water", "#b9d3d8", 0.03, coat=1.0),
        towel=fabric("towel", "#d9c9ae", "#d0bfa2", scale=160, bump=0.6),
        towel2=fabric("towel2", "#7f9691", "#758c87", scale=160, bump=0.6),
    )


M = {}


# ── 벽 ──────────────────────────────────────────────────────────────
def wall(name, x0, y0, x1, y1, h, holes=(), top=None, mat=None):
    """x 또는 y 로 뻗은 벽. holes = (시작, 끝, 아래 높이, 위 높이)."""
    mat = mat or M["wall"]
    along_x = (x1 - x0) >= (y1 - y0)
    a0, a1 = (x0, x1) if along_x else (y0, y1)

    def seg(s, e, z0, z1, tag):
        if e - s < 0.004 or z1 - z0 < 0.004:
            return
        c = (s, y0, z0, e, y1, z1) if along_x else (x0, s, z0, x1, e, z1)
        o = box(f"{name}-{tag}", *c, mat, bevel=0.0)
        o["part"] = "wall"
        if z1 > h - 0.01:
            o.data.materials.append(M["cap"])
            for f in o.data.polygons:
                if f.normal.z > 0.9:
                    f.material_index = 1

    cur = a0
    for i, (s, e, zb, zt) in enumerate(sorted(holes)):
        seg(cur, s, 0, h, f"s{i}")
        seg(s, e, 0, min(zb, h), f"b{i}")
        if zt < h:
            seg(s, e, zt, h, f"t{i}")
        cur = e
    seg(cur, a1, 0, h, "end")


def window(name, a, b, wall0, wall1, zb, zt, axis="x", bars=2):
    """창틀과 유리."""
    t = 0.045
    m0, m1 = (wall0 + wall1) / 2 - 0.035, (wall0 + wall1) / 2 + 0.035

    def bx(tag, u0, u1, z0, z1, mat=M["trim"], d0=m0, d1=m1):
        c = (u0, d0, z0, u1, d1, z1) if axis == "x" else (d0, u0, z0, d1, u1, z1)
        return box(f"{name}-{tag}", *c, mat, bevel=0.004)

    bx("l", a, a + t, zb, zt)
    bx("r", b - t, b, zb, zt)
    bx("bot", a, b, zb, zb + t)
    bx("top", a, b, zt - t, zt)
    for i in range(1, bars):
        c = a + (b - a) * i / bars
        bx(f"m{i}", c - t / 2, c + t / 2, zb, zt)
    g = bx("glass", a + t, b - t, zb + t, zt - t, M["glass"], (m0 + m1) / 2 - 0.004, (m0 + m1) / 2 + 0.004)
    g["part"] = "glass"
    c = (a - 0.03, wall0 - 0.05, zb - 0.03, b + 0.03, wall0 + 0.02, zb) if axis == "x" else (wall0 - 0.05, a - 0.03, zb - 0.03, wall0 + 0.02, b + 0.03, zb)
    box(f"{name}-sill", *c, M["trim"], bevel=0.006)


def sky_cards():
    """창밖 풍경. 빛에는 영향을 주지 않고 카메라에만 보인다."""
    m = bpy.data.materials.new("sky")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.name = "ramp"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    em.name = "em"
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    M["sky"] = m
    for i, c in enumerate([(1.40, D + 0.012, 1.02, 2.64, D + 0.016, 2.08), (4.0, D + 0.012, 1.08, 5.24, D + 0.016, 2.08),
                           (8.42, D + 0.012, 0.82, 10.08, D + 0.016, 2.18), (10.682, 1.52, 0.92, 10.686, 2.23, 1.43)]):
        o = box(f"skycard{i}", *c, m, bevel=0)
        for a in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter"):
            setattr(o, a, False)


def shell():
    collection("shell")
    sky_cards()
    # 바닥
    b = 0.16
    outline = [(-b, -b), (10.67 + b, -b), (10.67 + b, 2.52 - b), (W + b, 2.52 - b), (W + b, D + b), (-b, D + b)]
    z0, z1 = -0.3, -0.10
    n = len(outline)
    v = [(x, y, z0) for x, y in outline] + [(x, y, z1) for x, y in outline]
    f = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    mesh_obj("plinth", v, f, M["base"], bevel=0.03, seg=4)["part"] = "base"

    def floor(name, x0, y0, x1, y1, mat, z=0.0):
        o = box(f"floor-{name}", x0, y0, -0.11, x1, y1, z, mat, bevel=0)
        o["part"] = "floor"
        return o

    floor("main", 0.1, 1.62, 7.2, 5.95, M["oak"])
    floor("living-s", 0.1, 0.1, 4.52, 1.62, M["oak"])
    floor("kitchen", 2.89, 5.95, 7.2, 7.95, M["oak"])
    floor("corridor", 7.05, 0.1, 7.9, 2.68, M["oak"])
    floor("bedroom", 7.2, 2.68, 11.1, 7.95, M["oak"])
    floor("closets", 4.52, 0.1, 7.05, 1.62, M["oak"])
    floor("entry", 4.52, 0.1, 6.40, 1.60, M["tile_k"], 0.002)
    floor("bath", 7.9, 0.1, 10.6, 2.62, M["tile_b"], -0.012)
    floor("util", 0.1, 5.95, 2.89, 7.95, M["tile_u"], -0.012)

    # 바깥벽 — 북·동은 온전히, 남·서는 낮게
    wall("n", 0, 7.87, W, D, FULL, [(1.42, 2.62, 1.05, 2.05), (4.02, 5.22, 1.12, 2.05), (8.45, 10.05, 0.85, 2.15)])
    wall("e", 11.02, 2.52, W, 7.87, FULL)
    wall("e2", 10.47, 0.2, 10.67, 2.52, FULL * 0.62, [(1.55, 2.20, 0.95, 1.40)])
    wall("step", 10.67, 2.52, 11.02, 2.73, FULL * 0.62)
    wall("w", 0, 0.2, 0.2, 7.87, LOW)
    wall("s", 0, 0, 10.67, 0.2, LOW, [(5.14, 6.02, 0, LOW)])
    window("win-util", 1.42, 2.62, 7.87, D, 1.05, 2.05)
    window("win-kit", 4.02, 5.22, 7.87, D, 1.12, 2.05)
    window("win-bed", 8.45, 10.05, 7.87, D, 0.85, 2.15)
    window("win-bath", 1.55, 2.20, 10.47, 10.67, 0.95, 1.40, axis="y", bars=1)

    # 안쪽 벽
    wall("util-e", 2.83, 5.89, 2.95, 7.87, MID)
    wall("util-s", 0.2, 5.89, 2.83, 6.0, MID, [(1.95, 2.72, 0, 9)])
    wall("kb", 7.11, 2.73, 7.25, 7.87, MID, [(4.32, 5.18, 0, 9)])
    wall("bed-s", 7.11, 2.62, 10.67, 2.73, MID)
    wall("bath-w", 7.82, 0.2, 7.95, 2.62, MID * 0.8, [(1.72, 2.46, 0, 9)])
    wall("ent-w", 4.40, 0.2, 4.52, 1.68, ENT)
    wall("ent-n", 6.40, 1.56, 7.14, 1.68, ENT)
    wall("ent-e", 7.0, 0.2, 7.14, 1.56, ENT)
    wall("ent-m", 6.40, 0.2, 6.50, 1.56, ENT)
    box("ent-step", 4.52, 1.57, -0.05, 6.40, 1.63, 0.012, M["steel"], bevel=0.004)["part"] = "floor"

    # 걸레받이 — 온전한 벽에만
    for i, c in enumerate([(2.95, 7.855, 0, 3.49, 7.87, 0.08), (7.25, 7.855, 0, 11.02, 7.87, 0.08), (11.005, 4.46, 0, 11.02, 7.87, 0.08)]):
        box(f"skirt{i}", *c, M["trim"], bevel=0.003)

    # 문 — 자른 벽 높이에 맞춘 열린 문짝
    def door(name, hx, hy, w, ang, h=MID - 0.02):
        o = box(name, 0, -0.019, 0.01, w, 0.019, h, M["oak_fz"], bevel=0.004)
        o.location = (w / 2, 0, h / 2)
        k = ball(name + "-knob", w - 0.07, -0.045, min(0.86, h - 0.05), 0.024, M["brass"], n=20)
        group([o, k], (hx, hy, 0), ang, name + "-g")

    door("door-bed", 7.255, 4.33, 0.82, 12)
    door("door-bath", 7.96, 2.45, 0.70, -10)
    door("door-util", 2.70, 6.01, 0.74, 96)
    # 현관문과 도어락
    box("front-door", 5.14, 0.07, 0.0, 6.02, 0.13, LOW - 0.02, plain("door_out", "#3e4a50", 0.5), bevel=0.004)
    box("porch", 4.95, -0.62, -0.30, 6.21, -0.16, -0.12, M["base"], bevel=0.02)
    box("mat-out", 5.22, -0.54, -0.125, 5.94, -0.2, -0.105, fabric("doormat", "#6b5b49", "#5f503f", scale=90, bump=0.8), bevel=0.006)


# ── 주방 ────────────────────────────────────────────────────────────
def kitchen():
    collection("kitchen")
    n = 6
    x0, x1 = 3.49, 6.39
    box("k-kick", x0 + 0.02, 7.27, 0, x1, 7.85, 0.09, M["dark"], bevel=0.0)
    step = (x1 - x0) / n
    for i in range(n):
        a = x0 + step * i
        if i == 4:      # 오븐 자리
            box("oven", a + 0.006, 7.235, 0.1, a + step - 0.006, 7.85, 0.83, M["steel"], bevel=0.005)
            box("oven-glass", a + 0.05, 7.225, 0.2, a + step - 0.05, 7.24, 0.62, M["black_glass"], bevel=0.004)
            tube("oven-bar", [(a + 0.06, 7.205, 0.70), (a + step - 0.06, 7.205, 0.70)], 0.009, M["steel"])
            continue
        box(f"k-door{i}", a + 0.004, 7.235, 0.10, a + step - 0.004, 7.85, 0.83, M["cabinet"], bevel=0.005)
        box(f"k-pull{i}", a + step * 0.3, 7.222, 0.765, a + step * 0.7, 7.236, 0.777, M["brass"], bevel=0.003)
    box("k-top", x0 - 0.015, 7.19, 0.835, x1, 7.87, 0.872, M["counter"], bevel=0.006)
    box("k-splash", x0, 7.858, 0.872, x1, 7.872, 1.42, M["splash"], bevel=0)
    # 싱크
    box("sink", 4.30, 7.31, 0.866, 4.94, 7.71, 0.878, M["steel"], bevel=0.004)
    box("sink-in", 4.34, 7.35, 0.874, 4.90, 7.67, 0.8795, plain("sink_in", "#7d8183", 0.35, metal=1.0), bevel=0.01)
    tube("faucet", [(4.62, 7.76, 0.87), (4.62, 7.76, 1.12), (4.62, 7.72, 1.20), (4.62, 7.60, 1.19), (4.62, 7.56, 1.12)], 0.013, M["steel"])
    # 인덕션
    box("hob", 5.50, 7.29, 0.872, 6.12, 7.75, 0.880, M["black_glass"], bevel=0.003)
    for i, (cx, cy, r) in enumerate([(5.66, 7.63, 0.085), (5.95, 7.63, 0.075), (5.66, 7.41, 0.07), (5.95, 7.42, 0.09)]):
        cyl(f"hob-ring{i}", cx, cy, 0.8800, 0.8806, r, plain("hob_ring", "#2b2e31", 0.2), bevel=0)
    # 후드와 상부장
    box("hood", 5.46, 7.45, 1.62, 6.16, 7.87, 1.74, M["steel"], bevel=0.008)
    box("hood-up", 5.64, 7.58, 1.74, 5.98, 7.87, FULL - 0.02, M["steel"], bevel=0.006)
    for i, (a, b) in enumerate([(3.49, 3.93), (5.30, 5.44)]):
        if b - a > 0.2:
            box(f"up{i}", a, 7.53, 1.50, b, 7.87, 2.28, M["cabinet_up"], bevel=0.006)
    box("shelf", 5.27, 7.62, 1.52, 5.45, 7.87, 1.545, M["oak_fx"], bevel=0.004)
    # 키 큰 장과 냉장고
    box("pantry", 6.40, 7.13, 0, 7.10, 7.87, 2.16, M["cabinet"], bevel=0.008)
    box("fridge", 6.42, 6.16, 0.02, 7.09, 7.09, 1.84, plain("fridge", "#d5d8d8", 0.32, metal=0.55, coat=0.3), bevel=0.02, seg=4)
    box("fridge-gap", 6.412, 6.621, 0.05, 6.43, 6.629, 1.82, M["dark"], bevel=0)
    for y in (6.575, 6.675):
        tube(f"fridge-bar{y}", [(6.395, y, 0.75), (6.395, y, 1.45)], 0.010, M["steel"])
    # 소품
    cyl("kettle", 4.15, 7.44, 0.872, 1.03, 0.07, M["steel"], r2=0.052, bevel=0.008)
    tube("kettle-h", [(4.09, 7.44, 1.02), (4.10, 7.44, 1.10), (4.20, 7.44, 1.10), (4.21, 7.44, 1.02)], 0.008, M["dark"])
    # 전자레인지
    box("mw", 3.53, 7.40, 0.880, 3.97, 7.78, 1.125, plain("mw", "#e9e7e2", 0.35, coat=0.3), bevel=0.012, seg=4)
    box("mw-glass", 3.555, 7.394, 0.905, 3.845, 7.404, 1.10, M["black_glass"], bevel=0.004)
    box("mw-panel", 3.865, 7.394, 0.905, 3.955, 7.404, 1.10, plain("mw_panel", "#c9c7c1", 0.4), bevel=0.003)
    tube("mw-bar", [(3.852, 7.378, 0.93), (3.852, 7.378, 1.075)], 0.006, M["steel"])
    box("board", 4.03, 7.80, 0.872, 4.24, 7.835, 1.17, M["oak_fz"], bevel=0.008, rot=4)
    lathe("jar1", 5.33, 7.76, 1.545, [(0, 0), (0.036, 0), (0.038, 0.06), (0.03, 0.10), (0, 0.10)], M["pot_w"])
    lathe("jar2", 5.41, 7.72, 1.545, [(0, 0), (0.028, 0), (0.03, 0.075), (0, 0.078)], M["clay"])
    # 식탁
    box("table", 4.86, 5.02, 0.705, 5.68, 6.44, 0.74, M["oak_f"], bevel=0.012, seg=4)
    for i, (x, y) in enumerate([(4.93, 5.10), (5.61, 5.10), (4.93, 6.36), (5.61, 6.36)]):
        cyl(f"tleg{i}", x, y, 0, 0.71, 0.028, M["oak_fz"], r2=0.034)
    for i, (x, y, r) in enumerate([(4.70, 5.42, 0), (4.70, 6.06, 0), (5.84, 5.42, 180), (5.84, 6.06, 180)]):
        chair(f"chair{i}", x, y, r)
    lathe("bowl", 5.27, 5.73, 0.74, [(0, 0.004), (0.05, 0), (0.13, 0.055), (0.137, 0.06), (0.125, 0.056), (0.05, 0.012), (0, 0.012)], M["pot_w"])
    for i, (dx, dy, c) in enumerate([(-0.04, 0.02, "#c9502f"), (0.045, 0.03, "#d98a2b"), (0.0, -0.045, "#b7b23e")]):
        ball(f"fruit{i}", 5.27 + dx, 5.73 + dy, 0.785, 0.038, plain(f"fruit{i}", c, 0.45), n=20)
    # 식탁 등
    tube("pend-cord", [(5.27, 5.73, FULL), (5.27, 5.73, 1.76)], 0.004, M["dark"])
    lathe("pend", 5.27, 5.73, 1.52, [(0.20, 0), (0.17, 0.10), (0.09, 0.19), (0.03, 0.24), (0.0, 0.245)], M["mustard_metal"] if "mustard_metal" in M else plain("pend_m", "#d8cfbf", 0.5))
    # 냉장고 옆 발매트
    box("k-mat", 4.12, 6.72, 0, 5.16, 7.14, 0.012, M["rug_b"], bevel=0.006)["part"] = "floor"


def chair(name, x, y, rot):
    """등받이가 -x 쪽(돌리기 전)인 의자."""
    parts = [box(name + "-seat", -0.20, -0.20, 0.42, 0.20, 0.20, 0.455, M["oak_fx"], bevel=0.014, seg=4)]
    parts[0].location = (0, 0, 0.4375)
    for i, (lx, ly) in enumerate([(-0.17, -0.17), (0.17, -0.17), (-0.17, 0.17), (0.17, 0.17)]):
        parts.append(cyl(f"{name}-l{i}", lx, ly, 0, 0.43, 0.014, M["oak_fz"], r2=0.018, n=20))
    for ly in (-0.17, 0.17):
        parts.append(tube(f"{name}-b{ly}", [(-0.18, ly, 0.45), (-0.225, ly, 0.80)], 0.014, M["oak_fz"]))
    b = box(name + "-back", -0.012, -0.19, -0.075, 0.012, 0.19, 0.075, M["oak_f"], bevel=0.01, seg=4)
    b.location = (-0.215, 0, 0.72)
    b.rotation_euler[1] = math.radians(-7)
    parts.append(b)
    return group(parts, (x, y, 0), rot, name)


# ── 거실 ────────────────────────────────────────────────────────────
def living():
    collection("living")
    o = box("rug", 0.98, 0.72, 0, 3.10, 2.92, 0.016, M["rug"], bevel=0.007)
    o["part"] = "floor"
    s = M["sofa"]
    # ㄱ 자 소파: 북쪽 팔 + 동쪽 팔
    box("sofa-base-n", 1.63, 2.83, 0.08, 3.46, 3.52, 0.27, s, bevel=0.03, seg=4)
    box("sofa-base-e", 2.76, 0.95, 0.08, 3.46, 2.90, 0.27, s, bevel=0.03, seg=4)
    box("sofa-back-n", 1.63, 3.36, 0.2, 3.46, 3.54, 0.74, s, bevel=0.05, seg=5)
    box("sofa-back-e", 3.30, 0.95, 0.2, 3.48, 3.54, 0.74, s, bevel=0.05, seg=5)
    box("sofa-arm-w", 1.52, 2.83, 0.08, 1.68, 3.54, 0.56, s, bevel=0.05, seg=5)
    box("sofa-arm-s", 2.76, 0.84, 0.08, 3.48, 1.00, 0.56, s, bevel=0.05, seg=5)
    for i, (a, b) in enumerate([(1.70, 2.24), (2.25, 2.77)]):
        cushion(f"seat-n{i}", a, 2.80, 0.26, b, 3.38, 0.41, s, 0.025)
        cushion(f"back-n{i}", a + 0.02, 3.20, 0.41, b - 0.02, 3.40, 0.78, s, 0.0, rot=(-10, 0, 0))
    cushion("seat-c", 2.78, 2.80, 0.26, 3.32, 3.38, 0.41, s, 0.025)
    for i, (a, b) in enumerate([(1.02, 1.61), (1.62, 2.20), (2.21, 2.79)]):
        cushion(f"seat-e{i}", 2.74, a, 0.26, 3.32, b, 0.41, s, 0.025)
        cushion(f"back-e{i}", 3.14, a + 0.02, 0.41, 3.34, b - 0.02, 0.78, s, 0.0, rot=(0, 10, 0))
    cushion("pil1", 1.76, 3.02, 0.52, 2.12, 3.20, 0.82, M["mustard"], 0.02, rot=(66, 0, 8))
    cushion("pil2", 2.98, 1.05, 0.50, 3.28, 1.39, 0.62, M["rust"], 0.03, rot=(0, -64, 8))
    # 담요
    throw = []
    for j in range(13):
        for i in range(9):
            u, v = i / 8, j / 12
            y = 2.26 + 0.42 * u + 0.012 * math.sin(v * 19 + u * 4)
            x = 2.71 + 0.80 * v
            z = 0.435 + (0.36 * max(0, min(1, (v - 0.55) / 0.22))) + 0.006 * math.sin(u * 14 + v * 7)
            if v < 0.05:
                z -= 0.16
            throw.append((x, y, z))
    # 탁자
    box("ctable", 1.78, 1.24, 0.30, 2.42, 2.40, 0.335, M["walnut_y"], bevel=0.012, seg=4)
    box("ctable-sh", 1.84, 1.30, 0.13, 2.36, 2.34, 0.15, M["walnut_y"], bevel=0.005)
    for i, (x, y) in enumerate([(1.83, 1.29), (2.37, 1.29), (1.83, 2.35), (2.37, 2.35)]):
        cyl(f"cleg{i}", x, y, 0, 0.31, 0.017, M["walnut"], n=20)
    box("book1", 1.90, 1.95, 0.335, 2.10, 2.23, 0.358, M["navy"], bevel=0.003, rot=8)
    box("book2", 1.91, 1.97, 0.358, 2.08, 2.20, 0.376, M["paper"], bevel=0.003, rot=-6)
    lathe("mug", 2.24, 1.52, 0.335, [(0, 0.004), (0.036, 0), (0.038, 0.085), (0.033, 0.085), (0.031, 0.01), (0, 0.01)], M["pot_w"])
    box("remote", 1.98, 1.44, 0.335, 2.03, 1.61, 0.35, M["dark"], bevel=0.005, rot=-14)
    # TV 장과 TV
    box("tvs", 0.215, 0.52, 0.10, 0.62, 3.62, 0.40, M["walnut_y"], bevel=0.008)
    for i in range(1, 4):
        y = 0.52 + 3.10 * i / 4
        box(f"tvs-gap{i}", 0.612, y - 0.002, 0.12, 0.624, y + 0.002, 0.385, M["dark"], bevel=0)
    for i, y in enumerate((0.62, 3.52)):
        box(f"tvs-leg{i}", 0.26, y - 0.03, 0, 0.56, y + 0.03, 0.10, M["dark"], bevel=0.003)
    box("tv", 0.36, 1.40, 0.47, 0.395, 2.86, 1.29, M["dark"], bevel=0.006)
    box("tv-foot", 0.30, 1.95, 0.40, 0.46, 2.31, 0.412, M["dark"], bevel=0.003)
    box("tv-neck", 0.365, 2.08, 0.41, 0.385, 2.18, 0.49, M["dark"], bevel=0.003)
    box("speaker", 0.30, 3.02, 0.40, 0.46, 3.20, 0.62, fabric("spk", "#54585a", "#4b4f51", scale=400), bevel=0.02)
    lathe("vase", 0.41, 0.82, 0.40, [(0, 0), (0.05, 0), (0.075, 0.07), (0.05, 0.15), (0.03, 0.19), (0.036, 0.21), (0.028, 0.21), (0.02, 0.18), (0, 0.18)], M["clay"])
    # 스탠드 에어컨
    ac = plain("ac", "#f1efea", 0.42, coat=0.2)
    box("ac", 0.24, 3.80, 0.02, 0.50, 4.08, 1.72, ac, bevel=0.05, seg=6)
    box("ac-foot", 0.225, 3.785, 0.0, 0.52, 4.095, 0.03, M["dark"], bevel=0.008)
    cyl("ac-vent", 0.505, 3.94, -0.008, 0.008, 0.095, plain("ac_vent", "#33383b", 0.4), bevel=0.003, rot=(0, 90, 0)).location.z = 1.47
    box("ac-slot", 0.494, 3.865, 0.55, 0.504, 4.015, 1.18, plain("ac_slot", "#d6d3cc", 0.5), bevel=0.004)
    # 큰 화분 · 바닥등
    lathe("pot-big", 0.62, 4.62, 0, [(0, 0), (0.13, 0), (0.17, 0.30), (0.18, 0.32), (0.155, 0.32), (0.15, 0.27), (0, 0.27)], M["pot_w"])
    cyl("soil-big", 0.62, 4.62, 0.255, 0.275, 0.15, M["soil"], bevel=0)
    leaf_plant("monst", 0.62, 4.62, 0.26, 0.98, 0.42, 15, M["leaf"], M["stem"], seed=4)
    cyl("flamp-base", 3.72, 3.40, 0, 0.022, 0.14, M["dark"])
    tube("flamp-pole", [(3.72, 3.40, 0.02), (3.72, 3.40, 1.42)], 0.011, M["dark"])
    lathe("flamp-shade", 3.72, 3.40, 1.30, [(0.17, 0), (0.12, 0.26)], M["shade"]).modifiers.new("s", "SOLIDIFY").thickness = 0.004
    # 책장 (거실 북쪽, 다용도실 벽 앞)
    bookcase()
    # 거실 남쪽 화분
    lathe("pot-s", 4.08, 0.50, 0, [(0, 0), (0.10, 0), (0.13, 0.22), (0.115, 0.22), (0.11, 0.18), (0, 0.18)], M["clay"])
    cyl("soil-s", 4.08, 0.50, 0.17, 0.185, 0.112, M["soil"], bevel=0)
    leaf_plant("fern", 4.08, 0.50, 0.17, 0.52, 0.30, 13, M["leaf2"], M["stem"], seed=9, leaf=(0.07, 0.2))


def bookcase():
    rng = random.Random(7)
    x0, x1, y0, y1 = 0.24, 1.72, 5.60, 5.885
    box("bc-top", x0, y0, 0.80, x1, y1, 0.825, M["oak_fx"], bevel=0.005)
    box("bc-bot", x0, y0, 0.05, x1, y1, 0.075, M["oak_fx"], bevel=0.005)
    box("bc-mid", x0, y0, 0.42, x1, y1, 0.44, M["oak_fx"], bevel=0.004)
    for i in range(4):
        x = x0 + (x1 - x0) * i / 3
        box(f"bc-v{i}", max(x0, x - 0.012), y0, 0, min(x1, x + 0.012), y1, 0.80, M["oak_fz"], bevel=0.004)
    cols = ["#b4583b", "#34455a", "#e6dfd0", "#7f9691", "#c8953f", "#54585a", "#d9c9ae", "#8a4b3a", "#4d6b43"]
    for r, z in enumerate((0.075, 0.44)):
        for c in range(3):
            x = x0 + (x1 - x0) * c / 3 + 0.025
            end = x0 + (x1 - x0) * (c + 1) / 3 - 0.03
            if (r, c) == (1, 1):
                lathe("bc-pot", (x + end) / 2, 5.74, z, [(0, 0), (0.05, 0), (0.07, 0.10), (0.06, 0.10), (0.055, 0.08), (0, 0.08)], M["pot_w"])
                leaf_plant("bc-pl", (x + end) / 2, 5.74, z + 0.07, 0.16, 0.12, 9, M["leaf2"], M["stem"], seed=3, leaf=(0.035, 0.09))
                continue
            stop = x + (end - x) * rng.uniform(0.6, 0.95)
            while x < stop:
                t, h, d = rng.uniform(0.018, 0.042), rng.uniform(0.2, 0.31), rng.uniform(0.16, 0.22)
                k = rng.choice(cols)
                box(f"bk{r}{c}{x:.2f}", x, y0 + 0.02, z, x + t, y0 + 0.02 + d, z + h, plain("bk" + k, k, 0.7), bevel=0.002)
                x += t + 0.001
    lathe("bc-lampb", 0.46, 5.74, 0.825, [(0, 0), (0.06, 0), (0.065, 0.02), (0.02, 0.10), (0.012, 0.18), (0, 0.18)], M["clay"])
    lathe("bc-shade", 0.46, 5.74, 0.98, [(0.11, 0), (0.075, 0.14)], M["shade"]).modifiers.new("s", "SOLIDIFY").thickness = 0.004
    box("bc-frame", 1.20, 5.80, 0.825, 1.46, 5.82, 1.17, M["walnut"], bevel=0.004)
    box("bc-art", 1.225, 5.795, 0.85, 1.435, 5.802, 1.145, M["paper"], bevel=0)


# ── 침실 ────────────────────────────────────────────────────────────
def bedding(tag, body=None):
    """이불과 접은 깃. body = 누운 사람의 가운데 y — 그 자리가 몸을 따라 도톰해진다."""
    def bump(x, y):
        if body is None:
            return 0.0
        w = 0.20 + 0.05 * max(0, min(1, (x - 9.3) / 0.8))
        along = max(0, min(1, (x - 8.92) / 0.22)) * max(0, min(1, (10.46 - x) / 0.10))
        knee = 0.035 * math.exp(-((x - 9.55) / 0.16) ** 2)
        return along * (0.150 + knee) * math.exp(-(abs(y - body) / w) ** 2.6) + 0.004

    def sheet(name, x0, x1, y0, y1, nx, ny, zf, mat, thick):
        verts = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0) for j in range(ny + 1) for i in range(nx + 1)]
        verts = [(x, y, zf(x, y)) for x, y, _ in verts]
        faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
        o = mesh_obj(name + tag, verts, faces, mat, subsurf=1)
        o.modifiers.new("solid", "SOLIDIFY").thickness = thick

    def zd(x, y):
        u, v = (x - 8.80) / 1.44, (y - 5.03) / 2.08
        edge, foot = min(1, max(0, min(v, 1 - v)) / 0.085), min(1, max(0, u) / 0.07)
        z = 0.535 + 0.018 * math.sin(x * 9 + 1.7 * math.sin(y * 3)) * math.sin(y * 7 + x * 2) + 0.012 * math.sin(y * 15 + x * 6)
        return z - 0.21 * (1 - edge ** 0.6) - 0.17 * (1 - foot ** 0.6) + bump(x, y)

    def zf(x, y):
        v = (y - 5.05) / 2.04
        edge = min(1, max(0, min(v, 1 - v)) / 0.07)
        roll = min(1, max(0, min(x - 9.96, 10.36 - x)) / 0.05)
        return 0.585 + 0.010 * math.sin(y * 11) - 0.20 * (1 - edge ** 0.6) - 0.045 * (1 - roll ** 0.5) + bump(x, y)

    sheet("duvet", 8.80, 10.24, 5.03, 7.11, 46, 44, zd, M["duvet"], 0.05)
    sheet("fold", 9.96, 10.36, 5.05, 7.09, 16, 44, zf, M["linen"], 0.02)


def bedroom():
    collection("bedroom")
    o = box("rug-bed", 8.30, 4.72, 0, 9.85, 7.30, 0.014, M["rug_b"], bevel=0.006)
    o["part"] = "floor"
    box("bed-frame", 8.86, 5.16, 0.10, 10.98, 6.98, 0.30, M["oak_fx"], bevel=0.015)
    for i, (x, y) in enumerate([(8.95, 5.25), (8.95, 6.89), (10.85, 5.25), (10.85, 6.89)]):
        box(f"bleg{i}", x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, 0.11, M["oak_fz"], bevel=0.003)
    box("headboard", 10.93, 5.02, 0.12, 11.015, 7.12, 0.98, fabric("headb", "#a99a86", "#9f907c"), bevel=0.03, seg=4)
    cushion("mattress", 8.90, 5.20, 0.28, 10.93, 6.94, 0.48, M["linen"], 0.02)
    bedding("")
    cushion("pillow1", 10.36, 5.32, 0.52, 10.86, 6.00, 0.66, M["linen"], 0.04, rot=(0, -10, 3))
    cushion("pillow2", 10.36, 6.14, 0.52, 10.86, 6.82, 0.66, M["linen"], 0.04, rot=(0, -10, -2))
    for i, (y0, y1) in enumerate([(7.15, 7.60), (4.54, 5.00)]):
        box(f"ns{i}", 10.56, y0, 0.12, 10.98, y1, 0.48, M["oak_f"], bevel=0.008)
        box(f"ns-gap{i}", 10.553, y0 + 0.02, 0.298, 10.562, y1 - 0.02, 0.302, M["dark"], bevel=0)
        for k, (x, y) in enumerate([(10.60, y0 + 0.04), (10.60, y1 - 0.04), (10.94, y0 + 0.04), (10.94, y1 - 0.04)]):
            cyl(f"nsl{i}{k}", x, y, 0, 0.12, 0.014, M["oak_fz"], n=16)
    lathe("nlamp-b", 10.80, 4.78, 0.48, [(0, 0), (0.07, 0), (0.075, 0.015), (0.02, 0.05), (0.014, 0.20), (0, 0.20)], M["brass"])
    lathe("nlamp-s", 10.80, 4.78, 0.65, [(0.115, 0), (0.08, 0.15)], M["shade"]).modifiers.new("s", "SOLIDIFY").thickness = 0.004
    box("nbook", 10.66, 7.24, 0.48, 10.82, 7.46, 0.505, M["rust"], bevel=0.003, rot=12)
    # 옷장
    box("ward", 10.42, 2.75, 0, 11.02, 4.42, 2.12, M["cabinet_up"], bevel=0.008)
    for i in range(1, 3):
        y = 2.75 + 1.67 * i / 3
        box(f"ward-g{i}", 10.413, y - 0.002, 0.03, 10.423, y + 0.002, 2.09, M["dark"], bevel=0)
    for i, y in enumerate((3.25, 3.37, 4.36)):
        tube(f"ward-h{i}", [(10.40, y, 0.95), (10.40, y, 1.15)], 0.008, M["brass"])
    # 창 커튼과 봉
    tube("rod", [(8.12, 7.78, 2.26), (10.40, 7.78, 2.26)], 0.012, M["brass"])
    curtain("cur1", 8.16, 8.66, 7.78, 0.05, 2.25, M["curtain"], waves=6)
    curtain("cur2", 9.86, 10.36, 7.78, 0.05, 2.25, M["curtain"], waves=6)
    # 낮은 서랍장과 화분 (서쪽 벽)
    box("dresser", 7.27, 5.72, 0.10, 7.70, 7.22, 0.72, M["oak_f"], bevel=0.008)
    for i in range(2):
        for j in range(2):
            y0 = 5.75 + 0.73 * i
            z0 = 0.13 + 0.29 * j
            box(f"dr{i}{j}", 7.695, y0, z0, 7.712, y0 + 0.71, z0 + 0.27, M["oak_f"], bevel=0.004)
            ball(f"drk{i}{j}", 7.722, y0 + 0.355, z0 + 0.135, 0.013, M["brass"], n=16)
    for k, (x, y) in enumerate([(7.31, 5.78), (7.66, 5.78), (7.31, 7.16), (7.66, 7.16)]):
        cyl(f"drl{k}", x, y, 0, 0.10, 0.016, M["oak_fz"], n=16)
    lathe("dr-pot", 7.48, 6.95, 0.72, [(0, 0), (0.06, 0), (0.085, 0.12), (0.073, 0.12), (0.07, 0.09), (0, 0.09)], M["clay"])
    leaf_plant("dr-pl", 7.48, 6.95, 0.80, 0.30, 0.18, 11, M["leaf"], M["stem"], seed=12, leaf=(0.045, 0.12))
    box("mirror", 7.262, 6.02, 0.74, 7.285, 6.62, 1.02, M["oak_fz"], bevel=0.006)
    # 의자와 접은 옷
    lathe("pouf", 7.98, 3.42, 0, [(0, 0), (0.24, 0), (0.29, 0.07), (0.30, 0.18), (0.27, 0.31), (0.20, 0.35), (0, 0.355)], M["mustard"])


# ── 욕실 ────────────────────────────────────────────────────────────
def bathroom():
    collection("bathroom")
    p = M["porcelain"]
    # 욕조: 바깥 상자에서 안쪽을 파낸 모양
    x0, y0, x1, y1, h = 7.97, 0.22, 8.72, 1.60, 0.54
    outer = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    n = 40

    def ring(cx, cy, hx, hy, z, p_=4.0):
        out = []
        for i in range(n):
            a = 2 * math.pi * i / n
            c, s = math.cos(a), math.sin(a)
            out.append((cx + hx * math.copysign(abs(c) ** (2 / p_), c), cy + hy * math.copysign(abs(s) ** (2 / p_), s), z))
        return out

    cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    rings = [ring(cx, cy, hx, hy, 0, 14), ring(cx, cy, hx, hy, h - 0.02, 14), ring(cx, cy, hx - 0.008, hy - 0.008, h, 12),
             ring(cx, cy, hx - 0.055, hy - 0.06, h, 5), ring(cx, cy, hx - 0.075, hy - 0.08, h - 0.03, 4.5),
             ring(cx, cy, hx - 0.13, hy - 0.17, 0.16, 4), ring(cx, cy, hx - 0.2, hy - 0.26, 0.12, 3.5)]
    verts = [q for r in rings for q in r]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
    faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    mesh_obj("tub", verts, faces, p)
    tube("tub-f", [(8.02, 0.62, 0.54), (8.02, 0.62, 0.70), (8.10, 0.62, 0.74), (8.17, 0.62, 0.68)], 0.013, M["steel"])
    # 세면대
    box("van", 8.80, 0.22, 0.12, 9.72, 0.68, 0.72, M["oak_fx"], bevel=0.008)
    box("van-top", 8.78, 0.20, 0.72, 9.74, 0.70, 0.76, M["counter"], bevel=0.006)
    lathe("basin", 9.26, 0.46, 0.755, [(0, 0.012), (0.06, 0.012), (0.17, 0.09), (0.185, 0.10), (0.19, 0.095), (0.12, 0.0), (0, 0.0)], p)
    tube("van-f", [(9.26, 0.245, 0.76), (9.26, 0.245, 0.95), (9.26, 0.30, 0.98), (9.26, 0.36, 0.95)], 0.011, M["steel"])
    cyl("soap", 9.55, 0.40, 0.76, 0.87, 0.028, M["clay"], bevel=0.006)
    # 변기
    lathe("wc-b", 0, 0, 0, [(0.0, 0), (0.13, 0), (0.125, 0.12), (0.165, 0.30), (0.195, 0.37), (0.20, 0.395), (0, 0.395)], p).scale = (1.25, 0.95, 1)
    bpy.data.objects["wc-b"].location = (10.03, 2.02, 0)
    lathe("wc-seat", 0, 0, 0, [(0, 0), (0.198, 0), (0.205, 0.012), (0.19, 0.03), (0, 0.034)], M["trim"]).scale = (1.25, 0.95, 1)
    bpy.data.objects["wc-seat"].location = (10.03, 2.02, 0.395)
    box("wc-tank", 10.24, 1.80, 0.30, 10.46, 2.24, 0.80, p, bevel=0.03, seg=5)
    # 발매트 · 수건 · 바구니
    o = box("bathmat", 8.86, 0.86, -0.012, 9.60, 1.36, 0.012, M["towel2"], bevel=0.008)
    o["part"] = "floor"
    tube("tw-bar", [(8.18, 2.585, 0.80), (9.0, 2.585, 0.80)], 0.009, M["steel"])
    box("tw1", 8.26, 2.565, 0.34, 8.58, 2.60, 0.81, M["towel"], bevel=0.012)
    box("tw2", 8.64, 2.565, 0.44, 8.90, 2.60, 0.81, M["towel2"], bevel=0.012)
    lathe("bskt", 9.42, 2.32, 0, [(0, 0), (0.15, 0), (0.18, 0.34), (0.165, 0.34), (0.15, 0.03), (0, 0.03)], fabric("bskt", "#b79a72", "#a98c64", scale=70, bump=1.0))
    cushion("bskt-t", 9.29, 2.20, 0.28, 9.55, 2.44, 0.38, M["linen"], 0.03)


# ── 현관 · 다용도실 ─────────────────────────────────────────────────
def shoe(name, x, y, rot, mat, z=0.002):
    a = cushion(name + "a", -0.045, -0.13, 0, 0.045, 0.13, 0.06, mat, 0.02)
    a.location = (0, 0, 0.04)
    b = box(name + "b", -0.047, -0.135, 0, 0.047, 0.135, 0.018, M["paper"], bevel=0.008)
    b.location = (0, 0, 0.012)
    return group([a, b], (x, y, z), rot, name)


def entry():
    collection("entry")
    box("sc", 4.525, 0.25, 0, 4.74, 1.52, 0.48, M["oak_f"], bevel=0.006)
    for i in range(1, 3):
        y = 0.25 + 1.27 * i / 3
        box(f"sc-g{i}", 4.738, y - 0.002, 0.03, 4.745, y + 0.002, 0.46, M["dark"], bevel=0)
    box("cl", 6.505, 0.22, 0, 6.995, 1.54, 0.50, M["cabinet_up"], bevel=0.006)
    lathe("dish", 4.63, 1.16, 0.48, [(0, 0), (0.05, 0), (0.075, 0.018), (0.07, 0.02), (0, 0.008)], M["clay"])
    shoe("sh1", 4.92, 1.34, 4, M["navy"], 0.002)
    shoe("sh2", 5.05, 1.35, -5, M["navy"], 0.002)
    lathe("ust", 6.26, 0.36, 0.002, [(0, 0), (0.075, 0), (0.08, 0.40), (0.072, 0.40), (0.068, 0.02), (0, 0.02)], M["dark"])
    # 복도 끝 작은 선반
    box("con", 7.16, 0.24, 0.0, 7.80, 0.52, 0.70, M["oak_fx"], bevel=0.008)
    lathe("con-v", 7.36, 0.38, 0.70, [(0, 0), (0.045, 0), (0.06, 0.06), (0.03, 0.14), (0.034, 0.17), (0.026, 0.17), (0, 0.15)], M["pot_w"])


def utility():
    collection("utility")
    box("wm", 0.26, 6.72, 0, 0.88, 7.34, 0.85, M["porcelain"], bevel=0.02, seg=4)
    cyl("wm-d", 0.89, 7.03, 0.42, 0.44, 0.20, M["steel"], rot=(0, 90, 0)).location = (0.885, 7.03, 0.46)
    cyl("wm-g", 0.89, 7.03, 0.42, 0.44, 0.155, M["black_glass"], rot=(0, 90, 0)).location = (0.896, 7.03, 0.46)
    box("ut-c", 0.24, 7.42, 0, 2.80, 7.86, 0.90, M["cabinet_up"], bevel=0.006)
    box("ut-t", 0.22, 7.40, 0.90, 2.82, 7.87, 0.93, M["oak_fx"], bevel=0.005)
    box("det", 1.05, 7.55, 0.93, 1.17, 7.70, 1.16, plain("det", "#5c86a3", 0.4), bevel=0.02)
    cyl("det2", 1.29, 7.63, 0.93, 1.11, 0.05, plain("det2", "#dfe7ea", 0.4))
    lathe("ut-b", 2.3, 7.62, 0.93, [(0, 0), (0.14, 0), (0.17, 0.20), (0.155, 0.20), (0.14, 0.02), (0, 0.02)], fabric("bskt", "#b79a72", "#a98c64", scale=70, bump=1.0))
    cushion("ut-bt", 2.18, 7.50, 1.05, 2.42, 7.74, 1.15, M["towel"], 0.03)


# ── 사람 ────────────────────────────────────────────────────────────
def person(pose, x, y, rot, z=0.0, top="#d8d3c6", legs="#3b4654"):
    """모형 집에 어울리는 단순한 사람. pose = sit · stand · cook · sleep · enter"""
    tm = fabric("top" + top, top, top, scale=300, bump=0.12)
    lm = fabric("leg" + legs, legs, legs, scale=300, bump=0.12)
    parts = []
    J = {}
    if pose == "sit":           # 앉아서 -x 쪽(돌리기 전 앞은 -y)을 본다
        hip, chest, neck, head = (0, 0.02, 0.50), (0, 0.10, 0.88), (0, 0.085, 1.03), (0, 0.055, 1.19)
        knees = [(-0.10, -0.42, 0.50), (0.10, -0.42, 0.50)]
        feet = [(-0.10, -0.44, 0.06), (0.11, -0.40, 0.06)]
        hands = [(-0.13, -0.26, 0.60), (0.14, -0.24, 0.60)]
        elbows = [(-0.24, -0.02, 0.70), (0.24, -0.02, 0.70)]
    elif pose == "sleep":
        return sleeper(x, y, rot, z, parts, tm)
    else:
        hip, chest, neck, head = (0, 0, 0.86), (0, 0.0, 1.27), (0, 0.0, 1.42), (0, -0.015, 1.58)
        knees = [(-0.085, -0.02, 0.47), (0.085, -0.02, 0.47)]
        feet = [(-0.09, 0.0, 0.06), (0.09, 0.0, 0.06)]
        if pose == "enter":     # 한 발 내딛는 자세
            knees = [(-0.085, -0.17, 0.50), (0.085, 0.04, 0.46)]
            feet = [(-0.09, -0.20, 0.06), (0.09, 0.26, 0.10)]
            hands = [(-0.24, 0.10, 0.80), (0.25, -0.12, 0.80)]
            elbows = [(-0.25, 0.08, 1.02), (0.25, 0.02, 1.02)]
        elif pose == "cook":
            hands = [(-0.15, -0.34, 1.02), (0.16, -0.36, 1.04)]
            elbows = [(-0.25, -0.10, 1.03), (0.25, -0.10, 1.03)]
        else:
            hands = [(-0.24, -0.04, 0.78), (0.24, -0.04, 0.78)]
            elbows = [(-0.25, 0.02, 1.02), (0.25, 0.02, 1.02)]
    # 윗몸과 팔
    J = {"hip": (*hip, (0.145, 0.105)), "waist": tuple((a + b) / 2 for a, b in zip(hip, chest)) + ((0.135, 0.10),),
         "chest": (*chest, (0.150, 0.105)), "neck": (*neck, (0.055, 0.055))}
    B = [("hip", "waist"), ("waist", "chest"), ("chest", "neck")]
    for i, s in enumerate((-1, 1)):
        sh = (chest[0] + s * 0.17, chest[1], chest[2] + 0.075)
        J[f"sh{i}"] = (*sh, (0.062, 0.062))
        J[f"el{i}"] = (*elbows[i], (0.047, 0.047))
        wr = tuple(elbows[i][k] + (hands[i][k] - elbows[i][k]) * 0.86 for k in range(3))
        J[f"wr{i}"] = (*wr, (0.040, 0.040))
        B += [("chest", f"sh{i}"), (f"sh{i}", f"el{i}"), (f"el{i}", f"wr{i}")]
        parts.append(ball(f"p-hand{i}", *hands[i], 0.043, M["skin"], scale=(0.9, 1.1, 0.8), n=20))
    parts.append(skin("p-top", J, B, tm))
    # 다리
    J, B = {"root": (hip[0], hip[1], hip[2] - 0.01, (0.150, 0.112))}, []
    for i, s in enumerate((-1, 1)):
        J[f"th{i}"] = (hip[0] + s * 0.085, hip[1] - 0.01, hip[2] - (0.02 if pose == "sit" else 0.08), (0.082, 0.082))
        J[f"kn{i}"] = (*knees[i], (0.062, 0.062))
        an = (feet[i][0], feet[i][1], feet[i][2] + 0.05)
        J[f"an{i}"] = (*an, (0.048, 0.048))
        B += [("root", f"th{i}"), (f"th{i}", f"kn{i}"), (f"kn{i}", f"an{i}")]
        f = cushion(f"p-foot{i}", -0.045, -0.12, -0.04, 0.045, 0.09, 0.04, M["paper"], 0.02)
        f.location = (feet[i][0], feet[i][1] - 0.045, feet[i][2] - 0.01)
        parts.append(f)
    parts.append(skin("p-leg", J, B, lm))
    # 머리
    hx, hy, hz = head
    parts.append(tube("p-neck", [(neck[0], neck[1], neck[2] - 0.03), (hx, hy, hz - 0.06)], 0.045, M["skin"]))
    parts.append(ball("p-head", hx, hy, hz, 0.108, M["skin"], scale=(0.92, 1.0, 1.12)))
    parts.append(ball("p-hair", hx, hy + 0.016, hz + 0.022, 0.116, M["hair"], scale=(0.97, 0.99, 1.06)))
    parts.append(ball("p-nose", hx, hy - 0.108, hz - 0.012, 0.016, M["skin"], n=16))
    parts.append(ball("p-face", hx, hy - 0.022, hz - 0.012, 0.103, M["skin"], scale=(0.90, 0.98, 1.05)))
    return group(parts, (x, y, z), rot, "person")


def sleeper(x, y, rot, z, parts, tm):
    """침대에 옆으로 누운 사람 — 이불이 몸을 따라 도톰하다."""
    bedding("-body", y)
    parts.append(ball("p-head", 0, 0, 0.115, 0.108, M["skin"], scale=(1.12, 0.92, 0.92)))
    parts.append(ball("p-hair", 0.026, 0.02, 0.122, 0.116, M["hair"], scale=(1.02, 0.96, 0.96)))
    parts.append(ball("p-face", -0.012, -0.03, 0.112, 0.103, M["skin"], scale=(1.04, 0.90, 0.95)))
    parts.append(tube("p-neck", [(-0.08, 0, 0.09), (-0.22, 0.0, 0.07)], 0.05, M["skin"]))
    return group(parts, (x, y, z), rot, "person")


# ── 상황마다 놓이는 물건 ────────────────────────────────────────────
def prop_cooking():
    """인덕션 위 냄비와 팬 (김은 화면에서 그린다)."""
    lathe("pot", 5.66, 7.63, 0.881, [(0, 0), (0.09, 0), (0.097, 0.012), (0.097, 0.11), (0.103, 0.115), (0.09, 0.115), (0.088, 0.02), (0, 0.02)], M["steel"])
    cyl("soup", 5.66, 7.63, 0.955, 0.962, 0.087, plain("soup", "#c4622c", 0.2, coat=0.6), bevel=0)
    lathe("pan", 5.95, 7.42, 0.881, [(0, 0), (0.095, 0), (0.125, 0.035), (0.12, 0.037), (0.092, 0.008), (0, 0.008)], M["dark"])
    tube("pan-h", [(5.95, 7.30, 0.915), (5.95, 7.10, 0.945)], 0.011, M["dark"])
    for i, (dx, dy) in enumerate([(-0.03, 0.02), (0.035, 0.03), (0.0, -0.035), (0.05, -0.02), (-0.05, -0.02)]):
        ball(f"veg{i}", 5.95 + dx, 7.42 + dy, 0.90, 0.018, plain(f"veg{i % 3}", ["#6f9140", "#d06a34", "#e3c25a"][i % 3], 0.5), scale=(1.2, 0.9, 0.6), n=14)
    box("cb", 4.98, 7.33, 0.872, 5.36, 7.62, 0.892, M["oak_fx"], bevel=0.006, rot=5)
    for i in range(6):
        cyl(f"carrot{i}", 5.05 + 0.032 * i, 7.44 + 0.012 * (i % 2), 0.892, 0.900, 0.017, plain("carrot", "#d9752f", 0.5), bevel=0.001, n=18)


def prop_dishes():
    """밥 먹은 뒤의 식탁."""
    for i, (x, y) in enumerate([(5.05, 5.42), (5.05, 6.06), (5.49, 5.42)]):
        lathe(f"pl{i}", x, y, 0.74, [(0, 0.002), (0.07, 0), (0.115, 0.014), (0.112, 0.016), (0.07, 0.006), (0, 0.006)], M["porcelain"])
        ball(f"left{i}", x + 0.02, y - 0.01, 0.75, 0.02, plain("left", "#b26b35", 0.6), scale=(1.4, 1, 0.4), n=14)
    lathe("gl1", 5.20, 5.32, 0.74, [(0, 0.004), (0.028, 0), (0.033, 0.10), (0.030, 0.10), (0.026, 0.008), (0, 0.008)], M["glass"])
    lathe("gl2", 5.38, 6.10, 0.74, [(0, 0.004), (0.028, 0), (0.033, 0.10), (0.030, 0.10), (0.026, 0.008), (0, 0.008)], M["glass"])


def prop_package(dx=0.0, dy=0.0, dz=0.0):
    """현관에 놓인 택배 상자 둘. 옮겨 놓으면 문밖 발판에도 쓴다."""
    for nm, x0, y0, z0, x1, y1, z1, r in [("pk1", 5.62, 0.34, 0.002, 6.12, 0.72, 0.30, 7), ("pk2", 5.70, 0.40, 0.30, 6.02, 0.66, 0.48, -9)]:
        x0, x1, y0, y1, z0, z1 = x0 + dx, x1 + dx, y0 + dy, y1 + dy, z0 + dz, z1 + dz
        box(nm, x0, y0, z0, x1, y1, z1, M["cardboard"], bevel=0.006, rot=r)
        cy = (y0 + y1) / 2
        box(nm + "t", x0 - 0.001, cy - 0.025, z0 + 0.001, x1 + 0.001, cy + 0.025, z1 + 0.0015, M["tape"], bevel=0.001, rot=r)
    box("pk-l", 5.78 + dx, 0.44 + dy, 0.4805 + dz, 5.90 + dx, 0.52 + dy, 0.482 + dz, M["paper"], bevel=0, rot=-9)


def prop_umbrella():
    """젖은 우산과 신발, 현관 물기."""
    n, verts, faces = 16, [], []
    for j in range(7):
        t = j / 6
        for i in range(n):
            a = 2 * math.pi * i / n
            r = 0.40 * math.sin(t * math.pi / 2) * (1 - 0.05 * (i % 2) * t)
            verts.append((r * math.cos(a), r * math.sin(a), 0.24 * math.cos(t * math.pi / 2)))
    for j in range(6):
        for i in range(n):
            faces.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n))
    u = mesh_obj("umb", verts, faces, plain("umb", "#c9412f", 0.3, coat=0.5))
    u.modifiers.new("s", "SOLIDIFY").thickness = 0.003
    parts = [u, tube("umb-h", [(0, 0, 0.24), (0, 0, -0.34), (0.03, 0, -0.41), (0.08, 0, -0.36)], 0.011, M["dark"]),
             tube("umb-t", [(0, 0, 0.24), (0, 0, 0.31)], 0.006, M["steel"])]
    for i in range(8):
        a = 2 * math.pi * i / 8
        parts.append(tube(f"umb-r{i}", [(0.385 * math.sin(t) * math.cos(a), 0.385 * math.sin(t) * math.sin(a), 0.232 * math.cos(t)) for t in (0.05, 0.5, 1.0, 1.5)], 0.0045, M["steel"]))
    g = group(parts, (6.02, 0.66, 0.30), 0, "umb-g")
    g.rotation_euler = (math.radians(-104), 0, math.radians(-24))      # 갓이 벽 쪽, 손잡이가 앞
    shoe("wsh1", 5.44, 1.32, 12, plain("wshoe", "#6a4a35", 0.25, coat=0.5))
    shoe("wsh2", 5.58, 1.28, 28, plain("wshoe", "#6a4a35", 0.25, coat=0.5))


def prop_guest():
    """손님맞이 — 식탁의 꽃과 찻잔, 탁자의 다과."""
    lathe("fv", 5.27, 5.34, 0.74, [(0, 0), (0.045, 0), (0.06, 0.06), (0.032, 0.15), (0.038, 0.18), (0.03, 0.18), (0, 0.14)], M["porcelain"])
    rng = random.Random(5)
    for i in range(9):
        a, r = i * 2.4, 0.05 + 0.055 * rng.random()
        x, y, z = 5.27 + r * math.cos(a), 5.34 + r * math.sin(a), 1.02 + 0.09 * rng.random()
        tube(f"fst{i}", [(5.27, 5.34, 0.88), (x, y, z)], 0.003, M["stem"])
        ball(f"fl{i}", x, y, z, 0.036, plain(f"fl{i % 3}", ["#e8b7ae", "#f2e3c9", "#d8674d"][i % 3], 0.7), scale=(1, 1, 0.75), n=14)
    for i, (x, y) in enumerate([(5.05, 5.46), (5.49, 5.46), (5.05, 6.02), (5.49, 6.02)]):
        lathe(f"sc{i}", x, y, 0.74, [(0, 0.002), (0.05, 0), (0.075, 0.01), (0.05, 0.005), (0, 0.005)], M["porcelain"])
        lathe(f"cp{i}", x, y, 0.746, [(0, 0.002), (0.025, 0), (0.04, 0.05), (0.036, 0.05), (0.022, 0.006), (0, 0.006)], M["porcelain"])


def prop_shower():
    """샤워 직후 — 젖은 바닥과 걸친 수건."""
    for i, (x, y, r, s) in enumerate([(9.02, 1.62, 0.10, 1.4), (9.28, 1.78, 0.06, 1.1), (8.95, 1.95, 0.045, 1.2), (9.46, 1.52, 0.035, 1.0), (9.12, 2.10, 0.03, 1.3)]):
        o = ball(f"pud{i}", x, y, -0.010, r, M["water"], scale=(s, 1, 0.03), n=28)
        o["part"] = "floor"
    box("tub-tw", 8.60, 0.62, 0.36, 8.76, 1.02, 0.565, M["towel"], bevel=0.02, seg=4)
    box("tub-water", 8.10, 0.42, 0.33, 8.58, 1.40, 0.36, M["water"], bevel=0.0)


# ── 로봇과 충전대 ──────────────────────────────────────────────────
def robot(x=0, y=0, rot=0.0, on=True):
    """앞이 +x 인 로봇청소기."""
    white = plain("rb_white", "#f4f4f2", 0.28, coat=0.5)
    dark = plain("rb_dark", "#1b1d20", 0.3, coat=0.4)
    p = []
    p.append(lathe("rb-body", 0, 0, 0.012, [(0, 0), (0.165, 0), (0.182, 0.012), (0.186, 0.055), (0.180, 0.072), (0.166, 0.079), (0, 0.081)], white, n=96))
    p.append(lathe("rb-skirt", 0, 0, 0.004, [(0.0, 0), (0.172, 0), (0.1875, 0.014), (0.1875, 0.036), (0.18, 0.040), (0, 0.04)], dark, n=96))
    p.append(lathe("rb-tur0", -0.045, 0, 0.090, [(0, 0), (0.058, 0), (0.060, 0.004), (0.060, 0.022), (0, 0.022)], dark, n=64))
    p.append(lathe("rb-tur", -0.045, 0, 0.112, [(0, 0), (0.062, 0), (0.064, 0.004), (0.060, 0.012), (0, 0.013)], white, n=64))
    # 앞 범퍼 틈과 표시등
    p.append(tube("rb-led", [(0.095 * math.cos(a) + 0.045, 0.095 * math.sin(a), 0.0935) for a in [math.radians(t) for t in range(-52, 53, 8)]], 0.0042,
                  glow("rb_led", "#ff4a2e", 6.0 if on else 0.4)))
    p.append(cyl("rb-btn", 0.075, 0, 0.0925, 0.0945, 0.013, dark, bevel=0.001, n=24))
    for i in range(3):
        a = math.radians(-58 + i * 120)
        p.append(tube(f"rb-br{i}", [(0.12, -0.13, 0.012), (0.12 + 0.105 * math.cos(a), -0.13 + 0.105 * math.sin(a), 0.006)], 0.0028, dark))
    g = group(p, (x, y, 0), rot, "robot")
    g.scale = (1.28, 1.28, 1.28)
    return g


def dock():
    """충전대 — 침실 벽 앞, 서쪽을 본다."""
    collection("dock")
    box("dock-b", 6.98, 3.42, 0, 7.10, 3.80, 0.30, plain("dock_w", "#efefec", 0.35, coat=0.3), bevel=0.02, seg=5)
    box("dock-p", 6.72, 3.44, 0, 7.0, 3.78, 0.012, plain("dock_d", "#2a2d30", 0.5), bevel=0.005)
    box("dock-l", 6.976, 3.58, 0.20, 6.982, 3.64, 0.208, glow("dock_led", "#ff4a2e", 3.0), bevel=0)


def build():
    M.update(materials())
    M["mustard_metal"] = plain("pend_m", "#d9a441", 0.45)
    shell()
    kitchen()
    living()
    bedroom()
    bathroom()
    entry()
    utility()
    dock()
    return M
