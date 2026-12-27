import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def ghost(at, turn, scale=1.0, seed=0, mood=0):
    before = set(bpy.data.objects)
    cloth = mat('#ddd8cc', 0.9, sss=0.12, bump=0.25, bump_scale=120)
    n, rows = 220, 90
    verts = []
    for i in range(rows + 1):
        t = i / rows
        z = 1.75 - 1.75 * t
        dome = math.sqrt(max(0, 1 - (1 - min(1, t / 0.13)) ** 2))
        r = 0.2 * dome + 0.17 * max(0, t - 0.15) ** 0.55 * (1 if t > 0.15 else 0) + 0.16 * max(0, t - 0.45)
        for j in range(n):
            a = TAU * j / n
            deep = max(0, t - 0.17) ** 0.85
            fold = 0.5 * math.sin(a * 9 + seed + 1.2 * math.sin(t * 3 + seed)) + 0.3 * math.sin(a * 15 + seed * 2 + t * 2) + 0.2 * math.sin(a * 5 - seed)
            wide = r * (1 + 0.34 * deep * fold)
            # Brazos levantados bajo la tela
            arm = 0
            for s in (-1, 1):
                off = math.atan2(math.sin(a - (-math.pi / 2 + s * 1.0)), math.cos(a - (-math.pi / 2 + s * 1.0)))
                arm += 0.26 * math.exp(-(off / 0.24) ** 2) * math.exp(-((t - 0.3) / 0.09) ** 2) + 0.16 * math.exp(-(off / 0.3) ** 2) * math.exp(-((t - 0.45) / 0.2) ** 2)
            wide += arm
            verts.append((math.cos(a) * wide, math.sin(a) * wide * 0.92, z + 0.05 * math.sin(a * 7 + seed) * t ** 6))
    faces = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(rows) for j in range(n)]
    mesh = bpy.data.meshes.new('sabana')
    mesh.from_pydata(verts, [], faces)
    _object('sabana', mesh, (0, 0, 0), cloth, True)
    black = mat('#020202', 0.9)
    for s in (-1, 1):
        sphere(0.036, (s * 0.07, -0.166, 1.575), black, (0.9, 0.5, 1.45), (0, s * -8, s * 22), 32)
    if mood:
        sphere(0.034, (0, -0.196, 1.46), black, (0.9, 0.4, 1.35), detail=32)
    return group([o for o in bpy.data.objects if o not in before], at, turn, scale)


def popcorn(at, size, material):
    work = [sphere(size * random.uniform(0.4, 0.62), Vector([random.gauss(0, size * 0.36) for _ in range(3)]), material, detail=16) for _ in range(6)]
    group(work, at, [random.random() * 360 for _ in range(3)])


def seat(at, velvet, frame):
    before = set(bpy.data.objects)
    box((0.62, 0.16, 0.8), (0, 0.24, 0.72), velvet, 0.07, (-10, 0, 0))
    box((0.6, 0.55, 0.17), (0, -0.05, 0.42), velvet, 0.06)
    for s in (-1, 1):
        box((0.09, 0.55, 0.07), (s * 0.36, -0.02, 0.66), wood('#4a2c18', '#1c0f08'), 0.02)
        box((0.06, 0.4, 0.65), (s * 0.36, 0.02, 0.32), frame, 0.01)
    return group([o for o in bpy.data.objects if o not in before], at)


def art():
    world('#30343c', 0.35)
    box((20, 20, 0.1), (0, 6, -0.05), mat('#2a1a18', 0.9, vary=0.4), 0)
    # Pantalla con la cuenta atrás de las películas antiguas
    glow, dark = mat('#e8e4d8', glow=1.15), mat('#1c1a18', 0.9)
    box((6.6, 0.05, 4.2), (0, 7.05, 2.9), glow, 0)
    for r in (1.75, 1.5):
        torus(r, 0.025, (0, 7.0, 2.9), dark, (90, 0, 0))
    box((6.6, 0.02, 0.03), (0, 7.0, 2.9), dark, 0)
    box((0.03, 0.02, 4.2), (0, 7.0, 2.9), dark, 0)
    text('3', 2.6, (0, 6.98, 2.0), dark, 0.01)
    for s in (-1, 1):
        for i in range(16):
            cylinder(0.13, 6, (s * (3.5 + i * 0.17), 6.9 - 0.1 * (i % 2), 3), mat('#6a1a1c', 0.85), sides=24, bevel=0)
    velvet, frame = mat('#7a1c20', 0.8, sheen=0.6, vary=0.2, scale=3), mat('#1a1c20', 0.4, 0.8)
    for row in range(3):
        for col in range(-4, 5):
            seat((col * 0.8 + 0.1, 2.0 + row * 1.25, 0), velvet, frame)
    ghost((0.2, 0, 0), (0, 3, 14), 1.0, 1, 1)
    ghost((-0.95, 1.25, 0), (0, -4, 24), 0.92, 4)
    ghost((1.3, 1.1, 0), (0, 5, -12), 0.95, 7, 1)
    corn = mat('#efe3c2', 0.75, second='#d8b368', scale=9, sss=0.1)
    for i in range(48):
        popcorn((random.gauss(0.2, 0.75), random.uniform(-0.8, 0.5), random.uniform(0.6, 2.1)), random.uniform(0.022, 0.034), corn)
    red, cream = mat('#a01c1c', 0.5), mat('#e8e0cc', 0.5)
    tub = []
    for i in range(16):
        a0, a1 = TAU * i / 16, TAU * (i + 1) / 16
        mesh = bpy.data.meshes.new('cubo')
        mesh.from_pydata([(math.cos(a0) * 0.11, math.sin(a0) * 0.11, 0), (math.cos(a1) * 0.11, math.sin(a1) * 0.11, 0), (math.cos(a1) * 0.155, math.sin(a1) * 0.155, 0.32), (math.cos(a0) * 0.155, math.sin(a0) * 0.155, 0.32)], [], [(0, 1, 2, 3)])
        tub.append(_object('cubo', mesh, (0, 0, 0), red if i % 2 else cream))
    group(tub, (0.0, -0.62, 1.0), (18, 34, 0), 1.0)
    area((-2.2, -3.2, 2.9), (0.1, 0, 1.2), 210, 0.8, '#ffffff')
    area((2.6, 1.6, 2.6), (0.1, 0, 1.2), 120, 1, '#ffffff')
    area((0, 5.5, 3), (0.1, 0, 1), 160, 3, '#ffffff')
    camera((-0.15, -4.4, 1.35), (0.12, 0, 1.18), 45, (0.2, -0.25, 1.5), 2.0, shift=(-0.12, 0))
    smoke((0.6, 3.4, 2.4), 3.0, '#c8c8c8', 0.16, 4, 0.7, 0.8, (1.4, 0.7))
    portada('buuu', 0.45, grade=silent)


def silent(image):
    """Blanco y negro de cine mudo, con virado sepia muy leve."""
    grey = np.asarray(film(0.4, shade=0.5)(image).convert('L'), np.float32) / 255
    grey = np.clip((grey - 0.02) * 1.08, 0, 1)
    out = np.stack([grey ** 0.96, grey ** 1.0, grey ** 1.09], 2)
    return Image.fromarray((out * 255).astype(np.uint8))


if __name__ == '__main__':
    run(art=art)
