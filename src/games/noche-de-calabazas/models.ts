import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, box, cone, fuse, model, rock, tube } from '@/game-kit/three';
import type { Part } from '@/game-kit/three';

export type FoeKind = 'pumpkin' | 'bat' | 'spider' | 'skeleton' | 'mummy' | 'witch' | 'phantom' | 'king' | 'hag' | 'count';

const eyes = (y: number, z: number, gap: number, size: number, color: string): Part[] => [-1, 1].map((side) => ball([size, size * 1.15, size * 0.5], color, [side * gap, y, z], [0, 0, 0], 8));
const pumpkin = (r: number, y: number, skin = '#ff8a1e', dark = '#e06a10'): Part[] => [
  ...[0, 1, 2, 3, 4].map((i) => ball([r * 0.62, r * 0.82, r * 0.62], i % 2 ? skin : dark, [Math.cos(i * 1.257) * r * 0.42, y, Math.sin(i * 1.257) * r * 0.42], [0, 0, 0], 10)),
  tube(r * 0.1, r * 0.16, r * 0.4, '#5a7a2e', [0, y + r * 0.9, 0], [0.2, 0, 0.2], 6),
  cone(r * 0.2, r * 0.3, '#ffe86b', [-r * 0.32, y + r * 0.16, r * 0.93], [1.2, 0, 0], 3), cone(r * 0.2, r * 0.3, '#ffe86b', [r * 0.32, y + r * 0.16, r * 0.93], [1.2, 0, 0], 3),
  box([r * 0.8, r * 0.16, r * 0.12], '#ffe86b', [0, y - r * 0.28, r * 0.97]), box([r * 0.14, r * 0.2, r * 0.14], dark, [-r * 0.12, y - r * 0.24, r * 0.99]), box([r * 0.14, r * 0.2, r * 0.14], dark, [r * 0.18, y - r * 0.32, r * 0.99]),
];

