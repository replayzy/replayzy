import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def octopus():
    before = set(bpy.data.objects)
    skin = mat('#b8391c', 0.3, second='#6a140e', scale=6, bump=0.55, bump_scale=34, coat=0.7, sss=0.12)
    pale = mat('#e0a890', 0.35, coat=0.6, sss=0.3)
    parts = [ball((0, 0.1, 0.62), (0.235, 0.27, 0.3), 0, k=0.1), ball((0, 0.0, 0.36), (0.17, 0.16, 0.14), 0, k=0.1), ball((0, 0, 0.2), (0.21, 0.2, 0.11), 0, k=0.08),
             [ball((s * 0.115, -0.09, 0.42), (0.055, 0.055, 0.052), 0, k=0.04) for s in (-1, 1)]]
    cups = []
    plan = [(-64, 0.72, 0.1, 1), (-116, 0.74, 0.1, -1), (-20, 0.98, 0.42, 1), (-160, 0.98, 0.42, -1), (14, 0.9, 0.62, 1), (166, 0.9, 0.62, -1), (62, 0.7, 0.3, 1), (118, 0.7, 0.3, -1)]
    for k, (angle, reach, rise, side) in enumerate(plan):
        a = math.radians(angle)
        way, up, across = Vector((math.cos(a), math.sin(a), 0)), Vector((0, 0, 1)), Vector((-math.sin(a), math.cos(a), 0))
        points, radii = [], []
        for i in range(19):
            t = i / 18
            if t < 0.68:
                u = t / 0.68
                p = way * (0.12 + (reach - 0.12) * u) + up * (0.17 - 0.12 * math.sin(math.pi * min(1, u * 1.1)) + rise * u ** 2.2) + across * side * 0.1 * math.sin(math.pi * u)
            else:
                u = (t - 0.68) / 0.32
                b, r = u * 5.2, 0.115 * (1 - u * 0.72)
                centre = way * reach + up * (0.17 + rise + 0.115 - (0.0 if rise > 0.2 else 0.12)) + across * 0
                p = centre + way * math.sin(b) * r - up * math.cos(b) * r * (1 if rise > 0.2 else 0.25) + (across * side * math.cos(b) * r * 0.9 if rise <= 0.2 else Vector())
            p.z = max(p.z, 0.02 + 0.05 * (1 - t))
            points.append(p)
            radii.append(0.078 * (1 - t) ** 0.8 + 0.012)
        parts.append(chain([tuple(p) for p in points], radii, 0, k=0.03))
        for i in range(3, 18):
            a0, b0 = points[i], points[i + 1]
            d = (b0 - a0).normalized()
            n = d.cross(across).normalized()
            if n.z > 0 and i < 12:
                n = -n
            for off in (-0.35, 0.35):
                cups.append((a0.lerp(b0, 0.5) + (n * 0.86 + across * off).normalized() * radii[i] * 0.93, n, radii[i] * 0.3))
    sculpt(parts, [skin], 0.0085)
    proto = torus(1, 0.42, (0, 0, -50), pale)
    for at, n, r in cups:
        turn = [math.degrees(v) for v in n.to_track_quat('Z', 'Y').to_euler()]
        copy(proto, at, turn, r)
    for s in (-1, 1):
        eye((s * 0.128, -0.125, 0.43), 0.034, '#d9a52a', (s * 0.45, -1, 0.05), 1, 0.6)
    # Auriculares
    black, metal = mat('#101114', 0.35, coat=0.4), mat('#b8bcc2', 0.2, 1)
    tube([(0.29 * math.cos(math.radians(a)), 0.02, 0.5 + 0.44 * math.sin(math.radians(a))) for a in range(0, 181, 12)], 0.021, black, curved=True)
    for s in (-1, 1):
        cylinder(0.095, 0.06, (s * 0.265, 0.0, 0.5), black, turn=(0, 90, 0), bevel=0.02)
        cylinder(0.07, 0.03, (s * 0.305, 0.0, 0.5), metal, turn=(0, 90, 0), bevel=0.008)
    return [o for o in bpy.data.objects if o not in before]


