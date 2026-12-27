"""Cuerpos vivos, humo y acabado de cámara para las portadas."""
from kit import *
from kit import _object
import numpy as np
from PIL import Image, ImageFilter


# ---------------------------------------------------------------- escultura
# Cuerpos vivos (personas y animales): se suman volúmenes redondos que se funden entre sí y se saca una sola piel.

def bone(a, b, ra, rb, m=0, wide=1.0, k=0.03):
    """Hueso cónico de `a` a `b`. `wide`: aplastado (<1) o ensanchado (>1) a lo ancho (Y). `m`: material."""
    return ('bone', np.array(a, float), np.array(b, float), ra, rb, m, wide, k)


def ball(center, radii, m=0, tilt=0, k=0.03):
    """Elipsoide; `tilt` lo gira en el plano XZ, en grados."""
    return ('ball', np.array(center, float), np.array(radii, float), tilt, 0, m, 1.0, k)


def chain(points, radii, m=0, wide=1.0, k=0.03):
    return [bone(a, b, ra, rb, m, wide, k) for a, b, ra, rb in zip(points, points[1:], radii, radii[1:])]


def _field(part, x, y, z):
    kind, a, b, ra, rb, _, wide, _ = part
    if kind == 'ball':
        t = math.radians(ra)
        dx, dy, dz = x - a[0], y - a[1], z - a[2]
        u, w = dx * math.cos(t) + dz * math.sin(t), -dx * math.sin(t) + dz * math.cos(t)
        k0 = np.sqrt((u / b[0]) ** 2 + (dy / b[1]) ** 2 + (w / b[2]) ** 2)
        k1 = np.sqrt((u / b[0] ** 2) ** 2 + (dy / b[1] ** 2) ** 2 + (w / b[2] ** 2) ** 2) + 1e-9
        return k0 * (k0 - 1) / k1
    d = b - a
    px, py, pz = x - a[0], y - a[1], z - a[2]
    t = np.clip((px * d[0] + py * d[1] + pz * d[2]) / max(1e-9, d @ d), 0, 1)
    return np.sqrt((px - t * d[0]) ** 2 + ((py - t * d[1]) / wide) ** 2 + (pz - t * d[2]) ** 2) - (ra + (rb - ra) * t)


def _flat(parts):
    return [p for item in parts for p in (_flat(item) if isinstance(item, list) else [item])]


def sculpt(parts, materials, voxel=0.012, at=(0, 0, 0), turn=(0, 0, 0), smooth=2):
    parts = _flat(parts)
    low, high = np.full(3, 1e9), np.full(3, -1e9)
    for kind, a, b, ra, rb, _, wide, _ in parts:
        for point, r in ((a, max(b)),) if kind == 'ball' else ((a, ra), (b, rb)):
            reach = np.array([r, r * max(1, wide), r])
            low, high = np.minimum(low, point - reach), np.maximum(high, point + reach)
    low, high = low - voxel * 3, high + voxel * 3
    axes = [np.arange(low[i], high[i] + voxel, voxel, dtype=np.float32) for i in range(3)]
    x, y, z = np.meshgrid(*axes, indexing='ij', sparse=True)
    field = np.full([len(a) for a in axes], 9.0, np.float32)
    owner, nearest = np.zeros(field.shape, np.int8), np.full(field.shape, 9.0, np.float32)
    for part in parts:
        d, k = _field(part, x, y, z).astype(np.float32), part[7]
        closer = d < nearest
        owner[closer], nearest[closer] = part[5], d[closer]
        h = np.clip(0.5 + 0.5 * (field - d) / k, 0, 1)
        field = field + (d - field) * h - k * h * (1 - h)
    verts, faces, slots = _skin(field, owner, low, voxel)
    mesh = bpy.data.meshes.new('escultura')
    mesh.from_pydata(verts, [], faces)
    obj = _object('escultura', mesh, at, None, True, turn)
    for material in materials:
        mesh.materials.append(material)
    mesh.polygons.foreach_set('material_index', slots)
    if smooth:
        soft = obj.modifiers.new('alisado', 'SMOOTH')
        soft.factor, soft.iterations = 0.5, smooth
    return obj


