import { AdditiveBlending, Group } from 'three';
import type { MeshBasicMaterial } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#140f30';
export const LANES = ['#ff3d8b', '#ffd23f', '#3de0c8', '#8d6bff'] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#12306a', above: '#b8d8ff', below: '#3a4aa0', sun: '#e8f4ff', ambient: 1.8, power: 1.5 }, { sky: '#0a4a60', above: '#b8fff0', below: '#2a6a80', sun: '#fff0e0', ambient: 1.8, power: 1.5 },
  { sky: '#3a1660', above: '#f0c8ff', below: '#6a3a90', sun: '#ffe0f0', ambient: 1.8, power: 1.5 }, { sky: '#0a1230', above: '#a8b8ff', below: '#28387a', sun: '#d8e4ff', ambient: 1.7, power: 1.4 },
  { sky: '#4a1424', above: '#ffd0b0', below: '#8a3040', sun: '#ffe0b0', ambient: 1.8, power: 1.5 }, { sky: '#3a3410', above: '#fff0b8', below: '#7a6a30', sun: '#fff4d0', ambient: 1.8, power: 1.6 },
];
export const HALL = [
  { floor: '#1a3f8a', trim: '#5ac8ff', weed: '#3ab890' }, { floor: '#0e6478', trim: '#ff9a7a', weed: '#ff7a9a' }, { floor: '#52207e', trim: '#ff7af0', weed: '#b46aff' }, { floor: '#141f52', trim: '#5affe0', weed: '#3a6ae0' }, { floor: '#6a2030', trim: '#ff8a2a', weed: '#ff5a2a' }, { floor: '#5a5018', trim: '#ffd23f', weed: '#e8a82a' },
] as const;

