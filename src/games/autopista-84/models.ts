import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Mesh, MeshLambertMaterial } from 'three';
import { ball, Batch, box, bright, cone, fuse, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { HALF, SEG } from './drive';
import type { CarKind, Drive } from './drive';

export const MOODS: readonly Mood[] = [
  { sky: '#ff9d6e', above: '#ffd9c2', below: '#c47a9a', sun: '#ffd09a', ambient: 1.9, power: 2.4 },
  { sky: '#f7a55a', above: '#ffe2b8', below: '#d9824e', sun: '#ffe0a0', ambient: 1.8, power: 2.6 },
  { sky: '#8fc9c4', above: '#eafff4', below: '#6fa08a', sun: '#ffeec4', ambient: 1.9, power: 2.2 },
  { sky: '#2c1f5c', above: '#a99cff', below: '#6a4a9a', sun: '#ffb0d8', ambient: 1.9, power: 1.3 },
  { sky: '#d9a8d8', above: '#fff0ff', below: '#a8a0dc', sun: '#ffd8e0', ambient: 2, power: 2.2 },
  { sky: '#1a0b3a', above: '#b07cff', below: '#5a2a9a', sun: '#ff8af0', ambient: 1.9, power: 1.2 },
];
interface Land { a: string; b: string; far: string; edge: string; road: string; road2: string; kerb: string; hill: string }
const LANDS: readonly Land[] = [
  { a: '#f2c98c', b: '#ecbf7e', far: '#2f9fb4', edge: '#e0b070', road: '#5a4c62', road2: '#54475c', kerb: '#e8413c', hill: '#a2567a' },
  { a: '#e08e50', b: '#d78446', far: '#c9723a', edge: '#c67a40', road: '#5e4a52', road2: '#57444c', kerb: '#e8413c', hill: '#b0563a' },
  { a: '#5da35c', b: '#549a55', far: '#3f7f50', edge: '#8a8a5a', road: '#4c5058', road2: '#464a52', kerb: '#f7ead2', hill: '#4f9088' },
  { a: '#4a4470', b: '#443e69', far: '#332c58', edge: '#6a6296', road: '#37324e', road2: '#322d48', kerb: '#f9c632', hill: '#43337c' },
  { a: '#f6f2ff', b: '#e9e6fa', far: '#d6d8f6', edge: '#cfcde8', road: '#5c5a74', road2: '#56546e', kerb: '#e8413c', hill: '#b795d2' },
  { a: '#2a1258', b: '#24104d', far: '#1c0b40', edge: '#5a2a9a', road: '#1d1236', road2: '#190f30', kerb: '#ff4fd8', hill: '#4a1f8f' },
];
const BLACK = '#1c1722';
const STRIPES = ['#e8413c', '#f58a2c', '#f9c632', '#3fa66b', '#2c7fb8'] as const;
const GLASS = '#8fd3e4';

const wheels = (w: number, front: number, back: number, r = 0.36): Part[] => [front, back].flatMap((z) => [-1, 1].flatMap((s) => [tube(r, r, 0.3, BLACK, [s * w, r, z], [0, 0, Math.PI / 2], 12), tube(r * 0.5, r * 0.5, 0.32, '#d8dde6', [s * w, r, z], [0, 0, Math.PI / 2], 8)]));
const tail = (w: number, y: number, z: number, color = '#ff3b3b'): Part[] => [-1, 1].map((s) => box([0.42, 0.18, 0.06], color, [s * w, y, z]));

/** Coches de quien juega. El morro mira hacia -z. */
const CARS: Record<string, () => Part[]> = {
  rayas: () => [
    box([1.86, 0.5, 4.3], '#f7ead2', [0, 0.6, 0]), box([1.7, 0.16, 1.5], '#f7ead2', [0, 0.88, -1.3], [0.05, 0, 0]), box([1.5, 0.5, 1.9], BLACK, [0, 1.08, 0.35]), box([1.38, 0.08, 1.4], '#f7ead2', [0, 1.36, 0.4]),
    box([1.3, 0.36, 0.05], GLASS, [0, 1.1, 1.31], [-0.25, 0, 0]), ...STRIPES.map((color, i) => box([0.16, 0.03, 4.34], color, [-0.32 + i * 0.16, 0.985, 0])), ...STRIPES.map((color, i) => box([0.16, 0.03, 1.44], color, [-0.32 + i * 0.16, 1.41, 0.4])),
    ...STRIPES.map((color, i) => box([0.16, 0.3, 0.03], color, [-0.32 + i * 0.16, 0.7, 2.17])), ...tail(0.68, 0.72, 2.17), box([1.7, 0.07, 0.4], BLACK, [0, 1.22, 2.0]), ...[-0.7, 0.7].map((x) => box([0.07, 0.3, 0.2], BLACK, [x, 1.05, 2.0])), box([1.9, 0.12, 4.2], BLACK, [0, 0.36, 0]), ...wheels(0.84, -1.35, 1.35),
  ],
  furgo: () => [
    box([1.95, 0.8, 4.3], '#3fb6b0', [0, 0.8, 0]), box([1.95, 0.75, 4.1], '#f7ead2', [0, 1.55, 0.05]), box([1.99, 0.42, 3.4], BLACK, [0, 1.62, 0.1]), box([1.5, 0.42, 0.06], GLASS, [0, 1.6, 2.1]), box([1.6, 0.05, 4], '#f7ead2', [0, 1.95, 0]),
    box([0.62, 0.09, 3.7], '#f9c632', [0.25, 2.12, 0]), box([0.1, 0.1, 3.72], '#e8413c', [0.25, 2.125, 0]), cone(0.31, 0.7, '#f9c632', [0.25, 2.12, -2.15], [-Math.PI / 2, 0, 0], 4), ...tail(0.8, 0.8, 2.16), box([0.6, 0.26, 0.05], '#ffffff', [0, 0.62, 2.17]), box([1.98, 0.12, 4.36], '#ffffff', [0, 0.46, 0]), ...wheels(0.86, -1.35, 1.35),
  ],
  huevo: () => [
    ball([0.95, 0.62, 1.75], '#ffb3c7', [0, 0.8, 0]), ball([0.76, 0.62, 1.05], BLACK, [0, 1.12, 0.05]), ball([0.68, 0.52, 0.9], '#ffb3c7', [0, 1.3, 0.05]), ball([0.5, 0.26, 0.2], GLASS, [0, 1.22, 0.92]),
    ...[-1, 1].flatMap((s) => [ball([0.3, 0.36, 0.6], '#ff97b2', [s * 0.76, 0.56, 1.05]), ball([0.3, 0.36, 0.6], '#ff97b2', [s * 0.76, 0.56, -1.05]), ball(0.13, '#ff3b3b', [s * 0.64, 0.78, 1.52])]), box([1.3, 0.12, 0.16], '#ffffff', [0, 0.46, 1.7]), ...wheels(0.8, -1.05, 1.05, 0.33),
  ],
  musculo: () => [
    box([1.98, 0.5, 4.6], '#262a35', [0, 0.62, 0]), box([1.7, 0.42, 1.5], '#15171e', [0, 1.06, 0.55]), box([1.56, 0.08, 1.2], '#262a35', [0, 1.3, 0.6]), box([1.3, 0.3, 0.05], GLASS, [0, 1.08, 1.31], [-0.3, 0, 0]),
    box([0.8, 0.26, 0.8], '#d8dde6', [0, 1.0, -1.15]), box([0.62, 0.12, 0.6], '#f58a2c', [0, 1.18, -1.15]), ...[-0.26, 0.26].map((x) => box([0.24, 0.03, 4.64], '#f58a2c', [x, 0.89, 0])), box([1.7, 0.06, 0.05], '#ff3b3b', [0, 0.76, 2.32]), box([1.9, 0.08, 0.5], '#262a35', [0, 1.04, 2.1], [0.2, 0, 0]),
    ...[-0.6, 0.6].map((x) => tube(0.09, 0.09, 0.3, '#d8dde6', [x, 0.38, 2.35], [Math.PI / 2, 0, 0])), ...wheels(0.9, -1.45, 1.4, 0.4),
  ],
  helados: () => [
    box([2, 0.6, 4.4], '#ff8fc4', [0, 0.7, 0]), box([2, 1.2, 3], '#ffffff', [0, 1.6, 0.65]), box([1.8, 0.7, 0.9], '#ffffff', [0, 1.35, -1.25]), box([1.7, 0.45, 0.06], GLASS, [0, 1.5, -1.72]), box([1.4, 0.5, 0.05], GLASS, [0, 1.75, 2.17]),
    ...[0, 1, 2, 3, 4].map((i) => box([0.41, 0.1, 0.5], i % 2 ? '#ffffff' : '#ff5c8a', [-0.82 + i * 0.41, 2.1, 2.3], [0.4, 0, 0])), cone(0.34, 0.9, '#d99a4c', [0, 2.65, 0.6], [Math.PI, 0, 0], 10), ball(0.42, '#ffd1e6', [0, 3.2, 0.6]), ball(0.32, '#b8f0dc', [0, 3.6, 0.6]), ball(0.1, '#e8413c', [0, 3.95, 0.6]), ...tail(0.8, 0.8, 2.22), ...wheels(0.9, -1.35, 1.35),
  ],
  cuna: () => [
    box([1.96, 0.34, 4.4], '#b9c2d0', [0, 0.52, 0]), box([1.8, 0.3, 2.2], '#c9d1dd', [0, 0.76, 0.9]), box([1.76, 0.1, 2.2], '#c9d1dd', [0, 0.78, -1.05], [0.13, 0, 0]), box([1.5, 0.36, 1.5], BLACK, [0, 1.02, 0.25]), box([1.36, 0.06, 1], '#c9d1dd', [0, 1.22, 0.35]),
    ...[0, 1, 2, 3].map((i) => box([1.4, 0.05, 0.16], '#3a4050', [0, 1.14 - i * 0.05, 1.05 + i * 0.24])), box([1.8, 0.07, 0.05], '#28d7ff', [0, 0.62, 2.22]), ...[-0.55, 0.55].flatMap((x) => [tube(0.17, 0.2, 0.46, '#6a7488', [x, 0.92, 2.0], [Math.PI / 2, 0, 0]), tube(0.12, 0.12, 0.48, '#28d7ff', [x, 0.92, 2.0], [Math.PI / 2, 0, 0])]), ...tail(0.72, 0.5, 2.21), ...wheels(0.88, -1.4, 1.35),
  ],
  formula: () => [
    box([0.8, 0.42, 4], '#e8413c', [0, 0.52, 0.1]), cone(0.34, 1.4, '#e8413c', [0, 0.46, -2.3], [-Math.PI / 2, 0, 0], 4), box([1.7, 0.36, 1.7], '#ffffff', [0, 0.48, 0.55]), box([2, 0.08, 0.5], '#ffffff', [0, 0.32, -2.55]), box([1.9, 0.1, 0.55], '#e8413c', [0, 1.22, 2.1]), ...[-0.8, 0.8].map((x) => box([0.07, 0.6, 0.5], '#ffffff', [x, 0.98, 2.1])),
    ball(0.3, '#f9c632', [0, 0.98, 0.1]), box([0.4, 0.12, 0.1], BLACK, [0, 1, -0.17]), box([0.34, 0.6, 0.8], '#e8413c', [0, 0.95, 0.75]), box([0.4, 0.14, 0.06], '#ff3b3b', [0, 0.56, 2.12]), ...wheels(1.02, -1.55, 1.5, 0.44), ...[-1.02, 1.02].map((x) => tube(0.45, 0.45, 0.42, BLACK, [x, 0.45, 1.5], [0, 0, Math.PI / 2], 12)),
  ],
  neon: () => [
    box([1.96, 0.42, 4.5], '#3a1470', [0, 0.6, 0]), box([1.76, 0.12, 1.7], '#4a1c8c', [0, 0.84, -1.2], [0.07, 0, 0]), ball([0.78, 0.44, 1.25], '#12081f', [0, 0.92, 0.3]), box([1.2, 0.05, 0.9], '#3a1470', [0, 1.34, 0.4]), box([1.99, 0.07, 4.54], '#ff4fd8', [0, 0.46, 0]), box([1.8, 0.09, 0.05], '#28f0ff', [0, 0.72, 2.27]), box([1.86, 0.08, 0.5], '#ff4fd8', [0, 1.18, 2.1]), ...[-0.7, 0.7].map((x) => box([0.07, 0.36, 0.3], '#3a1470', [x, 0.98, 2.1])), ...wheels(0.88, -1.4, 1.4),
  ],
};
export const playerCar = (skin: string) => fuse((CARS[skin] ?? CARS.rayas!)());

/** Tráfico: lo blanco se tiñe. */
const TRAFFIC: Record<CarKind, () => Part[]> = {
  sedan: () => [box([1.84, 0.52, 4.3], '#ffffff', [0, 0.62, 0]), box([1.56, 0.5, 2], BLACK, [0, 1.1, 0.2]), box([1.44, 0.08, 1.6], '#ffffff', [0, 1.38, 0.2]), box([1.3, 0.34, 0.05], GLASS, [0, 1.12, 1.21]), ...tail(0.66, 0.72, 2.17), box([0.5, 0.2, 0.04], '#f7ead2', [0, 0.56, 2.17]), box([1.88, 0.12, 4.34], BLACK, [0, 0.38, 0]), ...wheels(0.84, -1.3, 1.3)],
  taxi: () => [box([1.86, 0.54, 4.3], '#f9c632', [0, 0.63, 0]), box([1.58, 0.52, 2.1], BLACK, [0, 1.12, 0.2]), box([1.46, 0.08, 1.7], '#f9c632', [0, 1.41, 0.2]), box([1.3, 0.34, 0.05], GLASS, [0, 1.14, 1.26]), box([0.7, 0.24, 0.3], '#ffffff', [0, 1.57, 0.2]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box([0.03, 0.16, 0.26], i % 2 ? BLACK : '#ffffff', [0.94, 0.7, -1 + i * 0.27])), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box([0.03, 0.16, 0.26], i % 2 ? BLACK : '#ffffff', [-0.94, 0.7, -1 + i * 0.27])), ...tail(0.66, 0.72, 2.17), ...wheels(0.84, -1.3, 1.3)],
  van: () => [box([1.96, 1.5, 3.4], '#ffffff', [0, 1.28, 0.7]), box([1.9, 0.75, 1.3], '#ffffff', [0, 0.85, -1.55]), box([1.7, 0.6, 0.9], BLACK, [0, 1.45, -1.2]), box([0.8, 0.46, 0.05], GLASS, [-0.45, 1.6, 2.41]), box([0.8, 0.46, 0.05], GLASS, [0.45, 1.6, 2.41]), box([0.04, 1.3, 0.05], BLACK, [0, 1.3, 2.42]), ...tail(0.82, 0.76, 2.41), ...wheels(0.88, -1.5, 1.5)],
  truck: () => [box([2.4, 2.7, 8], '#f7ead2', [0, 2.15, 1.3]), ...STRIPES.map((color, i) => box([2.44, 0.2, 8.04], color, [0, 1.5 + i * 0.2, 1.3])), box([2.3, 1.9, 2], '#ffffff', [0, 1.55, -4]), box([2, 0.7, 0.05], GLASS, [0, 2, -5.02]), ...tail(0.95, 0.72, 5.32), box([2.3, 0.2, 10.5], BLACK, [0, 0.6, 0.1]), ...wheels(1.05, -3.8, 3.8, 0.48), ...wheels(1.05, 1, 2.7, 0.48)],
  ramp: () => [box([2.4, 0.2, 6.4], '#f9c632', [0, 1.1, 1.4], [0.2, 0, 0]), ...[0, 1, 2].flatMap((i) => [-1, 1].map((s) => box([0.8, 0.05, 0.3], '#e8413c', [s * 0.38, 1.02 + i * 0.36 - 0.2, 2.9 - i * 1.7], [0.2, s * 0.7, 0]))), box([2.3, 1.7, 2], '#ffffff', [0, 1.45, -3.3]), box([2, 0.6, 0.05], GLASS, [0, 1.9, -4.32]), box([2.1, 0.2, 7.6], BLACK, [0, 0.55, 0]), ...tail(0.95, 0.5, 4.3), ...wheels(1.05, -3.1, 1.6, 0.42)],
  police: () => [box([1.88, 0.54, 4.4], '#ffffff', [0, 0.63, 0]), box([1.9, 0.4, 1.7], BLACK, [0, 0.66, 0.1]), box([1.58, 0.52, 2.1], BLACK, [0, 1.12, 0.2]), box([1.46, 0.08, 1.7], '#ffffff', [0, 1.41, 0.2]), box([1.3, 0.34, 0.05], GLASS, [0, 1.14, 1.26]), box([0.5, 0.2, 0.26], '#ff3030', [-0.32, 1.55, 0.2]), box([0.5, 0.2, 0.26], '#3a7bff', [0.32, 1.55, 0.2]), ...tail(0.66, 0.72, 2.22), ...wheels(0.86, -1.3, 1.3)],
};

