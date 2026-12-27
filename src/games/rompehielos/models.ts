import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#13263d';
const W = '#ffffff';
export const SEAS: readonly { mood: Mood; water: string; deep: string; aurora: readonly string[] }[] = [
  { mood: { sky: '#bfe9ff', above: '#ffffff', below: '#6fb8e0', sun: '#fff3d8', ambient: 1.9, power: 2.1 }, water: '#2f9fd8', deep: '#1f7fba', aurora: ['#ffffff', '#e8f8ff'] },
  { mood: { sky: '#ffc9b8', above: '#fff0e0', below: '#8a8fd0', sun: '#ffd6a0', ambient: 1.85, power: 2.1 }, water: '#5a86d8', deep: '#456abb', aurora: ['#ffe0a8', '#ffb0a0'] },
  { mood: { sky: '#16325f', above: '#a8d0ff', below: '#2f6a90', sun: '#d8ecff', ambient: 2, power: 1.7 }, water: '#1f5f9a', deep: '#174a7d', aurora: ['#4affb0', '#5ad8ff'] },
  { mood: { sky: '#2c2358', above: '#d0c0ff', below: '#5a4a90', sun: '#ffe0ff', ambient: 2, power: 1.7 }, water: '#3a4a9a', deep: '#2d3a80', aurora: ['#ff7ad0', '#8a7aff'] },
];

