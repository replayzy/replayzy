import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def cart():
    before = set(bpy.data.objects)
    steel, red, black = mat('#c9ced4', 0.16, 1), mat('#b3141c', 0.3, coat=0.8), mat('#111214', 0.6)
    def level(z):
        k = (z - 0.62) / 0.6
        return 0.40 + 0.07 * k, 0.92 + 0.16 * k
    def rim(z, r):
        w, l = level(z)
        tube([(-w * 0.86, -l * 0.62, z), (w * 0.86, -l * 0.62, z), (w, l * 0.5, z), (-w, l * 0.5, z)], r, steel, closed=True)
    for z in (0.62, 0.74, 0.86, 0.98, 1.10):
        rim(z, 0.006)
    rim(1.22, 0.016)
    (w0, l0), (w1, l1) = level(0.62), level(1.22)
    for side in (-1, 1):
        for i in range(19):
            t = i / 18
            y0, y1 = -l0 * 0.62 + t * l0 * 1.12, -l1 * 0.62 + t * l1 * 1.12
            k = 0.86 + 0.14 * t
            tube([(side * w0 * k, y0, 0.62), (side * w1 * k, y1, 1.22)], 0.0045, steel)
        for a, b in (((0.42, -0.55, 0.16), (0.36, -0.5, 0.62)), ((0.42, -0.55, 0.16), (0.42, 0.45, 0.2)), ((0.42, 0.45, 0.2), (0.47, 0.54, 1.3))):
            tube([(side * a[0], a[1], a[2]), (side * b[0], b[1], b[2])], 0.014, steel)
        for y in (-0.55, 0.45):
            cylinder(0.065, 0.035, (side * 0.42, y, 0.066), black, turn=(0, 90, 0), bevel=0.008)
            cylinder(0.03, 0.045, (side * 0.42, y, 0.066), steel, turn=(0, 90, 0))
    for i in range(12):
        t = i / 11 * 2 - 1
        for end in (-0.62, 0.5):
            k = 0.86 if end < 0 else 1
            tube([(t * w0 * k, l0 * end, 0.62), (t * w1 * k, l1 * end, 1.22)], 0.0045, steel)
        tube([(t * w0 * 0.9, -l0 * 0.62, 0.62), (t * w0, l0 * 0.5, 0.62)], 0.0045, steel)
    cylinder(0.022, 0.98, (0, 0.6, 1.3), red, turn=(0, 90, 0))
    return [o for o in bpy.data.objects if o not in before]


def groceries():
    before = set(bpy.data.objects)
    orange, green, crust = mat('#d9741a', 0.45, coat=0.3, bump=0.3, bump_scale=60, sss=0.1), mat('#5d8a2a', 0.5, vary=0.4, scale=9, sss=0.1), mat('#b9752f', 0.7, second='#8a4a18', scale=9, bump=0.5)
    for i in range(16):
        sphere(0.075, (random.uniform(-0.3, 0.3), random.uniform(-0.45, 0.3), 0.72 + random.random() * 0.35), random.choice([orange, orange, mat('#a3161d', 0.25, coat=0.7)]), detail=24)
    for i in range(3):
        cylinder(0.075, 0.3, (-0.25 + i * 0.2, -0.38, 1.12), mat(['#d8dde2', '#c8a23a', '#7a1b22'][i], 0.25, coat=0.6), bevel=0.02)
    for i in range(3):
        capsule(0.06, 0.95, (0.12 + i * 0.09, 0.1 - i * 0.08, 1.32), crust, (0, 68 - i * 9, 25 + i * 12), 0.1, i)
    for i in range(60):
        a = random.random() * TAU
        r = random.random() * 0.13
        sphere(0.1, (-0.2 + math.cos(a) * r, 0.12 + math.sin(a) * r, 1.22 + random.random() * 0.12), green, (1, 0.9, 0.15), (random.uniform(-70, 70), random.uniform(-70, 70), random.random() * 360), 10)
    box((0.26, 0.12, 0.38), (0.24, -0.32, 1.12), mat('#e9e2cf', 0.5), 0.004, (0, 8, 20))
    box((0.262, 0.122, 0.12), (0.24, -0.32, 1.12), mat('#1d5a8c', 0.4), 0.002, (0, 8, 20))
    return [o for o in bpy.data.objects if o not in before]


def art():
    world('#9fb0c0', 0.35)
    box((12, 60, 0.1), (0, 24, -0.05), mat('#8d9296', 0.13, coat=0.6, vary=0.15, scale=0.8), 0)
    tones = ['#a3222a', '#d08a1e', '#1f5f8f', '#2f7a4a', '#d9d2c0', '#5a2f6a', '#c4501c', '#20303f']
    paints = [mat(c, 0.45, coat=0.3) for c in tones]
    frame = mat('#3a4046', 0.5, 0.4)
    protos = [box((0.2, 0.26, 0.34), (0, -90, 0), p, 0.01) for p in paints] + [cylinder(0.1, 0.24, (0, -90, 0), p) for p in paints]
    for side in (-1, 1):
        box((0.06, 40, 2.6), (side * 2.75, 18, 1.3), frame, 0)
        for z in range(5):
            box((0.7, 40, 0.04), (side * 2.4, 18, 0.2 + z * 0.52), mat('#cfd3d6', 0.4, 0.2), 0.005)
            y = -2.0
            while y < 30:
                proto = random.choice(protos)
                for k in range(random.randint(3, 7)):
                    y += 0.24
                    copy(proto, (side * 2.24, y, 0.2 + z * 0.52 + (0.2 if proto in protos[:8] else 0.15)), (0, 0, 90))
            box((0.02, 40, 0.06), (side * 2.05, 18, 0.2 + z * 0.52), mat('#d6b23a', 0.4), 0)
    for i in range(10):
        box((0.5, 2.0, 0.05), (0, 1 + i * 3.4, 3.4), mat('#ffffff', glow=9), 0)
        area((0, 1 + i * 3.4, 3.3), (0, 1 + i * 3.4, 0), 60, 1.6, '#eef4ff')
    group(cart() + groceries(), (0.25, 1.1, 0), (0, 0, -34), 1.25)
    area((-2.5, -3, 2.6), (0.2, 1, 1), 160, 1.6, '#fff0dc')
    camera((-0.9, -3.1, 1.25), (0.25, 1.2, 0.95), 34, (0.2, 0.7, 1.1), 2.2, shift=(-0.12, 0))
    portada('carrito-loco', 0.3)


if __name__ == '__main__':
    run(art=art)
