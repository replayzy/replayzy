import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const BLACK = '#17171f';
const SNOW = '#fbfbff';
/** Todo en blanco y negro salvo un color de acento por barrio. */
export const MOODS: readonly Mood[] = [
  { sky: '#3a3f58', above: '#ffffff', below: '#7a7f98', sun: '#ffffff', ambient: 2, power: 2 },
  { sky: '#c8d0dc', above: '#ffffff', below: '#a8b0c4', sun: '#ffffff', ambient: 2, power: 1.9 },
  { sky: '#4a3a54', above: '#ffffff', below: '#8a7a94', sun: '#fff4ec', ambient: 2, power: 1.9 },
  { sky: '#1c1f34', above: '#eef0ff', below: '#5a5f80', sun: '#f0f2ff', ambient: 1.95, power: 2 },
];
export const TOWNS = [
  { name: 'Barrio Viejo', accent: '#ffc82e', tiles: ['#8a90a4', '#a4aabc'], wall: '#5a6078', roof: '#3a3f54', edge: '#2a2d3e' },
  { name: 'Tejados nevados', accent: '#ff6a5a', tiles: ['#98a4b8', '#b8c2d2'], wall: '#8a94a8', roof: '#f4f8ff', edge: '#4a5468' },
  { name: 'Barrio de las chimeneas', accent: '#ff9a3a', tiles: ['#94869e', '#ac9eb4'], wall: '#6a5a74', roof: '#463a50', edge: '#30263a' },
  { name: 'El tejado del mundo', accent: '#8affe0', tiles: ['#7078a0', '#8a92b8'], wall: '#3a4064', roof: '#262a48', edge: '#181b32' },
] as const;

