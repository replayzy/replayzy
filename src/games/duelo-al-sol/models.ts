import { BufferAttribute, Color, LatheGeometry, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { clamp, lerp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendMax, blendMin, blendTone, block, cable, cut, dome, fbm, Heaven, noise, orb, piece, print, Prop, ring, rod, sculpt, slab, stone, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone } from '@/game-kit/studio';
import { boulders, butte, foliage, saguaro, tuft } from '@/game-kit/studio/nature';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
export const PLACES = ['Pueblo Merengue', 'Cañón Canela', 'Mina de Azúcar', 'Pueblo Fantasma'] as const;
/** Mediodía de polvo, atardecer en el cañón, mañana fría en la mina y noche con farolillos. */
export const MOODS: readonly Mood[] = [
  { sky: '#c9bda6', above: '#a8c0d8', below: '#a87c50', sun: '#ffdcae', ambient: 0.75, power: 4.6 },
  { sky: '#c49878', above: '#a0a4bc', below: '#a05c3c', sun: '#ffb47c', ambient: 0.7, power: 4.4 },
  { sky: '#bcc6c8', above: '#c0d0dc', below: '#8c8474', sun: '#fff0dc', ambient: 0.9, power: 3.5 },
  { sky: '#1c2838', above: '#7c94b8', below: '#4c4038', sun: '#a8bce0', ambient: 0.8, power: 1.5 },
];
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.12, threshold: 1.1, vignette: 0.42, grain: 0.035, contrast: 1.07, saturation: 0.9, ...extra });
export const LOOKS: readonly Look[] = [look(1.02), look(1, { shades: '#fff0ec', lights: '#fff8f0' }), look(0.9), look(1.2, { bloom: 0.3, threshold: 0.9 })];
const SKIES = [['#2c6498', '#9cb8c4', 0], ['#4c6488', '#d0a07c', 0], ['#4c80a8', '#b8c8d0', 0], ['#050a14', '#1c2a40', -0.7]] as const;
export const LAND = [
  { sand: '#c89c68', road: '#d0a878', rock: '#c08c6c', walls: ['#a0644c', '#b89c70', '#6c8078', '#a88458'], leaf: '#8c8c54', lamp: 0 },
  { sand: '#b46c44', road: '#bc7c54', rock: '#b4947c', walls: ['#8c5438', '#b08c60', '#7c4438', '#947060'], leaf: '#847848', lamp: 0.35 },
  { sand: '#b4a484', road: '#bcae90', rock: '#a89c88', walls: ['#7c8468', '#a07c58', '#687c8c', '#a8986c'], leaf: '#8c945c', lamp: 0 },
  { sand: '#64605c', road: '#6c6864', rock: '#545460', walls: ['#686c74', '#74686c', '#5c6c70', '#786c64'], leaf: '#5c6454', lamp: 1 },
] as const;

