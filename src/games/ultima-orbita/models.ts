import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#1a1030';
export const ZONES = ['Nebulosa', 'Los Anillos', 'Cinturón helado', 'Vía Láctea', 'Supernova', 'Última Frontera'] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#2e1650', above: '#e8d0ff', below: '#5a3a90', sun: '#fff0d8', ambient: 1.6, power: 2.1 }, { sky: '#4a1c3c', above: '#ffd8e0', below: '#8a4058', sun: '#ffe8c0', ambient: 1.6, power: 2.1 },
  { sky: '#103a60', above: '#d0f0ff', below: '#3070a0', sun: '#ffffff', ambient: 1.6, power: 2.1 }, { sky: '#141a48', above: '#d0d8ff', below: '#4048a0', sun: '#fff4e0', ambient: 1.6, power: 2.1 },
  { sky: '#5a1a1c', above: '#ffe0c0', below: '#a04030', sun: '#ffe0a0', ambient: 1.6, power: 2.1 }, { sky: '#0c3038', above: '#d0fff0', below: '#207068', sun: '#f0ffe8', ambient: 1.6, power: 2.1 },
];
export const TONES = [
  ['#2ec4b0', '#ff7a4a', '#ffd06a', '#e85a8a', '#6ab8f0'], ['#ffb04a', '#e8607a', '#c88af0', '#ffd88a', '#5ac8c0'], ['#8ae0ff', '#a8b8ff', '#ffffff', '#5aa0f0', '#ffb0d8'], ['#7a8aff', '#ff9ac8', '#ffd86a', '#6ae0b0', '#c87aff'], ['#ff6a3a', '#ffb02a', '#e83a5a', '#ffd8a0', '#a85ae0'], ['#4ae0a0', '#d0ff6a', '#5ad0ff', '#ff8ae0', '#fff08a'],
] as const;

const ears = (a: string, b: string, long: number): Part[] => [-1, 1].flatMap((k) => [cone(0.13, long, a, [k * 0.22, 0.36, 0], [0, 0, -k * 0.35], 4), cone(0.07, long * 0.6, b, [k * 0.22, 0.35, 0.05], [0, 0, -k * 0.35], 4)]);
const WEAR: Record<string, (a: string, b: string) => Part[]> = {
  chispa: (a) => [0, 1, 2, 3, 4].map((i) => cone(0.15, 0.36, a, [Math.sin(i * 1.257) * 0.38, Math.cos(i * 1.257) * 0.38, -0.04], [0, 0, -i * 1.257], 8)), hielo: (_, b) => Array.from({ length: 6 }, (_unused, i) => box([0.08, 0.42, 0.08], b, [Math.sin(i * 1.047) * 0.42, Math.cos(i * 1.047) * 0.42, -0.05], [0, 0, -i * 1.047])),
  gato: (a, b) => [...ears(a, b, 0.3), ...[-1, 1].map((k) => box([0.26, 0.015, 0.015], W, [k * 0.34, -0.08, 0.27]))], perro: (_, b) => [...[-1, 1].map((k) => ball([0.11, 0.24, 0.08], b, [k * 0.38, 0.06, 0], [0, 0, k * 0.25])), ball([0.07, 0.05, 0.05], INK, [0, -0.04, 0.38])],
  alien: (a, b) => [-1, 1].flatMap((k) => [tube(0.025, 0.025, 0.3, a, [k * 0.15, 0.48, 0], [0, 0, -k * 0.3], 6), ball(0.075, b, [k * 0.2, 0.64, 0])]), robot: (_, b) => [...[-1, 1].map((k) => box([0.5, 0.26, 0.03], b, [k * 0.66, 0, -0.05])), tube(0.02, 0.02, 0.26, INK, [0, 0.46, 0]), ball(0.07, '#ff4a5a', [0, 0.62, 0])],
  dragon: (_, b) => [-1, 1].flatMap((k) => [cone(0.07, 0.26, b, [k * 0.17, 0.42, 0], [0, 0, -k * 0.3], 6), ball([0.3, 0.17, 0.03], b, [k * 0.52, 0.12, -0.14], [0, 0, k * 0.5])]), nova: (a, b) => Array.from({ length: 10 }, (_, i) => cone(0.09, i % 2 ? 0.44 : 0.28, i % 2 ? b : a, [Math.sin(i * 0.628) * 0.42, Math.cos(i * 0.628) * 0.42, -0.04], [0, 0, -i * 0.628], 6)),
};
/** El cometa: una bolita con cara que siempre mira a cámara. */
export class Comet {
  readonly group = new Group();
  constructor(skin: string, a: string, b: string) {
    this.group.add(model(fuse([
      ball(0.36, a, [0, 0, 0], [0, 0, 0], 22), ...(WEAR[skin] ?? WEAR.chispa!)(a, b), ...[-1, 1].flatMap((k) => [ball([0.1, 0.12, 0.06], W, [k * 0.13, 0.06, 0.3], [0, k * 0.3, 0]), ball([0.055, 0.075, 0.04], INK, [k * 0.125, 0.06, 0.35], [0, k * 0.2, 0]), ball(0.02, W, [k * 0.105, 0.09, 0.39]), ball([0.06, 0.035, 0.02], '#ff8a90', [k * 0.23, -0.06, 0.27])]), ball([0.055, 0.04, 0.03], '#8a2a3a', [0, -0.1, 0.34]),
    ])));
  }
}

