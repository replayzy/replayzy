import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#1a1c44';
export const ACTS = ['El jardín', 'La fábrica', 'Las nubes', 'El gran teatro'] as const;
/** Cada acto tiene dos cielos: el del mundo azul y el del rojo. */
export const MOODS: readonly (readonly [Mood, Mood])[] = ([
  ['#8adcf8', '#ffc49a'], ['#7ab0e0', '#e8785a'], ['#a8d0ff', '#ffb07a'], ['#3a48a0', '#8a2a5a'],
] as const).map(([blue, red], i) => [
  { sky: blue, above: '#ffffff', below: '#6a9ac8', sun: '#f8fcff', ambient: i === 3 ? 1.8 : 2, power: 2 }, { sky: red, above: '#fff0e0', below: '#b86a5a', sun: '#ffe4b8', ambient: i === 3 ? 1.8 : 2, power: 2 },
]);
export const GROUND = [
  { top: ['#6ad05a', '#ffb03a'], body: ['#3a78b8', '#b8483a'], hill: ['#5ab0dc', '#f4b088'] }, { top: ['#c8d8e8', '#f0c090'], body: ['#4a6a9a', '#9a4a3a'], hill: ['#6a98cc', '#e8a088'] }, { top: ['#ffffff', '#fff0d8'], body: ['#7aa8e0', '#e88a6a'], hill: ['#94bcf0', '#ffc4a0'] }, { top: ['#8a7af0', '#ffcf4a'], body: ['#2a3078', '#6a1a48'], hill: ['#2e3a8a', '#7a2450'] },
] as const;

const WEAR: Record<string, Part[]> = {
  camila: [], flor: [0, 1, 2, 3, 4].map((i) => ball([0.075, 0.075, 0.04], '#fff0a0', [-0.02 + Math.sin(i * 1.257) * 0.09, 0.9 + Math.cos(i * 1.257) * 0.09, 0.24])).concat(ball(0.055, '#ff8a2a', [-0.02, 0.9, 0.27])), chistera: [tube(0.17, 0.17, 0.28, INK, [0, 1.02, 0], [0, 0, 0.1], 16), tube(0.27, 0.27, 0.035, INK, [0, 0.89, 0], [0, 0, 0.1], 18), tube(0.175, 0.175, 0.06, '#e8384a', [0, 0.93, 0], [0, 0, 0.1], 16), ...[-1, 1].map((k) => cone(0.07, 0.13, '#e8384a', [0.24, 0.34, k * 0.07], [k * 1.571, 0, 0], 6))],
  ninja: [tube(0.335, 0.335, 0.12, INK, [0.02, 0.72, 0], [0, 0, 0], 20), box([0.3, 0.06, 0.05], INK, [-0.4, 0.8, 0.02], [0, 0, 0.5]), box([0.26, 0.05, 0.05], INK, [-0.38, 0.68, 0.02], [0, 0, 0.1])], disco: [...[-1, 1].map((k) => ball([0.15, 0.13, 0.05], '#ff4dc8', [0.16, 0.72, k * 0.33], [0, 0, 0], 14)), ...[0, 1, 2, 3, 4].map((i) => ball(0.13, '#5a3018', [-0.16 + i * 0.08, 0.96 - Math.abs(i - 2) * 0.03, 0], [0, 0, 0], 10))],
  dragona: [...[0, 1, 2, 3].map((i) => cone(0.07, 0.2, '#fff4d0', [-0.3 - i * 0.05, 0.86 - i * 0.19, 0], [0, 0, 0.9 + i * 0.2], 5)), ...[-1, 1].map((k) => ball([0.24, 0.3, 0.03], '#fff4d0', [-0.28, 0.56, k * 0.3], [k * 0.4, 0, 0.5]))], reina: [tube(0.2, 0.18, 0.1, '#ffd23f', [0, 0.95, 0], [0, 0, 0.08], 14), ...[0, 1, 2, 3, 4].map((i) => cone(0.055, 0.16, '#ffd23f', [Math.sin(i * 1.257) * 0.17, 1.06, Math.cos(i * 1.257) * 0.17], [0, 0, 0], 5)), ball([0.12, 0.34, 0.3], '#f8f0ff', [-0.3, 0.32, 0], [0, 0, -0.3])], dorada: [0, 1, 2, 3, 4].map((i) => cone(0.08, 0.2, '#fff8d8', [0.0 + Math.sin(i * 1.257) * 0.12, 1.04 + Math.cos(i * 1.257) * 0.12, 0], [0, 0, -i * 1.257], 4)),
};
/** Camila, la camaleona. De perfil: mira hacia +x. */
const chameleon = (tone: string, extra: Part[]): Part[] => [
  ball([0.33, 0.29, 0.26], tone, [-0.04, 0.34, 0], [0, 0, 0.25], 18), ball([0.24, 0.17, 0.2], '#fff2d0', [0.06, 0.28, 0], [0, 0, 0.25], 14), ball([0.33, 0.27, 0.27], tone, [0.04, 0.7, 0], [0, 0, 0], 18), ball([0.2, 0.15, 0.19], tone, [0.26, 0.64, 0], [0, 0, 0], 14), cone(0.16, 0.36, tone, [-0.18, 0.9, 0], [0, 0, 0.75], 10),
  ...[-1, 1].flatMap((k) => [ball([0.15, 0.15, 0.11], tone, [0.12, 0.76, k * 0.22], [0, 0, 0], 14), ball([0.12, 0.12, 0.07], W, [0.14, 0.76, k * 0.28], [0, 0, 0], 14), ball([0.06, 0.075, 0.04], INK, [0.18, 0.765, k * 0.335]), ball(0.022, W, [0.2, 0.795, k * 0.37]), ball([0.05, 0.03, 0.02], '#ffb0a0', [0.3, 0.63, k * 0.17]), box([0.2, 0.022, 0.02], INK, [0.3, 0.575, k * 0.15], [0, k * 0.35, 0.12])]),
  // La cola, en espiral.
  ...Array.from({ length: 15 }, (_, i) => ball(0.115 - i * 0.0055, tone, [-0.38 - Math.cos(i * 0.5) * (0.24 - i * 0.013) + 0.02, 0.3 - Math.sin(i * 0.5) * (0.24 - i * 0.013) + 0.1, 0], [0, 0, 0], 10)), ...[0, 1, 2].map((i) => ball([0.06, 0.05, 0.27], '#fff2d0', [-0.16 + i * 0.11, 0.42 + (i % 2) * 0.05, 0])), ...extra,
];
export class Camila {
  readonly group = new Group();
  private readonly skins: Group[] = [];
  private readonly legs: Group[] = [];
  constructor(skin: string, colors: readonly string[]) {
    for (const tone of colors) {
      const body = new Group();
      body.add(model(fuse(chameleon(tone, WEAR[skin] ?? []))));
      for (const k of [-1, 1]) {
        const leg = new Group();
        leg.add(model(fuse([tube(0.06, 0.07, 0.18, tone, [0, -0.07, 0], [0, 0, 0], 8), ball([0.12, 0.06, 0.08], tone, [0.05, -0.15, 0])])));
        leg.position.set(0.02, 0.19, k * 0.13);
        this.legs.push(leg);
        body.add(leg);
      }
      this.skins.push(body);
      this.group.add(body);
    }
  }
  pose(world: 'A' | 'B', run: number, air: boolean) {
    this.skins[0]!.visible = world === 'A';
    this.skins[1]!.visible = world === 'B';
    for (const [i, leg] of this.legs.entries()) leg.rotation.z = air ? (i % 2 ? 0.7 : -0.5) : Math.sin(run + (i % 2) * Math.PI) * 0.85;
  }
}

