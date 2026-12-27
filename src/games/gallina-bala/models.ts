import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#2b1512';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#8fd8f5', above: '#ffffff', below: '#c8a86a', sun: '#fff0c8', ambient: 1.8, power: 2.3 },
  { sky: '#a8e0c8', above: '#f4fff0', below: '#a8b05a', sun: '#fff6c0', ambient: 1.8, power: 2.3 },
  { sky: '#ffb88a', above: '#ffe8d0', below: '#9a7a8a', sun: '#ffd29a', ambient: 1.8, power: 2.2 },
  { sky: '#27306f', above: '#a8b8ff', below: '#4a4a8a', sun: '#d8dcff', ambient: 1.95, power: 1.7 },
];
export const SPACE: Mood = { sky: '#161a45', above: '#9aa8ff', below: '#5a5aa0', sun: '#ffffff', ambient: 1.9, power: 1.8 };
export const LAND = [
  { grass: '#e8c07a', path: '#d9a860', bush: '#7fc05a' }, { grass: '#8fcf5a', path: '#c8b06a', bush: '#4fa84a' },
  { grass: '#d8a878', path: '#b8a0a8', bush: '#c88a4a' }, { grass: '#4a5fa8', path: '#6a70b8', bush: '#3a4a8f' },
] as const;

interface Look { body: string; belly: string; wing: string; beak?: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  gallina: { body: W, belly: W, wing: '#f0e4d4', extra: (p) => p.push(...[-0.12, 0.03, 0.17].map((z, i) => ball([0.08, 0.15, 0.13], '#e8392f', [0.42 - i * 0.12, 1.12, z * 0.2])), ball([0.08, 0.13, 0.07], '#e8392f', [0.66, 0.44, 0]), ...[-0.3, 0, 0.3].map((a) => ball([0.34, 0.14, 0.1], W, [-0.72, 0.34 + a * 0.5, a * 0.3], [0, 0, -0.7 + a]))) },
  gallo: { body: '#c8642a', belly: '#e88a3a', wing: '#8a3a1a', extra: (p) => p.push(...[0, 1, 2, 3].map((i) => ball([0.09, 0.2, 0.09], '#e8392f', [0.55 - i * 0.13, 1.14, 0])), ball([0.1, 0.19, 0.09], '#e8392f', [0.66, 0.4, 0]), ...['#2f8a5a', '#1f5a8a', '#2f8a5a', '#1f3a5a'].map((c, i) => ball([0.48, 0.1, 0.09], c, [-0.8, 0.3 + i * 0.15, (i % 2) * 0.12 - 0.06], [0, 0, -0.4 - i * 0.28]))) },
  pato: { body: '#c8b090', belly: '#e8dcc0', wing: '#7a6048', beak: '#ffb81f', extra: (p) => p.push(ball([0.37, 0.36, 0.35], '#2f8a5a', [0.36, 0.78, 0]), tube(0.29, 0.31, 0.08, W, [0.26, 0.5, 0], [0, 0, -0.3]), ball([0.26, 0.07, 0.19], '#ffb81f', [0.82, 0.7, 0])) },
  buho: { body: '#9a6a4a', belly: '#ffe0a0', wing: '#6a4630', extra: (p) => p.push(...[-1, 1].flatMap((k) => [cone(0.12, 0.3, '#6a4630', [0.3, 1.15, k * 0.22], [k * 0.3, 0, 0], 4), tube(0.19, 0.19, 0.05, '#ffe0a0', [0.63, 0.84, k * 0.17], [0, k * 0.4, Math.PI / 2], 12)])) },
  flamenco: { body: '#ff8ab0', belly: '#ffc0d4', wing: '#e8608a', extra: (p) => p.push(tube(0.1, 0.13, 0.9, '#ff8ab0', [0.32, 0.75, 0], [0, 0, -0.2]), ball([0.13, 0.15, 0.13], INK, [0.92, 0.6, 0])) },
  pavo: { body: '#2f6fd8', belly: '#3f9af0', wing: '#1f4fa8', extra: (p) => p.push(...Array.from({ length: 7 }, (_, i) => { const a = 0.5 + i * 0.36; return ball([0.62, 0.17, 0.05], '#3fd8a0', [-0.5 - Math.sin(a) * 0.5, 0.45 + Math.cos(a) * 0.65, 0], [0, 0, -a - Math.PI / 2], 7); }), ...Array.from({ length: 7 }, (_, i) => { const a = 0.5 + i * 0.36; return ball([0.13, 0.13, 0.08], '#ffd23f', [-0.5 - Math.sin(a) * 0.9, 0.45 + Math.cos(a) * 1.05, 0]); })) },
  cohete: { body: '#d8dde8', belly: W, wing: '#ff5a2e', extra: (p) => p.push(ball([0.46, 0.46, 0.44], '#bff0ff', [0.38, 0.8, -0.02]), tube(0.2, 0.2, 0.9, '#ff5a2e', [-0.35, 0.2, 0.4], [0, 0, Math.PI / 2], 10), tube(0.2, 0.2, 0.9, '#ff5a2e', [-0.35, 0.2, -0.4], [0, 0, Math.PI / 2], 10)) },
  fenix: { body: '#ff7a1f', belly: '#ffc23f', wing: '#e8392f', extra: (p) => p.push(...[0, 1, 2].map((i) => cone(0.09, 0.42, '#ffe04a', [0.4 - i * 0.14, 1.2, 0], [0, 0, 0.3 + i * 0.3], 4)), ...[0, 1, 2, 3].map((i) => cone(0.14, 0.95, i % 2 ? '#ffe04a' : '#e8392f', [-0.9, 0.5 - i * 0.2, 0], [0, 0, 1.2 + i * 0.25], 4))) },
};

