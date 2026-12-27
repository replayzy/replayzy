import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#16121e';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#3a1830', above: '#ffd8c8', below: '#6a3048', sun: '#ffe0b8', ambient: 1.75, power: 1.9 },
  { sky: '#1a1838', above: '#c8d0ff', below: '#3a3070', sun: '#d8d8ff', ambient: 1.8, power: 1.8 },
  { sky: '#12302e', above: '#c8ffe8', below: '#2a5a50', sun: '#e8ffd8', ambient: 1.75, power: 1.9 },
];
export const ROOMS = [
  { name: 'El vestíbulo', floor: ['#a82a34', '#982430'], wall: '#7a3a5a', top: '#b8607e', out: '#5a2038' },
  { name: 'El patio de butacas', floor: ['#3a3a78', '#33336c'], wall: '#c8303a', top: '#e84a52', out: '#1e1c48' },
  { name: 'El sótano', floor: ['#4a8a7a', '#427e70'], wall: '#7a6a58', top: '#a8957a', out: '#1c4a44' },
] as const;
export const GHOSTS = ['#ff6a5a', '#ff9ad8', '#5ae0f0', '#ffb84a'] as const;

interface Look { coat: string; skin: string; extra: (p: Part[]) => void }
const cap = (color: string, trim: string): Part[] => [tube(0.27, 0.3, 0.2, color, [0, 1.3, 0], [0, 0, 0], 14), tube(0.305, 0.305, 0.05, trim, [0, 1.22, 0], [0, 0, 0], 14), box([0.34, 0.03, 0.2], INK, [0, 1.2, 0.3], [0.2, 0, 0])];
const LOOKS: Record<string, Look> = {
  rufo: { coat: '#c8302a', skin: '#f4c09a', extra: (p) => p.push(...cap('#c8302a', '#ffd23f'), ...[-1, 1].map((k) => ball([0.1, 0.05, 0.12], '#ffd23f', [k * 0.27, 0.78, 0]))) },
  vera: { coat: '#3a7ac8', skin: '#e0a078', extra: (p) => p.push(ball([0.36, 0.33, 0.36], '#5a3020', [0, 1.12, -0.05]), ...[-1, 1].map((k) => ball([0.13, 0.24, 0.13], '#5a3020', [k * 0.34, 0.92, -0.05])), ...cap('#3a7ac8', '#ffe0f0')) },
  momia: { coat: '#e8dcc0', skin: '#e8dcc0', extra: (p) => p.push(...[0.35, 0.55, 0.75, 0.95, 1.24].map((y, i) => tube(0.32 - Math.abs(i - 2) * 0.015, 0.32 - Math.abs(i - 2) * 0.015, 0.045, '#b8a888', [0, y, 0], [0.1 * (i % 2 ? 1 : -1), 0, 0.12 * (i % 2 ? 1 : -1)], 14)), box([0.09, 0.4, 0.03], '#e8dcc0', [0.25, 1.02, -0.36], [-0.5, 0, 0.2])) },
  vampi: { coat: '#2a2238', skin: '#d8d0e0', extra: (p) => p.push(ball([0.33, 0.24, 0.33], '#16121e', [0, 1.2, -0.05]), cone(0.09, 0.2, '#16121e', [0, 1.2, 0.27], [Math.PI, 0, 0], 4), box([0.66, 0.75, 0.05], '#e33b2e', [0, 0.55, -0.3], [0.18, 0, 0]), ...[-1, 1].map((k) => cone(0.028, 0.09, W, [k * 0.07, 0.9, 0.3], [Math.PI, 0, 0], 4))) },
  lobo: { coat: '#7ac85a', skin: '#8a6a4a', extra: (p) => p.push(ball([0.16, 0.12, 0.2], '#a8845a', [0, 0.98, 0.32]), ball(0.05, INK, [0, 1.03, 0.51]), ...[-1, 1].map((k) => cone(0.11, 0.26, '#8a6a4a', [k * 0.2, 1.38, 0], [0, 0, -k * 0.2], 4)), ball([0.08, 0.08, 0.28], '#8a6a4a', [0, 0.4, -0.42], [0.5, 0, 0])) },
  marciano: { coat: '#8a5ae0', skin: '#6ad85a', extra: (p) => p.push(...[-1, 1].flatMap((k) => [tube(0.02, 0.02, 0.26, '#6ad85a', [k * 0.14, 1.42, 0], [0, 0, -k * 0.35], 5), ball(0.07, '#ffe04a', [k * 0.19, 1.57, 0])]), ball(0.1, W, [0, 1.2, 0.27]), ball(0.05, INK, [0, 1.2, 0.36])) },
  cubo: { coat: '#ffffff', skin: '#ffffff', extra: (p) => p.push(tube(0.42, 0.3, 0.9, W, [0, 0.78, 0], [0, 0, 0], 14), ...[0, 1, 2, 3, 4, 5, 6].map((i) => box([0.13, 0.88, 0.03], '#e33b2e', [Math.sin(i * 0.898) * 0.365, 0.78, Math.cos(i * 0.898) * 0.365], [0, i * 0.898, 0])), ...Array.from({ length: 11 }, (_, i) => ball(0.13, i % 3 ? '#fff0b0' : '#ffd86a', [Math.cos(i * 2.4) * 0.27 * (i ? 1 : 0), 1.28 + (i % 3) * 0.05 + (i ? 0 : 0.14), Math.sin(i * 2.4) * 0.27 * (i ? 1 : 0)])), ...[-1, 1].flatMap((k) => [ball([0.08, 0.1, 0.04], W, [k * 0.12, 0.98, 0.42]), ball(0.045, INK, [k * 0.12, 0.98, 0.45])])) },
  estrella: { coat: '#ffc82e', skin: '#f4c09a', extra: (p) => p.push(ball([0.4, 0.36, 0.38], '#ffe88a', [0, 1.14, -0.06]), ball([0.2, 0.3, 0.2], '#ffe88a', [0.24, 0.88, -0.14]), ball([0.2, 0.3, 0.2], '#ffe88a', [-0.24, 0.88, -0.14]), ...[-1, 1].map((k) => ball([0.12, 0.09, 0.04], INK, [k * 0.13, 1.06, 0.32])), cone(0.44, 0.7, '#ffc82e', [0, 0.36, 0], [0, 0, 0], 12), ball([0.36, 0.1, 0.3], W, [0, 0.76, 0])) },
};
export class Usher {
  readonly group = new Group();
  private readonly legs: Mesh[];
  readonly beam: Mesh;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.rufo!;
    const p: Part[] = [ball([0.28, 0.33, 0.25], look.coat, [0, 0.58, 0]), ball(0.32, look.skin, [0, 1.04, 0]), ...[-1, 1].flatMap((k) => [ball([0.075, 0.095, 0.04], W, [k * 0.12, 1.08, 0.29]), ball(0.042, INK, [k * 0.12, 1.08, 0.325]), ball([0.08, 0.2, 0.08], look.coat, [k * 0.31, 0.58, 0.08], [-0.6, 0, k * 0.2])]), tube(0.06, 0.05, 0.26, '#d8d8e8', [0.32, 0.52, 0.34], [Math.PI / 2, 0, 0], 10), tube(0.09, 0.06, 0.1, '#ffd23f', [0.32, 0.52, 0.5], [Math.PI / 2, 0, 0], 10)];
    look.extra(p);
    this.group.add(model(fuse(p)));
    this.legs = [-1, 1].map((k) => { const leg = model(fuse([ball([0.1, 0.17, 0.1], INK, [0, -0.1, 0]), ball([0.11, 0.07, 0.16], INK, [0, -0.24, 0.05])])); leg.position.set(k * 0.14, 0.32, 0); this.group.add(leg); return leg; });
    const cones = new Batch(this.group, fuse([cone(1, 3, W, [0, 0, 1.5], [-Math.PI / 2, 0, 0], 20)]), 1, { material: bright(0.28), shadow: false });
    cones.begin();
    cones.put(0.2, 0.5, 0.5, { color: '#fff3a0' });
    cones.flush();
    this.beam = cones.mesh;
  }
  run(phase: number) { this.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(phase + i * Math.PI) * 0.8; }); }
}

