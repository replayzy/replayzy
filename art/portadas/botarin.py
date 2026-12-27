import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def art():
    world('#6d6a66', 0.5)
    paper = mat('#ece5d2', 0.85, vary=0.05, bump=0.12, bump_scale=40)
    box((24, 30, 0.1), (0, 6, -0.05), paper, 0)
    line_, margin = mat('#9db2c8', 0.9), mat('#b8505a', 0.9)
    for i in range(-32, 33):
        box((0.012, 30, 0.002), (i * 0.36, 6, 0.001), line_, 0)
    for i in range(-25, 60):
        box((24, 0.012, 0.002), (0, i * 0.36, 0.001), line_, 0)
    box((0.03, 30, 0.002), (-4.3, 6, 0.002), margin, 0)
    ink = mat('#1c3a78', 0.5, coat=0.2)
    def stroke(points, r=0.045):
        tube(points, r, ink, curved=True, radii=[0.5 + random.random() * 0.6 for _ in points])
    stroke([(-1.8 + i * 0.28, -0.9 + math.sin(i * 0.55) * 0.05 + (i / 13 - 0.5) ** 2 * -1.1, 0.012) for i in range(14)], 0.06)
    for hop, (x0, x1, h) in enumerate(((-6.4, -0.6, 2.9), (0.1, 3.4, 0))):
        if hop:
            continue
        for i in range(26):
            t = i / 25
            if i % 2 == 0:
                y = -1.0 + 4 * t * (1 - t) * h
                box((0.16, 0.03, 0.004), (x0 + (x1 - x0) * t, y, 0.004), ink, 0, (0, 0, math.degrees(math.atan2(4 * (1 - 2 * t) * h, x1 - x0))))
    rubber = mat('#d4456f', 0.42, coat=0.25, vary=0.12, scale=2, bump=0.08, bump_scale=60, sss=0.08)
    sphere(0.95, (0.35, 0.0, 1.35), rubber, (1, 1, 1.02), detail=80)
    torus(0.952, 0.018, (0.35, 0, 1.35), mat('#a92c52', 0.5), turn=(64, 20, 0))
    # Lápiz, afilador de tinta y virutas
    yellow, cedar, lead, steel = mat('#d69a18', 0.3, coat=0.8), mat('#c89a63', 0.7), mat('#1b2a55', 0.4), mat('#c4c8cc', 0.25, 1)
    pencil = [cylinder(0.2, 5.2, (0, 0, 2.6 + 0.75), yellow, sides=6, bevel=0.02), cylinder(0.05, 0.62, (0, 0, 0.44), cedar, top=0.2, bevel=0),
              cylinder(0.008, 0.2, (0, 0, 0.1), lead, top=0.055, bevel=0), cylinder(0.21, 0.45, (0, 0, 6.1), steel), cylinder(0.19, 0.4, (0, 0, 6.5), mat('#b8566a', 0.8), bevel=0.05)]
    group(pencil, (1.95, -0.85, 0.02), (-24, 52, 0))
    lathe([(0, 0), (0.95, 0), (1.0, 0.1), (1.0, 1.1), (0.85, 1.3), (0.45, 1.4), (0.45, 1.75), (0, 1.75)], mat('#0f1c3c', 0.05, coat=1), (3.6, 4.4, 0))
    cylinder(0.52, 0.45, (3.6, 4.4, 1.9), mat('#0d0d10', 0.3, coat=0.5), bevel=0.04)
    for i in range(34):
        a = random.random() * TAU
        torus(0.09 + random.random() * 0.1, 0.012, (3.0 + math.cos(a) * 1.1, -2.6 + math.sin(a) * 0.5, 0.04), cedar, (random.random() * 60, random.random() * 60, random.random() * 360), 200)
    area((-7, 5, 8), (0, 0, 0.6), 1500, 1.6, '#ffdcae')
    area((7, -4, 7), (0, 0, 1), 420, 5, '#b9ccec')
    camera((-0.6, -8.6, 5.3), (0.35, 0.3, 0.85), 45, (0.35, -0.8, 1.4), 2.2, shift=(-0.13, 0))
    portada('botarin', 0.35, grade=film(0.25))


if __name__ == '__main__':
    run(art=art)
