import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from vivo import *
from kit import _object


def pumpkin(radius, at, turn, face=None, tone='#e0701a'):
    n, rows = 180, 60
    def shell(r0, flip):
        verts = []
        for i in range(rows + 1):
            v = math.pi * i / rows
            for j in range(n):
                a = TAU * j / n
                rib = abs(math.cos(a * 6)) ** 0.7
                dip = 0.16 * math.exp(-(v / 0.35) ** 2) + 0.12 * math.exp(-((math.pi - v) / 0.35) ** 2)
                r = r0 * (0.9 + 0.1 * rib)
                verts.append((r * math.sin(v) * math.cos(a), r * math.sin(v) * math.sin(a), r0 * (0.82 * math.cos(v)) * (1 - dip)))
        faces = [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(rows) for j in range(n)]
        return verts, [f[::-1] for f in faces] if flip else faces
    outer, faces = shell(radius, False)
    inner, back = shell(radius * 0.86, True)
    mesh = bpy.data.meshes.new('calabaza')
    mesh.from_pydata(outer + (inner if face else []), [], faces + ([tuple(k + len(outer) for k in f) for f in back] if face else []))
    skin = mat(tone, 0.32, second='#b0450c', scale=3, bump=0.25, bump_scale=18, coat=0.5, sss=0.06)
    flesh = mat('#f0b040', 0.6, sss=0.3)
    body = _object('calabaza', mesh, (0, 0, 0), None, True)
    mesh.materials.append(skin)
    mesh.materials.append(flesh)
    mesh.polygons.foreach_set('material_index', [0] * len(faces) + ([1] * len(back) if face else []))
    pieces = [body]
    if face:
        cutters = [prism([(x * radius, z * radius) for x, z in shape], radius * 1.2, (0, -radius * 0.9, 0), flesh, 0, (90, 0, 0)) for shape in face]
        for cutter in cutters:
            hole = body.modifiers.new('hueco', 'BOOLEAN')
            hole.object, hole.operation, hole.solver = cutter, 'DIFFERENCE', 'EXACT'
            cutter.hide_render = True
        pieces += cutters
    stem = mat('#4a4a20', 0.8, vary=0.4, scale=8, bump=0.6)
    pieces.append(tube([(0, 0, radius * 0.62), (radius * 0.03, 0, radius * 0.85), (radius * 0.16, radius * 0.05, radius * 1.05)], radius * 0.085, stem, radii=[1.5, 0.9, 1.15], curved=True))
    group(pieces, (at[0], at[1], at[2] + radius * 0.74), turn)
    if face:
        lamp((at[0], at[1], at[2] + radius * 0.5), 34 * radius ** 2, '#ffb347', radius * 0.1)


MOUTH = [(-0.62, 0.0), (-0.45, -0.12), (-0.36, -0.04), (-0.24, -0.2), (-0.12, -0.1), (0, -0.22), (0.12, -0.1), (0.24, -0.2), (0.36, -0.04), (0.45, -0.12), (0.62, 0.0),
         (0.5, -0.3), (0.32, -0.42), (0.22, -0.32), (0.1, -0.48), (-0.05, -0.36), (-0.2, -0.46), (-0.32, -0.34), (-0.5, -0.3)]
EVIL = [[(-0.55, 0.42), (-0.14, 0.14), (-0.42, 0.1)], [(0.55, 0.42), (0.42, 0.1), (0.14, 0.14)], [(-0.07, 0.02), (0.07, 0.02), (0, 0.13)], MOUTH]
CALM = [[(-0.46, 0.3), (-0.18, 0.3), (-0.2, 0.08), (-0.42, 0.1)], [(0.46, 0.3), (0.42, 0.1), (0.2, 0.08), (0.18, 0.3)], [(-0.5, -0.08), (-0.2, -0.2), (0.2, -0.2), (0.5, -0.08), (0.3, -0.34), (0.08, -0.38), (0.06, -0.28), (-0.06, -0.28), (-0.08, -0.38), (-0.3, -0.34)]]


