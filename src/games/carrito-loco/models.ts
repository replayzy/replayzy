import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Block, Good } from './shop';

const INK = '#201a3d';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#ffe9a8', above: '#ffffff', below: '#e8c078', sun: '#fff4d8', ambient: 2, power: 2 },
  { sky: '#b8e8ff', above: '#ffffff', below: '#8fc0e8', sun: '#f0faff', ambient: 2.05, power: 1.9 },
  { sky: '#ffc8e4', above: '#ffffff', below: '#d898d8', sun: '#fff0fa', ambient: 2, power: 2 },
  { sky: '#c0f0c0', above: '#ffffff', below: '#7fb860', sun: '#fffbd0', ambient: 1.95, power: 2.1 },
];
export const SHOP = [
  { floor: ['#fff3d0', '#ffe2a0'], shelf: '#e4002b', goods: ['#ff6a4a', '#ffc23f', '#7fc84a', '#ff9a3a', '#c84a7a'], sign: '#e4002b' },
  { floor: ['#eef9ff', '#cfeaf8'], shelf: '#0072ce', goods: ['#8fd8ff', '#ffffff', '#5aa8f0', '#ffd0e0', '#b8f0e0'], sign: '#0072ce' },
  { floor: ['#fff0fa', '#ffd0ea'], shelf: '#9a4ad8', goods: ['#ff5aa8', '#5ad0ff', '#ffe04a', '#8aff9a', '#ff8a3a'], sign: '#9a4ad8' },
  { floor: ['#e8f8d8', '#c8e8b0'], shelf: '#3f9a4a', goods: ['#ff7a9a', '#ffd23f', '#5ac86a', '#c88aff', '#ff9a5a'], sign: '#3f9a4a' },
] as const;

