import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#4b2e1e';
export const TILES: Record<string, string> = { r: '#d8402f', o: '#e8904a', y: '#f2c23a', g: '#5aa03c', b: '#2f7ac0', k: '#3a3440', w: '#f8f4ea', n: '#8a5a38', p: '#f07aa8', c: '#7accec', v: '#8a5ac8', '#': '#c8603a' };
export const MOODS: readonly Mood[] = [
  { sky: '#e8d0a8', above: '#fffaf0', below: '#c8a888', sun: '#fff0d0', ambient: 2, power: 2 }, { sky: '#a8dcf0', above: '#ffffff', below: '#c8b898', sun: '#fff4d8', ambient: 2, power: 2.1 },
  { sky: '#c8e8a8', above: '#ffffff', below: '#a8b888', sun: '#fff4d0', ambient: 2, power: 2.1 }, { sky: '#a0d8d8', above: '#f8ffff', below: '#98b8b8', sun: '#fff4e4', ambient: 2, power: 2 },
  { sky: '#ffb890', above: '#fff4ec', below: '#c89888', sun: '#ffe4c0', ambient: 2, power: 2 }, { sky: '#5a3a7a', above: '#fff0ff', below: '#9a7aa8', sun: '#ffecc8', ambient: 2, power: 2.1 },
];
export const FLOORS = [
  { floor: ['#e8d4b0', '#dcc49a'], frame: '#a85a38', trim: '#f0c060', extra: '#c8743a' }, { floor: ['#f4ecdc', '#e4d6bc'], frame: '#3a7a9a', trim: '#f4e8c8', extra: '#5aa84a' },
  { floor: ['#a8d078', '#9ac46a'], frame: '#8a5a34', trim: '#f0d080', extra: '#e8604a' }, { floor: ['#d8f0ec', '#bce0dc'], frame: '#2a7a80', trim: '#ffffff', extra: '#6ad0e0' },
  { floor: ['#f8dcc0', '#ecc8a4'], frame: '#b0503a', trim: '#ffe4b0', extra: '#e87a9a' }, { floor: ['#f0e4f4', '#d8c4e4'], frame: '#6a2a7a', trim: '#ffd23f', extra: '#b03a6a' },
] as const;

const WEAR: Record<string, () => Part[]> = {
  aprendiz: () => [box([0.5, 0.5, 0.06], '#c8603a', [0, 0.62, 0.36], [-0.1, 0, 0]), ball([0.38, 0.13, 0.36], '#f4e8d0', [0, 1.66, 0.02])], laurel: () => [-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => ball([0.06, 0.12, 0.04], '#4a8a3a', [k * (0.36 - i * 0.04), 1.44 + i * 0.07, 0.22 - i * 0.12], [0.3, 0, k * 0.8]))),
  gladiadora: () => [ball([0.41, 0.3, 0.4], '#d8a03a', [0, 1.56, -0.02]), box([0.08, 0.3, 0.6], '#d8362a', [0, 1.84, -0.04]), box([0.1, 0.24, 0.06], '#d8a03a', [0, 1.36, 0.42])], pintora: () => [ball([0.42, 0.13, 0.4], '#3a3a6a', [0.08, 1.68, 0], [0, 0, -0.2]), ball(0.05, '#3a3a6a', [0.12, 1.83, 0]), ball([0.05, 0.05, 0.02], '#ffd23f', [0.2, 0.75, 0.4]), ball([0.06, 0.05, 0.02], '#4a9ae0', [-0.12, 0.55, 0.42])],
  legionaria: () => [ball([0.41, 0.28, 0.4], '#c8ccd4', [0, 1.57, -0.02]), ...[-2, -1, 0, 1, 2].map((i) => box([0.12, 0.26, 0.08], '#d8362a', [i * 0.12, 1.86 - Math.abs(i) * 0.05, 0]))], arqueologa: () => [tube(0.56, 0.56, 0.04, '#8a6438', [0, 1.6, 0], [0, 0, 0], 20), ball([0.34, 0.24, 0.33], '#a8804a', [0, 1.67, 0]), tube(0.345, 0.345, 0.07, INK, [0, 1.64, 0], [0, 0, 0], 20)],
  musa: () => [tube(0.36, 0.42, 0.5, W, [0, 0.5, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.07, i % 2 ? '#ff9ac4' : W, [Math.sin(i * 1.05) * 0.33, 1.62, Math.cos(i * 1.05) * 0.3]))], emperatriz: () => [tube(0.28, 0.25, 0.13, '#ffd23f', [0, 1.72, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4].map((i) => cone(0.06, 0.18, '#ffd23f', [Math.sin(i * 1.257) * 0.23, 1.84, Math.cos(i * 1.257) * 0.23], [0, 0, 0], 4)), ball([0.5, 0.62, 0.14], '#8a2a8a', [0, 0.62, -0.3])],
};
/** Lina, la lagartija mosaiquista. */
export class Lizard {
  readonly group = new Group();
  constructor(skin: string, color: string) {
    this.group.add(model(fuse([
      ball([0.4, 0.52, 0.36], color, [0, 0.58, 0], [0, 0, 0], 20), ball([0.28, 0.4, 0.14], '#f8f0c8', [0, 0.56, 0.27], [0, 0, 0], 16), ball([0.42, 0.35, 0.4], color, [0, 1.38, 0.04], [0, 0, 0], 20), ball([0.3, 0.19, 0.24], color, [0, 1.27, 0.32], [0, 0, 0], 16),
      ...[-1, 1].flatMap((k) => [ball(0.16, W, [k * 0.23, 1.58, 0.24], [0, 0, 0], 14), ball([0.08, 0.1, 0.06], INK, [k * 0.21, 1.59, 0.37]), ball(0.028, W, [k * 0.19, 1.63, 0.42]), ball([0.06, 0.035, 0.03], '#ff9a8a', [k * 0.3, 1.27, 0.42]), ball(0.02, INK, [k * 0.06, 1.32, 0.55]), ball([0.13, 0.09, 0.2], color, [k * 0.22, 0.08, 0.14]), ball([0.1, 0.1, 0.24], color, [k * 0.42, 0.75, 0.2], [0.5, k * 0.3, 0])]),
      ...[-2, -1, 0, 1, 2].map((i) => ball([0.03, 0.02, 0.02], INK, [i * 0.055, 1.19 + Math.abs(i) * 0.014, 0.54 - Math.abs(i) * 0.012])),
      ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.17 - i * 0.022, color, [Math.sin(i * 0.5) * 0.35, 0.16 + i * 0.03, -0.32 - i * 0.17], [0, 0, 0], 12)), ...[0, 1, 2].map((i) => cone(0.07, 0.15, '#f2c23a', [0, 1.5 - i * 0.38, -0.35 + i * 0.03], [-1.3, 0, 0], 4)),
      tube(0.03, 0.035, 0.45, '#8a5a34', [0.5, 0.95, 0.4], [0.2, 0, -0.1], 8), box([0.28, 0.13, 0.13], '#c8ccd4', [0.52, 1.18, 0.44]), ...(WEAR[skin] ?? WEAR.aprendiz!)(),
    ])));
  }
}