/** Los que vienen a por los caramelos. Miran hacia +z. */
export const FOE_PARTS: Record<FoeKind, () => Part[]> = {
  pumpkin: () => [...pumpkin(0.52, 0.72), box([0.16, 0.24, 0.24], '#3b2350', [-0.2, 0.12, 0]), box([0.16, 0.24, 0.24], '#3b2350', [0.2, 0.12, 0])],
  bat: () => [ball([0.26, 0.24, 0.24], '#5b3f8f', [0, 1.1, 0]), cone(0.1, 0.24, '#5b3f8f', [-0.14, 1.36, 0], [0, 0, 0.2], 4), cone(0.1, 0.24, '#5b3f8f', [0.14, 1.36, 0], [0, 0, -0.2], 4), box([0.7, 0.06, 0.4], '#7a5cb8', [-0.52, 1.18, 0], [0, 0, -0.35]), box([0.7, 0.06, 0.4], '#7a5cb8', [0.52, 1.18, 0], [0, 0, 0.35]), ...eyes(1.13, 0.21, 0.1, 0.06, '#fff36b')],
  spider: () => [ball([0.32, 0.26, 0.36], '#2a1f3a', [0, 0.36, -0.12]), ball(0.2, '#3b2b52', [0, 0.36, 0.26]), box([0.2, 0.05, 0.24], '#ff4d6b', [0, 0.6, -0.14]), ...[-0.22, -0.02, 0.18].flatMap((z) => [box([0.5, 0.06, 0.06], '#2a1f3a', [-0.42, 0.34, z], [0, z * 1.5, 0.5]), box([0.5, 0.06, 0.06], '#2a1f3a', [0.42, 0.34, z], [0, -z * 1.5, -0.5])]), ...eyes(0.42, 0.44, 0.08, 0.05, '#ff4d6b')],
  skeleton: () => [ball([0.3, 0.32, 0.28], '#f4efdf', [0, 1.32, 0]), box([0.3, 0.14, 0.24], '#f4efdf', [0, 1.05, 0.04]), box([0.1, 0.5, 0.1], '#e0d8c0', [0, 0.78, 0]), ...[0.62, 0.76, 0.9].map((y) => box([0.44, 0.07, 0.2], '#f4efdf', [0, y, 0])), box([0.1, 0.44, 0.1], '#e0d8c0', [-0.13, 0.26, 0]), box([0.1, 0.44, 0.1], '#e0d8c0', [0.13, 0.26, 0]), box([0.08, 0.08, 0.5], '#e0d8c0', [-0.3, 0.86, 0.24]), box([0.08, 0.08, 0.5], '#e0d8c0', [0.3, 0.86, 0.24]), ...eyes(1.34, 0.25, 0.12, 0.08, '#2a1f3a')],
  mummy: () => [tube(0.36, 0.42, 1, '#e9dcc0', [0, 0.72, 0]), ball([0.38, 0.38, 0.36], '#f4ead2', [0, 1.45, 0]), ...[0.4, 0.72, 1.02].map((y, i) => tube(0.41, 0.42, 0.09, '#c9b890', [0, y, 0], [0.12 * (i - 1), 0, 0.1])), box([0.62, 0.14, 0.12], '#2a1f3a', [0, 1.5, 0.31]), ...eyes(1.5, 0.37, 0.13, 0.07, '#8dff6b'), box([0.2, 0.2, 0.8], '#e9dcc0', [-0.42, 1.05, 0.36]), box([0.2, 0.2, 0.8], '#e9dcc0', [0.42, 1.05, 0.36]), box([0.22, 0.24, 0.26], '#c9b890', [-0.18, 0.12, 0]), box([0.22, 0.24, 0.26], '#c9b890', [0.18, 0.12, 0])],
  witch: () => [cone(0.52, 1.2, '#4b2f7a', [0, 0.6, 0], [0, 0, 0], 10), ball(0.28, '#9fd66b', [0, 1.24, 0]), cone(0.08, 0.3, '#86bd55', [0, 1.2, 0.36], [1.5, 0, 0], 6), tube(0.46, 0.46, 0.05, '#2a1b47', [0, 1.42, 0]), cone(0.28, 0.72, '#2a1b47', [0, 1.8, -0.04], [-0.15, 0, 0]), box([0.58, 0.09, 0.58], '#ff8a1e', [0, 1.48, 0]), ...eyes(1.28, 0.24, 0.1, 0.055, '#fff36b')],
  phantom: () => [ball([0.42, 0.5, 0.4], '#e8f4ff', [0, 1.1, 0]), tube(0.41, 0.5, 0.6, '#e8f4ff', [0, 0.78, 0]), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.17, '#cfe4f7', [Math.cos(i * 1.047) * 0.34, 0.46, Math.sin(i * 1.047) * 0.34], [0, 0, 0], 8)), ...eyes(1.18, 0.37, 0.15, 0.1, '#2a1f3a'), ball([0.1, 0.13, 0.05], '#2a1f3a', [0, 0.95, 0.42], [0, 0, 0], 8)],
  king: () => [...pumpkin(1.5, 1.7, '#ff7a14', '#d9560a'), tube(0.85, 0.75, 0.5, '#ffd23f', [0, 3.15, 0], [0, 0, 0], 10), ...[0, 1, 2, 3, 4, 5].map((i) => cone(0.2, 0.5, '#ffd23f', [Math.cos(i * 1.047) * 0.72, 3.6, Math.sin(i * 1.047) * 0.72], [0, 0, 0], 4)), box([0.45, 0.6, 0.6], '#3b2350', [-0.6, 0.3, 0]), box([0.45, 0.6, 0.6], '#3b2350', [0.6, 0.3, 0])],
  hag: () => [cone(1.25, 2.8, '#5a2f8f', [0, 1.4, 0], [0, 0, 0], 12), ball(0.62, '#a5e05a', [0, 2.95, 0]), cone(0.17, 0.7, '#86bd55', [0, 2.85, 0.8], [1.6, 0, 0], 6), tube(1.1, 1.1, 0.1, '#241540', [0, 3.35, 0]), cone(0.64, 1.7, '#241540', [0.1, 4.2, -0.1], [-0.15, 0, -0.12]), tube(0.68, 0.68, 0.22, '#ff5ca8', [0, 3.5, 0]), ...eyes(3.05, 0.53, 0.22, 0.13, '#fff36b'), tube(0.07, 0.07, 3.2, '#8a5a3a', [1.2, 1.7, 0.4]), rock(0.36, '#ff5ca8', [1.2, 3.5, 0.4])],
  count: () => [cone(1.3, 3, '#1f1730', [0, 1.5, 0], [0, 0, 0], 10), box([1.1, 1.5, 0.16], '#ffffff', [0, 1.7, 0.66], [-0.28, 0, 0]), box([0.4, 1.2, 0.2], '#c2183c', [0, 1.7, 0.72], [-0.28, 0, 0]), ball([0.66, 0.72, 0.6], '#dfe6f2', [0, 3.3, 0]), ball([0.7, 0.42, 0.64], '#1f1730', [0, 3.75, -0.06]), cone(0.22, 0.5, '#1f1730', [0, 3.62, 0.5], [2.6, 0, 0], 4), box([1.9, 1.2, 0.12], '#c2183c', [0, 2.9, -0.5]), ...eyes(3.35, 0.53, 0.22, 0.12, '#ff2e4d'), cone(0.06, 0.2, '#ffffff', [-0.14, 2.9, 0.58], [3.14, 0, 0], 5), cone(0.06, 0.2, '#ffffff', [0.14, 2.9, 0.58], [3.14, 0, 0], 5)],
};

