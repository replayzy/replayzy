import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def hen():
    before = set(bpy.data.objects)
    red, beak, leg = mat('#b3131a', 0.35, coat=0.4, sss=0.2, bump=0.5, bump_scale=60), mat('#d9a13a', 0.35, coat=0.5), mat('#d08a24', 0.5, bump=0.4, bump_scale=90)
    plumes = [mat(c, 0.6, vary=0.25, scale=20) for c in ('#e6ddcc', '#d8c9ae', '#f0e9dc')]
    tawny = [mat(c, 0.6, vary=0.3, scale=20) for c in ('#a8622a', '#c47e3a')]
    sculpt([ball((0, 0, 0), (0.21, 0.135, 0.14), 0, 10, k=0.05), ball((0.1, 0, -0.01), (0.13, 0.115, 0.125), k=0.05), chain([(0.14, 0, 0.07), (0.225, 0, 0.17), (0.25, 0, 0.25)], [0.085, 0.056, 0.046], k=0.04),
            ball((0.268, 0, 0.283), (0.052, 0.042, 0.044), k=0.02), bone((-0.14, 0, 0.03), (-0.25, 0, 0.12), 0.08, 0.03, k=0.05)], [plumes[0]], 0.006)
    # Plumaje: hojas solapadas de delante atrás
    for i in range(620):
        u, a = random.uniform(-0.95, 0.9), random.random() * TAU
        k = math.sqrt(1 - u * u)
        at = Vector((u * 0.215, math.cos(a) * k * 0.137, math.sin(a) * k * 0.14 + u * 0.03))
        n = Vector((u / 0.215, math.cos(a) * k / 0.137, math.sin(a) * k / 0.14)).normalized()
        plume(at, n, random.uniform(0.06, 0.09), random.choice(plumes))
    for i in range(300):
        t, a = random.random(), random.random() * TAU
        centre = Vector((0.13, 0, 0.06)).lerp(Vector((0.255, 0, 0.27)), t)
        n = Vector((math.sin(a) * 0.7, math.cos(a), -math.sin(a) * 0.5)).normalized()
        plume(centre + n * (0.09 - 0.047 * t), n, 0.055, random.choice(tawny if t > 0.35 else plumes), Vector((-0.75, 0, -1)))
    for s in (-1, 1):
        # Alas abiertas: tres filas de plumas
        for row, (n, size, back) in enumerate(((11, 0.27, 0.0), (10, 0.17, 0.03), (9, 0.1, 0.05))):
            for i in range(n):
                t = i / (n - 1)
                root = Vector((0.06 + 0.03 * math.sin(math.pi * t), s * (0.1 + 0.27 * t), 0.06 + 0.12 * t + 0.006 * row))
                leaf(root, size * (0.75 + 0.4 * t), 0.062, plumes[(i + row) % 3] if row else tawny[i % 2], (s * 8, -6, 180 - s * (8 + 58 * t)), 0.12, 0.12, 5)
        tube([(0.08, s * 0.09, 0.06), (0.1, s * 0.24, 0.13), (0.07, s * 0.37, 0.18)], 0.026, plumes[0], radii=[1.4, 1, 0.5], curved=True)
        eye((0.284, s * 0.036, 0.296), 0.0105, '#c8641a', (0.35, s, 0.05), 1, 0.6)
        sphere(0.017, (0.29, s * 0.014, 0.232), red, (0.7, 0.45, 1.5), detail=24)
        tube([(-0.02, s * 0.05, -0.12), (-0.1, s * 0.06, -0.19), (-0.2, s * 0.06, -0.2)], 0.011, leg)
        for a in (-0.03, 0, 0.03):
            tube([(-0.2, s * 0.06, -0.2), (-0.26, s * 0.06 + a, -0.225), (-0.28, s * 0.06 + a * 1.3, -0.25)], 0.007, leg, radii=[1, 0.8, 0.3])
    comb = [(-0.06, 0), (-0.055, 0.035), (-0.035, 0.025), (-0.025, 0.055), (-0.005, 0.03), (0.01, 0.058), (0.025, 0.028), (0.04, 0.04), (0.045, 0)]
    prism(comb, 0.013, (0.268, 0, 0.315), red, 0.005, (90, 0, 0))
    cylinder(0.018, 0.05, (0.333, 0, 0.275), beak, top=0.001, turn=(0, 100, 0), bevel=0)
    for i in range(7):
        leaf((-0.2, (i - 3) * 0.012, 0.1), 0.24, 0.07, tawny[i % 2], ((i - 3) * 14, -48 - abs(i - 3) * -7, 180), 0.45, 0.2, 6)
    # Gafas de aviador
    brass, lens = mat('#b8893a', 0.25, 1), mat('#20140c', 0.03, coat=1)
    return [o for o in bpy.data.objects if o not in before]


