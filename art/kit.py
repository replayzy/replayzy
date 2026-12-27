"""Taller de imágenes 3D de Replayzy: modela con Python y dibuja con Blender (Cycles).

    python art/games/<slug>.py [nombre ...]     (necesita `pip install bpy pillow numpy`)

Cada juego tiene su guion en `art/games/`. Se trabaja en metros, con Z hacia arriba.
"""
import fcntl
import math
import os
import random
import sys
from pathlib import Path

import bpy
import bmesh  # solo existe después de cargar bpy
from mathutils import Vector, noise
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DRAFT = os.environ.get('DRAFT') == '1'
TAU = math.tau


# ---------------------------------------------------------------- escena

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
    scene.world = bpy.data.worlds.new('mundo')
    scene.world.use_nodes = True
    world('#0b0c0e', 1)
    return scene


def rgb(value):
    """Color '#rrggbb' en el espacio lineal que usa Blender."""
    value = value.lstrip('#')
    parts = [int(value[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts)


def world(color, strength=1.0):
    """Luz ambiente de un solo color."""
    node = bpy.context.scene.world.node_tree.nodes.get('Background')
    node.inputs['Color'].default_value = (*rgb(color), 1)
    node.inputs['Strength'].default_value = strength


def world_gradient(stops, strength=1.0):
    """Cielo en degradado: [(altura de -1 a 1, color), ...]."""
    tree = bpy.context.scene.world.node_tree
    nodes, links = tree.nodes, tree.links
    coord, split = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ')
    remap, ramp = nodes.new('ShaderNodeMapRange'), nodes.new('ShaderNodeValToRGB')
    remap.inputs['From Min'].default_value = -1
    links.new(coord.outputs['Generated'], split.inputs[0])
    links.new(split.outputs['Z'], remap.inputs['Value'])
    links.new(remap.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], nodes['Background'].inputs['Color'])
    _ramp(ramp, [((z + 1) / 2, color) for z, color in stops])
    nodes['Background'].inputs['Strength'].default_value = strength


def _ramp(node, stops):
    elements = node.color_ramp.elements
    while len(elements) > 1:
        elements.remove(elements[-1])
    for i, (position, color) in enumerate(stops):
        element = elements[0] if i == 0 else elements.new(position)
        element.position = position
        element.color = (*rgb(color), 1)


def fog(density=0.01, color='#8fa0b0', size=400, height=60, z=0):
    """Niebla o polvo en el aire. Encarece el dibujo: úsala solo en portadas."""
    obj = box((size, size, height), (0, 0, z + height / 2), None, bevel=0)
    material = bpy.data.materials.new('niebla')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    out, volume = nodes.new('ShaderNodeOutputMaterial'), nodes.new('ShaderNodeVolumePrincipled')
    volume.inputs['Color'].default_value = (*rgb(color), 1)
    volume.inputs['Density'].default_value = density
    volume.inputs['Anisotropy'].default_value = 0.4
    links.new(volume.outputs[0], out.inputs['Volume'])
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


# ---------------------------------------------------------------- materiales

def mat(color, rough=0.5, metal=0.0, *, vary=0.0, scale=4.0, bump=0.0, bump_scale=None, coat=0.0, glow=0.0,
        glass=0.0, ior=1.45, sss=0.0, second=None, sheen=0.0, alpha=1.0):
    """Material físico.

    vary: manchas de tono (0-1) o mezcla con `second`. bump: relieve. coat: barniz.
    glow: intensidad de luz propia. glass: transparencia de vidrio. sss: luz que entra (cera, piel, fruta).
    """
    material = bpy.data.materials.new('mat')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    put = lambda name, value: setattr(shader.inputs[name], 'default_value', value)
    base = (*rgb(color), 1)
    put('Base Color', base)
    put('Roughness', rough)
    put('Metallic', metal)
    put('Coat Weight', coat)
    put('Coat Roughness', 0.08)
    put('Transmission Weight', glass)
    put('IOR', ior)
    put('Subsurface Weight', sss)
    put('Subsurface Radius', (0.2, 0.08, 0.04))
    put('Sheen Weight', sheen)
    put('Alpha', alpha)
    if glow:
        put('Emission Color', base)
        put('Emission Strength', glow)
    if vary or bump or second:
        coord = nodes.new('ShaderNodeTexCoord')
        def grain(size, detail=6):
            texture = nodes.new('ShaderNodeTexNoise')
            texture.inputs['Scale'].default_value = size
            texture.inputs['Detail'].default_value = detail
            links.new(coord.outputs['Object'], texture.inputs['Vector'])
            return texture
        if vary or second:
            texture, ramp, mix = grain(scale), nodes.new('ShaderNodeValToRGB'), nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.38, 0.62
            links.new(texture.outputs['Fac'], ramp.inputs[0])
            links.new(ramp.outputs[0], mix.inputs[0])
            dark = (*rgb(second), 1) if second else (*(c * (1 - vary) for c in base[:3]), 1)
            mix.inputs[6].default_value, mix.inputs[7].default_value = base, dark
            links.new(mix.outputs[2], shader.inputs['Base Color'])
            if glow:
                links.new(mix.outputs[2], shader.inputs['Emission Color'])
        if bump:
            texture, node = grain(bump_scale or scale * 6, 8), nodes.new('ShaderNodeBump')
            node.inputs['Strength'].default_value = bump
            node.inputs['Distance'].default_value = 0.05
            links.new(texture.outputs['Fac'], node.inputs['Height'])
            links.new(node.outputs[0], shader.inputs['Normal'])
    return material


def wood(light='#9a6a3f', dark='#4e2f1a', scale=1.0, rough=0.45, coat=0.2, axis='X'):
    """Madera con la veta a lo largo de `axis`."""
    material = mat(light, rough, coat=coat)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    coord, stretch = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeMapping')
    texture, ramp, relief = nodes.new('ShaderNodeTexNoise'), nodes.new('ShaderNodeValToRGB'), nodes.new('ShaderNodeBump')
    stretch.inputs['Scale'].default_value = {'X': (0.6, 9, 9), 'Y': (9, 0.6, 9), 'Z': (9, 9, 0.6)}[axis]
    texture.inputs['Scale'].default_value = 2.2 * scale
    texture.inputs['Detail'].default_value = 10
    texture.inputs['Distortion'].default_value = 0.6
    _ramp(ramp, [(0.32, dark), (0.52, light), (0.72, dark)])
    relief.inputs['Strength'].default_value = 0.15
    links.new(coord.outputs['Object'], stretch.inputs[0])
    links.new(stretch.outputs[0], texture.inputs['Vector'])
    links.new(texture.outputs['Fac'], ramp.inputs[0])
    links.new(texture.outputs['Fac'], relief.inputs['Height'])
    links.new(ramp.outputs[0], nodes['Principled BSDF'].inputs['Base Color'])
    links.new(relief.outputs[0], nodes['Principled BSDF'].inputs['Normal'])
    return material


# ---------------------------------------------------------------- piezas

def _object(name, mesh, at=(0, 0, 0), material=None, smooth=False, turn=(0, 0, 0)):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = [math.radians(angle) for angle in turn]
    if material:
        mesh.materials.append(material)
    if smooth:
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    return obj


def bevel(obj, width, segments=3):
    modifier = obj.modifiers.new('bisel', 'BEVEL')
    modifier.width, modifier.segments, modifier.limit_method = width, segments, 'ANGLE'
    return obj


def subdivide(obj, levels=2):
    modifier = obj.modifiers.new('suave', 'SUBSURF')
    modifier.levels = modifier.render_levels = levels
    obj.data.polygons.foreach_set('use_smooth', [True] * len(obj.data.polygons))
    return obj


def box(size, at=(0, 0, 0), material=None, bevel=0.02, turn=(0, 0, 0)):
    work = bmesh.new()
    bmesh.ops.create_cube(work, size=1)
    bmesh.ops.scale(work, vec=size, verts=work.verts)
    return _finish(work, 'caja', at, material, turn, bevel)


def _finish(work, name, at, material, turn, width=0, smooth=False):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(work, faces=work.faces)
    work.to_mesh(mesh)
    work.free()
    obj = _object(name, mesh, at, material, smooth, turn)
    return globals()['bevel'](obj, width) if width else obj


def sphere(radius, at=(0, 0, 0), material=None, stretch=(1, 1, 1), turn=(0, 0, 0), detail=48):
    work = bmesh.new()
    bmesh.ops.create_uvsphere(work, u_segments=detail, v_segments=detail // 2, radius=radius)
    bmesh.ops.scale(work, vec=stretch, verts=work.verts)
    return _finish(work, 'esfera', at, material, turn, smooth=True)


def cylinder(radius, height, at=(0, 0, 0), material=None, top=None, turn=(0, 0, 0), bevel=0.01, sides=64):
    """Cilindro, o cono truncado si se da el radio `top`. Con pocos `sides`, un prisma regular."""
    work = bmesh.new()
    bmesh.ops.create_cone(work, cap_ends=True, segments=sides, radius1=radius, radius2=radius if top is None else top, depth=height)
    obj = _finish(work, 'cilindro', at, material, turn, bevel)
    if sides > 24:
        smooth_by_angle(obj)
    return obj


def smooth_by_angle(obj, angle=40):
    mesh = obj.data
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    mesh.set_sharp_from_angle(angle=math.radians(angle))
    return obj


def torus(radius, thickness, at=(0, 0, 0), material=None, turn=(0, 0, 0), arc=360):
    steps = max(8, int(arc / 5))
    points = [(radius * math.cos(math.radians(arc) * i / steps), radius * math.sin(math.radians(arc) * i / steps), 0) for i in range(steps + (arc < 360))]
    return tube(points, thickness, material, at=at, turn=turn, closed=arc >= 360)


def tube(points, radius, material=None, at=(0, 0, 0), turn=(0, 0, 0), closed=False, radii=None, curved=False):
    """Tubo que pasa por unos puntos. `radii`: grosor relativo en cada uno. `curved`: lo suaviza."""
    curve = bpy.data.curves.new('tubo', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = '3D', radius, 6, True
    spline = curve.splines.new('NURBS' if curved else 'POLY')
    spline.points.add(len(points) - 1)
    for i, point in enumerate(points):
        spline.points[i].co = (*point, 1)
        spline.points[i].radius = radii[i] if radii else 1
    spline.use_cyclic_u = closed
    if curved:
        spline.order_u, spline.use_endpoint_u = min(4, len(points)), True
    spline.use_smooth = True
    return _object('tubo', curve, at, material, turn=turn)


def prism(outline, depth, at=(0, 0, 0), material=None, bevel=0.02, turn=(0, 0, 0)):
    """Silueta plana [(x, y), ...] con grosor hacia Z. Para una silueta de pie, `turn=(90, 0, 0)`."""
    work = bmesh.new()
    low = [work.verts.new((x, y, -depth / 2)) for x, y in outline]
    high = [work.verts.new((x, y, depth / 2)) for x, y in outline]
    work.faces.new(low[::-1])
    work.faces.new(high)
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        work.faces.new((low[i], low[j], high[j], high[i]))
    return _finish(work, 'prisma', at, material, turn, bevel)


def loft(sections, material=None, at=(0, 0, 0), turn=(0, 0, 0), smooth=2, caps=True):
    """Piel que une secciones con el mismo número de puntos 3D: cascos, carrocerías, cuerpos."""
    work = bmesh.new()
    rings = [[work.verts.new(point) for point in section] for section in sections]
    for a, b in zip(rings, rings[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            work.faces.new((a[i], a[j], b[j], b[i]))
    if caps:
        work.faces.new(rings[0][::-1])
        work.faces.new(rings[-1])
    obj = _finish(work, 'piel', at, material, turn)
    return subdivide(obj, smooth) if smooth else obj


def lathe(profile, material=None, at=(0, 0, 0), turn=(0, 0, 0), steps=96, smooth=True):
    """Pieza de torno: perfil [(radio, altura), ...] girado alrededor de Z. Frascos, copas, fichas."""
    work = bmesh.new()
    rings = []
    for radius, z in profile:
        if radius < 1e-6:
            rings.append([work.verts.new((0, 0, z))])
        else:
            rings.append([work.verts.new((radius * math.cos(TAU * i / steps), radius * math.sin(TAU * i / steps), z)) for i in range(steps)])
    for a, b in zip(rings, rings[1:]):
        for i in range(steps):
            j = (i + 1) % steps
            corners = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            face = list(dict.fromkeys(corners))
            if len(face) > 2:
                work.faces.new(face)
    obj = _finish(work, 'torno', at, material, turn)
    return smooth_by_angle(obj, 35) if smooth else obj


def terrain(size, material=None, height=1.0, scale=0.1, at=(0, 0, 0), steps=160, shape=None, seed=0):
    """Suelo con relieve. `shape(x, y, ruido) -> z` permite abrir valles, ríos o carreteras."""
    work = bmesh.new()
    bmesh.ops.create_grid(work, x_segments=steps, y_segments=steps, size=0.5)
    for vert in work.verts:
        vert.co.x *= size[0]
        vert.co.y *= size[1]
        value = noise.fractal(Vector((vert.co.x * scale + seed, vert.co.y * scale, seed)), 1, 2, 6)
        vert.co.z = shape(vert.co.x, vert.co.y, value) if shape else value * height
    return _finish(work, 'terreno', at, material, (0, 0, 0), smooth=True)


def rock(radius, at=(0, 0, 0), material=None, stretch=(1, 1, 0.7), seed=None, rough=0.35):
    seed = random.random() * 99 if seed is None else seed
    work = bmesh.new()
    bmesh.ops.create_icosphere(work, subdivisions=4, radius=1)
    for vert in work.verts:
        way = vert.co.normalized()
        crease = noise.voronoi(way * 1.6 + Vector((seed,) * 3))[0][0]
        vert.co = way * radius * (0.75 + crease * rough + noise.noise(way * 5 + Vector((seed,) * 3)) * rough * 0.2)
        vert.co = Vector((vert.co.x * stretch[0], vert.co.y * stretch[1], vert.co.z * stretch[2]))
    return smooth_by_angle(_finish(work, 'roca', at, material, (0, 0, 0)), 30)


def text(value, size=1, at=(0, 0, 0), material=None, depth=0.02, turn=(90, 0, 0), font=None):
    curve = bpy.data.curves.new('texto', 'FONT')
    curve.body, curve.size, curve.extrude, curve.align_x, curve.align_y = value, size, depth, 'CENTER', 'CENTER'
    if font:
        curve.font = bpy.data.fonts.load(str(font))
    return _object('texto', curve, at, material, turn=turn)


def copy(obj, at, turn=None, scale=1):
    """Repite una pieza sin gastar memoria. Para bosques, ciudades y montones."""
    twin = obj.copy()
    bpy.context.collection.objects.link(twin)
    twin.location = at
    if turn is not None:
        twin.rotation_euler = [math.radians(angle) for angle in turn]
    twin.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    return twin


def group(objects, at=(0, 0, 0), turn=(0, 0, 0), scale=1):
    """Mueve, gira o escala varias piezas juntas."""
    root = bpy.data.objects.new('grupo', None)
    bpy.context.collection.objects.link(root)
    for obj in objects:
        if obj.parent is None:
            obj.parent = root
    root.location, root.scale = at, (scale,) * 3
    root.rotation_euler = [math.radians(angle) for angle in turn]
    return root


def clear(objects=None):
    for obj in list(objects if objects is not None else bpy.data.objects):
        bpy.data.objects.remove(obj)


# ---------------------------------------------------------------- luz y cámara

def _aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def _light(kind, at, target, power, color):
    data = bpy.data.lights.new('luz', kind)
    data.energy, data.color = power, rgb(color)
    obj = bpy.data.objects.new('luz', data)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    _aim(obj, target)
    return obj


def area(at, target=(0, 0, 0), power=500, size=2, color='#ffffff'):
    """Panel de luz suave, como en un estudio."""
    obj = _light('AREA', at, target, power, color)
    obj.data.size = size
    return obj


def sun(at, target=(0, 0, 0), power=3, color='#ffffff', softness=2):
    """Sol: solo cuenta la dirección. `softness` en grados."""
    obj = _light('SUN', at, target, power, color)
    obj.data.angle = math.radians(softness)
    return obj


def spot(at, target=(0, 0, 0), power=800, angle=40, color='#ffffff', softness=0.3, size=0.1):
    obj = _light('SPOT', at, target, power, color)
    obj.data.spot_size, obj.data.spot_blend, obj.data.shadow_soft_size = math.radians(angle), softness, size
    return obj


def lamp(at, power=50, color='#ffffff', size=0.05):
    obj = _light('POINT', at, (0, 0, -1), power, color)
    obj.data.shadow_soft_size = size
    return obj


def camera(at, target=(0, 0, 0), lens=50, focus=None, fstop=None, shift=(0, 0)):
    """Cámara de fotos. `focus`: punto enfocado; `fstop` bajo desenfoca el fondo."""
    data = bpy.data.cameras.new('camara')
    obj = bpy.data.objects.new('camara', data)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    _aim(obj, target)
    data.lens, data.clip_end, (data.shift_x, data.shift_y) = lens, 5000, shift
    if fstop:
        data.dof.use_dof = True
        data.dof.aperture_fstop = fstop
        data.dof.focus_distance = (Vector(focus or target) - obj.location).length
    bpy.context.scene.camera = obj
    return obj


def flat_camera(width, at=(0, -20, 0), target=(0, 0, 0)):
    """Cámara sin perspectiva para piezas sueltas: abarca `width` metros por el lado mayor."""
    obj = camera(at, target)
    obj.data.type, obj.data.ortho_scale = 'ORTHO', width
    if Vector(at).xy == Vector(target).xy:
        obj.rotation_euler = (0, 0, 0)
    return obj


# ---------------------------------------------------------------- salida

def shoot(path, width, height, samples=96, *, transparent=False, exposure=0.0, contrast='Medium High Contrast',
          quality=90, grade=None, trim=False):
    """Dibuja la escena en `path` (relativo a la raíz del proyecto), en WebP. `trim`: recorta lo vacío."""
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 50 if DRAFT else 100
    scene.cycles.samples = 16 if DRAFT else samples
    scene.render.film_transparent = transparent
    scene.view_settings.exposure = exposure
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = f'AgX - {contrast}' if contrast else 'None'
    target = ROOT / path
    if DRAFT:
        target = Path('/tmp/art') / Path(path).with_suffix('.png')
    target.parent.mkdir(parents=True, exist_ok=True)
    raw = Path(f'/tmp/shoot-{os.getpid()}.png')
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    scene.render.filepath = str(raw)
    with open('/tmp/replayzy-render.lock', 'w') as queue:  # dos dibujos a la vez se estorban
        fcntl.flock(queue, fcntl.LOCK_EX)
        bpy.ops.render.render(write_still=True)
    image = Image.open(raw)
    image.load()
    if trim:
        image = image.crop(image.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox())
    if grade:
        image = grade(image)
    if target.suffix == '.webp':
        image.save(target, quality=quality, method=6)
    else:
        image.save(target)
    raw.unlink()
    print(f'listo: {target}', flush=True)


def run(**jobs):
    """`run(art=..., coche=...)`: dibuja todo, o solo lo que se pida al llamar al guion."""
    wanted = sys.argv[1:] or list(jobs)
    for name in wanted:
        reset()
        jobs[name]()
