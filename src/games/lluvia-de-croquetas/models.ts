import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#1a1620';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#5ac0f0', above: '#ffffff', below: '#e8b070', sun: '#fff0c8', ambient: 1.8, power: 2.2 },
  { sky: '#4a3a8a', above: '#ffd8e8', below: '#a86a8a', sun: '#ffd0a0', ambient: 1.95, power: 1.9 },
  { sky: '#7fdcf0', above: '#ffffff', below: '#f0d090', sun: '#fff8d8', ambient: 1.85, power: 2.2 },
  { sky: '#23356a', above: '#d8e4ff', below: '#7a8ab8', sun: '#e8f0ff', ambient: 2, power: 1.8 },
];
export const PLACES = [
  { name: 'Patio de vecinos', wall: '#2aa8a4', trim: '#fff6df', door: '#ef6a2b', floor: ['#e8885a', '#d8744a'], awning: '#ef2b2d' },
  { name: 'La verbena', wall: '#e8567a', trim: '#ffe9c0', door: '#5a3a9a', floor: ['#b88aa8', '#a87898'], awning: '#ffd21f' },
  { name: 'Chiringuito', wall: '#ffffff', trim: '#1c9ad6', door: '#1c7ab0', floor: ['#ffe2a0', '#f8d68e'], awning: '#1c9ad6' },
  { name: 'Nochebuena', wall: '#c8564a', trim: '#f4faff', door: '#2f7a4a', floor: ['#eaf4ff', '#d8e8fa'], awning: '#2f7a4a' },
] as const;