const WEAR: Record<string, (a: string, b: string) => Part[]> = {
  cascos: (_, b) => [tube(1.13, 1.13, 0.14, INK, [0, 1.75, -0.05], [1.571, 0, 0], 26).scale(1, 1, 1), ...[-1, 1].flatMap((k) => [ball([0.24, 0.4, 0.4], b, [k * 1.08, 1.5, 0], [0, 0, 0], 16), ball([0.1, 0.24, 0.24], W, [k * 1.28, 1.5, 0], [0, 0, 0], 14)])], gorra: (_, b) => [ball([1.03, 0.62, 1], b, [0, 2.12, 0], [0, 0, 0], 20), ball([0.7, 0.07, 0.5], b, [0, 2.1, -1.1]), box([0.4, 0.22, 0.06], W, [0, 2.24, 0.93]), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => ball(0.1, '#ffcf3a', [i * 0.21, 0.6 + i * i * 0.035, 0.92 - i * i * 0.02]))],
  disco: (_, b) => [...Array.from({ length: 11 }, (_unused, i) => ball(0.55, b, [Math.sin(i * 0.571) * 0.95, 2.2 + Math.cos(i * 0.571) * 0.5, -0.3], [0, 0, 0], 12)), ball([0.95, 0.5, 0.7], b, [0, 2.45, 0], [0, 0, 0], 16), ...[-1, 1].map((k) => ball([0.36, 0.3, 0.06], '#ff9a2a', [k * 0.4, 1.62, 1.12], [0, k * 0.25, 0], 16))], punk: (_, b) => [...[0, 1, 2, 3, 4, 5].map((i) => cone(0.2, 0.9, b, [0, 2.75 - Math.abs(i - 1.5) * 0.12, 0.7 - i * 0.34], [0.5 - i * 0.28, 0, 0], 8)), tube(0.8, 0.84, 0.2, INK, [0, 0.62, 0], [0, 0, 0], 22), ...[0, 1, 2, 3, 4].map((i) => cone(0.07, 0.2, W, [Math.sin((i - 2) * 0.5) * 0.86, 0.62, Math.cos((i - 2) * 0.5) * 0.86], [1.571, 0, 0], 6))],
  marinero: (_, b) => [tube(0.95, 0.8, 0.36, b, [0, 2.45, 0], [0, 0, 0], 24), tube(0.86, 0.86, 0.16, INK, [0, 2.24, 0], [0, 0, 0], 24), ball([0.7, 0.07, 0.36], INK, [0, 2.18, 0.76]), ball([0.16, 0.16, 0.06], '#ffcf3a', [0, 2.42, 0.94])], robot: (_, b) => [ball([1.08, 1, 1.04], '#d8e0f0', [0, 1.78, -0.05], [0, 0, 0], 24), ball([0.95, 0.42, 0.36], INK, [0, 1.62, 0.8], [0, 0, 0], 20), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => box([0.12, 0.12 + (i % 2 ? 0.16 : 0.05), 0.06], b, [i * 0.2, 1.62, 1.16 - i * i * 0.02]))],
  faraon: (a, b) => [ball([1.12, 0.92, 0.9], b, [0, 1.95, -0.22], [0, 0, 0], 20), ...[-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => box([0.44, 0.22, 0.3], i % 2 ? b : '#2a3a9a', [k * 1.05, 1.55 - i * 0.22, -0.05], [0, 0, k * 0.1]))), cone(0.12, 0.44, a, [0, 2.7, 0.66], [0, 0, 0], 8), ball(0.1, '#ff4a4a', [0, 2.52, 0.74])], estrella: (_, b) => [...[-1, 1].flatMap((k) => [0, 1, 2, 3, 4].map((i) => cone(0.17, 0.4, b, [k * 0.42 + Math.sin(i * 1.257) * 0.24, 1.62 + Math.cos(i * 1.257) * 0.24, 1.1], [0, 0, -i * 1.257], 4)).concat(ball([0.24, 0.24, 0.07], b, [k * 0.42, 1.62, 1.12]))), box([0.3, 0.07, 0.07], b, [0, 1.66, 1.14]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => cone(0.16, 0.5, b, [Math.sin(i * 0.9) * 0.6, 2.72, Math.cos(i * 0.9) * 0.6], [0, 0, 0], 5))],
};
/** El pulpo, detrás de la mesa. Mira hacia +z. */
export class Octopus {
  readonly group = new Group();
  private readonly arms: Group[] = [];
  private readonly body = new Group();
  constructor(skin: string, a: string, b: string) {
    const masked = skin === 'robot' || skin === 'estrella' || skin === 'disco';
    this.body.add(model(fuse([
      ball([1, 1.05, 0.96], a, [0, 1.7, 0], [0, 0, 0], 26), tube(0.72, 0.95, 0.8, a, [0, 0.55, 0], [0, 0, 0], 22), ...[[-0.5, 2.4], [0.45, 2.5], [0.75, 2.1]].map(([x, y]) => ball([0.14, 0.12, 0.08], W, [x!, y!, 0.42])),
      ...(masked ? [] : [-1, 1].flatMap((k) => [ball([0.32, 0.36, 0.2], W, [k * 0.38, 1.62, 0.8], [0, k * 0.3, 0], 18), ball([0.17, 0.21, 0.1], INK, [k * 0.36, 1.6, 0.98], [0, k * 0.2, 0], 14), ball(0.06, W, [k * 0.31, 1.69, 1.08])])), ...(skin === 'robot' ? [] : [ball([0.2, 0.13, 0.08], '#8a1848', [0, 1.08, 0.86]), ...[-1, 1].map((k) => ball([0.14, 0.09, 0.05], '#ffb0c8', [k * 0.66, 1.26, 0.74]))]), ...(WEAR[skin] ?? WEAR.cascos!)(a, b),
    ])));
    this.group.add(this.body);
    for (let i = 0; i < 6; i++) {
      const arm = new Group();
      const side = i % 2 ? 1 : -1;
      arm.add(model(fuse(Array.from({ length: 12 }, (_, k) => [ball(0.27 - k * 0.014, a, [side * (0.2 + k * 0.155), Math.sin(k * 0.36) * 0.42, k * 0.03], [0, 0, 0], 12), ...(k % 2 ? [ball([0.09, 0.07, 0.09], '#ffd0e0', [side * (0.2 + k * 0.155), Math.sin(k * 0.36) * 0.42 - 0.17 + k * 0.01, k * 0.03 + 0.14])] : [])]).flat())));
      arm.position.set(side * 0.7, 0.72 - Math.floor(i / 2) * 0.12, 0.3 - Math.floor(i / 2) * 0.4);
      this.arms.push(arm);
      this.group.add(arm);
    }
  }
  pose(time: number, beat: number, wild: number) {
    this.body.position.y = -beat * 0.16;
    this.body.scale.set(1 + beat * 0.05, 1 - beat * 0.07, 1 + beat * 0.05);
    this.body.rotation.z = Math.sin(time * 3.2) * (0.05 + wild * 0.08);
    for (const [i, arm] of this.arms.entries()) {
      const side = i % 2 ? 1 : -1;
      const up = Math.floor(i / 2);
      arm.rotation.z = side * (up === 2 ? 0.75 + Math.sin(time * 5 + i) * 0.35 + wild * 0.2 : up === 1 ? 0.15 + Math.sin(time * 4 + i) * 0.25 : -0.12 + beat * 0.25);
      arm.rotation.y = -side * (up === 0 ? 0.5 : 0.1);
    }
  }
}

