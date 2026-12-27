import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#22201c';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#a8e0f5', above: '#ffffff', below: '#6f9a4a', sun: '#fff0c8', ambient: 1.8, power: 2.4 },
  { sky: '#ffc89a', above: '#fff0d8', below: '#b8703a', sun: '#ffdca0', ambient: 1.8, power: 2.4 },
  { sky: '#a8e8c8', above: '#f0ffe8', below: '#3f8a4a', sun: '#fff8c0', ambient: 1.8, power: 2.3 },
  { sky: '#b8d8ff', above: '#ffffff', below: '#8fa8d8', sun: '#ffe8f0', ambient: 2, power: 2 },
];
export const LAND = [
  { water: '#3fa8d0', bank: '#7fc05a', soil: '#a87a4a', tree: '#3f9a5a', rock: '#8a94a0' },
  { water: '#3f98b8', bank: '#e0a058', soil: '#c06a38', tree: '#e0702e', rock: '#c8784a' },
  { water: '#2fae98', bank: '#5fb84a', soil: '#8a6a3a', tree: '#2f9a4a', rock: '#6a8a72' },
  { water: '#4a9ae0', bank: '#eef6ff', soil: '#9ab0d0', tree: '#5a8ab0', rock: '#b8d0ea' },
] as const;

const eyes = (y: number, z: number, gap = 0.13, r = 0.06): Part[] => [-1, 1].map((k) => ball(r, INK, [k * gap, y, z]));
interface Look { fur: string; vest: string; hull: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  castor: { fur: '#8a5430', vest: '#ffc21f', hull: '#c8402a', extra: (p) => p.push(...[-1, 1].map((k) => ball(0.1, '#6a3c20', [k * 0.24, 1.42, 0])), ball([0.2, 0.14, 0.14], '#c89a6a', [0, 1.05, -0.3]), box([0.13, 0.13, 0.05], W, [0, 0.93, -0.38]), ball([0.27, 0.08, 0.4], '#5a3420', [0, 0.35, 0.55])) },
  rana: { fur: '#4fb84a', vest: '#ff7a2e', hull: '#ffd23f', extra: (p) => p.push(...[-1, 1].flatMap((k) => [ball(0.15, '#4fb84a', [k * 0.18, 1.42, -0.05]), ball(0.09, W, [k * 0.18, 1.47, -0.15])])) },
  alce: { fur: '#9a6a42', vest: '#e8392f', hull: '#2f7fb8', extra: (p) => p.push(...[-1, 1].flatMap((k) => [ball([0.4, 0.09, 0.2], '#e0c89a', [k * 0.5, 1.55, 0], [0, 0, k * 0.35]), cone(0.08, 0.3, '#e0c89a', [k * 0.72, 1.75, 0], [0, 0, 0], 5)]), ball([0.24, 0.2, 0.26], '#c8a07a', [0, 0.98, -0.3])) },
  mapache: { fur: '#8a8f98', vest: '#3fb8a0', hull: '#5a4a9a', extra: (p) => p.push(box([0.52, 0.14, 0.1], INK, [0, 1.16, -0.28]), ...[-1, 1].flatMap((k) => [cone(0.12, 0.22, '#8a8f98', [k * 0.22, 1.5, 0], [0, 0, 0], 4), ball(0.05, W, [k * 0.13, 1.18, -0.35])]), ...[0, 1, 2, 3].map((i) => ball([0.15, 0.13, 0.13], i % 2 ? INK : '#8a8f98', [0, 0.4 + i * 0.12, 0.5 + i * 0.12]))) },
  panda: { fur: W, vest: '#2a2f38', hull: '#3f9a5a', extra: (p) => p.push(...[-1, 1].flatMap((k) => [ball(0.13, INK, [k * 0.26, 1.44, 0]), ball([0.1, 0.12, 0.05], INK, [k * 0.14, 1.16, -0.29]), ball(0.04, W, [k * 0.14, 1.18, -0.34])])) },
  cocodrilo: { fur: '#3f8a4a', vest: '#ffe04a', hull: '#ff8a2e', extra: (p) => p.push(ball([0.2, 0.11, 0.42], '#3f8a4a', [0, 1.02, -0.5]), ball([0.18, 0.05, 0.38], '#c8e89a', [0, 0.93, -0.48]), ...[-1, 1].map((k) => ball(0.12, '#3f8a4a', [k * 0.16, 1.4, -0.12])), ...[0, 1, 2].map((i) => cone(0.09, 0.2, '#2a6a38', [0, 1.45 - i * 0.3, 0.2 + i * 0.08], [0.7, 0, 0], 4))) },
  vikinga: { fur: '#ffd0a0', vest: '#5a7fb8', hull: '#c8402a', extra: (p) => p.push(ball([0.35, 0.26, 0.35], '#9aa4b0', [0, 1.35, 0.02]), ...[-1, 1].flatMap((k) => [cone(0.09, 0.36, '#fff3d8', [k * 0.4, 1.55, 0], [0, 0, -k * 0.5], 6), ball([0.09, 0.32, 0.09], '#ffc83f', [k * 0.32, 0.85, 0.05])])) },
  yeti: { fur: '#e0f4ff', vest: '#7fb8e8', hull: '#2f9fd8', extra: (p) => p.push(ball([0.24, 0.2, 0.08], '#7fb8e8', [0, 1.12, -0.28]), ...[-1, 1].map((k) => cone(0.09, 0.28, '#ffc83f', [k * 0.24, 1.55, 0], [0, 0, -k * 0.4], 5)), box([0.2, 0.05, 0.05], INK, [0, 1.02, -0.36])) },
};

