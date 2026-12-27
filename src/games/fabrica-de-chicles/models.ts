import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#3b1431';
const W = '#ffffff';
export const GUM = ['#ff4f8b', '#2bb3e6', '#ffc928', '#57c74a', '#9a5be0', '#ff8a2a'] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#ffd3e2', above: '#ffffff', below: '#ffb0c8', sun: '#fff8ec', ambient: 2, power: 1.9 },
  { sky: '#c4f0e4', above: '#ffffff', below: '#8ad8c0', sun: '#fffbe8', ambient: 2, power: 1.9 },
  { sky: '#ffe6b0', above: '#ffffff', below: '#f0b870', sun: '#fff4e0', ambient: 2, power: 1.9 },
  { sky: '#cfd0ff', above: '#ffffff', below: '#9a90e0', sun: '#fff4ff', ambient: 2, power: 1.9 },
];
export const PLANTS = [
  { name: 'Planta Fresa', back: ['#ffb8d0', '#ffc4d8'], pipe: '#ff7aa8' },
  { name: 'Planta Menta', back: ['#9ae4d0', '#a8ead8'], pipe: '#4fc0a0' },
  { name: 'Planta Limón', back: ['#ffd88a', '#ffde9a'], pipe: '#f0a83a' },
  { name: 'Planta Mora', back: ['#b4b0f4', '#beb8f8'], pipe: '#8a78e0' },
] as const;

