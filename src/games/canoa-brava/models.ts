import { BufferAttribute, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2 } from 'three';
import { clamp, lerp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cliffSkin, dome, fbm, Figure, Heaven, join, Mirror, noise, orb, piece, pill, Prop, Ribbon, ridge, ring, rod, slab, spike, stone, strut, studio, StudioWorld, surface, terrain, tone, waterSkin } from '@/game-kit/studio';
import type { Look, Outfit, Piece, Spot, Tone } from '@/game-kit/studio';
import { broadTree, foliage, palmTree, pineTree, soil, tuft, wood } from '@/game-kit/studio/nature';
import { PLACE } from './river';
import type { River } from './river';

export const MOODS: readonly Mood[] = [
  { sky: '#a9bfca', above: '#b8d0e0', below: '#4a5638', sun: '#fff0d4', ambient: 1.05, power: 3.3 },
  { sky: '#d8b898', above: '#d8d0cc', below: '#7a5038', sun: '#ffd8a4', ambient: 0.95, power: 3.5 },
  { sky: '#9cb4a4', above: '#b4ccc0', below: '#38482c', sun: '#fff4cc', ambient: 1.05, power: 3 },
  { sky: '#b4c4d2', above: '#c4d8e8', below: '#6c8494', sun: '#fff0e0', ambient: 1, power: 3 },
];
/** Arriba, a media altura y cuánta aurora. */
export const SKIES = [['#4f82b0', '#b8ccd6', 0], ['#5c84ac', '#e4c4a0', 0], ['#5c8c9c', '#b4c8b4', 0], ['#6890b4', '#c8d4dc', 0]] as const;
const WATERS = [['#0c2a2c', '#3c6c60'], ['#1c3430', '#6c7c5c'], ['#142c20', '#4c6c48'], ['#0c3844', '#4c9ca8']] as const;
const LOOK: Look = { exposure: 0.98, bloom: 0.16, threshold: 1, vignette: 0.36, grain: 0.035, contrast: 1.06, saturation: 0.92 };
type Ground = { shore: Tone; low: Tone; high: Tone; cliff: Tone };
const ground = (shore: string, low: string, high: string, cliff: string): Ground => ({ shore: tone(shore), low: tone(low), high: tone(high), cliff: tone(cliff) });
export const GROUNDS: readonly Ground[] = [ground('#a09a88', '#7c8c4c', '#66783c', '#9c9a94'), ground('#c8a07c', '#c4946c', '#b87c54', '#d08c60'), ground('#7c6848', '#5c7434', '#44602c', '#6c7464'), ground('#a4acb4', '#eef2f6', '#e8eef4', '#8c9cac')];

