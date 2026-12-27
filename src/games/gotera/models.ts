import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#16305c';
export const COLD = '#4ac8ff';
export const HOT = '#ff6a4a';
export const MIXED = '#a86ad0';
export const MOODS: readonly Mood[] = [
  { sky: '#a8dcf0', above: '#ffffff', below: '#9ab8d8', sun: '#fff8e8', ambient: 2, power: 2 },
  { sky: '#ffd8a0', above: '#fff8f0', below: '#d0a888', sun: '#fff0d0', ambient: 2, power: 2 },
  { sky: '#a8e0c0', above: '#ffffff', below: '#8ab888', sun: '#fff4d0', ambient: 2, power: 2.1 },
  { sky: '#3a6aa8', above: '#f0f8ff', below: '#6a88b0', sun: '#fff0d8', ambient: 1.95, power: 2.1 },
  { sky: '#d8a8d0', above: '#fff4fc', below: '#b088b8', sun: '#ffe8d8', ambient: 2, power: 2 },
];
export const ROOMS = [
  { floor: ['#e8f4fa', '#c8e2f0'], bed: '#2a5a94', plate: '#3a70b0', rim: '#ffd84a', thing: 0 },
  { floor: ['#fff0d8', '#f0c890'], bed: '#7a3a2a', plate: '#985040', rim: '#ffd84a', thing: 1 },
  { floor: ['#8ace6a', '#7cc05c'], bed: '#4a3424', plate: '#6a4c34', rim: '#e8b070', thing: 2 },
  { floor: ['#c88a50', '#b87a42'], bed: '#1c3a64', plate: '#2a5084', rim: '#f0f4f8', thing: 3 },
  { floor: ['#f4e0f0', '#e0bcdc'], bed: '#5a3468', plate: '#74468a', rim: '#ffd84a', thing: 4 },
] as const;
const eyes = (y: number, z: number, x = 0.07, r = 0.035): Part[] => [-1, 1].flatMap((k) => [ball([r, r * 1.3, r * 0.6], INK, [k * x, y, z]), ball(r * 0.35, W, [k * x - 0.01, y + r * 0.5, z + r * 0.5])]);

