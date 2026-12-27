import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Kind } from './garden';

const INK = '#2e2413';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#bfe8f4', above: '#fffbe0', below: '#8ab04a', sun: '#fff0c0', ambient: 1.8, power: 2.3 },
  { sky: '#ffc98a', above: '#ffe8c0', below: '#a8803a', sun: '#ffc070', ambient: 1.7, power: 2.4 },
  { sky: '#3a4a86', above: '#a8b8ff', below: '#4a5a8a', sun: '#c8d4ff', ambient: 1.75, power: 1.7 },
  { sky: '#ffd0dc', above: '#fff0f4', below: '#a0b070', sun: '#fff0d8', ambient: 1.85, power: 2.1 },
];
export const LANDS = [
  { grass: ['#8ac84a', '#7cba40'], soil: '#a8703f', tree: '#4f9a3a' },
  { grass: ['#d8b84a', '#c8a83e'], soil: '#9a5f34', tree: '#d8782e' },
  { grass: ['#4a8a6a', '#427e60'], soil: '#5f4a4a', tree: '#2f6a5a' },
  { grass: ['#a0d05a', '#92c250'], soil: '#a8703f', tree: '#ff9ac0' },
] as const;
const eyes = (x: number, y: number, z: number, r = 0.14) => [-1, 1].flatMap((k) => [ball(r, W, [k * x, y, z]), ball(r * 0.55, INK, [k * x, y, z + r * 0.7])]);

