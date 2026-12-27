import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def arch(w, h, steps=10):
    """Ojiva apoyada en z = 0, de ancho `w` y alto `h`."""
    spring = h - w * 0.866
    left = [(w / 2 - w * math.cos(math.radians(60 * i / steps)), spring + w * math.sin(math.radians(60 * i / steps))) for i in range(steps + 1)]
    return [(-w / 2, 0), *left, *[(-x, z) for x, z in left[-2::-1]], (w / 2, 0)]


def gothic_window(w, h, stone, glass, lead, thick=0.12):
    """Ventanal de dos luces con rosetón, de cara a -Y, con la base en el origen."""
    before = set(bpy.data.objects)
    prism(arch(w, h), 0.04, (0, 0.05, 0), glass, 0, (90, 0, 0))
    path = lambda outline, y=0.0: [(x, y, z) for x, z in outline]
    tube(path(arch(w, h)), thick, stone)
    tube(path(arch(w + thick * 3, h + thick * 2.4), -0.1), thick * 0.55, stone)
    half = w / 2 - thick * 0.5
    low = h - w * 0.72
    for x in (-w / 4, w / 4):
        tube([(px + x, 0, z) for px, z in arch(half, low)], thick * 0.5, stone)
    ring = w * 0.19
    torus(ring, thick * 0.45, (0, 0, low + ring * 0.75), stone, (90, 0, 0))
    for i in range(6):
        a = TAU * i / 6
        torus(ring * 0.32, thick * 0.2, (math.cos(a) * ring * 0.6, 0, low + ring * 0.75 + math.sin(a) * ring * 0.6), stone, (90, 0, 0))
    box((w + thick * 5, 0.34, 0.14), (0, -0.08, -0.05), stone, 0.03)
    z = 0.4
    while z < h - 0.3:  # emplomado
        box((w * 0.98 if z < h - w * 0.866 else w * 0.98 * max(0.1, (h - z) / (w * 0.866)) ** 0.62, 0.02, 0.022), (0, 0.02, z), lead, 0)
        z += 0.42
    for i in range(1, 8):
        x = -w / 2 + w * i / 8
        top = next((z for px, z in arch(w, h, 40)[1:] if px >= -abs(x)), h)
        box((0.02, 0.02, top), (x, 0.02, top / 2), lead, 0)
    return [obj for obj in bpy.data.objects if obj not in before]


def candle(x, y, z, size=1.0, light=0.0):
    cylinder(0.022 * size, 0.2 * size, (x, y, z + 0.1 * size), mat('#d8ccb0', 0.5, sss=0.3), bevel=0.004, sides=16)
    sphere(0.02 * size, (x, y, z + 0.25 * size), mat('#ffb85e', glow=26), (1, 1, 2.2), detail=16)
    if light:
        lamp((x, y - 0.12, z + 0.27 * size), light, '#ff9d4a', 0.06)