export const FOOD: Record<Good, () => Part[]> = {
  tomate: () => [ball([0.42, 0.37, 0.42], '#f0392b'), ...[0, 1, 2, 3, 4].map((i) => ball([0.17, 0.04, 0.07], '#3f9a4a', [Math.cos(i * 1.257) * 0.13, 0.37, Math.sin(i * 1.257) * 0.13], [0, -i * 1.257, 0])), tube(0.03, 0.03, 0.14, '#3f9a4a', [0, 0.42, 0])],
  leche: () => [box([0.5, 0.68, 0.5], W, [0, -0.05, 0]), box([0.52, 0.24, 0.52], '#3f8ae8', [0, -0.12, 0]), box([0.5, 0.26, 0.28], '#3f8ae8', [0, 0.36, 0]), box([0.5, 0.1, 0.08], W, [0, 0.52, 0])],
  pan: () => [ball([0.62, 0.27, 0.27], '#e0953a'), ...[-0.3, 0, 0.3].map((x) => box([0.07, 0.07, 0.4], '#ffdf9a', [x, 0.23, 0], [0, 0.5, 0]))],
  queso: () => [tube(0.5, 0.5, 0.4, '#ffc82e', [0, 0, 0], [0, 0, 0], 3), tube(0.52, 0.52, 0.1, '#ff9a2e', [0, -0.2, 0], [0, 0, 0], 3), ball(0.09, '#e09a1a', [0.1, 0.05, 0.22]), ball(0.07, '#e09a1a', [-0.12, -0.04, 0.24])],
  plátano: () => [-0.42, -0.21, 0, 0.21, 0.42].map((x) => ball([0.18, 0.15, 0.15], '#ffd92e', [x, x * x * 1.4 - 0.1, 0], [0, 0, x * 1.8])).concat([ball(0.08, '#7a5a2a', [0.55, 0.24, 0]), ball(0.07, '#7a5a2a', [-0.56, 0.22, 0])]),
  huevos: () => [box([0.92, 0.2, 0.5], '#b8a0d8', [0, -0.15, 0]), ...[-0.3, 0, 0.3].flatMap((x) => [ball([0.13, 0.19, 0.13], '#fff3e0', [x, 0.05, 0.12]), ball([0.13, 0.19, 0.13], '#ffe0c0', [x, 0.05, -0.12])])],
  pescado: () => [ball([0.5, 0.25, 0.16], '#4aa8d8'), ball([0.42, 0.12, 0.155], '#d8f0ff', [0.02, -0.1, 0.01]), cone(0.22, 0.34, '#2f7fb8', [-0.58, 0, 0], [0, 0, -Math.PI / 2], 4), ball(0.06, W, [0.3, 0.06, 0.13]), ball(0.035, INK, [0.32, 0.06, 0.17])],
  piña: () => [ball([0.3, 0.42, 0.3], '#e8a82e', [0, -0.1, 0], [0, 0, 0], 8), ...[0, 1, 2, 3, 4, 5].map((i) => cone(0.09, 0.44, '#3f9a4a', [Math.cos(i * 1.05) * 0.11, 0.44, Math.sin(i * 1.05) * 0.11], [Math.sin(i * 1.05) * 0.4, 0, -Math.cos(i * 1.05) * 0.4], 4))],
};
const BLOCKS: Record<Block, () => Part[]> = {
  spill: () => [ball([1.05, 0.05, 0.8], '#7fd8ff', [0, 0.04, 0]), ball([0.5, 0.055, 0.42], '#c8f2ff', [0.3, 0.05, 0.2]), ball([0.42, 0.05, 0.36], '#7fd8ff', [-0.9, 0.04, 0.5]), tube(0.17, 0.17, 0.5, W, [-0.4, 0.18, -0.3], [0, 0.6, Math.PI / 2])],
  crate: () => [box([1.7, 0.62, 1], '#c08a4a', [0, 0.32, 0]), ...[-0.24, 0.02, 0.26].map((y) => box([1.76, 0.1, 1.06], '#a8702f', [0, y + 0.32, 0])), ...[-0.5, -0.1, 0.3, 0.6].map((x, i) => ball(0.22, i % 2 ? '#ff8a2e' : '#7fc84a', [x, 0.68, (i % 2) * 0.3 - 0.15]))],
  sign: () => [box([0.9, 0.95, 0.08], '#ffe100', [0, 0.46, 0.2], [-0.32, 0, 0]), box([0.9, 0.95, 0.08], '#ffe100', [0, 0.46, -0.2], [0.32, 0, 0]), box([0.12, 0.4, 0.05], INK, [0, 0.54, 0.24], [-0.32, 0, 0]), ball(0.07, INK, [0, 0.24, 0.36])],
  cans: () => { const p: Part[] = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) p.push(tube(0.25, 0.25, 0.56, (i + r) % 2 ? '#e4002b' : '#0072ce', [(i - (3 - r) / 2) * 0.54, 0.29 + r * 0.58, 0], [0, 0, 0], 10), tube(0.255, 0.255, 0.2, W, [(i - (3 - r) / 2) * 0.54, 0.29 + r * 0.58, 0], [0, 0, 0], 10)); return p; },
  pallet: () => [box([1.9, 0.18, 1.2], '#a8702f', [0, 0.1, 0]), box([0.86, 0.8, 1], '#d8a060', [-0.46, 0.6, 0]), box([0.86, 0.8, 1], '#c89050', [0.46, 0.6, 0]), box([0.95, 0.72, 0.9], '#e0b070', [0.05, 1.36, 0], [0, 0.2, 0]), box([0.18, 0.82, 1.02], '#ffe100', [-0.46, 0.6, 0]), box([0.18, 0.82, 1.02], '#ffe100', [0.46, 0.6, 0]), box([0.2, 0.74, 0.92], '#ffe100', [0.05, 1.36, 0], [0, 0.2, 0])],
  granny: () => [cone(0.62, 1.2, '#5aa8a0', [0, 0.6, 0], [0, 0, 0], 10), ball([0.4, 0.4, 0.36], '#5aa8a0', [0, 1.1, 0]), ball(0.32, '#ffd0b0', [0, 1.62, 0]), ball([0.36, 0.26, 0.34], '#e8e8f0', [0, 1.8, -0.06]), ball(0.17, '#e8e8f0', [0, 2.06, -0.1]), ...[-1, 1].map((k) => tube(0.11, 0.11, 0.04, INK, [k * 0.13, 1.64, 0.3], [Math.PI / 2, 0, 0], 10)), ...[-1, 1].map((k) => tube(0.075, 0.075, 0.05, '#c8f0ff', [k * 0.13, 1.64, 0.31], [Math.PI / 2, 0, 0], 10)), box([0.44, 0.4, 0.2], '#e84a7a', [0.6, 0.66, 0.1]), tube(0.04, 0.04, 1.2, '#7a5030', [-0.56, 0.6, 0.2])],
};