def deck(at, label):
    before = set(bpy.data.objects)
    body, metal, vinyl = mat('#1a1c20', 0.35, coat=0.3), mat('#b9bec4', 0.22, 1), mat('#07070a', 0.18, coat=0.7)
    box((0.92, 0.74, 0.12), (0, 0, 0.06), body, 0.015)
    cylinder(0.335, 0.035, (-0.08, 0, 0.14), metal, bevel=0.006, sides=96)
    cylinder(0.32, 0.012, (-0.08, 0, 0.163), vinyl, bevel=0.003, sides=128)
    for r in range(12, 32):
        torus(r / 100, 0.0014, (-0.08, 0, 0.169), vinyl)
    cylinder(0.1, 0.004, (-0.08, 0, 0.17), mat(label, 0.5), bevel=0)
    cylinder(0.006, 0.03, (-0.08, 0, 0.18), metal, bevel=0)
    cylinder(0.05, 0.05, (0.35, 0.24, 0.15), metal)
    tube([(0.35, 0.24, 0.2), (0.345, 0.0, 0.2), (0.27, -0.14, 0.18)], 0.009, metal)
    box((0.03, 0.06, 0.025), (0.262, -0.15, 0.18), body, 0.004, (0, 0, -30))
    box((0.02, 0.24, 0.008), (0.38, -0.18, 0.123), metal, 0)
    return group([o for o in bpy.data.objects if o not in before], at)


def art():
    world('#0c1018', 0.6)
    box((9, 1.5, 0.1), (0, 0.1, -0.05), mat('#121418', 0.2, coat=0.8), 0.01)
    deck((-0.98, -0.12, 0), '#c8741a')
    deck((0.98, -0.12, 0), '#1c7a94')
    # Mesa de mezclas
    box((0.6, 0.5, 0.12), (0, -0.36, 0.05), mat('#202328', 0.35, coat=0.3), 0.012)
    metal = mat('#c0c4c8', 0.2, 1)
    for i in range(5):
        for j in range(2):
            cylinder(0.017, 0.035, (-0.22 + i * 0.11, -0.26 - j * 0.07, 0.125), metal, bevel=0.004, sides=24)
        box((0.006, 0.12, 0.004), (-0.22 + i * 0.11, -0.49, 0.111), mat('#050506', 0.5), 0)
        box((0.034, 0.018, 0.024), (-0.22 + i * 0.11, -0.46 - 0.05 * (i % 3), 0.122), metal, 0.004)
        for k in range(6):
            box((0.018, 0.012, 0.004), (-0.165 + i * 0.11, -0.27 - k * 0.022, 0.112), mat('#38d07a' if k > 2 else '#ffb020' if k else '#ff3020', glow=6), 0)
    group(octopus(), (0.0, 0.02, 0.1), (0, 0, 6), 1.0)
    # Club
    for i in range(9):
        x = -5 + i * 1.3
        box((0.05, 0.05, 3.4), (x, 5, 2.2), mat('#1fa8d8' if i % 2 else '#ff7a1c', glow=5), 0)
    crowd = mat('#06070a', 0.95)
    for i in range(40):
        x, y = random.uniform(-4.5, 4.5), random.uniform(2.2, 4.2)
        h = random.uniform(-0.25, 0.15)
        sphere(0.13, (x, y, 0.35 + h), crowd, (0.9, 0.9, 1.15), detail=20)
        sphere(0.3, (x, y, -0.05 + h), crowd, (1, 0.6, 0.9), detail=20)
        if i % 3 == 0:
            tube([(x + 0.22, y, 0.1 + h), (x + 0.3, y, 0.45 + h), (x + 0.24, y, 0.85 + h)], 0.05, crowd)
    bokeh(20, ((-5, 5), (5, 7), (1.5, 4.5)), ('#ffb060', '#4fc0ff', '#ff5a3a'), 8, 0.09)
    area((-2.0, -2.2, 2.0), (0, 0, 0.4), 62, 0.7, '#ffe2c4')
    area((2.2, 1.0, 1.6), (0, 0, 0.5), 120, 0.7, '#2fb4ff')
    area((-2.0, 1.4, 1.4), (0, 0, 0.5), 110, 0.7, '#ff7a2a')
    camera((-0.1, -3.7, 1.15), (0.1, 0, 0.5), 44, (0, -0.15, 0.45), 2.0, shift=(-0.12, 0))
    smoke((0, 3.6, 1.6), 3.6, '#3a6a94', 0.22, 4, 0.7, 0.7, (1.5, 0.6))
    portada('pulpo-dj', 0.5)


if __name__ == '__main__':
    run(art=art)