const BUGS: Record<Kind, () => Part[]> = {
  snail: () => [ball([0.42, 0.24, 0.85], '#e8c890', [0, 0.22, 0.1]), ball([0.3, 0.42, 0.3], '#e8c890', [0, 0.48, 0.75]), ball([0.4, 0.62, 0.62], '#d8703a', [0, 0.78, -0.15]), ball([0.44, 0.42, 0.42], '#f0a04a', [0, 0.78, -0.15]), ball([0.48, 0.2, 0.2], '#b8502a', [0, 0.78, -0.15]), ...[-1, 1].map((k) => tube(0.04, 0.05, 0.4, '#e8c890', [k * 0.16, 1, 0.82])), ...eyes(0.16, 1.22, 0.84, 0.13)],
  rabbit: () => [ball([0.42, 0.44, 0.6], '#c8b8a8', [0, 0.5, -0.05]), ball([0.36, 0.34, 0.36], '#d8c8b8', [0, 0.95, 0.42]), ...[-1, 1].flatMap((k) => [ball([0.1, 0.42, 0.07], '#d8c8b8', [k * 0.16, 1.5, 0.32], [-0.15, 0, -k * 0.18]), ball([0.05, 0.3, 0.05], '#ffb0c0', [k * 0.165, 1.5, 0.37], [-0.15, 0, -k * 0.18]), ball([0.14, 0.12, 0.3], '#d8c8b8', [k * 0.26, 0.12, 0.35])]), ball(0.18, W, [0, 0.55, -0.65]), box([0.14, 0.14, 0.05], W, [0, 0.76, 0.76]), ball(0.06, '#ff8aa0', [0, 0.95, 0.78]), ...eyes(0.17, 1.06, 0.68, 0.1)],
  crow: () => [ball([0.38, 0.38, 0.66], '#3a3a58', [0, 0, 0]), ball(0.33, '#3a3a58', [0, 0.3, 0.58]), cone(0.14, 0.44, '#ffb02e', [0, 0.24, 1], [Math.PI / 2, 0, 0], 6), box([0.4, 0.06, 0.5], '#2a2a44', [0, 0.04, -0.8], [-0.2, 0, 0]), ...eyes(0.17, 0.42, 0.8, 0.12), ...[-1, 1].map((k) => tube(0.03, 0.03, 0.3, '#ffb02e', [k * 0.14, -0.4, -0.1]))],
  mole: () => [ball([0.58, 0.66, 0.54], '#6a5060', [0, 0.62, 0]), ball([0.34, 0.26, 0.34], '#8a7080', [0, 0.68, 0.46]), ball(0.15, '#ff7a9a', [0, 0.78, 0.8]), ...[-1, 1].flatMap((k) => [ball([0.24, 0.13, 0.28], '#ffb8a8', [k * 0.56, 0.4, 0.4]), ...[-1, 0, 1].map((n) => cone(0.05, 0.2, W, [k * 0.56 + n * 0.12, 0.38, 0.72], [Math.PI / 2, 0, 0], 4))]), ...eyes(0.2, 1, 0.42, 0.09), ball([0.62, 0.16, 0.58], '#ffc82e', [0, 1.18, 0]), ball([0.36, 0.26, 0.36], '#ffc82e', [0, 1.24, 0]), ball(0.13, W, [0, 1.3, 0.38])],
  beetle: () => [ball([0.86, 0.72, 1], '#3f8a5a', [0, 0.62, -0.1]), box([0.06, 0.1, 1.7], '#2a5a40', [0, 1.29, -0.1], [0.05, 0, 0]), ...[[-0.4, 1.08, 0.1], [0.42, 1.06, -0.3], [0.36, 1.08, 0.36], [-0.4, 1.02, -0.5]].map(([x, y, z]) => ball([0.18, 0.1, 0.18], '#ffd23f', [x!, y!, z!])), ball([0.5, 0.42, 0.4], '#2f4a4a', [0, 0.56, 0.95]), cone(0.17, 0.95, '#ffd23f', [0, 1.05, 1.25], [0.5, 0, 0], 6), ...eyes(0.27, 0.72, 1.24, 0.13), ...[-1, 1].flatMap((k) => [-0.5, 0, 0.5].map((z) => ball([0.34, 0.09, 0.09], '#2f4a4a', [k * 0.88, 0.18, z], [0, 0, k * -0.5])))],
  boss: () => [ball([1.2, 1.3, 1.1], '#7a5a78', [0, 1.3, 0]), ball([0.75, 0.55, 0.7], '#a08898', [0, 1.4, 0.9]), ball(0.32, '#ff7a9a', [0, 1.62, 1.55]), ball([0.8, 0.7, 0.3], '#a08898', [0, 0.85, 0.85]), ...[-1, 1].flatMap((k) => [ball([0.48, 0.28, 0.55], '#ffb8a8', [k * 1.2, 0.8, 0.75]), ...[-1, 0, 1].map((n) => cone(0.1, 0.42, W, [k * 1.2 + n * 0.25, 0.8, 1.4], [Math.PI / 2, 0, 0], 4)), box([0.5, 0.12, 0.1], INK, [k * 0.42, 2.46, 0.9], [0, 0, k * 0.35])]), ...eyes(0.42, 2.18, 0.88, 0.22), tube(0.78, 0.68, 0.5, '#ffc82e', [0, 2.7, 0], [0, 0, 0], 10), ...[0, 1, 2, 3, 4, 5].map((i) => cone(0.17, 0.45, '#ffc82e', [Math.cos(i * 1.047) * 0.68, 3.1, Math.sin(i * 1.047) * 0.68], [0, 0, 0], 4)), ball(0.13, '#e8303a', [0, 2.72, 0.76]), box([1.8, 2, 0.12], '#d9402b', [0, 1.2, -1.1], [0.15, 0, 0])],
};
export const CROPS: (() => Part[])[] = [
  () => [ball([0.52, 0.46, 0.52], '#a8dc6a', [0, 0.42, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.34, 0.4, 0.12], i % 2 ? '#7fc84a' : '#94d45a', [Math.cos(i * 1.047) * 0.45, 0.34, Math.sin(i * 1.047) * 0.45], [0, Math.PI / 2 - i * 1.047, 0]))],
  () => [cone(0.42, 0.9, '#ff8a2e', [0, 0.35, 0], [Math.PI, 0, 0], 9), ball([0.42, 0.2, 0.42], '#ff8a2e', [0, 0.8, 0]), ...[-1, 0, 1].map((k) => ball([0.11, 0.46, 0.11], '#4f9a3a', [k * 0.16, 1.28, 0], [0, 0, -k * 0.35]))],
  () => [...[0, 1, 2, 3, 4, 5].map((i) => ball([0.3, 0.42, 0.3], i % 2 ? '#ff8a1e' : '#f07a12', [Math.cos(i * 1.047) * 0.3, 0.42, Math.sin(i * 1.047) * 0.3])), tube(0.07, 0.11, 0.32, '#4f7a2a', [0, 0.95, 0], [0, 0, 0.2])],
  () => [tube(0.05, 0.05, 1.3, '#8a5a34', [0, 0.65, 0]), ball([0.42, 0.5, 0.42], '#4f9a3a', [0, 0.9, 0]), ...[[0.3, 0.72, 0.25], [-0.32, 0.92, 0.2], [0.05, 1.18, 0.34], [0.02, 0.55, 0.4]].map(([x, y, z]) => ball(0.2, '#e8392f', [x!, y!, z!]))],
  () => [ball([0.36, 0.5, 0.36], '#6a3a9a', [0, 0.45, 0]), ball([0.27, 0.34, 0.27], '#7a48ac', [0, 0.86, 0]), ...[0, 1, 2, 3, 4].map((i) => ball([0.2, 0.05, 0.09], '#4f9a3a', [Math.cos(i * 1.257) * 0.15, 1.16, Math.sin(i * 1.257) * 0.15], [0, -i * 1.257, -0.3])), tube(0.05, 0.06, 0.26, '#4f9a3a', [0, 1.28, 0])],
  () => [ball([0.25, 0.62, 0.25], '#ffd23f', [0, 0.85, 0], [0, 0, 0], 7), ...[-1, 1].map((k) => ball([0.18, 0.6, 0.14], '#6ab04a', [k * 0.22, 0.62, 0], [0, 0, -k * 0.25])), tube(0.02, 0.1, 0.3, '#e8a83a', [0, 1.5, 0])],
];