/** Zona de cada punto y cuánto se mezcla con la siguiente. */
export function zoneAt(d: number): readonly [number, number, number] {
  const part = Math.max(0, d) / PLACE;
  const zone = Math.floor(part);
  const t = clamp((part - zone - 0.93) / 0.07, 0, 1);
  return [zone % 4, (zone + 1) % 4, t * t * (3 - 2 * t)];
}
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Relieve de una zona a `e` metros de la orilla. */
function relief(zone: number, e: number, x: number, d: number) {
  const broad = fbm(x * 0.05 + 40, d * 0.05 + 40, 4);
  const fine = fbm(x * 0.4 + 40, d * 0.4 + 40, 3);
  if (e < 0) return Math.max(-1.6, e * 0.8);
  if (zone === 1) {
    const start = 2.4 + broad * 3.6;
    return smooth(0, 1.4, e) * 0.35 + fine * 0.35 + smooth(start, start + 1.8, e) * (3.4 + fine * 2.4) + smooth(start + 4, start + 6, e) * (3 + broad * 6) + smooth(start + 11, start + 13.5, e) * broad * 11;
  }
  if (zone === 3) return smooth(0.05, 0.6, e) * (0.75 + broad * 0.5) + fine * 0.35 * smooth(0, 2, e) + clamp((e - 7) / 26, 0, 1) ** 1.3 * (ridge(x * 0.06 + 9, d * 0.06 + 9, 5) ** 2) * 26;
  const hills = clamp((e - 5) / 30, 0, 1) ** 1.25;
  if (zone === 2) return smooth(0, 1.1, e) * 0.5 + fine * 0.5 * smooth(0, 2, e) + hills * (8 + broad * 13);
  return smooth(0, 1.6, e) * 0.45 + fine * 0.45 * smooth(0, 2, e) + hills * (3 + broad * 17);
}
/** Distancias a la orilla donde el terreno tiene puntos: muy juntos cerca del agua. */
const REACH = [-1.4, -0.6, 0, 0.35, 0.75, 1.3, 2, 2.8, 3.7, 4.7, 5.8, 7, 8.4, 10, 12, 14.5, 17.5, 21, 25.5, 31, 38, 47, 58];
const COLS = REACH.length * 2;
export const bankAt = (river: River, d: number) => river.half(d) + 0.45;
export function landAt(river: River, d: number, side: number, e: number) {
  const [a, b, t] = zoneAt(d);
  const x = river.center(d) + side * (bankAt(river, d) + e);
  const h = t <= 0 ? relief(a, e, x, d) : lerp(relief(a, e, x, d), relief(b, e, x, d), t);
  return { x, y: lerp(river.level(d), river.slope(d), smooth(0.4, 6, e)) + h };
}
function shapeLand(river: River) {
  return (d: number, col: number, out: Spot) => {
    const side = col < REACH.length ? -1 : 1;
    const e = side < 0 ? REACH[REACH.length - 1 - col]! : REACH[col - REACH.length]!;
    const { x, y } = landAt(river, d, side, e);
    const [a, b, t] = zoneAt(d);
    const patch = clamp(fbm(x * 0.16 + 20, d * 0.16 + 20, 4) * 1.9 - 0.45, 0, 1);
    const paint = ({ shore, low, high }: Ground) => blendTone(shore, blendTone(low, high, patch), smooth(0.7, 2.2, e + patch));
    let c = blendTone(paint(GROUNDS[a]!), paint(GROUNDS[b]!), t);
    // La franja mojada se oscurece.
    c = blendTone(blendTone(c, [0.1, 0.1, 0.08], 0.55), c, smooth(0, 0.7, e));
    Object.assign(out, { x, y, r: c[0] ** 2.2, g: c[1] ** 2.2, b: c[2] ** 2.2, m: (a === 3 ? 1 - t : b === 3 ? t : 0) * smooth(0.3, 1, e) });
  };
}
const WIDE = 17;
function shapeWater(river: River) {
  return (d: number, col: number, out: Spot) => {
    const t = (col / (WIDE - 1)) * 2 - 1;
    const half = bankAt(river, d) + 0.9;
    const x = river.center(d) + t * half;
    const near = (1 - Math.abs(t)) * half - 0.9;
    let foam = clamp(0.5 - near * 0.55, 0, 0.42) + clamp(fbm(x * 0.22 + 9, d * 0.09 + 9, 3) - 0.5, 0, 1) * 1.5;
    for (const fall of river.falls) {
      const past = d - fall;
      if (past > -2.5 && past < 14) foam = Math.max(foam, past < 0 ? 0.35 + (past + 2.5) * 0.16 : past < 4 ? 0.95 : 0.95 - (past - 4) * 0.085);
    }
    const drop = river.level(d);
    Object.assign(out, { x, y: drop + Math.sin(col * 2.1 + d * 0.7) * 0.03, r: 1, g: 1, b: 1, m: clamp(foam, 0, 1), n: clamp(0.75 - near * 0.24, 0.05, 1) });
  };
}

const plankSkin = () => surface('canoa-tablas', {
  size: 512, depth: 3,
  height: (u, v) => (((v * 12) % 1) < 0.05 ? 0.2 : 0.55) + fbm(u * 3, v * 60, 4, { period: 0 }) * 0.25,
  color: (u, v, h) => { const board = noise(Math.floor(v * 12) * 3.7, 4.2); const k = 0.62 + board * 0.3 + (h - 0.6) * 0.5 + (fbm(u * 5, v * 90, 3) - 0.5) * 0.25; return [k, k * 0.96, k * 0.9]; },
  rough: (_, __, h) => 0.32 + (0.7 - h) * 0.5,
});
const scuffSkin = () => surface('canoa-pintura', { size: 512, depth: 1.5, height: (u, v) => fbm(u * 8, v * 40, 4), color: (u, v) => { const k = 0.94 - clamp((fbm(u * 9, v * 60, 5) - 0.62) * 5, 0, 0.35); return [k, k, k]; }, rough: (u, v) => 0.25 + fbm(u * 7, v * 9, 4) * 0.4 });