def _skin(d, owner, origin, voxel):
    """Superficie d = 0 de una rejilla («surface nets»)."""
    n = np.array(d.shape) - 1
    total, count = np.zeros((*n, 3), np.float32), np.zeros(n, np.float32)
    corner = lambda i, j, k: d[i:i + n[0] or None, j:j + n[1] or None, k:k + n[2] or None][:n[0], :n[1], :n[2]]
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = tuple(v + (i == axis) for i, v in enumerate(a))
            da, db = corner(*a), corner(*b)
            cut = (da < 0) != (db < 0)
            t = np.where(cut, da / np.where(cut, da - db, 1), 0)
            for i in range(3):
                total[..., i] += np.where(cut, a[i] + (t if i == axis else 0), 0)
            count += cut
    cells = np.argwhere(count > 0)
    index = np.full(n, -1, np.int64)
    index[tuple(cells.T)] = np.arange(len(cells))
    verts = origin + (cells + total[tuple(cells.T)] / count[tuple(cells.T)][:, None]) * voxel
    faces, slots = [], []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        lower = [slice(None)] * 3
        upper = [slice(None)] * 3
        lower[axis], upper[axis] = slice(0, -1), slice(1, None)
        a, b = d[tuple(lower)] < 0, d[tuple(upper)] < 0
        edges = np.argwhere(a != b)
        edges = edges[(edges[:, u] > 0) & (edges[:, v] > 0) & (edges[:, u] < n[u]) & (edges[:, v] < n[v])]
        quad = []
        for du, dv in ((1, 1), (0, 1), (0, 0), (1, 0)):
            cell = edges.copy()
            cell[:, u] -= du
            cell[:, v] -= dv
            quad.append(index[tuple(cell.T)])
        quad = np.stack(quad, 1)
        flip = ~a[tuple(edges.T)]
        quad[flip] = quad[flip][:, ::-1]
        faces.append(quad)
        slots.append(owner[tuple(edges.T)])
    return verts.tolist(), np.concatenate(faces).tolist(), np.concatenate(slots).astype(np.int32)


# ---------------------------------------------------------------- ambiente

def film(bloom=0.35, warm='#ffd9a8', cool='#1b2740', tint=0.08, shade=0.35):
    """Acabado de cámara: halo en las luces, sombras frías, luces cálidas y esquinas más oscuras."""
    def grade(image):
        rgb8 = np.asarray(image.convert('RGB'), np.float32) / 255
        w, h = image.size
        glare = Image.fromarray((np.clip(rgb8 - 0.62, 0, 1) * 255).astype(np.uint8))
        soft = sum(np.asarray(glare.filter(ImageFilter.GaussianBlur(w * r)), np.float32) for r in (0.006, 0.02, 0.06)) / 255
        out = 1 - (1 - rgb8) * (1 - np.clip(soft * bloom * 1.6, 0, 1))
        light = out.mean(2, keepdims=True)
        tone = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
        out += ((tone(warm) - 0.8) * light + (tone(cool) - 0.15) * (1 - light) ** 2) * tint
        y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]
        out *= (1 - shade * np.clip((x ** 2 + y ** 2) / 2 - 0.12, 0, 1) ** 1.4)[..., None]
        out += np.random.default_rng(1).normal(0, 0.008, (h, w, 1))
        return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))
    return grade


def cards(quads, material, name='hojas'):
    """Una sola malla con miles de cuadritos sueltos: hojas, agujas, hierba."""
    verts = [v for quad in quads for v in quad]
    faces, i = [], 0
    for quad in quads:
        faces.append(tuple(range(i, i + len(quad))))
        i += len(quad)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    return obj


