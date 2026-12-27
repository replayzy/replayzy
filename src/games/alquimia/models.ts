import { Group, MeshLambertMaterial } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#2a1a24';
export const LIQUIDS = ['#e0322e', '#2f7ae0', '#ffc21e', '#3fae4f', '#9a4ad8', '#ff7ab0', '#f4f4fa', '#5a4a4a'] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#5a3a4a', above: '#fff0dc', below: '#a8705a', sun: '#ffe8c0', ambient: 1.95, power: 1.8 },
  { sky: '#a8e0c0', above: '#ffffff', below: '#7ab88a', sun: '#fffbe0', ambient: 2, power: 1.9 },
  { sky: '#2c3470', above: '#dce0ff', below: '#5a5ab0', sun: '#ffeed0', ambient: 1.95, power: 1.7 },
  { sky: '#6a3a80', above: '#ffe8ff', below: '#a05ab0', sun: '#ffe0c8', ambient: 1.95, power: 1.8 },
];
export const ROOMS = [
  { name: 'El laboratorio', wall: ['#c88a6a', '#c08262'], wood: '#8a4e30', top: '#b87444' },
  { name: 'El invernadero', wall: ['#a4dcbc', '#98d4b0'], wood: '#4a8a5a', top: '#e8f0d8' },
  { name: 'El observatorio', wall: ['#3c4688', '#36407e'], wood: '#6a5ab8', top: '#a89ae8' },
  { name: 'La torre', wall: ['#8a5a9c', '#825294'], wood: '#4a2a58', top: '#e8b04a' },
] as const;