interface Costume { suit: string; trim: string; skin: string; hat: (parts: Part[]) => void; cape?: string }
const COSTUMES: Record<string, Costume> = {
  calabacin: { suit: '#5a8f3c', trim: '#ff8a1e', skin: '#ffd2a6', hat: (p) => p.push(ball([0.5, 0.3, 0.48], '#ff8a1e', [0, 0.32, 0]), tube(0.05, 0.08, 0.24, '#5a7a2e', [0, 0.66, 0], [0, 0, 0.2], 6), ...[-0.3, 0, 0.3].map((x) => ball([0.14, 0.31, 0.49], '#e8720e', [x, 0.31, 0]))) },
  brujita: { suit: '#6a3fb0', trim: '#ff5ca8', skin: '#ffd2a6', cape: '#4b2a86', hat: (p) => p.push(tube(0.72, 0.72, 0.06, '#3a2070', [0, 0.28, 0]), cone(0.42, 0.95, '#3a2070', [0.05, 0.76, -0.03], [-0.1, 0, -0.14]), tube(0.43, 0.43, 0.12, '#ff5ca8', [0, 0.36, 0])) },
  vampi: { suit: '#22222f', trim: '#e0263c', skin: '#e8ecf5', cape: '#c2183c', hat: (p) => p.push(ball([0.49, 0.36, 0.47], '#17171f', [0, 0.18, -0.05]), cone(0.13, 0.3, '#17171f', [0, 0.2, 0.42], [2.7, 0, 0], 4), box([0.07, 0.11, 0.05], '#ffffff', [-0.09, -0.25, 0.42]), box([0.07, 0.11, 0.05], '#ffffff', [0.09, -0.25, 0.42])) },
  fantasmin: { suit: '#f2f6ff', trim: '#bcd2ee', skin: '#f2f6ff', cape: '#dbe7f8', hat: (p) => p.push(ball([0.52, 0.5, 0.5], '#f2f6ff', [0, 0.06, -0.03])) },
  robotin: { suit: '#8fa3bf', trim: '#ff6b35', skin: '#c8d5e6', hat: (p) => p.push(box([0.9, 0.44, 0.84], '#8fa3bf', [0, 0.24, -0.04]), tube(0.03, 0.03, 0.36, '#4d5a70', [0, 0.6, 0]), ball(0.1, '#ff3b5c', [0, 0.82, 0]), box([0.12, 0.26, 0.26], '#ff6b35', [-0.49, 0.1, 0]), box([0.12, 0.26, 0.26], '#ff6b35', [0.49, 0.1, 0])) },
  luna: { suit: '#27457f', trim: '#ffd23f', skin: '#c98d62', cape: '#1c3160', hat: (p) => p.push(ball([0.5, 0.4, 0.48], '#27457f', [0, 0.17, -0.05]), cone(0.32, 0.8, '#27457f', [0.14, 0.66, -0.06], [0, 0, -0.45]), rock(0.17, '#ffd23f', [0.36, 1.02, -0.06]), ...[0, 1, 2].map((i) => rock(0.07, '#ffd23f', [-0.25 + i * 0.25, 0.44, 0.34]))) },
};