function palm() {
  return fuse([
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => tube(0.2 - i * 0.012, 0.23 - i * 0.012, 1.15, i % 2 ? '#8a5a42' : '#794c38', [i * i * 0.035, 0.55 + i * 1.08, 0], [0, 0, -0.05 * i], 7)),
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
      const a = i * 0.9;
      return [box([1.7, 0.08, 0.55], '#2f7f5a', [1.35 + Math.cos(a) * 0.9, 7.75, Math.sin(a) * 0.9], [0, -a, 0.12]), box([1.5, 0.08, 0.45], '#3f9a6a', [1.35 + Math.cos(a) * 2.3, 7.35, Math.sin(a) * 2.3], [0, -a, -0.5])];
    }),
  ]);
}
const cactus = () => fuse([tube(0.42, 0.46, 4, '#3f7f58', [0, 2, 0], [0, 0, 0], 9), ball(0.42, '#3f7f58', [0, 4, 0], [0, 0, 0], 9), ...[-1, 1].flatMap((s) => [tube(0.27, 0.27, 1.1, '#4a8f64', [s * 0.75, 1.9 + s * 0.4, 0], [0, 0, Math.PI / 2], 8), tube(0.27, 0.27, 1.4, '#4a8f64', [s * 1.25, 2.5 + s * 0.4, 0], [0, 0, 0], 8), ball(0.27, '#4a8f64', [s * 1.25, 3.2 + s * 0.4, 0], [0, 0, 0], 8)]), ball(0.2, '#ff8fb5', [0.1, 4.45, 0], [0, 0, 0], 6)]);
const pine = (snow: boolean) => fuse([tube(0.3, 0.36, 1.4, '#6a4a3a', [0, 0.6, 0], [0, 0, 0], 6), ...[0, 1, 2].flatMap((i) => [cone(2 - i * 0.5, 2.6, i % 2 ? '#2f7360' : '#286452', [0, 2.2 + i * 1.5, 0], [0, i * 0.5, 0], 7), ...(snow ? [cone(1.55 - i * 0.4, 1.8, '#ffffff', [0, 2.7 + i * 1.5, 0], [0, i * 0.5, 0], 7)] : [])])]);
function tower(seed: number) {
  const h = [14, 21, 9][seed]!;
  const parts = [box([7, h, 7], '#ffffff', [0, h / 2, 0]), box([5, 1, 5], '#d9d4f0', [0, h + 0.4, 0]), tube(0.1, 0.1, 4, '#d9d4f0', [1, h + 2.6, 1], [0, 0, 0], 5)];
  return fuse(parts);
}
/** Ventanas encendidas de cada edificio, aparte para que brillen de noche. */
function glow(seed: number) {
  const h = [14, 21, 9][seed]!;
  const parts: Part[] = [ball(0.25, '#ff4f6a', [1, h + 4.7, 1], [0, 0, 0], 6)];
  for (let y = 1.6; y < h - 1; y += 2.1) for (let k = -1; k <= 1; k++) {
    if (Math.sin(y * 12.3 + k * 7.1 + seed * 5) > -0.35) parts.push(box([1.2, 1.05, 0.06], '#ffe08a', [k * 2.1, y, 3.52]));
    for (const s of [-1, 1]) if (Math.sin(y * 9.7 + k * 5.3 + s + seed) > -0.35) parts.push(box([0.06, 1.05, 1.2], Math.sin(y * 3 + k) > 0.5 ? '#7ff0ff' : '#ffc46a', [s * 3.52, y, k * 2.1]));
  }
  return fuse(parts);
}
const arch = (color: string) => fuse([-1, 1].flatMap((s) => [box([0.35, 9, 0.35], color, [s * 11, 4.5, 0]), box([12.4, 0.35, 0.35], color, [s * 5.6, 10.6, 0], [0, 0, -s * 0.28])]));