interface Craft { hull: string; trim: string; timber?: boolean; stripe?: string; who: Outfit }
const CRAFTS: Record<string, Craft> = {
  castor: { hull: '#b87a44', trim: '#6c4224', timber: true, who: { top: '#38506c', trousers: '#4c4a40', vest: '#b8402a', head: 'helmet', headColor: '#e4e0d4', skin: '#c89070', hair: '#4c2c18' } },
  rana: { hull: '#a8b438', trim: '#24282a', stripe: '#24282a', who: { top: '#24282a', trousers: '#34383a', vest: '#c87a24', head: 'helmet', headColor: '#a8b438', skin: '#8c5c40' } },
  alce: { hull: '#7c2a20', trim: '#c8a878', stripe: '#d8d0bc', who: { top: '#7c3024', trousers: '#4c4434', vest: '#5c6444', head: 'beanie', headColor: '#3c4430', skin: '#d0a084', hair: '#7c4c28', bulk: 1.12 } },
  mapache: { hull: '#1c1e22', trim: '#8c9094', stripe: '#c8ccd0', who: { top: '#1c1e22', trousers: '#1c1e22', vest: '#5c646c', head: 'helmet', headColor: '#24262a', goggles: '#2c3034', skin: '#d8ac90' } },
  panda: { hull: '#e0dcd0', trim: '#2c4c3c', stripe: '#2c5c44', who: { top: '#e0dcd0', trousers: '#2c3430', vest: '#2c5c44', head: 'cap', headColor: '#2c5c44', skin: '#d8b090', hair: '#141212' } },
  cocodrilo: { hull: '#c8682c', trim: '#24282a', stripe: '#e8dcc0', who: { top: '#3c5c4c', trousers: '#3c3c34', vest: '#d0982c', head: 'helmet', headColor: '#c8682c', skin: '#6c4430' } },
  vikinga: { hull: '#8c5c34', trim: '#3c2c1c', timber: true, stripe: '#7c2c20', who: { top: '#8c94a0', trousers: '#4c3c30', vest: '#34506c', head: 'hair', hair: '#c8a05c', skin: '#e0b498' } },
  yeti: { hull: '#3c84a4', trim: '#e0e8ec', stripe: '#e0e8ec', who: { top: '#24445c', trousers: '#1c2c3c', vest: '#c8d0d4', head: 'beanie', headColor: '#a43424', goggles: '#c8782c', skin: '#d0a080', bulk: 1.08 } },
};
const LONG = 2.05;
/** Media manga y borda en cada punto de la eslora. */
const beam = (t: number) => 0.47 * (1 - Math.abs(t) ** 2.7) + 0.012;
const rim = (t: number) => 0.33 + 0.24 * Math.abs(t) ** 3.4;
function shell(scale: number, colors: { hull: string; trim: string; stripe?: string }): Piece {
  const geometry = new PlaneGeometry(1, 1, 60, 30);
  const spots = geometry.getAttribute('position');
  const [hull, trim, stripe] = [new Color(colors.hull), new Color(colors.trim), new Color(colors.stripe ?? colors.hull)];
  const paint = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    const [t, v] = [spots.getX(i) * 2, spots.getY(i) * 2];
    const a = Math.abs(v) * Math.PI * 0.5;
    const y = -0.16 + 0.1 * Math.abs(t) ** 5 + (rim(t) + 0.16) * (1 - Math.cos(a)) ** 0.85;
    spots.setXYZ(i, Math.sign(v) * beam(t) * Math.sin(a) ** 0.62 * scale, y + (1 - scale) * 0.3, t * LONG * lerp(0.93, 1, Math.abs(v)) * lerp(1, scale, 0.5));
    (Math.abs(v) > 0.93 ? trim : Math.abs(v) > 0.76 && Math.abs(v) < 0.82 ? stripe : hull).toArray(paint, i * 3);
  }
  geometry.setAttribute('tint', new BufferAttribute(paint, 3)).computeVertexNormals();
  const flat = geometry.toNonIndexed();
  const kept = flat.getAttribute('tint');
  const made = piece(flat, {}, true);
  made.setAttribute('color', kept);
  return made;
}

