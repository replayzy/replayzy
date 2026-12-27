import { ball, Batch, box, bright, cone, fuse, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#2b1a2e';
/** Pañuelo, vestido y flor de cada muñeca, de la más pequeña a la más grande. */
export const DOLLS = [
  ['#f6c445', '#e8553d', '#fff3d6'], ['#3aa389', '#f6c445', '#e8553d'], ['#e8553d', '#2c7ec0', '#f6c445'],
  ['#8a54b8', '#ef8f3b', '#fff3d6'], ['#2c7ec0', '#d93a6a', '#f6c445'], ['#e84a80', '#3aa389', '#fff3d6'],
  ['#ef8f3b', '#7b4aa0', '#9fe0c4'], ['#2a4aa8', '#e8553d', '#f6c445'], ['#18846a', '#e84a80', '#fff3d6'],
  ['#fff3d6', '#c81e3a', '#2a4aa8'], ['#f6c445', '#2a4aa8', '#fff3d6'], ['#3a3a4a', '#f6c445', '#e8553d'],
] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#bfe0f4', above: '#ffffff', below: '#c8b8c8', sun: '#fff4dc', ambient: 2, power: 2 },
  { sky: '#ffd0b0', above: '#fff8f0', below: '#c8a094', sun: '#fff0d0', ambient: 2, power: 2 },
  { sky: '#2a2460', above: '#ece4ff', below: '#7a5a94', sun: '#ffe8d0', ambient: 1.95, power: 2 },
  { sky: '#8a1f3a', above: '#fff0e4', below: '#a86a5a', sun: '#ffe8b8', ambient: 2, power: 2.1 },
];
export const PLACES = [
  { name: 'Mercado de nieve', ground: '#f4f8ff', wall: ['#c88a54', '#a86a3c'], dome: ['#3aa389', '#e8553d'], tree: '#e8f4f8', lamp: '#ffd86a' },
  { name: 'Feria de primavera', ground: '#9ad06a', wall: ['#fff0d8', '#f8d8c0'], dome: ['#e84a80', '#4a9ae0'], tree: '#ff9ac0', lamp: '#ff6a8a' },
  { name: 'Verbena de noche', ground: '#4a3f8a', wall: ['#6a54a8', '#54438c'], dome: ['#ffc83a', '#4ad0c0'], tree: '#3a6a8a', lamp: '#ffe27a' },
  { name: 'Palacio de invierno', ground: '#e0a05a', wall: ['#fff0dc', '#f0d8b8'], dome: ['#ffd23f', '#e8c030'], tree: '#c03a50', lamp: '#fff0b0' },
] as const;