interface Look { body: string; head: string; cart: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  abuela: { body: '#b85aa8', head: '#ffd0b0', cart: '#e4002b', extra: (p) => p.push(ball([0.4, 0.31, 0.4], '#eceaf4', [0, 1.98, 0.07]), ball(0.2, '#eceaf4', [0, 2.28, 0.14]), tube(0.32, 0.36, 0.12, '#ffd23f', [0, 1.4, 0], [0, 0, 0], 12)) },
  peque: { body: '#3f9fe8', head: '#ffd0a0', cart: '#ffd23f', extra: (p) => p.push(ball([0.39, 0.26, 0.39], '#ffd23f', [0, 1.98, 0]), box([0.44, 0.06, 0.32], '#ffd23f', [0, 1.92, 0.42]), box([0.5, 0.56, 0.26], '#e8392f', [0, 1.02, 0.4])) },
  chef: { body: W, head: '#e8b088', cart: '#3f9a4a', extra: (p) => p.push(tube(0.3, 0.27, 0.3, W, [0, 2.06, 0]), ball([0.42, 0.26, 0.42], W, [0, 2.32, 0]), ball([0.28, 0.12, 0.3], '#e8392f', [0, 1.38, 0])) },
  perro: { body: '#4fb86a', head: '#d89a5a', cart: '#ff8a2e', extra: (p) => p.push(...[-1, 1].map((k) => ball([0.12, 0.3, 0.19], '#8a5a30', [k * 0.4, 1.72, 0.04], [0, 0, k * 0.25])), ball([0.08, 0.34, 0.08], '#d89a5a', [0, 0.98, 0.46], [0.7, 0, 0])) },
  ninja: { body: '#2a2f45', head: '#2a2f45', cart: '#5a5a7a', extra: (p) => p.push(box([0.7, 0.12, 0.7], '#e8392f', [0, 1.86, 0]), box([0.12, 0.08, 0.5], '#e8392f', [0.1, 1.8, 0.56], [0.4, 0.3, 0]), box([0.1, 1.1, 0.1], '#c8d0e0', [0.1, 1.2, 0.4], [0, 0, 0.7])) },
  astronauta: { body: '#eef2ff', head: '#eef2ff', cart: '#ff8a2e', extra: (p) => p.push(ball(0.46, '#eef2ff', [0, 1.8, 0]), box([0.6, 0.66, 0.3], '#a8b4c8', [0, 1.1, 0.42]), box([0.14, 0.14, 0.1], '#ff8a2e', [0.15, 1.24, 0.6]), tube(0.05, 0.05, 0.3, '#ff8a2e', [0.3, 2.24, 0])) },
  dino: { body: '#4fc06a', head: '#4fc06a', cart: '#9a4ad8', extra: (p) => p.push(ball([0.36, 0.3, 0.5], '#4fc06a', [0, 1.8, -0.16]), ...[0, 1, 2, 3].map((i) => cone(0.13, 0.28, '#ffe04a', [0, 2.12 - i * 0.32, 0.22 + i * 0.1], [0.7, 0, 0], 4)), ball([0.2, 0.18, 0.6], '#4fc06a', [0, 0.72, 0.62], [-0.2, 0, 0])) },
  rey: { body: '#c8302a', head: '#ffd0a8', cart: '#ffd23f', extra: (p) => p.push(tube(0.34, 0.3, 0.2, '#ffd23f', [0, 2.1, 0], [0, 0, 0], 8), ...[0, 1, 2, 3, 4].map((i) => cone(0.08, 0.2, '#ffd23f', [Math.cos(i * 1.257) * 0.28, 2.28, Math.sin(i * 1.257) * 0.28], [0, 0, 0], 4)), tube(0.42, 0.5, 0.16, W, [0, 1.36, 0], [0, 0, 0], 12), box([0.8, 1, 0.1], '#c8302a', [0, 0.9, 0.38], [0.2, 0, 0])) },
};

