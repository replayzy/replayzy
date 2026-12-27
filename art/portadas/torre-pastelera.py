import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def art():
    world('#2a1c1a', 0.6)
    box((30, 30, 0.2), (0, 6, -0.1), wood('#5a3420', '#2a160c', 0.6, 0.3, 0.6), 0)
    box((40, 0.2, 20), (0, 12, 8), mat('#3a2320', 0.9, vary=0.3, scale=0.4), 0)
    brass = mat('#c9993f', 0.22, 1)
    lathe([(0, 0), (1.3, 0), (1.25, 0.12), (0.35, 0.3), (0.22, 0.7), (0.4, 1.0), (2.3, 1.08), (2.34, 1.16), (0, 1.16)], brass)
    cream, sponge = mat('#efe2cc', 0.55, sss=0.15, bump=0.12, bump_scale=14), mat('#b98246', 0.9, bump=0.7, bump_scale=30, vary=0.4, scale=8)
    chocolate = mat('#2b120a', 0.12, coat=1)
    berry, leaf = mat('#8d0f1c', 0.25, coat=0.6, sss=0.1), mat('#39521f', 0.6)
    z = 1.16
    for i, (radius, tall) in enumerate(((1.85, 1.25), (1.35, 1.1), (0.88, 1.0))):
        lathe([(0, 0), (radius, 0), (radius, tall - 0.06), (radius - 0.06, tall), (0, tall)], cream, (0, 0, z))
        for k in (0.33, 0.66):
            torus(radius + 0.004, 0.035, (0, 0, z + tall * k), sponge)
        lathe([(0, tall), (radius - 0.02, tall + 0.05), (radius + 0.045, tall), (radius + 0.045, tall - 0.12), (radius, tall - 0.14)], chocolate, (0, 0, z))
        for n in range(int(radius * 20)):
            a = TAU * n / int(radius * 20)
            drop = 0.12 + random.random() ** 2 * 0.55
            tube([(math.cos(a) * (radius + 0.02), math.sin(a) * (radius + 0.02), z + tall - 0.08 - drop * t) for t in (0, 0.5, 1)], 0.055, chocolate, radii=[1, 0.85, 1.15])
            sphere(0.062, (math.cos(a) * (radius + 0.02), math.sin(a) * (radius + 0.02), z + tall - 0.08 - drop), chocolate, detail=16)
        z += tall
    for i in range(46):
        a, r = random.random() * TAU, random.random() ** 0.5 * 0.66
        size = 0.13 + random.random() * 0.06
        sphere(size, (math.cos(a) * r, math.sin(a) * r, z + 0.12 + (0.66 - r) * 0.55 * random.random()), berry, detail=24)
    for ring, tall, n in ((1.6, 2.44, 13), (1.12, 3.54, 9)):
        for i in range(n):
            a = TAU * i / n + random.random() * 0.3
            sphere(0.14, (math.cos(a) * ring, math.sin(a) * ring, tall + 0.1), berry, detail=24)
            if i % 3 == 0:
                sphere(0.12, (math.cos(a + 0.12) * ring, math.sin(a + 0.12) * ring, tall + 0.14), leaf, (1.4, 0.7, 0.2), (20, 30, i * 40), 16)
    for i in range(9):
        sphere(0.13, (-3.4 + random.random() * 7, -1.7 - random.random(), 0.13), berry, detail=24)
    bokeh(26, ((-10, 10), (9, 11), (1.5, 8)), ('#ffb765', '#ff9a4a'), 6, 0.16)
    area((-5, -5, 7), (0, 0, 2.6), 950, 3, '#ffd9ae')
    area((6, 2, 5), (0, 0, 3), 620, 2, '#ff9a5a')
    area((3, -8, 3), (0, 0, 2.4), 260, 5, '#c8d4ee')
    camera((-0.6, -11, 3.7), (0, 0, 2.75), 50, (0, -1.6, 3), 0.6, shift=(-0.12, 0))
    portada('torre-pastelera', 0.5)


if __name__ == '__main__':
    run(art=art)
