import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#2a2430';
export const MOODS: readonly Mood[] = [
  { sky: '#9ad4f0', above: '#ffffff', below: '#b8c0b0', sun: '#fff4d8', ambient: 2, power: 2.1 }, { sky: '#b8e4a8', above: '#ffffff', below: '#a8b898', sun: '#fff2d0', ambient: 2, power: 2.1 },
  { sky: '#f0c898', above: '#fff6e8', below: '#b89880', sun: '#ffe8c0', ambient: 2, power: 2 }, { sky: '#a8e0e8', above: '#f8ffff', below: '#98b0b8', sun: '#fff6e8', ambient: 2, power: 2 },
  { sky: '#c8b8e8', above: '#fcf8ff', below: '#a898b8', sun: '#fff0e0', ambient: 2, power: 2 }, { sky: '#4a3a78', above: '#fff0ff', below: '#8a78a8', sun: '#ffe8c8', ambient: 2, power: 2.1 },
];
export const HOMES = [
  { ground: '#8ccf6a', path: '#d8c8a8', floor: ['#e8bc84', '#deae74'], wall: '#fff4e0', top: '#0f78c8', leaf: '#4aa850', sofa: '#e8604a' }, { ground: '#78c058', path: '#e0c8a0', floor: ['#d89a68', '#cc8c5a'], wall: '#fbe8c8', top: '#d8573a', leaf: '#3a9048', sofa: '#3a9ab0' },
  { ground: '#c0a868', path: '#a88860', floor: ['#b87850', '#a86a44'], wall: '#e8dcc0', top: '#6a8a4a', leaf: '#8a9a3a', sofa: '#7a5ac0' }, { ground: '#e8d8b0', path: '#ffffff', floor: ['#f4f0e8', '#cfe0e4'], wall: '#fff8f0', top: '#18a0a0', leaf: '#4ab078', sofa: '#f08a4a' },
  { ground: '#a8a0c0', path: '#e0dcec', floor: ['#ece6f2', '#d6cce4'], wall: '#fffaff', top: '#7a4ab8', leaf: '#5a9a88', sofa: '#e84a7a' }, { ground: '#5a7a5a', path: '#c8b088', floor: ['#f8ecd0', '#c86a78'], wall: '#fff0d8', top: '#e8b030', leaf: '#3a7a4a', sofa: '#8a2a5a' },
] as const;