def plume(at, normal, size, material, flow=Vector((-1, 0, 0))):
    way = (flow - normal * flow.dot(normal)).normalized() + normal * 0.16
    leaf(at, size, size * 0.72, material, [math.degrees(a) for a in way.to_track_quat('X', 'Z').to_euler()], 0.12, 0.18, 3)


def art():
    world('#2a1c1c', 0.5)
    sand = mat('#8a5a30', 0.95, second='#6a4020', scale=3, bump=0.7, bump_scale=40)
    terrain((30, 30), sand, at=(0, 8, 0), scale=0.8, steps=160, shape=lambda x, y, n: n * 0.05)
    for i in range(26):  # lona de rayas
        a = math.radians(200 - i * 220 / 25)
        x, y = math.cos(a) * 7, 3.5 + math.sin(a) * 7
        box((0.95, 0.1, 7), (x, y, 3), mat('#7c1218' if i % 2 else '#c9b48c', 0.9, vary=0.15), 0, (0, 0, math.degrees(a) + 90))
    for i in range(24):
        a = math.radians(195 - i * 9)
        torus(0.5, 0.03, (math.cos(a) * 5.4, 3.5 + math.sin(a) * 5.4, 0.45), mat('#b8893a', 0.3, 1), (90, 0, math.degrees(a) + 90))
        box((1.0, 0.24, 0.42), (math.cos(a) * 5.4, 3.5 + math.sin(a) * 5.4, 0.21), mat('#8a1018', 0.5), 0.03, (0, 0, math.degrees(a) + 90))
        sphere(0.075, (math.cos(a) * 6.6, 3.5 + math.sin(a) * 6.6, 3.3 + 0.3 * math.cos(i * 1.2)), mat('#ffc070', glow=26), detail=12)
    # Cañón
    iron, brass, red = mat('#1b1d22', 0.25, 0.9, coat=0.4), mat('#c0903a', 0.2, 1), mat('#9c1218', 0.25, 0.1, coat=1)
    barrel = [lathe([(0, 0), (0.26, 0.03), (0.33, 0.14), (0.35, 0.4), (0.3, 1.1), (0.29, 1.55), (0.35, 1.62), (0.35, 1.76), (0.29, 1.8), (0.235, 1.78), (0.235, 1.0), (0, 1.0)], red), sphere(0.09, (0, 0, -0.07), brass)]
    barrel += [torus(r, 0.03, (0, 0, z), brass) for r, z in ((0.35, 0.36), (0.325, 0.8), (0.3, 1.25), (0.35, 1.69))]
    group(barrel, (1.35, 0.1, 0.5), (0, -52, 6))
    for y in (-0.42, 0.62):
        torus(0.43, 0.05, (1.02, y, 0.45), iron, (90, 0, 0))
        cylinder(0.1, 0.16, (1.02, y, 0.45), brass, turn=(90, 0, 0))
        for i in range(10):
            a = TAU * i / 10
            tube([(1.02, y, 0.45), (1.02 + math.cos(a) * 0.42, y, 0.45 + math.sin(a) * 0.42)], 0.022, red)
    box((1.3, 0.2, 0.16), (1.5, 0.1, 0.32), wood('#5a3018', '#2a140a'), 0.02, (0, 12, 0))
    group(hen(), (-0.38, -0.05, 1.98), (0, -20, 186), 1.5)
    for i in range(16):
        leaf((random.uniform(-0.5, 1.0), random.uniform(-0.5, 0.5), random.uniform(0.9, 2.2)), 0.1, 0.045, mat('#e6ddcc', 0.6), [random.random() * 360 for _ in range(3)], 0.4, 0.2, 4)
    area((-3, -3.4, 4.2), (0, 0, 1.4), 330, 1.4, '#ffe0b4')
    area((3.2, 2.4, 3.6), (0, 0, 1.4), 420, 1.2, '#ffb468')
    area((2.4, -3.2, 1.2), (0.6, 0, 1), 60, 2, '#b9ccff')
    camera((-0.25, -5.6, 1.35), (0.22, 0, 1.4), 40, (-0.3, -0.4, 1.9), 2.4, shift=(-0.12, 0))
    smoke((0.12, 0.35, 1.45), 0.85, '#d8c8b4', 0.85, 3, 1.6, 0.9)
    smoke((-0.05, 0.6, 1.25), 1.3, '#a8927c', 0.6, 8, 1.2, 0.7)
    portada('gallina-bala', 0.4)


if __name__ == '__main__':
    run(art=art)
