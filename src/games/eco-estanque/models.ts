import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#1c2030';
export const FROGS = ['#7ac840', '#ffb02a', '#ff5a5a', '#4ab8f0', '#b87af0', '#ff8ac8', '#f4f0e0'] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#2a6a8a', above: '#d8f4ff', below: '#3a7a70', sun: '#fff4d8', ambient: 1.9, power: 1.8 }, { sky: '#e88a78', above: '#fff0e0', below: '#6a6a80', sun: '#ffe0b0', ambient: 1.9, power: 1.9 },
  { sky: '#88a8b8', above: '#ffffff', below: '#6a8a90', sun: '#f4fff8', ambient: 2, power: 1.5 }, { sky: '#4aa8b8', above: '#e8ffff', below: '#3a8a80', sun: '#fff8d8', ambient: 1.9, power: 1.9 },
  { sky: '#1a2050', above: '#b8c8ff', below: '#2a4a78', sun: '#d8e4ff', ambient: 1.8, power: 1.6 }, { sky: '#4a1c58', above: '#ffd0f0', below: '#6a3a80', sun: '#ffe0c8', ambient: 1.9, power: 1.8 },
];
export const WATER = [
  { water: '#1f8a90', deep: '#177680', bank: '#4a9a50', pad: '#58b848' }, { water: '#5a7ab0', deep: '#4c6aa0', bank: '#a88a50', pad: '#78b850' }, { water: '#6a9aa0', deep: '#5c8a92', bank: '#7a9a80', pad: '#7ab888' },
  { water: '#28a8b8', deep: '#1e94a6', bank: '#58b068', pad: '#6ac850' }, { water: '#24388a', deep: '#1c2e78', bank: '#2a5a68', pad: '#3a8a70' }, { water: '#6a3a98', deep: '#5a2e86', bank: '#7a4a80', pad: '#8a6ac8' },
] as const;

const frogBody = (): Part[] => [ball([0.62, 0.48, 0.55], W, [0, 0.5, 0], [0, 0, 0], 20), ball([0.52, 0.36, 0.46], W, [0, 0.86, 0.08], [0, 0, 0], 20), ...[-1, 1].flatMap((k) => [ball(0.2, W, [k * 0.27, 1.17, 0.1], [0, 0, 0], 14), ball([0.24, 0.22, 0.4], W, [k * 0.58, 0.28, -0.04], [0, k * 0.35, 0], 14), ball([0.22, 0.07, 0.26], W, [k * 0.66, 0.08, 0.3], [0, k * 0.3, 0]), tube(0.075, 0.09, 0.42, W, [k * 0.32, 0.28, 0.44], [0.2, 0, k * 0.1], 8), ball([0.13, 0.05, 0.16], W, [k * 0.34, 0.08, 0.54])])];
const frogFace = (): Part[] => [ball([0.42, 0.36, 0.2], '#f8f8d8', [0, 0.46, 0.4], [0, 0, 0], 16), ...[-1, 1].flatMap((k) => [ball([0.14, 0.15, 0.08], W, [k * 0.27, 1.19, 0.24], [0, k * 0.2, 0]), ball([0.075, 0.1, 0.05], INK, [k * 0.26, 1.19, 0.3], [0, k * 0.2, 0]), ball(0.028, W, [k * 0.235, 1.23, 0.345]), ball([0.09, 0.05, 0.03], '#ff9a90', [k * 0.36, 0.82, 0.42])])];
/** Cada rana lleva lo suyo, para reconocerlas también sin el color. */
const PROPS: Part[][] = [
  [ball([0.34, 0.06, 0.34], '#e8c068', [0, 1.36, 0.04]), tube(0.19, 0.22, 0.2, '#e8c068', [0, 1.46, 0.04], [0, 0, 0], 14), tube(0.225, 0.225, 0.06, '#d84a3a', [0, 1.4, 0.04], [0, 0, 0], 14)], [cone(0.2, 0.46, '#5a6af0', [0, 1.52, 0.02], [0, 0, 0], 12), ball(0.08, W, [0, 1.77, 0.02])], [-1, 1].map((k) => cone(0.16, 0.3, '#fff0a0', [k * 0.16, 1.42, 0.05], [0, 0, k * 1.571], 8)).concat(ball(0.09, '#ffd23f', [0, 1.42, 0.05])), [tube(0.24, 0.24, 0.16, W, [0, 1.4, 0], [0, 0, 0], 16), ball([0.3, 0.12, 0.3], W, [0, 1.5, 0]), tube(0.245, 0.245, 0.06, '#2a4aa8', [0, 1.36, 0], [0, 0, 0], 16)],
  [0, 1, 2, 3, 4].map((i) => ball([0.1, 0.05, 0.1], '#fff4c0', [Math.sin(i * 1.257) * 0.12 + 0.24, 1.42, Math.cos(i * 1.257) * 0.12 + 0.05])).concat(ball(0.07, '#ffb02a', [0.24, 1.45, 0.05])), [...[0, 1, 2, 3, 4].map((i) => cone(0.07, 0.22, '#ffd23f', [Math.sin(i * 1.257) * 0.18, 1.48, Math.cos(i * 1.257) * 0.18], [0, 0, 0], 5)), tube(0.21, 0.2, 0.1, '#ffd23f', [0, 1.38, 0], [0, 0, 0], 16)], [...[-1, 1].map((k) => tube(0.19, 0.19, 0.04, INK, [k * 0.27, 1.19, 0.33], [1.571, 0, 0], 16)), box([0.18, 0.05, 0.05], INK, [0, 1.2, 0.34])],
];