/** Quien compra empuja el carro hacia -z. */
export class Shopper {
  readonly group = new Group();
  readonly body = new Group();
  private readonly legs: Mesh[];
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.abuela!;
    const cart: Part[] = [];
    const wire = '#d8e0ea';
    for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) cart.push(box([0.05, 0.75, 0.05], wire, [x, 0.98, -1.55]), box([0.05, 0.75, 0.05], wire, [x, 0.98, -0.25]));
    for (const z of [-1.3, -1.02, -0.74, -0.46]) for (const k of [-1, 1]) cart.push(box([0.05, 0.75, 0.05], wire, [k * 0.68, 0.98, z]));
    for (const y of [0.62, 1, 1.36]) for (const k of [-1, 1]) cart.push(box([0.07, 0.07, 1.4], y > 1.3 ? look.cart : wire, [k * 0.68, y, -0.9]), box([1.42, 0.07, 0.07], y > 1.3 ? look.cart : wire, [0, y, k < 0 ? -1.58 : -0.22]));
    cart.push(box([1.34, 0.07, 1.36], '#b8c4d4', [0, 0.6, -0.9]), box([1.3, 0.09, 0.09], look.cart, [0, 1.42, 0.08]), ...[-1, 1].flatMap((k) => [box([0.08, 0.5, 0.4], '#8a98ac', [k * 0.55, 1.2, -0.05], [0.5, 0, 0]), ...[-1.45, -0.35].flatMap((z) => [tube(0.15, 0.15, 0.1, INK, [k * 0.55, 0.15, z], [0, 0, Math.PI / 2], 10), box([0.07, 0.36, 0.07], '#8a98ac', [k * 0.55, 0.4, z])])]));
    this.group.add(model(fuse(cart)), this.body);
    const p: Part[] = [ball([0.38, 0.5, 0.33], look.body, [0, 1.05, 0]), ball(0.37, look.head, [0, 1.76, 0]), ...[-1, 1].flatMap((k) => [ball([0.11, 0.11, 0.4], look.body, [k * 0.38, 1.3, -0.24], [0.2, 0, 0]), ball(0.11, look.head, [k * 0.38, 1.4, -0.56]), ball(0.055, INK, [k * 0.14, 1.8, -0.34])])];
    look.extra(p);
    this.body.add(model(fuse(p)));
    this.body.position.z = 0.62;
    this.legs = [-1, 1].map((k) => { const leg = model(fuse([ball([0.12, 0.34, 0.12], INK, [0, -0.28, 0]), ball([0.14, 0.09, 0.22], look.cart, [0, -0.58, -0.06])])); leg.position.set(k * 0.18, 0.68, 0); this.body.add(leg); return leg; });
  }
  run(phase: number, air: boolean) {
    this.legs.forEach((leg, i) => { leg.rotation.x = air ? (i ? 0.9 : -0.7) : Math.sin(phase + i * Math.PI) * 0.95; });
    this.body.position.y = air ? 0 : Math.abs(Math.sin(phase)) * 0.09;
  }
}