/** Público: caballito, pez globo, cangrejo y estrella de mar. */
const fan = (tone: string, extra: Part[]): Part[] => [ball([0.5, 0.52, 0.42], tone, [0, 0.6, 0], [0, 0, 0], 16), ...[-1, 1].flatMap((k) => [ball([0.14, 0.16, 0.08], W, [k * 0.19, 0.7, 0.36]), ball([0.07, 0.09, 0.04], INK, [k * 0.18, 0.7, 0.43]), ball([0.07, 0.04, 0.03], '#ff9ab0', [k * 0.3, 0.52, 0.36])]), ball([0.09, 0.05, 0.03], INK, [0, 0.5, 0.42]), ...extra];
const FANS: Part[][] = [
  fan('#ff9a3a', [...[-1, 1].map((k) => ball([0.2, 0.3, 0.06], '#ffd23f', [k * 0.58, 0.6, 0], [0, 0, -k * 0.7])), ball([0.06, 0.24, 0.26], '#ffd23f', [0, 1.12, -0.05]), box([0.06, 0.7, 0.5], W, [-0.32, 0.6, 0.06]).scale(1, 0.9, 1)]), fan('#5ac8ff', Array.from({ length: 9 }, (_, i) => cone(0.07, 0.22, W, [Math.sin(i * 0.7) * 0.5, 0.65 + Math.cos(i * 0.7) * 0.52, -0.06], [0, 0, -i * 0.7], 6))),
  fan('#ff5a5a', [-1, 1].flatMap((k) => [ball([0.22, 0.26, 0.14], '#ff5a5a', [k * 0.72, 1.1, 0]), cone(0.1, 0.26, '#ff8a7a', [k * 0.72, 1.36, 0], [0, 0, k * 0.4], 6), ball([0.09, 0.26, 0.09], '#e84a4a', [k * 0.6, 0.82, 0], [0, 0, -k * 0.4])])), fan('#ffd86a', [0, 1, 2, 3, 4].map((i) => cone(0.24, 0.62, '#ffd86a', [Math.sin(i * 1.257) * 0.6, 0.6 + Math.cos(i * 1.257) * 0.6, -0.08], [0, 0, -i * 1.257], 10))),
  fan('#7ae08a', [ball([0.62, 0.44, 0.5], '#3a9a5a', [0, 0.5, -0.24], [0, 0, 0], 14), ...[-1, 1].map((k) => ball([0.24, 0.1, 0.14], '#7ae08a', [k * 0.62, 0.7, 0.05], [0, 0, k * 0.6]))]),
];

