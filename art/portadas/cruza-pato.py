import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def duck():
    before = set(bpy.data.objects)
    feather = dict(vary=0.35, scale=16, bump=0.35, bump_scale=34)
    green = mat('#0d3b22', 0.22, 0.35, coat=0.7, second='#0a2a3a', scale=5, bump=0.15, bump_scale=60)
    chest, side, back, white, rump = mat('#4a2415', 0.6, **feather), mat('#a9a69e', 0.7, **feather), mat('#6a5b4b', 0.65, **feather), mat('#e6e2d8', 0.7), mat('#141416', 0.45, **feather)
    bill, leg = mat('#c99a1c', 0.28, coat=0.6, sss=0.1), mat('#d0661c', 0.45, coat=0.3, bump=0.3, bump_scale=80)
    y2 = lambda f: [f(s) for s in (-1, 1)]
    parts = [ball((-0.02, 0, 0.225), (0.225, 0.118, 0.105), 1, 6, k=0.03), ball((0.13, 0, 0.245), (0.105, 0.098, 0.1), 0, k=0.05), bone((-0.18, 0, 0.23), (-0.3, 0, 0.275), 0.066, 0.016, 4, 1.5, k=0.04),
             y2(lambda s: ball((-0.05, s * 0.088, 0.25), (0.19, 0.04, 0.075), 1, -8, k=0.018)), ball((-0.05, 0, 0.292), (0.19, 0.075, 0.05), 2, -4, k=0.02),
             chain([(0.165, 0, 0.29), (0.2, 0, 0.36), (0.195, 0, 0.43)], [0.066, 0.046, 0.045], 5, k=0.03),
             ball((0.21, 0, 0.462), (0.063, 0.05, 0.05), 5, -8, k=0.025)]
    sculpt(parts, [chest, side, back, white, rump, green], 0.0055)
    torus(0.0455, 0.0075, (0.194, 0, 0.366), white, (0, 8, 0))
    sculpt([bone((0.258, 0, 0.456), (0.335, 0, 0.436), 0.022, 0.013, 0, 1.6, k=0.02), ball((0.345, 0, 0.434), (0.02, 0.027, 0.009), 0, 10, k=0.012), bone((0.262, 0, 0.44), (0.33, 0, 0.425), 0.012, 0.007, 0, 1.9, k=0.002)], [bill], 0.0025)
    for s in (-1, 1):
        eye((0.232, s * 0.041, 0.476), 0.0098, '#23140a', (0.5, s, 0.05), 1, 0.7)
        # Plumas del ala
        for i in range(9):
            leaf((-0.03 - i * 0.014, s * (0.118 - i * 0.004), 0.28 - i * 0.002), 0.2, 0.05, [back, side, rump][i % 3], (s * 72, 8 + i * 0.8, 180 + s * 5), 0.04, 0.1)
        leaf((-0.09, s * 0.129, 0.245), 0.085, 0.026, mat('#142c66', 0.25, 0.4, coat=0.5), (s * 80, 6, 180), 0.02, 0)
    leaf((-0.27, 0, 0.285), 0.07, 0.03, rump, (0, -75, 180), 1.2, 0.1)
    for s, x, lift in ((-1, 0.09, 0.0), (1, -0.05, 0.0)):
        tube([(0.0 + x * 0.3, s * 0.05, 0.14), (x, s * 0.05, 0.02 + lift)], 0.0095, leg, radii=[1.3, 0.9])
        for a in (-26, 0, 26):
            tube([(x, s * 0.05, 0.016 + lift), (x + 0.075 * math.cos(math.radians(a)), s * 0.05 + 0.075 * math.sin(math.radians(a)), 0.007 + lift)], 0.006, leg, radii=[1.2, 0.7])
        prism([(0, 0), (0.07, -0.034), (0.078, 0), (0.07, 0.034)], 0.004, (x, s * 0.05, 0.007 + lift), leg, 0.001)
    return [o for o in bpy.data.objects if o not in before]