/** Mira a +x. */
export class Bird {
  readonly group = new Group();
  private readonly wings: Mesh[];
  readonly scarf: Mesh;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.gallina!;
    const beak = look.beak ?? '#ffa81f';
    const p: Part[] = [ball([0.66, 0.54, 0.5], look.body, [-0.05, 0.05, 0]), ball([0.5, 0.42, 0.45], look.belly, [0.08, -0.06, 0]), ball([0.35, 0.36, 0.33], look.body, [0.36, 0.78, 0]), ball([0.32, 0.42, 0.32], look.body, [0.26, 0.42, 0]), cone(0.12, 0.3, beak, [0.79, 0.72, 0], [0, 0, -Math.PI / 2], 5)];
    for (const k of [-1, 1]) p.push(ball(0.115, W, [0.6, 0.86, k * 0.19]), ball(0.06, INK, [0.68, 0.87, k * 0.22]), tube(0.045, 0.045, 0.36, '#ffa81f', [-0.06, -0.6, k * 0.2]), ball([0.17, 0.05, 0.13], '#ffa81f', [0.03, -0.78, k * 0.2]));
    look.extra(p);
    this.wings = [-1, 1].map((k) => { const w = model(fuse([ball([0.4, 0.09, 0.42], look.wing, [-0.1, 0, k * 0.34], [0, 0, 0.2]), ball([0.26, 0.08, 0.3], look.wing, [-0.34, 0.02, k * 0.52])])); w.position.set(0, 0.16, k * 0.4); return w; });
    this.scarf = model(fuse([tube(0.36, 0.36, 0.13, '#e8392f', [0.28, 0.5, 0], [0, 0, -0.2], 12), box([0.62, 0.17, 0.05], '#e8392f', [-0.2, 0.52, 0.28], [0, 0.3, 0.2]), box([0.5, 0.15, 0.05], '#ffd23f', [-0.2, 0.42, 0.34], [0, 0.4, -0.1])]));
    this.group.add(model(fuse(p)), this.scarf, ...this.wings);
  }
  flap(amount: number) {
    this.wings.forEach((wing, i) => { wing.rotation.x = (i ? -1 : 1) * amount; });
  }
}

