import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import { clamp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cut, dome, fbm, fitted, halo, noise, orb, piece, print, Prop, ring, rod, slab, stone, strut, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Tone, Triple } from '@/game-kit/studio';
import { broadTree, foliage, tuft } from '@/game-kit/studio/nature';

export const COLD = '#0c78c0';
export const HOT = '#cc2c10';
export const MIXED = '#94823c';
const TAU = Math.PI * 2;
/** Baño, cocina, jardín, barco y balneario. */
export const MOODS: readonly Mood[] = [
  { sky: '#8fa4a8', above: '#dce8ec', below: '#8c8c84', sun: '#fff4e0', ambient: 1, power: 2.7 },
  { sky: '#a48c70', above: '#f0dcc0', below: '#8c705c', sun: '#ffdcac', ambient: 0.95, power: 2.8 },
  { sky: '#8c9c80', above: '#dce8dc', below: '#6c705c', sun: '#ffecc4', ambient: 1, power: 3 },
  { sky: '#74868c', above: '#d0e0ec', below: '#7c6c5c', sun: '#fff0d4', ambient: 1, power: 2.9 },
  { sky: '#5c6460', above: '#c4d0c8', below: '#5c5044', sun: '#ffd8a8', ambient: 0.95, power: 2.3 },
];
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.1, threshold: 1.1, vignette: 0.38, grain: 0.03, contrast: 1.07, saturation: 0.95, ...extra });
export const LOOKS: readonly Look[] = [look(0.92), look(0.94), look(0.92), look(0.94), look(1.05)];
/** Bastidor y chapas del tablero en cada sitio. */
export const ROOMS = [
  { rim: '#38505c', bed: '#1c282e', plate: '#50646c' }, { rim: '#5c3428', bed: '#281c18', plate: '#6c5448' }, { rim: '#34483c', bed: '#1c241c', plate: '#54604c' },
  { rim: '#2c4054', bed: '#161e28', plate: '#4c5c6c' }, { rim: '#4c4438', bed: '#201c18', plate: '#5c584c' },
] as const;
/** Acabado de los racores: color, metal y aspereza. */
const FINISH: Record<string, readonly [string, number, number]> = {
  gorra: ['#c87c54', 1, 0.28], pato: ['#d0a850', 1, 0.24], buzo: ['#b8bcc0', 1, 0.36], chef: ['#ece8dc', 0, 0.2],
  capitan: ['#9c6c3c', 1, 0.42], flor: ['#6ca490', 0.25, 0.7], lava: ['#587ca4', 1, 0.24], hielo: ['#e8eef0', 1, 0.06],
};