/** Canoa con remero; avanza hacia -z. */
export class Canoe {
  readonly group = new Group();
  readonly rower: Group = new Group();
  readonly paddle: Mesh;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.castor!;
    const hull: Part[] = [ball([0.58, 0.42, 1.95], look.hull, [0, 0.12, 0], [0, 0, 0], 10), ball([0.44, 0.2, 1.6], '#6a4426', [0, 0.42, 0], [0, 0, 0], 10), ...[-1, 1].flatMap((k) => [ball([0.13, 0.42, 0.24], look.hull, [0, 0.52, k * 1.72], [k * 0.35, 0, 0]), box([0.95, 0.08, 0.2], '#d8a868', [0, 0.52, k * 0.7]), ball([0.09, 0.09, 1.5], '#fff3d8', [k * 0.5, 0.36, 0])])];
    this.group.add(model(fuse(hull)), this.rower);
    const body: Part[] = [ball([0.33, 0.42, 0.28], look.fur, [0, 0.58, 0]), ball([0.36, 0.3, 0.31], look.vest, [0, 0.62, 0]), ball([0.33, 0.31, 0.3], look.fur, [0, 1.18, 0])];
    if (!['mapache', 'panda'].includes(id)) body.push(...eyes(1.22, -0.29));
    if (!['mapache', 'cocodrilo', 'castor', 'alce', 'yeti'].includes(id)) body.push(ball([0.06, 0.04, 0.04], INK, [0, 1.1, -0.31]));
    look.extra(body);
    this.rower.add(model(fuse(body)));
    this.paddle = model(fuse([tube(0.045, 0.045, 2.3, '#d8a868', [0, 0, 0], [0, 0, Math.PI / 2], 7), ball([0.32, 0.15, 0.05], look.hull, [1.25, 0, 0]), ball([0.32, 0.15, 0.05], look.hull, [-1.25, 0, 0]), ball(0.1, look.fur, [0.32, 0, 0]), ball(0.1, look.fur, [-0.32, 0, 0])]));
    this.paddle.position.set(0, 0.76, -0.42);
    this.rower.add(this.paddle);
  }
}