def join(objects):
    """Une varias piezas en una para repetirla con `copy`."""
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def fir(height, needles, bark, snow=None, seed=0, dense=1.0, lean=0.42, wide=1.0, white_share=0.8, fine=0.75):
    """Abeto: tronco y pisos de ramas caídas con sus ramillas de agujas."""
    dice = random.Random(seed)
    quads, white = [], []
    floors = int(24 * dense)
    for f in range(floors):
        k = f / (floors - 1)
        z = height * (0.1 + 0.88 * k)
        reach = height * wide * (0.21 * (1 - k) ** 0.8 + 0.022)
        count = int(6 + 6 * (1 - k))
        for b in range(count):
            a = TAU * (b + dice.random() * 0.8) / count + f * 1.3
            length = reach * dice.uniform(0.66, 1.14)
            high = height * dice.uniform(-0.5, 0.5) / floors
            way, side = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
            steps = max(6, int(11 * dense * (0.4 + 0.6 * (1 - k)) / fine))
            for s in range(steps):
                t = (s + 0.6) / steps
                drop = lean * length * t ** 1.4 - 0.1 * length * max(0, t - 0.7)
                root = way * length * t + Vector((0, 0, z + high - drop))
                size = (length * 0.3 + height * 0.012) * (1 - 0.62 * t) * dice.uniform(0.6, 1.3) * fine
                for hand in (-1, 1):
                    tip = root + way * size * 0.75 + side * hand * size + Vector((0, 0, -size * dice.uniform(0.15, 0.4)))
                    half = way * size * 0.22
                    quads.append((root - half, root + half, tip))
                    if snow and dice.random() < white_share:
                        up = Vector((0, 0, 0.022 * height * 0.3))
                        white.append((root - half * 0.9 + up, root + half * 0.9 + up, tip * 0.86 + root * 0.14 + up))
    parts = [cards(quads, needles), cylinder(height * 0.022, height * 0.97, (0, 0, height * 0.48), bark, top=height * 0.004, bevel=0, sides=8)]
    if snow:
        parts.append(cards(white, snow, 'nieve'))
    return join(parts)


def smoke(at, size, color, alpha=0.5, seed=0, scale=1.6, glow=1.0, stretch=(1, 1)):
    """Nube de polvo, espuma o niebla: una lámina que mira a la cámara, sin volúmenes. Se llama después de `camera`."""
    mesh = bpy.data.meshes.new('humo')
    w, h = stretch
    mesh.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)])
    obj = bpy.data.objects.new('humo', mesh)
    bpy.context.collection.objects.link(obj)
    obj.location, obj.scale = at, (size,) * 3
    obj.rotation_euler = bpy.context.scene.camera.rotation_euler
    material = bpy.data.materials.new('humo')
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    new = lambda kind, **values: _set(nodes.new(kind), values)
    coord, noise_, out = new('ShaderNodeTexCoord'), new('ShaderNodeTexNoise', Scale=scale, Detail=9, Roughness=0.62), new('ShaderNodeOutputMaterial')
    offset = new('ShaderNodeMapping')
    offset.inputs['Location'].default_value = (seed * 3.7, seed * 1.9, seed)
    flat = new('ShaderNodeMapping')
    flat.inputs['Scale'].default_value = (1 / w, 1 / h, 1)
    length = new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    fall = new('ShaderNodeMapRange')
    fall.interpolation_type = 'SMOOTHSTEP'
    for key, value in {'From Min': 1.0, 'From Max': 0.15, 'To Min': 0, 'To Max': 1}.items():
        fall.inputs[key].default_value = value
    lump = new('ShaderNodeMapRange')
    lump.interpolation_type = 'SMOOTHSTEP'
    lump.inputs['From Min'].default_value, lump.inputs['From Max'].default_value = 0.36, 0.68
    mul, mul2 = new('ShaderNodeMath'), new('ShaderNodeMath')
    mul.operation = mul2.operation = 'MULTIPLY'
    mul2.inputs[1].default_value = alpha
    clear_, emit, mix = new('ShaderNodeBsdfTransparent'), new('ShaderNodeEmission'), new('ShaderNodeMixShader')
    emit.inputs['Color'].default_value, emit.inputs['Strength'].default_value = (*rgb(color), 1), glow
    links.new(coord.outputs['Object'], offset.inputs[0])
    links.new(offset.outputs[0], noise_.inputs['Vector'])
    links.new(coord.outputs['Object'], flat.inputs[0])
    links.new(flat.outputs[0], length.inputs[0])
    links.new(length.outputs['Value'], fall.inputs['Value'])
    links.new(noise_.outputs['Fac'], lump.inputs['Value'])
    links.new(fall.outputs[0], mul.inputs[0])
    links.new(lump.outputs[0], mul.inputs[1])
    links.new(mul.outputs[0], mul2.inputs[0])
    links.new(mul2.outputs[0], mix.inputs[0])
    links.new(clear_.outputs[0], mix.inputs[1])
    links.new(emit.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs['Surface'])
    obj.data.materials.append(material)
    obj.visible_shadow = False
    bpy.context.scene.cycles.transparent_max_bounces = 64
    return obj


