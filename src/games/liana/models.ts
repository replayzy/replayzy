import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#1c2a27';
export const MOODS: readonly Mood[] = [
  { sky: '#ffe2a0', above: '#fff6dc', below: '#3f8f6a', sun: '#ffe9b0', ambient: 1.75, power: 2.4 },
  { sky: '#ffb98a', above: '#ffe6c8', below: '#7a6a4a', sun: '#ffd090', ambient: 1.75, power: 2.4 },
  { sky: '#a8ecf0', above: '#ffffff', below: '#3f9fa0', sun: '#ffffff', ambient: 1.9, power: 2.1 },
  { sky: '#1d2a5c', above: '#8fa8ff', below: '#2f6a7a', sun: '#c8d4ff', ambient: 1.9, power: 1.7 },
];
/** Follaje claro, oscuro y lejano, tronco y río de cada paraje. */
export const PAINT = [
  { leaf: '#58b04a', dark: '#2f7f4f', far: '#8fb870', trunk: '#8a5a38', water: '#2fa39a' },
  { leaf: '#a3b04a', dark: '#6f8a3f', far: '#d99a6a', trunk: '#9a6a42', water: '#3a9a7a' },
  { leaf: '#3fb88a', dark: '#23836f', far: '#7fc9c4', trunk: '#6f5a4a', water: '#2f9fd8' },
  { leaf: '#2f7a8a', dark: '#22527a', far: '#33467f', trunk: '#4a3f63', water: '#22407f' },
] as const;

interface Look { fur: string; face: string; limb?: string; extra: (p: Part[]) => void; tail?: string }
const two = (make: (k: number) => Part[]) => [-1, 1].flatMap(make);
const LOOKS: Record<string, Look> = {
  perezosa: { fur: '#9a7650', face: '#efd9b6', extra: (p) => p.push(...two((k) => [ball([0.17, 0.09, 0.06], '#5a3f2c', [k * 0.2, 0.02, 0.5], [0, 0, -k * 0.5])]), ball([0.3, 0.16, 0.3], '#7f5f40', [0, 0.42, -0.02])) },
  mono: { fur: '#7a4526', face: '#ffcf9a', tail: '#7a4526', extra: (p) => p.push(...two((k) => [ball([0.19, 0.19, 0.07], '#7a4526', [k * 0.55, 0.05, 0]), ball([0.12, 0.12, 0.07], '#ffcf9a', [k * 0.55, 0.05, 0.03])])) },
  rana: { fur: '#3fc05a', face: '#d8ffb0', limb: '#ff5a3a', extra: (p) => p.push(...two((k) => [ball(0.21, '#ff5a3a', [k * 0.28, 0.42, 0.2]), ball(0.1, INK, [k * 0.28, 0.44, 0.36])])) },
  koala: { fur: '#9aa6b5', face: '#c8d0da', extra: (p) => p.push(...two((k) => [ball([0.27, 0.25, 0.12], '#9aa6b5', [k * 0.5, 0.3, 0]), ball([0.17, 0.15, 0.1], '#ffffff', [k * 0.5, 0.3, 0.06])]), ball([0.12, 0.17, 0.12], INK, [0, 0, 0.52])) },
  lemur: { fur: '#8a8f98', face: '#ffffff', tail: '#22262f', extra: (p) => p.push(...two((k) => [cone(0.15, 0.36, '#ffffff', [k * 0.32, 0.5, 0], [0, 0, -k * 0.3], 5), ball([0.16, 0.15, 0.05], '#22262f', [k * 0.18, 0.06, 0.46])])) },
  tucan: { fur: '#22262f', face: '#ffffff', extra: (p) => p.push(ball([0.17, 0.18, 0.5], '#ff9a1f', [0, 0, 0.78], [0.2, 0, 0]), ball([0.12, 0.12, 0.14], '#e02b20', [0, -0.1, 1.2])) },
  tigre: { fur: '#ff9a2e', face: '#ffffff', tail: '#ff9a2e', extra: (p) => p.push(...two((k) => [ball(0.17, '#ff9a2e', [k * 0.36, 0.42, 0]), box([0.22, 0.06, 0.1], INK, [k * 0.4, 0.12, 0.28], [0, -k * 0.6, k * 0.2]), box([0.22, 0.06, 0.1], INK, [k * 0.42, -0.04, 0.26], [0, -k * 0.6, k * 0.2])]), box([0.07, 0.22, 0.08], INK, [0, 0.42, 0.3], [-0.6, 0, 0])) },
  explorador: { fur: '#d9b27a', face: '#ffd9b0', limb: '#ffd9b0', extra: (p) => p.push(tube(0.72, 0.72, 0.06, '#b98a4a', [0, 0.28, 0], [0, 0, 0], 18), ball([0.44, 0.36, 0.44], '#d9b27a', [0, 0.32, 0]), box([0.4, 0.09, 0.1], '#7a4526', [0, -0.14, 0.48])) },
};