const WEAR: Record<string, (c: string) => Part[]> = {
  gorra: (c) => [ball([0.35, 0.22, 0.35], c, [0, 1.52, 0]), box([0.44, 0.05, 0.3], c, [0, 1.5, 0.4], [0.15, 0, 0]), ball([0.1, 0.09, 0.03], '#ffcc00', [0, 1.6, 0.32])], casco: (c) => [ball([0.4, 0.28, 0.4], c, [0, 1.5, 0]), tube(0.46, 0.46, 0.05, c, [0, 1.49, 0], [0, 0, 0], 18), box([0.08, 0.08, 0.7], W, [0, 1.75, 0])],
  jardinera: (c) => [tube(0.58, 0.58, 0.04, '#f0d080', [0, 1.54, 0], [0, 0, 0], 20), ball([0.34, 0.2, 0.34], '#f0d080', [0, 1.58, 0]), tube(0.35, 0.35, 0.08, c, [0, 1.58, 0], [0, 0, 0], 18)], verano: (c) => [-1, 1].flatMap((k) => [ball([0.17, 0.13, 0.05], c, [k * 0.19, 1.33, 0.42]), box([0.04, 0.04, 0.5], c, [k * 0.37, 1.35, 0.18])]),
  detective: (c) => [tube(0.52, 0.52, 0.05, c, [0, 1.54, 0], [0, 0, 0], 20), tube(0.28, 0.34, 0.34, c, [0, 1.7, 0], [0, 0, 0], 16), tube(0.35, 0.35, 0.08, INK, [0, 1.6, 0], [0, 0, 0], 16)], chef: (c) => [tube(0.3, 0.28, 0.3, c, [0, 1.66, 0], [0, 0, 0], 16), ...[0, 1, 2, 3, 4].map((i) => ball(0.18, c, [Math.sin(i * 1.257) * 0.18, 1.88, Math.cos(i * 1.257) * 0.18]))],
  astronauta: (c) => [ball([0.42, 0.32, 0.42], c, [0, 1.46, -0.08]), tube(0.03, 0.03, 0.35, INK, [0.2, 1.85, -0.1]), ball(0.07, '#ff5a4a', [0.2, 2.04, -0.1]), box([0.5, 0.5, 0.2], c, [0, 0.8, -0.5])], dorada: (c) => [tube(0.28, 0.24, 0.14, '#fff0a0', [0, 1.62, 0], [0, 0, 0], 16), ...[0, 1, 2, 3, 4].map((i) => cone(0.06, 0.18, '#fff0a0', [Math.sin(i * 1.257) * 0.23, 1.76, Math.cos(i * 1.257) * 0.23], [0, 0, 0], 4)), ball([0.44, 0.5, 0.12], c, [0, 0.72, -0.4])],
};
/** Berta, la elefanta de las mudanzas. Mira hacia +z. */
export class Elephant {
  readonly group = new Group();
  private readonly legs: Group[] = [];
  private readonly ears: Group[] = [];
  constructor(skin: string, color: string, wear: string) {
    this.group.add(model(fuse([
      ball([0.42, 0.44, 0.42], color, [0, 0.66, 0], [0, 0, 0], 18), ball([0.38, 0.36, 0.36], color, [0, 1.25, 0.06], [0, 0, 0], 18), tube(0.4, 0.44, 0.2, '#ffcc00', [0, 0.68, 0], [0, 0, 0], 20), box([0.3, 0.24, 0.06], '#0057a8', [0, 0.72, 0.42]), tube(0.03, 0.05, 0.35, color, [0, 0.6, -0.48], [0.7, 0, 0], 6),
      ...[0, 1, 2, 3, 4].map((i) => ball(0.13 - i * 0.012, color, [0, 1.12 - i * 0.12, 0.42 + Math.sin(i * 0.9) * 0.1], [0, 0, 0], 12)),
      ...[-1, 1].flatMap((k) => [ball([0.075, 0.1, 0.05], W, [k * 0.17, 1.34, 0.38]), ball([0.05, 0.07, 0.04], INK, [k * 0.165, 1.34, 0.41]), ball(0.018, W, [k * 0.15, 1.37, 0.45]), ball([0.06, 0.035, 0.03], '#ff9aa8', [k * 0.25, 1.17, 0.36]), cone(0.05, 0.2, '#fffbe8', [k * 0.17, 1.04, 0.44], [1.9, 0, 0], 8), ball([0.11, 0.11, 0.24], color, [k * 0.4, 0.86, 0.22], [0.2, 0, 0])]), ...(WEAR[skin] ?? WEAR.gorra!)(wear),
    ])));
    for (const k of [-1, 1]) {
      const leg = model(fuse([tube(0.15, 0.17, 0.34, color, [0, -0.15, 0], [0, 0, 0], 12), ...[-1, 0, 1].map((i) => ball(0.045, '#fff4e0', [i * 0.08, -0.29, 0.14]))]));
      leg.position.set(k * 0.2, 0.33, 0);
      const ear = model(fuse([ball([0.3, 0.36, 0.07], color, [k * 0.26, -0.04, 0], [0, 0, 0], 16), ball([0.21, 0.26, 0.05], '#ffb8c0', [k * 0.27, -0.05, 0.04], [0, 0, 0], 14)]));
      ear.position.set(k * 0.3, 1.32, 0);
      this.legs.push(leg as unknown as Group);
      this.ears.push(ear as unknown as Group);
      this.group.add(leg, ear);
    }
  }
  pose(time: number, stride: number, lean: number) {
    this.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(stride * Math.PI + i * Math.PI) * 0.7; });
    this.ears.forEach((ear, i) => { ear.rotation.y = (i ? 1 : -1) * (0.35 + Math.sin(time * 2.4) * 0.16 + lean * 0.4); });
    this.group.rotation.x = lean * 0.18;
  }
}