/** Lo del horizonte no se pierde en la niebla. */
const far = (opacity = 1) => {
  const material = bright(opacity);
  material.fog = false;
  return material;
};
const LAT = [-120, -46, -22, 0, 0.9, 1, 1, 0.9, 0, 22, 46, 120] as const;
const COLS = LAT.length - 1;
const ROWS = 84;
const BACK = 4;

type Bit = 'palm' | 'cactus' | 'pine' | 'snowpine' | 'mesa' | 'boulder' | 'lamp' | 'bulb' | 'billboard' | 'umbrella' | 'arch' | 'arch2' | 'dash' | 'rail' | 'tape' | 'can' | 'booth' | 'gate' | 'sun' | 'hill' | 'star' | 'shadow' | 'flame' | 'line' | 'cabin' | 'pyramid' | 'flag';

/** Carretera, paisaje y tráfico alrededor de quien conduce, que está siempre en el origen. */
export class Highway extends World {
  readonly bits: Record<Bit, Batch>;
  readonly cars = {} as Record<CarKind, Batch>;
  readonly towers: Batch[];
  readonly windows: Batch[];
  private readonly all: Batch[];
  private readonly land: Mesh;
  private readonly spots = new Float32Array(COLS * ROWS * 18);
  private readonly tints = new Float32Array(COLS * ROWS * 18);
  private frames: { x: number; z: number; a: number; y: number; w: number }[] = [];
  private base = 0;
  private part = 0;
  private floor = 0;

