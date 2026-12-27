import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *


def mosquito():
    before = set(bpy.data.objects)
    dark = mat('#6a4226', 0.4, second='#2a170d', scale=12, coat=0.5, bump=0.4, bump_scale=60)
    pale, blood = mat('#c9bfa8', 0.6), mat('#a81410', 0.12, coat=1, sss=0.4)
    parts = [ball((0, 0, 0.34), (0.105, 0.08, 0.085), 0, -10, k=0.02), bone((0.09, 0, 0.32), (0.125, 0, 0.3), 0.03, 0.028, 0, k=0.02), ball((0.155, 0, 0.285), (0.042, 0.04, 0.04), 0, k=0.012)]
    for i in range(7):
        t = i / 6
        parts.append(ball((-0.11 - i * 0.062, 0, 0.32 - t * t * 0.09), (0.042, 0.066 * (1 - 0.4 * abs(t - 0.45)), 0.07 * (1 - 0.4 * abs(t - 0.45))), 2 if 1 <= i <= 4 else 0, 10 + t * 14, k=0.012))
        parts.append(ball((-0.14 - i * 0.062, 0, 0.317 - t * t * 0.1), (0.008, 0.06 * (1 - 0.4 * abs(t - 0.45)), 0.064 * (1 - 0.4 * abs(t - 0.45))), 1, k=0.004))
    body = sculpt(parts, [dark, pale, blood], 0.0045)
    fur(body, 0.006, 5000, 1, 2, 0.6, width=0.6)
    for s in (-1, 1):
        sphere(0.031, (0.168, s * 0.025, 0.29), mat('#3a0e0c', 0.15, 0.2, coat=1, bump=0.8, bump_scale=180), (0.9, 0.8, 1.05), detail=40)
        # Antenas plumosas
        points = [(0.19, s * 0.012, 0.305), (0.25, s * 0.05, 0.325), (0.33, s * 0.09, 0.31)]
        tube(points, 0.0022, dark, curved=True)
        for i in range(16):
            t = i / 15
            base = Vector(points[0]).lerp(Vector(points[2]), t) + Vector((0, 0, 0.014 * math.sin(math.pi * t)))
            for a in range(5):
                b = TAU * a / 5 + i
                tip = base + Vector((0.012, math.cos(b) * 0.026 * (1 - t * 0.6), math.sin(b) * 0.026 * (1 - t * 0.6)))
                tube([base, tip], 0.0006, dark)
        # Patas de tres tramos, con anillos claros
        for hip, knee, ankle, toe in (((0.05, 0.05, 0.28), (0.2, 0.24, 0.44), (0.3, 0.34, 0.06), (0.42, 0.4, 0.006)),
                                      ((0.0, 0.06, 0.27), (-0.02, 0.32, 0.5), (-0.02, 0.5, 0.06), (0.04, 0.62, 0.006)),
                                      ((-0.05, 0.05, 0.28), (-0.26, 0.24, 0.55), (-0.46, 0.38, 0.3), (-0.72, 0.42, 0.52))):
            leg = [Vector((p[0], p[1] * s, p[2])) for p in (hip, knee, ankle, toe)]
            tube(leg, 0.006, dark, radii=[1.4, 1, 0.75, 0.4])
            for a, b in zip(leg, leg[1:]):
                for t in (0.05, 0.5, 0.95):
                    q = a.lerp(b, t)
                    tube([q, q + (b - a).normalized() * 0.022], 0.0064, pale)
        # Alas con nervios
        wing = mat('#cfc8b4', 0.12, coat=1, alpha=0.22)
        outline = [(0, 0), (0.12, 0.045), (0.3, 0.075), (0.46, 0.06), (0.52, 0.02), (0.46, -0.03), (0.28, -0.05), (0.1, -0.025)]
        pieces = [prism(outline, 0.0008, (0, 0, 0), wing, 0)]
        vein = mat('#3a2a1c', 0.6)
        pieces.append(tube([(x, y, 0.001) for x, y in outline], 0.0018, vein, closed=True))
        for y0, y1 in ((0.01, 0.055), (0.004, 0.035), (0, 0.012), (-0.004, -0.015)):
            pieces.append(tube([(0.02, y0, 0.001), (0.25, (y0 + y1) / 2 + 0.01, 0.001), (0.48, y1, 0.001)], 0.0011, vein, curved=True))
        group(pieces, (-0.02, s * 0.045, 0.41), (s * 30, 24, 180 - s * 34), 1.0)
    tube([(0.185, 0, 0.27), (0.27, 0, 0.12), (0.31, 0, 0.012)], 0.0062, dark, radii=[1.3, 0.9, 0.5])
    return [o for o in bpy.data.objects if o not in before]


def art():
    world('#8f8a80', 0.4)
    paper, ink = mat('#c9c0aa', 0.9, vary=0.12, scale=2, bump=0.2, bump_scale=30), mat('#1c1a18', 0.9)
    page = []
    page.append(box((6, 7, 0.004), (0, 0, 0), paper, 0))
    font_line = lambda x, y, w, h: page.append(box((w, h, 0.0012), (x + w / 2, y, 0.0026), ink, 0))
    page.append(text('EL ZUMBIDO', 0.62, (0, 1.75, 0.003), ink, 0.0006, (0, 0, 0)))
    page.append(text('NOCHE SIN DORMIR EN TODA LA CIUDAD', 0.17, (0, 1.42, 0.003), ink, 0.0006, (0, 0, 0)))
    for col in range(5):
        for row in range(64):
            x, y = -2.7 + col * 1.1, 1.2 - row * 0.062
            if col in (3,) and 10 < row < 34:
                continue
            while x < -2.7 + col * 1.1 + 0.92:
                w = random.uniform(0.04, 0.15)
                w = min(w, -2.7 + col * 1.1 + 0.98 - x)
                font_line(x, y, w, 0.02)
                x += w + 0.022
    page.append(box((0.98, 1.4, 0.0012), (-2.7 + 3.3 + 0.49, -0.15, 0.0026), mat('#4a4640', 0.9, second='#8a8374', scale=4), 0))
    group(page, (0.3, 0.6, 0), (0, 0, 14))
    group(mosquito(), (0.06, 0, 0.004), (0, 0, 205), 1.25)
    # Vaso y lámpara de mesilla, muy desenfocados
    lathe([(0.45, 0), (0.5, 1.3), (0.47, 1.3), (0.43, 0.05), (0, 0.05)], mat('#e8f0f0', 0.02, coat=1, alpha=0.25), (-1.4, 3.6, 0))
    area((-1.9, 1.5, 2.1), (0, 0, 0.2), 95, 0.35, '#ffd596')
    area((1.8, 1.6, 1.2), (0, 0, 0.35), 40, 0.6, '#ffbd7a')
    area((1.4, -2.2, 1.3), (0, 0, 0.3), 48, 1.0, '#d8e2ff')
    bokeh(12, ((-4, 4), (5, 7), (0.6, 3)), ('#ffc070', '#ff9a4a'), 4, 0.12)
    box((14, 0.1, 8), (0, 8, 3), mat('#2a201a', 0.9), 0)
    camera((-0.1, -2.6, 0.95), (0.16, 0, 0.29), 47, (0.0, -0.1, 0.35), 2.6, shift=(-0.13, 0.01))
    portada('mosquito', 0.45)


if __name__ == '__main__':
    run(art=art)