const WEAR: Record<string, (a: string, b: string) => Part[]> = {
  frac: (a) => [tube(0.3, 0.3, 0.5, a, [0, 1.62, 0], [0, 0, 0], 18), tube(0.46, 0.46, 0.05, a, [0, 1.37, 0], [0, 0, 0], 20), tube(0.305, 0.305, 0.09, '#e8485a', [0, 1.45, 0], [0, 0, 0], 18)], jazz: (a, b) => [ball([0.42, 0.14, 0.4], a, [0.06, 1.38, 0], [0, 0, -0.15], 18), ball(0.05, b, [0.08, 1.52, 0]), ...[-1, 1].map((k) => ball([0.18, 0.14, 0.05], INK, [k * 0.26, 1.18, 0.34])), box([0.2, 0.04, 0.04], INK, [0, 1.22, 0.36])],
  gondola: (a, b) => [ball([0.52, 0.05, 0.5], '#f0d088', [0, 1.36, 0], [0, 0, 0], 20), tube(0.28, 0.3, 0.2, '#f0d088', [0, 1.45, 0], [0, 0, 0], 18), tube(0.305, 0.305, 0.08, a, [0, 1.41, 0], [0, 0, 0], 18), ...[0, 1, 2].map((i) => tube(0.57 - i * 0.02, 0.57 - i * 0.02, 0.05, b, [0, 0.38 + i * 0.13, 0], [0, 0, 0], 20))], hada: (a, b) => [...[-1, 1].flatMap((k) => [ball([0.42, 0.3, 0.04], b, [k * 0.62, 0.95, -0.42], [0, 0, k * 0.5], 14), ball([0.3, 0.22, 0.04], a, [k * 0.56, 0.55, -0.42], [0, 0, -k * 0.4], 14)]), ...[0, 1, 2, 3, 4].map((i) => ball(0.08, i % 2 ? a : b, [(i - 2) * 0.13, 1.42 - Math.abs(i - 2) * 0.03, 0.08]))],
  rockero: (_, b) => [0, 1, 2, 3, 4].map((i) => cone(0.11, 0.5, b, [0, 1.58 - Math.abs(i - 1.5) * 0.07, 0.24 - i * 0.14], [0.4 - i * 0.25, 0, 0], 6)), faraon: (a, b) => [ball([0.6, 0.44, 0.42], b, [0, 1.1, -0.16], [0, 0, 0], 18), ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => box([0.2, 0.16, 0.2], i % 2 ? b : a, [k * 0.56, 0.9 - i * 0.16, 0]))), cone(0.07, 0.26, a, [0, 1.5, 0.2], [0, 0, 0], 8)],
  principe: (a, b) => [tube(0.25, 0.22, 0.12, b, [0, 1.4, 0], [0, 0, 0], 16), ...[0, 1, 2, 3, 4].map((i) => cone(0.07, 0.2, b, [Math.sin(i * 1.257) * 0.22, 1.54, Math.cos(i * 1.257) * 0.22], [0, 0, 0], 6)), ball([0.68, 0.6, 0.16], a, [0, 0.6, -0.46], [0, 0, 0], 16)], luna: (a, b) => [cone(0.36, 0.78, a, [0.04, 1.68, -0.04], [-0.12, 0, -0.15], 18), ball(0.11, b, [0.15, 2.08, -0.1]), ...[0, 1, 2].map((i) => ball([0.06, 0.06, 0.03], b, [-0.1 + i * 0.1, 1.5 + i * 0.14, 0.24 - i * 0.05])), ball([0.7, 0.56, 0.16], a, [0, 0.6, -0.46], [0, 0, 0], 16)],
};
/** El director de la orquesta. */
export class Maestro {
  readonly group = new Group();
  private readonly arms: Group[] = [];
  constructor(skin: string, a: string, b: string) {
    const suit = ['gondola', 'hada'].includes(skin) ? W : a;
    this.group.add(model(fuse([
      ball([0.52, 0.36, 0.46], '#5aa83a', [0, 0.92, 0.04], [0, 0, 0], 20), ball([0.56, 0.52, 0.48], suit, [0, 0.46, 0], [0, 0, 0], 20), ball([0.26, 0.4, 0.14], W, [0, 0.5, 0.4], [0, 0, 0], 14), ...[-1, 1].flatMap((k) => [ball(0.2, '#5aa83a', [k * 0.27, 1.17, 0.08], [0, 0, 0], 14), ball([0.14, 0.15, 0.08], W, [k * 0.27, 1.19, 0.22], [0, k * 0.2, 0]), ball([0.075, 0.1, 0.05], INK, [k * 0.26, 1.19, 0.28], [0, k * 0.2, 0]), ball(0.028, W, [k * 0.235, 1.23, 0.325]), cone(0.1, 0.18, '#e8485a', [k * 0.1, 0.74, 0.5], [0, 0, k * 1.571], 8), ball([0.09, 0.05, 0.03], '#ff9a90', [k * 0.36, 0.86, 0.38]), ball([0.2, 0.07, 0.28], '#5aa83a', [k * 0.28, 0.05, 0.22])]),
      ...[-3, -2, -1, 0, 1, 2, 3].map((i) => ball([0.045, 0.018, 0.02], '#2a5a1a', [i * 0.06, 0.82 + Math.abs(i) * Math.abs(i) * 0.006, 0.485 - Math.abs(i) * 0.012])), ...(WEAR[skin] ?? WEAR.frac!)(a, b),
    ])));
    for (const side of [-1, 1]) {
      const arm = new Group();
      arm.add(model(fuse([tube(0.09, 0.11, 0.5, suit, [side * 0.22, 0, 0], [0, 0, side * 1.571], 10), ball(0.11, '#5aa83a', [side * 0.5, 0, 0]), ...(side > 0 ? [tube(0.018, 0.03, 0.62, W, [0.62, 0.26, 0.1], [0.3, 0, -0.35], 6)] : [])])));
      arm.position.set(side * 0.44, 0.62, 0.12);
      this.arms.push(arm);
      this.group.add(arm);
    }
  }
  pose(time: number, beat: number, joy: number) {
    this.group.position.y = 0.62 + Math.abs(Math.sin(time * 6)) * joy * 0.4;
    for (const [i, arm] of this.arms.entries()) arm.rotation.z = (i ? 1 : -1) * (0.2 + beat * 0.7 + joy * 0.7 + Math.sin(time * 2.4 + i) * 0.14);
  }
}

