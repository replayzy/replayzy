import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#3d2205';
export const MOODS: readonly Mood[] = [
  { sky: '#a8e0f4', above: '#ffffff', below: '#b8c880', sun: '#fff4c8', ambient: 2, power: 2.1 },
  { sky: '#ffd890', above: '#fff8e4', below: '#d0b070', sun: '#ffedc0', ambient: 2, power: 2.1 },
  { sky: '#d0b8f0', above: '#fbf4ff', below: '#a898c0', sun: '#fff0e0', ambient: 2, power: 2 },
  { sky: '#8ac8a8', above: '#f4fff4', below: '#7a9870', sun: '#ffeec0', ambient: 2, power: 2 },
  { sky: '#ffb4c8', above: '#fff4f8', below: '#c890a0', sun: '#fff0d0', ambient: 2, power: 2.1 },
];
export const FIELDS = [
  { ground: '#8ad05a', petal: ['#ffffff', '#ff8a9a'], tree: '#4ab058', fruit: '#8ad05a' }, { ground: '#b8cc5a', petal: ['#ffffff', '#ffe27a'], tree: '#3a9a4a', fruit: '#ff9a2a' }, { ground: '#a894d8', petal: ['#8a5ad8', '#b88aff'], tree: '#8a6ac8', fruit: '#c8a0ff' },
  { ground: '#5a9a54', petal: ['#ff7a4a', '#ffd84a'], tree: '#2a7a4a', fruit: '#2a7a4a' }, { ground: '#78c86a', petal: ['#ff5a8a', '#ffb0d0'], tree: '#e86a9a', fruit: '#ffd0e0' },
] as const;
/** Prisma hexagonal con la punta hacia arriba de la pantalla. */
const hex = (r: number, h: number, color: string, y: number, top = r): Part => tube(top, r, h, color, [0, y, 0], [0, 0, 0], 6);
const bee = (body: string, dark: string): Part[] => [
  ball([0.42, 0.4, 0.55], body, [0, 0, -0.1], [0, 0, 0], 22), ...[-0.38, -0.12].map((z) => tube(0.42 - Math.abs(z + 0.1) * 0.35, 0.42 - Math.abs(z + 0.1) * 0.35, 0.13, dark, [0, 0, z], [1.57, 0, 0], 22)), cone(0.08, 0.2, dark, [0, -0.02, -0.72], [-1.57, 0, 0], 8), ball([0.36, 0.35, 0.33], body, [0, 0.12, 0.42], [0, 0, 0], 20),
  ...[-1, 1].flatMap((k) => [ball([0.1, 0.125, 0.05], W, [k * 0.14, 0.18, 0.7]), ball([0.05, 0.075, 0.04], INK, [k * 0.13, 0.18, 0.745]), ball([0.06, 0.04, 0.03], '#ff8a7a', [k * 0.25, 0.05, 0.65]), tube(0.022, 0.022, 0.3, dark, [k * 0.13, 0.53, 0.45], [0.3, 0, -k * 0.35], 6), ball(0.06, dark, [k * 0.185, 0.68, 0.5]), ball([0.07, 0.1, 0.07], dark, [k * 0.2, -0.36, 0.1])]),
  ...[-1, 0, 1].map((i) => ball([0.03, 0.022, 0.02], INK, [i * 0.045, 0.02 + Math.abs(i) * 0.02, 0.755])),
];
const WEAR: Record<string, () => Part[]> = {
  clasica: () => [], flor: () => [...[0, 1, 2, 3, 4].map((i) => ball([0.08, 0.04, 0.08], W, [0.2 + Math.sin(i * 1.257) * 0.09, 0.45, 0.42 + Math.cos(i * 1.257) * 0.09])), ball(0.06, '#ffc62a', [0.2, 0.47, 0.42])], aviadora: () => [ball([0.37, 0.24, 0.33], '#6a3a1c', [0, 0.24, 0.36]), ...[-1, 1].map((k) => tube(0.12, 0.12, 0.07, '#8ad8ff', [k * 0.14, 0.36, 0.66], [1.2, 0, 0], 14)), tube(0.33, 0.33, 0.13, '#e8404a', [0, -0.06, 0.2], [1.2, 0, 0], 16), box([0.1, 0.09, 0.5], '#e8404a', [0.3, -0.02, -0.15])],
  menta: () => [-1, 1].map((k) => ball([0.15, 0.03, 0.08], '#3ac88a', [k * 0.12, 0.47, 0.4], [0, k * 0.5, k * 0.3])), detective: () => [ball([0.35, 0.17, 0.32], '#a8804a', [0, 0.36, 0.38]), box([0.3, 0.03, 0.2], '#8a6438', [0, 0.32, 0.7], [0.3, 0, 0]), tube(0.13, 0.13, 0.03, '#a8e8ff', [0.52, -0.05, 0.55], [1.57, 0, 0], 16), tube(0.025, 0.025, 0.25, INK, [0.52, -0.27, 0.55])],
  abejorro: () => Array.from({ length: 9 }, (_, i) => ball(0.13, '#fff0d8', [Math.sin(i * 0.7) * 0.33, Math.cos(i * 0.7) * 0.33, 0.18])), noche: () => [ball([0.35, 0.34, 0.28], '#e8ffa0', [0, 0, -0.52])], reina: () => [tube(0.2, 0.17, 0.1, '#ffd23f', [0, 0.48, 0.4], [0, 0, 0], 16), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.14, '#ffd23f', [Math.sin(i * 1.257) * 0.16, 0.58, 0.4 + Math.cos(i * 1.257) * 0.16], [0, 0, 0], 4)), ball([0.45, 0.4, 0.12], '#c82a5a', [0, 0.05, -0.62], [0.3, 0, 0])],
};
export class Bee {
  readonly group = new Group();
  readonly wings: Group[] = [];
  constructor(skin: string, colors: readonly [string, string]) {
    this.group.add(model(fuse([...bee(...colors), ...(WEAR[skin] ?? WEAR.clasica!)()])));
    for (const k of [-1, 1]) {
      const wing = new Group();
      wing.add(model(fuse([ball([0.34, 0.03, 0.2], '#e8f8ff', [k * 0.34, 0, 0], [0, k * 0.3, 0]), ball([0.22, 0.03, 0.13], '#d0ecff', [k * 0.24, -0.02, -0.2], [0, k * 0.7, 0])])));
      wing.position.set(k * 0.14, 0.36, -0.08);
      this.wings.push(wing);
      this.group.add(wing);
    }
  }
}

