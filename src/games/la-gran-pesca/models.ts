import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Species } from './sea';

const INK = '#13263d';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#ffe0b0', above: '#ffffff', below: '#6fc8d8', sun: '#fff0c8', ambient: 1.9, power: 2 },
  { sky: '#2fa8c8', above: '#d0fbff', below: '#3f8fa8', sun: '#fff3d0', ambient: 1.9, power: 1.9 },
  { sky: '#1f6fa8', above: '#b0e0ff', below: '#3a5f9a', sun: '#d8f0ff', ambient: 1.85, power: 1.7 },
  { sky: '#1a3a7a', above: '#98b0ff', below: '#4a3f9a', sun: '#c8c8ff', ambient: 1.9, power: 1.6 },
  { sky: '#131a48', above: '#a890ff', below: '#2f5a8a', sun: '#d8b8ff', ambient: 1.95, power: 1.5 },
];
export const WALLS = [
  { rock: '#d8b478', plant: ['#ff6f7a', '#ffb02e', '#3fc88a'] }, { rock: '#5a8a9a', plant: ['#ff7ab8', '#ffc84a', '#5ad8a8'] },
  { rock: '#4a6f9a', plant: ['#8f7bff', '#3fc8b8', '#ff8a5a'] }, { rock: '#3f4a8a', plant: ['#5affd8', '#ff7ad0', '#a89aff'] }, { rock: '#372f6f', plant: ['#7affb0', '#ffd23f', '#ff6ab0'] },
] as const;