interface Look { shirt: string; head: string; pants: string; extra: (p: Part[]) => void }
const straw = (color = '#f2cf5a') => [-1, 1].flatMap((k) => [0, 1, 2].map((n) => cone(0.07, 0.34, color, [k * 1.05, 1.55 + (n - 1) * 0.1, 0], [0, 0, k * (Math.PI / 2 + (n - 1) * 0.35)], 4)));
const hat = (brim: string, top: string, band: string) => [tube(0.72, 0.76, 0.08, brim, [0, 2.52, 0], [0.06, 0, 0], 14), tube(0.28, 0.42, 0.46, top, [0, 2.76, 0.02], [0.06, 0, 0], 12), tube(0.43, 0.44, 0.11, band, [0, 2.6, 0], [0.06, 0, 0], 12)];
const LOOKS: Record<string, Look> = {
  paja: { shirt: '#d9402b', head: '#f4dca0', pants: '#3f68a8', extra: (p) => p.push(...straw(), ...hat('#e8b83a', '#e8b83a', '#d9402b')) },
  calabaza: { shirt: '#3f7022', head: '#ff8a2e', pants: '#6a4a2a', extra: (p) => p.push(...straw('#7fc84a'), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.26, 0.46, 0.26], i % 2 ? '#ff8a2e' : '#f0781a', [Math.cos(i * 1.047) * 0.26, 2.15, Math.sin(i * 1.047) * 0.26])), tube(0.07, 0.12, 0.34, '#4f7a2a', [0, 2.7, 0], [0, 0, 0.2])) },
  vaquera: { shirt: '#f7ecca', head: '#e8b088', pants: '#4a6aa8', extra: (p) => p.push(...straw('#c87a3a'), ...hat('#8a5a34', '#8a5a34', '#f2bf33'), box([0.7, 0.8, 0.08], '#8a5a34', [0, 1.4, -0.3]), ball([0.13, 0.5, 0.13], '#c87a3a', [0.36, 1.95, -0.2]), ball([0.13, 0.5, 0.13], '#c87a3a', [-0.36, 1.95, -0.2])) },
  pirata: { shirt: '#f4f0e8', head: '#ff9ab0', pants: '#2e2f45', extra: (p) => p.push(...straw('#7fc84a'), ball([0.74, 0.24, 0.5], '#2e2f45', [0, 2.58, 0]), ball([0.42, 0.4, 0.34], '#2e2f45', [0, 2.72, 0]), ball([0.12, 0.12, 0.05], W, [0, 2.72, 0.33]), box([0.5, 0.05, 0.05], INK, [-0.05, 2.28, 0.44], [0, 0, 0.3])) },
  robot: { shirt: '#8fb8c8', head: '#a8ccd8', pants: '#5a7a88', extra: (p) => p.push(box([0.84, 0.74, 0.74], '#a8ccd8', [0, 2.15, 0]), box([0.66, 0.34, 0.05], '#2a4a58', [0, 2.2, 0.39]), tube(0.03, 0.03, 0.4, '#5a7a88', [0, 2.7, 0]), ball(0.1, '#ffd23f', [0, 2.94, 0]), ball(0.13, '#ffd23f', [0, 1.5, 0.36]), ...[-1, 1].map((k) => ball(0.2, '#5a7a88', [k * 1.02, 1.55, 0]))) },
  bruja: { shirt: '#7a4ab8', head: '#a8dc7a', pants: '#3a2a5a', extra: (p) => p.push(...straw('#7fc84a'), tube(0.8, 0.84, 0.07, '#3a2a5a', [0, 2.5, 0], [0, 0, 0], 14), cone(0.46, 1.1, '#3a2a5a', [0, 3.02, -0.05], [-0.12, 0, 0], 10), tube(0.43, 0.46, 0.13, '#7fc84a', [0, 2.6, 0], [0, 0, 0], 10), cone(0.09, 0.34, '#a8dc7a', [0, 2.12, 0.56], [Math.PI / 2, 0, 0], 6)) },
  nieve: { shirt: '#f4faff', head: '#f4faff', pants: '#f4faff', extra: (p) => p.push(ball(0.62, '#f4faff', [0, 1.35, 0]), ball(0.78, '#f4faff', [0, 0.5, 0]), tube(0.45, 0.45, 0.16, '#4aa8e8', [0, 1.8, 0], [0, 0, 0], 12), box([0.18, 0.6, 0.08], '#4aa8e8', [0.25, 1.45, 0.55]), cone(0.09, 0.42, '#ff8a2e', [0, 2.12, 0.6], [Math.PI / 2, 0, 0], 6), tube(0.55, 0.55, 0.07, INK, [0, 2.5, 0], [0, 0, 0], 12), tube(0.36, 0.36, 0.5, INK, [0, 2.76, 0], [0, 0, 0], 12)) },
  oro: { shirt: '#ffc82e', head: '#ffe48a', pants: '#e8a81e', extra: (p) => p.push(...straw('#fff3b0'), ...hat('#ffd84a', '#ffd84a', '#ffffff'), ball([0.17, 0.17, 0.05], '#e8303a', [0.2, 1.6, 0.36])) },
};