const tent = (): Part[] => {
  const p: Part[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const c = i % 2 ? '#e8392f' : '#fff3dc';
    p.push(box([1.85, 2.4, 0.2], c, [Math.sin(a) * 3.35, 1.2, Math.cos(a) * 3.35], [0, a, 0]));
  }
  // Tejado a franjas, con su volante de ondas.
  for (let i = 0; i < 5; i++) p.push(tube(3 - i * 0.72, 3.72 - i * 0.72, 0.62, i % 2 ? '#fff3dc' : '#e8392f', [0, 2.7 + i * 0.62, 0], [0, 0, 0], 16));
  for (let i = 0; i < 16; i++) p.push(ball([0.62, 0.42, 0.62], i % 2 ? '#ffd23f' : '#e8392f', [Math.sin(i * 0.3927) * 3.35, 2.38, Math.cos(i * 0.3927) * 3.35], [0, 0, 0], 7));
  p.push( tube(0.08, 0.08, 1.2, '#ffd23f', [0, 6.2, 0]), box([0.9, 0.5, 0.05], '#ffd23f', [0.45, 6.6, 0]), box([1.5, 2, 0.3], INK, [0, 1, 3.4]));
  return p;
};
const cow = (): Part[] => {
  const p: Part[] = [ball([1, 0.62, 0.58], W, [0, 0.9, 0]), ball([0.36, 0.3, 0.2], INK, [-0.3, 1.1, 0.46]), ball([0.26, 0.22, 0.16], INK, [0.36, 0.8, 0.5]), ball([0.38, 0.36, 0.34], W, [1.05, 1.32, 0]), ball([0.22, 0.2, 0.3], '#ffb0b0', [1.35, 1.2, 0]), ball([0.2, 0.14, 0.2], '#ffb0b0', [-0.2, 0.36, 0]), tube(0.16, 0.16, 0.14, '#ffd23f', [0.85, 0.95, 0.2])];
  for (const k of [-1, 1]) p.push(ball(0.06, INK, [1.26, 1.44, k * 0.2]), cone(0.07, 0.24, '#e8d8b0', [1, 1.72, k * 0.2], [k * 0.4, 0, 0], 5), ball([0.1, 0.09, 0.2], INK, [0.94, 1.46, k * 0.38]), ...[-0.55, 0.55].map((x) => tube(0.12, 0.12, 0.6, W, [x, 0.3, k * 0.3])));
  return p;
};

