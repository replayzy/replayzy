import { AdditiveBlending, Group } from 'three';
import type { MeshBasicMaterial } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#241838';
export const GOLD = '#e8b84a';
export const MOODS: readonly Mood[] = [
  { sky: '#1c1038', above: '#b8a0f0', below: '#4a2a78', sun: '#e0d0ff', ambient: 1.7, power: 1.5 }, { sky: '#062a48', above: '#90d8f0', below: '#1a5a80', sun: '#d0f4ff', ambient: 1.7, power: 1.5 },
  { sky: '#0c2c20', above: '#b0e8b0', below: '#2a6040', sun: '#f0ffd0', ambient: 1.7, power: 1.5 }, { sky: '#3a1230', above: '#ffb8c8', below: '#7a2a58', sun: '#ffe0d0', ambient: 1.7, power: 1.5 },
  { sky: '#0c1c3c', above: '#c0e8ff', below: '#3a5a90', sun: '#e8f4ff', ambient: 1.8, power: 1.5 }, { sky: '#2a1a08', above: '#ffe0a0', below: '#7a5020', sun: '#fff0c0', ambient: 1.7, power: 1.6 },
];
export const HALL = [
  { tile: ['#4a3278', '#3e2968'], rim: '#6a4aa0', deco: '#9a6af0', ground: '#2a1a4c' }, { tile: ['#1c5a84', '#174c72'], rim: '#2a84a8', deco: '#ff8a7a', ground: '#0c3a5c' }, { tile: ['#2c6448', '#24563c'], rim: '#4a8a5a', deco: '#7ae08a', ground: '#143c2a' },
  { tile: ['#74315c', '#642850'], rim: '#a04a78', deco: '#ffb04a', ground: '#4a1a3c' }, { tile: ['#34558c', '#2b497c'], rim: '#6a94c8', deco: '#bff0ff', ground: '#1c3058' }, { tile: ['#7a5628', '#6a4a20'], rim: '#b8863a', deco: '#40c8c0', ground: '#48300f' },
] as const;