const eye = (x: number, y: number, z: number, r = 0.1): Part[] => [ball(r, W, [x, y, z]), ball(r * 0.55, INK, [x + r * 0.35, y, z + r * 0.7])];
const tail = (color: string, x: number, s = 1): Part[] => [ball([0.3 * s, 0.13 * s, 0.06], color, [x, 0.15 * s, 0], [0, 0, -0.6], 7), ball([0.3 * s, 0.13 * s, 0.06], color, [x, -0.15 * s, 0], [0, 0, 0.6], 7)];
/** Todos miran a +x. */
const BODIES: Record<Species, () => Part[]> = {
  sardina: () => [ball([0.62, 0.24, 0.18], '#9fd0e8', [0, 0, 0], [0, 0, 0], 9), ball([0.5, 0.12, 0.17], W, [0.03, -0.1, 0.03]), ball([0.52, 0.08, 0.17], '#3f7fb0', [0, 0.14, 0.02]), ...tail('#5a9ac8', -0.72), ...eye(0.38, 0.05, 0.13, 0.08)],
  bota: () => [tube(0.25, 0.28, 0.75, '#8a5a38', [-0.15, 0.2, 0], [0, 0, 0], 9), ball([0.48, 0.23, 0.27], '#8a5a38', [0.1, -0.24, 0]), box([0.95, 0.1, 0.5], INK, [0.08, -0.42, 0]), tube(0.29, 0.29, 0.12, '#b8804f', [-0.15, 0.58, 0], [0, 0, 0], 9)],
  payaso: () => [ball([0.58, 0.34, 0.22], '#ff7a2e', [0, 0, 0], [0, 0, 0], 10), ball([0.09, 0.33, 0.235], W, [0.14, 0, 0]), ball([0.08, 0.27, 0.21], W, [-0.24, 0, 0]), ball([0.26, 0.13, 0.05], '#ff9a4a', [-0.02, 0.36, 0]), ...tail('#ff7a2e', -0.68, 0.9), ...eye(0.38, 0.08, 0.16, 0.09)],
  dorada: () => [ball([0.72, 0.42, 0.22], '#ffc23f', [0, 0, 0], [0, 0, 0], 10), ball([0.6, 0.24, 0.215], '#ffe6a0', [0.04, -0.15, 0.02]), cone(0.28, 0.5, '#f28a2e', [-0.1, 0.44, 0], [0, 0, 0.5], 4), ...tail('#f28a2e', -0.84, 1.2), ...eye(0.44, 0.1, 0.17, 0.11), ball([0.07, 0.05, 0.12], '#d9602a', [0.7, -0.04, 0])],
  tortuga: () => [ball([0.72, 0.38, 0.5], '#4f9a4a', [0, 0.08, 0], [0, 0, 0], 8), ball([0.66, 0.14, 0.46], '#ffe6a8', [0, -0.12, 0]), ...[-0.3, 0.05, 0.36].map((x) => ball([0.15, 0.13, 0.08], '#7fc85a', [x, 0.22, 0.38])), ball([0.26, 0.21, 0.2], '#8fd06a', [0.86, 0.1, 0]), ...eye(0.95, 0.16, 0.15, 0.07), ball([0.42, 0.07, 0.16], '#8fd06a', [0.25, -0.22, 0.4], [0.3, 0, -0.7]), ball([0.26, 0.06, 0.13], '#8fd06a', [-0.6, -0.16, 0.3], [0.3, 0, 0.6])],
  globo: () => [ball([0.58, 0.54, 0.46], '#e8c84a', [0, 0, 0], [0, 0, 0], 11), ball([0.5, 0.38, 0.42], '#fff6d8', [0.05, -0.17, 0.02]), ...Array.from({ length: 12 }, (_, i) => cone(0.055, 0.22, '#c08a2a', [Math.cos(i * 0.52) * 0.58, Math.sin(i * 0.52) * 0.55, 0], [0, 0, i * 0.52 - Math.PI / 2], 4)), ...eye(0.32, 0.18, 0.36, 0.14), ball([0.08, 0.08, 0.1], '#ff7a6a', [0.58, -0.03, 0.05]), ...tail('#e8a02a', -0.72, 0.8)],
  cofre: () => [box([1, 0.5, 0.66], '#a8643a', [0, -0.1, 0]), tube(0.33, 0.33, 1, '#b8743f', [0, 0.15, 0], [0, 0, Math.PI / 2], 10), box([0.1, 0.56, 0.72], '#ffd23f', [-0.34, -0.08, 0]), box([0.1, 0.56, 0.72], '#ffd23f', [0.34, -0.08, 0]), box([0.2, 0.24, 0.1], '#ffd23f', [0, 0.08, 0.36])],
  espada: () => [ball([0.85, 0.27, 0.2], '#4f7fc0', [0, 0, 0], [0, 0, 0], 10), ball([0.7, 0.14, 0.19], '#e8f4ff', [0.05, -0.12, 0.02]), cone(0.07, 0.95, '#c8d8e8', [1.2, 0.04, 0], [0, 0, -Math.PI / 2], 5), cone(0.3, 0.6, '#2f5a9a', [0.15, 0.36, 0], [0, 0, 0.6], 4), ...tail('#2f5a9a', -1, 1.4), ...eye(0.58, 0.06, 0.14, 0.08)],
  tiburon: () => [ball([1, 0.36, 0.32], '#7f96b0', [0, 0, 0], [0, 0, 0], 11), ball([0.84, 0.22, 0.3], W, [0.08, -0.13, 0.02]), cone(0.22, 0.52, '#6a829c', [-0.02, 0.48, 0], [0, 0, 0.35], 4), cone(0.16, 0.62, '#6a829c', [-1.06, 0.24, 0], [0, 0, 0.8], 4), cone(0.12, 0.42, '#6a829c', [-1.04, -0.18, 0], [0, 0, 2.3], 4), ...eye(0.62, 0.1, 0.23, 0.07), box([0.32, 0.05, 0.2], INK, [0.66, -0.12, 0.18], [0, 0.3, 0.1]), ball([0.28, 0.05, 0.14], '#6a829c', [0.15, -0.2, 0.3], [0.5, 0, -0.5])],
  farol: () => [ball([0.6, 0.48, 0.36], '#4a3f8a', [0, 0, 0], [0, 0, 0], 10), box([0.4, 0.3, 0.5], INK, [0.42, -0.12, 0]), ...[0.26, 0.4, 0.54].flatMap((x) => [cone(0.05, 0.16, W, [x, 0, 0.27], [Math.PI, 0, 0], 4), cone(0.05, 0.16, W, [x, -0.24, 0.27], [0, 0, 0], 4)]), ...eye(0.18, 0.24, 0.28, 0.11), box([0.05, 0.42, 0.05], '#6a5fb8', [0.32, 0.56, 0], [0, 0, -0.4]), ball(0.13, '#aaffd0', [0.5, 0.76, 0]), ...tail('#6a5fb8', -0.74)],
  calamar: () => [ball([0.72, 0.34, 0.32], '#ff6a8a', [0.35, 0, 0], [0, 0, 0], 10), cone(0.42, 0.42, '#ff4a70', [1.05, 0, 0], [0, 0, -Math.PI / 2], 4), ...eye(-0.05, 0.08, 0.28, 0.13), ...[-0.2, -0.07, 0.07, 0.2].map((y, i) => ball([0.48, 0.055, 0.06], '#ff8aa4', [-0.68 - (i % 2) * 0.1, y * 1.3, 0], [0, 0, y * 1.2]))],
  leviatan: () => [ball([0.95, 0.4, 0.38], '#2fa88a', [0, 0, 0], [0, 0, 0], 10), ball([0.8, 0.24, 0.35], '#c8f0b0', [0.05, -0.16, 0.02]), ball([0.42, 0.3, 0.3], '#2fa88a', [0.85, 0.12, 0]), ...eye(0.98, 0.24, 0.23, 0.09), ...[-0.6, -0.25, 0.1, 0.45].map((x) => cone(0.12, 0.34, '#ffd23f', [x, 0.46, 0], [0, 0, 0.3], 4)), cone(0.07, 0.34, '#ffd23f', [0.85, 0.48, 0.12], [0, 0, 0.5], 5), box([0.36, 0.05, 0.4], INK, [1.02, -0.02, 0.05]), ball([0.5, 0.18, 0.16], '#2fa88a', [-1.05, 0.12, 0], [0, 0, -0.5]), ...tail('#ffd23f', -1.42, 1.2)],
};