def car(at, turn, paint):
    before = set(bpy.data.objects)
    body = mat(paint, 0.2, 0.3, coat=1)
    hull = [(-2.1, 0.3), (-2.15, 0.62), (-1.95, 0.8), (-0.75, 0.95), (1.7, 1.0), (2.1, 0.92), (2.1, 0.3)]
    cabin = [(-0.8, 0.93), (-0.15, 1.42), (1.0, 1.45), (1.7, 1.0)]
    prism(hull, 1.76, (0, 0, 0), body, 0.09, (90, 0, 90))
    prism(cabin, 1.42, (0, 0, 0), mat('#0b0e12', 0.05, coat=1), 0.06, (90, 0, 90))
    prism([(-0.2, 1.4), (1.02, 1.43), (0.95, 1.5), (-0.1, 1.48)], 1.36, (0, 0, 0), body, 0.02, (90, 0, 90))
    for s in (-1, 1):
        sphere(0.12, (s * 0.63, -2.08, 0.66), mat('#fff0d0', glow=30), (1.2, 0.4, 0.8), detail=24)
        cylinder(0.33, 0.2, (s * 0.82, -1.35, 0.33), mat('#0a0a0b', 0.7), turn=(0, 90, 0))
    box((1.0, 0.05, 0.16), (0, -2.1, 0.55), mat('#08080a', 0.4), 0.02)
    return group([o for o in bpy.data.objects if o not in before], at, turn)


def art():
    world_gradient([(-1, '#15181e'), (0, '#c07a52'), (0.1, '#7a5a66'), (0.4, '#2b3550'), (1, '#141b30')], 0.55)
    asphalt = mat('#1d1f23', 0.55, coat=0.12, vary=0.35, scale=3, bump=0.7, bump_scale=160)
    box((40, 60, 0.1), (0, 20, -0.05), asphalt, 0)
    paint = mat('#cfcabd', 0.55, vary=0.25, scale=12, bump=0.5, bump_scale=120)
    for i in range(-7, 8):
        box((0.5, 3.2, 0.006), (0.1 + i * 0.95, 0.4, 0.002), paint, 0)
    group(duck(), (0.05, -0.1, 0.004), (0, 0, 202), 1.0)
    for i, (x, y) in enumerate(((0.62, 0.28), (0.98, 0.5))):
        chick(x, y, 205 + i * 14)
    car((-1.5, 5.6, 0), (0, 0, 4), '#7a1216')
    car((1.6, 8.5, 0), (0, 0, -3), '#22303e')
    for side in (-1, 1):
        for i in range(7):
            h = 5 + random.random() * 7
            box((4, 4, h), (side * 8.5, 7 + i * 5, h / 2), mat('#2a2628', 0.9), 0)
            for k in range(14):
                box((0.05, 0.6, 0.7), (side * 6.48, 5.5 + i * 5 + random.randint(0, 3) * 0.95, 1.4 + random.randint(0, int(h) - 2) * 1.1), mat('#ffbe72', glow=5), 0)
    bokeh(26, ((-5, 5), (16, 40), (1.0, 5)), ('#ffb060', '#ff4a38', '#58d08a', '#ffd9a0'), 9, 0.12)
    area((-1.6, -1.6, 1.8), (0, 0, 0.25), 42, 0.8, '#ffdcb0')
    area((1.0, 2.2, 1.0), (0, 0, 0.3), 46, 0.6, '#ffb870')
    area((1.6, -2, 0.8), (0, 0, 0.25), 9, 1.2, '#b8cdf5')
    camera((-0.05, -2.0, 0.34), (0.12, 0, 0.29), 46, (0, -0.2, 0.42), 2.8, shift=(-0.13, 0))
    portada('cruza-pato', 0.45)


def chick(x, y, turn):
    before = set(bpy.data.objects)
    down, dark, leg = mat('#d9b04a', 0.9, vary=0.3), mat('#4a3518', 0.9), mat('#5a4a38', 0.5)
    body = sculpt([ball((0, 0, 0.075), (0.06, 0.042, 0.042), 0, 10, k=0.02), bone((0.035, 0, 0.09), (0.055, 0, 0.13), 0.026, 0.024, 0, k=0.02), ball((0.062, 0, 0.142), (0.032, 0.027, 0.026), 0, k=0.015), ball((-0.01, 0, 0.103), (0.05, 0.028, 0.02), 1, 8, k=0.01), ball((0.05, 0, 0.162), (0.028, 0.02, 0.011), 1, k=0.006)], [down, dark], 0.003)
    fur(body, 0.012, 14000, 1, 3, 0.5)
    sculpt([bone((0.088, 0, 0.138), (0.112, 0, 0.133), 0.008, 0.005, 0, 1.5)], [mat('#3a3230', 0.4, coat=0.4)], 0.0015)
    for s in (-1, 1):
        sphere(0.0048, (0.078, s * 0.023, 0.148), mat('#050505', 0.03, coat=1), detail=16)
        tube([(0.01, s * 0.02, 0.045), (0.015 + s * 0.02, s * 0.02, 0.006), (0.045 + s * 0.02, s * 0.02, 0.004)], 0.004, leg)
    return group([o for o in bpy.data.objects if o not in before], (x, y, 0.004), (0, 0, turn), 1.15)


if __name__ == '__main__':
    run(art=art)