/** Quien se balancea. De frente a +z, con los brazos arriba al agarrarse. */
export class Swinger {
  readonly group = new Group();
  private readonly arms: Mesh[];
  private readonly legs: Mesh[];
  private readonly head: Mesh;
  private readonly wing: Mesh;
  private readonly tail: Mesh | null = null;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.perezosa!;
    const limb = look.limb ?? look.fur;
    const body = [ball([0.42, 0.52, 0.36], look.fur, [0, -0.12, 0]), ball([0.28, 0.38, 0.16], look.face, [0, -0.14, 0.26])];
    const head = [ball([0.52, 0.47, 0.46], look.fur), ball([0.41, 0.34, 0.16], look.face, [0, -0.03, 0.36])];
    if (id !== 'rana') head.push(...two((k) => [ball([0.075, 0.1, 0.06], id === 'lemur' ? '#ffc21f' : INK, [k * 0.18, 0.05, 0.5]), ball(0.028, '#ffffff', [k * 0.18 + 0.03, 0.09, 0.56])]));
    if (id !== 'tucan' && id !== 'koala') head.push(ball([0.07, 0.05, 0.05], INK, [0, -0.05, 0.53]));
    if (id !== 'tucan') head.push(box([0.17, 0.035, 0.05], INK, [0, -0.18, 0.49]));
    look.extra(head);
    this.head = model(fuse(head));
    this.head.position.set(0, 0.56, 0.08);
    const make = (length: number) => fuse([ball([0.12, length / 2, 0.12], limb, [0, length / 2, 0]), ball(0.15, look.limb ?? look.face, [0, length, 0])]);
    this.arms = [-1, 1].map((k) => { const m = model(make(0.92)); m.position.set(k * 0.36, 0.1, 0); return m; });
    this.legs = [-1, 1].map((k) => { const m = model(make(0.62)); m.position.set(k * 0.2, -0.48, 0); return m; });
    this.wing = model(fuse([ball([1.5, 0.06, 0.62], '#58c04a', [0, 1.35, 0], [0, 0, 0.05], 10), box([2.7, 0.05, 0.09], '#c8f08a', [0, 1.42, 0])]));
    this.group.add(model(fuse(body)), this.head, this.wing, ...this.arms, ...this.legs);
    if (look.tail) {
      this.tail = model(fuse(Array.from({ length: 6 }, (_, i) => ball(0.12, id === 'lemur' ? (i % 2 ? '#ffffff' : '#22262f') : look.tail!, [-0.2 - i * 0.15, -0.4 + i * i * 0.03, -0.24], [0, 0, 0], 7))));
      this.group.add(this.tail);
    }
  }
  pose(state: 'swing' | 'fly' | 'glide', time: number, drift: number) {
    const flap = Math.sin(time * 14) * 0.4;
    this.arms.forEach((arm, i) => { const k = i ? 1 : -1; arm.rotation.z = state === 'fly' ? -k * (1.1 + flap * k * 0.6) : k * 0.22; });
    this.legs.forEach((leg, i) => { const k = i ? 1 : -1; leg.rotation.z = Math.PI - k * (state === 'fly' ? 0.5 + flap * 0.4 : 0.18) + drift; });
    this.wing.visible = state === 'glide';
    this.head.rotation.z = -drift * 0.4;
    if (this.tail) this.tail.rotation.z = Math.sin(time * 5) * 0.2;
  }
}

