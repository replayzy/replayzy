import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#27336b';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#fdf6e4', above: '#ffffff', below: '#f0dcc0', sun: '#fffaf0', ambient: 2, power: 1.9 },
  { sky: '#3a7a62', above: '#e8fff4', below: '#3a8a6a', sun: '#fffbe8', ambient: 1.9, power: 1.9 },
  { sky: '#ff9a78', above: '#fff4e8', below: '#ff8a70', sun: '#fff4e0', ambient: 1.9, power: 1.9 },
  { sky: '#2c2e78', above: '#d8dcff', below: '#4a48b0', sun: '#f4ecff', ambient: 1.9, power: 1.9 },
];
export const PAGES_LOOK = [
  { name: 'Cuaderno de cuadros', paper: '#fdf6e4', line: '#bcd8ee', side: '#f0798b', cloud: '#d4eafb', doodle: '#a9b6d8' },
  { name: 'La pizarra', paper: '#3a7a62', line: '#4c8c74', side: '#c88a4a', cloud: '#eefaf4', doodle: '#8ac8ae' },
  { name: 'Cartulina', paper: '#ff9a78', line: '#ffab8c', side: '#ffe27a', cloud: '#fff0d8', doodle: '#ffc8a8' },
  { name: 'Libreta de estrellas', paper: '#2c2e78', line: '#3c3e90', side: '#c88aff', cloud: '#c8ccff', doodle: '#7a7cd8' },
] as const;