export class Club extends World {
  readonly bits;
  readonly fans: Batch[];
  constructor() {
    super({ mood: MOODS[0]!, near: 26, far: 62, sun: [-4, 12, 7], shadow: 15 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const beam = () => {
      const material = bright(0.2) as unknown as MeshBasicMaterial;
      material.blending = AdditiveBlending;
      material.depthWrite = false;
      return { material: material as unknown as ReturnType<typeof bright>, shadow: false };
    };
    this.fans = FANS.map((parts) => batch(parts, 14));
    this.bits = {
      floor: batch([box([90, 0.4, 70], W, [0, -0.6, -16])], 1), deck: batch([box([7.5, 0.34, 46], '#0e0a28', [0, -0.21, -17])], 1), lane: batch([box([1.56, 0.03, 46], W, [0, -0.02, -17])], 4, glow(0.24)), rail: batch([box([0.14, 0.2, 46], W, [0, 0, -17])], 5, glow()), bar: batch([box([6.8, 0.02, 0.07], W, [0, 0.02, 0])], 16, glow(0.4)),
      note: batch([ball([0.6, 0.44, 0.6], W, [0, 0.42, 0], [0, 0, 0], 20), ball([0.62, 0.12, 0.62], '#ffffff', [0, 0.36, 0], [0, 0, 0], 20), ball([0.16, 0.08, 0.1], '#ffffff', [-0.2, 0.76, 0.12], [0.3, 0, 0.3])], 40), jelly: batch([ball([0.58, 0.44, 0.58], '#5a2a7a', [0, 0.72, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4].map((i) => tube(0.05, 0.03, 0.6, '#c86aff', [Math.sin(i * 1.257) * 0.32, 0.26, Math.cos(i * 1.257) * 0.32], [0, 0, 0], 6)), ...[-1, 1].flatMap((k) => [ball([0.13, 0.13, 0.06], '#ffe04a', [k * 0.2, 0.74, 0.5]), ball([0.06, 0.08, 0.04], INK, [k * 0.18, 0.73, 0.55]), box([0.24, 0.05, 0.05], INK, [k * 0.2, 0.9, 0.5], [0, 0, k * 0.45])])], 14), gold: batch([0, 1, 2, 3, 4].map((i) => cone(0.24, 0.5, '#ffcf2a', [Math.sin(i * 1.257) * 0.4, 0.5 + Math.cos(i * 1.257) * 0.4, 0.05], [0, 0, -i * 1.257], 5)).concat(ball([0.4, 0.4, 0.26], '#ffe88a', [0, 0.5, 0.05], [0, 0, 0], 14)), 8), tail: batch([box([0.62, 0.14, 1], W, [0, 0.16, 0])], 10, glow(0.85)),
      pad: batch([tube(0.74, 0.8, 0.12, '#1c1648', [0, 0.02, 0], [0, 0, 0], 26), tube(0.7, 0.7, 0.05, W, [0, 0.08, 0], [0, 0, 0], 26), tube(0.54, 0.54, 0.05, '#1c1648', [0, 0.1, 0], [0, 0, 0], 26)], 4), core: batch([tube(0.5, 0.5, 0.06, W, [0, 0.12, 0], [0, 0, 0], 24)], 4, glow()), wave: batch(Array.from({ length: 20 }, (_, i) => box([0.3, 0.05, 0.1], W, [Math.sin(i * 0.314) * 0.8, 0.14, Math.cos(i * 0.314) * 0.8], [0, i * 0.314, 0])), 12, glow(0.8)), flare: batch([tube(0.75, 0.55, 5, W, [0, 2.5, 0], [0, 0, 0], 20)], 4, beam()), beam: batch([cone(1.9, 16, W, [0, -8, 0], [0, 0, 0], 18)], 8, beam()),
      booth: batch([box([7, 1.5, 1.8], '#2a1f5e', [0, 0.75, 0]), box([7.2, 0.18, 2], '#4a3aa0', [0, 1.55, 0]), ...[-1, 1].flatMap((k) => [tube(0.72, 0.72, 0.1, INK, [k * 1.75, 1.7, 0.1], [0, 0, 0], 26), tube(0.24, 0.24, 0.12, '#ff7a3a', [k * 1.75, 1.72, 0.1], [0, 0, 0], 16)]), ...[-2, -1, 0, 1, 2].map((i) => box([0.1, 0.12, 0.3], i % 2 ? '#3de0c8' : '#ffd23f', [i * 0.2, 1.7, 0.2]))], 1), eq: batch([box([0.42, 1, 0.08], W, [0, 0.5, 0])], 16, glow()), speaker: batch([box([2, 3.6, 1.6], '#1c1648', [0, 1.8, 0]), tube(0.72, 0.72, 0.1, '#5a4ab0', [0, 1.1, 0.8], [1.571, 0, 0], 22), tube(0.5, 0.5, 0.1, '#5a4ab0', [0, 2.7, 0.8], [1.571, 0, 0], 22)], 2), cone: batch([ball([0.5, 0.5, 0.2], W, [0, 0, 0], [0, 0, 0], 18)], 4), disco: batch([ball(1, '#c8d0f0', [0, 0, 0], [0, 0, 0], 12), ...Array.from({ length: 40 }, (_, i) => box([0.2, 0.2, 0.06], i % 3 ? W : '#ffb0f0', [0, 0, 1]).rotateX(Math.asin(1 - (i + 0.5) / 20)).rotateY(i * 2.4)), tube(0.04, 0.04, 6, INK, [0, 4, 0])], 1),
      weed: batch([0, 1, 2, 3, 4].map((i) => ball([0.2, 0.62, 0.12], W, [Math.sin(i * 1.3) * 0.12, 0.5 + i * 0.75, 0], [0, 0, Math.sin(i * 1.3) * 0.3], 10)), 20), coral: batch([tube(0.24, 0.34, 1.6, W, [0, 0.8, 0], [0, 0, 0], 10), ...[-1, 1].flatMap((k) => [tube(0.16, 0.2, 1.2, W, [k * 0.45, 1.5, 0], [0, 0, -k * 0.7], 8), ball(0.24, W, [k * 0.86, 1.96, 0])]), ball(0.32, W, [0, 1.75, 0])], 12), bubble: batch([ball(0.2, W, [0, 0, 0], [0, 0, 0], 10)], 50, glow(0.35)),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.fans]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.fans]) b.flush(); }
}