def art():
    world_gradient([(-1, '#05070c'), (0, '#24344c'), (0.25, '#16233a'), (1, '#060a14')], 0.55)
    soil = mat('#16120e', 0.9, second='#2a2118', scale=4, bump=0.9, bump_scale=20)
    terrain((40, 40), soil, at=(0, 12, 0), scale=0.4, steps=220, shape=lambda x, y, n: n * 0.16 + max(0, y + 6) * 0.03 - 0.03)
    pumpkin(0.95, (0.2, 0, 0), (0, -4, 10), EVIL)
    pumpkin(0.55, (-1.35, -0.25, 0), (6, 0, -14), CALM)
    pumpkin(0.5, (1.6, -0.35, 0), (0, 8, 26), CALM, '#d0601a')
    pumpkin(0.62, (1.9, 1.5, 0.1), (0, 0, 40), None, '#d0601a')
    pumpkin(0.45, (-1.0, 1.8, 0.12), (4, 12, 0), EVIL)
    # Hojas secas, vallas y árboles pelados
    leaves = [mat(c, 0.8, vary=0.3) for c in ('#6a3412', '#8a4a16', '#4a2a12')]
    for i in range(420):
        leaf((random.uniform(-4, 4), random.uniform(-2.2, 4), 0.05), random.uniform(0.08, 0.16), 0.07, random.choice(leaves), (random.uniform(-25, 25), random.uniform(-25, 25), random.random() * 360), random.uniform(-0.3, 0.5), 0.3, 4)
    bark = mat('#0c0c10', 0.95, bump=0.6)
    def branch(at, way, length, radius, depth):
        end = at + way * length
        tube([at, at + way * length * 0.5 + Vector((random.uniform(-1, 1), 0, random.uniform(-1, 1))) * length * 0.08, end], radius, bark, radii=[1, 0.85, 0.65])
        if depth:
            for _ in range(3 if depth > 1 else 2):
                turn = Vector((random.uniform(-1, 1), random.uniform(-0.5, 0.5), random.uniform(-0.2, 0.7)))
                branch(end, (way + turn * 0.75).normalized(), length * random.uniform(0.6, 0.8), radius * 0.62, depth - 1)
    for x, y, s in ((-4.2, 6, 1.7), (3.9, 7, 1.9), (-7, 11, 2), (7.6, 11, 2), (0.8, 13, 2)):
        branch(Vector((x, y, 0)), Vector((random.uniform(-0.1, 0.1), 0, 1)), s, 0.17 * s / 1.7, 4)
    for i in range(-9, 10):
        box((0.12, 0.05, 1.15), (i * 0.62, 4.6, 0.7), bark, 0.01, (0, random.uniform(-7, 7), 0))
    box((13, 0.05, 0.09), (0, 4.63, 0.8), bark, 0.01)
    sphere(2.4, (-7.5, 40, 13), mat('#dfe6f0', glow=1.5, vary=0.35, scale=0.5), detail=64)
    area((-6, 9, 8), (0, 0, 0.6), 900, 2.5, '#8fb2ee')
    area((-3.5, -4, 3.5), (0.2, 0, 0.6), 420, 2, '#9db8ec')
    camera((-0.3, -5.6, 1.15), (0.15, 0, 0.98), 42, (0.2, -0.8, 0.8), 1.6, shift=(-0.12, 0.02))
    smoke((-2, 3.4, 0.7), 3.4, '#5a78a4', 0.35, 2, 0.7, 0.6, (1.6, 0.4))
    smoke((2.2, 5.6, 1.0), 4.2, '#5a78a4', 0.35, 5, 0.6, 0.6, (1.6, 0.4))
    portada('noche-de-calabazas', 0.45)


if __name__ == '__main__':
    run(art=art)