const eyes = (y = 0.05, z = 0.42, gap = 0.17): Part[] => [-1, 1].flatMap((k) => [ball([0.15, 0.17, 0.08], W, [k * gap, y, z]), ball([0.075, 0.09, 0.05], INK, [k * gap, y, z + 0.06])]);
interface Look { base: string; limb: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  botarin: { base: '#ff9cc8', limb: '#27336b', extra: (p) => p.push(...eyes(), ball([0.1, 0.06, 0.05], '#c83a78', [0, -0.18, 0.46]), ...[-1, 1].map((k) => ball([0.08, 0.05, 0.04], '#ff6aa8', [k * 0.33, -0.1, 0.36])), tube(0.03, 0.03, 0.26, INK, [0.03, 0.6, 0], [0, 0, -0.3], 6), ball(0.1, '#ffd23e', [0.08, 0.75, 0])) },
  rana: { base: '#6ac85a', limb: '#4aa83e', extra: (p) => p.push(...[-1, 1].flatMap((k) => [ball(0.2, '#6ac85a', [k * 0.22, 0.42, 0.14]), ball([0.14, 0.15, 0.08], W, [k * 0.22, 0.44, 0.29]), ball([0.07, 0.09, 0.05], INK, [k * 0.22, 0.44, 0.35])]), ball([0.3, 0.2, 0.1], '#ffe27a', [0, -0.26, 0.38]), box([0.36, 0.035, 0.04], '#2a6a2a', [0, 0, 0.5])) },
  pollo: { base: '#ffd23e', limb: '#ff8a3a', extra: (p) => p.push(...eyes(0.1), cone(0.12, 0.24, '#ff8a3a', [0, -0.03, 0.58], [Math.PI / 2, 0, 0], 4), ...[-1, 0, 1].map((k) => ball([0.06, 0.17, 0.06], '#ff5a4a', [k * 0.1, 0.55 - Math.abs(k) * 0.05, 0], [0, 0, -k * 0.4])), ...[-1, 1].map((k) => ball([0.09, 0.22, 0.24], '#ffe27a', [k * 0.5, -0.05, 0], [0, 0, k * 0.5]))) },
  buho: { base: '#8a6ac8', limb: '#ff9a3a', extra: (p) => p.push(...[-1, 1].flatMap((k) => [ball([0.21, 0.22, 0.08], '#ffe8c0', [k * 0.18, 0.08, 0.38]), ball([0.11, 0.12, 0.05], INK, [k * 0.18, 0.08, 0.46]), ball(0.035, W, [k * 0.18 + 0.03, 0.13, 0.51]), cone(0.11, 0.26, '#6a4aa8', [k * 0.28, 0.52, 0], [0, 0, -k * 0.35], 4)]), cone(0.07, 0.17, '#ff9a3a', [0, -0.08, 0.5], [2.6, 0, 0], 4), ball([0.28, 0.2, 0.08], '#ffe8c0', [0, -0.28, 0.36])) },
  basket: { base: '#ff8a3a', limb: '#27336b', extra: (p) => p.push(...eyes(), box([0.04, 1.02, 0.04], INK, [0, 0, 0]), tube(0.505, 0.505, 0.035, INK, [0, 0.22, 0], [0, 0, 0], 24), tube(0.51, 0.51, 0.035, INK, [0, 0, 0], [0.5, 0, 0], 24), tube(0.53, 0.53, 0.1, '#e8404a', [0, 0.28, 0], [0, 0, 0], 20), ball([0.1, 0.05, 0.05], INK, [0, -0.2, 0.46])) },
  astro: { base: '#ffffff', limb: '#ff5a4a', extra: (p) => p.push(ball([0.4, 0.34, 0.2], '#2a4a8a', [0, 0.06, 0.32]), ball([0.09, 0.05, 0.03], W, [-0.2, 0.22, 0.5], [0, 0, 0.5]), ...[-1, 1].map((k) => ball([0.05, 0.08, 0.03], '#ffe27a', [k * 0.12, 0.05, 0.52])), tube(0.52, 0.52, 0.09, '#ff5a4a', [0, -0.3, 0], [0, 0, 0], 20), box([0.44, 0.5, 0.2], '#c8d0e0', [0, 0, -0.5])) },
  unicornio: { base: '#fffaff', limb: '#c88aff', extra: (p) => p.push(...eyes(0.08), cone(0.1, 0.46, '#ffd23e', [0, 0.66, 0.16], [0.25, 0, 0], 8), ...['#ff8ac0', '#c88aff', '#7ac8ff', '#8ae0a0'].map((c, i) => ball(0.17, c, [0.12 - i * 0.02, 0.46 - i * 0.22, -0.32 - i * 0.03])), ...[-1, 1].map((k) => cone(0.09, 0.22, '#fffaff', [k * 0.25, 0.5, 0], [0, 0, -k * 0.3], 4)), ball([0.2, 0.13, 0.1], '#ffc8e4', [0, -0.18, 0.44])) },
  diez: { base: '#ffc82e', limb: '#e8404a', extra: (p) => p.push(...eyes(0.12), ...[-1, 0, 1].map((k) => cone(0.11, 0.26, '#fff0a0', [k * 0.17, 0.6, 0], [0, 0, -k * 0.2], 4)), tube(0.3, 0.3, 0.11, '#fff0a0', [0, 0.46, 0], [0, 0, 0], 14), box([0.07, 0.24, 0.05], '#e8404a', [-0.12, -0.23, 0.46]), tube(0.1, 0.1, 0.05, '#e8404a', [0.08, -0.23, 0.46], [Math.PI / 2, 0, 0], 14), tube(0.05, 0.05, 0.06, '#ffc82e', [0.08, -0.23, 0.465], [Math.PI / 2, 0, 0], 10)) },
};
export class Bouncer {
  readonly group = new Group();
  readonly body = new Group();
  readonly feet: Group;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.botarin!;
    const p: Part[] = [ball(0.5, look.base, [0, 0, 0], [0, 0, 0], 24), ...[-1, 1].map((k) => ball([0.09, 0.2, 0.09], look.limb, [k * 0.52, -0.08, 0.05], [0, 0, k * 0.8]))];
    look.extra(p);
    this.body.add(model(fuse(p)));
    this.feet = new Group();
    this.feet.add(model(fuse([-1, 1].flatMap((k) => [ball([0.07, 0.15, 0.07], look.limb, [k * 0.19, -0.54, 0]), ball([0.14, 0.08, 0.2], look.limb, [k * 0.2, -0.67, 0.07])]))));
    this.group.add(this.body, this.feet);
  }
}