/** El espantapájaros mira hacia el campo (−z) cuando su grupo está girado. */
export class Scarecrow {
  readonly group = new Group();
  readonly sling = new Group();
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.paja!;
    const p: Part[] = [tube(0.09, 0.11, 1.6, '#8a5a34', [0, 0.5, -0.05]), ball([0.42, 0.58, 0.32], look.shirt, [0, 1.35, 0]), tube(0.15, 0.17, 1.9, look.shirt, [0, 1.55, 0], [0, 0, Math.PI / 2], 8), ball([0.4, 0.34, 0.3], look.pants, [0, 0.86, 0]), ...[-1, 1].map((k) => tube(0.13, 0.17, 0.6, look.pants, [k * 0.2, 0.55, 0], [0, 0, k * 0.12], 8)), ball(0.45, look.head, [0, 2.15, 0]), ...[-1, 1].map((k) => ball([0.075, 0.1, 0.05], id === 'robot' ? '#8affea' : INK, [k * 0.17, 2.22, 0.43])), ...[-2, -1, 0, 1, 2].map((k) => box([0.09, 0.05, 0.05], id === 'robot' ? '#8affea' : INK, [k * 0.085, 1.98 + k * k * 0.014, 0.43 - k * k * 0.01]))];
    look.extra(p);
    this.group.add(model(fuse(p)), this.sling);
    this.sling.add(model(fuse([tube(0.09, 0.11, 0.9, '#a8703f', [0, -0.35, 0]), ...[-1, 1].flatMap((k) => [tube(0.075, 0.08, 0.7, '#a8703f', [k * 0.24, 0.3, 0], [0, 0, -k * 0.55]), box([0.05, 0.05, 0.8], '#d9402b', [k * 0.24, 0.52, -0.36], [0, k * 0.5, 0])]), box([0.26, 0.2, 0.08], '#6a4a2a', [0, 0.52, -0.72])])));
    this.sling.position.set(0, 1.5, 0.85);
  }
}

