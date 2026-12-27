import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#1a2436';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#ffcf8a', above: '#fff0d0', below: '#8a9a4a', sun: '#ffd9a0', ambient: 1.75, power: 2.3 },
  { sky: '#8fdcf0', above: '#ffffff', below: '#d8b878', sun: '#fff4d0', ambient: 1.8, power: 2.2 },
  { sky: '#c8dcf4', above: '#ffffff', below: '#a0b4d0', sun: '#fff0e0', ambient: 1.8, power: 2 },
  { sky: '#2a2f5a', above: '#b8c0ff', below: '#5a5a8a', sun: '#ffd8b8', ambient: 1.9, power: 1.9 },
];
export const LANDS = [
  { name: 'Los trigales', ground: ['#a8c85a', '#9cbc50'], edge: '#7f9a40', tree: '#6a9a3a', rail: '#8a6a4a' },
  { name: 'La costa', ground: ['#f4dca0', '#ecd292'], edge: '#3fa8d8', tree: '#4fae5a', rail: '#a88458' },
  { name: 'La montaña', ground: ['#f4f8ff', '#e4ecf8'], edge: '#b0c4e0', tree: '#3f7a5a', rail: '#7a6a68' },
  { name: 'La gran ciudad', ground: ['#5a608a', '#525882'], edge: '#3a3f68', tree: '#4a7a6a', rail: '#3a3a50' },
] as const;

interface Look { body: string; trim: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  tarde: { body: '#c8402e', trim: '#e5a93b', extra: () => {} },
  verde: { body: '#4f8f45', trim: '#f6e7c6', extra: (p) => p.push(...[0, 1, 2, 3, 4].map((i) => ball([0.13, 0.07, 0.13], '#a8dc6a', [Math.cos(i * 1.257) * 0.14, 0.94, 0.33 + Math.sin(i * 1.257) * 0.14]))) },
  bala: { body: '#eef4fa', trim: '#2f7fd8', extra: (p) => p.push(ball([0.27, 0.28, 0.5], '#eef4fa', [0, 0.38, 0.48]), box([0.56, 0.07, 1], '#2f7fd8', [0, 0.36, 0.1]), ball([0.2, 0.13, 0.2], '#2a3a50', [0, 0.58, 0.55])) },
  mina: { body: '#8a6a4a', trim: '#ffc82e', extra: (p) => p.push(cone(0.26, 0.5, '#c8d0dc', [0, 0.42, 0.92], [Math.PI / 2, 0, 0], 8), ball(0.1, '#fff6b0', [0, 0.78, 0.5])) },
  circo: { body: '#e84a8a', trim: '#ffd23f', extra: (p) => p.push(cone(0.42, 0.34, '#ffd23f', [0, 1.06, -0.3], [0, 0, 0], 10), ball(0.07, W, [0, 1.26, -0.3]), ...[-1, 1].map((k) => ball([0.05, 0.12, 0.12], '#ffd23f', [k * 0.27, 0.4, 0.2]))) },
  gato: { body: '#ff9a3a', trim: '#3a2a3a', extra: (p) => p.push(...[-1, 1].flatMap((k) => [cone(0.12, 0.22, '#ff9a3a', [k * 0.16, 0.74, 0.5], [0, 0, 0], 4), ball([0.05, 0.08, 0.03], '#3a2a3a', [k * 0.11, 0.5, 0.67]), box([0.2, 0.015, 0.015], '#3a2a3a', [k * 0.2, 0.38, 0.67])]), ball(0.04, '#ff6a8a', [0, 0.42, 0.69])) },
  noche: { body: '#3a2f7a', trim: '#c8b8ff', extra: (p) => p.push(ball([0.14, 0.14, 0.04], '#fff0a0', [0, 0.44, 0.67]), ...[-1, 1].map((k) => ball([0.03, 0.06, 0.06], '#fff0a0', [k * 0.27, 0.4, 0.25]))) },
  oro: { body: '#ffc82e', trim: '#8a1e3a', extra: (p) => p.push(tube(0.17, 0.14, 0.12, '#ffe88a', [0, 1.02, -0.3], [0, 0, 0], 8), ...[0, 1, 2, 3, 4].map((i) => ball(0.035, '#e8303a', [Math.cos(i * 1.257) * 0.17, 1.1, -0.3 + Math.sin(i * 1.257) * 0.17]))) },
};
export const paint = (id: string) => LOOKS[id] ?? LOOKS.tarde!;
/** La locomotora mira hacia +z y mide casi una casilla. */
export function engine(id: string) {
  const { body, trim, extra } = paint(id);
  const p: Part[] = [box([0.5, 0.12, 1.1], INK, [0, 0.2, 0]), tube(0.25, 0.25, 0.75, body, [0, 0.42, 0.25], [Math.PI / 2, 0, 0], 14), tube(0.27, 0.27, 0.07, trim, [0, 0.42, 0.1], [Math.PI / 2, 0, 0], 14), tube(0.27, 0.27, 0.07, trim, [0, 0.42, 0.62], [Math.PI / 2, 0, 0], 14), ball(0.09, '#fff6c0', [0, 0.46, 0.66]), tube(0.13, 0.08, 0.3, INK, [0, 0.75, 0.42], [0, 0, 0], 10), tube(0.15, 0.13, 0.08, trim, [0, 0.9, 0.42], [0, 0, 0], 10), ball(0.1, trim, [0, 0.67, 0.12]), box([0.54, 0.55, 0.46], body, [0, 0.52, -0.3]), box([0.64, 0.07, 0.6], trim, [0, 0.83, -0.3]), ...[-1, 1].flatMap((k) => [box([0.02, 0.2, 0.24], '#c8f0ff', [k * 0.275, 0.62, -0.3]), ...[-0.32, 0.08, 0.42].map((z) => tube(0.15, 0.15, 0.07, INK, [k * 0.26, 0.16, z], [0, 0, Math.PI / 2], 12)), ...[-0.32, 0.08, 0.42].map((z) => tube(0.07, 0.07, 0.08, trim, [k * 0.265, 0.16, z], [0, 0, Math.PI / 2], 8))]), cone(0.3, 0.22, trim, [0, 0.14, 0.62], [0.5, Math.PI / 4, 0], 4)];
  extra(p);
  const group = new Group();
  group.add(model(fuse(p)));
  return group;
}