/** Media de abajo: vestido con su flor. */
const lower = (scarf: string, dress: string, bloom: string): Part[] => [
  ball([0.37, 0.37, 0.34], dress, [0, 0.35, 0], [0, 0, 0], 20), tube(0.27, 0.29, 0.1, scarf, [0, 0.05, 0], [0, 0, 0], 20), ...[0, 1, 2, 3, 4].map((i) => ball([0.075, 0.075, 0.04], bloom, [Math.sin(i * 1.2566) * 0.115, 0.31 + Math.cos(i * 1.2566) * 0.115, 0.315], [0, 0, 0], 10)), ball([0.095, 0.095, 0.05], INK, [0, 0.31, 0.33], [0, 0, 0], 14),
];
/** Media de arriba: pañuelo y cara. */
const upper = (scarf: string, level: number): Part[] => [
  ball([0.345, 0.2, 0.32], scarf, [0, 0.52, 0], [0, 0, 0], 20), ball([0.285, 0.29, 0.27], scarf, [0, 0.79, 0], [0, 0, 0], 20), ball([0.21, 0.205, 0.12], '#ffe0c2', [0, 0.78, 0.185], [0, 0, 0], 16), ball([0.19, 0.1, 0.1], level % 2 ? '#5a3320' : '#d9922f', [0, 0.92, 0.175], [0.3, 0, 0], 12),
  ...[-1, 1].flatMap((k) => [ball([0.028, 0.036, 0.02], INK, [k * 0.075, 0.8, 0.298]), ball([0.04, 0.03, 0.02], '#f29a8e', [k * 0.12, 0.74, 0.275]), ball([0.09, 0.05, 0.05], scarf, [k * 0.08, 0.565, 0.26], [0, 0, k * 0.5])]),
  ...[-1, 0, 1].map((i) => ball([0.017, 0.014, 0.012], '#c81e3a', [i * 0.026, 0.715 + Math.abs(i) * 0.012, 0.303])),
];
const EXTRA: Record<string, (scarf: string) => Part[]> = {
  clasica: () => [], gatas: (c) => [-1, 1].flatMap((k) => [cone(0.11, 0.2, c, [k * 0.17, 1.06, 0], [0, 0, -k * 0.3], 4), cone(0.06, 0.12, '#ffb0c0', [k * 0.165, 1.05, 0.05], [0, 0, -k * 0.3], 4), box([0.13, 0.01, 0.01], INK, [k * 0.2, 0.75, 0.27], [0, -k * 0.5, k * 0.1])]),
  pinguinas: () => [cone(0.05, 0.12, '#ff9a2a', [0, 0.75, 0.34], [1.57, 0, 0], 8), ...[-1, 1].map((k) => ball([0.05, 0.17, 0.1], '#22305a', [k * 0.38, 0.42, 0], [0, 0, k * 0.4]))], conejas: (c) => [-1, 1].flatMap((k) => [ball([0.07, 0.22, 0.05], c, [k * 0.12, 1.2, 0], [0, 0, -k * 0.2]), ball([0.035, 0.15, 0.03], '#ffc0d0', [k * 0.12, 1.2, 0.035], [0, 0, -k * 0.2])]),
  setas: () => [ball([0.42, 0.24, 0.4], '#e8404a', [0, 1, -0.02], [0, 0, 0], 18), ...[[0, 1.2, 0.1], [0.24, 1.1, 0.15], [-0.24, 1.1, 0.13], [0.1, 1.05, 0.32], [-0.13, 1.05, 0.31]].map(([x, y, z]) => ball(0.055, W, [x!, y!, z!]))],
  robots: () => [tube(0.015, 0.015, 0.18, '#6a7888', [0, 1.13, 0]), ball(0.055, '#4ae0ff', [0, 1.24, 0]), ...[-1, 1].map((k) => tube(0.07, 0.07, 0.07, '#8a9ab0', [k * 0.3, 0.8, 0], [0, 0, 1.57], 12))], brujas: (c) => [tube(0.38, 0.38, 0.03, '#3a2a5a', [0, 0.99, 0], [0, 0, 0], 20), cone(0.22, 0.42, '#3a2a5a', [0, 1.2, 0], [0, 0, 0], 16), tube(0.215, 0.225, 0.06, c, [0, 1.03, 0], [0, 0, 0], 16)],
  zarinas: () => [tube(0.2, 0.17, 0.09, '#ffd23f', [0, 1.07, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.04, i % 2 ? '#d93a6a' : '#ffd23f', [Math.sin(i * 1.047) * 0.17, 1.15, Math.cos(i * 1.047) * 0.17]))],
};
/** Clientes: animales bien abrigados, sentados tras el mostrador. */
const guest = (fur: string, belly: string, coat: string, extra: Part[]): Part[] => [
  ball([0.5, 0.55, 0.42], coat, [0, 0.45, 0], [0, 0, 0], 18), ball([0.43, 0.4, 0.38], fur, [0, 1.15, 0], [0, 0, 0], 18), ball([0.2, 0.14, 0.14], belly, [0, 1.05, 0.31], [0, 0, 0], 14), ball([0.065, 0.045, 0.05], INK, [0, 1.11, 0.45]), tube(0.33, 0.36, 0.14, belly, [0, 0.84, 0], [0, 0, 0], 18), ...[-1, 1].flatMap((k) => [ball([0.09, 0.105, 0.05], W, [k * 0.16, 1.25, 0.33]), ball([0.045, 0.06, 0.04], INK, [k * 0.15, 1.25, 0.37]), ball([0.13, 0.13, 0.15], fur, [k * 0.42, 0.62, 0.3])]), ...extra,
];
const ears = (color: string, inner: string, size: readonly [number, number, number], x: number, y: number, tilt = 0.2): Part[] => [-1, 1].flatMap((k) => [ball([...size], color, [k * x, y, 0], [0, 0, -k * tilt]), ball([size[0] * 0.55, size[1] * 0.7, size[2]], inner, [k * x, y, 0.04], [0, 0, -k * tilt])]);
const GUESTS: readonly Part[][] = [
  guest('#8a5a3a', '#e0b888', '#c81e3a', ears('#8a5a3a', '#e0b888', [0.14, 0.14, 0.08], 0.33, 1.47)), guest('#ef7a2a', '#fff0e0', '#2c7ec0', ears('#ef7a2a', INK, [0.11, 0.21, 0.07], 0.27, 1.55)),
  guest('#b0a090', '#f8ece0', '#3aa389', Array.from({ length: 14 }, (_, i) => cone(0.09, 0.3, '#6a5040', [Math.sin((i - 6.5) * 0.24) * 0.42, 1.2 + Math.cos((i - 6.5) * 0.24) * 0.38, -0.12], [0, 0, -(i - 6.5) * 0.24], 5))), guest('#a8764a', '#f8e0b8', '#7b4aa0', [...ears('#a8764a', '#7a5030', [0.08, 0.17, 0.06], 0.3, 1.52, 0.6), ...[-1, 1].map((k) => ball([0.17, 0.18, 0.05], '#f8e0b8', [k * 0.16, 1.25, 0.31]))].reverse()),
  guest('#f4f0f4', '#ffd0dc', '#e84a80', ears('#f4f0f4', '#ffb0c4', [0.09, 0.36, 0.06], 0.17, 1.72, 0.12)), guest('#7a8698', '#e8ecf4', '#ef8f3b', ears('#7a8698', '#4a5468', [0.11, 0.2, 0.07], 0.28, 1.53)),
  guest('#5ac85a', '#d8f8c0', '#f6c445', [-1, 1].map((k) => ball(0.15, '#5ac85a', [k * 0.18, 1.45, 0.12]))), guest('#fff8f0', '#fff8f0', '#2a4aa8', [...ears('#fff8f0', '#d8c8c0', [0.13, 0.13, 0.08], 0.32, 1.46), tube(0.24, 0.3, 0.3, INK, [0, 1.62, -0.03], [0, 0, 0], 16)]),
];
export const GUEST_NAMES = ['Osa Dunia', 'Zorro Iván', 'Erizo Pincho', 'Búho Boris', 'Coneja Niva', 'Lobo Sasha', 'Rana Vera', 'Oso Blanco'] as const;