def chandelier(at, radius=1.0, drop=2.0, light=0.0, arms=8):
    """Araña de hierro y latón de dos pisos; `at` es el techo."""
    x, y, z = at
    iron = mat('#6e5226', 0.32, 1, vary=0.35, scale=6)
    for i in range(int(drop / 0.13)):
        torus(0.045, 0.012, (x, y, z - i * 0.13 - 0.06), iron, (90, 0, 90 * (i % 2)))
    base = z - drop
    lathe([(0, 0.42), (0.05, 0.4), (0.04, 0.25), (0.13, 0.12), (0.08, 0), (0.17, -0.14), (0.1, -0.3), (0.03, -0.4), (0.05, -0.46), (0, -0.5)], iron, (x, y, base))
    for tier, (r, lift, count) in enumerate(((radius, 0, arms), (radius * 0.55, 0.36, arms // 2))):
        for i in range(count):
            a = TAU * (i + 0.5 * tier + 0.25) / count
            c, s = math.cos(a), math.sin(a)
            way = [(0.08, 0.0), (r * 0.35, -0.24), (r * 0.75, -0.22), (r, -0.02), (r, 0.06)]
            tube([(x + c * d, y + s * d, base + lift + h) for d, h in way], 0.022, iron, curved=True)
            cylinder(0.075, 0.03, (x + c * r, y + s * r, base + lift + 0.08), iron, top=0.09, bevel=0.005, sides=24)
            candle(x + c * r, y + s * r, base + lift + 0.09, 1.0, 0)
    if light:
        lamp((x, y, base + 0.3), light, '#ff9d4a', 0.4)


def web(a, b, material, scallop=0.0, steps=14):
    """Membrana entre dos varillas (cada una, su raíz y su punta)."""
    verts, faces = [], []
    for i in range(steps + 1):
        for j in range(steps + 1):
            t, s = i / steps, j / steps
            reach = t * (1 - scallop * math.sin(math.pi * s))
            p = Vector(a[0]).lerp(Vector(a[1]), reach).lerp(Vector(b[0]).lerp(Vector(b[1]), reach), s)
            p.y += 0.035 * math.sin(math.pi * s) * math.sin(math.pi * min(1, reach))
            verts.append(p)
    for i in range(steps):
        for j in range(steps):
            k = i * (steps + 1) + j
            faces.append((k, k + 1, k + steps + 2, k + steps + 1))
    mesh = bpy.data.meshes.new('membrana')
    mesh.from_pydata(verts, [], faces)
    obj = _object('membrana', mesh, (0, 0, 0), material, True)
    obj.modifiers.new('grosor', 'SOLIDIFY').thickness = 0.003
    return obj


def bat():
    before = set(bpy.data.objects)
    pelt, skin = mat('#5e3a24', 0.8, vary=0.3), mat('#3e2420', 0.5, vary=0.3, scale=9, bump=0.35, bump_scale=30, coat=0.15, sss=0.3)
    body = sculpt([ball((0, 0, 0), (0.078, 0.066, 0.12), k=0.04), ball((0, -0.012, 0.07), (0.075, 0.066, 0.06), k=0.04), ball((0, -0.035, 0.165), (0.058, 0.056, 0.05), k=0.03),
                   [bone((s * 0.05, 0, 0.07), (s * 0.12, 0.01, 0.04), 0.03, 0.018, k=0.03) for s in (-1, 1)], [bone((s * 0.03, 0, -0.1), (s * 0.04, 0, -0.17), 0.024, 0.012, k=0.03) for s in (-1, 1)]], [pelt], 0.0045)
    fur(body, 0.005, 80000, 1, 1, 0.4)
    sculpt([ball((0, -0.092, 0.15), (0.03, 0.028, 0.024), k=0.02), ball((0, -0.117, 0.16), (0.015, 0.009, 0.012), k=0.008), [ball((s * 0.013, -0.108, 0.145), (0.016, 0.014, 0.012), k=0.01) for s in (-1, 1)]], [mat('#4a2e28', 0.4, coat=0.3, bump=0.4, bump_scale=60)], 0.0022)
    ear_in = mat('#6a3f38', 0.5, sss=0.3)
    for s in (-1, 1):
        lathe([(0.0, 0), (0.026, 0.012), (0.034, 0.045), (0.024, 0.085), (0.0, 0.125)], skin, (s * 0.036, -0.02, 0.195), (0, s * 20, 0), 32).scale = (1, 0.45, 1)
        sphere(0.024, (s * 0.047, -0.034, 0.238), ear_in, (0.75, 0.35, 1.7), (0, s * 20, 0), 24)
        eye((s * 0.03, -0.083, 0.176), 0.0115, '#c8791a', (s * 0.3, -1, 0.1), 1, 0.7)
        P = lambda x, y, z: (s * x, y, z)
        shoulder, elbow, wrist = P(0.09, 0.01, 0.06), P(0.24, 0.03, -0.06), P(0.37, 0.0, 0.17)
        tips = [P(0.7, -0.04, 0.24), P(0.72, 0.0, -0.08), P(0.55, 0.04, -0.26), P(0.32, 0.04, -0.24)]
        tube([shoulder, elbow, wrist], 0.0125, skin, radii=[1.4, 1, 1])
        roots = [wrist, wrist, wrist, elbow]
        for root, tip in zip(roots, tips):
            tube([root, Vector(root).lerp(Vector(tip), 0.5) + Vector((0, -0.012, 0.02)), tip], 0.0068, skin, radii=[1.2, 0.85, 0.35], curved=True)
        for k in range(3):
            web((roots[k], tips[k]), (roots[k + 1], tips[k + 1]), skin, 0.2)
        web((elbow, tips[3]), (shoulder, P(0.05, 0.02, -0.15)), skin, 0.15)
        web((shoulder, elbow), (shoulder, wrist), skin)
        tube([wrist, Vector(wrist) + Vector((s * 0.015, -0.03, 0.05))], 0.006, mat('#0d0a09', 0.3), radii=[1, 0.2])
        for a in (-0.012, 0, 0.012):
            tube([(s * 0.04 + a, 0, -0.17), (s * 0.04 + a, -0.022, -0.2), (s * 0.04 + a, -0.005, -0.222)], 0.0042, mat('#15100e', 0.4), curved=True)
    return [o for o in bpy.data.objects if o not in before]


def art():
    world('#1a2436', 0.55)
    stone, wall = mat('#5a5f68', 0.85, vary=0.35, scale=3, bump=0.5, bump_scale=14), mat('#39404c', 0.9, vary=0.4, scale=1.2, bump=0.5, bump_scale=8)
    pane, lead = mat('#7fa8dc', glow=1.5, vary=0.25, scale=2), mat('#08090c', 0.6)
    box((12, 0.3, 9), (0, 3.4, 2.5), wall, 0)
    for x in (-2.35, 0.55, 3.45):
        group(gothic_window(1.7, 4.0, stone, pane, lead, 0.1), (x, 3.2, -1.2))
    for x in (-0.9, 2.0):
        cylinder(0.16, 8, (x, 3.1, 2), stone)
    # Viga con candelabro; el mundo, del revés
    box((9, 0.24, 0.2), (0, 0, 1.36), wood('#4a2c18', '#1c0f08', 0.8, 0.4, 0.4), 0.02)
    group(bat(), (0.18, -0.02, 1.02), (0, 180, 0), 1.18)
    for x in (-1.55,):
        chandelier((x, 1.6, 2.6), 0.42, 1.6, 12)
    area((-2.4, -2.2, 1.9), (0.2, 0, 0.8), 150, 0.8, '#ffd9ae')
    area((1.9, 1.8, 1.6), (0.2, 0, 0.9), 120, 0.9, '#9fc2ff')
    area((-1.6, 1.8, 0.3), (0.2, 0, 0.8), 70, 0.9, '#9fc2ff')
    area((1.0, -2.4, 0.2), (0.2, 0, 0.85), 60, 0.8, '#ffe2c4')
    camera((-0.15, -3.0, 0.76), (0.2, 0, 0.9), 50, (0.2, -0.12, 0.85), 2.4, shift=(-0.12, 0))
    portada('cabeza-abajo', 0.55)


if __name__ == '__main__':
    run(art=art)