/** Canoa con quien rema; avanza hacia -z. */
export class Canoe {
  readonly group = new Group();
  readonly rower: Figure;
  readonly paddle = new Group();
  constructor(id: string) {
    const craft = CRAFTS[id] ?? CRAFTS.castor!;
    const skin = craft.timber ? plankSkin() : scuffSkin();
    const outside = new MeshPhysicalMaterial({ map: skin.map, normalMap: skin.normalMap, normalScale: new Vector2(0.5, 0.5), roughnessMap: skin.roughnessMap, roughness: 1, clearcoat: 0.7, clearcoatRoughness: 0.18, side: DoubleSide, vertexColors: true });
    const boards = plankSkin();
    const timber = new MeshStandardMaterial({ map: boards.map, normalMap: boards.normalMap, roughness: 0.55, side: DoubleSide, vertexColors: true });
    const plain = new MeshStandardMaterial({ roughness: 0.45, vertexColors: true });
    const rails = [-1, 1].map((k) => cable(Array.from({ length: 13 }, (_, i) => { const t = -0.985 + (i / 12) * 1.97; return [k * beam(t), rim(t), t * LONG] as const; }), 0.022, { color: craft.trim }));
    const parts = new Prop(this.group, [
      { pieces: [shell(1, craft)], material: outside },
      { pieces: [shell(0.95, { hull: '#c8965c', trim: '#c8965c' }), ...[-0.62, -0.05, 0.5].map((t) => slab(beam(t) * 1.95, 0.035, 0.13, 0.012, { at: [0, rim(t) - 0.03, t * LONG], color: '#c89460' })), ...Array.from({ length: 11 }, (_, i) => { const t = -0.75 + i * 0.15; return slab(beam(t) * 1.25, 0.02, 0.035, 0.006, { at: [0, -0.1, t * LONG], color: '#a87444' }); })], material: timber },
      { pieces: [...rails, ...[-1, 1].map((k) => slab(0.17, 0.03, 0.3, 0.012, { at: [0, rim(k * 0.9) + 0.01, k * 0.9 * LONG], turn: [k * -0.28, 0, 0], color: craft.trim })), pill(0.13, 0.36, { at: [0.12, 0.06, 1.05], turn: [0, 0, 1.4], color: '#c87a24' }), rod(0.133, 0.133, 0.05, { at: [0.12, 0.06, 1.05], turn: [0, 0, 1.4], color: '#1c1e20' })], material: plain },
    ]);
    parts.begin();
    parts.put(0, 0, 0);
    parts.flush();
    this.rower = new Figure(craft.who);
    this.rower.group.position.set(0, 0.02, 0.28);
    const blade = (k: number) => piece(new SphereGeometry(0.12, 20, 12), { at: [k * 1.02, 0, 0], scale: [1.75, 0.82, 0.13], turn: [k * 0.4, 0, 0], color: craft.stripe ?? craft.hull });
    const stick = new Mesh(join([rod(0.017, 0.017, 1.9, { turn: [0, 0, Math.PI / 2], color: '#c89a64' }), blade(1), blade(-1)]), plain);
    stick.castShadow = true;
    this.paddle.add(stick);
    this.group.add(this.rower.group, this.paddle);
  }
  /** `stroke` es la fase de la remada; `turn`, hacia dónde se inclina. */
  pose(stroke: number, turn: number) {
    const dip = Math.sin(stroke);
    const sweep = Math.cos(stroke);
    const { paddle, rower } = this;
    paddle.position.set(dip * 0.06, 0.66 + Math.abs(dip) * 0.03, -0.2);
    paddle.rotation.set(0, sweep * 0.5 * Math.sign(1), -dip * 0.62, 'YXZ');
    paddle.updateMatrix();
    const hand = (k: number) => {
      const [c, s, cy, sy] = [Math.cos(paddle.rotation.z), Math.sin(paddle.rotation.z), Math.cos(paddle.rotation.y), Math.sin(paddle.rotation.y)];
      const x = k * 0.31 * c;
      return [paddle.position.x + x * cy, paddle.position.y + k * 0.31 * s, paddle.position.z - x * sy - 0.28] as const;
    };
    rower.pose({ hip: [0, 0.16, 0], lean: [0.2 + Math.abs(sweep) * 0.06, -sweep * 0.3, -turn * 0.16 + dip * 0.05], hands: [hand(-1), hand(1)], feet: [[-0.2, -0.04, 0.34], [0.2, -0.04, 0.34]], knees: 0.12, elbows: 0.7, look: [-0.05, -turn * 0.3], toes: -1.2 });
  }
}