export class Hall extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 30, far: 70, sun: [-6, 16, 5], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      tile: batch([box([0.99, 0.3, 0.99], W, [0, -0.15, 0])], 340), out: batch([box([1, 1, 1], W)], 2), wall: batch([box([1, 0.62, 1], W, [0, 0.31, 0])], 240), top: batch([box([1, 0.1, 1], W, [0, 0.66, 0])], 240), seat: batch([box([0.74, 0.28, 0.6], W, [0, 0.3, 0.06]), box([0.78, 0.66, 0.2], W, [0, 0.56, -0.32]), ball([0.38, 0.12, 0.1], W, [0, 0.88, -0.32]), ...[-1, 1].map((k) => box([0.12, 0.42, 0.66], INK, [k * 0.43, 0.24, 0]))], 240), pipe: batch([tube(0.3, 0.3, 0.8, W, [0, 0.4, 0], [0, 0, 0], 12), tube(0.34, 0.34, 0.08, '#d8c8a8', [0, 0.66, 0], [0, 0, 0], 12), tube(0.34, 0.34, 0.08, '#d8c8a8', [0, 0.14, 0], [0, 0, 0], 12)], 60), crate: batch([box([0.86, 0.72, 0.86], W, [0, 0.36, 0]), box([0.9, 0.1, 0.9], '#d8b888', [0, 0.1, 0]), box([0.9, 0.1, 0.9], '#d8b888', [0, 0.66, 0]), box([0.1, 0.72, 0.9], '#d8b888', [0, 0.36, 0])], 200), door: batch([box([0.9, 0.12, 0.12], '#ffe08a', [0, 0.44, 0]), box([0.9, 0.12, 0.12], '#ffe08a', [0, 0.2, 0])], 2),
      corn: batch([ball(0.12, '#fff6d0', [0, 0, 0], [0, 0, 0], 7), ball(0.09, '#ffe08a', [0.09, 0.04, 0.03], [0, 0, 0], 6), ball(0.09, '#fffbe8', [-0.07, 0.05, -0.05], [0, 0, 0], 6)], 200), lamp: batch([tube(0.13, 0.11, 0.42, '#d8d8e8', [0, 0, 0], [0, 0, 0], 12), tube(0.22, 0.13, 0.16, '#ffd23f', [0, 0.27, 0], [0, 0, 0], 12), tube(0.18, 0.18, 0.03, '#fffbd0', [0, 0.36, 0], [0, 0, 0], 12), box([0.07, 0.12, 0.05], '#e33b2e', [0, 0.02, 0.13])], 6), halo: batch([ball(0.5, W, [0, 0, 0], [0, 0, 0], 14)], 8, glow(0.35)), ring: batch(Array.from({ length: 20 }, (_, i) => box([0.17, 0.02, 0.07], W, [Math.sin(i * 0.314) * 0.5, 0, Math.cos(i * 0.314) * 0.5], [0, i * 0.314, 0])), 6, glow(0.9)),
      ghost: batch([ball([0.38, 0.4, 0.38], W, [0, 0.82, 0]), tube(0.38, 0.42, 0.46, W, [0, 0.6, 0], [0, 0, 0], 16), ...[0, 1, 2, 3, 4, 5, 6].map((i) => cone(0.15, 0.3, W, [Math.cos(i * 0.898) * 0.28, 0.28, Math.sin(i * 0.898) * 0.28], [Math.PI, 0, 0], 6)), ...[-1, 1].map((k) => ball([0.1, 0.18, 0.1], W, [k * 0.4, 0.68, 0.14], [0, 0, k * 0.8]))], 4), eyes: batch([-1, 1].flatMap((k) => [ball([0.12, 0.16, 0.07], W, [k * 0.15, 0.88, 0.34]), ball([0.065, 0.085, 0.04], INK, [k * 0.15, 0.87, 0.4])]), 4), mouth: batch([ball([0.09, 0.11, 0.05], INK, [0, 0.62, 0.38])], 4), brow: batch([-1, 1].map((k) => box([0.17, 0.04, 0.05], INK, [k * 0.15, 1.06, 0.37], [0, 0, k * 0.45])), 4), zig: batch([-2, -1, 0, 1, 2].map((k) => box([0.09, 0.035, 0.04], INK, [k * 0.075, 0.6, 0.39], [0, 0, k % 2 ? 0.7 : -0.7])), 4),
      hotdog: batch([ball([0.34, 0.12, 0.17], '#e8a84a', [0, 0, 0]), ball([0.38, 0.09, 0.09], '#c8402a', [0, 0.09, 0]), ...[-2, -1, 0, 1, 2].map((k) => ball(0.035, '#ffd23f', [k * 0.11, 0.18, k % 2 ? 0.03 : -0.03]))], 1), soda: batch([tube(0.2, 0.15, 0.45, '#e33b2e', [0, 0, 0], [0, 0, 0], 14), tube(0.21, 0.21, 0.05, W, [0, 0.24, 0], [0, 0, 0], 14), tube(0.02, 0.02, 0.3, W, [0.05, 0.38, 0], [0, 0, -0.2], 6)], 1), glasses: batch([box([0.3, 0.2, 0.04], '#e33b2e', [-0.18, 0, 0]), box([0.3, 0.2, 0.04], '#3a8ae8', [0.18, 0, 0]), box([0.72, 0.05, 0.06], W, [0, 0.12, 0]), ...[-1, 1].map((k) => box([0.03, 0.05, 0.34], W, [k * 0.34, 0.12, -0.17]))], 1), candy: batch([ball(0.18, '#ff7ab8', [0, 0, 0]), ...[-1, 1].map((k) => cone(0.13, 0.2, '#ffc8e4', [k * 0.27, 0, 0], [0, 0, k * Math.PI / 2], 6)), box([0.38, 0.06, 0.38], W, [0, 0, 0], [0, 0, 0.6])], 1), screen: batch([box([9, 4.4, 0.2], INK, [0, 2.4, 0]), box([8.4, 3.8, 0.24], W, [0, 2.4, 0])], 1), curtain: batch(Array.from({ length: 5 }, (_, i) => tube(0.3, 0.34, 5, W, [i * 0.42, 2.5, 0], [0, 0, 0], 8)), 2), poster: batch([box([1.5, 2.1, 0.1], '#ffd23f', [0, 0, 0]), box([1.3, 1.9, 0.12], W, [0, 0, 0])], 6), bulb: batch([ball(0.12, W)], 80, glow()), star: batch([ball(0.08, W)], 20, glow()),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