interface Look { fur: string; belly: string; extra: (p: Part[]) => void; bugged?: boolean }
const ears = (color: string, inner: string, r = 0.22, h = 0.46): Part[] => [-1, 1].flatMap((k) => [cone(r, h, color, [k * 0.42, 2.42, 0], [0, 0, -k * 0.25], 4), cone(r * 0.55, h * 0.6, inner, [k * 0.41, 2.38, 0.1], [0, 0, -k * 0.25], 4)]);
const LOOKS: Record<string, Look> = {
  sapo: { fur: '#7ac85a', belly: '#ffe9a0', bugged: true, extra: (p) => p.push(box([0.7, 0.045, 0.05], '#3a7a34', [0, 1.62, 0.76]), ...[-1, 1].map((k) => ball([0.13, 0.08, 0.05], '#ff9a8a', [k * 0.52, 1.66, 0.62])), ...[[-0.5, 1.1, 0.42], [0.6, 0.8, 0.4], [0.35, 2.05, 0.45]].map(([x, y, z]) => ball(0.08, '#5aa83e', [x!, y!, z!]))) },
  raton: { fur: '#b0a8b8', belly: '#f0e8f0', extra: (p) => p.push(...[-1, 1].flatMap((k) => [ball([0.38, 0.38, 0.12], '#b0a8b8', [k * 0.55, 2.35, -0.05]), ball([0.27, 0.27, 0.08], '#ff9ab0', [k * 0.55, 2.35, 0.05])]), ball(0.1, '#ff6a8a', [0, 1.72, 0.84]), ...[-0.06, 0.06].map((x) => box([0.1, 0.15, 0.05], W, [x, 1.5, 0.76]))) },
  gato: { fur: '#3a3440', belly: '#5a5264', extra: (p) => p.push(...ears('#3a3440', '#ff9ab0'), ball([0.09, 0.06, 0.05], '#ff9ab0', [0, 1.74, 0.8]), ...[-1, 1].flatMap((k) => [0, 1].map((i) => box([0.45, 0.02, 0.02], W, [k * 0.62, 1.66 - i * 0.1, 0.66], [0, 0, k * (0.1 - i * 0.2)])))) },
  buho: { fur: '#a8764a', belly: '#ffe8c0', extra: (p) => p.push(...ears('#7a4e2e', '#7a4e2e', 0.18, 0.4), ...[-1, 1].map((k) => ball([0.33, 0.35, 0.1], '#ffe8c0', [k * 0.29, 1.95, 0.6])), cone(0.13, 0.3, '#ff9a2a', [0, 1.72, 0.82], [2.5, 0, 0], 4), ...[-1, 1].map((k) => ball([0.14, 0.55, 0.38], '#7a4e2e', [k * 0.85, 0.95, 0], [0, 0, k * 0.18]))) },
  zorro: { fur: '#ff8a3a', belly: '#ffffff', extra: (p) => p.push(...ears('#ff8a3a', '#5a2a1a', 0.24, 0.54), ball([0.36, 0.25, 0.3], W, [0, 1.62, 0.58]), ball(0.09, INK, [0, 1.72, 0.88]), ball([0.3, 0.6, 0.3], '#ff8a3a', [0.85, 0.7, -0.4], [0, 0, -0.5]), ball([0.21, 0.26, 0.21], W, [1.1, 1.14, -0.4])) },
  dragon: { fur: '#e8505a', belly: '#ffd88a', extra: (p) => p.push(...[-1, 1].flatMap((k) => [cone(0.12, 0.5, '#ffc82e', [k * 0.36, 2.5, -0.05], [0, 0, -k * 0.35], 6), box([0.75, 0.5, 0.06], '#ffb04a', [k * 1, 1.35, -0.4], [0, 0, k * 0.5]), ball(0.05, INK, [k * 0.1, 1.74, 0.86])]), ball([0.34, 0.22, 0.28], '#f0707a', [0, 1.68, 0.6]), ...[0, 1, 2].map((i) => cone(0.13, 0.28, '#ffc82e', [0, 2.52 - i * 0.5, -0.4 - i * 0.12], [-0.5, 0, 0], 4))) },
  fantasma: { fur: '#eaf4ff', belly: '#ffffff', extra: (p) => p.push(ball([0.12, 0.16, 0.05], '#3a4468', [0, 1.6, 0.78]), ...[-1, 1].map((k) => ball([0.13, 0.08, 0.05], '#ffb0d0', [k * 0.5, 1.7, 0.62])), ...[0, 1, 2, 3, 4].map((i) => ball(0.24, '#eaf4ff', [(i - 2) * 0.33, 0.2, 0.32]))) },
  gorgola: { fur: '#ffc82e', belly: '#fff0a0', extra: (p) => p.push(...ears('#ffc82e', '#fff0a0'), ...[-1, 1].map((k) => box([0.9, 0.7, 0.07], '#f0a81e', [k * 1.05, 1.4, -0.4], [0, 0, k * 0.6])), ball([0.24, 0.14, 0.14], '#ffe06a', [0, 1.66, 0.76]), ...[-1, 1].map((k) => cone(0.05, 0.16, W, [k * 0.13, 1.5, 0.78], [Math.PI, 0, 0], 4)), tube(0.4, 0.44, 0.22, '#e8404a', [0, 2.52, 0], [0, 0, 0], 8)) },
};
/** Prueba cada receta: se tiñe y le sale algo. */
export class Helper {
  readonly group = new Group();
  readonly lids: Group;
  constructor(id: string) {
    const { fur, belly, extra, bugged } = LOOKS[id] ?? LOOKS.sapo!;
    const eye = bugged ? 2.32 : 1.95;
    const p: Part[] = [ball([0.85, 0.82, 0.72], fur, [0, 0.8, 0]), ball([0.58, 0.6, 0.3], belly, [0, 0.78, 0.5]), ball([0.8, 0.68, 0.7], fur, [0, 1.84, 0.05]), ...[-1, 1].flatMap((k) => [ball([0.24, 0.13, 0.34], fur, [k * 0.45, 0.12, 0.42]), ball([0.16, 0.36, 0.17], fur, [k * 0.68, 0.98, 0.4], [-0.6, 0, k * 0.3]), ...(bugged ? [ball(0.31, fur, [k * 0.38, 2.28, 0.18])] : []), ball([0.23, 0.25, 0.12], W, [k * (bugged ? 0.38 : 0.29), eye, bugged ? 0.42 : 0.66]), ball([0.12, 0.15, 0.07], INK, [k * (bugged ? 0.37 : 0.27), eye, bugged ? 0.52 : 0.75]), ball(0.045, W, [k * (bugged ? 0.37 : 0.27) + 0.05, eye + 0.06, bugged ? 0.59 : 0.82])])];
    extra(p);
    this.lids = new Group();
    this.lids.add(model(fuse([-1, 1].map((k) => ball([0.25, 0.27, 0.13], fur, [k * (bugged ? 0.38 : 0.29), eye, bugged ? 0.48 : 0.7])))));
    this.group.add(model(fuse(p)), this.lids);
  }
}

