import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def sloth():
    before = set(bpy.data.objects)
    pelt = mat('#957a5c', 0.9, vary=0.35, scale=5)
    c = Vector((-0.34, -0.07, -0.27))
    limbs = [[(-0.19, -0.04, -0.23), (-0.27, -0.1, -0.09), (-0.21, -0.015, 0.02)], [(-0.12, 0.06, -0.23), (-0.05, 0.08, -0.1), (-0.05, 0.02, 0.02)],
             [(0.19, -0.05, -0.25), (0.13, -0.11, -0.1), (0.16, -0.015, 0.02)], [(0.22, 0.06, -0.25), (0.31, 0.06, -0.12), (0.29, 0.015, 0.02)]]
    body = sculpt([ball((0.03, 0, -0.29), (0.27, 0.135, 0.13), 0, -6, k=0.06), bone((-0.2, 0, -0.28), c, 0.09, 0.07, k=0.05), ball(c, (0.098, 0.082, 0.088), k=0.04), [chain(l, [0.062, 0.048, 0.034], k=0.035) for l in limbs]], [pelt], 0.006)
    fur(body, 0.0095, 150000, 1, 1, 0.5)
    pale, dark = mat('#b59e78', 0.85, bump=0.5, bump_scale=90), mat('#2c1e14', 0.8, bump=0.4, bump_scale=90)
    face = sculpt([ball(c + Vector((0, -0.074, -0.002)), (0.064, 0.04, 0.06), 0, k=0.02), ball(c + Vector((0, -0.108, -0.022)), (0.03, 0.022, 0.02), 0, k=0.02),
                   ball(c + Vector((-0.037, -0.1, 0.008)), (0.028, 0.017, 0.014), 1, 24, k=0.008), ball(c + Vector((0.037, -0.1, 0.008)), (0.028, 0.017, 0.014), 1, -24, k=0.008)], [pale, dark], 0.0028)
    fur(face, 0.0008, 26000, 1, 2, 0.2, width=0.6)
    for s in (-1, 1):
        eye(c + Vector((s * 0.027, -0.118, 0.012)), 0.0095, '#2a160a', (s * 0.2, -1, 0), 1, 0.7)
    sphere(0.0165, c + Vector((0, -0.132, -0.014)), mat('#0e0a08', 0.25, coat=0.7), (1.15, 0.7, 0.8), detail=24)
    tube([c + Vector((x, -0.129 + abs(x) * 0.42, -0.036 + abs(x) * 0.32)) for x in (-0.036, -0.018, 0, 0.018, 0.036)], 0.0022, dark, curved=True)
    claw = mat('#cbbb98', 0.35, coat=0.4)
    for l in limbs:
        x, y, z = l[2]
        for a in (-0.02, 0, 0.02):
            tube([(x + a, y - 0.01, z), (x + a, -0.045, z + 0.035), (x + a, -0.03, z + 0.085), (x + a, 0.02, z + 0.088)], 0.0075, claw, radii=[1.1, 1, 0.8, 0.3], curved=True)
    return [o for o in bpy.data.objects if o not in before]


def art():
    world_gradient([(-1, '#0a140c'), (0, '#2c4a2c'), (0.3, '#6a8a4a'), (0.7, '#d9e0a0'), (1, '#f0f0c4')], 0.55)
    bark = mat('#5a4228', 0.9, second='#33431c', scale=6, bump=0.9, bump_scale=22)
    # Lianas trenzadas
    for k in range(3):
        tube([(x * 0.12, 0.022 * math.cos(x * 0.55 + k * TAU / 3), 0.055 + 0.022 * math.sin(x * 0.55 + k * TAU / 3) + 0.0016 * x * x * 0.35 - 0.003 * x) for x in range(-30, 31)], 0.026, bark, curved=True)
    group(sloth(), (0.22, 0, 0.0), (0, 2, 0), 1.0)
    greens = [mat(c, 0.35, vary=0.3, scale=3, coat=0.5, sss=0.08) for c in ('#2f5a1e', '#477a26', '#1f4218', '#6a9430')]
    for i in range(150):
        far = random.random() ** 0.5
        x, y, z = random.uniform(-4.5, 4.5), 1.4 + far * 5, random.uniform(-2.6, 2.6)
        leaf((x, y, z), random.uniform(0.6, 1.5), random.uniform(0.2, 0.5), random.choice(greens), (random.uniform(-40, 40), random.uniform(-20, 80), random.random() * 360), random.uniform(0.1, 0.7), 0.25, 8)
    for x, z, a in ((-1.25, -0.9, 60), (1.35, -0.85, 120), (1.5, 0.62, 215), (-1.4, 0.75, -30)):
        for k in range(4):
            leaf((x, -0.75 + k * 0.03, z), random.uniform(0.4, 0.6), 0.16, random.choice(greens), (70, -a - k * 22, 0), 0.25, 0.2, 8)
    for i in range(10):
        x, y = random.uniform(-3, 3), random.uniform(1, 4)
        tube([(x + 0.12 * math.sin(k * 0.7 + i), y, 3 - k * 0.6) for k in range(11)], 0.02 + random.random() * 0.03, bark, curved=True)
    for i in range(16):
        x = random.uniform(-1.6, 1.8)
        leaf((x, random.uniform(-0.03, 0.04), 0.07), random.uniform(0.07, 0.13), 0.06, random.choice(greens), (random.uniform(-40, 40), random.uniform(-60, 40), random.random() * 360), 0.4, 0.25, 6)
    bokeh(40, ((-5, 5), (6, 9), (-1, 4)), ('#f4f4b0', '#fff4c8', '#d0e88a'), 2.6, 0.12)
    area((-1.8, -2.2, 1.5), (0, 0, -0.2), 130, 0.8, '#fff0cc')
    area((1.5, 1.4, 1.8), (0.1, 0, -0.1), 95, 0.8, '#fff2a8')
    area((1.4, -1.8, -0.9), (0.1, 0, -0.2), 13, 1.2, '#a8d8b0')
    camera((-0.05, -2.35, -0.2), (0.18, 0, -0.12), 57, (-0.1, -0.14, -0.27), 2.2, shift=(-0.13, 0))
    portada('liana', 0.5)


if __name__ == '__main__':
    run(art=art)