/** Muebles de una casilla. */
const ITEMS: Part[][] = [
  [box([0.8, 1.05, 0.72], '#7ad0d8', [0, 0.54, 0]), box([0.74, 0.03, 0.03], '#3a8a98', [0, 0.72, 0.36]), box([0.05, 0.22, 0.05], W, [0.27, 0.88, 0.38]), box([0.05, 0.28, 0.05], W, [0.27, 0.5, 0.38]), box([0.14, 0.1, 0.02], '#ffd23f', [-0.18, 0.88, 0.37], [0, 0, 0.2]), ball([0.05, 0.05, 0.02], '#ff5a4a', [-0.1, 0.55, 0.37])],
  [box([0.84, 0.8, 0.78], '#f4f6fa', [0, 0.41, 0]), tube(0.27, 0.27, 0.06, '#9aa6b8', [0, 0.36, 0.39], [1.57, 0, 0], 20), tube(0.21, 0.21, 0.08, '#4a90c8', [0, 0.36, 0.39], [1.57, 0, 0], 20), box([0.84, 0.05, 0.78], '#c0c8d8', [0, 0.82, 0]), ball(0.04, '#ff8a4a', [0.3, 0.72, 0.4]), box([0.2, 0.07, 0.03], INK, [-0.2, 0.72, 0.39])],
  [box([0.8, 0.3, 0.74], '#f0b030', [0, 0.3, 0]), box([0.82, 0.6, 0.2], '#f0b030', [0, 0.62, -0.28]), ...[-1, 1].map((k) => ball([0.12, 0.15, 0.36], '#e09a20', [k * 0.36, 0.52, 0.04])), ball([0.27, 0.09, 0.27], '#ffd26a', [0, 0.48, 0.06]), ...[-1, 1].flatMap((k) => [-1, 1].map((j) => tube(0.04, 0.03, 0.16, '#7a5030', [k * 0.3, 0.08, j * 0.28])))],
  [box([0.8, 0.7, 0.76], '#d8a468', [0, 0.36, 0]), box([0.82, 0.02, 0.18], '#f4dcb0', [0, 0.72, 0]), box([0.19, 0.25, 0.02], '#f4dcb0', [0, 0.6, 0.385]), ...[-1, 1].map((k) => box([0.03, 0.18, 0.02], INK, [0.2 + k * 0.05, 0.22, 0.385])), ball([0.2, 0.2, 0.2], '#4ab068', [0.1, 0.86, 0]), ball([0.15, 0.2, 0.15], '#5ac078', [-0.1, 0.92, 0.1])],
];