export class Apiary extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 110, far: 230, sun: [-6, 16, 7], shadow: 15 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      wall: batch([hex(1.08, 0.7, W, -0.35)], 95), pit: batch([hex(0.86, 0.1, '#fff0c4', 0.02), hex(0.94, 0.06, '#e8a020', 0)], 95), wax: batch([hex(0.93, 0.36, W, 0.18, 0.86), hex(0.72, 0.07, '#ffdc78', 0.38, 0.62), ball([0.2, 0.04, 0.1], '#fff8dc', [-0.28, 0.41, -0.26], [0, 0.5, 0])], 95), honey: batch([ball([0.6, 0.1, 0.6], '#ffb01c', [0, 0.06, 0], [0, 0, 0], 16), ball([0.18, 0.05, 0.1], '#ffe8a0', [-0.2, 0.14, -0.18], [0, 0.5, 0])], 95), pollen: batch([[0, 0, 0.3], [0.32, 0.15, 0.22], [-0.3, 0.2, 0.24], [0.1, -0.34, 0.24], [-0.24, -0.26, 0.2]].map(([x, z, r]) => ball([r!, r! * 0.8, r!], '#f2a800', [x! * 1.2, 0.2, z! * 1.2], [0, 0, 0], 8)), 16),
      leaf: batch([ball([0.24, 0.05, 0.46], '#4aa84a', [0, 0, 0], [0, 0.6, 0]), box([0.035, 0.04, 0.8], '#2a7a34', [0, 0.04, 0], [0, 0.6, 0])], 40), jar: batch([tube(0.27, 0.3, 0.42, '#ffb01c', [0, 0.25, 0], [0, 0, 0], 16), tube(0.29, 0.29, 0.1, '#e8404a', [0, 0.5, 0], [0, 0, 0], 16), box([0.3, 0.2, 0.03], '#fff8e4', [0, 0.25, 0.29])], 10), wasp: batch([ball([0.22, 0.2, 0.34], '#ffd23f', [0, 0.34, -0.1]), ...[-0.24, -0.06].map((z) => tube(0.215, 0.215, 0.07, INK, [0, 0.34, z], [1.57, 0, 0], 14)), cone(0.07, 0.24, INK, [0, 0.33, -0.5], [-1.57, 0, 0], 8), ball([0.2, 0.19, 0.18], INK, [0, 0.42, 0.24]), ...[-1, 1].flatMap((k) => [ball([0.085, 0.09, 0.05], W, [k * 0.085, 0.47, 0.38]), ball([0.04, 0.045, 0.03], '#d02a1a', [k * 0.075, 0.46, 0.425]), box([0.13, 0.035, 0.03], '#ffd23f', [k * 0.09, 0.56, 0.38], [0, 0, k * 0.5]), ball([0.32, 0.02, 0.14], '#e8f4ff', [k * 0.32, 0.55, -0.08], [0, k * 0.4, k * 0.35])])], 30), alarm: batch([hex(0.88, 0.06, '#ff5a3a', 0.06)], 30, glow()),
      ring: batch(Array.from({ length: 6 }, (_, i) => box([0.92, 0.06, 0.12], W, [Math.sin((i + 0.5) * 1.0472) * 0.8, 0, Math.cos((i + 0.5) * 1.0472) * 0.8], [0, (i + 0.5) * 1.0472, 0])), 14, glow()), sign: batch([tube(0.6, 0.66, 0.26, '#7a3f00', [0, 0.13, 0], [0, 0, 0], 20), tube(0.5, 0.5, 0.03, '#fff4d2', [0, 0.27, 0], [0, 0, 0], 20), cone(0.34, 0.4, '#7a3f00', [0, 0.12, 0.72], [1.57, 0, 0], 4)], 10), beam: batch([box([0.3, 0.02, 1], W, [0, 0, 0.5])], 10, glow(0.45)),
      ground: batch([box([160, 0.4, 160], W)], 1), stem: batch([tube(0.03, 0.04, 0.6, '#4a9a3a', [0, 0.3, 0], [0, 0, 0], 5), ...[0, 1, 2, 3, 4].map((i) => ball([0.17, 0.05, 0.17], W, [Math.sin(i * 1.257) * 0.19, 0.62, Math.cos(i * 1.257) * 0.19], [0, 0, 0], 8)), ball([0.13, 0.08, 0.13], '#ffc62a', [0, 0.65, 0], [0, 0, 0], 8)], 150), tree: batch([tube(0.3, 0.42, 2, '#8a5a34', [0, 1, 0]), ball(1.6, W, [0, 3, 0], [0, 0, 0], 12), ball(1.1, W, [1, 2.4, 0.5], [0, 0, 0], 10), ball(1.05, W, [-0.95, 2.5, 0.3], [0, 0, 0], 10)], 12), fruit: batch([ball(0.24, W, [0, 0, 0], [0, 0, 0], 8)], 60), house: batch([0, 1, 2, 3].map((i) => ball([1.1 - i * 0.2, 0.42, 1.1 - i * 0.2], i % 2 ? '#ffc040' : '#ffd060', [0, 0.4 + i * 0.52, 0], [0, 0, 0], 18)).concat([ball([0.28, 0.34, 0.1], INK, [0, 0.55, 1.04]), tube(0.12, 0.16, 0.9, '#8a5a34', [0, -0.3, 0])]), 3), speck: batch([ball(0.07, W, [0, 0, 0], [0, 0, 0], 6)], 40, glow(0.8)),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