export class Valley extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 38, far: 82, sun: [-13, 24, 10], shadow: 24 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      water: batch([box([1, 0.3, 1.04], W, [0, -0.15, 0])], 110), foam: batch([box([1, 0.03, 0.12], W)], 170, glow(0.6)), edge: batch([box([0.32, 0.05, 1.1], W)], 220, glow(0.75)), curtain: batch([box([1, 1, 0.2], W)], 8, glow(0.92)), streak: batch([box([0.24, 0.9, 0.1], W)], 80, glow()), puff: batch([ball([0.8, 0.45, 0.6], W)], 60, glow(0.85)),
      bank: batch([box([26, 3, 2.1], W, [13, -1.5, 0])], 120), lip: batch([rock([1.25, 0.9, 1.35], W)], 130), rock: batch([rock([1, 0.95, 1], W, [0, 0.2, 0]), rock([0.55, 0.6, 0.55], W, [0.6, 0.1, 0.4], [0, 1, 0]), ball([0.42, 0.09, 0.4], '#ffffff', [-0.05, 1.08, 0])], 40),
      pine: batch([tube(0.2, 0.28, 1, '#7a5030', [0, 0.5, 0]), cone(1.3, 1.7, W, [0, 1.7, 0], [0, 0, 0], 7), cone(1, 1.5, W, [0, 2.7, 0], [0, 0.4, 0], 7), cone(0.66, 1.2, W, [0, 3.6, 0], [0, 0.8, 0], 7)], 70), round: batch([tube(0.22, 0.32, 1.8, '#7a5030', [0, 0.9, 0]), rock([1.35, 1.25, 1.3], W, [0, 2.7, 0]), rock([0.85, 0.8, 0.85], W, [0.75, 2.1, 0.3])], 50), palm: batch([tube(0.16, 0.26, 3.4, '#a87a4a', [0.2, 1.7, 0], [0, 0, -0.12]), ...Array.from({ length: 7 }, (_, i) => ball([1.2, 0.09, 0.32], W, [0.4 + Math.cos(i * 0.9) * 0.95, 3.35, Math.sin(i * 0.9) * 0.95], [0, -i * 0.9, -0.35], 6))], 50), mesa: batch([rock([4.6, 6, 4], W, [0, 2, 0]), rock([3.4, 4.4, 3.2], W, [3.4, 1, 1], [0, 1, 0])], 22), snow: batch([cone(3.6, 6.4, '#8fb0dc', [0, 3, 0], [0, 0, 0], 6), cone(1.75, 3.1, W, [0, 4.75, 0], [0, 0, 0], 6)], 22), tuft: batch([0, 1, 2, 3, 4].map((i) => cone(0.1, 0.7, W, [Math.cos(i * 1.26) * 0.2, 0.3, Math.sin(i * 1.26) * 0.2], [Math.sin(i * 1.26) * 0.4, 0, -Math.cos(i * 1.26) * 0.4], 4)), 90), flower: batch([ball(0.17, W, [0, 0.42, 0]), ball(0.08, '#ffd23f', [0, 0.52, 0.06]), tube(0.03, 0.03, 0.4, '#4f9a4a', [0, 0.2, 0])], 60),
      log: batch([tube(0.5, 0.5, 3.4, '#8a5a34', [0, 0.18, 0], [0, 0, Math.PI / 2], 10), tube(0.4, 0.4, 3.44, '#e8c08a', [0, 0.18, 0], [0, 0, Math.PI / 2], 10), tube(0.13, 0.16, 0.5, '#8a5a34', [0.6, 0.7, 0], [0.3, 0, 0.3])], 12), swirl: batch([0, 1, 2].flatMap((k) => Array.from({ length: 12 }, (_, i) => { const a = i * 0.24 + k * 2.09; const r = 0.4 + i * 0.14; return box([0.42, 0.04, 0.16], W, [Math.cos(a) * r, 0.05, Math.sin(a) * r], [0, -a - 1.3, 0]); })), 10, glow(0.85)), croc: batch(croc(), 12), fish: batch([ball([0.18, 0.24, 0.5], '#ff8a5a'), ball([0.15, 0.16, 0.44], '#ffd8b8', [0, -0.09, -0.02]), cone(0.22, 0.32, '#e8602e', [0, 0, 0.6], [-Math.PI / 2, 0, 0], 4), ball(0.05, INK, [0.15, 0.06, -0.28]), ball(0.05, INK, [-0.15, 0.06, -0.28])], 60),
      post: batch([tube(0.12, 0.12, 2.6, W, [0, 1.3, 0]), tube(0.13, 0.13, 0.5, '#ffffff', [0, 0.9, 0]), tube(0.13, 0.13, 0.5, '#ffffff', [0, 2, 0]), ball(0.24, W, [0, 0.05, 0])], 24), banner: batch([box([3.1, 0.55, 0.08], W, [0, 2.5, 0])], 12), turbo: batch([-0.5, 0, 0.5].flatMap((z) => [box([0.85, 0.08, 0.26], W, [0.3, 0.1, z], [0, -0.7, 0]), box([0.85, 0.08, 0.26], W, [-0.3, 0.1, z], [0, 0.7, 0])]), 10, glow()), ring: batch(Array.from({ length: 12 }, (_, i) => ball([0.28, 0.2, 0.2], i % 3 ? '#ffffff' : '#ff4a3a', [Math.cos(i * 0.5236) * 0.62, 0.35, Math.sin(i * 0.5236) * 0.62], [0, -i * 0.5236 + Math.PI / 2, 0])), 5), bridge: batch([box([19, 0.24, 1.7], '#a87444', [0, 4.6, 0]), ...[-1, 1].flatMap((k) => [box([19, 0.12, 0.12], '#8a5a34', [0, 5.4, k * 0.8]), ...[-7, -3.5, 0, 3.5, 7].map((x) => box([0.14, 0.9, 0.14], '#8a5a34', [x, 5, k * 0.8]))])], 3), bear: batch(bear(), 6), tent: batch([cone(1.5, 1.8, '#ff9a3a', [0, 0.9, 0], [0, Math.PI / 4, 0], 4), cone(0.7, 1.1, '#5a3420', [0, 0.5, 0.62], [0, Math.PI / 4, 0], 4), tube(0.14, 0.14, 0.9, '#7a5030', [2, 0.15, 0.6], [0, 0.5, Math.PI / 2]), cone(0.26, 0.6, '#ffb02e', [2, 0.45, 0.6], [0, 0, 0], 5)], 6), berg: batch([rock([1.4, 1.5, 1.3], '#e8f8ff', [0, 0.4, 0]), rock([0.8, 1, 0.8], W, [0.9, 0.2, 0.3])], 10),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
