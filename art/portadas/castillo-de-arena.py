import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def tower(x, y, r, h, sand, roof=True):
    lathe([(0, 0), (r * 1.12, 0), (r * 1.04, h * 0.3), (r, h), (r * 1.16, h + 0.06), (r * 1.16, h + 0.22), (0, h + 0.22)], sand, (x, y, 0))
    n = max(7, int(r * 20))
    for i in range(n):
        a = TAU * i / n
        box((r * 0.32, r * 0.3, 0.2), (x + math.cos(a) * r * 1.04, y + math.sin(a) * r * 1.04, h + 0.3), sand, 0.03, (0, 0, math.degrees(a)))
    dark = mat('#4a3018', 1)
    for z in (0.45, 0.72):
        box((r * 0.22, 0.12, r * 0.42), (x, y - r * 1.02, h * z), dark, 0.03)
    if roof:
        cylinder(r * 0.9, r * 2.0, (x, y, h + 0.2 + r), sand, top=0.02, bevel=0.02)


def art():
    world_gradient([(-1, '#3a4a5a'), (0, '#ffb878'), (0.12, '#e8906a'), (0.35, '#7f7f9c'), (1, '#33476a')], 0.75)
    sand = mat('#b98a55', 0.95, second='#96693a', scale=3, bump=0.9, bump_scale=70)
    beach = mat('#c19a68', 0.9, second='#a37a48', scale=0.5, bump=0.8, bump_scale=26)
    terrain((60, 40), beach, at=(0, 6, 0), scale=0.35, steps=320, shape=lambda x, y, n: n * 0.09 - max(0, y + 1) * 0.045 + 0.25 * math.exp(-((x - 0.2) ** 2 + (y + 6) ** 2) / 6))
    sea = mat('#1c3f52', 0.06, coat=1, bump=0.6, bump_scale=1.3)
    box((400, 300, 0.02), (0, 158, -0.32), sea, 0)
    foam = mat('#e8e6de', 0.8, bump=0.5)
    for k, y in enumerate((9.2, 11.6, 15)):
        tube([(x * 1.0, y + math.sin(x * 0.5 + k) * 0.35 + math.sin(x * 1.7) * 0.12, -0.29) for x in range(-30, 31)], 0.13, foam, radii=[0.4 + random.random() for _ in range(61)])
    for args in ((0, 0.8, 0.62, 2.7), (-1.45, 0, 0.5, 1.7), (1.5, 0.1, 0.5, 1.8), (-1.2, 2.1, 0.45, 1.9), (1.3, 2.2, 0.45, 1.7)):
        tower(*args, sand)
    for (x0, x1, y) in ((-1.45, 1.5, 0),):
        box((x1 - x0, 0.5, 1.15), ((x0 + x1) / 2, y, 0.55), sand, 0.06)
        for i in range(9):
            box((0.17, 0.5, 0.2), (x0 + 0.35 + i * 0.29, y, 1.2), sand, 0.03)
    box((0.5, 0.55, 0.7), (0, -0.05, 0.35), mat('#3a2412', 1), 0.1)
    for side, x in ((1, -1.4), (1, 1.42)):
        box((0.45, 2.1, 1.05), (x, 1.05, 0.5), sand, 0.06)
    tube([(0, 0.8, 3.9), (0, 0.8, 5.0)], 0.02, mat('#6b4a2c', 0.7))
    prism([(0, 0), (0.75, -0.2), (0, -0.42)], 0.015, (0.02, 0.8, 4.95), mat('#a81e22', 0.8), 0, (90, 0, 8))
    terrain((9, 6), sand, at=(0, 0.4, -0.04), scale=0.9, steps=140, shape=lambda x, y, n: max(-0.5, 0.42 - (x * x / 9 + y * y / 4) * 0.5 + n * 0.14))
    # Cubo y pala
    lathe([(0, 0), (0.34, 0), (0.46, 0.75), (0.5, 0.77), (0.44, 0.72), (0.33, 0.05), (0, 0.05)], mat('#1e5f86', 0.35, coat=0.6), (2.75, -1.5, 0.05), (64, 12, 40))
    tube([(-2.5, -1.7, 0.12), (-1.75, -1.35, 0.4)], 0.035, wood())
    box((0.34, 0.42, 0.03), (-2.72, -1.8, 0.08), mat('#8a9096', 0.3, 1, vary=0.3), 0.01, (12, -10, 60))
    shell = mat('#e6cdb0', 0.4, coat=0.5, vary=0.3, scale=8)
    for i in range(12):
        sphere(0.05 + random.random() * 0.05, (random.uniform(-4, 4), random.uniform(-3, -1.6), 0.08), shell, (1, 0.8, 0.45), (0, 0, random.random() * 360), 16)
    sun((-14, 16, 5.5), power=4.2, color='#ff9c5a', softness=2)
    area((6, -7, 6), (0, 0, 1.4), 500, 5, '#a9c0e6')
    camera((-0.7, -8.6, 1.55), (0, 0, 1.95), 36, (0, -0.3, 1.5), 3, shift=(-0.12, 0))
    portada('castillo-de-arena', 0.45)


if __name__ == '__main__':
    run(art=art)
