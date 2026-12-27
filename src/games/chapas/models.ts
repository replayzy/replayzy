import { ball, Batch, box, bright, cone, fuse, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#2a1a10';
/** Metros de juego por unidad del campo. */
export const K = 0.16;
export const MOODS: readonly Mood[] = [
  { sky: '#8a4a2c', above: '#fff0dc', below: '#c08050', sun: '#ffe8c4', ambient: 1.9, power: 2 },
  { sky: '#8ed4e8', above: '#ffffff', below: '#c8b088', sun: '#fff4d0', ambient: 2, power: 2.2 },
  { sky: '#ffc88a', above: '#fff4e4', below: '#c89a78', sun: '#ffe0b0', ambient: 2, power: 2.1 },
  { sky: '#1c2350', above: '#dce0ff', below: '#5a5a90', sun: '#fff0d8', ambient: 1.9, power: 2.1 },
];
export const TABLES = [
  { name: 'El bar de siempre', wood: ['#b9743c', '#a8662f'], rim: '#6a3a1c', felt: ['#2a9a5c', '#319f64'], floor: '#6a3a26' },
  { name: 'La terraza', wood: ['#e8ecee', '#d4dce0'], rim: '#4a9ab8', felt: ['#48b06a', '#52ba74'], floor: '#c8b494' },
  { name: 'El chiringuito', wood: ['#e0b070', '#d0a060'], rim: '#a86a34', felt: ['#d09a54', '#d8a45e'], floor: '#f4dca4' },
  { name: 'La gran final', wood: ['#4a3a7a', '#42346e'], rim: '#ffc72c', felt: ['#2a7ac0', '#3084cc'], floor: '#14183a' },
] as const;

/** Chapa boca arriba con su corona de dientes. Se tiñe entera; la cara va encima. */
const crown = (): Part[] => [tube(0.6, 0.66, 0.24, W, [0, 0.14, 0], [0, 0, 0], 28), ...Array.from({ length: 21 }, (_, i) => {
  const a = (i / 21) * Math.PI * 2;
  return box([0.13, 0.24, 0.12], W, [Math.sin(a) * 0.63, 0.12, Math.cos(a) * 0.63], [0.18, a, 0]);
})];
/** Cara de chapa: `mean` frunce el ceño. */
const face = (mean: boolean): Part[] => [
  tube(0.5, 0.52, 0.05, '#fff4dd', [0, 0.27, 0], [0, 0, 0], 28),
  ...[-1, 1].flatMap((k) => [ball([0.15, 0.16, 0.17], W, [k * 0.17, 0.4, 0.02], [0, 0, 0], 14), ball([0.075, 0.09, 0.08], INK, [k * 0.155, 0.46, 0.13], [0, 0, 0], 10), ball(0.026, W, [k * 0.13, 0.53, 0.18]), ...(mean ? [box([0.24, 0.05, 0.08], INK, [k * 0.17, 0.58, 0.02], [0.3, 0, k * 0.42])] : [ball([0.07, 0.02, 0.05], '#ff9a8a', [k * 0.34, 0.3, 0.2])])]),
  ...(mean ? [box([0.22, 0.03, 0.05], INK, [0, 0.31, 0.32])] : [-2, -1, 0, 1, 2].map((i) => ball([0.035, 0.02, 0.035], INK, [i * 0.055, 0.305, 0.34 - Math.abs(i) * 0.022]))),
];
const HATS: Record<string, () => Part[]> = {
  estrella: () => [ball(0.09, '#c81f2b', [-0.06, 0.62, -0.3]), ball(0.09, '#e8392b', [0.1, 0.6, -0.3]), box([0.03, 0.2, 0.03], '#3a8a3a', [0.03, 0.74, -0.3], [0, 0, 0.4])],
  mar: () => [tube(0.2, 0.2, 0.09, W, [0, 0.6, -0.24], [-0.3, 0, 0], 16), ball([0.18, 0.09, 0.18], '#2a5ab0', [0, 0.65, -0.26])],
  huerta: () => [-1, 0, 1].map((k) => ball([0.06, 0.17, 0.05], '#5ac84a', [k * 0.09, 0.65, -0.3], [-0.3, 0, -k * 0.5])),
  tigre: () => [-1, 1].flatMap((k) => [ball([0.11, 0.12, 0.05], '#ff9a1f', [k * 0.27, 0.58, -0.22]), ball([0.06, 0.07, 0.05], '#ffe0c0', [k * 0.27, 0.58, -0.19]), box([0.04, 0.02, 0.2], INK, [k * 0.42, 0.29, 0])]),
  chicle: () => [ball(0.13, '#ff9ad0', [0, 0.36, 0.42]), ...[-1, 1].map((k) => cone(0.09, 0.16, '#ff3a94', [k * 0.09, 0.6, -0.28], [0, 0, k * 1.57], 6))],
  noche: () => [cone(0.2, 0.42, '#3a2a8a', [0, 0.72, -0.24], [-0.4, 0, 0], 14), ball(0.06, '#ffe27a', [0, 0.92, -0.33])],
  robot: () => [tube(0.02, 0.02, 0.25, '#6a7888', [0, 0.65, -0.28]), ball(0.07, '#4ae0ff', [0, 0.8, -0.28]), ...[-1, 1].map((k) => box([0.09, 0.14, 0.14], '#6a7888', [k * 0.44, 0.36, 0]))],
  oro: () => [tube(0.2, 0.17, 0.09, '#ffd84a', [0, 0.6, -0.24], [-0.3, 0, 0], 16), ...[-1, 0, 1].map((k) => cone(0.055, 0.14, '#ffd84a', [k * 0.12, 0.71, -0.25], [-0.3, 0, 0], 4))],
};
/** Colores de cada refresco. */
export const SODAS = ['#e8d021', '#ff8a2a', '#4ab8e8', '#8a4a2a', '#3a5ad0', '#f0e6d0', '#4ae0c8', '#7a2a6a', '#5a2418', '#f0a0b8', '#b87a3a', '#e0a83a', '#a8d8f0', '#b81f3a', '#5ac8f8', '#ffc72c'] as const;

export class Bar extends World {
  readonly bits;
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 40, far: 90, sun: [-6, 13, 6], shadow: 12 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      crown: batch(crown(), 40), mine: batch([...face(false), ...(HATS[skin] ?? HATS.estrella!)()], 4), foe: batch(face(true), 4), fan: batch(face(false), 30), pea: batch([ball(0.37, '#f0cf8a', [0, 0, 0], [0, 0, 0], 18), cone(0.12, 0.22, '#e0b866', [0, 0.08, 0.34], [1.4, 0, 0], 8), ball([0.03, 0.3, 0.32], '#c89a50', [0, 0.05, -0.08], [0, 0, 0], 12)], 1),
      slab: batch([box([1, 1, 1], W)], 60), chalk: batch([box([1, 0.012, 1], W)], 90, glow(0.75)), hoop: batch(Array.from({ length: 40 }, (_, i) => box([0.165, 0.012, 0.05], W, [Math.sin(i * 0.157) * 1, 0, Math.cos(i * 0.157) * 1], [0, i * 0.157, 0])), 14, glow(0.85)), dot: batch([ball([0.08, 0.02, 0.08], W, [0, 0, 0], [0, 0, 0], 10)], 90, glow()), tip: batch([cone(0.34, 0.6, W, [0, 0, 0.1], [Math.PI / 2, 0, 0], 3), box([0.22, 0.2, 0.5], W, [0, 0, -0.35])], 2, glow()),
      goal: batch([box([0.1, 0.62, 3.9], W, [1.05, 0.31, 0]), ...[-1, 1].map((k) => box([1.1, 0.62, 0.1], W, [0.52, 0.31, k * 1.92])), box([1.1, 0.05, 3.9], '#f0e0c0', [0.52, 0.02, 0]), box([0.09, 0.1, 3.94], '#fff4dd', [0, 0.64, 0]), ...[-1, 1].map((k) => tube(0.06, 0.06, 0.66, '#fff4dd', [0, 0.33, k * 1.92], [0, 0, 0], 8)), ...Array.from({ length: 9 }, (_, i) => box([1.02, 0.02, 0.025], '#fff4dd', [0.52, 0.62, -1.7 + i * 0.42])), ...Array.from({ length: 3 }, (_, i) => box([0.025, 0.02, 3.8], '#fff4dd', [0.2 + i * 0.32, 0.62, 0]))], 2),
      match: batch([box([0.07, 0.07, 0.9], '#f0d8a0', [0, 0, 0]), ball([0.08, 0.08, 0.11], '#e8392b', [0, 0, 0.47])], 14), glass: batch([tube(1, 0.86, 2.1, '#c8ecff', [0, 1.05, 0], [0, 0, 0], 22), tube(0.92, 0.82, 0.05, W, [0, 2.1, 0], [0, 0, 0], 22)], 6, { material: bright(0.35), shadow: true }), drink: batch([tube(0.86, 0.8, 1.45, W, [0, 0.78, 0], [0, 0, 0], 22), tube(0.05, 0.05, 2.4, '#ff6a8a', [0.25, 1.4, 0], [0, 0, -0.25], 8)], 14), cork: batch([tube(1, 0.92, 1.5, '#d8a468', [0, 0.75, 0], [0, 0, 0], 18), tube(1.12, 1.12, 0.32, '#e8392b', [0, 0.65, 0], [0, 0, 0], 22), ...[-1, 1].map((k) => ball([0.18, 0.22, 0.1], INK, [k * 0.36, 1.2, 0.93])), ...[[0.3, 0.2], [-0.4, -0.3], [0.1, -0.5]].map(([x, z]) => ball([0.1, 0.03, 0.12], '#b07c44', [x!, 1.5, z!]))], 6), spill: batch([ball([1, 0.02, 1], W, [0, 0, 0], [0, 0, 0], 28), ball([0.4, 0.02, 0.36], W, [0.8, 0, 0.45], [0, 0, 0], 18), ball([0.3, 0.02, 0.28], W, [-0.8, 0, -0.5], [0, 0, 0], 18)], 6, glow(0.5)), napkin: batch([box([1.75, 0.02, 1.75], '#fffaf0', [0, 0, 0], [0, 0.5, 0]), box([1.2, 0.024, 1.2], '#ffe0d8', [0, 0, 0], [0, 0.5, 0]), box([1, 0.028, 1], '#fffaf0', [0, 0, 0], [0, 0.5, 0])], 6), olive: batch([ball([0.24, 0.24, 0.3], '#8ab03a', [0, 0.28, 0], [0, 0, 0], 14), ball([0.1, 0.1, 0.06], '#e8392b', [0, 0.28, 0.27])], 3),
      bottle: batch([tube(0.62, 0.62, 1.7, W, [0, 0.85, 0], [0, 0, 0], 18), cone(0.62, 0.9, W, [0, 2.15, 0], [0, 0, 0], 18), tube(0.2, 0.24, 1, W, [0, 2.55, 0], [0, 0, 0], 12), tube(0.64, 0.64, 0.75, '#fff4dd', [0, 0.95, 0], [0, 0, 0], 18), tube(0.27, 0.27, 0.16, '#fff4dd', [0, 3.1, 0], [0, 0, 0], 14)], 10), bowl: batch([tube(1.2, 0.8, 0.5, '#f4f0e8', [0, 0.25, 0], [0, 0, 0], 24), ...Array.from({ length: 13 }, (_, i) => ball([0.24, 0.22, 0.24], i % 3 ? '#f0cf8a' : '#8ab03a', [Math.sin(i * 2.4) * (0.2 + (i % 4) * 0.23), 0.55, Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.23)], [0, 0, 0], 8))], 4), bulb: batch([ball(0.2, W, [0, 0, 0], [0, 0, 0], 10)], 40, glow()), spark: batch([ball(0.14, W, [0, 0, 0], [0, 0, 0], 8)], 40, glow(0.7)),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