export class Jungle extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 30, far: 74, sun: [-8, 18, 13], shadow: 17 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = { material: bright(), shadow: false };
    const w = '#ffffff';
    this.bits = {
      water: batch([box([110, 0.3, 26], w)], 1), ripple: batch([box([2.4, 0.04, 0.14], w)], 60, { material: bright(0.5), shadow: false }), bank: batch([rock([4.2, 2.2, 2.6], w)], 60),
      trunk: batch([tube(0.8, 1.15, 1, w, [0, 0.5, 0], [0, 0, 0], 9)], 50), root: batch([cone(0.7, 2.6, w, [0, 1.1, 0], [0, 0, 0.35], 5), cone(0.7, 2.4, w, [0.7, 1, 0.6], [0.4, 0, -0.4], 5)], 40),
      crown: batch([rock([2.6, 1.7, 2.2], w), rock([1.9, 1.3, 1.7], w, [2, -0.3, 0.4], [0, 1, 0]), rock([1.8, 1.2, 1.6], w, [-2, -0.2, 0.2], [0, 2, 0])], 90), roof: batch([rock([2.6, 1.2, 2.4], w)], 60),
      vine: batch([tube(0.075, 0.075, 1, w, [0, 0, 0], [0, 0, 0], 6)], 90), leaf: batch([ball([0.55, 0.06, 0.24], w, [0.5, 0, 0], [0, 0, 0], 7)], 160), knot: batch([rock(0.36, w)], 30), fern: batch(Array.from({ length: 6 }, (_, i) => ball([0.95, 0.05, 0.22], w, [Math.cos(i * 1.05) * 0.8, 0.5, Math.sin(i * 1.05) * 0.8], [0, -i * 1.05, 0.5], 6)), 50),
      mango: batch([ball([0.28, 0.36, 0.28], '#ffa928', [0, 0, 0], [0, 0, 0.4], 10), ball([0.2, 0.26, 0.2], '#f2553a', [0.1, 0.05, 0.1], [0, 0, 0.4], 8), ball([0.2, 0.04, 0.09], '#3f9c4a', [-0.2, 0.4, 0])], 60), gold: batch([ball([0.4, 0.52, 0.4], '#ffd23f', [0, 0, 0], [0, 0, 0.4], 10), ball([0.26, 0.05, 0.12], '#fff3b0', [-0.28, 0.55, 0])], 8, glow), shine: batch([box([0.08, 2.1, 0.03], '#fff3b0'), box([2.1, 0.08, 0.03], '#fff3b0')], 10, { material: bright(0.7), shadow: false }),
      barrel: batch(barrel(), 6), hippo: batch(hippo(), 8), wasp: batch([ball([0.2, 0.16, 0.16], '#ffc21f'), box([0.08, 0.34, 0.34], INK), ball([0.1, 0.1, 0.1], INK, [0.2, 0, 0]), ball([0.05, 0.02, 0.2], w, [0, 0.18, 0.14]), ball([0.05, 0.02, 0.2], w, [0, 0.18, -0.14])], 40), hive: batch([ball([0.42, 0.28, 0.42], '#d98a1f', [0, 0.3, 0]), ball([0.5, 0.3, 0.5], '#e8a02a'), ball([0.36, 0.26, 0.36], '#d98a1f', [0, -0.3, 0]), ball([0.14, 0.12, 0.06], INK, [0, -0.02, 0.48])], 8),
      power: batch([ball(0.72, w, [0, 0, 0], [0, 0, 0], 14)], 6, { material: bright(0.35), shadow: false }), bigleaf: batch([ball([0.55, 0.07, 0.28], '#58c04a', [0, 0, 0], [0, 0, 0.5]), box([0.95, 0.04, 0.05], '#c8f08a', [0, 0.06, 0], [0, 0, 0.5])], 6), magnet: batch([tube(0.13, 0.13, 0.55, '#ff4a3a', [-0.26, 0.1, 0]), tube(0.13, 0.13, 0.55, '#ff4a3a', [0.26, 0.1, 0]), box([0.78, 0.24, 0.26], '#ff4a3a', [0, -0.24, 0]), box([0.27, 0.16, 0.28], w, [-0.26, 0.4, 0]), box([0.27, 0.16, 0.28], w, [0.26, 0.4, 0])], 6),
      stone: batch(temple(), 8), idol: batch(idol(), 8), column: batch([tube(0.7, 0.8, 5, w, [0, 2.5, 0], [0, 0, 0], 8), box([2, 0.5, 2], w, [0, 5.1, 0]), box([2, 0.5, 2], w, [0, 0.2, 0])], 14), fall: batch([box([3.4, 14, 0.5], w)], 12, { material: bright(0.8), shadow: false }), streak: batch([box([0.22, 2.2, 0.1], w)], 90, glow), foam: batch([ball([1, 0.5, 0.8], w)], 40, { material: bright(0.85), shadow: false }), cliff: batch([box([9, 15, 4], w), rock([3, 5, 3], w, [-4.4, -3, 1]), rock([2.6, 6, 3], w, [4.2, -4, 1])], 10),
      shroom: batch([tube(0.16, 0.24, 1.1, '#e8f0ff', [0, 0.55, 0]), ball([0.75, 0.42, 0.75], w, [0, 1.15, 0]), ball([0.5, 0.1, 0.5], '#ffffff', [0, 0.95, 0])], 40, glow), fly: batch([ball(0.09, '#ffffff', [0, 0, 0], [0, 0, 0], 6)], 80, glow), bird: batch([ball([0.4, 0.18, 0.16], w), box([0.16, 0.06, 0.7], w, [0, 0.1, 0])], 8), sun: batch([tube(1, 1, 0.1, w, [0, 0, 0], [Math.PI / 2, 0, 0], 36)], 2, { material: Object.assign(bright(), { fog: false }), shadow: false }), log: batch([tube(0.45, 0.45, 2.2, '#8a5a38', [0, 0, 0], [0, 0, Math.PI / 2], 10), tube(0.34, 0.34, 2.24, '#e8c08a', [0, 0, 0], [0, 0, Math.PI / 2], 10)], 3),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}

