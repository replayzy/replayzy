import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def art():
    world('#1d2228', 0.8)
    box((40, 40, 0.2), (0, 8, -0.1), mat('#20272d', 0.16, coat=0.8, vary=0.2), 0)
    red, steel, dark = mat('#a5131a', 0.22, 0.2, coat=1), mat('#d4d8dc', 0.13, 1), mat('#0c0c0e', 0.5)
    lathe([(0, 0), (1.3, 0), (1.35, 0.12), (1.2, 0.26), (0.98, 0.5), (0.92, 1.35), (1.1, 1.6), (1.16, 1.75), (0, 1.75)], red)
    torus(1.14, 0.05, (0, 0, 1.76), steel)
    torus(1.3, 0.035, (0, 0, 0.14), steel)
    paints = [mat(c, 0.13, coat=1) for c in ('#b8141c', '#e0a013', '#1f6fae', '#2c8a4a', '#e6e2d8', '#d4571a')]
    R, r, centre = 1.55, 0.17, 3.05
    placed = []
    z = centre - R + r
    while z < centre + 0.75:
        reach = math.sqrt(max(0, R * R - (z - centre) ** 2)) - r - 0.03
        rows = int(reach / (r * 2)) + 1
        for i in range(-rows, rows + 1):
            for j in range(-rows, rows + 1):
                odd = round((z - centre) / (r * 1.63)) % 2
                x, y = (i + 0.5 * (j % 2) + 0.25 * odd) * r * 2.02, (j * 0.866 + 0.3 * odd) * r * 2.02
                if x * x + y * y < reach * reach and x * x + y * y > (reach - 0.8) ** 2:
                    placed.append((x + random.uniform(-0.02, 0.02), y, z))
        z += r * 1.63
    protos = [sphere(r, (0, -80, 0), p, detail=32) for p in paints]
    for at in placed:
        copy(random.choice(protos), at)
    globe = mat('#ffffff', 0.02, coat=1, alpha=0.07)
    sphere(R, (0, 0, centre), globe, detail=96)
    lathe([(1.0, 0), (1.05, 0.1), (0.7, 0.35), (0.25, 0.45), (0.2, 0.62), (0.32, 0.72), (0.2, 0.86), (0, 0.9)], red, (0, 0, centre + R - 0.42))
    torus(1.03, 0.04, (0, 0, centre + R - 0.36), steel)
    # Mecanismo y trampilla
    box((0.95, 0.16, 0.95), (0, -0.98, 0.98), steel, 0.05)
    cylinder(0.33, 0.14, (0, -1.1, 1.08), steel, turn=(90, 0, 0), bevel=0.03)
    box((0.62, 0.12, 0.13), (0, -1.22, 1.08), steel, 0.05, (0, 35, 0))
    box((0.09, 0.03, 0.3), (0.0, -1.075, 1.42), dark, 0.01)
    box((0.42, 0.12, 0.26), (0, -1.1, 0.64), dark, 0.05)
    for i, (x, y) in enumerate([(-0.55, -2.0), (0.35, -2.3), (1.25, -1.75), (-1.6, -1.5), (2.1, -2.6), (-2.6, -2.3), (0.9, -3.1)]):
        copy(protos[i % 6], (x, y, r))
    bokeh(26, ((-14, 16), (14, 18), (0.5, 9)), ('#ffb765', '#ff7a4a', '#8fb8ff'), 6, 0.2)
    area((-5, -5, 7), (0, 0, 2.4), 900, 2.2, '#ffe6c6')
    area((5, 2, 5), (0, 0, 2.6), 800, 2, '#ff9a62')
    area((0, -9, 2), (0, 0, 2), 160, 4, '#a9c6f0')
    camera((-0.4, -11.2, 2.8), (0, 0, 2.5), 42, (0, -1.3, 2.4), 0.7, shift=(-0.12, 0))
    portada('fabrica-de-chicles', 0.55)


if __name__ == '__main__':
    run(art=art)