interface Look { coat: string; skin: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  goma: { coat: '#2f5fc8', skin: '#f4c09a', extra: (p) => p.push(ball([0.5, 0.33, 0.5], '#e6213a', [0, 1.98, -0.03]), box([0.6, 0.07, 0.34], '#e6213a', [0, 1.9, 0.42]), ball([0.2, 0.36, 0.2], '#8a4a2a', [0.45, 1.5, -0.1]), ball([0.2, 0.36, 0.2], '#8a4a2a', [-0.45, 1.5, -0.1]), box([0.46, 0.5, 0.05], '#ffc928', [0, 0.92, 0.38])) },
  menta: { coat: '#ffffff', skin: '#d89a70', extra: (p) => p.push(ball([0.52, 0.45, 0.5], '#5fd6b0', [0, 1.86, -0.08]), ball(0.26, '#5fd6b0', [0, 2.36, -0.1]), ...[-1, 1].map((k) => tube(0.14, 0.14, 0.05, INK, [k * 0.17, 1.72, 0.43], [Math.PI / 2, 0, 0], 14)), ...[-1, 1].map((k) => tube(0.1, 0.1, 0.06, '#d8fff4', [k * 0.17, 1.72, 0.435], [Math.PI / 2, 0, 0], 14))) },
  oso: { coat: '#ff8a2a', skin: '#ff8a2a', extra: (p) => p.push(...[-1, 1].map((k) => ball(0.19, '#ff8a2a', [k * 0.34, 2.06, 0])), ball([0.22, 0.17, 0.16], '#ffd9a0', [0, 1.58, 0.4]), ball(0.07, INK, [0, 1.66, 0.55]), ball([0.28, 0.32, 0.1], '#ffd9a0', [0, 0.9, 0.3]), cone(0.16, 0.22, '#e6213a', [0.1, 1.28, 0.36], [0, 0, 1.57], 4), cone(0.16, 0.22, '#e6213a', [-0.1, 1.28, 0.36], [0, 0, -1.57], 4)) },
  payaso: { coat: '#2bb3e6', skin: '#fff0e4', extra: (p) => p.push(ball(0.13, '#e6213a', [0, 1.62, 0.5]), ...[-1, 1].map((k) => ball(0.32, '#ff4f8b', [k * 0.48, 1.86, -0.08])), cone(0.26, 0.6, '#ffc928', [0, 2.4, 0], [0, 0, 0], 12), ball(0.1, '#ff4f8b', [0, 2.72, 0]), tube(0.44, 0.5, 0.12, '#ffc928', [0, 1.26, 0], [0, 0, 0], 14)) },
  robot: { coat: '#a8b8cc', skin: '#a8b8cc', extra: (p) => p.push(box([0.86, 0.74, 0.76], '#c4d0e0', [0, 1.72, 0]), box([0.66, 0.3, 0.05], '#1a2a3a', [0, 1.8, 0.39]), ...[-1, 1].map((k) => ball(0.08, '#57c74a', [k * 0.17, 1.8, 0.42])), ...[-2, -1, 0, 1, 2].map((k) => box([0.09, 0.12, 0.05], W, [k * 0.11, 1.5, 0.39])), tube(0.03, 0.03, 0.34, '#7a8a9e', [0, 2.24, 0]), ball(0.1, '#ff4f8b', [0, 2.44, 0])) },
  hada: { coat: '#ff9ad0', skin: '#f4c8a8', extra: (p) => p.push(ball([0.52, 0.44, 0.5], '#ff6aa8', [0, 1.88, -0.08]), ...[-1, 1].flatMap((k) => [ball([0.48, 0.66, 0.05], '#fff6c8', [k * 0.66, 1.36, -0.4], [0, 0, -k * 0.5]), ball([0.32, 0.4, 0.05], '#ffffff', [k * 0.56, 0.72, -0.4], [0, 0, k * 0.4])]), ...[0, 1, 2, 3, 4].map((i) => ball(0.1, '#fff0a0', [Math.cos(i * 0.785) * 0.44, 2.05 + Math.sin(i * 0.785) * 0.18, 0.24]))) },
  mago: { coat: '#2a2038', skin: '#e0b090', extra: (p) => p.push(tube(0.66, 0.68, 0.07, '#2a2038', [0, 2, 0], [0, 0, 0], 16), tube(0.42, 0.4, 0.62, '#2a2038', [0, 2.34, 0], [0, 0, 0], 16), tube(0.43, 0.42, 0.13, '#9a5be0', [0, 2.1, 0], [0, 0, 0], 16), ...[-1, 1].map((k) => ball([0.18, 0.06, 0.05], '#2a2038', [k * 0.15, 1.52, 0.45], [0, 0, -k * 0.35])), box([1.1, 1, 0.06], '#9a5be0', [0, 0.95, -0.36], [0.12, 0, 0])) },
  magnate: { coat: '#3b1431', skin: '#f0b898', extra: (p) => p.push(tube(0.6, 0.62, 0.07, '#ffc82e', [0, 2.02, 0], [0, 0, 0], 16), tube(0.4, 0.4, 0.44, '#ffc82e', [0, 2.26, 0], [0, 0, 0], 16), tube(0.41, 0.41, 0.1, INK, [0, 2.1, 0], [0, 0, 0], 16), ball([0.32, 0.1, 0.1], W, [0, 1.54, 0.44]), tube(0.13, 0.13, 0.03, '#ffe88a', [0.17, 1.74, 0.46], [Math.PI / 2, 0, 0], 14), ball([0.22, 0.3, 0.1], W, [0, 1, 0.3]), cone(0.12, 0.2, '#ffc82e', [0, 1.26, 0.38], [0, 0, 0], 4)) },
};
/** Quien maneja la máquina: aplaude, apunta y se lleva las manos a la cabeza. */
export class Operator {
  readonly group = new Group();
  readonly arms = [new Group(), new Group()] as const;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.goma!;
    const p: Part[] = [ball([0.42, 0.5, 0.36], look.coat, [0, 0.95, 0]), ball(0.47, look.skin, [0, 1.7, 0]), ...[-1, 1].flatMap((k) => [ball([0.095, 0.13, 0.05], W, [k * 0.17, 1.76, 0.43]), ball([0.05, 0.075, 0.03], INK, [k * 0.17, 1.76, 0.475]), ball([0.15, 0.3, 0.16], INK, [k * 0.19, 0.32, 0]), ball([0.16, 0.1, 0.24], INK, [k * 0.19, 0.08, 0.07])]), ball([0.12, 0.05, 0.04], '#a8304a', [0, 1.5, 0.44])];
    look.extra(p);
    this.group.add(model(fuse(p)));
    for (const [i, arm] of this.arms.entries()) {
      arm.add(model(fuse([ball([0.13, 0.36, 0.13], look.coat, [0, -0.26, 0]), ball(0.15, look.skin, [0, -0.6, 0])])));
      arm.position.set(i ? 0.42 : -0.42, 1.24, 0.05);
      this.group.add(arm);
    }
  }
}