function croc(): Part[] {
  const g = '#4a9a4a';
  const p: Part[] = [ball([1.1, 0.34, 0.5], g, [0.1, 0.12, 0]), ball([0.75, 0.18, 0.34], g, [-1.3, 0.16, 0]), ball([0.6, 0.18, 0.2], g, [1.35, 0.1, 0]), box([1.1, 0.06, 0.5], W, [-1.35, 0.06, 0])];
  for (const k of [-1, 1]) p.push(ball(0.19, g, [-0.75, 0.42, k * 0.22]), ball(0.13, '#ffe04a', [-0.8, 0.48, k * 0.27]), ball(0.07, INK, [-0.88, 0.5, k * 0.31]));
  for (let i = 0; i < 5; i++) p.push(cone(0.14, 0.3, '#2f7a3a', [-0.3 + i * 0.36, 0.48 - i * 0.03, 0], [0, 0, 0], 4));
  return p;
}
function bear(): Part[] {
  const c = '#8a5a38';
  const p: Part[] = [ball([0.8, 0.95, 0.7], c, [0, 0.9, 0]), ball([0.5, 0.6, 0.3], '#c89a6a', [0, 0.85, 0.48]), ball(0.5, c, [0, 2, 0.1]), ball([0.24, 0.18, 0.2], '#c89a6a', [0, 1.9, 0.55]), ball([0.09, 0.07, 0.06], INK, [0, 1.97, 0.74])];
  for (const k of [-1, 1]) p.push(ball(0.17, c, [k * 0.36, 2.42, 0]), ball(0.06, INK, [k * 0.18, 2.12, 0.54]), ball([0.22, 0.5, 0.22], c, [k * 0.85, 1.35, 0.1], [0, 0, k * 2.4]));
  return p;
}