export class Market extends World {
  readonly bits;
  readonly food;
  readonly blocks;
  constructor() {
    super({ mood: MOODS[0]!, near: 36, far: 78, sun: [-8, 22, 12], shadow: 20 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.food = Object.fromEntries(Object.entries(FOOD).map(([id, make]) => [id, batch(make(), 26)])) as Record<Good, Batch>;
    this.blocks = Object.fromEntries(Object.entries(BLOCKS).map(([id, make]) => [id, batch(make(), 16)])) as Record<Block, Batch>;
    this.bits = {
      floor: batch([box([2.6, 0.3, 2.6], W, [0, -0.15, 0])], 210), shelf: batch([box([1.6, 0.16, 5.6], W, [0, 0.2, 0]), box([1.6, 0.12, 5.6], '#fff6e4', [0, 1.4, 0]), box([1.6, 0.12, 5.6], '#fff6e4', [0, 2.6, 0]), box([1.7, 0.24, 5.7], W, [0, 3.9, 0]), box([0.12, 3.8, 5.6], '#f4ead8', [0.7, 2, 0]), box([1.6, 3.9, 0.12], W, [0, 2, 2.8]), box([1.6, 3.9, 0.12], W, [0, 2, -2.8])], 40), pack: batch([box([0.74, 0.9, 0.7], W, [0, 0.45, 0]), box([0.76, 0.3, 0.72], '#ffffff', [0, 0.4, 0])], 260), jar: batch([tube(0.33, 0.33, 0.7, W, [0, 0.35, 0], [0, 0, 0], 9), tube(0.27, 0.27, 0.16, '#fff6e4', [0, 0.78, 0], [0, 0, 0], 9)], 260), ball: batch([ball(0.36, W, [0, 0.36, 0], [0, 0, 0], 9)], 200),
      freezer: batch([box([2, 1.1, 5.4], W, [0, 0.55, 0]), box([1.7, 0.06, 5], '#d8f6ff', [0, 1.12, 0]), box([2.1, 0.2, 5.5], '#0072ce', [0, 0.95, 0])], 30), lamp: batch([box([0.5, 0.12, 3.4], '#fffdf0'), box([0.03, 3, 0.03], '#c8c8d0', [0, 1.5, 1]), box([0.03, 3, 0.03], '#c8c8d0', [0, 1.5, -1])], 30, glow()), sign: batch([box([5.4, 1.4, 0.16], W, [0, 0, 0]), box([5.1, 1.12, 0.18], '#fffdf0', [0, 0, 0]), ...[-2.2, 2.2].map((x) => box([0.05, 3, 0.05], '#c8c8d0', [x, 2, 0]))], 5), star: batch([ball([0.55, 0.55, 0.05], W), ...Array.from({ length: 10 }, (_, i) => cone(0.18, 0.3, W, [Math.cos(i * 0.628) * 0.6, Math.sin(i * 0.628) * 0.6, 0], [0, 0, i * 0.628 - Math.PI / 2], 3))], 30, glow()),
      coupon: batch([box([0.66, 0.44, 0.07], '#ffe100'), box([0.16, 0.45, 0.075], '#e4002b', [-0.18, 0, 0]), ball([0.09, 0.09, 0.05], '#e4002b', [0.16, 0, 0.02])], 90, glow()), halo: batch([ball(0.72, W, [0, 0, 0], [0, 0, 0], 14)], 30, glow(0.35)), ring: batch([tube(0.9, 0.9, 0.05, W, [0, 0.03, 0], [0, 0, 0], 20)], 20, glow(0.75)), magnet: batch([tube(0.13, 0.13, 0.55, '#ff4a3a', [-0.26, 0.1, 0]), tube(0.13, 0.13, 0.55, '#ff4a3a', [0.26, 0.1, 0]), box([0.78, 0.24, 0.26], '#ff4a3a', [0, -0.24, 0]), box([0.27, 0.16, 0.28], W, [-0.26, 0.4, 0]), box([0.27, 0.16, 0.28], W, [0.26, 0.4, 0])], 5), soda: batch([tube(0.27, 0.27, 0.66, '#0072ce', [0, 0, 0], [0, 0, 0], 12), tube(0.28, 0.28, 0.2, '#ffe100', [0, 0, 0], [0, 0, 0], 12), tube(0.2, 0.2, 0.08, '#d8e0ea', [0, 0.36, 0]), ball([0.3, 0.16, 0.3], W, [0, 0.46, 0])], 5), shield: batch([ball([0.5, 0.42, 0.1], '#5ad87a', [0, 0.08, 0]), cone(0.44, 0.6, '#5ad87a', [0, -0.3, 0], [Math.PI, 0, 0], 4), box([0.12, 0.6, 0.24], W), box([0.5, 0.12, 0.24], W, [0, 0.08, 0])], 5), flame: batch([cone(0.24, 1, '#ffb02e', [0, 0, 0.5], [Math.PI / 2, 0, 0], 7), cone(0.14, 0.7, W, [0, 0, 0.35], [Math.PI / 2, 0, 0], 7)], 4, glow()), bubble: batch([ball(1.5, W, [0, 0, 0], [0, 0, 0], 16)], 1, glow(0.25)), puff: batch([ball(0.4, W)], 24, glow(0.8)),
      bear: batch([ball([0.6, 0.7, 0.5], W, [0, 0.7, 0]), ball(0.48, W, [0, 1.6, 0.05]), ball([0.2, 0.15, 0.15], '#fff0dc', [0, 1.5, 0.45]), ...[-1, 1].flatMap((k) => [ball(0.17, W, [k * 0.34, 2, 0]), ball(0.06, INK, [k * 0.17, 1.7, 0.44]), ball([0.2, 0.34, 0.2], W, [k * 0.4, 0.2, 0.3])])], 12), plant: batch([tube(0.5, 0.36, 0.7, '#d8703a', [0, 0.35, 0], [0, 0, 0], 10), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ball([0.2, 0.75, 0.1], W, [Math.cos(i * 0.9) * 0.36, 1.2, Math.sin(i * 0.9) * 0.36], [Math.sin(i * 0.9) * 0.5, -i * 0.9, -Math.cos(i * 0.9) * 0.5], 6))], 30), till: batch([box([2.2, 1, 1.4], '#e4002b', [0, 0.5, 0]), box([2.3, 0.1, 1.5], W, [0, 1.05, 0]), box([0.6, 0.5, 0.5], INK, [0.5, 1.35, 0])], 4),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...Object.values(this.food), ...Object.values(this.blocks)]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...Object.values(this.food), ...Object.values(this.blocks)]) b.flush(); }
}
