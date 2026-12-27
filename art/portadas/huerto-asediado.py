import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def cabbage(at, size, tones):
    pieces = [sphere(size * 0.5, (0, 0, size * 0.45), tones[2], detail=32)]
    for ring, (n, tilt, reach) in enumerate(((7, -72, 0.95), (7, -52, 1.1), (8, -26, 1.25), (8, -8, 1.3))):
        for i in range(n):
            pieces.append(leaf((0, 0, size * 0.12), size * reach, size * 0.95, tones[min(2, 2 - ring // 2)], (random.uniform(-10, 10), tilt, 360 * i / n + ring * 25 + random.uniform(-8, 8)), 0.0 if ring < 2 else -0.25, 0.45, 6))
    group(pieces, at, (0, 0, random.random() * 360))


def straw(at, way, count, length, spread, material):
    quads = []
    for _ in range(count):
        d = (Vector(way) + Vector([random.gauss(0, spread) for _ in range(3)])).normalized()
        a = Vector(at) + Vector([random.gauss(0, 0.025) for _ in range(3)])
        side = d.cross(Vector((0, 1, 0.2))).normalized() * 0.005
        b = a + d * length * random.uniform(0.5, 1.1)
        quads.append((a - side, a + side, b + side * 0.4, b - side * 0.4))
    cards(quads, material, 'paja')


def scarecrow(at):
    before = set(bpy.data.objects)
    pole, hay = wood('#6a4a2c', '#3a2412', 1.4, 0.8, 0), mat('#c9a04a', 0.8, vary=0.3, scale=20)
    coat, sack, hat = mat('#4a2a1c', 0.95, vary=0.35, scale=5, bump=0.5, bump_scale=50), mat('#a88a5a', 0.95, vary=0.25, scale=6, bump=0.9, bump_scale=90), mat('#a07a38', 0.85, vary=0.35, scale=14, bump=0.9, bump_scale=40)
    cylinder(0.045, 2.2, (0, 0.06, 1.0), pole)
    cylinder(0.035, 1.75, (0, 0.04, 1.48), pole, turn=(0, 90, 0))
    sculpt([bone((0, 0, 0.95), (0, 0, 1.45), 0.19, 0.17, 0, 0.75, k=0.06), bone((-0.2, 0, 1.47), (0.2, 0, 1.47), 0.1, 0.1, k=0.08), bone((0, 0, 0.72), (0, 0, 0.95), 0.25, 0.19, 0, 0.7, k=0.05),
            [chain([(s * 0.2, 0, 1.47), (s * 0.5, -0.02, 1.45), (s * 0.76, 0, 1.47)], [0.095, 0.068, 0.082], k=0.04) for s in (-1, 1)],
            [ball((random.uniform(-0.6, 0.6), -0.05, random.uniform(1.36, 1.44)), (0.07, 0.05, 0.05), k=0.05) for _ in range(9)],
            [ball((random.uniform(-0.2, 0.2), -0.1, random.uniform(0.72, 1.3)), (0.03, 0.05, 0.12), k=0.04) for _ in range(8)]], [coat], 0.012)
    sculpt([ball((0, -0.01, 1.77), (0.145, 0.135, 0.17), k=0.03), bone((0, 0, 1.55), (0, 0, 1.63), 0.1, 0.06, k=0.04), ball((0, -0.12, 1.75), (0.03, 0.03, 0.03), k=0.03)], [sack], 0.008)
    torus(0.075, 0.014, (0, 0, 1.6), mat('#c0a468', 0.9))
    black = mat('#120c08', 0.9)
    for s in (-1, 1):
        for a in (45, -45):
            box((0.075, 0.012, 0.016), (s * 0.056, -0.128, 1.8), black, 0.003, (0, a, s * 18))
    tube([(-0.085, -0.108, 1.69), (-0.04, -0.132, 1.668), (0.04, -0.132, 1.668), (0.085, -0.108, 1.69)], 0.006, black, curved=True)
    for i in range(7):
        box((0.008, 0.012, 0.035), (-0.072 + i * 0.024, -0.128 + abs(i - 3) * 0.006, 1.675 + abs(i - 3) * 0.004), black, 0.002)
    lathe([(0, 0.24), (0.07, 0.235), (0.115, 0.17), (0.135, 0.03), (0.2, 0.0), (0.34, -0.03), (0.35, -0.045), (0.2, -0.015), (0, 0.0)], hat, (0, 0, 1.87), (6, -7, 0))
    torus(0.137, 0.016, (0, 0, 1.915), mat('#6a1a14', 0.8), (6, -7, 0))
    for s in (-1, 1):
        straw((s * 0.82, 0, 1.47), (s, 0, -0.35), 90, 0.26, 0.25, hay)
        straw((s * 0.13, -0.02, 1.62), (s * 0.7, -0.2, -0.6), 40, 0.14, 0.4, hay)
    straw((0, 0, 0.7), (0, 0, -1), 200, 0.34, 0.33, hay)
    box((0.13, 0.012, 0.13), (0.09, -0.155, 1.12), mat('#7a6a3a', 0.9, vary=0.3), 0.004, (0, 12, 0))
    return group([o for o in bpy.data.objects if o not in before], at, (0, 3, -8), 1.0)


def crow(at, turn, scale=1.0, flap=None):
    before = set(bpy.data.objects)
    black = mat('#0b0c10', 0.3, coat=0.4, vary=0.3, scale=14, bump=0.4, bump_scale=30)
    sculpt([ball((0, 0, 0.1), (0.125, 0.06, 0.062), 0, 18, k=0.03), ball((0.12, 0, 0.175), (0.046, 0.038, 0.04), k=0.03), bone((0.07, 0, 0.13), (0.11, 0, 0.16), 0.045, 0.038, k=0.03), bone((-0.1, 0, 0.07), (-0.25, 0, 0.02), 0.035, 0.012, 0, 1.8, k=0.03), bone((0.155, 0, 0.175), (0.23, 0, 0.16), 0.017, 0.004, k=0.012)], [black], 0.005)
    for s in (-1, 1):
        sphere(0.0065, (0.137, s * 0.032, 0.187), mat('#1a1008', 0.03, coat=1), detail=12)
        if flap is None:
            tube([(0, s * 0.025, 0.05), (0.01, s * 0.025, 0)], 0.006, black)
        for i in range(8 if flap is not None else 5):
            t = i / 7
            if flap is None:
                leaf((0.04 - i * 0.02, s * 0.056, 0.12 - i * 0.008), 0.2, 0.05, black, (s * 70, 18, 180), 0.05, 0.1, 4)
            else:
                leaf((0.03, s * (0.04 + 0.22 * t), 0.11 + flap * 0.3 * t), 0.2 + 0.08 * t, 0.06, black, (0, -flap * 10, 180 - s * 62 * t), 0.1, 0.1, 4)
    return group([o for o in bpy.data.objects if o not in before], at, turn, scale)


def art():
    world_gradient([(-1, '#1c1c22'), (0, '#f0a45a'), (0.1, '#d9784a'), (0.3, '#6a5a72'), (0.7, '#2c3a58'), (1, '#1c2844')], 0.7)
    soil = mat('#33221a', 0.95, second='#1e130c', scale=5, bump=0.9, bump_scale=18)
    terrain((40, 40), soil, at=(0, 14, 0), scale=0.7, steps=300, shape=lambda x, y, n: n * 0.08 + 0.09 * math.cos(x * TAU / 0.95))
    tones = [mat('#3f6a34', 0.45, vary=0.35, scale=6, coat=0.25, sss=0.08), mat('#5d8a44', 0.45, vary=0.3, scale=6, coat=0.25, sss=0.08), mat('#8fb064', 0.45, vary=0.2, scale=6, coat=0.25, sss=0.1)]
    for row in range(8):
        for col in range(-4, 5):
            if abs(col) == 0 and row in (1, 2):
                continue
            x, y = col * 0.95, -1.35 + row * 0.95
            if row < 6:
                cabbage((x + random.uniform(-0.06, 0.06), y + random.uniform(-0.1, 0.1), 0.07), random.uniform(0.24, 0.31), tones)
    pump = mat('#c4600f', 0.35, coat=0.4, vary=0.25)
    for x, y, r in ((0.55, -0.85, 0.2), (-0.5, -0.75, 0.15)):
        for i in range(9):
            a = TAU * i / 9
            sphere(r * 0.62, (x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, r * 0.6 + 0.05), pump, (1, 1, 1.05), detail=24)
        tube([(x, y, r * 1.1), (x + 0.02, y, r * 1.6)], 0.022, mat('#5a5a28', 0.8))
    scarecrow((0.1, 0.1, 0.0))
    crow((0.66, 0.08, 1.565), (0, 0, 205), 1.0)
    crow((-1.05, 1.2, 2.35), (0, -10, 20), 1.1, 0.8)
    crow((1.5, 2.2, 2.7), (0, 0, 200), 1.1, -0.3)
    crow((-1.9, 3.0, 2.9), (0, 5, 30), 1.1, 0.5)
    fence = mat('#1a1410', 0.95)
    for i in range(-14, 15):
        box((0.1, 0.05, 1.0), (i * 0.7, 8.5, 0.5), fence, 0.01, (0, random.uniform(-5, 5), 0))
    for z in (0.35, 0.75):
        box((20, 0.04, 0.08), (0, 8.5, z), fence, 0)
    sun((-7, 16, 3.2), power=3.4, color='#ff9a50', softness=3)
    area((-2.6, -3, 3), (0.1, 0, 1.3), 420, 1.4, '#ffdcb4')
    area((3, -3.2, 2), (0.1, 0, 1.2), 60, 2.5, '#a9c0f0')
    camera((-0.15, -4.7, 1.0), (0.12, 0, 1.18), 43, (0.1, -0.2, 1.6), 2.0, shift=(-0.13, 0))
    portada('huerto-asediado', 0.45)


if __name__ == '__main__':
    run(art=art)