const WEAR: Record<string, (c: string) => Part[]> = {
  farolero: () => [tube(0.24, 0.24, 0.32, INK, [0, 1.78, 0], [0, 0, 0], 16), tube(0.36, 0.36, 0.05, INK, [0, 1.62, 0], [0, 0, 0], 18), tube(0.245, 0.245, 0.08, GOLD, [0, 1.68, 0], [0, 0, 0], 16)], marinero: () => [tube(0.28, 0.24, 0.14, W, [0, 1.68, 0], [0, 0, 0], 16), tube(0.25, 0.25, 0.06, '#2a5ac0', [0, 1.62, 0], [0, 0, 0], 16), ball(0.06, '#ff5a5a', [0, 1.78, 0])],
  jardin: () => [tube(0.3, 0.22, 0.2, '#d8784a', [0, 1.68, 0], [0, 0, 0], 16), ...[-1, 0, 1].map((k) => ball([0.06, 0.16, 0.03], '#6ad05a', [k * 0.1, 1.86, 0], [0, 0, -k * 0.5]))], cristalero: () => [...[0, 1, 2, 3, 4, 5].map((i) => ball([0.1, 0.06, 0.1], ['#ff5a6a', '#ffe066', '#5ad08a', '#5aa0ff', '#c07aff', '#5ae0f0'][i]!, [Math.sin(i * 1.05) * 0.2, 1.64, Math.cos(i * 1.05) * 0.2])), ball([0.16, 0.12, 0.16], W, [0, 1.68, 0])],
  polar: () => [ball([0.35, 0.2, 0.34], '#5aa0e0', [0, 1.55, -0.02]), ball(0.1, W, [0, 1.78, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ball(0.07, W, [Math.sin(i * 0.785) * 0.33, 1.49, Math.cos(i * 0.785) * 0.33]))], mago: () => [cone(0.27, 0.62, '#3a2a8a', [0, 1.92, 0], [0, 0, -0.12], 16), tube(0.42, 0.42, 0.04, '#3a2a8a', [0, 1.62, 0], [0, 0, 0], 18), ball(0.05, GOLD, [0.08, 1.85, 0.17]), ball(0.04, GOLD, [-0.07, 1.98, 0.13])],
  faraon: () => [ball([0.38, 0.26, 0.36], '#ffc23a', [0, 1.5, -0.05]), ...[-1, 1].flatMap((k) => [box([0.13, 0.42, 0.13], '#ffc23a', [k * 0.33, 1.2, 0.05]), box([0.14, 0.07, 0.14], '#1a7ab8', [k * 0.33, 1.28, 0.05]), box([0.14, 0.07, 0.14], '#1a7ab8', [k * 0.33, 1.1, 0.05])]), cone(0.05, 0.18, '#40d0a0', [0, 1.72, 0.26], [0.3, 0, 0], 8)], eclipse: () => [tube(0.5, 0.5, 0.03, '#ffb03a', [0, 1.4, -0.28], [1.571, 0, 0], 28), tube(0.43, 0.43, 0.04, INK, [0.05, 1.42, -0.27], [1.571, 0, 0], 28)],
};
/** Lumi, la luciérnaga farolera. */
export class Firefly {
  readonly group = new Group();
  private readonly wings: Group[] = [];
  constructor(skin: string, glow: string, coat: string) {
    this.group.add(model(fuse([
      ball([0.33, 0.33, 0.31], '#5a4070', [0, 1.3, 0.02], [0, 0, 0], 18), ball([0.25, 0.22, 0.12], '#f8d8b8', [0, 1.26, 0.23], [0, 0, 0], 16), ball([0.29, 0.32, 0.27], coat, [0, 0.8, 0], [0, 0, 0], 18), tube(0.3, 0.3, 0.07, GOLD, [0, 0.99, 0], [0, 0, 0], 18), ball(0.05, GOLD, [0, 0.98, 0.3]),
      ...[-1, 1].flatMap((k) => [ball([0.07, 0.1, 0.04], W, [k * 0.11, 1.3, 0.33]), ball([0.045, 0.07, 0.03], INK, [k * 0.105, 1.3, 0.36]), ball(0.017, W, [k * 0.09, 1.33, 0.39]), ball([0.05, 0.03, 0.02], '#ff9a9a', [k * 0.18, 1.2, 0.32]), tube(0.015, 0.02, 0.32, INK, [k * 0.17, 1.7, 0.1], [0.2, 0, -k * 0.5], 6), ball(0.06, glow, [k * 0.25, 1.86, 0.14]), ball([0.08, 0.08, 0.17], coat, [k * 0.3, 0.82, 0.16], [0.3, k * 0.2, 0]), ball([0.09, 0.07, 0.13], INK, [k * 0.13, 0.34, 0.08])]),
      ...[-1, 0, 1].map((i) => ball([0.025, 0.016, 0.02], INK, [i * 0.04, 1.17 + Math.abs(i) * 0.012, 0.345])), ...(WEAR[skin] ?? WEAR.farolero!)(coat),
    ])), model(fuse([ball([0.27, 0.3, 0.27], glow, [0, 0.5, -0.12], [-0.3, 0, 0], 18)]), bright()));
    for (const k of [-1, 1]) {
      const wing = new Group();
      wing.add(model(fuse([ball([0.36, 0.17, 0.03], '#e8f4ff', [k * 0.36, 0.14, 0], [0, 0, k * 0.4], 16), ball([0.24, 0.12, 0.03], '#d0e4ff', [k * 0.27, -0.08, 0], [0, 0, -k * 0.3], 14)]), bright(0.6)));
      wing.position.set(k * 0.1, 0.95, -0.24);
      this.wings.push(wing);
      this.group.add(wing);
    }
  }
  flap(time: number) { this.wings.forEach((wing, i) => { wing.rotation.y = (i ? 1 : -1) * (0.5 + Math.sin(time * 26) * 0.4); }); }
}

const halo = (opacity: number) => {
  const material = bright(opacity) as MeshBasicMaterial;
  material.blending = AdditiveBlending;
  material.depthWrite = false;
  return { material, shadow: false };
};
export class Hall extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 34, far: 74, sun: [-5, 14, 6], shadow: 10 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const hex = (r: number, h: number, y: number) => tube(r, r, h, W, [0, y, 0], [0, 0, 0], 6);
    this.bits = {
      slab: batch([box([1, 1, 1], W)], 12), tile: batch([box([0.95, 0.16, 0.95], W, [0, -0.08, 0])], 70), spot: batch([tube(0.44, 0.46, 0.08, W, [0, 0.04, 0], [0, 0, 0], 24)], 14, { shadow: false }), ring: batch(Array.from({ length: 4 }, (_, i) => box([1, 0.06, 0.07], W, [Math.sin(i * 1.571) * 0.47, 0.06, Math.cos(i * 1.571) * 0.47], [0, i * 1.571, 0])), 3, { material: bright(), shadow: false }),
      mirror: batch([box([0.92, 0.62, 0.07], GOLD, [0, 0.45, 0]), box([0.8, 0.5, 0.1], '#e4f2ff', [0, 0.45, 0]), box([0.1, 0.44, 0.11], W, [-0.16, 0.45, 0], [0, 0, -0.4]), box([0.05, 0.44, 0.11], W, [0.02, 0.45, 0], [0, 0, -0.4]), ...[-1, 1].map((k) => ball(0.09, GOLD, [k * 0.46, 0.8, 0])), tube(0.12, 0.2, 0.14, GOLD, [0, 0.1, 0], [0, 0, 0], 14)], 12), split: batch([...[-2, -1, 0, 1, 2].map((i) => box([0.08, 0.6, 0.06], '#bfa0ff', [i * 0.2, 0.45, 0])), box([0.96, 0.08, 0.1], '#f4ecff', [0, 0.78, 0]), box([0.96, 0.08, 0.1], '#f4ecff', [0, 0.14, 0]), tube(0.12, 0.2, 0.1, '#bfa0ff', [0, 0.08, 0], [0, 0, 0], 14)], 6),
      lamp: batch([tube(0.32, 0.4, 0.2, GOLD, [0, 0.1, 0], [0, 0, 0], 18), ball([0.3, 0.3, 0.3], '#c8963a', [0, 0.45, 0], [0, 0, 0], 18), tube(0.2, 0.25, 0.34, GOLD, [0, 0.45, 0.26], [1.571, 0, 0], 18), tube(0.27, 0.27, 0.07, '#fff0c0', [0, 0.45, 0.42], [1.571, 0, 0], 18), ball(0.09, GOLD, [0, 0.79, 0])], 4), bulb: batch([ball([0.2, 0.2, 0.08], W, [0, 0.45, 0.43], [0, 0, 0], 16), ball(0.13, W, [0, 0.7, 0], [0, 0, 0], 12)], 4, { material: bright(), shadow: false }),
      stand: batch([tube(0.36, 0.42, 0.12, GOLD, [0, 0.06, 0], [0, 0, 0], 6), tube(0.28, 0.32, 0.08, '#c8963a', [0, 0.15, 0], [0, 0, 0], 6)], 8), gem: batch([tube(0.3, 0.2, 0.46, W, [0, 0.42, 0], [0, 0, 0], 6), tube(0.02, 0.3, 0.3, W, [0, 0.8, 0], [0, 0, 0], 6)], 8), shine: batch([tube(0.3, 0.2, 0.46, W, [0, 0.42, 0], [0, 0, 0], 6), tube(0.02, 0.3, 0.3, W, [0, 0.8, 0], [0, 0, 0], 6)], 8, { material: bright(), shadow: false }),
      dot: batch([ball(0.085, W, [0, 0, 0], [0, 0, 0], 12)], 26, { material: bright(), shadow: false }), glass: batch([box([0.62, 0.66, 0.62], W, [0, 0.4, 0])], 4, { material: bright(0.6), shadow: false }), cage: batch([...[-1, 1].flatMap((a) => [-1, 1].map((b) => box([0.08, 0.8, 0.08], GOLD, [a * 0.34, 0.4, b * 0.34]))), ...[0.05, 0.78].flatMap((y) => [0, 1, 2, 3].map((i) => box([0.76, 0.07, 0.08], GOLD, [Math.sin(i * 1.571) * 0.34, y, Math.cos(i * 1.571) * 0.34], [0, i * 1.571, 0])))], 4), gate: batch([hex(0.44, 0.1, 0.05), hex(0.34, 0.14, 0.06)], 4), swirl: batch([0, 1, 2].flatMap((a) => [0, 1, 2, 3].map((i) => ball(0.1 - i * 0.018, W, [Math.sin(a * 2.094 + i * 0.5) * (0.08 + i * 0.09), 0.45, Math.cos(a * 2.094 + i * 0.5) * (0.08 + i * 0.09)], [0, 0, 0], 10))), 8, { material: bright(), shadow: false }),
      beam: batch([box([0.07, 0.07, 1], W)], 260, { material: bright(), shadow: false }), aura: batch([box([0.24, 0.16, 1], W)], 260, halo(0.13)), glow: batch([ball(1, W, [0, 0, 0], [0, 0, 0], 18)], 40, halo(0.1)), pool: batch([tube(1, 1, 0.01, W, [0, 0, 0], [0, 0, 0], 28)], 40, halo(0.2)),
      spire: batch([0, 1, 2, 3].map((i) => tube(0.02, 0.26 - i * 0.03, 1.5 - i * 0.28, W, [Math.sin(i * 1.9) * 0.3 * Number(i > 0), 0.7 - i * 0.14, Math.cos(i * 1.9) * 0.3 * Number(i > 0)], [Math.cos(i * 1.9) * 0.28 * Number(i > 0), 0, -Math.sin(i * 1.9) * 0.28 * Number(i > 0)], 6)), 30), star: batch([ball(0.05, W)], 60, { material: bright(), shadow: false }), pillar: batch([box([0.9, 0.2, 0.9], W, [0, 0.1, 0]), tube(0.28, 0.32, 1.7, W, [0, 1, 0], [0, 0, 0], 12), box([0.8, 0.18, 0.8], W, [0, 1.9, 0])], 10),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