export class Field extends World {
  readonly bits;
  readonly bugs;
  readonly crops;
  constructor() {
    super({ mood: MOODS[0]!, near: 34, far: 74, sun: [-10, 18, 8], shadow: 22 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bugs = Object.fromEntries(Object.entries(BUGS).map(([id, make]) => [id, batch(make(), id === 'boss' ? 3 : 40)])) as Record<Kind, Batch>;
    this.crops = CROPS.map((make) => batch(make(), 8));
    this.bits = {
      floor: batch([box([90, 0.4, 3], W, [0, -0.25, 0])], 30), soil: batch([box([1.2, 0.3, 27], W, [0, -0.02, 0]), ball([0.5, 0.16, 13.4], W, [0, 0.12, 0])], 8), bed: batch([ball([0.8, 0.26, 0.7], W)], 6), sprout: batch([ball([0.09, 0.2, 0.05], '#6ab04a', [-0.09, 0.14, 0], [0, 0, 0.6]), ball([0.09, 0.2, 0.05], '#7fc84a', [0.09, 0.14, 0], [0, 0, -0.6])], 80), picket: batch([box([0.2, 0.86, 0.1], W, [0, 0.43, 0]), cone(0.14, 0.2, W, [0, 0.95, 0], [0, Math.PI / 4, 0], 4)], 60), post: batch([box([0.24, 1.4, 0.24], '#a8703f', [0, 0.7, 0]), box([4, 0.18, 0.1], '#b88050', [2, 0.5, 0]), box([4, 0.18, 0.1], '#b88050', [2, 1.05, 0])], 24), tree: batch([tube(0.24, 0.34, 1.8, '#8a5a34', [0, 0.9, 0]), ball(1.4, W, [0, 2.7, 0]), ball(1, W, [0.9, 2.2, 0.3]), ball(1, W, [-0.8, 2.3, -0.3])], 30), hill: batch([ball([12, 5, 6], W)], 10), bush: batch([ball([0.8, 0.6, 0.7], W, [0, 0.3, 0]), ball([0.55, 0.45, 0.5], W, [0.6, 0.22, 0.2])], 30),
      barn: batch([box([5, 3.4, 4], '#d9402b', [0, 1.7, 0]), box([4.1, 0.3, 4.6], '#f7ecca', [-1.45, 4.1, 0], [0, 0, 0.72]), box([4.1, 0.3, 4.6], '#f7ecca', [1.45, 4.1, 0], [0, 0, -0.72]), box([3.5, 1.6, 3.9], '#d9402b', [0, 3.6, 0]), box([1.8, 2.2, 0.1], '#f7ecca', [0, 1.1, 2.02]), box([1.5, 1.9, 0.12], '#8a2a1e', [0, 1, 2.03]), box([0.8, 0.8, 0.1], INK, [0, 3.4, 2.02])], 1), mill: batch([tube(0.8, 1.3, 5, '#f7ecca', [0, 2.5, 0], [0, 0, 0], 10), cone(1.1, 1.3, '#d9402b', [0, 5.6, 0], [0, 0, 0], 10)], 1), blade: batch([box([0.42, 3, 0.06], '#ffffff', [0, 1.7, 0]), box([0.1, 3.3, 0.1], '#8a5a34', [0, 1.6, 0])], 4), moon: batch([ball(2, '#fff8d8')], 1, glow()), pea: batch([ball(0.2, W, [0, 0, 0], [0, 0, 0], 9)], 90), wing: batch([box([0.95, 0.06, 0.6], '#2a2a44', [0.5, 0, 0])], 80), mound: batch([rock(0.75, '#8a5a3a', [0, 0.05, 0])], 24), hog: batch([ball(0.75, '#8a6040', [0, 0, 0]), ...Array.from({ length: 26 }, (_, i) => { const [a, b] = [Math.acos(1 - (2 * (i + 0.5)) / 26), i * 2.4]; const n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)] as const; return ball([0.12, 0.12, 0.12], '#f4dca0', [n[0] * 0.82, n[1] * 0.82, n[2] * 0.82]); })], 2), bar: batch([box([1, 0.16, 0.06], W, [0.5, 0, 0])], 60, glow()), puff: batch([ball(0.9, W)], 24, glow(0.85)), aim: batch([ball([0.11, 0.05, 0.11], W)], 24, glow(0.7)),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...Object.values(this.bugs), ...this.crops]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...Object.values(this.bugs), ...this.crops]) b.flush(); }
}