const hull = (color: string, trim: string): Part[] => [ball([1.36, 0.5, 0.52], color, [0, 0.12, 0], [0, 0, 0], 12), box([2.3, 0.14, 0.86], trim, [0, 0.5, 0]), box([2.2, 0.3, 0.8], color, [0, 0.34, 0])];
const portholes = (y: number, z: number, xs: number[]): Part[] => xs.map((x) => ball([0.1, 0.1, 0.05], '#bff0ff', [x, y, z]));
const SHIPS: Record<string, () => Part[]> = {
  polar: () => [...hull('#e8392f', W), box([1, 0.5, 0.62], W, [-0.1, 0.8, 0]), box([0.7, 0.34, 0.5], W, [-0.1, 1.2, 0]), box([0.74, 0.12, 0.55], '#e8392f', [-0.1, 1.42, 0]), box([0.56, 0.16, 0.54], '#22405f', [-0.1, 1.22, 0]), tube(0.15, 0.17, 0.5, '#ffc72c', [0.62, 0.85, 0]), tube(0.16, 0.16, 0.12, INK, [0.62, 1.1, 0]), ...portholes(0.36, 0.44, [-0.7, -0.2, 0.3, 0.8])],
  pesquero: () => [...hull('#2f7fd8', W), box([0.7, 0.6, 0.6], W, [0.6, 0.85, 0]), box([0.8, 0.1, 0.7], '#ffd23f', [0.6, 1.2, 0]), box([0.1, 1.5, 0.1], '#8a5a38', [-0.3, 1.2, 0]), box([1.1, 0.08, 0.08], '#8a5a38', [-0.7, 1.7, 0], [0, 0, 0.35]), ball([0.28, 0.2, 0.2], '#ff9a2e', [-0.8, 0.65, 0.1]), ball([0.24, 0.2, 0.2], '#ffd23f', [-0.45, 0.65, 0.1])],
  vikingo: () => [...hull('#a8643a', '#7a4526'), box([0.1, 1.7, 0.1], '#7a4526', [0, 1.3, 0]), box([1.5, 1, 0.08], W, [0, 1.5, 0.08], [0.1, 0, 0]), box([0.3, 1, 0.1], '#e8392f', [-0.4, 1.5, 0.09], [0.1, 0, 0]), box([0.3, 1, 0.1], '#e8392f', [0.4, 1.5, 0.09], [0.1, 0, 0]), ...[-0.8, -0.3, 0.3, 0.8].map((x, i) => tube(0.2, 0.2, 0.08, i % 2 ? '#ffd23f' : '#3f9fd8', [x, 0.42, 0.45], [Math.PI / 2, 0, 0], 10)), box([0.2, 0.9, 0.2], '#7a4526', [1.3, 0.8, 0], [0, 0, -0.3]), ball([0.28, 0.2, 0.18], '#7a4526', [1.5, 1.3, 0])],
  vapor: () => [...hull('#2a2f45', '#ff9a2e'), box([1.6, 0.36, 0.64], W, [0, 0.75, 0]), box([1.1, 0.26, 0.54], '#ffe6c0', [0, 1.05, 0]), ...[-0.35, 0.05, 0.45].flatMap((x) => [tube(0.13, 0.15, 0.7, '#ff9a2e', [x, 1.45, 0]), tube(0.14, 0.14, 0.14, INK, [x, 1.8, 0])]), ...portholes(0.75, 0.33, [-0.6, -0.2, 0.2, 0.6])],
  pato: () => [ball([1.1, 0.62, 0.6], '#ffd21f', [0, 0.3, 0]), ball([0.5, 0.5, 0.48], '#ffd21f', [0, 1.05, 0.05]), ball([0.26, 0.1, 0.26], '#ff7a1f', [0, 0.98, 0.52]), ball([0.07, 0.1, 0.05], INK, [-0.2, 1.18, 0.46]), ball([0.07, 0.1, 0.05], INK, [0.2, 1.18, 0.46]), ball([0.3, 0.3, 0.44], '#ffb800', [-1, 0.4, 0]), ball([0.3, 0.3, 0.44], '#ffb800', [1, 0.4, 0])],
  orca: () => [ball([1.4, 0.56, 0.56], '#1f2738', [0, 0.26, 0]), ball([1, 0.3, 0.5], W, [0, 0.1, 0.16]), cone(0.28, 0.9, '#1f2738', [0, 1, 0], [-0.2, 0, 0], 4), ball([0.2, 0.1, 0.08], W, [-0.5, 0.52, 0.42]), ball([0.2, 0.1, 0.08], W, [0.5, 0.52, 0.42]), ball(0.06, INK, [-0.3, 0.42, 0.52]), ball(0.06, INK, [0.3, 0.42, 0.52]), ball([0.34, 0.08, 0.2], '#1f2738', [-1.4, 0.3, 0], [0, 0, 0.4]), ball([0.34, 0.08, 0.2], '#1f2738', [1.4, 0.3, 0], [0, 0, -0.4])],
  submarino: () => [ball([1.4, 0.52, 0.54], '#ffc21f', [0, 0.28, 0]), tube(0.32, 0.38, 0.5, '#ffc21f', [0, 0.85, 0]), box([0.07, 0.6, 0.07], '#3fb8c8', [0.1, 1.3, 0]), box([0.1, 0.1, 0.26], '#3fb8c8', [0.1, 1.6, 0.1]), ...[-0.65, 0, 0.65].flatMap((x) => [tube(0.22, 0.22, 0.08, '#3fb8c8', [x, 0.36, 0.48], [Math.PI / 2, 0, 0], 12), ball([0.15, 0.15, 0.06], '#d8fbff', [x, 0.36, 0.52])])],
  platillo: () => [ball([1.4, 0.26, 0.7], '#a88aff', [0, 0.35, 0]), ball([1, 0.2, 0.52], '#d8ccff', [0, 0.48, 0]), ball([0.5, 0.5, 0.42], '#7affc8', [0, 0.7, 0]), ball([0.12, 0.16, 0.08], INK, [-0.16, 0.86, 0.36]), ball([0.12, 0.16, 0.08], INK, [0.16, 0.86, 0.36]), ...[-1, -0.5, 0, 0.5, 1].map((x) => ball(0.1, '#ffd23f', [x, 0.28, 0.62 - Math.abs(x) * 0.22]))],
};

export class Ship {
  readonly group = new Group();
  constructor(id: string) {
    this.group.add(model(fuse((SHIPS[id] ?? SHIPS.polar!)())));
  }
}