export class Pond extends World {
  readonly bits;
  readonly props: Batch[];
  constructor() {
    super({ mood: MOODS[0]!, near: 34, far: 70, sun: [-6, 12, 7], shadow: 12 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.props = PROPS.map((parts) => batch(parts, 1));
    this.bits = {
      water: batch([box([90, 0.2, 70], W, [0, -0.2, 0])], 1), deep: batch([ball([1, 0.04, 1], W, [0, -0.08, 0], [0, 0, 0], 40)], 3, { shadow: false }), bank: batch([ball([3.4, 0.9, 2.3], W, [0, -0.1, 0], [0, 0, 0], 18)], 26), pad: batch([tube(1.02, 1, 0.12, W, [0, 0.02, 0], [0, 0, 0], 30), ...[0, 1, 2, 3, 4, 5, 6].map((i) => box([0.045, 0.03, 0.88], '#e8ffc0', [Math.sin(i * 0.8 + 0.5) * 0.46, 0.085, Math.cos(i * 0.8 + 0.5) * 0.46], [0, i * 0.8 + 0.5, 0]))], 26), bloom: batch([...[0, 1, 2, 3, 4, 5, 6].map((i) => ball([0.11, 0.05, 0.26], '#ffb0d8', [Math.sin(i * 0.898) * 0.2, 0.18, Math.cos(i * 0.898) * 0.2], [-0.6, i * 0.898, 0])), ...[0, 1, 2, 3, 4].map((i) => ball([0.08, 0.05, 0.18], '#ffe0f0', [Math.sin(i * 1.257) * 0.09, 0.26, Math.cos(i * 1.257) * 0.09], [-1, i * 1.257, 0])), ball(0.09, '#ffd23f', [0, 0.26, 0])], 14),
      reed: batch([tube(0.035, 0.05, 2.4, '#5aa048', [0, 1.2, 0], [0, 0, 0], 6), tube(0.11, 0.11, 0.55, '#8a5a34', [0, 2.35, 0], [0, 0, 0], 10), ...[-1, 1].map((k) => ball([0.05, 0.85, 0.12], '#6ab850', [k * 0.22, 0.8, 0], [0, 0, -k * 0.25]))], 50), rock: batch([ball([0.7, 0.45, 0.55], '#8a94a0', [0, 0.1, 0], [0, 0, 0], 9), ball([0.4, 0.3, 0.35], '#a0aab4', [0.5, 0.05, 0.2], [0, 0, 0], 8)], 10), stump: batch([tube(0.8, 0.95, 0.72, '#8a5a3a', [0, 0.3, 0], [0, 0, 0], 20), tube(0.72, 0.72, 0.04, '#e8c088', [0, 0.67, 0], [0, 0, 0], 20), tube(0.4, 0.4, 0.05, '#d0a068', [0, 0.675, 0], [0, 0, 0], 18)], 1),
      frog: batch(frogBody(), 7), face: batch(frogFace(), 7), smile: batch([-3, -2, -1, 0, 1, 2, 3].map((i) => ball([0.05, 0.02, 0.02], INK, [i * 0.07, 0.75 + i * i * 0.007, 0.53 - i * i * 0.007])), 7, { shadow: false }), mouth: batch([ball([0.2, 0.17, 0.08], '#7a1c34', [0, 0.77, 0.48], [0, 0, 0], 14), ball([0.12, 0.06, 0.05], '#ff7a8a', [0, 0.68, 0.53])], 7, { shadow: false }), pouch: batch([ball(1, W, [0, 0, 0], [0, 0, 0], 18)], 7), note: batch([ball([0.17, 0.12, 0.08], W, [0, 0, 0], [0, 0, 0.4], 12), tube(0.03, 0.03, 0.52, W, [0.14, 0.27, 0], [0, 0, 0], 6), box([0.2, 0.09, 0.04], W, [0.22, 0.48, 0], [0, 0, -0.5])], 30, glow()), ripple: batch(Array.from({ length: 30 }, (_, i) => box([0.22, 0.02, 0.05], W, [Math.sin(i * 0.2094), 0, Math.cos(i * 0.2094)], [0, i * 0.2094, 0])), 16, glow(0.6)),
      halo: batch([ball([1.28, 0.03, 1.28], W, [0, 0, 0], [0, 0, 0], 26)], 8, glow(0.55)), fog: batch([ball([1.1, 0.8, 0.9], W, [0, 0.6, 0], [0, 0, 0], 16), ball([0.8, 0.7, 0.8], W, [0.8, 0.45, 0.2], [0, 0, 0], 14), ball([0.8, 0.6, 0.8], W, [-0.8, 0.4, 0.25], [0, 0, 0], 14)], 10, { shadow: false }), fly: batch([ball([0.13, 0.11, 0.17], '#33304a', [0, 0, 0]), ball(0.09, '#d8485a', [0, 0.03, 0.15]), ...[-1, 1].map((k) => ball([0.19, 0.02, 0.1], '#e8f8ff', [k * 0.2, 0.1, -0.02], [0, 0, k * 0.4]))], 10), glowfly: batch([ball(0.07, '#fff8a0', [0, 0, 0], [0, 0, 0], 6)], 40, glow()), aura: batch([ball(0.4, '#f0ff8a', [0, 0, 0], [0, 0, 0], 12)], 12, glow(0.3)), tongue: batch([box([0.1, 0.07, 1], '#ff6a80', [0, 0, 0.5]), ball(0.13, '#ff8a9a', [0, 0, 1])], 3), moon: batch([ball(2.4, '#fff6d0', [0, 0, 0], [0, 0, 0], 28)], 1, glow()), hill: batch([ball([9, 4, 4], W, [0, 0, 0], [0, 0, 0], 20)], 8), tree: batch([tube(0.25, 0.4, 2.6, '#6a4a3a', [0, 1.3, 0], [0, 0, 0], 10), ball([1.7, 1.5, 1.6], W, [0, 3.3, 0], [0, 0, 0], 14), ball([1.2, 1, 1.1], W, [1, 2.7, 0.4], [0, 0, 0], 12)], 14), lamp: batch([ball([0.2, 0.24, 0.2], W, [0, 0, 0], [0, 0, 0], 12)], 30, glow()),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.props]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.props]) b.flush(); }
}