const ANGLERS: Record<string, { body: string; head: string; extra: (p: Part[]) => void }> = {
  abuelo: { body: '#ffc21f', head: '#ffd0a8', extra: (p) => p.push(ball([0.36, 0.3, 0.2], W, [0.05, 0.82, 0.14]), tube(0.44, 0.44, 0.06, '#ffb000', [0, 1.28, 0], [0, 0, 0], 14), ball([0.33, 0.24, 0.33], '#ffc21f', [0, 1.32, 0])) },
  gato: { body: '#3f7fc0', head: '#ff9a4a', extra: (p) => p.push(...[-1, 1].map((k) => cone(0.14, 0.3, '#ff9a4a', [k * 0.2, 1.42, 0], [0, 0, -k * 0.2], 4)), ball([0.16, 0.11, 0.1], W, [0.08, 0.98, 0.3])) },
  pirata: { body: '#2a2f45', head: '#e0a880', extra: (p) => p.push(ball([0.5, 0.2, 0.36], '#1a1f30', [0, 1.36, 0]), ball(0.09, W, [0.05, 1.4, 0.32]), box([0.15, 0.13, 0.05], INK, [-0.1, 1.12, 0.32]), ball([0.3, 0.2, 0.18], '#5a2a1a', [0.05, 0.85, 0.16])) },
  oso: { body: '#e8392f', head: '#8a5a38', extra: (p) => p.push(...[-1, 1].map((k) => ball(0.13, '#8a5a38', [k * 0.26, 1.36, 0])), ball([0.17, 0.13, 0.13], '#ffd9a8', [0.06, 0.98, 0.3]), ball([0.06, 0.05, 0.05], INK, [0.07, 1.03, 0.42])) },
  pinguino: { body: '#1f2738', head: '#1f2738', extra: (p) => p.push(ball([0.26, 0.22, 0.12], W, [0.04, 1.04, 0.24]), cone(0.08, 0.26, '#ff9a1f', [0.08, 1, 0.42], [Math.PI / 2, 0, 0], 5), ball([0.24, 0.34, 0.12], W, [0.04, 0.42, 0.28]), box([0.24, 0.12, 0.08], '#e8392f', [0.04, 0.72, 0.36])) },
  pulpo: { body: '#c04a9a', head: '#c04a9a', extra: (p) => p.push(ball([0.4, 0.44, 0.38], '#c04a9a', [0, 1.25, 0]), ...[-0.4, 0.4].map((x) => ball([0.3, 0.1, 0.12], '#ffc0e0', [x, 0.12, 0.2], [0, 0, x]))) },
  robot: { body: '#8a98a8', head: '#a8b4c0', extra: (p) => p.push(box([0.6, 0.46, 0.5], '#a8b4c0', [0, 1.1, 0]), box([0.05, 0.3, 0.05], '#5a6878', [0, 1.45, 0]), ball(0.08, '#4affc8', [0, 1.62, 0]), box([0.4, 0.16, 0.05], INK, [0.03, 1.12, 0.26])) },
  rey: { body: '#2fb8a0', head: '#8fe0c0', extra: (p) => p.push(ball([0.34, 0.36, 0.18], W, [0.04, 0.78, 0.15]), tube(0.32, 0.29, 0.18, '#ffd23f', [0, 1.4, 0], [0, 0, 0], 8), ...[0, 1, 2, 3, 4].map((i) => cone(0.07, 0.2, '#ffd23f', [Math.cos(i * 1.257) * 0.28, 1.56, Math.sin(i * 1.257) * 0.28], [0, 0, 0], 4))) },
};