export class Arctic extends World {
  readonly bits;
  constructor(sea: number) {
    super({ mood: SEAS[sea]!.mood, near: 34, far: 80, sun: [-9, 17, 8], shadow: 15 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const block = (extra: Part[] = []): Part[] => [box([1.42, 0.82, 0.92], W, [0, 0.41, 0]), ...extra];
    this.bits = {
      water: batch([box([120, 0.4, 90], W, [0, -0.9, 0])], 1), lane: batch([box([13.9, 0.1, 34], W, [0, -0.66, 0])], 1), ripple: batch([box([1.5, 0.03, 0.09], W)], 60, glow(0.35)),
      snow: batch(block([box([1.3, 0.2, 0.8], '#ffffff', [0, 0.9, 0]), ball([0.3, 0.12, 0.24], '#ffffff', [-0.3, 1, 0.1])]), 70), ice: batch(block([box([1.1, 0.06, 0.12], W, [0.05, 0.84, -0.28]), box([0.5, 0.06, 0.12], W, [-0.3, 0.84, -0.08])]), 70), crack: batch([box([0.7, 0.03, 0.06], INK, [0.1, 0.86, 0.1], [0, 0.6, 0]), box([0.4, 0.03, 0.06], INK, [-0.2, 0.86, 0.22], [0, -0.7, 0]), box([0.06, 0.5, 0.03], INK, [0.1, 0.45, 0.47], [0, 0, 0.5]), box([0.06, 0.3, 0.03], INK, [-0.06, 0.25, 0.47], [0, 0, -0.6])], 70),
      stone: batch([rock([0.8, 0.62, 0.56], '#6a7488', [0, 0.35, 0]), rock([0.45, 0.4, 0.4], '#8a94a8', [0.35, 0.55, 0.12]), ball([0.5, 0.1, 0.3], W, [-0.1, 0.9, 0])], 24), bomb: batch(block([box([1.44, 0.2, 0.94], '#ffd23f', [0, 0.42, 0]), box([0.12, 0.36, 0.06], W, [0, 0.42, 0.48]), tube(0.05, 0.05, 0.3, '#ffe6c0', [0, 0.95, 0], [0, 0, 0.4], 6), ball(0.1, '#ff9a2e', [-0.07, 1.1, 0])]), 30), fishy: batch(block([ball([0.34, 0.1, 0.2], '#ff9a2e', [-0.08, 0.86, 0]), cone(0.18, 0.26, '#ff9a2e', [0.36, 0.86, 0], [0, 0, Math.PI / 2], 4), ball(0.05, INK, [-0.26, 0.94, 0.04])]), 12), man: batch(snowman(), 10),
      ball: batch([ball(0.28, W, [0, 0, 0], [0, 0, 0], 12), box([0.58, 0.05, 0.58], '#ffc72c')], 14), trail: batch([ball(0.24, W)], 90, glow(0.4)), flame: batch([ball(0.4, '#ff7a1f'), ball(0.3, '#ffd23f', [0, 0.14, 0])], 14, glow()),
      shot: batch([ball([0.1, 0.1, 0.24], '#ffd23f')], 30, glow()), flake: batch([ball(0.27, W), ball(0.15, '#d8f0ff', [0.16, 0.12, 0.1])], 16), net: batch([box([13.6, 0.1, 0.1], '#ffd23f', [0, 0.1, 0]), ...Array.from({ length: 15 }, (_, i) => ball(0.17, i % 2 ? '#ff4b4b' : W, [-6.6 + i * 0.94, 0.1, 0]))], 1), gun: batch([tube(0.13, 0.17, 0.7, '#33415a', [0, 0.75, -0.2], [-1.35, 0, 0], 9)], 2),
      fish: batch([ball([0.3, 0.17, 0.12], '#9fdcff'), cone(0.16, 0.24, '#5ab0e8', [0.36, 0, 0], [0, 0, Math.PI / 2], 4), ball(0.05, INK, [-0.16, 0.06, 0.1])], 40), crate: batch([box([0.78, 0.6, 0.6], W), box([0.8, 0.62, 0.16], '#ffffff')], 12), tag: batch([ball([0.2, 0.2, 0.05], W)], 12, glow()),
      wall: batch([rock([1.2, 1.5, 1.1], W, [0, 0.1, 0])], 40), berg: batch([rock([2.6, 2.6, 2.4], '#e4f6ff', [0, 0.4, 0]), rock([1.5, 3.8, 1.5], W, [1, 1, -0.4], [0.2, 1, 0]), rock([1.6, 1.5, 1.6], '#c4e8fa', [-1.8, 0, 0.8])], 26), floe: batch([tube(1.4, 1.5, 0.35, W, [0, 0, 0], [0, 0, 0], 7)], 26), penguin: batch(penguin(), 14), bear: batch(bear(), 3), igloo: batch(igloo(), 3), glow: batch([box([1, 1, 0.1], W)], 40, glow(0.32)),
      yeti: batch(yeti(), 1), foam: batch([ball([0.6, 0.12, 0.3], W)], 12, glow(0.7)),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}

function snowman(): Part[] {
  return [ball(0.5, W, [0, 0.36, 0]), ball(0.36, W, [0, 1, 0]), cone(0.08, 0.36, '#ff8a1f', [0, 1, 0.45], [Math.PI / 2, 0, 0], 6), ball(0.055, INK, [-0.13, 1.12, 0.31]), ball(0.055, INK, [0.13, 1.12, 0.31]), tube(0.36, 0.36, 0.05, INK, [0, 1.28, 0]), tube(0.24, 0.24, 0.34, INK, [0, 1.46, 0]), tube(0.33, 0.33, 0.13, '#e8392f', [0, 0.74, 0]), box([0.7, 0.05, 0.05], '#7a4526', [0.5, 0.6, 0], [0, 0, 0.6]), box([0.7, 0.05, 0.05], '#7a4526', [-0.5, 0.6, 0], [0, 0, -0.6])];
}
function penguin(): Part[] {
  const p: Part[] = [ball([0.4, 0.58, 0.36], '#1f2738', [0, 0.6, 0]), ball([0.29, 0.45, 0.14], W, [0, 0.54, 0.27]), ball(0.31, '#1f2738', [0, 1.18, 0.02]), ball([0.2, 0.17, 0.08], W, [0, 1.16, 0.26]), cone(0.09, 0.24, '#ff9a1f', [0, 1.1, 0.4], [Math.PI / 2, 0, 0], 5)];
  for (const k of [-1, 1]) p.push(ball(0.045, INK, [k * 0.1, 1.22, 0.33]), ball([0.1, 0.36, 0.18], '#1f2738', [k * 0.42, 0.66, 0], [0, 0, k * 0.35]), ball([0.16, 0.06, 0.22], '#ff9a1f', [k * 0.18, 0.05, 0.14]));
  return p;
}
function bear(): Part[] {
  const p: Part[] = [ball([1, 0.9, 1], '#f6f2e8', [0, 0.8, 0]), ball([0.62, 0.56, 0.56], '#f6f2e8', [0, 1.85, 0.3]), ball([0.3, 0.22, 0.24], W, [0, 1.72, 0.82]), ball([0.12, 0.09, 0.08], INK, [0, 1.82, 1.02])];
  for (const k of [-1, 1]) p.push(ball(0.2, '#f6f2e8', [k * 0.45, 2.3, 0.2]), ball(0.07, INK, [k * 0.24, 1.98, 0.8]), ball([0.3, 0.3, 0.5], '#e8e2d4', [k * 0.7, 0.25, 0.7]));
  return p;
}
function igloo(): Part[] {
  return [ball([1.9, 1.7, 1.9], '#eefaff', [0, 0, 0], [0, 0, 0], 12), tube(0.8, 0.8, 1.1, '#d4effc', [0, 0.1, 1.8], [Math.PI / 2, 0, 0], 12), tube(0.56, 0.56, 1.14, INK, [0, 0.1, 1.81], [Math.PI / 2, 0, 0], 12)];
}
function yeti(): Part[] {
  const fur = '#eaf7ff';
  const p: Part[] = [ball([1.45, 1.25, 1.1], fur, [0, 0.9, 0]), ball([1.12, 1, 0.95], fur, [0, 2.1, 0.25]), ball([0.82, 0.62, 0.3], '#7fb8e8', [0, 2.05, 1]), box([0.9, 0.16, 0.2], INK, [0, 1.72, 1.24]), box([1.5, 0.22, 0.3], fur, [0, 2.52, 1.12])];
  for (const k of [-1, 1]) p.push(ball([0.2, 0.24, 0.1], W, [k * 0.33, 2.24, 1.24]), ball(0.1, INK, [k * 0.3, 2.22, 1.34]), box([0.13, 0.24, 0.12], W, [k * 0.28, 1.76, 1.3]), cone(0.26, 0.8, '#ffc72c', [k * 0.9, 2.95, 0], [0, 0, -k * 0.6], 6), ball([0.5, 0.95, 0.5], fur, [k * 1.55, 1, 0.3], [0, 0, k * 0.5]), ball(0.42, '#7fb8e8', [k * 1.95, 0.35, 0.6]));
  for (let i = 0; i < 7; i++) p.push(cone(0.24, 0.6, '#c8e8fa', [-1.1 + i * 0.37, 0.25, 0.85], [Math.PI, 0, 0], 4));
  return p;
}