export class Plant extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 46, far: 110, sun: [-6, 9, 16], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const teeth = (r: number, n: number, color: string): Part[] => [tube(r, r, 0.4, color, [0, 0, 0], [Math.PI / 2, 0, 0], 20), tube(r * 0.35, r * 0.35, 0.5, W, [0, 0, 0], [Math.PI / 2, 0, 0], 14), ...Array.from({ length: n }, (_, i) => box([r * 0.34, r * 0.34, 0.4], color, [Math.cos((i / n) * 6.283) * r * 1.08, Math.sin((i / n) * 6.283) * r * 1.08, 0], [0, 0, (i / n) * 6.283]))];
    this.bits = {
      gum: batch([ball(0.485, W, [0, 0, 0], [0, 0, 0], 18)], 220), shine: batch([ball([0.13, 0.08, 0.03], W, [0, 0, 0], [0, 0, 0.6])], 220, glow(0.85)), bear: batch([ball([0.2, 0.2, 0.14], W, [0, -0.1, 0]), ball([0.21, 0.19, 0.15], W, [0, 0.14, 0.02]), ...[-1, 1].flatMap((k) => [ball(0.075, W, [k * 0.16, 0.3, 0]), ball([0.07, 0.1, 0.07], W, [k * 0.19, -0.05, 0.08]), ball([0.08, 0.09, 0.08], W, [k * 0.12, -0.26, 0.04]), ball(0.028, INK, [k * 0.075, 0.17, 0.165])]), ball([0.08, 0.06, 0.05], '#fff4e4', [0, 0.09, 0.15])], 60), stone: batch([rock(0.5, '#a898b8', [0, 0, 0]), rock(0.2, '#c8bcd4', [0.12, 0.16, 0.3])], 30), bomb: batch([ball(0.45, '#3b1431'), tube(0.12, 0.14, 0.16, '#8a7a9a', [0, 0.46, 0], [0, 0, 0], 10), ball(0.09, '#ffc928', [0, 0.62, 0]), ball([0.13, 0.13, 0.05], '#ff4f8b', [0, 0, 0.43])], 4), dot: batch([ball([0.09, 0.09, 0.02], W)], 60, glow(0.9)),
      wall: batch([box([1, 1, 1], W)], 60), rivet: batch([ball([0.16, 0.16, 0.1], '#ffc928')], 60), corner: batch([ball([1.05, 1.05, 0.62], '#e6213a')], 4), base: batch([box([11.6, 2.2, 2.2], '#e6213a', [0, 0, 0]), box([11.8, 0.3, 2.4], '#ffc928', [0, 1.05, 0]), box([3.4, 1.1, 0.2], INK, [0, -0.25, 1.1]), box([3.1, 0.85, 0.22], '#fff4e4', [0, -0.25, 1.12])], 1), dome: batch([tube(3.4, 4.8, 1.3, '#e6213a', [0, 0, 0], [0, 0, 0], 30), tube(4.9, 4.9, 0.3, '#ffc928', [0, -0.7, 0], [0, 0, 0], 30), ball([1.1, 0.7, 1.1], '#ffc928', [0, 0.9, 0])], 1), barrel: batch([tube(0.62, 0.72, 1.7, '#c8d4e4', [0, 0.65, 0], [0, 0, 0], 20), tube(0.74, 0.74, 0.24, '#ffc928', [0, 1.4, 0], [0, 0, 0], 20), tube(0.76, 0.76, 0.18, '#e6213a', [0, 0.2, 0], [0, 0, 0], 20), ball(0.86, '#e6213a', [0, -0.25, 0])], 1), tray: batch([tube(0.6, 0.5, 0.3, '#fff4e4', [0, -0.45, 0], [0, 0, 0], 18), tube(0.64, 0.64, 0.08, '#e6213a', [0, -0.3, 0], [0, 0, 0], 18)], 1), light: batch([ball([0.2, 0.2, 0.12], W)], 12, glow()), gear: batch(teeth(1.5, 12, '#ffc928'), 3), cog: batch(teeth(0.95, 9, '#c8d4e4'), 3), pipe: batch([tube(0.62, 0.62, 1, W, [0, 0, 0], [0, 0, 0], 18)], 30), ring: batch([tube(0.76, 0.76, 0.28, W, [0, 0, 0], [0, 0, 0], 18)], 30), glass: batch([tube(0.68, 0.68, 1, W, [0, 0, 0], [0, 0, 0], 18)], 4, glow(0.32)), belt: batch([box([1.1, 0.24, 2], INK, [0, 0, 0]), box([0.12, 0.27, 2], '#7a5a70', [0, 0, 0])], 60), pack: batch([box([1.5, 1.1, 1.1], W, [0, 0.55, 0]), box([1.54, 0.3, 1.14], '#fff4e4', [0, 0.55, 0]), ball([0.22, 0.22, 0.05], '#ffffff', [0, 0.55, 0.57])], 16), floor: batch([box([80, 1, 30], W), box([80, 40, 1], W, [0, -20, 14])], 1), jar: batch([ball([1, 1.1, 0.9], '#eefaff'), tube(0.6, 0.6, 0.3, '#e6213a', [0, 1.12, 0], [0, 0, 0], 16), ball([0.75, 0.5, 0.7], '#ff8ab0', [0, -0.42, 0.18])], 4),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