interface Look { top: string; legs: string; skin: string; extra: (p: Part[]) => void }
const hair = (color: string): Part[] => [ball([0.45, 0.33, 0.45], color, [0, 1.98, -0.05]), ball([0.2, 0.13, 0.15], color, [0.14, 2.03, 0.36])];
const LOOKS: Record<string, Look> = {
  pepe: { top: '#ef2b2d', legs: '#1c5a9a', skin: '#f4c09a', extra: (p) => p.push(...hair('#3a2418'), box([0.5, 0.5, 0.05], W, [0, 0.95, 0.35]), box([0.12, 0.5, 0.06], '#ffd21f', [0, 1.05, 0.36])) },
  lola: { top: '#e8307a', legs: '#e8307a', skin: '#e0a078', extra: (p) => p.push(...hair('#2a1a1a'), ball(0.25, '#2a1a1a', [0, 2.12, -0.4]), ball(0.14, '#ef2b2d', [0.35, 2.16, 0.12]), cone(0.72, 0.7, '#e8307a', [0, 0.55, 0], [0, 0, 0], 12), tube(0.72, 0.76, 0.13, W, [0, 0.24, 0], [0, 0, 0], 12), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.07, W, [Math.cos(i * 1.05) * 0.46, 0.55, Math.sin(i * 1.05) * 0.46]))) },
  gato: { top: '#fff6df', legs: '#ff9a3a', skin: '#ff9a3a', extra: (p) => p.push(...[-1, 1].map((k) => cone(0.17, 0.34, '#ff9a3a', [k * 0.27, 2.2, 0], [0, 0, -k * 0.2], 4)), ball([0.2, 0.13, 0.1], W, [0, 1.6, 0.4]), ball(0.05, '#ff6a8a', [0, 1.68, 0.48]), ball([0.09, 0.09, 0.5], '#ff9a3a', [0, 0.85, -0.55], [-0.7, 0, 0]), ...[-1, 1].map((k) => box([0.4, 0.02, 0.02], INK, [k * 0.35, 1.62, 0.4], [0, 0, k * 0.12]))) },
  chef: { top: W, legs: '#2a2a30', skin: '#f4c09a', extra: (p) => p.push(tube(0.38, 0.35, 0.26, W, [0, 2.12, 0]), ball([0.52, 0.28, 0.52], W, [0, 2.35, 0]), ...[-1, 1].map((k) => ball([0.17, 0.07, 0.07], '#2a2a30', [k * 0.13, 1.58, 0.42], [0, 0, k * 0.3])), ball([0.3, 0.12, 0.2], '#ef2b2d', [0, 1.36, 0.2])) },
  buzo: { top: '#ffd21f', legs: '#1c7ab0', skin: '#e8b088', extra: (p) => p.push(ball([0.46, 0.4, 0.46], '#1c7ab0', [0, 1.9, -0.05]), box([0.64, 0.26, 0.1], '#7fe0f8', [0, 1.8, 0.4]), box([0.7, 0.06, 0.1], INK, [0, 1.95, 0.38]), box([0.7, 0.06, 0.1], INK, [0, 1.65, 0.38]), tube(0.05, 0.05, 0.8, '#ef2b2d', [0.48, 1.95, 0]), ...[-1, 1].map((k) => ball([0.2, 0.05, 0.42], '#ef2b2d', [k * 0.2, 0.06, 0.2]))) },
  luchador: { top: '#e0a078', legs: '#3fae5a', skin: '#3fae5a', extra: (p) => p.push(...[-1, 1].map((k) => ball([0.16, 0.13, 0.06], '#ffd21f', [k * 0.17, 1.78, 0.4])), ball([0.16, 0.08, 0.06], '#e0a078', [0, 1.57, 0.42]), tube(0.42, 0.42, 0.18, '#ffd21f', [0, 0.72, 0], [0, 0, 0], 12), ball([0.16, 0.13, 0.06], '#ef2b2d', [0, 0.72, 0.42]), box([0.9, 1, 0.07], '#ffd21f', [0, 0.95, -0.42], [0.2, 0, 0])) },
  rey: { top: '#7a3fc0', legs: '#7a3fc0', skin: '#8a5a3a', extra: (p) => p.push(tube(0.46, 0.4, 0.26, '#ffd23f', [0, 2.13, 0], [0, 0, 0], 8), ...[0, 1, 2, 3, 4].map((i) => cone(0.1, 0.24, '#ffd23f', [Math.cos(i * 1.257) * 0.38, 2.36, Math.sin(i * 1.257) * 0.38], [0, 0, 0], 4)), ball([0.28, 0.28, 0.14], '#2a1a14', [0, 1.5, 0.34]), box([1, 1.1, 0.08], '#ef2b2d', [0, 0.9, -0.4], [0.2, 0, 0]), tube(0.46, 0.52, 0.14, W, [0, 1.32, 0], [0, 0, 0], 12)) },
  croqueta: { top: '#d08a34', legs: '#7a4a1a', skin: '#d08a34', extra: (p) => p.push(ball([0.56, 0.98, 0.5], '#d08a34', [0, 1.4, 0]), ...Array.from({ length: 22 }, (_, i) => ball(0.05, '#ffe0a0', [Math.cos(i * 2.4) * 0.53 * Math.sin(0.4 + i * 0.11), 2.35 - i * 0.09, Math.sin(i * 2.4) * 0.48 * Math.sin(0.4 + i * 0.11)]))) },
};
const face = (z: number, y = 1.78): Part[] => [...[-1, 1].flatMap((k) => [ball([0.11, 0.13, 0.05], W, [k * 0.17, y, z]), ball([0.055, 0.075, 0.03], INK, [k * 0.17, y, z + 0.045])]), box([0.2, 0.04, 0.04], '#a83a3a', [0, y - 0.24, z + 0.01])];

