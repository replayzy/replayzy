import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def frog():
    before = set(bpy.data.objects)
    skin = mat('#4f7f1e', 0.2, second='#23420f', scale=7, bump=0.35, bump_scale=30, coat=0.9, sss=0.12)
    belly = mat('#c9c58f', 0.3, coat=0.7, sss=0.2, vary=0.2)
    y2 = lambda f: [f(s) for s in (-1, 1)]
    parts = [ball((-0.02, 0, 0.15), (0.2, 0.135, 0.105), 0, 24, k=0.05), ball((0.13, 0, 0.215), (0.125, 0.125, 0.07), 0, 8, k=0.05), ball((0.14, 0, 0.175), (0.105, 0.108, 0.055), 1, 4, k=0.012), ball((0.05, 0, 0.11), (0.12, 0.1, 0.075), 1, 20, k=0.02),
             y2(lambda s: ball((0.115, s * 0.078, 0.275), (0.045, 0.036, 0.04), 0, k=0.022)),
             y2(lambda s: bone((-0.13, s * 0.075, 0.16), (-0.12, s * 0.055, 0.215), 0.02, 0.02, 0, k=0.04)),
             y2(lambda s: chain([(-0.12, s * 0.09, 0.085), (0.05, s * 0.185, 0.115), (-0.13, s * 0.2, 0.035), (0.0, s * 0.235, 0.014)], [0.062, 0.042, 0.026, 0.014], 0, k=0.022)),
             y2(lambda s: chain([(0.09, s * 0.1, 0.13), (0.075, s * 0.165, 0.075), (0.14, s * 0.15, 0.015)], [0.036, 0.026, 0.017], 0, k=0.022))]
    for s in (-1, 1):
        for a in (-28, 2, 30, 60):
            c, d = math.cos(math.radians(a * 1.0)), math.sin(math.radians(a)) * s
            parts.append(bone((0.14, s * 0.15, 0.012), (0.14 + c * 0.06, s * 0.15 + d * 0.06, 0.008), 0.009, 0.006, 0, k=0.008))
            parts.append(ball((0.14 + c * 0.062, s * 0.15 + d * 0.062, 0.008), (0.01, 0.01, 0.007), 0, k=0.004))
            parts.append(bone((0.0, s * 0.235, 0.012), (c * 0.1, s * 0.235 + d * 0.09, 0.007), 0.01, 0.005, 0, k=0.008))
    sculpt(parts, [skin, belly], 0.005)
    for s in (-1, 1):
        eye((0.13, s * 0.093, 0.285), 0.032, '#c08a1a', (0.6, s, 0.1), 1.35, 0.55)
        sphere(0.004, (0.243, s * 0.022, 0.243), mat('#14200a', 0.6), detail=12)
    return [o for o in bpy.data.objects if o not in before]


def pad(at, radius, turn, material):
    verts, faces, n = [(0, 0, 0)], [], 96
    for ring in range(1, 9):
        for i in range(n + 1):
            a = math.radians(12) + (TAU - math.radians(24)) * i / n
            r = radius * ring / 8
            lift = 0.05 * radius * max(0, ring / 8 - 0.8) * 5 * (1 + 0.6 * math.sin(a * 7)) + 0.006 * math.cos(a * 16) * ring / 8
            verts.append((math.cos(a) * r, math.sin(a) * r, lift))
    for i in range(n):
        faces.append((0, 1 + i, 2 + i))
        for ring in range(7):
            a = 1 + ring * (n + 1) + i
            faces.append((a, a + n + 1, a + n + 2, a + 1))
    mesh = bpy.data.meshes.new('nenufar')
    mesh.from_pydata(verts, [], faces)
    obj = _object('nenufar', mesh, at, material, True, (0, 0, turn))
    obj.modifiers.new('grosor', 'SOLIDIFY').thickness = 0.008
    return obj


def lily(at, scale):
    petal, core = mat('#e3a9bd', 0.45, sss=0.35, vary=0.2, scale=3), mat('#d99a1a', 0.6)
    pieces = []
    for ring, (n, tilt, size) in enumerate(((9, -18, 0.2), (8, -42, 0.18), (6, -64, 0.14))):
        for i in range(n):
            pieces.append(leaf((0, 0, 0.02 + ring * 0.01), size, size * 0.42, petal, (0, tilt, 360 * i / n + ring * 21), -0.35, 0.5))
    pieces.append(sphere(0.03, (0, 0, 0.05), core, detail=24))
    group(pieces, at, (0, 0, 0), scale)


def art():
    world_gradient([(-1, '#0d1a14'), (0, '#36573f'), (0.3, '#54755a'), (0.7, '#c8d3a4'), (1, '#dfe6c4')], 0.55)
    box((30, 40, 0.02), (0, 14, -0.03), mat('#07150f', 0.03, coat=1, bump=0.12, bump_scale=1.4), 0)
    for r in (0.9, 1.15, 1.45, 1.8):
        torus(r, 0.006, (0.15, 0.1, -0.021), mat('#1a3a2a', 0.02, coat=1))
    green = mat('#3f6a22', 0.35, second='#1f3f12', scale=2.5, coat=0.5, bump=0.25, bump_scale=9)
    pad((0.12, 0.05, 0), 0.58, 250, green)
    for x, y, r, t in ((1.35, 0.9, 0.42, 30), (-1.25, 0.85, 0.4, 120), (-0.55, 2.1, 0.55, 80), (1.0, 2.6, 0.5, 200), (2.6, 2.0, 0.6, 10), (-2.6, 2.6, 0.6, 300), (-1.0, -0.62, 0.26, 20)):
        pad((x, y, -0.008), r, t, green)
    group(frog(), (0.1, 0.02, 0.006), (0, 0, 218), 1.25)
    lily((0.95, 0.75, 0.02), 1.5)
    lily((-1.5, 2.0, 0.02), 1.2)
    drop = mat('#e8f4f0', 0.0, coat=1, alpha=0.35)
    for i in range(38):
        a, r = random.random() * TAU, random.uniform(0.25, 0.52)
        sphere(0.007 + random.random() * 0.009, (0.12 + math.cos(a) * r, 0.05 + math.sin(a) * r, 0.012), drop, (1, 1, 0.7), detail=16)
    reed = mat('#4e6a26', 0.6, vary=0.4, sss=0.1)
    for i in range(80):
        x, y = random.uniform(-6, 6), random.uniform(4, 8)
        h = random.uniform(0.9, 2.4)
        tube([(x, y, 0), (x + random.uniform(-0.1, 0.1), y, h * 0.6), (x + random.uniform(-0.5, 0.5), y, h)], 0.02, reed, radii=[1, 0.8, 0.1], curved=True)
        if i % 5 == 0:
            cylinder(0.05, 0.3, (x, y + 0.1, h * 0.9), mat('#4a2a14', 0.9))
    bokeh(40, ((-6, 6), (6, 12), (0.4, 4)), ('#e8f0a0', '#fff2c0'), 2.2, 0.09)
    area((-2.5, 1.8, 2.8), (0.1, 0, 0.2), 130, 0.9, '#fff0c4')
    area((2.2, -1.8, 1.8), (0.1, 0, 0.2), 36, 1.2, '#cfe4ff')
    area((1.8, 2.0, 1.2), (0.1, 0, 0.3), 55, 0.7, '#e8ffb0')
    camera((-0.12, -2.35, 0.52), (0.12, 0, 0.2), 50, (0.0, -0.18, 0.35), 2.2, shift=(-0.13, 0.03))
    portada('eco-estanque', 0.45)


if __name__ == '__main__':
    run(art=art)
