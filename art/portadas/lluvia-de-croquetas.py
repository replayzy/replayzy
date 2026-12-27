import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def croquette(at, turn, seed, crust):
    return capsule(0.42, 1.35, at, crust, turn, 0.16, seed)


def art():
    world('#2c2622', 0.7)
    box((40, 40, 0.2), (0, 8, -0.1), wood('#6b4428', '#2f1b0e', 0.5, 0.35, 0.5), 0)
    box((60, 0.2, 24), (0, 16, 10), mat('#33281f', 0.9, vary=0.4, scale=0.3), 0)
    crust = mat('#c47a2c', 0.75, second='#7d3f12', scale=5, bump=1.0, bump_scale=26)
    lathe([(0, 0), (1.5, 0), (1.6, 0.1), (2.75, 0.42), (2.85, 0.5), (2.75, 0.52), (1.55, 0.22), (0, 0.2)], mat('#e8e2d6', 0.18, coat=1))
    torus(2.8, 0.03, (0, 0, 0.51), mat('#2f5fa8', 0.2, coat=1))
    spots = [(-1.35, -0.8, 0.55, 20), (-0.3, -1.25, 0.55, -12), (0.95, -1.05, 0.55, 32), (1.55, 0.05, 0.6, 80), (-1.6, 0.4, 0.6, 100), (0.1, 0.2, 0.55, 5), (0.9, 1.1, 0.55, -30),
             (-0.75, -0.55, 1.2, -25), (0.45, -0.55, 1.22, 40), (-0.3, 0.55, 1.2, 80), (0.95, 0.35, 1.25, -20), (0.05, -0.15, 1.9, 15)]
    for i, (x, y, z, turn) in enumerate(spots):
        croquette((x, y, z), (random.uniform(-12, 12), random.uniform(-9, 9), turn), i * 3.1, crust)
    for i, (x, y, z, a, b) in enumerate([(-0.8, -0.4, 3.5, 40, 30), (1.5, 0.4, 4.3, -35, 70), (0.4, 1.4, 5.4, 60, -20), (-2.7, 1.6, 5.0, 20, 110), (2.9, 2.4, 6.0, -50, 20)]):
        croquette((x, y, z), (a, b, a * 2), 50 + i * 2.7, crust)
    crumb = mat('#b86f26', 0.8, vary=0.5)
    for i in range(170):
        r = random.random()
        rock(0.02 + random.random() * 0.03, (random.gauss(0, 2.2), random.gauss(-0.6, 1.4), 0.03) if r < 0.55 else (random.gauss(0, 1.4), random.gauss(0, 0.8), 1.5 + random.random() * 4), crumb)
    herb = mat('#48702a', 0.6, sss=0.1)
    for i in range(16):
        a = random.random() * TAU
        sphere(0.13, (2.1 + math.cos(a) * 0.35, -1.5 + math.sin(a) * 0.3, 0.62 + random.random() * 0.12), herb, (1, 0.6, 0.12), (random.random() * 60, random.random() * 60, random.random() * 360), 12)
    area((-6, -4, 8), (0, 0, 2), 1300, 3, '#ffd3a0')
    area((6, 5, 6), (0, 0, 2), 1200, 2, '#ffae6a')
    area((3, -9, 3), (0, 0, 2), 300, 5, '#cfdcf4')
    camera((-0.4, -11.5, 4.6), (0, 0, 2.35), 48, (0, -1, 1.2), 1.8, shift=(-0.12, 0))
    smoke((0.4, 2.5, 3.4), 3.2, '#d8c4ae', 0.16, 3, 1.2)
    portada('lluvia-de-croquetas', 0.55)


if __name__ == '__main__':
    run(art=art)