/** Veta: fibras largas en `u`, aguas alrededor de los nudos y alguna grieta. */
const fibre = (u: number, v: number, rows: number) => {
  const row = Math.floor(v * rows);
  const [x, y] = [u + noise(row, 4, 9, rows) * 7, (v * rows) % 1];
  const flow = y * 5 + (fbm(x * 2.2, y * 1.1 + row * 5, 3) - 0.5) * 3.4;
  const rings = 0.5 + Math.sin(flow * 9) * 0.5;
  const thread = noise(u * 26 + row * 3, v * rows * 58, 5) * 0.6 + noise(u * 60, v * rows * 130, 6) * 0.4;
  const crack = Math.max(0, 1 - Math.abs(noise(u * 4 + row * 9, v * rows * 15, 7) - 0.5) * 34) * (noise(u * 9, row * 7, 8) > 0.52 ? 1 : 0);
  return { row, y, rings, thread, crack };
};
/** Tablas pintadas hace años: en `r` va la madera, en `g` la pintura y en `b` lo que queda de ella. */
const siding = () => surface('oeste-tablas', {
  size: 1024, depth: 5,
  height: (u, v) => { const { y, thread, crack } = fibre(u, v, 5); return clamp(Math.min(y * 14, (1 - y) * 2.6 + 0.45), 0, 0.75) + thread * 0.13 - crack * 0.3; },
  color: (u, v) => {
    const { row, y, rings, thread, crack } = fibre(u, v, 5);
    const gap = Math.min(1, y * 16) * Math.min(1, (1 - y) * 40);
    const nail = Math.min(...[0.06, 0.56].map((n) => Math.hypot((((u - n + row * 0.13) % 0.5) + 0.5) % 0.5 * 5, (y - 0.25) * 1) ));
    const wood = (0.42 + rings * 0.16 + thread * 0.36) * (1 - crack * 0.75) * (0.8 + noise(row, 2, 7, 5) * 0.3) * gap;
    const left = clamp((fbm(u * 5, v * 21, 5, { period: 0 }) - 0.41 + (y - 0.35) * 0.14) * 13 + thread * 2 - 0.2, 0, 1) * (1 - crack);
    const paint = (0.7 + thread * 0.2 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.5) * (0.55 + gap * 0.45) * (nail < 0.05 ? 0.55 : 1);
    return [wood, paint, left];
  },
  rough: (_, __, h) => 0.98 - h * 0.14,
});
const timber = () => surface('oeste-madera', {
  size: 1024, depth: 4.5,
  height: (u, v) => { const { rings, thread, crack } = fibre(u, v, 4); return 0.4 + thread * 0.3 + rings * 0.1 - crack * 0.5; },
  color: (u, v) => {
    const { row, rings, thread, crack } = fibre(u, v, 4);
    const k = 0.3 + rings * 0.2 + thread * 0.5;
    const gray = fbm(u * 3, v * 3, 4, { period: 3 });
    return times(blendTone(blendTone(tone('#5c4836'), tone('#b89c7c'), k), blendTone(tone('#58534c'), tone('#b0a89c'), k), clamp((gray - 0.42) * 4, 0, 0.85)), (1 - crack * 0.7) * (0.88 + noise(row, 3, 5, 4) * 0.2));
  },
  rough: (_, __, h) => 0.99 - h * 0.16,
});
/** Tierra pisada: polvo fino, grava suelta y terrones, con la sombra de cada piedra. */
const dirt = () => surface('oeste-tierra', {
  size: 1024, depth: 5,
  height: (u, v) => fbm(u * 10, v * 10, 6, { period: 10 }) * 0.55 + grit(u, v) * 0.24,
  color: (u, v, h) => {
    const stone0 = grit(u, v);
    const base = 0.66 + (fbm(u * 4, v * 4, 5, { period: 4 }) - 0.5) * 0.5 + (fbm(u * 40, v * 40, 3, { period: 40 }) - 0.5) * 0.28 + h * 0.12;
    const gray = stone0 > 0.12 ? 0.35 : 0;
    const c = blendTone([base, base * 0.985, base * 0.96], [base * 0.9, base * 0.94, base * 0.99], gray);
    return times(c, stone0 > 0.12 ? 0.82 + noise(Math.floor(u * 60), Math.floor(v * 60), 4, 60) * 0.42 : 1);
  },
});
/** Grava: guijarros sueltos de varios tamaños. */
function grit(u: number, v: number): number {
  let top = 0;
  for (const [n, few, seed] of [[64, 0.84, 5], [28, 0.93, 9]] as const) {
    const [x, y] = [u * n, v * n];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const [a, b] = [Math.floor(x) + i, Math.floor(y) + j];
      const pick = spot(((a % n) + n) % n, ((b % n) + n) % n, seed);
      if (pick < few) continue;
      const [cx, cy] = [a + 0.2 + spot(((a % n) + n) % n, ((b % n) + n) % n, seed + 1) * 0.6, b + 0.2 + spot(((a % n) + n) % n, ((b % n) + n) % n, seed + 2) * 0.6];
      const r = 0.2 + ((pick - few) / (1 - few)) * 0.32;
      const d = Math.hypot((x - cx) * (0.8 + pick * 0.5), y - cy) / r;
      if (d < 1) top = Math.max(top, Math.sqrt(1 - d * d));
    }
  }
  return top;
}
const spot = (a: number, b: number, seed: number) => { const k = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453; return k - Math.floor(k); };
/** Paredón de arenisca: estratos con su color, grietas verticales y derrubios. Se mide en metros grandes. */
const sandstone = () => {
  const skin = surface('oeste-arenisca', {
    size: 1024, depth: 9,
    height: (u, v) => { const bend = v + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.05; const bed = noise(3, bend * 22, 4, 22) * 0.6 + noise(5, bend * 64, 4, 64) * 0.25; const cleft = Math.max(0, 1 - Math.abs(fbm(u * 9, v * 2, 4, { period: 0 }) - 0.5) * 9); return bed + fbm(u * 24, v * 24, 4, { period: 24 }) * 0.45 - cleft * 0.2; },
    color: (u, v, h) => { const bend = v + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.05; const bed = noise(9, bend * 14, 4, 14); return times(blendTone(blendTone([0.72, 0.62, 0.56], [1, 0.96, 0.88], bed), [0.86, 0.66, 0.56], noise(2, bend * 33, 6, 33) * 0.6), 0.52 + clamp(h, 0, 1) * 0.62); },
  });
  return skin.map!;
};
/** Roca sin costuras: el dibujo se proyecta por los tres lados y el relieve sale de él. */
function rocky(map: Surface['map'], scale: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ map, roughness: 1, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 restAt; varying vec3 restWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrestAt = position; restWay = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
        varying vec3 restAt; varying vec3 restWay;
        vec3 cliff() { vec3 p = restAt * ${scale.toFixed(3)}, w = pow(abs(normalize(restWay)), vec3(4.)); w /= w.x + w.y + w.z;
          return texture2D(map, p.zy).rgb * w.x + texture2D(map, p.xz).rgb * w.y + texture2D(map, p.xy).rgb * w.z; }`)
      .replace('#include <map_fragment>', 'vec3 cliffs = cliff(); diffuseColor.rgb *= cliffs;')
      .replace('#include <normal_fragment_maps>', `
        { float at = dot(cliffs, vec3(.5)) * ${(0.05 / scale).toFixed(3)}; vec2 slope = clamp(vec2(dFdx(at), dFdy(at)), -.4, .4);
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx); float turn = dot(sx, rx) * faceDirection;
          normal = normalize(abs(turn) * normal - sign(turn) * (slope.x * rx + slope.y * ry)); }`);
  };
  material.customProgramCacheKey = () => `oeste-roca-${scale}`;
  return material;
}
/** Gira la textura para que la veta siga el lado largo de cada pieza, y la corre para que no haya dos iguales. */
let boardId = 0;
function along(p: Piece): Piece {
  p.computeBoundingBox();
  const { min, max } = p.boundingBox!;
  const [dx, dy, dz] = [max.x - min.x, max.y - min.y, max.z - min.z];
  const long = dy >= dx && dy >= dz ? 1 : dz > dx ? 2 : 0;
  const [uv, way] = [p.getAttribute('uv'), p.getAttribute('normal')];
  const [ou, ov] = [(boardId * 0.37) % 1, Math.floor(boardId * 1.7) * 0.25 + 0.02];
  boardId += 1;
  for (let i = 0; i < uv.count; i += 3) {
    const [nx, ny, nz] = [0, 1, 2].map((axis) => Math.abs([0, 1, 2].reduce((sum, k) => sum + way.getComponent(i + k, axis), 0))) as [number, number, number];
    const face = ny >= nx && ny >= nz ? 1 : nx >= nz ? 0 : 2;
    const swap = (long === 1 && face !== 1) || (long === 2 && face === 1);
    for (let k = i; k < i + 3; k++) { const [a, b] = [uv.getX(k), uv.getY(k)]; uv.setXY(k, (swap ? b : a) * 0.55 + ou, (swap ? a : b) * 0.8 + ov); }
  }
  return p;
}
/** Pintura desconchada: donde ya no queda, asoma la madera gris. */
function painted<T extends MeshStandardMaterial>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'vec3 coat = texture2D(map, vMapUv).rgb;').replace('#include <color_fragment>', `
      vec3 bare = mix(vec3(.035, .024, .016), vec3(.36, .3, .235), coat.r * 1.25);
      vec3 full = vColor.rgb * (.35 + coat.g * 1.15);
      diffuseColor.rgb = mix(bare, full, smoothstep(.12, .3, coat.b));`);
  };
  material.customProgramCacheKey = () => 'oeste-pintura';
  return material;
}
const textured = ({ map, normalMap, roughnessMap }: Surface, extra: object = {}) => new MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, vertexColors: true, ...extra });
const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });

/** Altura de la calle, para que las botas pisen de verdad. */
export const level = (x: number, z: number) => (fbm(x * 0.35 + 40, z * 0.35 + 90, 4) - 0.5) * 0.1;
/** Suelo con la calle más clara y las rodadas hundidas. */
function ground(wide: number, long: number, nx: number, nz: number, street: boolean): Piece {
  const plane = new PlaneGeometry(wide, long, nx, nz).rotateX(-Math.PI / 2);
  const spots = plane.getAttribute('position');
  const shade = new Float32Array(spots.count * 3);
  const uv = plane.getAttribute('uv') as BufferAttribute;
  for (let i = 0; i < spots.count; i++) {
    const [x, z] = [spots.getX(i), spots.getZ(i)];
    const rut = street ? Math.max(...[-0.95, 0.95].map((c) => Math.exp(-(((x - c - Math.sin(z * 0.16) * 0.25) / 0.17) ** 2)))) : 0;
    const bump = level(x, z) * (street ? 1 : 3.4);
    spots.setY(i, bump - rut * 0.07 - (street ? Math.max(0, Math.abs(x) - wide / 2 + 1.4) * 0.12 : 0));
    const damp = fbm(x * 0.9 + 7, z * 0.55 + 3, 5);
    const k = (1 - rut * 0.3 + bump * 0.5) * (0.74 + damp * 0.5);
    shade.set([k, k, k], i * 3);
    uv.setXY(i, x * 0.29 + Math.sin(z * 0.21) * 0.12, z * 0.29);
  }
  plane.computeVertexNormals();
  const made = piece(plane, {}, true);
  // `piece` deja el color en blanco: se repone la sombra de las rodadas.
  const source = plane.index!;
  const colors = made.getAttribute('color') as BufferAttribute;
  for (let i = 0; i < source.count; i++) { const j = source.getX(i) * 3; colors.setXYZ(i, shade[j]!, shade[j + 1]!, shade[j + 2]!); }
  return made;
}

/** Nata montada con manga: un cordón estriado que sube en espiral, sobre un fondo alisado. */
const whipped = () => sculpt('oeste-nata', (x, y, z) => {
  const peak = (cx: number, cz: number, base: number, wide: number, tall: number, spin: number) => {
    const t = clamp((y - base) / tall, 0, 1);
    const bend = t * t * 0.012;
    const [px, pz] = [x - cx - bend, z - cz];
    const turn = Math.atan2(pz, px) + spin;
    const r = wide * (1 - t ** 2.2 * 0.9) * (1 + Math.sin(turn * 7 - t * 7.5) * 0.12 * (1 - t * 0.6)) + Math.sin(t * 15 - turn) * 0.0035 * (1 - t);
    return Math.max((Math.hypot(px, pz) - r) * 0.62, base - 0.02 - y, y - base - tall);
  };
  let d = blendMax(Math.hypot(x, z) - 0.205, Math.abs(y - 0.092 - (fbm(x * 16 + 5, z * 16 + 5, 3) - 0.5) * 0.016) - 0.016, 0.014);
  for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2; d = blendMin(d, peak(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.1, 0.055, 0.056 + (i % 3) * 0.005, i), 0.006); }
  d = blendMin(d, peak(0, 0, 0.1, 0.098, 0.108, 1), 0.01);
  return d;
}, [-0.225, 0.065, -0.225], [0.225, 0.235, 0.225], 0.0066);
/** Masa quebrada: borde pellizcado con los dedos, hojaldrado y más tostado en las crestas. */
const pastry = () => sculpt('oeste-masa', (x, y, z) => {
  const [r, a] = [Math.hypot(x, z), Math.atan2(z, x)];
  const pinch = Math.sin(a * 22 + Math.sin(a * 5) * 0.5);
  const rim = Math.hypot(r - 0.243 - pinch * 0.007, (y - 0.094 - pinch * 0.0065) * 1.15) - 0.021 - Math.sin(a * 22 + (r - 0.243) * 90) * 0.003;
  const wall = blendMax(Math.abs(r - 0.177 - y * 0.5) - 0.008, Math.abs(y - 0.05) - 0.046, 0.004);
  return blendMin(rim, wall, 0.012) - (noise(x * 130, y * 200, z * 130) - 0.5) * 0.0036;
}, [-0.29, -0.005, -0.29], [0.29, 0.135, 0.29], 0.0072);
/** Molde de hojalata, con el borde rizado y algún golpe. */
const tinplate = () => {
  const made = new LatheGeometry([[0, 0], [0.186, 0], [0.194, 0.006], [0.234, 0.082], [0.262, 0.086], [0.266, 0.09], [0.26, 0.092], [0.232, 0.088]].map(([x, y]) => new Vector2(x, y)), 88);
  const at = made.getAttribute('position');
  for (let i = 0; i < at.count; i++) { const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]; const k = 1 + Math.sin(Math.atan2(z, x) * 44) * 0.0045 * Math.min(1, y * 14) + (noise(x * 9 + 4, z * 9 + 4, 3) - 0.5) * 0.012; at.setXYZ(i, x * k, y, z * k); }
  made.computeVertexNormals();
  return made;
};
/** Malla esculpida lista para copiarse; la masa lleva su tueste. */
function skinned(source: BufferGeometry, baked: boolean): Piece {
  const made = piece(source.clone(), {}, false);
  if (!baked) return made;
  const [at, color] = [made.getAttribute('position'), made.getAttribute('color') as BufferAttribute];
  const [pale, toast, burnt] = [new Color('#d8a868'), new Color('#a8642c'), new Color('#5c2c10')];
  const c = new Color();
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const spots = fbm(x * 26 + 9, z * 26 + 9, 4, { z: y * 26 });
    const heat = clamp((y - 0.07) * 13 + (spots - 0.5) * 2.4 + (Math.hypot(x, z) - 0.24) * 9, 0, 1);
    c.copy(pale).lerp(toast, heat).lerp(burnt, clamp(heat * 1.6 - 1.15, 0, 0.75));
    color.setXYZ(i, c.r, c.g, c.b);
  }
  return made;
}

const SIGNS = ['SALOON', 'HOTEL', 'DOCTOR', 'SHERIFF'] as const;
const shopSign = (i: number) => print(`oeste-rotulo-${i}`, 768, 176, (ctx) => {
  ctx.fillStyle = ['#d0c0a0', '#2c3c3c', '#c8bca4', '#5c2c20'][i]!;
  ctx.fillRect(0, 0, 768, 176);
  const ink = ['#5c2418', '#d8c8a0', '#2c3a44', '#d8c090'][i]!;
  ctx.strokeStyle = ctx.fillStyle = ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 740, 148);
  ctx.font = '400 118px Rye, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(SIGNS[i]!, 384, 94, 680);
  wear(ctx, 768, 176, 420);
}, '400 118px Rye');
/** Desconchones y vetas, para que la pintura no parezca recién dada. */
function wear(ctx: CanvasRenderingContext2D, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) {
    const [x, y] = [noise(i * 1.7, 3, 5) * w * 1.3 - w * 0.15, noise(i * 2.9, 8, 5) * h * 1.3 - h * 0.15];
    ctx.fillStyle = i % 2 ? 'rgb(70 50 36 / .16)' : 'rgb(236 220 190 / .14)';
    ctx.fillRect(x, y, 8 + (i % 7) * 11, 1 + (i % 3));
  }
}
type Draw = (ctx: CanvasRenderingContext2D) => void;
const shape = (ctx: CanvasRenderingContext2D, color: string, points: readonly (readonly number[])[]) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach((p, i) => { if (p.length === 2) { if (i) ctx.lineTo(p[0]!, p[1]!); else ctx.moveTo(p[0]!, p[1]!); } else ctx.quadraticCurveTo(p[0]!, p[1]!, p[2]!, p[3]!); }); ctx.closePath(); ctx.fill(); };
const disc = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry = rx, turn = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, 7); ctx.fill(); };
const arrow = (color: string): Draw => (ctx) => { ctx.fillStyle = '#e4d8bc'; shape(ctx, color, [[-300, 0], [-60, -190], [-60, -84], [300, -84], [300, 84], [-60, 84], [-60, 190]]); };
/** Dibujos del cartel, pintados a brocha. El centro es (0, 0). */
const ICONS: Record<string, Draw> = {
  pie: (ctx) => {
    disc(ctx, '#ece4d4', 0, -50, 236, 92); disc(ctx, '#ece4d4', -96, -104, 110, 74); disc(ctx, '#ece4d4', 92, -108, 112, 76); disc(ctx, '#f8f2e6', 0, -152, 112, 72);
    ctx.strokeStyle = '#b0a48c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const [x, y, r] of [[-110, -62, 60], [104, -66, 62], [0, -112, 70]] as const) { ctx.beginPath(); ctx.arc(x, y, r, 0.35, 2.5); ctx.stroke(); }
    disc(ctx, '#a81c1c', 6, -212, 42); disc(ctx, '#e08070', -8, -224, 10);
    shape(ctx, '#a8642c', [[-256, -14], [256, -14], [196, 156], [-196, 156]]);
    ctx.fillStyle = '#7c441c'; for (let i = -4; i <= 4; i++) shape(ctx, '#8c5022', [[i * 48 - 5, 30], [i * 48 + 5, 30], [i * 42 + 4, 156], [i * 42 - 4, 156]]);
    for (let i = -5; i <= 5; i++) disc(ctx, i % 2 ? '#c88444' : '#b87436', i * 49, -6, 34, 27);
  },
  left: arrow('#1c5488'), right: (ctx) => { ctx.scale(-1, 1); arrow('#a82c1c')(ctx); },
  cactus: (ctx) => {
    ctx.strokeStyle = '#3c6438'; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 104; ctx.beginPath(); ctx.moveTo(0, 200); ctx.lineTo(0, -150); ctx.stroke();
    ctx.lineWidth = 66; for (const [k, y] of [[-1, 60], [1, 0]] as const) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(k * 136, y); ctx.lineTo(k * 136, y - 118); ctx.stroke(); }
    ctx.strokeStyle = '#284828'; ctx.lineWidth = 7; for (const x of [-26, 0, 26]) { ctx.beginPath(); ctx.moveTo(x, 214); ctx.lineTo(x, -160); ctx.stroke(); }
  },
  cow: (ctx) => {
    for (const k of [-1, 1]) { shape(ctx, '#d0c4a4', [[k * 96, -110], [k * 250, -90, k * 244, -224], [k * 312, -40, k * 100, -56]]); disc(ctx, '#5c3420', k * 158, -22, 76, 32, k * 0.35); }
    shape(ctx, '#6c4028', [[-122, -120], [0, -176, 122, -120], [142, 20, 82, 120], [-82, 120], [-142, 20, -122, -120]]);
    shape(ctx, '#e0d4bc', [[-34, -146], [34, -146], [56, 60], [-56, 60]]); disc(ctx, '#c0907c', 0, 136, 108, 66);
    for (const k of [-1, 1]) { disc(ctx, '#201612', k * 76, -44, 17, 21); disc(ctx, '#4c2a20', k * 42, 132, 17, 12); }
  },
  boot: (ctx) => {
    shape(ctx, '#6c3c20', [[-96, -210], [0, -176, 84, -210], [76, 20], [120, 74, 232, 92], [272, 110, 262, 168], [-104, 168], [-116, 60], [-92, 0]]);
    shape(ctx, '#3c2014', [[-108, 164], [268, 164], [268, 188], [10, 188], [-26, 188], [-34, 216], [-104, 216]]);
    ctx.strokeStyle = '#c89c60'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-60, -150); ctx.quadraticCurveTo(-4, -60, 50, -150); ctx.moveTo(-62, -100); ctx.quadraticCurveTo(-4, -4, 52, -100); ctx.stroke();
    ctx.strokeStyle = '#8c8c88'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-104, 96); ctx.lineTo(-170, 88); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-176 - Math.cos(i * 0.785) * 30, 88 - Math.sin(i * 0.785) * 30); ctx.lineTo(-176 + Math.cos(i * 0.785) * 30, 88 + Math.sin(i * 0.785) * 30); ctx.stroke(); }
  },
  // Por detrás, un reloj a las doce.
  back: (ctx) => {
    ctx.strokeStyle = '#4c3020'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(0, 0, 178, 0, 7); ctx.stroke();
    for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * 0.5236); ctx.fillStyle = '#4c3020'; ctx.fillRect(-7, -158, 14, i % 3 ? 22 : 40); ctx.restore(); }
    ctx.fillStyle = '#4c3020'; ctx.fillRect(-9, -126, 18, 136); disc(ctx, '#4c3020', 0, 0, 20); shape(ctx, '#8c2c1c', [[-17, 10], [17, 10], [0, -92]]);
  },
};
/** Rótulo de taller: el dibujo se modela con luz y pinceladas, y se asienta sobre tablas viejas. */
const poster = (name: string) => print(`oeste-cartel-${name}`, 896, 576, (ctx) => {
  const back = name === 'back';
  ctx.fillStyle = back ? '#80634a' : '#cfc09c';
  ctx.fillRect(0, 0, 896, 576);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = i % 3 ? 'rgb(92 66 42 / .07)' : 'rgb(250 238 208 / .1)'; ctx.fillRect(noise(i * 1.31, 4, 6) * 1300 - 200, noise(i * 2.17, 9, 6) * 860 - 140, 60 + (i % 11) * 26, 1.5 + (i % 3)); }
  const layer = document.createElement('canvas');
  Object.assign(layer, { width: 896, height: 576 });
  const pen = layer.getContext('2d');
  if (!pen) return;
  pen.save(); pen.translate(448, 292); ICONS[name]!(pen); pen.restore();
  pen.globalCompositeOperation = 'source-atop';
  const light = pen.createLinearGradient(180, 40, 700, 560);
  light.addColorStop(0, 'rgb(255 238 200 / .26)'); light.addColorStop(0.45, 'rgb(120 80 50 / 0)'); light.addColorStop(1, 'rgb(34 16 10 / .5)');
  pen.fillStyle = light; pen.fillRect(0, 0, 896, 576);
  pen.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const [x, y, a] = [noise(i * 1.9, 2, 7) * 1200 - 150, noise(i * 2.7, 6, 7) * 800 - 110, -0.35 + noise(i * 0.7, 5, 7) * 0.9];
    pen.strokeStyle = i % 2 ? 'rgb(30 16 10 / .11)' : 'rgb(255 236 204 / .1)'; pen.lineWidth = 2 + (i % 5) * 1.4;
    pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); pen.stroke();
  }
  // Borde oscuro abajo y a la derecha, como el volumen de los rótulos antiguos.
  ctx.save(); ctx.shadowColor = 'rgb(40 24 16 / .85)'; ctx.shadowOffsetX = 7; ctx.shadowOffsetY = 9; ctx.shadowBlur = 5; ctx.drawImage(layer, 0, 0); ctx.restore();
  for (const y of [143, 287, 431]) { ctx.fillStyle = 'rgb(34 20 12 / .75)'; ctx.fillRect(0, y, 896, 4); ctx.fillStyle = 'rgb(255 240 210 / .2)'; ctx.fillRect(0, y + 4, 896, 2); }
  // Desconchones: asoma la tabla.
  for (let i = 0; i < 260; i++) { const [x, y] = [noise(i * 3.1, 7, 9) * 1300 - 200, noise(i * 4.3, 2, 9) * 860 - 140]; ctx.fillStyle = i % 2 ? '#80684e' : '#94795c'; ctx.beginPath(); ctx.ellipse(x, y, 3 + (i % 9) * 2.2, 1.2 + (i % 4) * 0.8, 0, 0, 7); ctx.fill(); }
  wear(ctx, 896, 576, 700);
  const edge = ctx.createRadialGradient(448, 288, 260, 448, 288, 560);
  edge.addColorStop(0, 'rgb(50 30 18 / 0)'); edge.addColorStop(1, 'rgb(50 30 18 / .5)'); ctx.fillStyle = edge; ctx.fillRect(0, 0, 896, 576);
});

/** Cuatro fachadas: falsa fachada escalonada, hotel con balcón, tejado a dos aguas y oficina. Miran a +z. */
function store(kind: number) {
  const hotel = kind === 1;
  const tall = hotel ? 5.6 : 4;
  const walls: Piece[] = [slab(4.7, tall, 3.4, 0.02, { at: [0, tall / 2, 0] })];
  const trim: Piece[] = [-1, 1].map((k) => slab(0.18, tall, 0.12, 0.02, { at: [k * 2.3, tall / 2, 1.72] }));
  const wood: Piece[] = [slab(4.9, 0.12, 1.6, 0.02, { at: [0, 0.26, 2.5] }), ...Array.from({ length: 12 }, (_, i) => slab(0.38, 0.05, 1.6, 0.01, { at: [-2.24 + i * 0.408, 0.34, 2.5], color: i % 3 ? '#ffffff' : '#c8bcac' })), slab(1.5, 0.16, 0.4, 0.02, { at: [0, 0.1, 3.5] })];
  const glass: Piece[] = [];
  const iron: Piece[] = [];
  const front = (w: number, y: number) => { walls.push(slab(w, y, 0.22, 0.02, { at: [0, tall + y / 2, 1.62] })); trim.push(slab(w + 0.24, 0.16, 0.42, 0.03, { at: [0, tall + y, 1.66] }), slab(w + 0.1, 0.08, 0.3, 0.02, { at: [0, tall + y - 0.16, 1.68] })); };
  if (kind === 0) { front(4.8, 1.25); front(2.7, 1.85); }
  if (hotel) front(4.8, 1);
  if (kind === 3) { front(4.8, 1.1); for (let i = 0; i < 9; i++) trim.push(slab(0.12, 0.2, 0.2, 0.02, { at: [-2.1 + i * 0.525, tall + 0.82, 1.78] })); }
  if (kind === 2) {
    walls.push(cut([[-2.35, 0], [2.35, 0], [0, 1.75]], 0.22, 0, { at: [0, tall, 1.6] }));
    for (const k of [-1, 1]) wood.push(slab(3.2, 0.12, 4.1, 0.02, { at: [k * 1.27, tall + 0.92, 0], turn: [0, 0, -k * 0.64] }));
  } else wood.push(slab(4.8, 0.1, 3.4, 0.02, { at: [0, tall + 0.1, -0.1], turn: [0.06, 0, 0] }));
  const window = (x: number, y: number, w = 0.9, h = 1.15) => {
    glass.push(slab(w, h, 0.05, 0.01, { at: [x, y, 1.72] }));
    trim.push(...[-1, 1].flatMap((k) => [slab(0.1, h + 0.2, 0.12, 0.015, { at: [x + k * (w / 2 + 0.05), y, 1.74] }), slab(w + 0.32, 0.1, 0.16, 0.015, { at: [x, y + k * (h / 2 + 0.05), 1.75] })]), slab(0.045, h, 0.08, 0.01, { at: [x, y, 1.74] }), slab(w, 0.045, 0.08, 0.01, { at: [x, y, 1.74] }));
  };
  for (const k of [-1, 1]) window(k * 1.42, 1.7);
  if (hotel) for (const x of [-1.42, 0, 1.42]) window(x, 4.2, 0.8, 1.2);
  // Puerta: batientes en la cantina, de cuarterones en las demás.
  trim.push(...[-1, 1].map((k) => slab(0.12, 2.2, 0.14, 0.02, { at: [k * 0.56, 1.44, 1.74] })), slab(1.36, 0.14, 0.18, 0.02, { at: [0, 2.58, 1.75] }));
  if (kind === 0) {
    glass.push(slab(1, 2.1, 0.04, 0.01, { at: [0, 1.42, 1.7], color: '#383028' }));
    for (const k of [-1, 1]) wood.push(slab(0.48, 1.05, 0.05, 0.01, { at: [k * 0.27, 1.45, 1.8], turn: [0, k * 0.24, 0] }), ...[0, 1, 2, 3, 4].map((i) => slab(0.36, 0.05, 0.09, 0.01, { at: [k * 0.27, 1.12 + i * 0.16, 1.8], turn: [0.4, k * 0.24, 0], color: '#b0a08c' })));
  } else wood.push(slab(1, 2.1, 0.08, 0.02, { at: [0, 1.42, 1.72], color: '#a08c7c' }), ...[-1, 1].flatMap((x) => [0.95, 1.85].map((y) => slab(0.36, 0.66, 0.1, 0.03, { at: [x * 0.23, y, 1.73], color: '#8c7868' }))));
  iron.push(orb(0.045, { at: [0.38, 1.35, 1.84] }, 10));
  // Porche con postes, jabalcones y barandilla.
  const roof = 2.95;
  for (const x of [-2.25, -0.95, 0.95, 2.25]) wood.push(slab(0.13, roof - 0.3, 0.13, 0.02, { at: [x, 0.3 + (roof - 0.3) / 2, 3.18] }), ...[-1, 1].filter((k) => Math.abs(x + k * 0.3) < 2.3).map((k) => slab(0.07, 0.5, 0.07, 0.01, { at: [x + k * 0.17, roof - 0.3, 3.18], turn: [0, 0, -k * 0.78] })));
  for (const k of [-1, 1]) { wood.push(slab(1.3, 0.08, 0.09, 0.01, { at: [k * 1.6, 1.05, 3.18] }), slab(1.3, 0.07, 0.07, 0.01, { at: [k * 1.6, 0.5, 3.18] })); for (let i = 0; i < 5; i++) wood.push(slab(0.05, 0.56, 0.05, 0.01, { at: [k * (1.12 + i * 0.24), 0.78, 3.18] })); }
  if (hotel) {
    wood.push(slab(4.9, 0.14, 1.7, 0.02, { at: [0, roof + 0.05, 2.52] }), slab(4.8, 0.08, 0.09, 0.01, { at: [0, roof + 0.92, 3.26] }));
    for (let i = 0; i < 17; i++) wood.push(slab(0.05, 0.84, 0.05, 0.01, { at: [-2.3 + i * 0.2875, roof + 0.5, 3.26] }));
  } else for (let i = 0; i < 16; i++) wood.push(slab(0.3, 0.05, 1.85, 0.01, { at: [-2.32 + i * 0.31, roof + 0.16, 2.5], turn: [0.17, 0, 0], color: ['#ffffff', '#c8b8a4', '#e4d8c8'][i % 3]! }));
  const at = kind === 0 ? [0, tall + 0.62, 1.76] : hotel ? [0, tall + 0.46, 1.76] : kind === 2 ? [0, tall - 0.42, 1.74] : [0, tall + 0.4, 1.76];
  const sign = piece(new PlaneGeometry(kind === 2 ? 2.4 : 3, kind === 2 ? 0.55 : 0.69), { at: at as [number, number, number] }, true);
  return { walls, trim, wood, glass, iron, sign };
}

export class Town extends StudioWorld {
  readonly bits;
  private readonly shops: Prop[];
  private readonly heaven = new Heaven(95);
  private readonly lamps = [-1, 1].map(() => new PointLight('#ffb060', 0, 15, 1.7));
  private readonly panes = new MeshStandardMaterial({ color: '#28343a', roughness: 0.1, metalness: 0.4, emissive: '#ffa850', emissiveIntensity: 0, vertexColors: true });
  constructor() {
    super({ mood: MOODS[0]!, near: 22, far: 90, sun: [-6.5, 8.5, 7], shadow: 13, detail: 2048 });
    this.look = LOOKS[0]!;
    this.contact = { reach: 0.42, power: 0.85 };
    this.surroundings = studio(dome('#8ca0b0', '#c0ac90', '#5c4430', 0.8), [[[-30, 32, 30], 20, 16, '#ffe8c8', 6], [[30, 20, 10], 10, 26, '#dce4e8', 1.6]]);
    const s = this.scene;
    s.add(this.heaven, ...this.lamps);
    this.lamps.forEach((lamp, i) => lamp.position.set(i ? 3.1 : -3.1, 2.7, i ? -6.4 : -0.6));
    const [boards, beam, soil, rock] = [siding(), timber(), dirt(), sandstone()];
    const wood = (color: string) => textured(beam, { color });
    const iron = () => std('#3c3834', 0.5, 0.75);
    const half = Math.PI / 2;
    const picture = (name: string, back = false) => new Prop(s, [{ shadow: false, pieces: [piece(new PlaneGeometry(2.34, 1.5), { at: [0, 0, back ? -0.09 : 0.09], turn: [back ? Math.PI : 0, 0, 0] }, true)], material: new MeshStandardMaterial({ map: poster(name), roughness: 0.85, vertexColors: true }) }]);
    this.shops = [0, 1, 2, 3].map((kind) => {
      const { walls, trim, wood: planks, glass, iron: metal, sign } = store(kind);
      return new Prop(s, [
        { tint: true, pieces: walls, material: painted(textured(boards)) }, { pieces: trim.map(along), material: wood(['#ece0c8', '#e4dac4', '#d0ccc0', '#6c5a4c'][kind]!) }, { pieces: planks.map(along), material: wood('#c8b8a4') }, { pieces: glass, material: this.panes }, { pieces: metal, material: std('#b08c48', 0.35, 0.9) },
        { pieces: [sign], shadow: false, material: new MeshStandardMaterial({ map: shopSign(kind), roughness: 0.85, vertexColors: true }) },
      ], 3);
    });
    const pie = (crust: MeshStandardMaterial, cream: MeshPhysicalMaterial, tin: MeshStandardMaterial) => [
      { pieces: [piece(tinplate(), {}, true)], material: tin }, { pieces: [skinned(pastry(), true)], material: crust }, { pieces: [skinned(whipped(), false)], material: cream },
      { pieces: [orb(0.027, { at: [0.004, 0.226, 0], scale: [1, 0.92, 1] }, 20), cable([[0.004, 0.245, 0], [0.012, 0.275, 0.004], [0.034, 0.3, 0.01]], 0.0022, { color: '#5c5030' })], material: new MeshPhysicalMaterial({ color: '#800c10', roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.12, vertexColors: true }) },
    ];
    const cream = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.5, sheen: 0.25, sheenRoughness: 0.6, vertexColors: true });
    this.bits = {
      land: new Prop(s, [{ tint: true, pieces: [ground(150, 130, 50, 44, false).translate(0, -0.2, -32)], material: textured(soil) }]),
      road: new Prop(s, [{ tint: true, pieces: [ground(9.4, 60, 64, 110, true).translate(0, 0, -20)], material: textured(soil) }]),
      pebble: new Prop(s, [{ tint: true, pieces: [stone(0.08, 0.3, 4, 2, { scale: [1.2, 0.6, 1] })], material: std('#b0a090', 0.95) }], 60),
      mesa: new Prop(s, [{ tint: true, pieces: butte(), material: rocky(rock, 0.062) }], 8), boulder: new Prop(s, [{ tint: true, pieces: boulders(), material: rocky(rock, 0.3) }], 16),
      cactus: new Prop(s, [{ tint: true, pieces: saguaro(), material: std('#5c6c40', 0.9) }], 14), grass: new Prop(s, [{ tint: true, pieces: tuft('grass'), material: foliage('grass') }], 40),
      barrel: new Prop(s, [{ pieces: [turned([[0, 0], [0.27, 0], [0.33, 0.22], [0.35, 0.45], [0.33, 0.68], [0.27, 0.9], [0.24, 0.9], [0.24, 0.84], [0, 0.84]], {}, 20)], material: wood('#b4906c') }, { pieces: [0.12, 0.3, 0.6, 0.78].map((y) => turned([[0.3 + Math.min(y, 0.9 - y) * 0.13, y - 0.03], [0.315 + Math.min(y, 0.9 - y) * 0.13, y], [0.3 + Math.min(y, 0.9 - y) * 0.13, y + 0.03]])), material: iron() }], 10),
      crate: new Prop(s, [{ pieces: [slab(0.8, 0.66, 0.6, 0.02, { at: [0, 0.33, 0] }), ...[-1, 1].flatMap((k) => [slab(0.1, 0.7, 0.66, 0.01, { at: [k * 0.37, 0.34, 0], color: '#c0b09c' }), slab(0.84, 0.1, 0.66, 0.01, { at: [0, 0.34 + k * 0.29, 0], color: '#c0b09c' })])].map(along), material: wood('#d0b898') }], 8),
      trough: new Prop(s, [{ pieces: [slab(2, 0.08, 0.6, 0.01, { at: [0, 0.22, 0] }), ...[-1, 1].flatMap((k) => [slab(2, 0.4, 0.07, 0.01, { at: [0, 0.4, k * 0.28] }), slab(0.07, 0.44, 0.6, 0.01, { at: [k * 0.98, 0.4, 0] }), slab(0.14, 0.22, 0.7, 0.01, { at: [k * 0.7, 0.1, 0] })])].map(along), material: wood('#a89880') }, { pieces: [block(1.9, 0.02, 0.5, { at: [0, 0.52, 0] })], material: new MeshPhysicalMaterial({ color: '#2c3c3c', roughness: 0.05, metalness: 0.4, vertexColors: true }) }], 3),
      hitch: new Prop(s, [{ pieces: [...[-1, 1].map((k) => rod(0.07, 0.08, 1.2, { at: [k * 0.95, 0.6, 0] }, 10)), rod(0.055, 0.06, 2.3, { at: [0, 1.05, 0], turn: [0, 0, half] }, 10)].map(along), material: wood('#a09078') }], 6),
      wheel: new Prop(s, [{ pieces: [ring(0.62, 0.045), ...Array.from({ length: 6 }, (_, i) => rod(0.026, 0.026, 1.24, { turn: [0, 0, i * 0.5236] }, 8)), rod(0.12, 0.12, 0.2, { turn: [half, 0, 0] }, 14)], material: wood('#b4a084') }, { pieces: [ring(0.665, 0.018)], material: iron() }], 4),
      lantern: new Prop(s, [{ pieces: [turned([[0.05, 0.3], [0.11, 0.24], [0.12, 0.22], [0.07, 0.22]]), rod(0.1, 0.12, 0.05, { at: [0, -0.02, 0] }), ring(0.08, 0.009, { at: [0, 0.36, 0] }), ...[0, 1, 2, 3].map((i) => rod(0.007, 0.007, 0.24, { at: [Math.cos(i * half) * 0.095, 0.11, Math.sin(i * half) * 0.095] }, 6))], material: iron() }, { tint: true, shadow: false, pieces: [orb(0.065, { at: [0, 0.1, 0], scale: [1, 1.35, 1] }, 14)], material: bright(1) }], 10),
      tower: new Prop(s, [{ pieces: [...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [slab(0.2, 5, 0.2, 0.02, { at: [a * 1.05, 2.5, b * 1.05] })])), ...[0, 1, 2, 3].flatMap((i) => [1, -1].map((k) => slab(0.1, 3.4, 0.08, 0.01, { at: [0, 2.6, 0], turn: [0, 0, k * 0.72] }).translate(0, 0, 1.07).rotateY(i * half))), slab(2.9, 0.16, 2.9, 0.02, { at: [0, 5, 0] }), turned([[0, 5.08], [1.42, 5.08], [1.42, 7.3], [0, 7.3]], {}, 28), turned([[1.7, 7.25], [0, 8.4]], {}, 28)].map(along), material: wood('#a89480') }, { pieces: [5.4, 6.1, 6.9].map((y) => ring(1.44, 0.03, { at: [0, y, 0], turn: [half, 0, 0] })), material: iron() }]),
      // Castillete y vagoneta de la mina
      mine: new Prop(s, [{ pieces: [...[-1, 1].flatMap((k) => [slab(0.24, 9, 0.24, 0.02, { at: [k * 1.3, 4.4, 0], turn: [0, 0, k * 0.13] }), slab(0.2, 10, 0.2, 0.02, { at: [k * 0.9, 4.2, 2.4], turn: [-0.5, 0, 0] })]), ...[1.6, 3.6, 5.6, 7.6].map((y) => slab(3.3 - y * 0.26, 0.16, 0.16, 0.02, { at: [0, y, 0] })), slab(1.8, 0.2, 1.2, 0.02, { at: [0, 8.8, 0] })].map(along), material: wood('#948474') }, { pieces: [ring(0.8, 0.07, { at: [0, 9.4, 0] }), ...[0, 1, 2].map((i) => rod(0.03, 0.03, 1.6, { at: [0, 9.4, 0], turn: [0, 0, i * 1.047] }, 6))], material: iron() }]),
      cart: new Prop(s, [{ pieces: [slab(1.5, 0.8, 1, 0.06, { at: [0, 0.85, 0] }), slab(1.6, 0.08, 1.1, 0.02, { at: [0, 1.25, 0] }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(0.22, 0.22, 0.1, { at: [a * 0.45, 0.24, b * 0.42], turn: [half, 0, 0] }, 18))), ...[-1, 1].map((k) => slab(16, 0.08, 0.07, 0.01, { at: [4, 0.02, k * 0.42] }))], material: iron() }, { pieces: [stone(0.62, 0.3, 8, 3, { at: [0, 1.2, 0], scale: [1.1, 0.5, 0.75] })], material: std('#d0ccc0', 0.7) }]),
      weed: new Prop(s, [{ pieces: Array.from({ length: 26 }, (_, i) => cable(Array.from({ length: 6 }, (_v, j) => { const a = i * 2.4 + j * 0.9; const b = i * 1.1 + j * 0.5; const r = 0.42 + ((i * 7 + j * 3) % 5) * 0.03; return [Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r] as const; }), 0.009)), material: std('#a08454', 1) }], 2),
      gate: new Prop(s, [{ pieces: [...[-1, 1].flatMap((k) => [rod(0.17, 0.23, 5.5, { at: [k * 3.3, 2.7, 0] }, 14), rod(0.09, 0.1, 1.5, { at: [k * 2.82, 4.55, 0], turn: [0, 0, k * 0.75] }, 10)]), rod(0.15, 0.17, 7.8, { at: [0, 5.06, 0], turn: [0, 0, half] }, 14)].map(along), material: wood('#a0907c') }, { pieces: [-1, 1].flatMap((k) => [...[0, 1, 2].map((i) => ring(0.055, 0.014, { at: [k * 0.98, 4.5 + i * 0.1 + 0.06, 0], turn: [0, i % 2 ? half : 0, 0] })), ...[-1, 1].map((d) => rod(0.2, 0.2, 0.07, { at: [k * 3.3, 5.06 + d * 0.22, 0] }, 14))]), material: iron() }]),
      board: new Prop(s, [{ pieces: [slab(2.56, 1.72, 0.13, 0.02), ...[-1, 1].map((k) => slab(0.12, 1.76, 0.2, 0.02, { at: [k * 1.22, 0, 0], color: '#b8a490' }))].map(along), material: wood('#84705c') }]),
      back: picture('back', true), pie: picture('pie'), left: picture('left'), right: picture('right'), cactusSign: picture('cactus'), cow: picture('cow'), boot: picture('boot'),
      tart: new Prop(s, pie(std('#ffffff', 0.78), cream('#e6dfd0'), std('#8c8c88', 0.42, 0.9)), 3), gold: new Prop(s, pie(std('#d8a038', 0.3, 0.9), cream('#f4dc98'), std('#c89030', 0.28, 0.95)), 2),
    };
  }
  private get props() { return [...Object.values(this.bits), ...this.shops]; }
  begin(from: number, to: number, t: number, time: number) {
    for (const b of this.props) b.begin();
    this.blend(MOODS[from]!, MOODS[to]!, t);
    const near = t > 0.5 ? to : from;
    this.look = LOOKS[near]!;
    this.heaven.blend(SKIES[from]!, SKIES[to]!, t, this.fog.color);
    this.heaven.update(time);
    const lamp = lerp(LAND[from]!.lamp, LAND[to]!.lamp, t);
    this.lamps.forEach((light, i) => { light.intensity = lamp * (30 + Math.sin(time * 7 + i * 4) * 1.6 + Math.sin(time * 17 + i) * 0.9); });
    this.panes.emissiveIntensity = lamp * 1.1;
    return lamp;
  }
  shop(kind: number, x: number, z: number, ry: number, color: string) { this.shops[kind]!.put(x, 0, z, { ry, color }); }
  flush() { for (const b of this.props) b.flush(); }
}
export const glow = (k: number) => WARM.setRGB(0.3 + k * 1.5, 0.22 + k * 1.05, 0.14 + k * 0.5).getStyle();
const WARM = new Color();