/** Gato sentado; `mark` es el color de ojos y bigotes. */
const cat = (fur: string, mark: string, pupil: string): Part[] => [
  ball([0.3, 0.32, 0.28], fur, [0, 0.3, -0.04], [0, 0, 0], 16), ball([0.29, 0.25, 0.25], fur, [0, 0.7, 0.05], [0, 0, 0], 16), ...[-1, 1].flatMap((k) => [cone(0.12, 0.23, fur, [k * 0.17, 0.95, 0.03], [0, 0, -k * 0.24], 4), cone(0.06, 0.13, '#ff9ab0', [k * 0.165, 0.93, 0.085], [0, 0, -k * 0.24], 4), ball([0.09, 0.07, 0.12], fur, [k * 0.14, 0.06, 0.2]), ball([0.078, 0.085, 0.03], mark, [k * 0.11, 0.73, 0.28]), ball([0.026, 0.066, 0.02], pupil, [k * 0.11, 0.73, 0.307]), ...[0, 1].map((i) => box([0.17, 0.012, 0.012], mark, [k * 0.23, 0.63 - i * 0.035, 0.24], [0, -k * 0.5, k * (0.12 - i * 0.24)]))]),
  ball([0.032, 0.024, 0.02], '#ff8aa0', [0, 0.655, 0.3]), tube(0.045, 0.065, 0.42, fur, [0.3, 0.2, -0.22], [0.2, 0, -0.95], 8), ball([0.055, 0.12, 0.055], fur, [0.5, 0.37, -0.25], [0, 0, -0.2]),
];
const WEAR: Record<string, () => Part[]> = {
  collar: () => [tube(0.24, 0.25, 0.06, '#e8404a', [0, 0.5, 0.02], [0, 0, 0], 18), ball(0.065, '#ffc82e', [0, 0.47, 0.27])],
  pajarita: () => [...[-1, 1].map((k) => cone(0.09, 0.16, '#e8404a', [k * 0.09, 0.48, 0.28], [0, 0, k * 1.57], 4)), ball(0.04, '#ff8a90', [0, 0.48, 0.3])],
  gafas: () => [...[-1, 1].map((k) => tube(0.1, 0.1, 0.03, '#2a6ac0', [k * 0.115, 0.735, 0.31], [Math.PI / 2, 0, 0], 16)), box([0.3, 0.025, 0.03], '#3a8ae0', [0, 0.79, 0.3])],
  gorro: () => [ball([0.27, 0.17, 0.25], '#4ab88a', [0, 0.89, 0.02]), tube(0.27, 0.28, 0.07, '#d8fff0', [0, 0.85, 0.03], [0, 0, 0], 18), ball(0.08, W, [0, 1.08, 0.02])],
  capa: () => [ball([0.36, 0.4, 0.1], '#8a5ae0', [0, 0.3, -0.26], [0.15, 0, 0]), box([0.44, 0.09, 0.03], '#8a5ae0', [0, 0.75, 0.285]), ...[-1, 1].map((k) => ball([0.05, 0.04, 0.02], W, [k * 0.11, 0.75, 0.31]))],
  chistera: () => [tube(0.27, 0.27, 0.03, '#2a2a3a', [0, 0.92, 0.02], [0, 0, 0], 18), tube(0.18, 0.16, 0.3, '#2a2a3a', [0, 1.07, 0.02], [0, 0, 0], 18), tube(0.175, 0.17, 0.07, '#e8404a', [0, 0.97, 0.02], [0, 0, 0], 18)],
  pirata: () => [ball([0.29, 0.14, 0.26], '#ff8a3a', [0, 0.87, 0.02]), tube(0.095, 0.095, 0.03, '#3a3a4a', [0.11, 0.73, 0.31], [Math.PI / 2, 0, 0], 16), box([0.5, 0.025, 0.02], '#3a3a4a', [0, 0.79, 0.29], [0, 0, 0.25])],
  rey: () => [tube(0.17, 0.15, 0.09, '#ffd23f', [0, 0.95, 0.02], [0, 0, 0], 16), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.13, '#ffd23f', [Math.sin(i * 1.2566) * 0.14, 1.04, 0.02 + Math.cos(i * 1.2566) * 0.14], [0, 0, 0], 4)), ball(0.03, '#e8404a', [0, 0.95, 0.18])],
};
/** Lo que lleva cada rival, en orden. */
const FOES: readonly (() => Part[])[] = [
  () => [ball(0.05, '#ffb04a', [0.1, 0.58, 0.29]), ball(0.035, '#ffb04a', [-0.08, 0.55, 0.3])], () => [ball([0.42, 0.34, 0.38], SNOW, [0, 0.32, -0.02])],
  () => [-1, 1].map((k) => ball([0.14, 0.05, 0.04], '#8a8a9a', [k * 0.12, 0.6, 0.3], [0, 0, -k * 0.35])), () => [ball([0.3, 0.06, 0.28], '#5ab8ff', [0, 0.5, 0.03]), box([0.08, 0.26, 0.05], '#5ab8ff', [0.14, 0.38, 0.27])],
  () => [...[-0.16, -0.08, 0, 0.08, 0.16].map((x) => ball(0.04, '#ffe0f0', [x, 0.49 - Math.abs(x) * -0.2, 0.26])), ball([0.22, 0.05, 0.2], '#d85a9a', [0.05, 0.93, 0], [0, 0, -0.2])], () => [ball([0.3, 0.13, 0.26], '#3a3f58', [0, 0.92, 0]), box([0.44, 0.14, 0.04], '#3a3f58', [0, 0.95, 0.18]), ball([0.05, 0.05, 0.02], W, [0, 0.96, 0.21])],
  () => [ball([0.12, 0.46, 0.12], SNOW, [0, 0.45, -0.05]), tube(0.1, 0.1, 0.1, '#4ab88a', [0, 0.49, 0.03])], () => [tube(0.3, 0.3, 0.03, '#a8764a', [0, 0.9, 0.02], [0, 0, 0], 18), ball([0.2, 0.15, 0.2], '#a8764a', [0, 0.98, 0]), tube(0.09, 0.09, 0.02, '#8ad8ff', [0.34, 0.42, 0.25], [1.57, 0, 0], 14), tube(0.018, 0.018, 0.2, '#7a4a2a', [0.34, 0.26, 0.25])],
  () => [ball([0.2, 0.09, 0.19], '#ffe8f0', [0, 0.93, 0]), ball([0.13, 0.08, 0.12], '#ffd0e0', [0, 1.02, 0]), ball(0.05, '#e8404a', [0, 1.11, 0])], () => [...[-1, 0, 1].map((k) => cone(0.045, 0.14, '#a8c8ff', [k * 0.09, 0.98, 0.04], [0, 0, -k * 0.25], 4)), tube(0.24, 0.26, 0.04, '#a8c8ff', [0, 0.5, 0.02], [0, 0, 0], 16)],
  () => [box([0.42, 0.03, 0.42], '#2a2a3a', [0, 0.98, 0]), tube(0.16, 0.18, 0.09, '#2a2a3a', [0, 0.93, 0]), ...[-1, 1].map((k) => tube(0.1, 0.1, 0.015, '#c8a04a', [k * 0.115, 0.73, 0.32], [1.57, 0, 0], 16))], () => [box([0.1, 0.03, 0.03], '#ffd23f', [0, 0.86, 0.27], [0, 0, 0.9]), box([0.1, 0.03, 0.03], '#ffd23f', [0.05, 0.92, 0.25], [0, 0, 0.9]), box([0.52, 0.06, 0.5], '#ff6a3a', [0, 0.82, 0.02])],
  () => [ball([0.36, 0.14, 0.34], '#e0e8ff', [0, 0.1, -0.02]), ...[-1, 1].map((k) => ball([0.09, 0.1, 0.03], '#8ab0ff', [k * 0.11, 0.73, 0.285]))], () => [tube(0.16, 0.14, 0.1, '#ffd23f', [0, 0.95, 0.02]), ...[0, 1, 2, 3, 4].map((i) => ball(0.04, '#8a5ae0', [Math.sin(i * 1.2566) * 0.14, 1.03, 0.02 + Math.cos(i * 1.2566) * 0.14])), ball([0.36, 0.38, 0.1], '#8a5ae0', [0, 0.28, -0.27])],
  () => [box([0.16, 0.03, 0.02], '#e8404a', [0.1, 0.84, 0.27], [0, 0, -0.6]), box([0.16, 0.03, 0.02], '#e8404a', [0.1, 0.84, 0.27], [0, 0, 0.9]), tube(0.09, 0.09, 0.02, '#3a3a4a', [-0.11, 0.73, 0.31], [1.57, 0, 0], 14)], () => [ball([0.2, 0.2, 0.04], '#fff0a8', [0, 1.14, -0.06]), ball([0.17, 0.17, 0.06], SNOW, [0.07, 1.18, -0.05]), ...[-1, 1].map((k) => ball([0.07, 0.08, 0.03], '#fff0a8', [k * 0.11, 0.73, 0.29]))],
];
export class BigCat {
  readonly group = new Group();
  constructor(side: 1 | 2, wear: string | number) {
    const parts = side === 1 ? cat(BLACK, '#ffffff', BLACK) : cat(SNOW, '#26262e', SNOW);
    this.group.add(model(fuse([...parts, ...(typeof wear === 'string' ? WEAR[wear] ?? WEAR.collar! : FOES[wear]!)()])));
  }
}