export class Space extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 40, far: 90, sun: [-7, 11, 6], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const around = (n: number, make: (i: number, a: number, b: number) => Part) => Array.from({ length: n }, (_, i) => make(i, Math.acos(1 - (2 * (i + 0.5)) / n), i * 2.4));
    const on = (r: number, a: number, b: number): [number, number, number] => [Math.sin(a) * Math.cos(b) * r, Math.cos(a) * r, Math.sin(a) * Math.sin(b) * r];
    this.bits = {
      globe: batch([ball(1, W, [0, 0, 0], [0, 0, 0], 30)], 14), crater: batch(around(11, (i, a, b) => ball([0.2 + (i % 3) * 0.05, 0.2 + (i % 3) * 0.05, 0.2 + (i % 3) * 0.05], W, on(0.86, a, b), [0, 0, 0], 12)), 14), land: batch(around(9, (i, a, b) => ball([0.34 + (i % 3) * 0.08, 0.26, 0.34], W, on(0.76, a, b), [0, 0, 0], 14)), 14), bands: batch([-0.55, -0.1, 0.4].map((y, i) => tube(Math.sqrt(1 - y * y) * 1.012, Math.sqrt(1 - y * y) * 1.012, 0.14 + i * 0.04, W, [0, y, 0], [0, 0, 0], 32)), 14),
      cracks: batch(around(16, (i, a, b) => ball([0.14, 0.14, 0.36], '#ffd23f', on(0.87, a, b), [a, b, i], 8)), 8, glow()), spikes: batch(around(22, (_, a, b) => cone(0.18, 0.5, '#fff0a0', [0, 1.02, 0], [0, 0, 0], 6).rotateX(a).rotateY(b)), 8, glow()), ring: batch([1.4, 1.62, 1.8].flatMap((r, k) => Array.from({ length: 44 }, (_, i) => box([(r * 6.283) / 44 + 0.02, 0.03, 0.15], k === 1 ? W : '#fff0d0', [Math.sin(i * 0.1428) * r, 0, Math.cos(i * 0.1428) * r], [0, i * 0.1428, 0]))), 8), awake: batch([...[-1, 1].flatMap((k) => [ball([0.17, 0.21, 0.1], W, [k * 0.28, 0.1, 0.92], [0, k * 0.25, 0], 14), ball([0.09, 0.12, 0.06], INK, [k * 0.26, 0.1, 1.0], [0, k * 0.2, 0]), ball(0.034, W, [k * 0.23, 0.15, 1.055]), ball([0.11, 0.06, 0.04], '#ff8a90', [k * 0.5, -0.12, 0.85])]), ball([0.13, 0.08, 0.05], '#8a2a3a', [0, -0.19, 0.97])], 14, { shadow: false }), asleep: batch([...[-1, 1].map((k) => ball([0.14, 0.03, 0.04], INK, [k * 0.28, 0.06, 0.97])), ball([0.05, 0.05, 0.04], INK, [0, -0.17, 0.98])], 14, { shadow: false }),
      moon: batch([ball(0.24, '#e8e4f0', [0, 0, 0], [0, 0, 0], 16), ball(0.09, '#b8b0c8', [0.12, 0.16, 0.1]), ball(0.07, '#b8b0c8', [-0.12, 0.17, 0.02])], 6), rock: batch([ball([0.92, 0.78, 0.84], '#9a7a8a', [0, 0, 0], [0.3, 0.5, 0], 7), ball(0.42, '#80647a', [0.55, 0.2, 0.2], [0, 0, 0], 6), ball(0.36, '#b08c98', [-0.4, 0.42, 0.2], [0, 0, 0], 6)], 14), star: batch([...Array.from({ length: 5 }, (_, i) => cone(0.1, 0.26, '#ffe45a', [Math.sin(i * 1.257) * 0.13, 0, -Math.cos(i * 1.257) * 0.13], [-1.571, 0, 0], 4).translate(0, 0, 0)), ball([0.15, 0.08, 0.15], '#fff4a0', [0, 0, 0])], 40, glow()), orb: batch([ball(0.42, W, [0, 0, 0], [0, 0, 0], 18)], 8, glow(0.4)), shield: batch([ball([0.2, 0.2, 0.1], '#5ad8ff', [0, 0.04, 0]), cone(0.19, 0.24, '#5ad8ff', [0, -0.14, 0], [3.14, 0, 0], 12)], 6), clock: batch([tube(0.22, 0.22, 0.08, '#ffd23f', [0, 0, 0], [1.571, 0, 0], 20), tube(0.17, 0.17, 0.1, W, [0, 0, 0], [1.571, 0, 0], 20), box([0.03, 0.13, 0.03], INK, [0, 0.05, 0.06]), box([0.1, 0.03, 0.03], INK, [0.04, 0, 0.06])], 6),
      dot: batch([ball([0.07, 0.03, 0.07], W, [0, 0, 0], [0, 0, 0], 8)], 340, glow(0.75)), life: batch([box([0.24, 0.05, 0.12], W, [0, 0, 0])], 60, glow()), tail: batch([ball(1, W, [0, 0, 0], [0, 0, 0], 10)], 60, glow(0.7)), bubble: batch([ball(0.62, '#7ae4ff', [0, 0, 0], [0, 0, 0], 20)], 1, glow(0.17)), far: batch([ball(0.06, W, [0, 0, 0], [0, 0, 0], 5)], 160, glow()), cloud: batch([ball([4, 0.5, 2.4], W, [0, 0, 0], [0, 0, 0], 18), ball([2.6, 0.5, 2.4], W, [2.6, 0.1, 1], [0, 0, 0], 16), ball([2.4, 0.5, 1.7], W, [-2.7, 0, 0.8], [0, 0, 0], 16)], 14, glow(0.05)),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