  constructor() {
    super({ mood: MOODS[0]!, near: 120, far: 380, sun: [-14, 22, -10], shadow: 26 });
    const s = this.scene;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.spots, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('color', new BufferAttribute(this.tints, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.spots.length), 3));
    this.land = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.land.receiveShadow = true;
    this.land.frustumCulled = false;
    s.add(this.land);
    for (const kind of Object.keys(TRAFFIC) as CarKind[]) this.cars[kind] = new Batch(s, fuse(TRAFFIC[kind]()), 26);
    this.towers = [0, 1, 2].map((i) => new Batch(s, tower(i), 60));
    this.windows = [0, 1, 2].map((i) => new Batch(s, glow(i), 60, { material: bright(), shadow: false }));
    const shine = { material: bright(), shadow: false } as const;
    this.bits = {
      palm: new Batch(s, palm(), 90), cactus: new Batch(s, cactus(), 60), pine: new Batch(s, pine(false), 150), snowpine: new Batch(s, pine(true), 150),
      mesa: new Batch(s, fuse([tube(9, 13, 9, '#c4683e', [0, 4.5, 0], [0, 0, 0], 8), tube(9.2, 9.4, 2, '#e08e58', [0, 7, 0], [0, 0, 0], 8), tube(7, 9, 5, '#b85a36', [0, 11, 0], [0, 0.3, 0], 7)]), 20),
      boulder: new Batch(s, fuse([rock([1.8, 1.4, 1.6], '#b0705a', [0, 0.8, 0]), rock([1, 0.8, 0.9], '#c98a6a', [1.6, 0.5, 0.6])]), 40),
      lamp: new Batch(s, fuse([tube(0.09, 0.13, 7, '#3a3548', [0, 3.5, 0], [0, 0, 0], 6), box([2.4, 0.14, 0.2], '#3a3548', [1.1, 7, 0])]), 60),
      bulb: new Batch(s, fuse([box([0.9, 0.14, 0.4], '#ffe6a8')]), 60, shine),
      billboard: new Batch(s, fuse([...[-2.4, 2.4].map((x) => box([0.3, 5, 0.3], BLACK, [x, 2.5, 0])), box([8, 4.4, 0.3], BLACK, [0, 6.4, 0]), ...STRIPES.map((color, i) => box([7.5, 0.5, 0.34], color, [0, 7.9 - i * 0.5, 0])), box([2.2, 1.2, 0.36], '#f7ead2', [-1.6, 5.1, 0]), ball([0.6, 0.6, 0.2], '#f9c632', [2.4, 5.1, 0.1])]), 20),
      umbrella: new Batch(s, fuse([tube(0.07, 0.07, 3, '#ffffff', [0, 1.5, 0]), cone(1.9, 0.9, '#e8413c', [0, 3, 0], [0, 0, 0], 8), box([1, 0.1, 2.4], '#2c7fb8', [2, 0.1, 0])]), 40),
      arch: new Batch(s, arch('#ff4fd8'), 14, shine), arch2: new Batch(s, arch('#28f0ff'), 14, shine),
      pyramid: new Batch(s, fuse([cone(1, 1.3, '#3a1a7a', [0, 0.65, 0], [0, Math.PI / 4, 0], 4), ...[0, 1, 2, 3].map((i) => box([1.45 - i * 0.36, 0.03, 0.03], '#ff4fd8', [0, 0.1 + i * 0.32, 0.74 - i * 0.18]))]), 50, shine),
      dash: new Batch(s, fuse([box([0.2, 0.03, 3], '#f7ead2')]), 90, { shadow: false }),
      rail: new Batch(s, fuse([box([0.12, 0.34, 5.1], '#e6e0ee', [0, 0.72, 0]), box([0.16, 0.8, 0.2], '#8a8498', [0.06, 0.4, 0])]), 170),
      tape: new Batch(s, fuse([box([1.3, 0.84, 0.2], '#f9c632'), box([1.1, 0.4, 0.22], '#f7ead2', [0, 0.08, 0]), ...[-0.28, 0.28].map((x) => tube(0.14, 0.14, 0.24, BLACK, [x, 0.08, 0], [Math.PI / 2, 0, 0], 8)), box([0.7, 0.14, 0.22], '#e8413c', [0, -0.3, 0])]), 90, shine),
      can: new Batch(s, fuse([tube(0.36, 0.36, 1.1, '#28a8ff', [0, 0, 0]), ball([0.36, 0.2, 0.36], '#7fd0ff', [0, 0.55, 0]), tube(0.1, 0.1, 0.26, '#f7ead2', [0, 0.8, 0]), box([0.5, 0.3, 0.74], '#ffffff', [0, 0, 0])]), 12, shine),
      booth: new Batch(s, fuse([box([1.5, 3.2, 4], '#f7ead2', [0, 1.6, 0]), box([1.54, 1, 2.6], GLASS, [0, 2.1, 0]), box([1.9, 0.4, 7], '#8a8498', [0, 0.2, 0]), ...[0, 1, 2, 3].map((i) => box([1.92, 0.42, 0.5], i % 2 ? '#e8413c' : '#ffffff', [0, 0.2, 3.3 - i * 0.5]))]), 9),
      gate: new Batch(s, fuse([box([11.6, 1.7, 1.2], '#ffffff', [0, 6.4, 0]), box([11.6, 0.3, 1.3], '#f7ead2', [0, 5.45, 0]), ...[-5.6, 5.6].map((x) => box([0.5, 6, 0.6], BLACK, [x, 3, 0]))]), 6),
      sun: new Batch(s, fuse(Array.from({ length: 30 }, (_, i) => {
        const y = -0.967 + i / 15;
        // Por abajo, rayas cada vez más finas.
        const h = i < 14 && i % 3 === 0 ? 0.012 : i < 14 && i % 3 === 1 ? 0.045 : 0.068;
        return box([2 * Math.sqrt(1 - y * y), h, 0.02], `#${new Color('#ff4f7a').lerp(new Color('#ffe67a'), i / 29).getHexString()}`, [0, y, 0]);
      })), 1, { material: far(), shadow: false }),
      hill: new Batch(s, fuse([cone(1, 1, '#ffffff', [0, 0.5, 0], [0, 0.4, 0], 5)]), 40, { material: far(), shadow: false }),
      star: new Batch(s, fuse([ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 5)]), 70, { material: far(), shadow: false }),
      shadow: new Batch(s, fuse([box([2, 0.02, 4.4], '#120c1a')]), 30, { material: bright(0.35), shadow: false }),
      flame: new Batch(s, fuse([cone(0.2, 1.5, '#5fd8ff', [0, 0, 0.6], [Math.PI / 2, 0, 0], 7), cone(0.11, 0.9, '#ffffff', [0, 0, 0.35], [Math.PI / 2, 0, 0], 7)]), 4, shine),
      line: new Batch(s, fuse([box([0.05, 0.05, 7], '#ffffff')]), 40, { material: bright(0.45), shadow: false }),
      cabin: new Batch(s, fuse([box([6, 3.4, 5], '#9a5f3c', [0, 1.7, 0]), ...[-1, 1].map((k) => box([4.5, 0.4, 6.4], '#ffffff', [k * 1.75, 4.5, 0], [0, 0, -k * 0.65])), box([1, 1.1, 0.1], '#ffe08a', [-1.4, 1.9, 2.55]), box([1, 1.1, 0.1], '#ffe08a', [1.4, 1.9, 2.55])]), 20),
      flag: new Batch(s, fuse(Array.from({ length: 32 }, (_, i) => box([1.4, 0.7, 0.2], (i + Math.floor(i / 16)) % 2 ? BLACK : '#ffffff', [(i % 16) * 1.4 - 10.5, 7.8 - Math.floor(i / 16) * 0.7, 0]))), 2),
    };
    this.all = [...Object.values(this.bits), ...Object.values(this.cars), ...this.towers, ...this.windows];
  }

  /** Punto de la carretera a `ahead` metros y `lateral` del centro, visto desde el coche. */
  at(ahead: number, lateral: number) {
    const f = ahead / SEG + this.part + BACK;
    const i = Math.max(0, Math.min(this.frames.length - 2, Math.floor(f)));
    const t = f - i;
    const [p, q] = [this.frames[i]!, this.frames[i + 1]!];
    const a = p.a + (q.a - p.a) * t;
    return { x: p.x + (q.x - p.x) * t + Math.cos(a) * lateral, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t + Math.sin(a) * lateral, ry: -a };
  }

  /** Rehace la cinta de asfalto. `mix` funde el paisaje anterior con el nuevo. */
  shape(drive: Drive, from: number, to: number, mix: number) {
    this.base = Math.floor(drive.z / SEG);
    this.part = drive.z / SEG - this.base;
    this.floor = drive.height(drive.z);
    const own = Math.max(0, this.base);
    this.frames = [];
    // Hacia delante desde el coche, y un poco hacia atrás.
    let [a, x, z] = [-drive.segment(own).curve * this.part * SEG, 0, this.part * SEG];
    const put = (n: number) => ({ x, z, a, y: (n < 0 ? drive.segment(0).y : drive.segment(n).y) - this.floor, w: drive.width(n * SEG) });
    for (let k = 0; k <= ROWS - BACK; k++) {
      const n = this.base + k;
      this.frames.push(put(n));
      x += Math.sin(a) * SEG;
      z -= Math.cos(a) * SEG;
      a += drive.segment(n).curve * SEG;
    }
    for (let k = 1; k <= BACK; k++) {
      const first = this.frames[0]!;
      const n = this.base - k;
      const back = first.a - (n < 0 ? 0 : drive.segment(n).curve * SEG);
      this.frames.unshift({ x: first.x - Math.sin(back) * SEG, z: first.z + Math.cos(back) * SEG, a: back, y: (n < 0 ? drive.segment(0).y : drive.segment(n).y) - this.floor, w: drive.width(n * SEG) });
    }
    const color = (key: keyof Land) => new Color(LANDS[from]![key]).lerp(new Color(LANDS[to]![key]), mix);
    const tone = { a: color('a'), b: color('b'), far: color('far'), edge: color('edge'), road: color('road'), road2: color('road2'), kerb: color('kerb'), cream: new Color('#f7ead2') };
    const wet = to === 0 ? mix : from === 0 ? 1 - mix : 0;
    let n = 0;
    const vertex = (i: number, col: number, tint: Color) => {
      const f = this.frames[i]!;
      const raw = LAT[col]!;
      const side = col < COLS / 2 ? -1 : 1;
      const edge = Math.abs(raw);
      const lateral = edge > 1 ? raw : edge === 1 ? side * f.w : edge === 0.9 ? side * (f.w + 0.6) : side * (f.w + 3.2);
      // Fuera de la carretera el terreno ondula; en la costa, a la izquierda está el mar.
      const id = this.base + i;
      const rough = edge > 1 ? Math.sin(id * 0.9 + raw) * (edge > 60 ? 5 : edge > 30 ? 1.6 : 0.5) + (edge > 60 ? 4 : 0) : edge === 0 ? -0.05 : 0;
      const sea = wet > 0 && raw < -30 ? wet : 0;
      this.spots[n] = f.x + Math.cos(f.a) * lateral;
      this.spots[n + 1] = f.y + rough * (1 - sea) - sea * 3;
      this.spots[n + 2] = f.z + Math.sin(f.a) * lateral;
      this.tints[n] = tint.r;
      this.tints[n + 1] = tint.g;
      this.tints[n + 2] = tint.b;
      n += 3;
    };
    for (let i = 0; i < ROWS; i++) {
      const alt = (Math.floor((this.base + i) / 2) % 2 + 2) % 2 === 0;
      for (let c = 0; c < COLS; c++) {
        const mid = Math.abs(c - (COLS - 1) / 2);
        const tint = mid === 0 ? (alt ? tone.road : tone.road2) : mid === 1 ? (alt ? tone.kerb : tone.cream) : mid === 2 ? tone.edge : mid === 5 ? tone.far : mid === 4 && c < 5 && wet > 0.5 ? tone.far : alt ? tone.a : tone.b;
        vertex(i, c, tint); vertex(i, c + 1, tint); vertex(i + 1, c, tint);
        vertex(i, c + 1, tint); vertex(i + 1, c + 1, tint); vertex(i + 1, c, tint);
      }
    }
    this.land.geometry.getAttribute('position').needsUpdate = true;
    this.land.geometry.getAttribute('color').needsUpdate = true;
  }

  /** Sol, estrellas y montes. `turn` es cuánto ha girado la carretera desde la salida. */
  horizon(turn: number, from: number, to: number, mix: number, time: number) {
    const { bits } = this;
    const night = (place: number) => Number(place === 3 || place === 5);
    const dark = night(from) * (1 - mix) + night(to) * mix;
    const swing = Math.sin(turn * 0.5) * 130;
    bits.sun.put(-swing, 34 - dark * 6, -372, { s: 52 });
    if (dark > 0.4) for (let i = 0; i < 60; i++) bits.star.put(((i * 97) % 640) - 320 - swing * 0.6, 60 + ((i * 53) % 150), -376, { s: 0.5 + Math.abs(Math.sin(time * 1.5 + i)) * 0.7 });
    const color = `#${new Color(LANDS[from]!.hill).lerp(new Color(LANDS[to]!.hill), mix).getHexString()}`;
    for (let i = 0; i < 26; i++) bits.hill.put(((i * 43 - swing * 1.4) % 900 + 900) % 900 - 450, -14, -366 + (i % 3) * 4, { sx: 52, sz: 6, sy: 34 + ((i * 7) % 5) * 9, color });
  }

  begin() {
    for (const batch of this.all) batch.begin();
  }
  flush() {
    for (const batch of this.all) batch.flush();
  }
}