const signs = () => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e8e4d8';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#24282a';
  ctx.beginPath();
  ctx.moveTo(64, 104);
  ctx.lineTo(26, 48);
  ctx.lineTo(48, 48);
  ctx.lineTo(48, 22);
  ctx.lineTo(80, 22);
  ctx.lineTo(80, 48);
  ctx.lineTo(102, 48);
  ctx.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};
/** Dibujo que corre sobre el agua: remolino o corriente rápida. */
const drawn = (body: string) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { time: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -2,
  vertexShader: 'varying vec2 at; void main() { at = uv * 2. - 1.; mat4 m = mat4(1.);\n#ifdef USE_INSTANCING\nm = instanceMatrix;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * m * vec4(position, 1.); }',
  fragmentShader: `uniform float time; varying vec2 at;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() { ${body}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`,
});
const flatSheet = (w: number, h: number) => piece(new PlaneGeometry(w, h).rotateX(-Math.PI / 2), {}, true);
function trout(): Piece {
  const body = new SphereGeometry(0.34, 28, 16);
  const spots = body.getAttribute('position');
  const tints = new Float32Array(spots.count * 3);
  const [back, side, pink] = [new Color('#5c6440'), new Color('#f0ece0'), new Color('#d87c68')];
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const thin = z > 0 ? 1 - (z / 0.34) ** 2 * 0.72 : 1;
    back.clone().lerp(side, clamp(0.7 - y * 5, 0, 1)).lerp(pink, Math.max(0, 1 - Math.abs(y) * 14) * 0.7).multiplyScalar(y > 0.02 && noise(x * 40, y * 40, z * 40) > 0.7 ? 0.35 : 1).toArray(tints, i * 3);
    spots.setXYZ(i, x * 0.3 * thin, y * 0.4 * thin, z * 1.45);
  }
  body.setAttribute('tint', new BufferAttribute(tints, 3)).computeVertexNormals();
  const flat = body.toNonIndexed();
  const kept = flat.getAttribute('tint');
  const made = piece(flat);
  made.setAttribute('color', kept);
  const fin = (at: readonly [number, number, number], turn: readonly [number, number, number], s = 1) => spike(0.09 * s, 0.24 * s, { at, turn, scale: [0.16, 1, 1], color: '#6c6444' }, 8);
  return join([made, fin([0, 0.09, 0.57], [-2.1, 0, 0], 1.6), fin([0, -0.09, 0.57], [-1.05, 0, 0], 1.6), fin([0, 0.19, 0], [0.6, 0, 0], 0.8), fin([0, -0.17, 0.12], [2.5, 0, 0], 0.7)]);
}
function crocodile(): Piece[] {
  const [hide, dark] = ['#5c6044', '#3c4030'];
  const parts: Piece[] = [stone(0.4, 0.12, 3, 5, { at: [0.2, 0.02, 0], scale: [2.5, 0.62, 1.05], color: hide }), stone(0.26, 0.1, 5, 5, { at: [-0.85, 0.06, 0], scale: [1.35, 0.72, 0.95], color: hide }), slab(0.95, 0.13, 0.27, 0.055, { at: [-1.42, 0.05, 0], color: hide }), slab(0.93, 0.08, 0.25, 0.035, { at: [-1.4, -0.04, 0], color: '#8c8c6c' }), stone(0.09, 0.1, 6, 4, { at: [-1.86, 0.12, 0], color: dark })];
  for (const k of [-1, 1]) parts.push(orb(0.075, { at: [-0.98, 0.25, k * 0.13], color: hide }), orb(0.036, { at: [-1.03, 0.265, k * 0.165], color: '#c8a83c' }));
  for (let i = 0; i < 4; i++) parts.push(stone(0.24 - i * 0.045, 0.1, i + 7, 4, { at: [1.1 + i * 0.36, 0.02, Math.sin(i * 0.9) * 0.1], scale: [1.35, 0.6, 0.72], color: hide }));
  for (let i = 0; i < 15; i++) for (const k of i < 9 ? [-0.13, 0, 0.13] : [0]) parts.push(spike(0.05, 0.13, { at: [-0.5 + i * 0.19, 0.27 - Math.max(0, i - 6) * 0.022 - Math.abs(k) * 0.2, k], turn: [0, 0, -0.5], color: dark }, 5));
  return parts;
}