/** Los clientes de cada boca: unos quieren agua fría y otros, caliente. */
const GUESTS: readonly Part[][] = [
  // Fría: pato, flor, pez en su pecera, rana.
  [ball([0.24, 0.17, 0.27], '#ffd84a', [0, 0.28, -0.02]), ball(0.17, '#ffd84a', [0, 0.52, 0.06]), cone(0.07, 0.13, '#ff8a2a', [0, 0.49, 0.26], [1.57, 0, 0], 8), ...eyes(0.56, 0.2), cone(0.07, 0.16, '#ffc82a', [0, 0.36, -0.28], [-0.9, 0, 0], 6)],
  [tube(0.2, 0.15, 0.22, '#e8844a', [0, 0.18, 0]), tube(0.03, 0.03, 0.3, '#4ab85a', [0, 0.4, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.1, 0.1, 0.05], '#ff7ab4', [Math.sin(i * 1.047) * 0.15, 0.62 + Math.cos(i * 1.047) * 0.15, 0.02])), ball([0.12, 0.12, 0.09], '#ffe27a', [0, 0.62, 0.05]), ...eyes(0.64, 0.13, 0.045, 0.025), ball([0.12, 0.05, 0.06], '#4ab85a', [0.12, 0.36, 0], [0, 0, 0.5])],
  [tube(0.26, 0.2, 0.3, '#c8f0ff', [0, 0.26, 0]), tube(0.25, 0.25, 0.03, '#6ac8f0', [0, 0.41, 0]), ball([0.14, 0.12, 0.17], '#ff8a3a', [0, 0.52, 0.02]), cone(0.1, 0.14, '#ffb03a', [0, 0.56, -0.2], [-1.57, 0, 0], 4), ...eyes(0.56, 0.15, 0.06, 0.03)],
  [ball([0.23, 0.17, 0.2], '#5ac85a', [0, 0.27, 0]), ball([0.2, 0.15, 0.17], '#5ac85a', [0, 0.45, 0.05]), ...[-1, 1].flatMap((k) => [ball(0.075, W, [k * 0.1, 0.58, 0.09]), ball(0.04, INK, [k * 0.1, 0.59, 0.15]), ball([0.08, 0.04, 0.12], '#4ab04a', [k * 0.2, 0.14, 0.12])]), box([0.18, 0.018, 0.02], INK, [0, 0.42, 0.22])],
  // Caliente: taza, oso en la bañera, tetera, gato friolero.
  [tube(0.21, 0.16, 0.32, W, [0, 0.28, 0], [0, 0, 0], 18), tube(0.19, 0.19, 0.02, '#a85a3a', [0, 0.44, 0]), ball([0.05, 0.11, 0.1], W, [0.24, 0.3, 0]), ...eyes(0.31, 0.19, 0.065, 0.032), ball([0.05, 0.02, 0.02], '#ff8a8a', [0, 0.23, 0.18])],
  [ball([0.3, 0.17, 0.25], W, [0, 0.22, 0]), ball([0.26, 0.05, 0.21], '#e0f4ff', [0, 0.34, 0]), ball(0.17, '#a8704a', [0, 0.5, 0]), ...[-1, 1].map((k) => ball(0.06, '#a8704a', [k * 0.13, 0.63, 0])), ball([0.08, 0.06, 0.05], '#e8c8a0', [0, 0.46, 0.14]), ball(0.025, INK, [0, 0.48, 0.19]), ...eyes(0.55, 0.15, 0.065, 0.026)],
  [ball([0.24, 0.21, 0.22], '#e84a6a', [0, 0.3, 0]), ball([0.12, 0.05, 0.12], '#ffd84a', [0, 0.5, 0]), ball(0.04, '#ffd84a', [0, 0.57, 0]), tube(0.03, 0.055, 0.22, '#e84a6a', [-0.28, 0.36, 0], [0, 0, 0.8]), ...eyes(0.34, 0.2, 0.07, 0.032), ball([0.05, 0.02, 0.02], W, [0, 0.25, 0.21])],
  [ball([0.21, 0.2, 0.19], '#8a94a8', [0, 0.24, 0]), ball([0.18, 0.16, 0.16], '#8a94a8', [0, 0.48, 0.04]), ...[-1, 1].map((k) => cone(0.07, 0.13, '#8a94a8', [k * 0.11, 0.64, 0.03], [0, 0, -k * 0.2], 4)), tube(0.18, 0.2, 0.1, '#ff6a4a', [0, 0.37, 0.02], [0, 0, 0], 14), ...eyes(0.5, 0.19, 0.07, 0.03), ball(0.022, '#ff9ab0', [0, 0.45, 0.2])],
];
const WEAR: Record<string, () => Part[]> = {
  gorra: () => [ball([0.34, 0.2, 0.33], '#e5484d', [0, 1.08, 0]), box([0.42, 0.05, 0.3], '#c83238', [0, 1.02, 0.36]), ball(0.05, W, [0, 1.12, 0.32])], pato: () => [tube(0.55, 0.55, 0.17, '#ff9a2a', [0, 0.42, 0], [0, 0, 0], 20), ball(0.14, '#ff9a2a', [0, 0.62, 0.5]), cone(0.05, 0.1, '#e5484d', [0, 0.6, 0.66], [1.57, 0, 0], 8)],
  buzo: () => [...[-1, 1].map((k) => tube(0.15, 0.15, 0.08, '#2a4a7a', [k * 0.16, 0.8, 0.4], [1.57, 0, 0], 16)), tube(0.045, 0.045, 0.6, '#ff8a3a', [0.47, 1, 0.1]), ball(0.06, W, [0.47, 1.3, 0.1])], chef: () => [tube(0.27, 0.25, 0.2, W, [0, 1.1, 0], [0, 0, 0], 16), ...[0, 1, 2, 3].map((i) => ball(0.17, W, [Math.sin(i * 1.57) * 0.15, 1.27, Math.cos(i * 1.57) * 0.15]))],
  capitan: () => [ball([0.33, 0.16, 0.32], W, [0, 1.12, 0]), tube(0.32, 0.32, 0.08, '#1c3a7a', [0, 1.04, 0], [0, 0, 0], 18), box([0.4, 0.04, 0.2], INK, [0, 1, 0.33]), ball(0.06, '#ffd84a', [0, 1.13, 0.32])], flor: () => [...[0, 1, 2, 3, 4].map((i) => ball([0.12, 0.05, 0.12], '#ff8ac0', [0.2 + Math.sin(i * 1.257) * 0.13, 1.1, 0.12 + Math.cos(i * 1.257) * 0.13])), ball(0.08, '#ffe27a', [0.2, 1.13, 0.12]), ball([0.2, 0.04, 0.1], '#5ac86a', [-0.12, 1.12, 0], [0, 0.4, 0.2])],
  lava: () => [-1, 0, 1].map((k) => cone(0.12, 0.34 - Math.abs(k) * 0.1, k ? '#ffb03a' : '#ffd84a', [k * 0.17, 1.2 - Math.abs(k) * 0.07, 0], [0, 0, -k * 0.4], 8)), hielo: () => [-2, -1, 0, 1, 2].map((k) => cone(0.08, 0.34 - Math.abs(k) * 0.07, '#bff4ff', [k * 0.13, 1.18 - Math.abs(k) * 0.05, 0], [0, 0, -k * 0.25], 5)),
};
/** Gota, la fontanera: una gota de agua con llave inglesa. */
export class Drop {
  readonly group = new Group();
  constructor(skin: string, color: string) {
    this.group.add(model(fuse([
      ball([0.46, 0.44, 0.43], color, [0, 0.55, 0], [0, 0, 0], 24), cone(0.37, 0.6, color, [0, 0.98, 0], [0, 0, 0], 24), ball([0.1, 0.17, 0.04], W, [-0.24, 0.72, 0.34], [0, -0.5, 0.3]),
      ...[-1, 1].flatMap((k) => [ball([0.11, 0.13, 0.06], W, [k * 0.15, 0.68, 0.38]), ball([0.055, 0.075, 0.04], INK, [k * 0.14, 0.68, 0.43]), ball([0.07, 0.045, 0.03], '#ff9ab0', [k * 0.28, 0.53, 0.35]), ball([0.15, 0.09, 0.2], INK, [k * 0.19, 0.09, 0.06]), ball(0.1, color, [k * 0.5, 0.5, 0.12])]),
      ball([0.09, 0.05, 0.03], INK, [0, 0.5, 0.43]), ball([0.06, 0.03, 0.02], '#ff7a8a', [0, 0.485, 0.45]),
      box([0.09, 0.55, 0.06], '#c8d0dc', [0.62, 0.68, 0.16], [0, 0, -0.3]), tube(0.13, 0.13, 0.06, '#c8d0dc', [0.71, 0.97, 0.16], [1.57, 0, 0], 6), box([0.09, 0.14, 0.08], INK, [0.74, 1.06, 0.16], [0, 0, -0.3]), ...(WEAR[skin] ?? WEAR.gorra!)(),
    ])));
  }
}