def _set(node, values):
    for key, value in values.items():
        node.inputs[key].default_value = value
    return node


def portada(slug, exposure=0.5, samples=72, grade=None):
    """Guarda la portada de un juego."""
    shoot(f'src/games/{slug}/cover.webp', 1280, 800, samples, exposure=exposure, grade=grade or film())


def capsule(radius, length, at=(0, 0, 0), material=None, turn=(0, 0, 0), lumps=0.0, seed=0.0):
    """Pieza alargada de puntas redondas, algo irregular si se pide."""
    work = bmesh.new()
    bmesh.ops.create_icosphere(work, subdivisions=5, radius=1)
    for vert in work.verts:
        way = vert.co.normalized()
        bump = 1 + lumps * noise.fractal(way * 3 + Vector((seed,) * 3), 1, 2, 5)
        half = length / 2 - radius
        squash = math.copysign(abs(way.x) ** 0.75, way.x)
        vert.co = Vector((squash * radius * bump + half * max(-1, min(1, way.x * 2.2)), way.y * radius * bump, way.z * radius * bump))
    from kit import _finish
    return _finish(work, 'capsula', at, material, turn, smooth=True)


def fur(obj, length=0.02, count=50000, material=1, seed=0, rough=0.3, children=0, width=1.0):
    """Pelo corto sobre una escultura. `material`: ranura (desde 1) cuyo color toma el pelo."""
    system = obj.modifiers.new('pelo', 'PARTICLE_SYSTEM').particle_system
    system.seed = seed
    hair = system.settings
    hair.type, hair.count, hair.hair_length, hair.hair_step = 'HAIR', count, length, 3
    hair.material = material
    hair.brownian_factor = 0.0
    hair.normal_factor = 0.01
    hair.factor_random = 0.012 * rough
    hair.length_random = 0.5
    hair.display_step = hair.render_step = 3
    hair.root_radius, hair.tip_radius = 0.9 * width, 0.15 * width
    hair.radius_scale = 0.0016 * (length / 0.02) ** 0.5
    if children:
        hair.child_type, hair.rendered_child_count, hair.child_radius = 'INTERPOLATED', children, length
    return obj


def eye(at, radius, iris, look, slit=1.0, pupil=0.62):
    """Ojo brillante: globo del color del iris y pupila saliente hacia `look`."""
    way = Vector(look).normalized()
    ball_ = sphere(radius, at, mat(iris, 0.06, coat=1), detail=32)
    turn = [math.degrees(a) for a in way.to_track_quat('X', 'Z').to_euler()]
    hole = sphere(radius * pupil, Vector(at) + way * radius * (1.04 - pupil * 0.55), mat('#050505', 0.03, coat=1), (0.55, slit, 1), turn, 32)
    return [ball_, hole]


def leaf(at, length, width, material, turn=(0, 0, 0), bend=0.35, fold=0.25, steps=9):
    """Hoja con nervio: malla curvada."""
    verts, faces = [], []
    for i in range(steps + 1):
        t = i / steps
        half = width / 2 * math.sin(math.pi * min(1, t * 0.96 + 0.03)) ** 0.8
        for side in (-1, 0, 1):
            verts.append((t * length, side * half, abs(side) * half * fold - bend * length * t * t))
    for i in range(steps):
        for s in (0, 1):
            a = i * 3 + s
            faces.append((a, a + 1, a + 4, a + 3))
    mesh = bpy.data.meshes.new('hoja')
    mesh.from_pydata(verts, [], faces)
    obj = _object('hoja', mesh, at, material, True, turn)
    return subdivide(obj, 1) or obj


def bokeh(count, spread, colors, glow=14, size=0.1):
    """Luces lejanas; `spread`: ((x0, x1), (y0, y1), (z0, z1))."""
    paints = [mat(c, glow=glow) for c in colors]
    for _ in range(count):
        sphere(size * random.uniform(0.6, 1.3), [random.uniform(*s) for s in spread], random.choice(paints), detail=12)