export class Diorama extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 30, far: 70, sun: [-9, 14, 4], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const person = (x: number, z: number): Part[] => [ball([0.13, 0.19, 0.11], W, [x, 0.3, z])];
    this.bits = {
      tile: batch([box([0.99, 0.3, 0.99], W, [0, -0.15, 0])], 180), base: batch([box([1, 1, 1], W)], 6), sleeper: batch([box([0.62, 0.05, 0.13], W, [0, 0.025, 0])], 460), rail: batch([box([0.05, 0.05, 0.36], '#c8d0dc', [-0.21, 0.07, 0]), box([0.05, 0.05, 0.36], '#c8d0dc', [0.21, 0.07, 0])], 460), car: batch([box([0.5, 0.1, 0.78], INK, [0, 0.2, 0]), box([0.54, 0.26, 0.76], W, [0, 0.37, 0]), box([0.58, 0.06, 0.8], '#f6e7c6', [0, 0.52, 0]), ...[-1, 1].flatMap((k) => [-0.24, 0.24].map((z) => tube(0.13, 0.13, 0.07, INK, [k * 0.25, 0.14, z], [0, 0, Math.PI / 2], 10))), box([0.1, 0.07, 0.24], INK, [0, 0.2, 0.48])], 180), rider: batch([ball([0.14, 0.16, 0.12], W, [0, 0.6, 0]), ball([0.17, 0.08, 0.17], W, [0, 0.94, -0.01])], 180), coal: batch([box([0.5, 0.1, 0.78], INK, [0, 0.2, 0]), box([0.54, 0.34, 0.76], W, [0, 0.4, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => rock(0.13, '#2a2a34', [(i % 2) * 0.24 - 0.12, 0.58, (i >> 1) * 0.22 - 0.22])), ...[-1, 1].flatMap((k) => [-0.24, 0.24].map((z) => tube(0.13, 0.13, 0.07, INK, [k * 0.25, 0.14, z], [0, 0, Math.PI / 2], 10)))], 2), sack: batch([ball([0.24, 0.26, 0.2], '#e8d0a0', [0, 0.28, 0]), cone(0.12, 0.16, '#e8d0a0', [0, 0.6, 0], [Math.PI, 0, 0], 8), box([0.24, 0.16, 0.05], W, [0, 0.3, 0.19]), box([0.07, 0.07, 0.06], '#c8402e', [0.05, 0.34, 0.2])], 1), clock: batch([tube(0.28, 0.28, 0.12, '#e5a93b', [0, 0.4, 0], [Math.PI / 2, 0, 0], 18), tube(0.23, 0.23, 0.14, W, [0, 0.4, 0], [Math.PI / 2, 0, 0], 18), box([0.035, 0.17, 0.16], INK, [0, 0.46, 0]), box([0.12, 0.035, 0.16], INK, [0.05, 0.4, 0]), ball(0.07, '#e5a93b', [0, 0.73, 0])], 1), plow: batch([cone(0.32, 0.4, '#c8402e', [0, 0.35, 0], [0.6, Math.PI / 4, 0], 4), box([0.6, 0.1, 0.1], '#e5a93b', [0, 0.2, 0])], 2),
      head: batch([ball(0.14, W), ...[-1, 1].map((k) => ball(0.022, INK, [k * 0.05, 0.01, 0.13]))], 180), waiting: batch([box([0.8, 0.08, 0.8], '#f6e7c6', [0, 0.04, 0]), box([0.84, 0.05, 0.84], '#c8402e', [0, 0.02, 0])], 1), person: batch(person(0, 0), 1), hat: batch([ball([0.16, 0.08, 0.16], W, [0, 0.69, 0])], 1), ring: batch(Array.from({ length: 20 }, (_, i) => box([0.16, 0.02, 0.06], W, [Math.sin(i * 0.314) * 0.5, 0, Math.cos(i * 0.314) * 0.5], [0, i * 0.314, 0])), 6, glow(0.95)), beam: batch([tube(0.42, 0.42, 3, W, [0, 1.5, 0], [0, 0, 0], 16)], 3, glow(0.25)), arrow: batch([cone(0.24, 0.36, W, [0, 0, 0], [Math.PI, 0, 0], 4), box([0.13, 0.3, 0.13], W, [0, 0.28, 0])], 2, glow()),
      station: batch([box([0.98, 0.16, 0.98], '#e8d8b8', [0, 0.08, 0]), ...[-1, 1].map((k) => box([0.16, 1, 0.8], W, [k * 0.41, 0.66, 0])), box([1.1, 0.2, 1], '#c8402e', [0, 1.24, 0]), box([0.86, 0.2, 0.8], '#c8402e', [0, 1.42, 0]), tube(0.2, 0.2, 0.1, '#f6e7c6', [0, 1.36, 0.5], [Math.PI / 2, 0, 0], 16), box([0.03, 0.12, 0.12], INK, [0, 1.4, 0.5]), cone(0.18, 0.4, '#c8402e', [0, 1.7, 0], [0, 0, 0], 4)], 1), barrier: batch([box([0.66, 0.1, 0.06], '#c8402e', [0, 0.5, 0.5]), box([0.2, 0.11, 0.07], W, [0, 0.5, 0.5])], 1), hole: batch([rock(0.62, W, [0, 0.36, 0]), ...[-1, 1].flatMap((k) => [tube(0.36, 0.36, 0.1, '#e8d8b8', [0, 0.34, k * 0.48], [Math.PI / 2, 0, 0], 16), tube(0.28, 0.28, 0.12, '#10131c', [0, 0.33, k * 0.48], [Math.PI / 2, 0, 0], 16), tube(0.36, 0.36, 0.1, '#e8d8b8', [k * 0.48, 0.34, 0], [0, 0, Math.PI / 2], 16), tube(0.28, 0.28, 0.12, '#10131c', [k * 0.48, 0.33, 0], [0, 0, Math.PI / 2], 16)])], 2),
      tree: batch([tube(0.06, 0.09, 0.4, '#7a5a3a', [0, 0.2, 0]), ball([0.32, 0.36, 0.32], W, [0, 0.62, 0]), ball(0.22, W, [0.18, 0.5, 0.1])], 90), fir: batch([tube(0.05, 0.07, 0.24, '#6a4a34', [0, 0.12, 0]), cone(0.34, 0.5, W, [0, 0.45, 0], [0, 0, 0], 8), cone(0.25, 0.42, W, [0, 0.72, 0], [0, 0, 0], 8), cone(0.14, 0.26, '#ffffff', [0, 0.95, 0], [0, 0, 0], 8)], 90), hay: batch([tube(0.3, 0.3, 0.5, '#f0c84a', [-0.18, 0.3, 0.1], [Math.PI / 2, 0, 0.3], 14), tube(0.25, 0.25, 0.44, '#e0b43a', [0.24, 0.25, -0.1], [Math.PI / 2, 0, 0.8], 14), tube(0.24, 0.24, 0.42, '#f4d45a', [0, 0.72, 0], [Math.PI / 2, 0, 0.5], 14)], 12), stone: batch([rock(0.42, W, [0, 0.26, 0]), rock(0.26, W, [0.3, 0.14, 0.24]), rock(0.2, W, [-0.32, 0.1, 0.2])], 12), snowcap: batch([rock(0.3, '#ffffff', [0, 0.5, 0])], 12), palm: batch([tube(0.05, 0.08, 1, '#a8784a', [0.04, 0.5, 0], [0, 0, -0.1]), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.34, 0.03, 0.1], '#4fae5a', [0.08 + Math.cos(i * 1.047) * 0.28, 1, Math.sin(i * 1.047) * 0.28], [0, -i * 1.047, -0.35]))], 40), block: batch([box([0.82, 1.5, 0.82], W, [0, 0.75, 0]), box([0.9, 0.08, 0.9], '#2a2f4a', [0, 1.52, 0]), ...[0.3, 0.7, 1.1].flatMap((y) => [-0.2, 0.2].flatMap((x) => [box([0.18, 0.2, 0.84], '#ffe08a', [x, y, 0]), box([0.84, 0.2, 0.18], '#ffe08a', [0, y, x])]))], 50), wheat: batch([0, 1, 2, 3, 4].map((i) => cone(0.05, 0.42, '#f0d060', [Math.cos(i * 1.257) * 0.13, 0.2, Math.sin(i * 1.257) * 0.13], [0, 0, 0], 4)), 60), cow: batch([ball([0.24, 0.22, 0.36], W, [0, 0.42, 0]), ball([0.12, 0.13, 0.12], '#3a3034', [0.14, 0.5, 0.05]), ball([0.15, 0.15, 0.18], W, [0, 0.56, 0.4]), ball([0.12, 0.08, 0.08], '#ffb0b0', [0, 0.5, 0.55]), ...[-1, 1].flatMap((k) => [box([0.08, 0.26, 0.08], '#3a3034', [k * 0.12, 0.13, 0.18]), box([0.08, 0.26, 0.08], '#3a3034', [k * 0.12, 0.13, -0.18])])], 6), house: batch([box([0.9, 0.7, 0.8], '#fff0d8', [0, 0.35, 0]), cone(0.8, 0.5, '#c8402e', [0, 0.94, 0], [0, Math.PI / 4, 0], 4), box([0.2, 0.36, 0.04], '#7a4a2a', [0, 0.18, 0.41]), box([0.14, 0.4, 0.14], '#a83424', [0.25, 1.05, 0])], 8), light: batch([tube(0.34, 0.5, 2, W, [0, 1, 0], [0, 0, 0], 12), tube(0.4, 0.44, 0.36, '#c8402e', [0, 0.7, 0], [0, 0, 0], 12), tube(0.36, 0.38, 0.32, '#c8402e', [0, 1.4, 0], [0, 0, 0], 12), tube(0.25, 0.25, 0.34, '#fff0a0', [0, 2.15, 0], [0, 0, 0], 10), cone(0.4, 0.34, '#c8402e', [0, 2.5, 0], [0, 0, 0], 12)], 1), boat: batch([ball([0.5, 0.2, 0.24], '#c8402e', [0, 0.05, 0]), tube(0.03, 0.03, 0.9, '#7a5030', [0, 0.6, 0]), cone(0.36, 0.7, W, [0.05, 0.65, 0], [0, 0, 0], 3)], 4), post: batch([box([0.1, 0.36, 0.1], W, [0, 0.18, 0]), box([0.94, 0.06, 0.05], W, [0.5, 0.26, 0])], 70), puff: batch([ball(0.26, W, [0, 0, 0], [0, 0, 0], 9)], 30, glow(0.85)), flake: batch([ball(0.045, W)], 70, glow()), hill: batch([ball([3.4, 2, 3], W)], 14), peak: batch([cone(3, 4.4, W, [0, 2, 0], [0, 0.4, 0], 6), cone(1.25, 1.84, '#ffffff', [0, 3.32, 0], [0, 0.4, 0], 6)], 12),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