export class Waiter {
  readonly group = new Group();
  private readonly legs: Mesh[];
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.pepe!;
    const p: Part[] = [ball([0.38, 0.46, 0.32], look.top, [0, 1.02, 0]), ball(0.44, look.skin, [0, 1.74, 0]), ...face(id === 'croqueta' ? 0.5 : 0.4), ...[-1, 1].flatMap((k) => [tube(0.1, 0.12, 0.9, look.top, [k * 0.55, 1.6, 0], [0, 0, -k * 0.32], 8), ball(0.14, look.skin, [k * 0.7, 2.1, 0])])];
    look.extra(p);
    this.group.add(model(fuse(p)));
    this.legs = [-1, 1].map((k) => { const leg = model(fuse([tube(0.13, 0.12, 0.5, look.legs, [0, -0.25, 0]), ball([0.15, 0.1, 0.24], INK, [0, -0.52, 0.07])])); leg.position.set(k * 0.19, 0.62, 0); this.group.add(leg); return leg; });
  }
  run(phase: number, speed: number) { this.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(phase + i * Math.PI) * speed * 0.9; }); }
}
/** La abuela, con moño, gafas y sartén. */
export function granny() {
  const group = new Group();
  group.add(model(fuse([ball([0.55, 0.6, 0.45], '#7a5ac0', [0, 0.45, 0]), box([0.6, 0.66, 0.06], W, [0, 0.4, 0.43]), ball(0.46, '#f4c8a8', [0, 1.3, 0]), ball([0.52, 0.42, 0.48], '#e4e4ee', [0, 1.46, -0.1]), ball(0.25, '#e4e4ee', [0, 1.94, -0.12]), ...[-1, 1].flatMap((k) => [tube(0.16, 0.16, 0.04, INK, [k * 0.18, 1.32, 0.42], [Math.PI / 2, 0, 0], 14), tube(0.12, 0.12, 0.05, '#e8f8ff', [k * 0.18, 1.32, 0.43], [Math.PI / 2, 0, 0], 14), ball(0.05, INK, [k * 0.17, 1.31, 0.47]), ball([0.1, 0.07, 0.04], '#ff9a9a', [k * 0.3, 1.14, 0.38])]), box([0.18, 0.04, 0.04], '#c83a4a', [0, 1.06, 0.44])])));
  const pan = new Group();
  pan.add(model(fuse([tube(0.62, 0.5, 0.18, '#2a2a34', [0, 0, 0.9], [0, 0, 0], 16), tube(0.54, 0.54, 0.03, '#e8b048', [0, 0.08, 0.9], [0, 0, 0], 16), box([0.12, 0.09, 0.8], '#2a2a34', [0, 0, 0.1]), ...[-1, 1].map((k) => tube(0.1, 0.12, 0.7, '#7a5ac0', [k * 0.38, 0.1, 0], [1.2, 0, k * 0.4], 8)), ...[0, 1, 2, 3].map((i) => ball([0.2, 0.12, 0.13], '#d08a34', [Math.cos(i * 1.57) * 0.26, 0.17, 0.9 + Math.sin(i * 1.57) * 0.26], [0, i, 0]))])));
  pan.position.set(0, 0.6, 0.2);
  group.add(pan);
  return { group, pan };
}