export class Fair extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 50, far: 115, sun: [-10, 24, 16], shadow: 24 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      grass: batch([box([14, 2, 60], W, [0, -1, -12])], 14), path: batch([box([14, 0.06, 5], W, [0, 0.02, 0])], 14), hill: batch([ball([11, 6, 5], W, [0, 0, 0], [0, 0, 0], 12)], 26), bush: batch([rock([1.1, 0.8, 0.9], W, [0, 0.4, 0]), rock([0.7, 0.6, 0.6], W, [0.9, 0.3, 0.2])], 40), tree: batch([tube(0.24, 0.34, 1.8, '#8a5a38', [0, 0.9, 0]), rock([1.35, 1.3, 1.3], W, [0, 2.6, 0]), rock([0.9, 0.8, 0.9], W, [0.7, 2, 0.3])], 34),
      tent: batch(tent(), 4), flag: batch([cone(0.24, 0.5, W, [0, -0.25, 0], [Math.PI, 0, 0], 3)], 90), pole: batch([tube(0.09, 0.09, 5, W, [0, 2.5, 0]), ball(0.2, '#ffd23f', [0, 5.1, 0])], 14), wheel: batch([...Array.from({ length: 16 }, (_, i) => box([1.5, 0.18, 0.2], '#e8392f', [Math.cos(i * 0.3927) * 3.7, Math.sin(i * 0.3927) * 3.7, 0], [0, 0, i * 0.3927 + Math.PI / 2])), ...Array.from({ length: 4 }, (_, i) => box([7.4, 0.12, 0.12], '#fff3dc', [0, 0, 0], [0, 0, i * 0.785])), ball(0.5, '#ffd23f')], 3), cab: batch([box([0.9, 0.6, 0.8], W, [0, -0.5, 0]), box([1, 0.1, 0.9], '#fff3dc', [0, 0.15, 0])], 24), leg: batch([box([0.24, 5.6, 0.24], '#fff3dc', [-1.2, 2.4, -0.5], [0, 0, -0.42]), box([0.24, 5.6, 0.24], '#fff3dc', [1.2, 2.4, -0.5], [0, 0, 0.42])], 3),
      barn: batch([box([4, 2.6, 3], '#c93a2b', [0, 1.3, 0]), box([4.4, 0.2, 2.2], '#7a4a38', [0, 3, 0.9], [0.6, 0, 0]), box([4.4, 0.2, 2.2], '#7a4a38', [0, 3, -0.9], [-0.6, 0, 0]), box([1.4, 1.7, 0.1], W, [0, 0.85, 1.52]), box([0.14, 1.9, 0.12], '#c93a2b', [0, 0.85, 1.56], [0, 0, 0.7])], 6), mill: batch([tube(0.8, 1.3, 5, '#fff3dc', [0, 2.5, 0], [0, 0, 0], 9), cone(1, 1.2, '#3f7fc0', [0, 5.5, 0], [0, 0, 0], 9), ball([0.4, 0.7, 0.05], INK, [0, 0.7, 1.24])], 5), sail: batch([box([0.5, 5.6, 0.08], W), box([5.6, 0.5, 0.08], W), ball(0.24, INK, [0, 0, 0.1])], 5), house: batch([box([2.6, 3, 2.4], W, [0, 1.5, 0]), cone(2.2, 1.4, '#c8602f', [0, 3.7, 0], [0, Math.PI / 4, 0], 4), ...[-0.65, 0.65].flatMap((x) => [box([0.55, 0.7, 0.1], '#7fd0e8', [x, 2.1, 1.22]), box([0.65, 0.12, 0.2], '#fff3dc', [x, 1.7, 1.26])]), box([0.7, 1.2, 0.1], '#7a4a38', [0, 0.6, 1.22])], 24), tower: batch([box([3, 9, 3], W, [0, 4.5, 0]), ...Array.from({ length: 12 }, (_, i) => box([0.6, 0.7, 0.1], '#ffe28a', [-0.8 + (i % 3) * 0.8, 1.6 + Math.floor(i / 3) * 1.9, 1.52]))], 20), crater: batch([tube(1.5, 1.9, 0.5, W, [0, 0.1, 0], [0, 0, 0], 11), tube(1.1, 1.1, 0.54, '#2f3a7a', [0, 0.12, 0], [0, 0, 0], 11)], 20),
      cloud: batch([ball([2, 0.8, 1], W), ball([1.2, 1, 0.9], W, [-1, 0.4, 0]), ball([1.3, 1.1, 0.9], W, [0.7, 0.5, 0])], 30, glow(0.92)), storm: batch([ball([1.3, 0.7, 0.9], '#5a6080'), ball([0.9, 0.8, 0.8], '#6a7094', [-0.7, 0.3, 0]), ball([0.9, 0.8, 0.8], '#6a7094', [0.6, 0.4, 0]), box([0.2, 0.7, 0.1], '#ffe04a', [0.1, -0.9, 0.3], [0, 0, -0.5]), box([0.2, 0.7, 0.1], '#ffe04a', [-0.05, -1.35, 0.3], [0, 0, -0.5]), ball(0.13, W, [-0.3, 0.1, 0.85]), ball(0.13, W, [0.3, 0.1, 0.85]), ball(0.07, INK, [-0.28, 0.08, 0.96]), ball(0.07, INK, [0.32, 0.08, 0.96])], 10), dot: batch([ball(0.12, W, [0, 0, 0], [0, 0, 0], 5)], 90, glow()), moon: batch([ball(4, '#fff6d8', [0, 0, 0], [0, 0, 0], 14), ball([0.9, 0.9, 0.3], '#e8dcb0', [1.2, 1, 3.4]), ball([0.6, 0.6, 0.3], '#e8dcb0', [-1.4, -0.8, 3.3])], 1, glow()),
      wood: batch([tube(1.1, 1.1, 0.3, '#ffd23f', [0, 0, 0], [Math.PI / 2, 0, 0], 14), tube(0.7, 0.7, 0.34, '#c93a2b', [0, 0, 0], [Math.PI / 2, 0, 0], 14), ...[0, 1, 2, 3].map((i) => box([2, 0.16, 0.36], '#fff3dc', [0, 0, 0], [0, 0, i * 0.785]))], 2), barrel: batch([tube(0.78, 0.92, 3, '#c93a2b', [0, 1.1, 0], [0, 0, 0], 16), tube(0.9, 0.9, 0.3, '#ffd23f', [0, 2.6, 0], [0, 0, 0], 16), tube(0.96, 0.96, 0.24, '#ffd23f', [0, 0.5, 0], [0, 0, 0], 16), tube(0.62, 0.62, 0.06, INK, [0, 2.77, 0], [0, 0, 0], 16), ball(0.92, '#c93a2b', [0, -0.4, 0]), ...[0, 1, 2, 3, 4].map((i) => cone(0.16, 0.05, '#ffd23f', [Math.sin(i * 1.257) * 0.86, 1.6, Math.cos(i * 1.257) * 0.86], [Math.PI / 2, i * 1.257, 0], 5))], 1), base: batch([box([2.4, 0.5, 1.6], '#7a4526', [0, 0.5, 0]), box([1.4, 0.9, 1.9], '#7a4526', [-0.1, 0.8, 0])], 1),
      net: batch([tube(1.7, 1.7, 0.16, '#3f9fd8', [0, 0.85, 0], [0, 0, 0], 18), tube(1.4, 1.4, 0.2, INK, [0, 0.86, 0], [0, 0, 0], 18), ...[0, 1, 2, 3].map((i) => tube(0.08, 0.08, 0.85, '#d8dde8', [Math.cos(i * 1.57 + 0.78) * 1.4, 0.42, Math.sin(i * 1.57 + 0.78) * 1.4]))], 14), cracker: batch([...[-0.45, 0, 0.45].flatMap((x, i) => [tube(0.2, 0.2, 1 + (i === 1 ? 0.4 : 0), '#e8392f', [x, 0.6, 0]), tube(0.21, 0.21, 0.16, '#ffd23f', [x, 0.6, 0]), cone(0.27, 0.4, '#ffd23f', [x, 1.3 + (i === 1 ? 0.2 : 0), 0], [0, 0, 0], 8)]), box([1.5, 0.2, 0.7], '#7a4526', [0, 0.1, 0])], 14), hay: batch([box([2, 1.2, 1.4], '#e8b84a', [0, 0.6, 0]), box([0.12, 1.24, 1.44], '#c93a2b', [-0.5, 0.6, 0]), box([0.12, 1.24, 1.44], '#c93a2b', [0.5, 0.6, 0]), ...[0, 1, 2, 3].map((i) => cone(0.1, 0.5, '#ffd87a', [-0.7 + i * 0.45, 1.35, 0.2], [0, 0, i - 1.5], 4))], 14), cow: batch(cow(), 14),
      balloon: batch([ball([0.72, 0.86, 0.72], W, [0, 0.3, 0], [0, 0, 0], 13), cone(0.14, 0.2, W, [0, -0.6, 0], [0, 0, 0], 5), ball([0.14, 0.2, 0.06], W, [-0.28, 0.6, 0.6])], 40), string: batch([tube(0.02, 0.02, 1.3, W, [0, -1.3, 0], [0, 0, 0.05], 4)], 40, glow(0.8)), hoop: batch(Array.from({ length: 18 }, (_, i) => box([0.44, 0.22, 0.26], i % 2 ? '#ff7a2e' : '#ffd23f', [0, Math.cos(i * 0.349) * 1.2, Math.sin(i * 0.349) * 1.2], [i * 0.349 + Math.PI / 2, 0, 0])), 30), fire: batch([cone(0.2, 0.5, '#ffb02e', [0, 0.2, 0], [0, 0, 0], 5)], 150, glow()), star: batch([...[0, 1, 2, 3, 4].map((i) => cone(0.24, 0.6, W, [Math.sin(i * 1.257) * 0.3, Math.cos(i * 1.257) * 0.3, 0], [0, 0, -i * 1.257], 4)), ball([0.34, 0.34, 0.18], W)], 70, glow()),
      ufo: batch([ball([1.9, 0.42, 1.5], '#8a98c8'), tube(1.4, 1.9, 0.18, '#c8d0f0', [0, 0.12, 0], [0, 0, 0], 16), ball([0.85, 0.8, 0.8], '#8affc8', [0, 0.45, 0]), ...[-0.24, 0.24].map((x) => ball([0.13, 0.19, 0.07], INK, [x, 0.75, 0.72])), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.16, '#ffd23f', [Math.cos(i * 1.05) * 1.6, -0.14, Math.sin(i * 1.05) * 1.2]))], 6), beam: batch([cone(1.4, 2.8, '#aaffd8', [0, -1.6, 0], [0, 0, 0], 14)], 6, glow(0.4)), smoke: batch([ball(0.6, W)], 30, glow(0.8)), crowd: batch([ball([0.3, 0.42, 0.26], W, [0, 0.4, 0]), ball(0.26, '#ffd0a8', [0, 1, 0]), ball([0.27, 0.16, 0.27], '#7a4526', [0, 1.14, -0.02])], 40), sign: batch([box([0.14, 1.6, 0.14], '#7a4526', [0, 0.8, 0]), box([1.9, 0.9, 0.12], '#fff3dc', [0, 1.8, 0])], 6),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