/** Quien juega: cabezón, disfrazado y con su cubo de caramelos. Mira hacia +z. */
export class Kid {
  readonly group = new Group();
  private readonly body: Mesh;
  private readonly head: Mesh;
  private readonly legs: Mesh[];
  private readonly arms: Mesh[];

  constructor(id: string) {
    const { suit, trim, skin, hat, cape } = COSTUMES[id] ?? COSTUMES.calabacin!;
    const ghost = id === 'fantasmin';
    const face: Part[] = [ball([0.46, 0.43, 0.43], skin), ...[-1, 1].flatMap((side) => [ball([0.085, 0.12, 0.05], '#2a1b33', [side * 0.17, 0.02, 0.4 + (ghost ? 0.06 : 0)]), ball(0.028, '#ffffff', [side * 0.17 + 0.025, 0.065, 0.45 + (ghost ? 0.06 : 0)]), ball([0.09, 0.05, 0.03], '#ff9a8a', [side * 0.28, -0.11, 0.36 + (ghost ? 0.07 : 0)])]), box([0.14, 0.035, 0.04], '#8a3a3a', [0, -0.15, 0.42 + (ghost ? 0.06 : 0)])];
    hat(face);
    this.head = model(fuse(face));
    this.head.position.y = 1.32;
    this.body = model(fuse([tube(0.24, 0.36, 0.56, suit, [0, 0.62, 0]), tube(0.34, 0.37, 0.1, trim, [0, 0.4, 0]), ...(cape ? [box([0.66, 0.72, 0.07], cape, [0, 0.62, -0.34], [0.2, 0, 0])] : [])]));
    const limb = (color: string, tip: string, size: number) => fuse([tube(size, size, 0.3, color, [0, -0.12, 0]), ball([size * 1.35, size, size * 1.6], tip, [0, -0.28, 0.03])]);
    this.legs = [-0.14, 0.14].map((x) => { const leg = model(limb(suit, '#3a2432', 0.09)); leg.position.set(x, 0.36, 0); return leg; });
    this.arms = [-0.34, 0.34].map((x, i) => { const arm = model(i ? fuse([limb(suit, skin, 0.075), tube(0.17, 0.13, 0.24, '#ff8a1e', [0, -0.48, 0.05]), tube(0.15, 0.15, 0.04, '#ffd1f0', [0, -0.36, 0.05])]) : limb(suit, skin, 0.075)); arm.position.set(x, 0.82, 0); return arm; });
    this.group.add(this.body, this.head, ...this.legs, ...this.arms);
  }

  pose(run: number, moving: boolean, time: number) {
    const swing = moving ? Math.sin(run) : 0;
    this.legs.forEach((leg, i) => (leg.rotation.x = swing * (i ? -0.9 : 0.9)));
    this.arms.forEach((arm, i) => (arm.rotation.set(swing * (i ? 0.7 : -0.7), 0, i ? 0.25 : -0.25)));
    const hop = moving ? Math.abs(Math.cos(run)) * 0.08 : Math.sin(time * 2.4) * 0.02;
    this.body.position.y = hop;
    this.head.position.y = 1.32 + hop * 1.3;
    this.head.rotation.z = moving ? swing * 0.06 : Math.sin(time * 1.4) * 0.05;
  }
}