export class Stage extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]![0], near: 40, far: 80, sun: [-6, 13, 12], shadow: 15 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const edges = (r: number): Part[] => [[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([a, b]) => [box([0.92, r, r], W, [0, a! * 0.44, b! * 0.44]), box([r, 0.92, r], W, [a! * 0.44, 0, b! * 0.44]), box([r, r, 0.92], W, [a! * 0.44, b! * 0.44, 0])]);
    this.bits = {
      body: batch([box([1, 1, 1.7], W, [0, 0, 0])], 420), top: batch([box([1.02, 0.24, 1.78], W, [0, 0.4, 0]), ball([0.17, 0.14, 0.1], W, [-0.26, 0.3, 0.86]), ball([0.14, 0.17, 0.1], W, [0.22, 0.29, 0.86])], 170), rivet: batch([ball([0.16, 0.12, 0.05], W, [-0.2, 0.05, 0.85]), ball([0.1, 0.08, 0.05], W, [0.25, -0.22, 0.85])], 140, { shadow: false }), cube: batch([box([0.96, 0.96, 1.4], W, [0, 0, 0]), box([0.72, 0.72, 0.06], '#f4f4ff', [0, 0, 0.7])], 150), heart: batch([ball([0.13, 0.17, 0.05], W, [0, 0, 0.75]), box([0.26, 0.26, 0.05], W, [0, 0, 0.745], [0, 0, 0.785])], 150, { shadow: false }), ghost: batch(edges(0.05), 150, glow(0.55)),
      spike: batch([-0.3, 0, 0.3].flatMap((x) => [-0.4, 0.15].map((z) => cone(0.17, 0.62 + (x ? 0 : 0.14), W, [x, -0.2, z], [0, 0, 0], 8))), 120), spring: batch([box([0.98, 0.3, 1.5], '#5a6a8a', [0, -0.35, 0]), ...[0, 1, 2].map((i) => tube(0.3, 0.3, 0.07, '#e8eef8', [0, -0.14 + i * 0.14, 0], [0, 0, 0.12], 16))], 16), pad: batch([box([0.98, 0.18, 1.5], '#ffcf2a', [0, 0, 0]), box([0.98, 0.08, 1.52], '#ff7a2a', [0, -0.08, 0])], 16), belt: batch([box([1, 0.9, 1.6], '#4a5270', [0, -0.05, 0]), box([1, 0.1, 1.66], '#2c3350', [0, 0.45, 0])], 50), arrow: batch([-1, 1].flatMap((k) => [box([0.34, 0.05, 0.13], '#ffd23f', [0, 0.52, k * 0.11], [0, k * 0.785, 0]), box([0.3, 0.1, 0.05], '#ffd23f', [0, k * 0.09, 0.82], [0, 0, -k * 0.785])]), 50, { shadow: false }), ring: batch(Array.from({ length: 22 }, (_, i) => ball(0.1, W, [Math.sin(i * 0.2856) * 0.62, Math.cos(i * 0.2856) * 0.62, 0], [0, 0, 0], 8)), 8, glow()), film: batch([ball([0.56, 0.56, 0.05], W, [0, 0, 0], [0, 0, 0], 22)], 8, glow(0.35)),
      gem: batch([cone(0.27, 0.36, '#ffe45a', [0, 0.16, 0], [0, 0, 0], 6), cone(0.27, 0.3, '#ffb82a', [0, -0.16, 0], [3.14, 0, 0], 6)], 1), aura: batch([ball(0.52, '#fff4a0', [0, 0, 0], [0, 0, 0], 16)], 1, glow(0.35)), coin: batch([...[-1, 1].map((k) => ball([0.17, 0.19, 0.06], '#ffb02a', [0, 0, k * 0.055], [k * 0.15, 0, 0], 14)), ball(0.05, '#e8384a', [0, 0.2, 0])], 24), door: batch([...Array.from({ length: 13 }, (_, i) => ball(0.13, i % 2 ? '#2bb8f0' : '#ff5a52', [Math.cos(i * 0.2618) * 0.72, 0.5 + Math.sin(i * 0.2618) * 0.78, 0], [0, 0, 0], 10)), ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => ball(0.13, (i + (k > 0 ? 1 : 0)) % 2 ? '#2bb8f0' : '#ff5a52', [k * 0.72, 0.5 - i * 0.24, 0], [0, 0, 0], 10)))], 1), swirl: batch([ball([0.62, 0.92, 0.04], W, [0, 0.4, -0.05], [0, 0, 0], 22)], 1, glow(0.8)), flag: batch([ball([0.32, 0.5, 0.05], W, [0, 0.42, 0], [0, 0, 0], 16)], 1, glow(0.9)),
      hill: batch([ball([4, 3, 2], W, [0, 0, 0], [0, 0, 0], 20)], 24, { shadow: false }), cloud: batch([ball([1.4, 0.55, 0.6], W, [0, 0, 0], [0, 0, 0], 12), ball([0.9, 0.7, 0.6], W, [0.5, 0.35, 0], [0, 0, 0], 12), ball([0.8, 0.55, 0.6], W, [-0.7, 0.2, 0], [0, 0, 0], 12)], 20, glow(0.75)), tree: batch([tube(0.12, 0.18, 1.6, '#7a5a4a', [0, 0.8, 0], [0, 0, 0], 8), ball([0.95, 0.9, 0.7], W, [0, 2, 0], [0, 0, 0], 14), ball([0.6, 0.55, 0.5], W, [0.6, 1.6, 0.1], [0, 0, 0], 12)], 26, { shadow: false }), gear: batch([tube(1.2, 1.2, 0.4, W, [0, 0, 0], [1.571, 0, 0], 22), ...Array.from({ length: 8 }, (_, i) => box([0.4, 0.5, 0.4], W, [Math.sin(i * 0.785) * 1.3, Math.cos(i * 0.785) * 1.3, 0], [0, 0, -i * 0.785])), tube(0.4, 0.4, 0.45, INK, [0, 0, 0], [1.571, 0, 0], 16)], 14, { shadow: false }), drape: batch([-2, -1, 0, 1, 2].map((i) => ball([0.42, 7, 0.5], i % 2 ? '#e0e0f0' : W, [i * 0.55, 0, 0], [0, 0, 0], 12)), 14, { shadow: false }), lamp: batch([ball(0.17, '#fff0a8', [0, 0, 0], [0, 0, 0], 10)], 40, glow()),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