/** Losas de `n` por lado: distancia a la junta y número de losa. */
const slabs = (u: number, v: number, n: number) => {
  const [x, y] = [u * n, v * n];
  return { gap: Math.min(x % 1, 1 - (x % 1), y % 1, 1 - (y % 1)), id: Math.floor(x) + Math.floor(y) * 7.3, odd: (Math.floor(x) + Math.floor(y)) % 2 === 1 };
};
const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
const FLOORS = [
  () => surface('gotera-bano', {
    size: 1024, depth: 5, height: (u, v) => clamp(slabs(u, v, 8).gap * 26, 0, 0.7) + noise(slabs(u, v, 8).id, 3) * 0.04 + fbm(u * 6, v * 6, 2, { period: 6 }) * 0.1,
    color: (u, v, h) => { const { gap, id } = slabs(u, v, 8); return gap < 0.022 ? times(tone('#6c706c'), 0.8 + h * 0.3) : times(tone('#b8c0bc'), 0.88 + noise(id, 9) * 0.14 + (fbm(u * 5, v * 5, 4, { period: 5 }) - 0.5) * 0.16); },
    rough: (u, v) => (slabs(u, v, 8).gap < 0.022 ? 0.9 : 0.24),
  }),
  () => surface('gotera-cocina', {
    size: 1024, depth: 4, height: (u, v) => clamp(slabs(u, v, 6).gap * 40, 0, 0.6) + fbm(u * 40, v * 40, 3, { period: 40 }) * 0.12,
    color: (u, v) => {
      const { gap, id, odd } = slabs(u, v, 6);
      const worn = 0.82 + noise(id, 5) * 0.16 + (fbm(u * 7, v * 7, 5, { period: 7 }) - 0.5) * 0.42;
      return gap < 0.012 ? tone('#5c5046') : times(tone(odd ? '#8c5440' : '#c0b094'), worn);
    },
    rough: (u, v, h) => (slabs(u, v, 6).gap < 0.012 ? 0.95 : 0.42 + h * 0.2),
  }),
  () => surface('gotera-jardin', {
    size: 1024, depth: 7,
    height: (u, v) => { const [x, y] = [u + (noise(u * 9, v * 9, 1, 9) - 0.5) * 0.02, v + (noise(u * 9, v * 9, 5, 9) - 0.5) * 0.02]; return clamp(slabs(Math.abs(x) % 1, Math.abs(y) % 1, 4).gap * 14, 0, 0.6) + fbm(u * 24, v * 24, 4, { period: 24 }) * 0.32; },
    color: (u, v, h) => {
      const moss = clamp((0.42 - h) * 4 + (fbm(u * 5, v * 5, 4, { period: 5, z: 3 }) - 0.55) * 1.6, 0, 1);
      return blendTone(times(tone('#948c7c'), 0.66 + h * 0.4 + (noise(slabs(u, v, 4).id, 6) - 0.5) * 0.24), times(tone('#5c5c3c'), 0.6 + noise(u * 160, v * 160, 2, 160) * 0.6), moss * 0.8);
    },
  }),
  () => surface('gotera-cubierta', {
    size: 1024, depth: 4, height: (u, v) => { const x = (u * 12) % 1; return Math.min(x, 1 - x) < 0.035 ? 0.2 : 0.6 + fbm(u * 90, v * 4, 3, { period: 0, z: Math.floor(u * 12) }) * 0.24; },
    color: (u, v, h) => {
      const [x, id] = [(u * 12) % 1, Math.floor(u * 12)];
      const end = (v * 1.5 + noise(id, 8)) % 1;
      return Math.min(x, 1 - x) < 0.035 || end < 0.004 ? tone('#201c18') : times(blendTone(tone('#7c5838'), tone('#b89468'), clamp((h - 0.6) * 5, 0, 1)), 0.84 + noise(id, 2) * 0.24);
    },
    rough: () => 0.62,
  }),
  () => surface('gotera-balneario', {
    size: 1024, depth: 5, height: (u, v) => { const row = Math.floor(v * 8); const { gap } = slabs((u + row * 0.17) % 1, v, 8); return clamp(gap * 24, 0, 0.55) + fbm(u * 14, v * 26, 4, { period: 0 }) * 0.3; },
    color: (u, v, h) => times(blendTone(tone('#3c4442'), tone('#707870'), clamp((h - 0.45) * 2.2, 0, 1)), 0.82 + noise(Math.floor(v * 8), Math.floor(((u + Math.floor(v * 8) * 0.17) % 1) * 8)) * 0.3),
    rough: (_, __, h) => 0.3 + h * 0.4,
  }),
] as const;
/** Chapa cepillada con desgaste. */
const brushed = () => surface('gotera-chapa', {
  size: 512, depth: 1.6, height: (u, v) => fbm(u * 3, v * 170, 2, { period: 0 }) * 0.5 + fbm(u * 6, v * 6, 4, { period: 6 }) * 0.5,
  color: (u, v) => times([1, 1, 1], 0.76 + fbm(u * 7, v * 7, 5, { period: 7, z: 2 }) * 0.44), rough: (_, __, h) => 0.36 + h * 0.36,
});
const rusted = () => surface('gotera-oxido', {
  size: 256, depth: 6, height: (u, v) => fbm(u * 12, v * 12, 5, { period: 12 }), color: (_, __, h) => blendTone(tone('#4c2c1c'), tone('#b8683c'), clamp((h - 0.25) * 1.9, 0, 1)),
});
/** Chapita esmaltada: una gota para la fría, tres vahos para la caliente. */
const tag = (hot: boolean) => print(`gotera-placa-${hot}`, 96, 96, (ctx) => {
  ctx.fillStyle = hot ? '#b03820' : '#1c6c9c';
  ctx.fillRect(0, 0, 96, 96);
  ctx.strokeStyle = ctx.fillStyle = '#f0ece0';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 84, 84);
  ctx.beginPath();
  if (hot) {
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (const x of [28, 48, 68]) { ctx.moveTo(x, 76); ctx.bezierCurveTo(x - 16, 58, x + 16, 40, x, 20); }
    ctx.stroke();
    return;
  } else { ctx.moveTo(48, 16); ctx.bezierCurveTo(54, 34, 70, 46, 70, 60); ctx.bezierCurveTo(70, 84, 26, 84, 26, 60); ctx.bezierCurveTo(26, 46, 42, 34, 48, 16); }
  ctx.fill();
});
const around = (n: number, make: (x: number, z: number, a: number) => Piece[]) => Array.from({ length: n }, (_, i) => make(Math.cos((i / n) * TAU), Math.sin((i / n) * TAU), (i / n) * TAU)).flat();
/** Tubo tumbado: nace en el centro de la casilla y sale hacia +z. */
const lying = (r: number, from: number, to: number, pose: { color?: string } = {}) => rod(r, r, to - from, { ...pose, at: [0, 0, (from + to) / 2], turn: [Math.PI / 2, 0, 0] }, 24);
const gearShape = (teeth: number, inner: number, outer: number) => Array.from({ length: teeth * 4 }, (_, i) => { const a = (i / (teeth * 4)) * TAU; const r = i % 4 < 2 ? outer : inner; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
const flat: Triple = [-Math.PI / 2, 0, 0];

/** Lo que espera agua en cada boca. `fill` es dónde se ve subir: radio, altura vacía y altura llena. */
export const FILLS: readonly ({ r: number; low: number; high: number; long?: number } | null)[] = [
  { r: 0.165, low: 0.1, high: 0.4 }, null, { r: 0.24, low: 0.24, high: 0.32 }, { r: 0.15, low: 0.08, high: 0.34 },
  { r: 0.17, low: 0.1, high: 0.28 }, null, null, { r: 0.2, low: 0.16, high: 0.26, long: 1.5 },
];
/** Llave de compuerta con volante. */
const handwheel = (): Piece[] => [ring(0.27, 0.036, { at: [0, 0.62, 0], turn: flat }), orb(0.07, { at: [0, 0.62, 0], scale: [1, 0.6, 1] }), ...around(5, (x, z) => [strut([0, 0.62, 0], [x * 0.26, 0.62, z * 0.26], 0.022)])];
/** Llave inglesa, tumbada. */
const wrench = (): Piece[] => [
  cut([[-0.09, -1.25], [0.09, -1.25], [0.13, 0.55], [0.34, 0.72], [0.36, 1.16], [0.2, 1.2], [0.14, 0.86], [-0.1, 0.8], [-0.13, 1.05], [-0.27, 1.02], [-0.3, 0.7], [-0.13, 0.5]], 0.09, 0.02, { turn: flat }),
  rod(0.075, 0.075, 0.14, { at: [0.02, 0.02, -0.62], turn: [0, 0, Math.PI / 2] }, 14), ring(0.07, 0.025, { at: [0, 0, 1.15], turn: flat }),
];
const toolbox = () => ({
  body: [slab(1.9, 0.62, 0.86, 0.04, { at: [0, 0.31, 0] }), slab(1.94, 0.05, 0.9, 0.02, { at: [0, 0.62, 0] }), slab(1.8, 0.05, 0.5, 0.02, { at: [0, 0.98, -0.56], turn: [-0.9, 0, 0] })],
  metal: [strut([-0.6, 0.62, 0], [-0.6, 0.98, 0], 0.025), strut([0.6, 0.62, 0], [0.6, 0.98, 0], 0.025), rod(0.035, 0.035, 1.24, { at: [0, 0.98, 0], turn: [0, 0, Math.PI / 2] }), ...[-0.55, 0.55].map((x) => slab(0.16, 0.2, 0.03, 0.01, { at: [x, 0.52, 0.45] })), rod(0.05, 0.05, 1.1, { at: [0.1, 0.68, 0.2], turn: [0, 0.2, Math.PI / 2] }), ...[0, 1, 2].map((i) => rod(0.03, 0.03, 0.7, { at: [-0.3 + i * 0.12, 0.68, -0.18 + i * 0.03], turn: [Math.PI / 2, 0, 0.5 + i * 0.2] }))],
});

export class House extends StudioWorld {
  readonly bits;
  /** Cuatro de agua fría y cuatro de caliente. */
  readonly ends: Prop[];
  readonly corner: Prop[];
  constructor(zone: number, skin: string) {
    super({ mood: MOODS[zone]!, near: 50, far: 110, sun: [-6, 13, 5], shadow: 11, detail: 2048 });
    this.look = LOOKS[zone]!;
    this.surroundings = studio(dome('#a8b8c0', '#c8c4b8', '#5c544c', 0.7), [[[-26, 40, -14], 26, 20, '#fff4e0', 5], [[30, 26, -34], 16, 34, '#e4eef4', 2.6], [[10, 44, 30], 44, 6, '#ffffff', 2]]);
    const s = this.scene;
    const [sheet, rust] = [brushed(), rusted()];
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const glazed = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, vertexColors: true });
    const [tint, metalness, roughness] = FINISH[skin] ?? FINISH.gorra!;
    const fitting = () => new MeshPhysicalMaterial({ color: tint, metalness, roughness, clearcoat: metalness ? 0 : 1, normalMap: metalness > 0.5 ? null : sheet.normalMap, vertexColors: true });
    const glass = () => new MeshPhysicalMaterial({ color: '#b4ccd0', roughness: 0.04, transparent: true, opacity: 0.23, depthWrite: false, clearcoat: 1, envMapIntensity: 1.7, vertexColors: true });
    const liquid = () => new MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, vertexColors: true });
    const rusty = () => new MeshStandardMaterial({ map: rust.map, normalMap: rust.normalMap, roughness: 1, metalness: 0.2, vertexColors: true });
    const steel = () => std('#a8acac', 0.32, 0.95);
    const clay = () => std('#a8603f', 0.9);
    const plate = (hot: boolean) => new Prop(s, [
      { pieces: [slab(0.27, 0.03, 0.27, 0.01, { at: [0, 0.015, 0] })], material: steel() },
      { pieces: [piece(new PlaneGeometry(0.235, 0.235), { at: [0, 0.033, 0], turn: flat }, true)], material: new MeshPhysicalMaterial({ map: tag(hot), roughness: 0.4, clearcoat: 1, vertexColors: true }) },
    ], 26);
    const make = (...layers: (readonly [Piece[], MeshStandardMaterial])[]) => new Prop(s, layers.map(([pieces, material]) => ({ pieces, material })), 26);

    this.ends = [
      // Vaso, maceta, lavabo y jarra.
      make([[turned([[0.13, 0.04], [0.17, 0.06], [0.2, 0.52], [0.185, 0.52], [0.16, 0.1], [0, 0.09]])], glass()], [[turned([[0, 0.02], [0.15, 0.02], [0.15, 0.06], [0, 0.07]])], steel()]),
      make([[turned([[0, 0.02], [0.17, 0.02], [0.23, 0.32], [0.26, 0.32], [0.26, 0.4], [0.22, 0.4], [0.2, 0.34], [0, 0.34]])], clay()], [Array.from({ length: 13 }, (_, i) => { const a = i * 2.4; const r = 0.1 + (i % 4) * 0.055; const h = 0.86 - r * 1.1; return [cable([[0, 0.32, 0], [Math.cos(a) * r * 0.5, h * 0.8, Math.sin(a) * r * 0.5], [Math.cos(a) * r, h, Math.sin(a) * r]], 0.009, { color: '#4c6c30' }), orb(0.085, { at: [Math.cos(a) * r * 1.15, h, Math.sin(a) * r * 1.15], turn: [Math.sin(a) * 0.7, -a, -0.5], scale: [1.35, 0.13, 0.75], color: i % 3 ? '#54783c' : '#7c9850' }, 10)]; }).flat(), std('#ffffff', 0.6)]),
      make([[turned([[0, 0.08], [0.14, 0.08], [0.17, 0.2], [0.29, 0.36], [0.33, 0.37], [0.33, 0.41], [0.29, 0.41], [0.25, 0.33], [0.16, 0.24], [0, 0.22]]), rod(0.1, 0.14, 0.12, { at: [0, 0.05, 0] })], glazed('#ece8e0')], [[cable([[0, 0.38, -0.3], [0, 0.66, -0.3], [0, 0.74, -0.2], [0, 0.7, -0.08], [0, 0.62, -0.07]], 0.028), rod(0.05, 0.05, 0.06, { at: [0, 0.42, -0.3] })], steel()]),
      make([[turned([[0.1, 0.03], [0.19, 0.05], [0.2, 0.3], [0.1, 0.5], [0.09, 0.62], [0.13, 0.7], [0.115, 0.7], [0.075, 0.62], [0.085, 0.5], [0.18, 0.29], [0.16, 0.08], [0, 0.07]])], glass()], [[turned([[0, 0.015], [0.16, 0.015], [0.16, 0.05], [0, 0.06]]), ring(0.095, 0.012, { at: [0, 0.6, 0], turn: flat })], steel()]),
      // Taza, tetera, radiador y bañera.
      make([[turned([[0, 0.05], [0.28, 0.08], [0.3, 0.1], [0.27, 0.1], [0, 0.07]]), turned([[0, 0.08], [0.1, 0.08], [0.17, 0.16], [0.21, 0.34], [0.195, 0.34], [0.15, 0.17], [0, 0.12]]), ring(0.075, 0.02, { at: [0.24, 0.24, 0], scale: [1, 1.2, 1] })], glazed('#e8e0d0')]),
      make([[turned([[0, 0.05], [0.16, 0.05], [0.24, 0.16], [0.25, 0.26], [0.18, 0.4], [0.1, 0.44], [0.11, 0.47], [0.04, 0.51], [0, 0.52]]), orb(0.035, { at: [0, 0.54, 0] }), cable([[0.2, 0.18, 0], [0.32, 0.26, 0], [0.35, 0.38, 0], [0.4, 0.42, 0]], 0.036)], glazed('#34545c')], [[cable([[-0.17, 0.4, 0], [-0.16, 0.66, 0], [0, 0.74, 0], [0.16, 0.66, 0], [0.17, 0.4, 0]], 0.016)], steel()]),
      make([Array.from({ length: 6 }, (_, i) => [slab(0.075, 0.6, 0.2, 0.035, { at: [-0.25 + i * 0.1, 0.38, 0] })]).flat().concat([rod(0.03, 0.03, 0.62, { at: [0, 0.16, 0], turn: [0, 0, Math.PI / 2] }), rod(0.03, 0.03, 0.62, { at: [0, 0.6, 0], turn: [0, 0, Math.PI / 2] }), ...[-0.25, 0.25].map((x) => block(0.05, 0.1, 0.16, { at: [x, 0.06, 0] }))]), glazed('#d4ccb8')]),
      make([[turned([[0, 0.1], [0.14, 0.1], [0.21, 0.2], [0.24, 0.34], [0.265, 0.36], [0.24, 0.38], [0.215, 0.35], [0.18, 0.2], [0, 0.14]], { scale: [1.45, 1, 1] })], glazed('#ece8e0')], [[...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cable([[x! * 0.17, 0.16, z! * 0.1], [x! * 0.24, 0.1, z! * 0.15], [x! * 0.22, 0.03, z! * 0.15]], 0.025)), cable([[-0.3, 0.36, 0], [-0.32, 0.54, 0], [-0.24, 0.58, 0], [-0.2, 0.52, 0]], 0.022)], std('#c0984c', 0.3, 1)]),
    ];
    const ground = FLOORS[zone]!();
    const floor = new MeshStandardMaterial({ map: ground.map, normalMap: ground.normalMap, roughnessMap: ground.roughnessMap, roughness: 1, vertexColors: true });
    const lay = piece(new PlaneGeometry(36, 36), { turn: flat }, true);
    const uv = lay.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.5, uv.getY(i) * 4.5);
    const coated = fitted(new MeshStandardMaterial({ map: sheet.map, normalMap: sheet.normalMap, roughnessMap: sheet.roughnessMap, roughness: 1, metalness: 0.35, vertexColors: true }), 0.4);
    const box = toolbox();
    this.bits = {
      floor: new Prop(s, [{ pieces: [lay], material: floor, shadow: false }]),
      slab: new Prop(s, [{ tint: true, pieces: [slab(1, 1, 1, 0.012)], material: coated }], 8),
      plate: new Prop(s, [{ tint: true, pieces: [slab(0.95, 0.08, 0.95, 0.02, { at: [0, -0.04, 0] })], material: new MeshStandardMaterial({ map: sheet.map, normalMap: sheet.normalMap, roughnessMap: sheet.roughnessMap, roughness: 1, metalness: 0.45, vertexColors: true }) }, { pieces: [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [rod(0.034, 0.04, 0.022, { at: [a! * 0.4, 0.008, b! * 0.4] }, 12), block(0.05, 0.006, 0.01, { at: [a! * 0.4, 0.02, b! * 0.4], turn: [0, a! + b! * 2, 0], color: '#383838' })]), material: steel() }], 49),
      // Sin tubo: tapa ciega atornillada.
      blank: new Prop(s, [{ tint: true, pieces: [slab(0.9, 0.12, 0.9, 0.03, { at: [0, 0.03, 0] }), slab(0.62, 0.05, 0.62, 0.02, { at: [0, 0.1, 0] })], material: coated }, { pieces: around(8, (x, z) => [rod(0.035, 0.035, 0.05, { at: [x * 0.38, 0.1, z * 0.38] }, 6)]), material: steel() }], 12),
      glass: new Prop(s, [{ shadow: false, pieces: [lying(0.15, 0.06, 0.42)], material: glass() }], 130),
      water: new Prop(s, [{ tint: true, shadow: false, pieces: [lying(0.118, 0, 0.47)], material: liquid() }], 130),
      flange: new Prop(s, [{ pieces: [rod(0.205, 0.205, 0.055, { at: [0, 0, 0.458], turn: [Math.PI / 2, 0, 0] }, 28), rod(0.17, 0.17, 0.09, { at: [0, 0, 0.4], turn: [Math.PI / 2, 0, 0] }, 28), ...around(6, (x, y) => [rod(0.02, 0.02, 0.03, { at: [x * 0.182, y * 0.182, 0.422], turn: [Math.PI / 2, 0, 0] }, 6)])], material: fitting() }], 130),
      crusty: new Prop(s, [{ pieces: [rod(0.215, 0.215, 0.065, { at: [0, 0, 0.455], turn: [Math.PI / 2, 0, 0] }, 28), rod(0.18, 0.18, 0.12, { at: [0, 0, 0.39], turn: [Math.PI / 2, 0, 0] }, 28), ...around(6, (x, y) => [rod(0.024, 0.024, 0.04, { at: [x * 0.182, y * 0.182, 0.415], turn: [Math.PI / 2, 0, 0] }, 6)])], material: rusty() }], 40),
      hub: new Prop(s, [{ shadow: false, pieces: [orb(0.165)], material: glass() }], 49), core: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(0.12)], material: liquid() }], 49),
      // Abrazadera oxidada: este tubo no gira.
      clamp: new Prop(s, [{ pieces: [ring(0.21, 0.04, { at: [0, 0.2, 0], scale: [1, 1, 2.4] }, Math.PI), ...[-1, 1].flatMap((k) => [slab(0.2, 0.05, 0.24, 0.015, { at: [k * 0.29, 0.03, 0] }), rod(0.05, 0.05, 0.05, { at: [k * 0.31, 0.075, 0] }, 6)])], material: rusty() }], 12),
      gear: new Prop(s, [{ tint: true, pieces: [cut(gearShape(12, 0.225, 0.28), 0.06, 0.008, { turn: flat }), rod(0.12, 0.12, 0.1, {}, 24)], material: std('#ffffff', 0.4, 0.25) }, { pieces: [rod(0.05, 0.05, 0.13, {}, 6)], material: steel() }], 14),
      valve: new Prop(s, [{ pieces: [turned([[0, 0.02], [0.3, 0.02], [0.3, 0.08], [0.2, 0.1], [0.21, 0.32], [0.24, 0.34], [0.24, 0.4], [0.1, 0.44], [0.07, 0.54], [0, 0.54]]), rod(0.025, 0.025, 0.2, { at: [0, 0.58, 0] }), ...around(6, (x, z) => [rod(0.026, 0.026, 0.04, { at: [x * 0.2, 0.41, z * 0.2] }, 6)])], material: fitting() }], 2),
      wheel: new Prop(s, [{ tint: true, pieces: handwheel(), material: new MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, vertexColors: true }) }], 2),
      cold: plate(false), hot: plate(true),
      base: new Prop(s, [{ tint: true, pieces: [turned([[0, 0], [0.37, 0], [0.37, 0.05], [0.34, 0.07], [0, 0.07]])], material: std('#ffffff', 0.45, 0.3) }], 26),
      lit: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.355, 0.018, { turn: flat })], material: bright(1) }], 26),
      fill: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(1, 1, 1, { at: [0, 0.5, 0] }, 28)], material: liquid() }], 26),
      drip: new Prop(s, [{ tint: true, pieces: [orb(0.05, { scale: [1, 1.25, 1] }, 12)], material: liquid() }], 160),
      puddle: new Prop(s, [{ tint: true, shadow: false, pieces: [turned([[0.27, 0], [0.24, 0.012], [0.12, 0.018], [0, 0.018]], { scale: [1, 1, 0.86] })], material: new MeshPhysicalMaterial({ roughness: 0.03, transparent: true, opacity: 0.6, clearcoat: 1, depthWrite: false, vertexColors: true }) }], 60),
      bead: new Prop(s, [{ shadow: false, pieces: [orb(0.026, {}, 8)], material: bright(0.75) }], 140),
      mark: new Prop(s, [{ tint: true, shadow: false, pieces: [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [block(0.26, 0.03, 0.045, { at: [a * 0.36, 0, b * 0.475] }), block(0.045, 0.03, 0.26, { at: [a * 0.475, 0, b * 0.36] })])), material: bright(1) }], 4),
      steam: new Prop(s, [{ tint: true, shadow: false, pieces: [piece(new PlaneGeometry(2, 2), { turn: [-0.9, 0, 0] }, true)], material: halo() }], 120),
      wrench: new Prop(s, [{ pieces: wrench(), material: new MeshStandardMaterial({ color: tint, metalness: metalness * 0.85, roughness: 0.8, roughnessMap: sheet.roughnessMap, map: sheet.map, normalMap: sheet.normalMap, vertexColors: true }) }]),
      toolbox: new Prop(s, [{ pieces: box.body, material: new MeshPhysicalMaterial({ color: '#8c2c20', map: sheet.map, normalMap: sheet.normalMap, roughness: 0.45, clearcoat: 0.5, vertexColors: true }) }, { pieces: box.metal, material: steel() }]),
    };
    const [wood, linen, brass] = [() => std('#8c6440', 0.75), () => std('#d8d0c0', 0.95), () => std('#b8904c', 0.35, 0.9)];
    const staves = (r: number, h: number): Piece[] => around(18, (x, z, a) => [slab(0.33 * r, h, 0.07, 0.02, { at: [x * r, h / 2, z * r], turn: [0, Math.PI / 2 - a, 0], color: a % 0.7 < 0.35 ? '#ffffff' : '#d8ccc0' })]);
    const set = (...layers: (readonly [Piece[], MeshStandardMaterial])[]) => new Prop(s, layers.map(([pieces, material]) => ({ pieces, material })), 3);
    const pot = (h: number): Piece[] => [turned([[0, 0], [0.5, 0], [0.66, h * 0.8], [0.76, h * 0.8], [0.76, h], [0.64, h], [0.6, h * 0.9], [0, h * 0.88]])];
    this.corner = [
      () => [ // Bañera con patas y toallas dobladas.
        set([[turned([[0, 0.24], [0.6, 0.24], [0.84, 0.5], [0.95, 1.1], [1.03, 1.16], [0.95, 1.21], [0.87, 1.1], [0.74, 0.5], [0, 0.34]], { scale: [1.55, 1, 1] }, 48)], glazed('#ece8e0')], [[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cable([[x! * 0.7, 0.42, z! * 0.42], [x! * 0.95, 0.24, z! * 0.6], [x! * 0.9, 0.05, z! * 0.6]], 0.08)).concat([cable([[-1.45, 0.3, 0], [-1.6, 1.5, 0], [-1.4, 1.75, 0], [-1.12, 1.6, 0]], 0.05), ...[-1, 1].map((k) => rod(0.07, 0.07, 0.12, { at: [-1.5, 1.32, k * 0.14], turn: [Math.PI / 2, 0, 0] }))]), brass()]),
        set([[slab(1.3, 0.1, 0.9, 0.03, { at: [0, 0.75, 0] }), ...[[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].map(([x, z]) => strut([x! * 1.1, 0, z! * 1.1], [x!, 0.72, z!], 0.05))], wood()], [[0, 1, 2].map((i) => slab(0.9, 0.15, 0.62, 0.07, { at: [i * 0.02, 0.88 + i * 0.155, 0], turn: [0, i * 0.05, 0], color: ['#ffffff', '#7c949c', '#e8dcc8'][i]! })), linen()]),
      ],
      () => [ // Cocina de hierro con olla de cobre, y mesa con botes.
        set([[slab(2.3, 1.45, 1.5, 0.05, { at: [0, 0.82, 0] }), slab(2.45, 0.1, 1.62, 0.03, { at: [0, 1.58, 0] }), ...[-0.55, 0.55].map((x) => slab(0.96, 0.72, 0.06, 0.03, { at: [x, 0.8, 0.77] })), ...[-1, 1].map((k) => block(0.14, 0.12, 1.3, { at: [k, 0.06, 0] }))], std('#26282a', 0.42, 0.5)], [[...[-0.55, 0.55].map((x) => rod(0.025, 0.025, 0.7, { at: [x, 1.08, 0.86], turn: [0, 0, Math.PI / 2] })), ...[-0.8, -0.4, 0.4, 0.8].map((x) => rod(0.06, 0.06, 0.08, { at: [x, 1.36, 0.79], turn: [Math.PI / 2, 0, 0] }))], brass()], [[turned([[0, 1.63], [0.5, 1.63], [0.52, 2.15], [0.56, 2.17], [0.5, 2.17], [0.47, 1.7], [0, 1.68]], { at: [0.45, 0, 0] }), rod(0.035, 0.03, 0.8, { at: [1.3, 2.08, 0], turn: [0, 0, 1.5] })], std('#c07850', 0.26, 1)]),
        set([[slab(1.7, 0.12, 1.1, 0.03, { at: [0, 0.95, 0] }), ...[[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].map(([x, z]) => block(0.12, 0.92, 0.12, { at: [x!, 0.46, z!] }))], wood()], [[0, 1, 2].flatMap((i) => [turned([[0, 1.02], [0.2, 1.02], [0.22, 1.1], [0.22, 1.42 + i * 0.12], [0.17, 1.48 + i * 0.12], [0, 1.48 + i * 0.12]], { at: [-0.48 + i * 0.46, 0, 0], color: ['#ffffff', '#c8b494', '#94a49c'][i]! })]), glazed('#e4dccc')]),
      ],
      () => [ // Arbolito en maceta grande, y regadera de zinc.
        (() => { const tree = broadTree(); return new Prop(s, [{ pieces: pot(0.95), material: clay() }, ...Object.values(tree).map((pieces, i) => ({ pieces: (pieces as Piece[]).map((part) => part.scale(0.32, 0.32, 0.32).translate(0, 0.8, 0)), material: i ? foliage('bush') : std('#5c4430', 0.95) }))], 3); })(),
        set([[turned([[0, 0.05], [0.5, 0.05], [0.52, 0.9], [0.44, 0.95], [0.4, 0.95], [0.46, 0.85], [0.44, 0.12], [0, 0.12]]), cable([[0.45, 0.25, 0], [0.9, 0.6, 0], [1.25, 1.15, 0]], 0.07), turned([[0.06, 0], [0.2, 0.2], [0, 0.23]], { at: [1.24, 1.13, 0], turn: [0, 0, -0.7] }), cable([[-0.45, 0.3, 0], [-0.85, 0.65, 0], [-0.6, 1.2, 0], [0, 1.25, 0], [0.3, 0.95, 0]], 0.035)], std('#9ca4a4', 0.45, 0.85)]),
      ],
      () => [ // Barril y rollo de cabo.
        set([[...staves(0.68, 1.5), rod(0.62, 0.62, 0.06, { at: [0, 1.42, 0] })], wood()], [[0.2, 0.75, 1.3].map((y) => rod(0.735, 0.735, 0.1, { at: [0, y, 0] }, 40)), std('#4c4c4c', 0.5, 0.8)]),
        set([[0, 1, 2, 3].map((i) => ring(0.62 - (i % 2) * 0.03, 0.085, { at: [(i % 2) * 0.03, 0.09 + i * 0.155, 0], turn: flat })).concat([ring(0.42, 0.085, { at: [0, 0.09, 0], turn: flat }), cable([[0.6, 0.55, 0], [0.95, 0.2, 0.2], [1.2, 0.08, 0.6], [1.7, 0.08, 0.7]], 0.08)]), std('#b89c70', 0.95)]),
      ],
      () => [ // Cubo de madera con cazo, y piedras calientes con toallas.
        set([[...staves(0.58, 0.85), rod(0.52, 0.52, 0.05, { at: [0, 0.1, 0] }), rod(0.035, 0.035, 1.2, { at: [0.35, 1, 0.1], turn: [0.2, 0, -0.5] })], wood()], [[...[0.16, 0.68].map((y) => rod(0.625, 0.625, 0.07, { at: [0, y, 0] }, 40)), cable([[-0.6, 0.75, 0], [-0.5, 1.2, 0], [0, 1.38, 0], [0.5, 1.2, 0], [0.6, 0.75, 0]], 0.025)], brass()], [[rod(0.53, 0.53, 0.03, { at: [0, 0.7, 0] }, 32)], liquidDark()]),
        set([[stone(0.55, 0.25, 2, 9, { at: [0, 0.2, 0], scale: [1.2, 0.42, 1] }), stone(0.42, 0.25, 5, 9, { at: [0.03, 0.52, 0], scale: [1.15, 0.42, 1] }), stone(0.3, 0.25, 8, 9, { at: [-0.02, 0.78, 0.02], scale: [1.1, 0.45, 1] })], std('#4c504e', 0.55)], [[0, 1].map((i) => slab(0.95, 0.17, 0.62, 0.08, { at: [1.2, 0.09 + i * 0.17, 0.2], turn: [0, 0.3 + i * 0.06, 0] })), linen()]),
      ],
    ][zone]!();
    if (zone === 2) this.corner.push(new Prop(s, [{ pieces: tuft('grass').map((part) => part.scale(0.7, 0.9, 0.7).translate(0, 0.1, 0)), tint: true, material: foliage('grass') }], 60));
  }
  private get all() { return [...Object.values(this.bits), ...this.ends, ...this.corner]; }
  begin() { for (const prop of this.all) prop.begin(); }
  flush() { for (const prop of this.all) prop.flush(); }
}
const liquidDark = () => new MeshPhysicalMaterial({ color: '#5c7c80', roughness: 0.05, clearcoat: 1, side: DoubleSide, vertexColors: true });