export class Valley extends StudioWorld {
  readonly bits;
  readonly heaven = new Heaven(100);
  readonly water;
  private readonly land;
  private readonly surf;
  private readonly whirl = drawn(`float r = length(at), a = atan(at.y, at.x); float turnd = a * 3. + log(r + .06) * 6. + time * 5.;
    float arm = smoothstep(.35, 1., sin(turnd) * .5 + .5 + (soft(at * 7. + time) - .5) * .5) * smoothstep(1., .55, r) * smoothstep(.06, .3, r);
    float hole = smoothstep(.42, 0., r);
    gl_FragColor = vec4(mix(vec3(.72, .82, .82), vec3(.005, .02, .025), hole), max(arm * (.25 + .5 * soft(at * 16. + time * 2.)), hole * .85) );`);
  private readonly rush = drawn(`float v = fract(at.y * 1.5 - abs(at.x) * .55 + time * 1.6); float mark = smoothstep(.0, .12, v) * smoothstep(.52, .4, v);
    float edge = smoothstep(1., .72, abs(at.x)) * smoothstep(1., .7, abs(at.y));
    gl_FragColor = vec4(vec3(1.5, .95, .35), mark * edge * (.2 + .7 * soft(at * vec2(14., 7.) + time * 3.)));`);

  constructor(river: River) {
    super({ mood: MOODS[0]!, near: 46, far: 90, sun: [-15, 20, 9], shadow: 26, detail: 2048 });
    const s = this.scene;
    this.look = LOOK;
    this.surroundings = studio(dome('#5c8cb8', '#c4d0d4', '#4c5438', 1), [[[-60, 60, -20], 26, 26, '#fff0d8', 5]]);
    this.mirror = new Mirror();
    this.water = waterSkin(this.mirror, { deep: WATERS[0][0], shallow: WATERS[0][1], scale: 0.24, choppy: 0.42, flow: [0, -4.6], gloss: 0.12 });
    this.land = new Ribbon(terrain(soil(), cliffSkin(), { scale: 0.24, steep: [0.2, 0.42] }), { rows: 105, cols: COLS, step: 1 }, shapeLand(river));
    this.surf = new Ribbon(this.water.material, { rows: 206, cols: WIDE, step: 0.5 }, shapeWater(river));
    this.mirror.hidden.push(this.surf.mesh);
    this.land.mesh.castShadow = true;
    s.add(this.heaven, this.land.mesh, this.surf.mesh);

    const cliff = cliffSkin();
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const rocky = (roughness = 0.75) => new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, roughness, vertexColors: true });
    const frozen = new MeshPhysicalMaterial({ color: '#a8d4e4', roughness: 0.18, clearcoat: 0.8, normalMap: cliff.normalMap, normalScale: new Vector2(0.4, 0.4), emissive: '#0c3a50', emissiveIntensity: 0.3, vertexColors: true });
    const [pine, snowy, broad, palm] = [pineTree(false), pineTree(true), broadTree(), palmTree()];
    const bark = wood();
    this.bits = {
      pine: new Prop(s, [{ pieces: pine.trunk, material: bark }, { pieces: pine.leaves, material: foliage('pine'), tint: true }], 130),
      frost: new Prop(s, [{ pieces: snowy.trunk, material: bark }, { pieces: snowy.leaves, material: foliage('frost') }], 90),
      broad: new Prop(s, [{ pieces: broad.trunk, material: bark }, { pieces: broad.leaves, material: foliage('bush'), tint: true }], 110),
      palm: new Prop(s, [{ pieces: palm.trunk, material: bark }, { pieces: palm.leaves, material: foliage('palm') }], 50),
      grass: new Prop(s, [{ shadow: false, tint: true, pieces: tuft('grass'), material: foliage('grass') }], 420),
      bush: new Prop(s, [{ tint: true, pieces: tuft('bush'), material: foliage('bush') }], 150),
      pebble: new Prop(s, [{ tint: true, pieces: [stone(0.5, 0.4, 3, 4, { scale: [1.2, 0.7, 1] }), stone(0.28, 0.4, 7, 3, { at: [0.6, -0.05, 0.3] }), stone(0.2, 0.4, 9, 3, { at: [-0.5, -0.05, 0.42] })], material: rocky() }], 260),
      rock: new Prop(s, [{ tint: true, pieces: [stone(1, 0.42, 4, 7, { at: [0, 0.15, 0], scale: [1.02, 0.95, 1.05] }), stone(0.5, 0.45, 9, 5, { at: [0.62, 0.02, 0.5] })], material: rocky(0.4) }], 40),
      berg: new Prop(s, [{ pieces: [stone(1, 0.55, 6, 8, { at: [0, 0.3, 0], scale: [1, 1.1, 1] })], material: frozen }], 24),
      log: new Prop(s, [
        { pieces: [cable([[-1.75, 0.1, 0], [-0.6, 0.16, 0.05], [0.6, 0.12, -0.05], [1.75, 0.16, 0]], 0.34), cable([[0.5, 0.3, 0], [0.75, 0.75, 0.1], [0.7, 1.05, 0.22]], 0.08), cable([[-0.7, 0.3, 0], [-0.95, 0.62, -0.2]], 0.07)], material: bark },
        { pieces: [-1, 1].map((k) => rod(0.31, 0.31, 0.06, { at: [k * 1.76, k > 0 ? 0.16 : 0.1, 0], turn: [0, 0, Math.PI / 2], color: '#c8a070' })), material: std('#ffffff', 0.85) },
      ], 12),
      croc: new Prop(s, [{ pieces: crocodile(), material: new MeshPhysicalMaterial({ normalMap: cliff.normalMap, normalScale: new Vector2(0.6, 0.6), roughness: 0.45, clearcoat: 0.6, vertexColors: true }) }], 10),
      floe: new Prop(s, [{ pieces: [stone(1.3, 0.3, 2, 7, { scale: [1.1, 0.22, 0.75] }), stone(0.5, 0.5, 8, 6, { at: [0.3, 0.22, 0], scale: [1, 0.7, 0.8] })], material: frozen }], 10),
      fish: new Prop(s, [{ pieces: [trout()], material: new MeshPhysicalMaterial({ roughness: 0.24, metalness: 0.35, clearcoat: 1, side: DoubleSide, vertexColors: true }) }], 60),
      gate: new Prop(s, [
        { pieces: [-1, 1].flatMap((k) => Array.from({ length: 6 }, (_, i) => rod(0.05, 0.05, 0.36, { at: [k * 1.6, 0.42 + i * 0.36, 0], color: i % 2 ? '#e4e2da' : '#b3261d' }, 14))), material: std('#ffffff', 0.4) },
        { pieces: [strut([-1.9, 2.62, 0], [1.9, 2.62, 0], 0.03), ...[-1, 1].map((k) => strut([k * 1.6, 2.4, 0], [k * 1.6, 2.62, 0], 0.012))], material: std('#8c9094', 0.4, 0.8) },
      ], 14),
      lamp: new Prop(s, [{ tint: true, shadow: false, pieces: [slab(0.62, 0.4, 0.03, 0.01, { at: [0, 2.9, 0] })], material: std('#ffffff', 0.5) }], 14),
      wire: new Prop(s, [{ shadow: false, pieces: [block(1, 0.018, 0.018)], material: std('#3c4044', 0.5, 0.6) }], 14),
      board: new Prop(s, [{ pieces: [piece(new PlaneGeometry(0.34, 0.34), { at: [0, 2.9, 0.022] }, true)], material: new MeshStandardMaterial({ map: signs(), roughness: 0.6 }), shadow: false }], 14),
      post: new Prop(s, [{ pieces: [rod(0.07, 0.09, 4.6, { at: [0, 1.4, 0] })], material: bark }], 28),
      swirl: new Prop(s, [{ shadow: false, pieces: [flatSheet(5, 5)], material: this.whirl }], 8),
      rush: new Prop(s, [{ shadow: false, pieces: [flatSheet(2.3, 4.4)], material: this.rush }], 8),
      ring: new Prop(s, [{ pieces: [ring(0.46, 0.13, { turn: [Math.PI / 2, 0, 0], color: '#d0541c' }), ...[0, 1, 2, 3].map((i) => ring(0.46, 0.134, { turn: [Math.PI / 2, 0, i * 1.571 + 0.6], color: '#e8e4da' }, 0.4))], material: std('#ffffff', 0.5) }, { pieces: [ring(0.62, 0.012, { turn: [Math.PI / 2, 0, 0], color: '#c8b890' })], material: std('#ffffff', 0.9) }], 6),
      bridge: new Prop(s, [
        { pieces: [...Array.from({ length: 44 }, (_, i) => slab(0.38, 0.07, 1.5, 0.015, { at: [-9.6 + i * 0.446, 4.5 - Math.cos((i / 43 - 0.5) * 3) * 0.55, 0], turn: [0, (noise(i, 2.5) - 0.5) * 0.08, 0] })), ...[-9.9, 9.9].flatMap((x) => [-0.8, 0.8].map((z) => rod(0.13, 0.16, 7, { at: [x, 2.4, z] })))], material: bark },
        { pieces: [-0.76, 0.76].flatMap((z) => [cable([[-9.9, 5.6, z], [-5, 5.05, z], [0, 4.85, z], [5, 5.05, z], [9.9, 5.6, z]], 0.03), ...Array.from({ length: 15 }, (_, i) => { const x = -8.4 + i * 1.2; const k = Math.cos((x / 9.8) * 1.5); return strut([x, 4.5 - k * 0.52, z], [x, 5.62 - k * 0.76, z], 0.012); })]), material: std('#8c7854', 0.95) },
      ], 3),
      camp: new Prop(s, [
        { pieces: [-1, 1].map((k) => slab(2.4, 0.03, 2.6, 0.01, { at: [k * 0.72, 0.86, 0], turn: [0, 0, -k * 0.94], color: '#c8b48c' })), material: new MeshStandardMaterial({ normalMap: soil().normalMap, normalScale: new Vector2(0.15, 0.15), roughness: 0.95, side: DoubleSide, vertexColors: true }) },
        { pieces: [strut([0, 1.82, -1.5], [0, 1.82, 1.5], 0.03), ...[-1.3, 1.3].map((z) => strut([0, 0, z], [0, 1.85, z], 0.03)), ...[0, 1, 2, 3].map((i) => rod(0.07, 0.07, 0.8, { at: [2.6, 0.12, 0.8], turn: [1.35, i * 0.8, 0] }))], material: bark },
        { pieces: Array.from({ length: 9 }, (_, i) => stone(0.16, 0.4, i, 3, { at: [2.6 + Math.cos(i * 0.7) * 0.6, 0.06, 0.8 + Math.sin(i * 0.7) * 0.6], color: '#7c7c78' })), material: rocky() },
      ], 4),
    };
  }
  begin(river: River, d: number, time: number) {
    const [a, b, t] = zoneAt(d);
    this.blend(MOODS[a]!, MOODS[b]!, t);
    this.heaven.blend(SKIES[a]!, SKIES[b]!, t, this.sky);
    this.heaven.position.set(river.center(d), river.level(d), -d);
    this.heaven.update(time);
    const { uniforms } = this.water;
    uniforms.deep.value.set(WATERS[a]![0]).lerp(MIX.set(WATERS[b]![0]), t);
    uniforms.shallow.value.set(WATERS[a]![1]).lerp(MIX.set(WATERS[b]![1]), t);
    uniforms.waterTime.value = this.whirl.uniforms.time!.value = this.rush.uniforms.time!.value = time;
    this.mirror!.uniforms.mirrorLevel.value = river.level(d + 5);
    this.land.update(d - 14);
    this.surf.update(d - 14);
    for (const prop of Object.values(this.bits)) prop.begin();
  }
  flush() { for (const prop of Object.values(this.bits)) prop.flush(); }
}
const MIX = new Color();