export class Rooftop extends World {
  readonly bits;
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 40, far: 90, sun: [-7, 14, 7], shadow: 11 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const small: Part[] = skin === 'capa' || skin === 'chistera' || skin === 'gorro' || skin === 'rey' || skin === 'pirata' ? [] : (WEAR[skin] ?? WEAR.collar!)();
    this.bits = {
      black: batch([...cat(BLACK, '#ffffff', BLACK), ...small, ...(small.length === 0 ? [tube(0.24, 0.25, 0.06, '#ffc82e', [0, 0.5, 0.02])] : [])], 64), white: batch(cat(SNOW, '#26262e', SNOW), 64),
      tile: batch([box([0.95, 0.24, 0.95], W, [0, -0.12, 0]), box([0.83, 0.03, 0.83], '#ffffff', [0, 0.005, 0])], 64), chimney: batch([box([0.7, 0.95, 0.7], '#8a8f9f', [0, 0.45, 0]), ...[0, 1, 2].map((i) => box([0.72, 0.03, 0.72], '#6a6f80', [0, 0.2 + i * 0.25, 0])), box([0.84, 0.14, 0.84], '#c8ccd8', [0, 0.96, 0]), tube(0.2, 0.24, 0.24, '#4a4e60', [0, 1.12, 0])], 20), puff: batch([ball(0.2, W, [0, 0, 0], [0, 0, 0], 10)], 60, glow(0.5)), paw: batch([ball([0.12, 0.03, 0.1], W, [0, 0, 0.05]), ...[[-0.13, -0.03], [-0.05, -0.1], [0.05, -0.1], [0.13, -0.03]].map(([x, z]) => ball([0.042, 0.03, 0.05], W, [x!, 0, z!]))], 40, glow()), fish: batch([ball([0.24, 0.12, 0.09], '#a8c0dc', [0, 0, 0]), ball([0.09, 0.12, 0.04], '#8aa4c4', [-0.27, 0, 0]), ball([0.03, 0.03, 0.02], BLACK, [0.14, 0.03, 0.08]), ball([0.18, 0.05, 0.08], '#e8f0fa', [0.03, -0.05, 0.03])], 20), box: batch([box([0.82, 0.42, 0.06], '#d0a06a', [0, 0.21, 0.4]), box([0.82, 0.42, 0.06], '#c0905a', [0, 0.21, -0.4]), ...[-1, 1].flatMap((k) => [box([0.06, 0.42, 0.82], '#c8986a', [k * 0.4, 0.21, 0]), box([0.05, 0.03, 0.4], '#e0b888', [k * 0.5, 0.42, 0], [0, 0, k * -0.5])]), box([0.24, 0.12, 0.02], '#fff6e0', [0.15, 0.22, 0.44])], 30), mouse: batch([ball([0.13, 0.12, 0.2], '#b8bcc8', [0, 0.12, 0]), ...[-1, 1].map((k) => ball([0.07, 0.07, 0.03], '#ffb0c0', [k * 0.08, 0.24, 0.08])), ball(0.03, BLACK, [0, 0.12, 0.2]), tube(0.012, 0.012, 0.3, '#ffb0c0', [0, 0.08, -0.3], [1.57, 0, 0], 5)], 1), ring: batch(Array.from({ length: 4 }, (_, i) => box([0.94, 0.05, 0.07], W, [Math.sin(i * 1.5708) * 0.44, 0, Math.cos(i * 1.5708) * 0.44], [0, i * 1.5708, 0])), 70, glow()),
      slab: batch([box([1, 1, 1], W)], 14), house: batch([box([3.4, 6, 3.4], W, [0, -3, 0]), ...[-1, 1].flatMap((k) => [0, 1].map((i) => box([0.6, 0.8, 0.06], '#ffffff', [k * 0.8, -1.2 - i * 1.6, 1.71])))], 30), windows: batch([-1, 1].flatMap((k) => [0, 1].map((i) => box([0.44, 0.62, 0.06], W, [k * 0.8, -1.2 - i * 1.6, 1.73]))), 30, glow()), roof: batch([cone(2.75, 1.7, W, [0, 0.85, 0], [0, Math.PI / 4, 0], 4), box([0.4, 1, 0.4], '#a8aebe', [0.7, 0.9, 0.2])], 30), moon: batch([ball(4, W, [0, 0, 0], [0, 0, 0], 30), ...[[-1.4, 1, 0.9], [1.2, -0.6, 1.1], [0.4, 1.8, 0.6]].map(([x, y, r]) => ball([r!, r!, 0.2], '#d8dce8', [x!, y!, 3.5]))], 1, glow()), lamp: batch([ball(0.12, W, [0, 0, 0], [0, 0, 0], 8)], 60, glow()), snow: batch([ball(0.07, W, [0, 0, 0], [0, 0, 0], 6)], 70, glow(0.9)), perch: batch([box([1.5, 1.5, 1.3], '#9298aa', [0, -0.75, 0]), ...[0, 1, 2].map((i) => box([1.53, 0.05, 1.33], '#747a8c', [0, -0.35 - i * 0.4, 0])), box([1.75, 0.2, 1.55], W, [0, 0, 0])], 2),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
