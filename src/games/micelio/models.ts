import { Color, Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { NodeKind, Owner } from './sim';

const W = '#ffffff';
const INK = '#2c2030';
export const MOODS: readonly Mood[] = [
  { sky: '#a8dca0', above: '#ffffff', below: '#a8b880', sun: '#fff2c8', ambient: 2, power: 2.1 }, { sky: '#f0c078', above: '#fff4e0', below: '#b08860', sun: '#ffe0a8', ambient: 2, power: 2.1 },
  { sky: '#88c8b8', above: '#f0fff8', below: '#789888', sun: '#fff0d0', ambient: 2, power: 1.9 }, { sky: '#c8e4f8', above: '#ffffff', below: '#a0b8d0', sun: '#fff6ec', ambient: 2, power: 2 },
];
export const FLOOR = [
  { ground: '#8cc858', patch: '#7cb84a', leaf: '#4a9a3c', bloom: '#ffffff', log: '#9a6a40', stone: '#b8b8a8' }, { ground: '#d8a050', patch: '#c88c40', leaf: '#e06a2a', bloom: '#ffd23f', log: '#7a4a30', stone: '#b0a090' },
  { ground: '#5a9a78', patch: '#4c8a6c', leaf: '#2e6a4e', bloom: '#ff9ad0', log: '#5e4a3a', stone: '#8a9a94' }, { ground: '#eef6fc', patch: '#dceaf4', leaf: '#5a9a90', bloom: '#8ad0ff', log: '#8a6a58', stone: '#a8b8c8' },
] as const;
export const RIVAL: Record<Exclude<Owner, 1>, readonly [string, string]> = { 0: ['#e0d0ac', '#c8b488'], 2: ['#7a4ac8', '#d8b8ff'], 3: ['#f09a1a', '#fff0a0'] };
export const SIZE: Record<NodeKind, number> = { small: 0.72, medium: 0.95, large: 1.24, mother: 1.08, shield: 0.95, swift: 0.84, tower: 0.95 };

/** Lunares del sombrero: giro, altura en radianes y tamaño. */
const DOTS = [[0, 1.45, 0.17], [0.15, 0.62, 0.16], [1, 0.8, 0.13], [-0.85, 0.72, 0.15], [1.7, 0.45, 0.14], [-1.7, 0.4, 0.13], [2.6, 0.75, 0.15], [-2.5, 0.7, 0.14], [0.6, 0.22, 0.1], [-0.42, 0.25, 0.1]] as const;
const face: Part[] = [
  ...[-1, 1].flatMap((k) => [ball([0.095, 0.13, 0.05], W, [k * 0.15, 0.36, 0.3]), ball([0.06, 0.09, 0.035], INK, [k * 0.145, 0.355, 0.335]), ball(0.022, W, [k * 0.12, 0.39, 0.37]), ball([0.07, 0.04, 0.03], '#ff9a90', [k * 0.27, 0.25, 0.25])]),
  ...[-2, -1, 0, 1, 2].map((i) => ball([0.022, 0.016, 0.02], INK, [i * 0.03, 0.225 + Math.abs(i) * 0.012, 0.345 - Math.abs(i) * 0.006])),
];
export class Forest extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 46, far: 100, sun: [-6, 14, 7], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      slab: batch([box([1, 1, 1], W)], 6), patch: batch([tube(1, 1, 0.02, W, [0, 0, 0], [0, 0, 0], 20)], 30, { shadow: false }), stem: batch([ball([0.46, 0.5, 0.42], '#fff6e4', [0, 0.42, 0], [0, 0, 0], 20), ...face.map((part) => part.clone().scale(1.3, 1.3, 1.3).translate(0, 0.02, 0))], 16), cap: batch([ball([0.8, 0.58, 0.8], W, [0, 0.98, -0.06], [0, 0, 0], 24), tube(0.78, 0.55, 0.12, '#f0e0c8', [0, 0.92, -0.05], [0, 0, 0], 24)], 16),
      dots: batch(DOTS.map(([yaw, up, r]) => ball([r, r, 0.05], W, [0, 0, 0], [0, 0, 0], 14).rotateX(-Math.atan2(Math.sin(up) / 0.58, Math.cos(up) / 0.8)).rotateY(yaw).translate(Math.sin(yaw) * Math.cos(up) * 0.8, 0.98 + Math.sin(up) * 0.58, Math.cos(yaw) * Math.cos(up) * 0.8 - 0.06)), 16), tower: batch([tube(0.2, 0.34, 0.8, W, [0, 1.5, 0], [0, 0, 0], 16), ball([0.36, 0.3, 0.36], W, [0, 2, 0], [0, 0, 0], 16), tube(0.14, 0.18, 0.4, '#fff6e4', [0, 2, 0.34], [1.571, 0, 0], 14), tube(0.1, 0.1, 0.02, INK, [0, 2, 0.55], [1.571, 0, 0], 14)], 8), shield: batch([...[0, 1, 2, 3, 4, 5].map((i) => box([0.62, 0.42, 0.13], '#a8b4c8', [Math.sin(i * 1.047) * 0.78, 0.2, Math.cos(i * 1.047) * 0.78], [0, i * 1.047, 0])), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.07, '#ffd23f', [Math.sin(i * 1.047) * 0.86, 0.24, Math.cos(i * 1.047) * 0.86]))], 8), wings: batch([-1, 1].flatMap((k) => [ball([0.5, 0.2, 0.05], W, [k * 1.05, 1.05, -0.2], [0, k * 0.4, k * 0.5], 14), ball([0.36, 0.15, 0.05], '#e8f6ff', [k * 0.95, 0.75, -0.2], [0, k * 0.4, k * 0.15], 14)]), 8), crown: batch([tube(0.3, 0.26, 0.16, '#ffd23f', [0, 1.62, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4].map((i) => cone(0.07, 0.22, '#ffd23f', [Math.sin(i * 1.257) * 0.25, 1.76, Math.cos(i * 1.257) * 0.25], [0, 0, 0], 4)), ball(0.06, '#ff5a7a', [0, 1.63, 0.28])], 6),
      ring: batch(Array.from({ length: 24 }, (_, i) => box([0.2, 0.05, 0.1], W, [Math.sin(i * 0.2618), 0.06, Math.cos(i * 0.2618)], [0, i * 0.2618, 0])), 30, glow()), range: batch([tube(1, 1, 0.02, W, [0, 0.03, 0], [0, 0, 0], 40)], 6, glow(0.16)), spore: batch([ball(0.1, W, [0, 0, 0], [0, 0, 0], 10)], 700), step: batch([ball([0.1, 0.05, 0.1], W)], 160, glow()), log: batch([tube(0.34, 0.34, 1, W, [0, 0.28, 0], [1.571, 0, 0], 14), tube(0.27, 0.27, 1.02, '#f0d0a0', [0, 0.28, 0], [1.571, 0, 0], 14), tube(0.12, 0.12, 1.03, '#d0a070', [0, 0.28, 0], [1.571, 0, 0], 12)], 10), moss: batch([ball([0.24, 0.12, 0.34], W, [0, 0.6, 0], [0, 0, 0], 10)], 20),
      grass: batch([-2, -1, 0, 1, 2].map((i) => cone(0.05, 0.42 - Math.abs(i) * 0.06, W, [i * 0.09, 0.18, 0], [0, 0, -i * 0.25], 4)), 80), flower: batch([tube(0.02, 0.02, 0.3, '#4a9a3c', [0, 0.15, 0], [0, 0, 0], 5), ...[0, 1, 2, 3, 4].map((i) => ball([0.09, 0.04, 0.09], W, [Math.sin(i * 1.257) * 0.1, 0.33, Math.cos(i * 1.257) * 0.1])), ball(0.06, '#ffd23f', [0, 0.35, 0])], 40), stone: batch([ball([0.5, 0.3, 0.4], W, [0, 0.12, 0], [0, 0, 0], 8), ball([0.26, 0.2, 0.26], W, [0.45, 0.06, 0.2], [0, 0, 0], 8)], 14), tree: batch([tube(0.28, 0.42, 1.4, '#8a5a38', [0, 0.7, 0], [0, 0, 0], 10), cone(1.4, 1.7, W, [0, 1.9, 0], [0, 0, 0], 10), cone(1.1, 1.5, W, [0, 2.8, 0], [0, 0, 0], 10), cone(0.75, 1.2, W, [0, 3.6, 0], [0, 0, 0], 10)], 26),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
/** Tono más claro para esporas y anillos. */
export const lighter = (color: string) => `#${new Color(color).lerp(new Color(W), 0.3).getHexString()}`;

/** El caracol cartero que mira la partida desde el borde. */
export class Snail {
  readonly group = new Group();
  constructor(color: string) {
    this.group.add(model(fuse([
      ball([0.26, 0.17, 0.7], '#f0d8a8', [0, 0.17, 0.1], [0, 0, 0], 16), ball([0.24, 0.3, 0.24], '#f0d8a8', [0, 0.42, 0.62], [0, 0, 0], 16), ball([0.3, 0.46, 0.46], color, [0, 0.58, -0.1], [0, 0, 0], 18), tube(0.3, 0.3, 0.64, '#fff4e0', [0, 0.6, -0.1], [0, 0, 1.571], 18), tube(0.17, 0.17, 0.68, color, [0, 0.6, -0.1], [0, 0, 1.571], 16),
      ...[-1, 1].flatMap((k) => [tube(0.03, 0.04, 0.34, '#f0d8a8', [k * 0.12, 0.8, 0.66], [0, 0, -k * 0.2], 8), ball(0.1, W, [k * 0.16, 0.99, 0.68]), ball(0.055, INK, [k * 0.155, 0.99, 0.75]), ball([0.05, 0.03, 0.02], '#ff9a90', [k * 0.13, 0.4, 0.83])]), ...[-1, 0, 1].map((i) => ball([0.03, 0.017, 0.02], INK, [i * 0.045, 0.36 + Math.abs(i) * 0.014, 0.86])), box([0.3, 0.2, 0.07], '#3a7ac8', [0.2, 0.3, 0.42], [0, 0.6, 0]),
    ])));
  }
}