export class House extends World {
  readonly bits;
  readonly items: Batch[];
  constructor() {
    super({ mood: MOODS[0]!, near: 60, far: 130, sun: [-5, 14, 7], shadow: 11 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    this.items = ITEMS.map((parts) => batch(parts, 6));
    this.bits = {
      slab: batch([box([1, 1, 1], W)], 260), wall: batch([box([1, 0.9, 1], W, [0, 0.45, 0])], 80), cap: batch([box([1, 0.1, 1], W, [0, 0.94, 0]), box([0.72, 0.06, 0.72], '#fff2dc', [0, 1, 0])], 80), plank: batch([-1, 0, 1].map((i) => box([0.98, 0.12, 0.31], W, [0, -0.06, i * 0.33])), 80), water: batch([box([1, 0.05, 1], '#3ab4f0', [0, 0.02, 0]), ball([0.12, 0.02, 0.05], W, [0.2, 0.05, -0.2]), ball([0.05, 0.02, 0.05], W, [-0.25, 0.05, 0.2])], 60, { material: bright(0.72), shadow: false }),
      goal: batch([...[0, 1, 2, 3].map((i) => box([0.88, 0.05, 0.09], W, [Math.sin(i * 1.571) * 0.39, 0.03, Math.cos(i * 1.571) * 0.39], [0, i * 1.571, 0])), box([0.12, 0.05, 0.3], W, [0, 0.03, -0.06]), box([0.12, 0.05, 0.27], W, [-0.08, 0.03, 0.1], [0, 0.785, 0]), box([0.12, 0.05, 0.27], W, [0.08, 0.03, 0.1], [0, -0.785, 0])], 12, { shadow: false }), rug: batch([box([1.86, 0.05, 0.86], W, [0, 0.025, 0]), box([1.7, 0.06, 0.7], '#ffe9c0', [0, 0.025, 0]), box([1.5, 0.07, 0.5], W, [0, 0.025, 0]), ...[-1, 1].map((k) => box([0.1, 0.08, 0.32], '#ffe9c0', [k * 0.35, 0.025, 0]))], 4, { shadow: false }),
      sofa: batch([box([1.84, 0.3, 0.8], W, [0, 0.27, 0]), box([1.84, 0.56, 0.2], W, [0, 0.6, -0.31]), ...[-1, 1].flatMap((k) => [ball([0.13, 0.17, 0.38], W, [k * 0.84, 0.5, 0.03]), ball([0.36, 0.1, 0.28], '#fff0dc', [k * 0.38, 0.45, 0.08]), box([0.27, 0.27, 0.1], k > 0 ? '#ffcc00' : '#5ac0e0', [k * 0.5, 0.63, -0.14], [-0.3, 0, 0.3 * k]), ...[-1, 1].map((j) => tube(0.05, 0.04, 0.14, '#6a4428', [k * 0.78, 0.07, j * 0.3]))])], 4), plate: batch([box([0.8, 0.06, 0.8], '#5a5468', [0, 0.03, 0]), box([0.62, 0.1, 0.62], W, [0, 0.06, 0])], 4), door: batch([box([0.98, 1, 0.24], '#c87a3a', [0, 0.5, 0]), box([0.34, 0.6, 0.28], '#e09a54', [-0.23, 0.5, 0]), box([0.34, 0.6, 0.28], '#e09a54', [0.23, 0.5, 0]), ball(0.07, '#ffd23f', [0.02, 0.5, 0.16]), ball(0.07, '#ffd23f', [0.02, 0.5, -0.16])], 4), tick: batch([box([0.12, 0.3, 0.1], W, [-0.13, -0.02, 0], [0, 0, 0.785]), box([0.12, 0.52, 0.1], W, [0.09, 0.06, 0], [0, 0, -0.65]), ball([0.38, 0.38, 0.05], '#3ab85a', [0, 0.04, -0.06], [0, 0, 0], 20)], 6, { shadow: false }),
      tree: batch([tube(0.12, 0.18, 1, '#8a5a38', [0, 0.5, 0], [0, 0, 0], 8), ball(0.75, W, [0, 1.6, 0], [0, 0, 0], 12), ball(0.5, W, [0.35, 2.15, 0.1], [0, 0, 0], 12), ball(0.45, W, [-0.4, 1.95, 0.15], [0, 0, 0], 12)], 14), flower: batch([ball([0.35, 0.22, 0.35], '#4aa850', [0, 0.14, 0], [0, 0, 0], 8), ...[0, 1, 2, 3].map((i) => ball(0.09, W, [Math.sin(i * 1.7) * 0.2, 0.34, Math.cos(i * 1.7) * 0.2]))], 30), van: batch([box([2.2, 1.7, 3.2], '#f8f8f4', [0, 1.3, -0.5]), box([2.24, 0.42, 3.24], '#0f78c8', [0, 1.1, -0.5]), box([2.1, 1.1, 1.1], '#ffcc00', [0, 0.95, 1.6]), box([1.8, 0.5, 0.1], '#a8e0f4', [0, 1.2, 2.13], [-0.1, 0, 0]), ...[-1, 1].flatMap((k) => [ball(0.13, '#fff8c0', [k * 0.75, 0.7, 2.15]), ...[1.3, -1.2].map((z) => tube(0.42, 0.42, 0.3, INK, [k * 1, 0.42, z], [0, 0, 1.57], 18)), ...[1.3, -1.2].map((z) => tube(0.2, 0.2, 0.34, '#c8ccd4', [k * 1, 0.42, z], [0, 0, 1.57], 14))])], 2),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.items]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.items]) b.flush(); }
}