export class Boat {
  readonly group = new Group();
  constructor(id: string) {
    const look = ANGLERS[id] ?? ANGLERS.abuelo!;
    const p: Part[] = [ball([2.3, 0.72, 0.95], '#c93a2b', [0, 0.05, 0], [0, 0, 0], 10), box([4, 0.16, 1.7], '#f6e6c4', [0, 0.52, 0]), box([3.7, 0.1, 1.4], '#8a5a38', [0, 0.6, 0]), box([1.1, 1, 1], '#f6e6c4', [-1.2, 1.1, -0.1]), box([1.3, 0.16, 1.2], '#c93a2b', [-1.2, 1.66, -0.1]), box([0.5, 0.4, 0.1], '#7fd0e8', [-1.2, 1.2, 0.42]), tube(0.08, 0.08, 1, '#8a5a38', [-1.5, 2.2, -0.1]), box([0.5, 0.3, 0.04], '#ffc23f', [-1.22, 2.5, -0.1]), tube(0.22, 0.22, 0.12, W, [-0.3, 0.3, 0.92], [Math.PI / 2, 0, 0], 12)];
    this.group.add(model(fuse(p)));
    const man: Part[] = [ball([0.38, 0.5, 0.34], look.body, [0, 0.4, 0]), ball(0.35, look.head, [0, 1.06, 0]), ball(0.05, INK, [-0.07, 1.12, 0.33]), ball(0.05, INK, [0.17, 1.12, 0.31]), ball([0.32, 0.1, 0.1], look.body, [0.34, 0.52, 0.2], [0, 0, 0.3])];
    look.extra(man);
    man.push(tube(0.035, 0.06, 2.3, '#7a4526', [1.3, 1.25, 0.2], [0, 0, -1], 6), tube(0.14, 0.14, 0.14, '#33415a', [0.62, 0.72, 0.28], [Math.PI / 2, 0, 0], 10));
    const angler = model(fuse(man));
    angler.position.set(0.55, 0.62, 0.05);
    this.group.add(angler);
  }
}