export class Villa extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 90, far: 190, sun: [-6, 16, 6], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    // Cuatro piedrecitas irregulares por casilla, como en un mosaico de verdad.
    const chips = [[-0.235, -0.235, 0.45, 0.43], [0.235, -0.23, 0.43, 0.46], [0.23, 0.235, 0.46, 0.44], [-0.235, 0.24, 0.44, 0.45]] as const;
    this.bits = {
      slab: batch([box([1, 1, 1], W)], 60), base: batch([box([0.95, 0.1, 0.95], W, [0, -0.04, 0])], 200), tile: batch(chips.map(([x, z, w, d], i) => box([w, 0.2, d], W, [x, 0.1, z], [0, (i - 1.5) * 0.03, 0])), 200), cross: batch([box([0.46, 0.05, 0.09], W, [0, 0.04, 0], [0, 0.785, 0]), box([0.46, 0.05, 0.09], W, [0, 0.04, 0], [0, -0.785, 0])], 200, { shadow: false }), ring: batch(Array.from({ length: 4 }, (_, i) => box([1, 0.06, 0.1], W, [Math.sin(i * 1.5708) * 0.48, 0.1, Math.cos(i * 1.5708) * 0.48], [0, i * 1.5708, 0])), 2, glow()), floor: batch([box([2.92, 0.2, 2.92], W, [0, -0.1, 0])], 260),
      column: batch([box([1.3, 0.3, 1.3], W, [0, 0.15, 0]), tube(0.45, 0.52, 3.6, W, [0, 2.1, 0], [0, 0, 0], 14), ...Array.from({ length: 8 }, (_, i) => tube(0.07, 0.08, 3.5, '#e8dcc8', [Math.sin(i * 0.785) * 0.47, 2.1, Math.cos(i * 0.785) * 0.47], [0, 0, 0], 6)), box([1.3, 0.3, 1.3], W, [0, 4.05, 0]), ...[-1, 1].map((k) => tube(0.28, 0.28, 1.2, W, [k * 0.55, 3.85, 0], [1.57, 0, 0], 14))], 14), jar: batch([ball([0.6, 0.75, 0.6], W, [0, 0.85, 0], [0, 0, 0], 18), tube(0.24, 0.32, 0.5, W, [0, 1.65, 0], [0, 0, 0], 16), tube(0.36, 0.3, 0.14, W, [0, 1.92, 0], [0, 0, 0], 16), tube(0.605, 0.605, 0.2, '#3a2c2a', [0, 0.95, 0], [0, 0, 0], 20), ...[-1, 1].map((k) => tube(0.06, 0.06, 0.7, W, [k * 0.5, 1.55, 0], [0, 0, k * 0.5], 8))], 8), bush: batch([tube(0.5, 0.36, 0.6, '#c8743a', [0, 0.3, 0], [0, 0, 0], 16), ball(0.75, '#5aa84a', [0, 1.15, 0], [0, 0, 0], 12), ball(0.5, '#6ab858', [0, 1.85, 0], [0, 0, 0], 12), ...[[0.3, 1.2, 0.66], [-0.4, 1.4, 0.5], [0.1, 1.95, 0.45], [0.55, 1.6, 0.25]].map(([x, y, z]) => ball(0.12, W, [x!, y!, z!]))], 10), pile: batch(Array.from({ length: 12 }, (_, i) => box([0.32, 0.18, 0.32], Object.values(TILES)[i % 11]!, [Math.sin(i * 2.4) * (0.2 + (i % 4) * 0.17), 0.1 + (i < 5 ? 0.18 : 0), Math.cos(i * 2.4) * (0.2 + (i % 4) * 0.17)], [0, i, 0])), 4),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