export class Notebook extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 40, far: 90, sun: [-5, 9, 13], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const star = (r: number, z: number, color: string): Part[] => [0, 1, 2, 3, 4].map((i) => cone(r * 0.42, r, color, [-Math.sin(i * 1.257) * r * 0.5, Math.cos(i * 1.257) * r * 0.5, 0], [0, 0, i * 1.257], 4)).concat([ball([r * 0.42, r * 0.42, z], color, [0, 0, 0], [0, 0, 0], 10)]);
    this.bits = {
      paper: batch([box([1, 1, 0.4], W)], 30), stroke: batch([box([1, 1, 0.05], W)], 760, { shadow: false }), spring: batch([tube(0.34, 0.34, 0.12, '#c8d0e0', [0, 0, 0], [0.3, 0, 0], 14), tube(0.24, 0.24, 0.14, '#5a6488', [0, 0, 0], [0.3, 0, 0], 14)], 60), post: batch([box([0.34, 1, 0.9], W)], 26), cloud: batch([box([2.3, 0.36, 0.6], W, [0, -0.2, 0]), ...([[-0.78, 0.02, 0.36], [-0.2, 0.2, 0.5], [0.5, 0.14, 0.44], [0.98, -0.04, 0.3]] as const).map(([x, y, r]) => tube(r, r, 0.6, W, [x, y, 0], [Math.PI / 2, 0, 0], 20))], 30), star: batch(star(0.42, 0.13, '#ffd23e'), 90), urchin: batch([ball(0.46, W), ...Array.from({ length: 26 }, (_, i) => { const y = 1 - (i / 25) * 2; const r = Math.sqrt(1 - y * y); const a = i * 2.4; return cone(0.09, 0.32, W, [Math.cos(a) * r * 0.55, y * 0.55, Math.sin(a) * r * 0.55], [0, -a, Math.acos(y) * -1], 5); })], 30), face: batch([-1, 1].flatMap((k) => [ball([0.14, 0.15, 0.07], W, [k * 0.17, 0.02, 0.44]), ball([0.06, 0.07, 0.04], INK, [k * 0.13, 0.01, 0.51]), box([0.23, 0.06, 0.05], '#ff5a4a', [k * 0.18, 0.2, 0.47], [0, 0, k * 0.45])]).concat([ball([0.1, 0.05, 0.04], '#ff5a4a', [0, -0.2, 0.45])]), 30), bed: batch([box([1, 0.16, 0.8], W)], 10), knob: batch([ball(0.17, W), ball(0.1, '#ffffff', [0, 0, 0.12])], 20), bubble: batch([ball(0.95, W, [0, 0, 0], [0, 0, 0], 24)], 2, glow(0.3)), gleam: batch([ball([0.18, 0.09, 0.03], W)], 4, glow(0.9)), ink: batch([box([1, 1, 1], W)], 6, { material: bright(0.97), shadow: false }), wave: batch([ball([0.75, 0.5, 0.75], W, [0, 0, 0], [0, 0, 0], 12)], 90, glow()), eye: batch([ball([0.22, 0.28, 0.1], W), ball([0.1, 0.14, 0.06], INK, [0, 0.03, 0.09])], 8, glow()), rocket: batch([tube(0.2, 0.24, 0.7, '#ff5a4a', [0, 0, 0], [0, 0, 0], 14), cone(0.21, 0.36, W, [0, 0.52, 0], [0, 0, 0], 14), ...[-1, 1].map((k) => box([0.2, 0.3, 0.07], '#2f7de1', [k * 0.28, -0.28, 0], [0, 0, k * 0.4])), ball([0.1, 0.1, 0.06], '#8ad0ff', [0, 0.1, 0.21])], 6), magnet: batch([...[-1, 1].flatMap((k) => [box([0.18, 0.4, 0.2], '#e8404a', [k * 0.24, 0.06, 0]), box([0.18, 0.18, 0.2], '#e8ecf4', [k * 0.24, 0.35, 0])]), box([0.66, 0.2, 0.2], '#e8404a', [0, -0.22, 0])], 6), eraser: batch([box([0.8, 0.36, 0.34], '#ff9cc8', [0, 0, 0], [0, 0, 0.35]), box([0.42, 0.38, 0.36], '#2f7de1', [0.2, 0.08, 0], [0, 0, 0.35])], 6), halo: batch([tube(0.62, 0.62, 0.08, W, [0, 0, 0], [Math.PI / 2, 0, 0], 28)], 6, glow(0.45)), patch: batch([box([0.5, 0.16, 0.05], '#ffd8a8', [0, 0, 0]), box([0.17, 0.17, 0.06], '#ffeccc', [0, 0, 0])], 1), sign: batch([box([5.4, 1.2, 0.16], '#ffe27a'), box([5.2, 1, 0.18], W)], 2),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