function barrel(): Part[] {
  const p: Part[] = [tube(0.95, 0.78, 0.75, '#b5743c', [0, 0.6, 0], [0, 0, 0], 14), tube(0.95, 0.95, 0.6, '#c98246', [0, 0, 0], [0, 0, 0], 14), tube(0.78, 0.95, 0.75, '#b5743c', [0, -0.6, 0], [0, 0, 0], 14), tube(0.68, 0.68, 0.05, INK, [0, 0.98, 0], [0, 0, 0], 14)];
  for (const y of [0.34, -0.34]) p.push(tube(1, 1, 0.13, '#5a6a72', [0, y, 0], [0, 0, 0], 14));
  p.push(box([0.5, 0.16, 0.08], '#ffd23f', [0, 0, 0.94]), cone(0.24, 0.34, '#ffd23f', [0, 0.24, 0.94], [0, 0, 0], 4));
  return p;
}
function hippo(): Part[] {
  const p: Part[] = [ball([1.9, 1, 1.15], '#9a7fb0', [-0.3, 0, 0]), ball([1, 0.72, 0.8], '#a98cc0', [1.5, 0.3, 0.1]), ball([0.6, 0.46, 0.72], '#c0a4d4', [2.2, 0.12, 0.1])];
  for (const k of [-1, 1]) p.push(ball(0.2, '#9a7fb0', [1, 0.95, k * 0.45]), ball(0.18, '#ffffff', [1.65, 0.82, k * 0.4 + 0.1]), ball(0.1, INK, [1.72, 0.86, k * 0.4 + 0.24]), ball(0.09, INK, [2.55, 0.42, k * 0.26 + 0.1]));
  return p;
}
function temple(): Part[] {
  const p: Part[] = [];
  for (let i = 0; i < 5; i++) p.push(box([11 - i * 2, 1.9, 7 - i * 1.2], i % 2 ? '#c9a878' : '#b8946a', [0, i * 1.9, 0]));
  p.push(box([2, 9.4, 1.4], '#d9bd8c', [0, 3.6, 2.6], [-0.42, 0, 0]), box([2.6, 2, 2], '#b8946a', [0, 10, 0]), box([1.1, 1.3, 0.2], INK, [0, 9.8, 1]), box([3.4, 0.5, 2.8], '#d9bd8c', [0, 11.2, 0]));
  return p;
}
function idol(): Part[] {
  const p: Part[] = [box([2.4, 3.4, 2], '#b8946a', [0, 1.7, 0]), box([2.8, 0.5, 2.4], '#c9a878', [0, 3.5, 0])];
  for (const k of [-1, 1]) p.push(box([0.7, 0.5, 0.2], '#3f8f6a', [k * 0.6, 2.4, 1]), box([0.26, 0.26, 0.24], '#ffd23f', [k * 0.6, 2.4, 1.06]));
  p.push(box([0.5, 0.8, 0.4], '#c9a878', [0, 1.9, 1.06]), box([1.6, 0.4, 0.2], INK, [0, 1, 1]));
  return p;
}