export class Ocean extends World {
  readonly bits;
  readonly fish;
  constructor() {
    super({ mood: MOODS[0]!, near: 26, far: 60, sun: [-5, 14, 16], shadow: 16 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.fish = Object.fromEntries(Object.entries(BODIES).map(([kind, make]) => [kind, batch(make(), kind === 'leviatan' || kind === 'cofre' ? 8 : 40)])) as Record<Species, Batch>;
    this.bits = {
      surface: batch([box([90, 0.05, 40], W, [0, -0.05, -5])], 1, glow(0.42)), wave: batch([ball([1.5, 0.22, 0.4], W)], 60, glow(0.75)), deep: batch([box([90, 70, 0.4], W)], 1, glow()),
      rock: batch([rock([2, 1.8, 2], W)], 90), back: batch([rock([4, 3.4, 2], W)], 40), coral: batch([tube(0.14, 0.2, 0.8, W, [0, 0.4, 0]), tube(0.1, 0.13, 0.6, W, [0.26, 0.75, 0], [0, 0, -0.7]), tube(0.1, 0.13, 0.6, W, [-0.26, 0.65, 0.1], [0, 0, 0.7]), ball(0.17, W, [0.48, 0.98, 0]), ball(0.17, W, [-0.48, 0.88, 0.1]), ball(0.2, W, [0, 0.86, 0])], 40), tuft: batch(Array.from({ length: 5 }, (_, i) => ball([0.1, 0.55, 0.1], W, [Math.cos(i * 1.26) * 0.26, 0.4, Math.sin(i * 1.26) * 0.26], [Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5], 6)), 40),
      line: batch([tube(0.028, 0.028, 1, W, [0, 0, 0], [0, 0, 0], 5)], 4, glow()), hook: batch([tube(0.055, 0.055, 0.5, '#d8e4ee', [0, 0.25, 0]), ...Array.from({ length: 8 }, (_, i) => ball(0.065, '#d8e4ee', [0.2 - Math.cos(i * 0.45) * 0.2, -Math.sin(i * 0.45) * 0.24, 0])), cone(0.09, 0.2, '#d8e4ee', [0.4, 0.06, 0], [0, 0, 0.2], 4), ball([0.16, 0.2, 0.16], '#ff4a3a', [0, 0.58, 0]), ball([0.165, 0.08, 0.165], W, [0, 0.58, 0])], 1),
      bubble: batch([ball(1, W, [0, 0, 0], [0, 0, 0], 12)], 60, glow(0.35)), ray: batch([box([1.4, 40, 0.1], W)], 8, glow(0.1)), cloud: batch([ball([1.6, 0.6, 0.7], W), ball([0.9, 0.7, 0.6], W, [-0.8, 0.3, 0]), ball([1, 0.8, 0.6], W, [0.5, 0.4, 0])], 9, glow(0.95)), isle: batch([ball([4, 1, 2], '#f0d8a0', [0, 0, 0], [0, 0, 0], 9), rock([1.5, 1.4, 1.2], '#6fb85a', [-1, 0.9, 0]), tube(0.14, 0.2, 2.6, '#a8733a', [1, 1.8, 0], [0, 0, -0.2]), ...[0, 1, 2, 3, 4].map((i) => ball([0.9, 0.09, 0.26], '#4fa84a', [1.3 + Math.cos(i * 1.257) * 0.7, 3.05, Math.sin(i * 1.257) * 0.7], [0, -i * 1.257, -0.25], 6))], 3), light: batch([tube(0.5, 0.8, 4.4, W, [0, 2.2, 0], [0, 0, 0], 12), tube(0.6, 0.66, 0.9, '#e8392f', [0, 1.4, 0], [0, 0, 0], 12), tube(0.52, 0.58, 0.8, '#e8392f', [0, 3.2, 0], [0, 0, 0], 12), tube(0.4, 0.4, 0.6, '#ffe07a', [0, 4.7, 0]), cone(0.6, 0.6, '#e8392f', [0, 5.3, 0], [0, 0, 0], 12), rock([1.8, 0.8, 1.4], '#8a94a8')], 1),
      gold: batch([ball([0.95, 0.62, 0.3], W, [0, 0, -0.1], [0, 0, 0], 10)], 14, glow(0.4)), sun: batch([tube(1, 1, 0.1, W, [0, 0, 0], [Math.PI / 2, 0, 0], 40)], 2, { material: Object.assign(bright(), { fog: false }), shadow: false }), gull: batch([ball([0.24, 0.13, 0.13], W), box([0.7, 0.05, 0.2], W, [0.4, 0.12, 0], [0, 0, 0.4]), box([0.7, 0.05, 0.2], W, [-0.4, 0.12, 0], [0, 0, -0.4]), cone(0.05, 0.14, '#ff9a1f', [0, 0, 0.18], [Math.PI / 2, 0, 0], 4)], 5), mark: batch([box([1.6, 0.06, 0.06], W)], 10, glow(0.6)),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...Object.values(this.fish)]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...Object.values(this.fish)]) b.flush(); }
}
