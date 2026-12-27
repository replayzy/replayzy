import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def snail(tone, shade, number=None):
    before = set(bpy.data.objects)
    flesh = mat('#8d7a5c', 0.25, second='#5a4a34', scale=9, bump=0.9, bump_scale=36, coat=0.8, sss=0.15)
    y2 = lambda f: [f(s) for s in (-1, 1)]
    parts = [chain([(-0.42, 0, 0.012), (-0.2, 0, 0.04), (0.05, 0, 0.065), (0.24, 0, 0.075), (0.36, 0, 0.14), (0.45, 0, 0.17)], [0.01, 0.045, 0.07, 0.066, 0.062, 0.05], 0, 1.35, k=0.04),
             ball((0.05, 0, 0.012), (0.42, 0.115, 0.018), 0, k=0.03),
             y2(lambda s: chain([(0.455, s * 0.026, 0.2), (0.5, s * 0.055, 0.28), (0.545, s * 0.075, 0.36)], [0.016, 0.0095, 0.0085], 0, k=0.012)),
             y2(lambda s: ball((0.549, s * 0.077, 0.368), (0.0135, 0.0135, 0.0135), 0, k=0.005)),
             y2(lambda s: bone((0.485, s * 0.02, 0.155), (0.535, s * 0.034, 0.135), 0.011, 0.007, 0, k=0.01))]
    sculpt(parts, [flesh], 0.0055)
    for s in (-1, 1):
        sphere(0.0085, (0.556, s * 0.0785, 0.372), mat('#0a0806', 0.05, coat=1), detail=16)
    # Concha: tubo que crece en espiral, con franjas de crecimiento
    turns, n = 3.6, 260
    verts, faces, ring = [], [], 28
    for i in range(n + 1):
        t = i / n
        a = -turns * TAU * (1 - t) + 0.95
        grow = math.exp(-0.36 * turns * (1 - t) * 1.35)
        R, r = 0.165 * grow, 0.118 * grow * (1 + 0.02 * math.sin(t * 190))
        cx, cz, cy = math.cos(a) * R, -math.sin(a) * R, -0.075 * (1 - grow)
        for j in range(ring):
            b = TAU * j / ring
            verts.append((cx + math.cos(a) * math.cos(b) * r, cy + math.sin(b) * r * 1.02, cz - math.sin(a) * math.cos(b) * r))
    for i in range(n):
        for j in range(ring):
            faces.append((i * ring + j, i * ring + (j + 1) % ring, (i + 1) * ring + (j + 1) % ring, (i + 1) * ring + j))
    mesh = bpy.data.meshes.new('concha')
    mesh.from_pydata(verts, [], faces)
    shell = _object('concha', mesh, (-0.05, 0.02, 0.3), None, True, (0, -12, 0))
    mesh.materials.append(mat(tone, 0.18, second=shade, scale=5, coat=1, bump=0.25, bump_scale=30))
    mesh.materials.append(mat(shade, 0.2, coat=1, bump=0.25, bump_scale=30))
    mesh.polygons.foreach_set('material_index', [1 if (k % ring) in (6, 7, 20, 21) or (k // ring) % 17 == 0 else 0 for k in range(n * ring)])
    return [o for o in bpy.data.objects if o not in before]


def art():
    world_gradient([(-1, '#0e140c'), (0, '#4a5c34'), (0.3, '#8a9a5a'), (0.8, '#e6dfae'), (1, '#f2ecc8')], 0.5)
    soil = mat('#3a2c1e', 0.8, second='#5a4a34', scale=5, bump=0.9, bump_scale=30, coat=0.15)
    terrain((9, 9), soil, at=(0, 3, 0), scale=1.4, steps=240, shape=lambda x, y, n: n * 0.05 * (0.2 + min(1, abs(y + 2.6) * 0.6)) - 0.008)
    chalk = mat('#dcd8ca', 0.8, vary=0.3, scale=30)
    for y in (-0.42, 0.42, 1.3):
        box((9, 0.022, 0.012), (0, y, 0.004), chalk, 0)
    # Meta de cuadros
    for i in range(3):
        for j in range(20):
            box((0.068, 0.068, 0.008), (-0.98 + i * 0.07, -0.65 + j * 0.07, 0.006), mat('#e4e0d4', 0.7) if (i + j) % 2 else mat('#101010', 0.7), 0)
    slime = mat('#d8dccb', 0.02, coat=1, alpha=0.25)
    group(snail('#c98a3a', '#5a2a10'), (0.12, -0.02, 0.0), (0, 0, 196), 1.08)
    group(snail('#8c9a4a', '#3a3a16'), (0.62, 0.82, 0.0), (0, 0, 188), 1.0)
    group(snail('#a85a3a', '#3a1510'), (1.35, 1.7, 0.0), (0, 0, 184), 1.0)
    for y in (-0.02, 0.82):
        box((3, 0.17, 0.004), (1.9, y, 0.004), slime, 0)
    grass = mat('#42681c', 0.45, second='#6a8a2c', scale=2, sss=0.15)
    for i in range(520):
        y = random.choice([random.uniform(2.3, 5), random.uniform(2.2, 3), random.uniform(-1.15, -0.95)])
        x, h = random.uniform(-4, 4), random.uniform(0.25, 0.9) * (0.16 if y < 0 else 1)
        dx = random.uniform(-0.35, 0.35) * h
        tube([(x, y, 0), (x + dx * 0.3, y, h * 0.6), (x + dx, y - 0.05, h)], 0.012 if y > 0 else 0.006, grass, radii=[1, 0.8, 0.08], curved=True)
    for i in range(60):
        rock(0.012 + random.random() * 0.03, (random.uniform(-2.2, 2.4), random.uniform(-0.9, 2), 0.005), mat('#6a6458', 0.7, vary=0.4))
    bokeh(46, ((-5, 5), (6, 9), (0.4, 3.4)), ('#f0f0b0', '#fff0c0', '#c8e080'), 2.4, 0.09)
    area((-2.2, 1.6, 2.0), (0.1, 0, 0.25), 90, 0.7, '#ffe6b0')
    area((1.4, -2, 1.6), (0.1, 0, 0.2), 26, 1.0, '#d4e4ff')
    area((2.4, 1.6, 1.4), (0.2, 0.2, 0.3), 52, 0.6, '#fff0c8')
    camera((-0.1, -2.35, 0.42), (0.1, 0, 0.27), 50, (0, -0.1, 0.35), 2.8, shift=(-0.13, 0.02))
    portada('gran-premio-caracol', 0.45)


if __name__ == '__main__':
    run(art=art)