export class House extends World {
  readonly bits;
  readonly guests: Batch[];
  constructor() {
    super({ mood: MOODS[0]!, near: 40, far: 90, sun: [-5, 13, 6], shadow: 11 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.guests = GUESTS.map((parts) => batch(parts, 26));
    this.bits = {
      slab: batch([box([1, 1, 1], W)], 8), tile: batch([box([1.94, 0.2, 1.94], W, [0, -0.1, 0])], 220), plate: batch([box([0.95, 0.08, 0.95], W, [0, -0.04, 0]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ball([0.035, 0.02, 0.035], '#c8d4e4', [a! * 0.4, 0.005, b! * 0.4], [0, 0, 0], 6))], 49), stone: batch([ball([0.42, 0.36, 0.4], W, [0, 0.12, 0], [0, 0, 0], 7), ball([0.22, 0.2, 0.2], W, [0.24, 0.08, 0.24], [0, 0, 0], 6)], 10),
      arm: batch([tube(0.15, 0.15, 0.4, W, [0, 0.2, 0.27], [1.57, 0, 0], 14)], 130), flange: batch([tube(0.21, 0.21, 0.1, W, [0, 0.2, 0.44], [1.57, 0, 0], 14)], 130), hub: batch([ball(0.17, W, [0, 0.2, 0], [0, 0, 0], 14)], 49), bolt: batch([ball([0.24, 0.12, 0.24], '#9a5a34', [0, 0.3, 0], [0, 0, 0], 10), ...[0, 1, 2, 3].map((i) => ball(0.05, '#6a3a20', [Math.sin(i * 1.57 + 0.78) * 0.17, 0.38, Math.cos(i * 1.57 + 0.78) * 0.17], [0, 0, 0], 6))], 12), gear: batch([tube(0.22, 0.22, 0.09, W, [0, 0.4, 0], [0, 0, 0], 18), ...Array.from({ length: 8 }, (_, i) => box([0.1, 0.09, 0.1], W, [Math.sin(i * 0.785) * 0.25, 0.4, Math.cos(i * 0.785) * 0.25], [0, i * 0.785, 0])), tube(0.09, 0.09, 0.11, '#5a4a3a', [0, 0.4, 0], [0, 0, 0], 12)], 14),
      wheel: batch([tube(0.26, 0.3, 0.3, '#c8d0dc', [0, 0.2, 0], [0, 0, 0], 18), tube(0.06, 0.06, 0.3, '#8a94a8', [0, 0.45, 0]), ...Array.from({ length: 12 }, (_, i) => ball(0.075, W, [Math.sin(i * 0.5236) * 0.3, 0.6, Math.cos(i * 0.5236) * 0.3], [0, 0, 0], 8)), box([0.56, 0.05, 0.07], W, [0, 0.6, 0]), box([0.07, 0.05, 0.56], W, [0, 0.6, 0])], 2), base: batch([tube(0.36, 0.4, 0.14, W, [0, 0.07, 0], [0, 0, 0], 22), tube(0.29, 0.29, 0.02, '#f4faff', [0, 0.145, 0], [0, 0, 0], 22)], 26),
      drip: batch([ball([0.07, 0.09, 0.07], W, [0, 0, 0], [0, 0, 0], 8)], 160, glow()), puddle: batch([ball([0.3, 0.015, 0.26], W, [0, 0, 0], [0, 0, 0], 16)], 60, glow(0.55)), bead: batch([ball(0.07, W, [0, 0, 0], [0, 0, 0], 8)], 140, glow()), ring: batch(Array.from({ length: 4 }, (_, i) => box([0.98, 0.04, 0.06], W, [Math.sin(i * 1.5708) * 0.47, 0, Math.cos(i * 1.5708) * 0.47], [0, i * 1.5708, 0])), 4, glow()), steam: batch([ball(0.13, W, [0, 0, 0], [0, 0, 0], 8)], 60, glow(0.4)), heart: batch([ball([0.09, 0.09, 0.05], '#ff5a7a', [-0.055, 0.04, 0]), ball([0.09, 0.09, 0.05], '#ff5a7a', [0.055, 0.04, 0]), cone(0.125, 0.18, '#ff5a7a', [0, -0.07, 0], [Math.PI, 0, 0], 8)], 26, { shadow: false }),
      tub: batch([ball([1.5, 0.75, 0.9], W, [0, 0.55, 0]), ball([1.3, 0.14, 0.75], '#bff0ff', [0, 1.16, 0]), ...[-0.8, -0.2, 0.5, 0.9].map((x, i) => ball(0.24 + (i % 2) * 0.1, '#ffffff', [x, 1.25, (i % 2) * 0.3 - 0.1])), ...[-1, 1].map((k) => ball(0.16, '#ffd84a', [k * 0.9, 0.05, 0.4])), tube(0.06, 0.06, 0.8, '#c8d0dc', [1.35, 1.4, 0])], 4), stove: batch([box([2, 1.5, 1.5], '#e84a5a', [0, 0.75, 0]), box([1.3, 0.7, 0.08], '#3a2a34', [0, 0.65, 0.76]), box([1.1, 0.5, 0.09], '#ffb03a', [0, 0.65, 0.77]), tube(0.5, 0.45, 0.6, '#c8d0dc', [0.3, 1.8, 0], [0, 0, 0], 18), ball([0.5, 0.1, 0.5], '#8a94a8', [0.3, 2.13, 0]), ball(0.09, '#e84a5a', [0.3, 2.25, 0]), ...[-1, 0, 1].map((k) => ball(0.09, W, [k * 0.5, 1.25, 0.77]))], 4), tree: batch([tube(0.16, 0.22, 1, '#8a5a34', [0, 0.5, 0]), ball(0.9, '#4ab05a', [0, 1.6, 0], [0, 0, 0], 12), ball(0.6, '#5ac068', [0.5, 1.3, 0.3], [0, 0, 0], 10), ...[[0.3, 1.9, 0.75], [-0.5, 1.5, 0.7], [0.75, 1.3, 0.75]].map(([x, y, z]) => ball(0.13, '#ff5a6a', [x!, y!, z!]))], 4), barrel: batch([ball([0.75, 0.95, 0.75], '#c8803a', [0, 0.85, 0], [0, 0, 0], 18), ...[0.4, 1.3].map((y) => tube(0.73, 0.73, 0.12, '#5a6478', [0, y, 0], [0, 0, 0], 20)), tube(0.55, 0.55, 0.1, '#e0a060', [0, 1.66, 0], [0, 0, 0], 18), tube(0.4, 0.4, 0.22, '#ff5a4a', [1, 0.42, 0.4], [1.3, 0, 0], 20), tube(0.2, 0.2, 0.24, '#fff', [1, 0.42, 0.4], [1.3, 0, 0], 16)], 4), spa: batch([tube(1.2, 1.3, 0.7, '#c88ad0', [0, 0.35, 0], [0, 0, 0], 24), tube(1.05, 1.05, 0.06, '#a8f0ff', [0, 0.72, 0], [0, 0, 0], 24), ...[0, 1, 2, 3, 4].map((i) => ball(0.13 + (i % 3) * 0.05, W, [Math.sin(i * 2.4) * 0.6, 0.76, Math.cos(i * 2.4) * 0.6])), ball(0.3, '#ffb0c8', [0.4, 1, 0]), ...eyes(1.05, 0.29, 0.1, 0.04).map((part) => part.translate(0.4, 0, 0))], 4),
    };
  }
  get things() { const { tub, stove, tree, barrel, spa } = this.bits; return [tub, stove, tree, barrel, spa]; }
  private get all() { return [...Object.values(this.bits), ...this.guests]; }
  begin() { for (const b of this.all) b.begin(); }
  flush() { for (const b of this.all) b.flush(); }
}