export class Market extends World {
  readonly bits;
  readonly lower: Batch[];
  readonly upper: Batch[];
  readonly guests: Batch[];
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 34, far: 80, sun: [-5, 13, 7], shadow: 9 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const extra = EXTRA[skin] ?? EXTRA.clasica!;
    this.lower = DOLLS.map(([scarf, dress, bloom]) => batch(lower(scarf, dress, bloom), 26));
    this.upper = DOLLS.map(([scarf], i) => batch([...upper(scarf, i + 1), ...extra(scarf)], 26));
    this.guests = GUESTS.map((parts) => batch(parts, 2));
    this.bits = {
      slab: batch([box([1, 1, 1], W)], 60), cell: batch([box([1.06, 0.08, 1.06], W, [0, -0.02, 0]), tube(0.43, 0.43, 0.02, '#8a5a6a', [0, 0.025, 0], [0, 0, 0], 26)], 16), crate: batch([box([0.86, 0.72, 0.86], '#c8925a', [0, 0.38, 0]), ...[-1, 1].flatMap((k) => [box([0.94, 0.13, 0.94], '#a87040', [0, 0.38 + k * 0.32, 0]), box([0.12, 0.6, 0.92], '#b88048', [k * 0.38, 0.38, 0])]), box([0.12, 0.8, 0.06], '#a87040', [0, 0.38, 0.44], [0, 0, 0.8])], 8), nail: batch([tube(0.075, 0.075, 0.05, '#e8ecf4', [0, 0.02, 0], [0, 0, 0], 12)], 26),
      ring: batch(Array.from({ length: 16 }, (_, i) => box([0.2, 0.04, 0.09], W, [Math.sin(i * 0.3927) * 0.47, 0, Math.cos(i * 0.3927) * 0.47], [0, i * 0.3927, 0])), 20, glow()), house: batch([box([2.4, 2.6, 2], W, [0, 1.3, 0])], 12), dome: batch([tube(0.5, 0.6, 0.7, '#fff3d6', [0, 0.3, 0], [0, 0, 0], 16), ball([0.72, 0.62, 0.72], W, [0, 1, 0], [0, 0, 0], 18), cone(0.42, 0.8, W, [0, 1.75, 0], [0, 0, 0], 16), ball(0.1, '#ffd23f', [0, 2.2, 0])], 24), window: batch([box([0.42, 0.62, 0.06], W, [0, 0, 0]), ball([0.21, 0.2, 0.03], W, [0, 0.3, 0])], 40, glow()), tree: batch([tube(0.1, 0.13, 0.8, '#7a5030', [0, 0.4, 0]), cone(0.8, 1.1, W, [0, 1.2, 0], [0, 0, 0], 12), cone(0.62, 0.95, W, [0, 1.8, 0], [0, 0, 0], 12), cone(0.4, 0.8, W, [0, 2.35, 0], [0, 0, 0], 12)], 16), lamp: batch([ball(0.13, W, [0, 0, 0], [0, 0, 0], 8)], 40, glow()), flake: batch([ball(0.055, W, [0, 0, 0], [0, 0, 0], 6)], 70, glow(0.9)), stripe: batch([box([0.62, 0.1, 1.3], W), box([0.62, 0.42, 0.08], W, [0, -0.16, 0.62])], 20), bubble: batch([ball([0.95, 0.95, 0.12], '#fff8ec', [0, 0, 0], [0, 0, 0], 26), cone(0.2, 0.5, '#fff8ec', [-0.85, -0.55, 0], [0, 0, 2.1], 10)], 1, { shadow: false }), saw: batch([box([0.9, 0.24, 0.03], '#d8e0ec', [0, 0, 0]), box([0.22, 0.3, 0.09], '#c8743a', [-0.55, 0.02, 0])], 1),
    };
  }
  private get all() { return [...Object.values(this.bits), ...this.lower, ...this.upper, ...this.guests]; }
  begin() { for (const b of this.all) b.begin(); }
  flush() { for (const b of this.all) b.flush(); }
  /** `open`: 0 cerrada, 1 abierta del todo. */
  doll(level: number, x: number, y: number, z: number, s: number, { ry = 0, rx = -0.24, open = 0, sy = 1 } = {}) {
    const i = Math.min(level, DOLLS.length) - 1;
    this.lower[i]!.put(x, y, z, { s, sy: s * sy, rx, ry });
    this.upper[i]!.put(x, y + open * 0.85 * s, z - open * 0.1, { s, sy: s * sy, rx, ry: ry + open * 5 });
  }
}