export class Lab extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 50, far: 130, sun: [-7, 11, 15], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const glass = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.36, depthWrite: false });
    this.bits = {
      block: batch([box([1, 1, 1], W)], 90), plank: batch([box([1, 0.3, 2.2], W), box([1, 0.1, 2.26], '#fff3d8', [0, 0.12, 0])], 6), bracket: batch([box([0.24, 0.9, 1.6], W, [0, -0.55, -0.2]), ball(0.2, W, [0, -1, 0.45])], 12),
      base: batch([ball([0.6, 0.36, 0.6], W, [0, 0, 0], [0, 0, 0], 18)], 14), layer: batch([tube(0.6, 0.6, 0.72, W, [0, 0, 0], [0, 0, 0], 20)], 60), skin: batch([tube(0.6, 0.6, 0.05, W, [0, 0, 0], [0, 0, 0], 20)], 60, glow(0.4)), bubble: batch([ball(0.07, W, [0, 0, 0], [0, 0, 0], 6)], 70, glow(0.7)),
      glass: batch([tube(0.68, 0.68, 3.1, '#e8fbff', [0, 1.75, 0], [0, 0, 0], 22), ball([0.68, 0.42, 0.68], '#e8fbff', [0, 0.22, 0], [0, 0, 0], 20), tube(0.4, 0.68, 0.34, '#e8fbff', [0, 3.46, 0], [0, 0, 0], 20), tube(0.4, 0.4, 0.4, '#e8fbff', [0, 3.8, 0], [0, 0, 0], 20)], 14, { material: glass, shadow: false }), rim: batch([tube(0.5, 0.5, 0.13, W, [0, 4.02, 0], [0, 0, 0], 20), tube(0.71, 0.71, 0.06, W, [0, 3.3, 0], [0, 0, 0], 22)], 14), shine: batch([box([0.09, 2.2, 0.03], W, [-0.36, 1.85, 0.6]), box([0.09, 0.3, 0.03], W, [-0.36, 0.5, 0.6])], 14, glow(0.75)), foot: batch([tube(0.5, 0.72, 0.16, W, [0, -0.12, 0], [0, 0, 0], 20)], 14),
      cork: batch([tube(0.44, 0.36, 0.5, '#d89a5a', [0, 4.2, 0], [0, 0, 0], 14), ball([0.2, 0.2, 0.08], '#c8302a', [0, 4.2, 0.42])], 14), chain: batch([...[-1, 1].flatMap((k) => Array.from({ length: 6 }, (_, i) => ball([0.17, 0.1, 0.07], '#b8a078', [(i - 2.5) * 0.24, 1.8 + k * (i - 2.5) * 0.3, 0.72], [0, 0, k * 0.9]))), box([0.72, 0.62, 0.24], '#e8b04a', [0, 1.8, 0.84]), tube(0.22, 0.22, 0.12, '#c88a2a', [0, 2.2, 0.82], [Math.PI / 2, 0, 0], 12)], 4), stream: batch([tube(0.11, 0.11, 1, W, [0, 0, 0], [0, 0, 0], 10)], 2), halo: batch([tube(0.95, 0.95, 0.06, W, [0, -0.02, 0], [0, 0, 0], 26)], 3, glow(0.8)), arrow: batch([cone(0.42, 0.75, W, [0, 0, 0], [Math.PI, 0, 0], 4)], 2, glow()),
      cauldron: batch([ball([1.5, 1.2, 1.3], '#3a3448', [0, 1.15, 0], [0, 0, 0], 20), tube(1.35, 1.2, 0.3, '#544c66', [0, 2.1, 0], [0, 0, 0], 22), ...[-0.9, 0.9].map((x) => cone(0.2, 0.6, '#3a3448', [x, 0.2, 0.3], [Math.PI, 0, 0], 6))], 1), brew: batch([tube(1.2, 1.2, 0.1, W, [0, 2.24, 0], [0, 0, 0], 22), ball([0.4, 0.2, 0.3], W, [-0.4, 2.3, 0.3]), ball([0.28, 0.16, 0.22], W, [0.5, 2.28, 0.4])], 1, glow()), stool: batch([ball([1.1, 0.34, 0.9], '#c8302a', [0, -0.2, 0]), ...[-1, 1].map((k) => ball(0.12, '#ffc82e', [k * 1.02, -0.2, 0.2]))], 1), book: batch([box([0.34, 1.5, 1], W, [0, 0.75, 0]), box([0.36, 0.14, 1.02], '#ffe08a', [0, 1.2, 0]), box([0.36, 0.08, 1.02], '#ffe08a', [0, 0.35, 0])], 60), jar: batch([tube(0.42, 0.42, 0.95, W, [0, 0.5, 0], [0, 0, 0], 14), tube(0.36, 0.36, 0.2, '#d89a5a', [0, 1.05, 0], [0, 0, 0], 12), box([0.46, 0.36, 0.04], '#fff6e0', [0, 0.5, 0.42])], 16), plant: batch([tube(0.5, 0.36, 0.7, '#c86a3a', [0, 0.35, 0], [0, 0, 0], 14), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.16, 0.6, 0.09], i % 2 ? '#4aa85a' : '#6ac86a', [Math.sin(i * 1.05) * 0.32, 1.05, Math.cos(i * 1.05) * 0.22], [Math.cos(i * 1.05) * 0.4, 0, -Math.sin(i * 1.05) * 0.6]))], 12), candle: batch([tube(0.16, 0.18, 0.8, '#fff3d8', [0, 0.4, 0], [0, 0, 0], 10), tube(0.34, 0.34, 0.08, '#e8b04a', [0, 0.02, 0], [0, 0, 0], 14)], 8), flame: batch([ball([0.1, 0.2, 0.1], '#ffc82e', [0, 1, 0]), ball([0.05, 0.11, 0.06], W, [0, 0.96, 0.06])], 8, glow()), window: batch([tube(1.9, 1.9, 0.3, W, [0, 1, 0], [Math.PI / 2, 0, 0], 26), box([3.8, 3, 0.3], W, [0, -0.5, 0])], 3), pane: batch([tube(1.6, 1.6, 0.34, W, [0, 1, 0], [Math.PI / 2, 0, 0], 26), box([3.2, 2.7, 0.34], W, [0, -0.35, 0])], 3, glow()), bar: batch([box([0.14, 4.4, 0.42], W, [0, 0.3, 0]), box([3.4, 0.14, 0.42], W, [0, 0.4, 0])], 3), moon: batch([ball([0.5, 0.5, 0.05], '#fff6c8', [0.5, 1.3, 0.2]), ...[[-0.8, 1.6], [-0.3, 0.2], [0.9, 0.1], [-1, -0.9]].map(([x, y]) => ball(0.06, W, [x!, y!, 0.2]))], 3, glow()),
      crown: batch([tube(0.5, 0.44, 0.24, '#ffc82e'), ...[0, 1, 2, 3, 4, 5].map((i) => cone(0.13, 0.32, '#ffe06a', [Math.cos(i * 1.05) * 0.42, 0.25, Math.sin(i * 1.05) * 0.42], [0, 0, 0], 4))], 1), wings: batch([-1, 1].flatMap((k) => [ball([0.75, 0.42, 0.06], W, [k * 1.15, 0.2, 0], [0, 0, k * 0.5]), ball([0.5, 0.3, 0.06], '#ffd0e8', [k * 1, -0.35, 0.02], [0, 0, -k * 0.3])]), 1), flower: batch([tube(0.05, 0.05, 0.6, '#3f9a4f', [0, 0, 0], [0, 0, 0], 6), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.2, 0.2, 0.08], '#ff7ab8', [Math.cos(i * 1.05) * 0.24, 0.5 + Math.sin(i * 1.05) * 0.24, 0.02])), ball(0.16, '#ffc82e', [0, 0.5, 0.08])], 1), beard: batch([...[-0.36, -0.18, 0, 0.18, 0.36].map((x) => ball([0.17, 0.55 - Math.abs(x) * 0.6, 0.14], W, [x, -0.25, 0])), ...[-1, 1].map((k) => ball([0.27, 0.1, 0.1], W, [k * 0.2, 0.12, 0.1], [0, 0, -k * 0.3]))], 1), prop: batch([tube(0.06, 0.06, 0.5, INK, [0, 0, 0], [0, 0, 0], 6), ball([0.42, 0.2, 0.42], '#2f7ae0', [0, -0.26, 0]), box([1.7, 0.06, 0.22], '#ffc82e', [0, 0.27, 0]), box([0.22, 0.06, 1.7], '#e0322e', [0, 0.27, 0])], 1), bunny: batch([-1, 1].flatMap((k) => [ball([0.18, 0.7, 0.12], W, [k * 0.3, 0.5, 0], [0, 0, -k * 0.12]), ball([0.1, 0.5, 0.08], '#ff9ab8', [k * 0.3, 0.5, 0.07], [0, 0, -k * 0.12])]), 1),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