/** Lo que hay a los lados en cada sitio. `grow` hace que asome al llegar. */
export function roadside(world: Highway, place: number, n: number, ahead: number, half: number, grow: number) {
  const { bits } = world;
  const rand = (k: number) => {
    const v = Math.sin(n * 12.9898 + k * 78.233 + place * 3.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (const side of [-1, 1]) {
    const r = rand(side);
    const out = half + 5 + rand(side + 4) * 15;
    const spot = (lateral: number) => world.at(ahead, side * lateral);
    const p = spot(out);
    const s = grow * (0.85 + rand(side + 8) * 0.4);
    const turn = r * 6;
    if (place === 0) {
      if (n % 3 === 0) {
        const near = spot(half + 6.8);
        bits.palm.put(near.x, near.y, near.z, { s, ry: side > 0 ? turn : turn * 2 });
      } else if (side < 0 && r < 0.35) bits.umbrella.put(p.x, p.y, p.z, { s, ry: turn });
      else if (side > 0 && r < 0.13) {
        const deep = spot(34);
        world.towers[2]!.put(deep.x, deep.y, deep.z, { s, ry: deep.ry, color: ['#ffd9b0', '#ff9a8a', '#fff0d0'][n % 3]! });
        world.windows[2]!.put(deep.x, deep.y, deep.z, { s, ry: deep.ry });
      }
    } else if (place === 1) {
      if (r < 0.34) bits.cactus.put(p.x, p.y, p.z, { s, ry: turn });
      else if (r < 0.5) bits.boulder.put(p.x, p.y, p.z, { s, ry: turn });
      else if (r > 0.93) {
        const deep = spot(62);
        bits.mesa.put(deep.x, deep.y, deep.z, { s: s * 1.5, ry: turn });
      }
    } else if (place === 2 || place === 4) {
      if (r < 0.82) bits[place === 2 ? 'pine' : 'snowpine'].put(p.x, p.y, p.z, { s, ry: turn });
      if (r > 0.95) {
        const deep = spot(26);
        bits.cabin.put(deep.x, deep.y, deep.z, { s, ry: deep.ry - side * 0.9 });
      }
    } else if (place === 3) {
      if (n % 4 === 0) {
        const near = spot(half + 2.4);
        bits.lamp.put(near.x, near.y, near.z, { s: grow, ry: near.ry + (side > 0 ? Math.PI : 0) });
        const tip = spot(half + 0.4);
        bits.bulb.put(tip.x, tip.y + 6.9 * grow, tip.z, { ry: tip.ry });
      }
      if (n % 2 === (side > 0 ? 0 : 1)) {
        const deep = spot(half + 11 + rand(side + 4) * 5);
        const kind = Math.floor(rand(side + 2) * 3);
        world.towers[kind]!.put(deep.x, deep.y - 0.5, deep.z, { s: grow, ry: deep.ry, color: ['#5a4f9a', '#7a4a96', '#3f5a9e', '#8a4f7a'][Math.floor(r * 4)]! });
        world.windows[kind]!.put(deep.x, deep.y - 0.5, deep.z, { s: grow, ry: deep.ry });
      }
    } else if (r < 0.45) bits.pyramid.put(p.x, p.y, p.z, { s: s * 4.4, ry: p.ry });
    if (place !== 3 && (n + side * 11) % 46 === 0) {
      const near = spot(half + 13);
      bits.billboard.put(near.x, near.y, near.z, { s: grow, ry: near.ry - side * 0.35 });
    }
    if (place === 4 || (place === 0 && side < 0)) {
      const edge = spot(half + 5);
      bits.rail.put(edge.x, edge.y, edge.z, { ry: edge.ry });
    }
  }
  if (place === 5 && n % 9 === 0) {
    const p = world.at(ahead, 0);
    bits[n % 18 ? 'arch' : 'arch2'].put(p.x, p.y, p.z, { ry: p.ry, sy: grow });
  }
  if (half < HALF + 1 && n % 3 === 0) for (const lane of [-1.87, 1.87]) {
    const p = world.at(ahead, lane);
    bits.dash.put(p.x, p.y + 0.02, p.z, { ry: p.ry });
  }
}