export class Street extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 26, far: 60, sun: [-7, 16, 12], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const eater = (skin: string, extra: Part[]): Part[] => [ball([0.42, 0.5, 0.36], W, [0, 0.95, 0]), ball(0.4, skin, [0, 1.7, 0]), ...face(0.36, 1.74), ...[-1, 1].map((k) => ball([0.12, 0.38, 0.12], W, [k * 0.45, 1.05, 0.12], [-0.7, 0, k * 0.2])), ...extra];
    this.bits = {
      wall: batch([box([1, 1, 1], W)], 14), tile: batch([box([1.86, 0.3, 1.86], W, [0, -0.15, 0])], 160), window: batch([box([1.5, 2, 0.16], W), box([1.24, 1.74, 0.18], '#8ad0f0', [0, 0, 0]), box([0.08, 1.74, 0.2], W), box([1.24, 0.08, 0.2], W)], 40), shutter: batch([box([0.55, 1.9, 0.12], W), ...[-0.6, -0.3, 0, 0.3, 0.6].map((y) => box([0.42, 0.1, 0.16], '#ffffff', [0, y, 0]))], 32), balcony: batch([box([2.3, 0.18, 0.9], W, [0, 0, 0.45]), box([2.3, 0.1, 0.1], '#2a2a34', [0, 0.95, 0.86]), ...Array.from({ length: 9 }, (_, i) => box([0.05, 0.9, 0.05], '#2a2a34', [-1.1 + i * 0.275, 0.5, 0.86]))], 14), rail: batch([box([1.02, 0.14, 0.14], '#2a2a34', [0, 1.02, 0]), box([1.02, 0.1, 0.1], '#2a2a34', [0, 0.1, 0]), box([0.06, 1, 0.06], '#2a2a34', [-0.25, 0.5, 0]), box([0.06, 1, 0.06], '#2a2a34', [0.25, 0.5, 0])], 40), pot: batch([tube(0.24, 0.17, 0.32, '#d8703a', [0, 0.16, 0], [0, 0, 0], 10), ball([0.32, 0.26, 0.3], '#4fae4a', [0, 0.46, 0]), ...[0, 1, 2, 3, 4].map((i) => ball(0.09, W, [Math.cos(i * 1.257) * 0.22, 0.58, Math.sin(i * 1.257) * 0.22]))], 40), awning: batch(Array.from({ length: 8 }, (_, i) => box([0.45, 0.1, 1.5], i % 2 ? '#ffffff' : '#ffffff', [-1.57 + i * 0.45, 0, 0.6], [0.45, 0, 0])), 4), stripe: batch([box([0.45, 0.12, 1.52], W, [0, 0, 0.6], [0.45, 0, 0])], 30), door: batch([box([1.7, 3, 0.16], W, [0, 1.5, 0]), box([1.4, 2.7, 0.2], '#ffffff', [0, 1.35, 0]), ball(0.1, '#ffd23f', [0.5, 1.3, 0.14])], 4), cloth: batch([box([0.9, 1.1, 0.04], W, [0, -0.55, 0])], 30), line: batch([box([1, 0.03, 0.03], '#f0f0f0')], 8),
      table: batch([tube(1.05, 1.05, 0.12, W, [0, 1.1, 0], [0, 0, 0], 18), tube(1.12, 1.3, 0.6, '#ffffff', [0, 0.82, 0], [0, 0, 0], 18), tube(0.12, 0.12, 1, '#7a4a2a', [0, 0.5, 0]), tube(0.7, 0.5, 0.1, '#e8f4ff', [0, 1.2, 0], [0, 0, 0], 16)], 2), kid: batch(eater('#f4c09a', [ball([0.43, 0.3, 0.43], '#e8a83a', [0, 1.92, -0.05]), box([0.46, 0.4, 0.06], '#ffffff', [0, 1.1, 0.34])]), 6), grandpa: batch(eater('#e8b090', [ball([0.42, 0.14, 0.42], '#4a4a58', [0, 2.02, 0]), box([0.5, 0.06, 0.3], '#4a4a58', [0, 1.97, 0.36]), ball([0.26, 0.09, 0.1], '#f0f0f4', [0, 1.6, 0.4])]), 4), dog: batch([ball([0.36, 0.34, 0.55], '#c88a4a', [0, 0.5, 0]), ball(0.34, '#d89a5a', [0, 0.95, 0.42]), ball([0.17, 0.13, 0.2], '#fff0dc', [0, 0.85, 0.74]), ball(0.07, INK, [0, 0.92, 0.94]), ...[-1, 1].flatMap((k) => [ball([0.1, 0.24, 0.13], '#8a5a30', [k * 0.32, 0.98, 0.36], [0, 0, k * 0.3]), ball(0.05, INK, [k * 0.14, 1.04, 0.72]), tube(0.09, 0.09, 0.4, '#c88a4a', [k * 0.2, 0.2, 0.3]), tube(0.09, 0.09, 0.4, '#c88a4a', [k * 0.2, 0.2, -0.3])]), ball([0.07, 0.32, 0.07], '#c88a4a', [0, 0.85, -0.55], [-0.5, 0, 0])], 1),
      croqueta: batch([ball([0.36, 0.21, 0.21], '#c87f2c'), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4; const u = (i / 15 - 0.5) * 1.7; const r = Math.sqrt(Math.max(0, 1 - u * u)); return ball(0.045, i % 3 ? '#e8ac58' : '#a8621c', [u * 0.35, Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2], [0, 0, 0], 5); })], 70), gold: batch([ball([0.4, 0.24, 0.24], '#ffd21f'), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.05, '#fff6b0', [Math.cos(i * 1.05) * 0.26, Math.sin(i * 1.05) * 0.17, 0.12]))], 30), shoe: batch([ball([0.55, 0.13, 0.25], '#1c7ab0', [0, -0.05, 0]), ball([0.32, 0.22, 0.26], '#7a4ac0', [0.18, 0.08, 0]), ball(0.1, '#ff9ad0', [0.28, 0.28, 0])], 8), cactus: batch([tube(0.28, 0.2, 0.34, '#d8583a', [0, -0.25, 0], [0, 0, 0], 10), ball([0.24, 0.42, 0.24], '#3fa84a', [0, 0.24, 0], [0, 0, 0], 8), ...[-1, 1].map((k) => ball([0.1, 0.19, 0.1], '#3fa84a', [k * 0.28, 0.36, 0])), ball(0.1, '#ff7ab0', [0, 0.66, 0]), ...Array.from({ length: 10 }, (_, i) => cone(0.02, 0.13, W, [Math.cos(i * 2.4) * 0.24, i * 0.05, Math.sin(i * 2.4) * 0.24], [Math.sin(i * 2.4) * 1.5, 0, -Math.cos(i * 2.4) * 1.5], 3))], 8), stew: batch([tube(0.42, 0.42, 0.44, '#c8d0dc', [0, 0, 0], [0, 0, 0], 14), tube(0.45, 0.45, 0.07, '#a8b0c0', [0, 0.24, 0], [0, 0, 0], 14), ball(0.09, '#2a2a34', [0, 0.34, 0]), ...[-1, 1].map((k) => box([0.18, 0.08, 0.26], '#2a2a34', [k * 0.5, 0.08, 0]))], 8), napkin: batch([box([0.6, 0.44, 0.12], W), box([0.62, 0.1, 0.13], '#1c9ad6', [0, 0.05, 0])], 4), magnet: batch([tube(0.1, 0.1, 0.42, '#ef2b2d', [-0.2, 0.08, 0]), tube(0.1, 0.1, 0.42, '#ef2b2d', [0.2, 0.08, 0]), box([0.6, 0.19, 0.2], '#ef2b2d', [0, -0.18, 0]), box([0.21, 0.13, 0.22], W, [-0.2, 0.3, 0]), box([0.21, 0.13, 0.22], W, [0.2, 0.3, 0])], 4), coffee: batch([tube(0.27, 0.2, 0.38, W, [0, 0, 0], [0, 0, 0], 14), tube(0.23, 0.23, 0.03, '#5a3420', [0, 0.19, 0], [0, 0, 0], 14), tube(0.42, 0.34, 0.06, W, [0, -0.22, 0], [0, 0, 0], 16), tube(0.12, 0.12, 0.06, W, [0.32, 0.02, 0], [Math.PI / 2, 0, 0], 10)], 4), plate: batch([tube(0.95, 0.6, 0.13, W, [0, 0, 0], [0, 0, 0], 22), tube(0.86, 0.86, 0.02, '#cfe6f4', [0, 0.07, 0], [0, 0, 0], 22)], 1), ring: batch(Array.from({ length: 24 }, (_, i) => box([0.24, 0.02, 0.1], W, [Math.sin(i * 0.2618) * 0.8, 0, Math.cos(i * 0.2618) * 0.8], [0, i * 0.2618, 0])), 14, glow(0.9)), halo: batch([ball(0.55, W, [0, 0, 0], [0, 0, 0], 14)], 8, glow(0.4)), splat: batch([ball([0.5, 0.03, 0.4], '#f4dca0'), ball([0.25, 0.09, 0.2], '#c87f2c', [0.05, 0.03, 0])], 10), arrow: batch([cone(0.42, 0.6, W, [0, 0, 0], [Math.PI, 0, 0], 4), box([0.24, 0.5, 0.24], W, [0, 0.5, 0])], 2, glow()),
      bulb: batch([ball(0.16, W)], 60, glow()), flag: batch([cone(0.3, 0.5, W, [0, -0.25, 0], [Math.PI, 0, 0], 3)], 40), palm: batch([tube(0.2, 0.32, 5, '#a8784a', [0, 2.5, 0]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ball([1.5, 0.09, 0.4], '#3fae5a', [Math.cos(i * 0.9) * 1.2, 5 - 0.1, Math.sin(i * 0.9) * 1.2], [0, -i * 0.9, -0.35]))], 4), umbrella: batch([tube(0.06, 0.06, 3, '#f4f4f4', [0, 1.5, 0]), ...[0, 1, 2, 3].map((i) => tube(0.35 + i * 0.4 - 0.4, 0.35 + i * 0.4, 0.22, i % 2 ? '#ffffff' : '#ef2b2d', [0, 3.3 - i * 0.2, 0], [0, 0, 0], 12))], 4), fir: batch([tube(0.2, 0.25, 0.6, '#7a4a2a', [0, 0.3, 0]), cone(1.2, 1.6, '#2f7a4a', [0, 1.3, 0], [0, 0, 0], 10), cone(0.9, 1.4, '#378a54', [0, 2.2, 0], [0, 0, 0], 10), cone(0.6, 1.1, '#3f9a5e', [0, 3, 0], [0, 0, 0], 10), ball(0.22, '#ffd21f', [0, 3.65, 0])], 3), flake: batch([ball(0.07, W)], 90, glow()), snow: batch([box([2.4, 0.16, 1], W)], 20),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
