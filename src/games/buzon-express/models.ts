import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Stamp } from './office';

const W = '#ffffff';
const INK = '#23304a';
const FACE: [number, number, number] = [Math.PI / 2, 0, 0];
export const MOODS: readonly Mood[] = [
  { sky: '#8ed4f6', above: '#ffffff', below: '#b8c890', sun: '#fff6e0', ambient: 1.95, power: 2 },
  { sky: '#a8e4f0', above: '#ffffff', below: '#a0c8e0', sun: '#fffaf0', ambient: 2, power: 2 },
  { sky: '#cfe2f6', above: '#ffffff', below: '#b8c8e8', sun: '#ffffff', ambient: 2, power: 1.9 },
  { sky: '#ffb87a', above: '#fff0dc', below: '#c87a8a', sun: '#ffdca8', ambient: 1.9, power: 1.9 },
  { sky: '#1c1f4c', above: '#dcdcff', below: '#6a6aa8', sun: '#fff4e0', ambient: 1.95, power: 1.9 },
];
export const PLACES = [
  { name: 'Villacarta', ground: '#94d070', path: '#f0dcae', house: ['#ff9a7a', '#ffe08a', '#8ac8f0', '#ffc0d0'], roof: '#d8503a', green: '#4aa85a', box: '#ffc82e' },
  { name: 'Puerto Sobre', ground: '#f4dca4', path: '#c89a6a', house: ['#ffffff', '#8ad0e8', '#ffffff', '#ff9a8a'], roof: '#2f7ac0', green: '#3aa87a', box: '#ff7a5a' },
  { name: 'Alto del Remite', ground: '#eef4fc', path: '#c8d4e8', house: ['#c88a5a', '#b87a4a', '#d8a070', '#c88a5a'], roof: '#ffffff', green: '#2f7a5a', box: '#e8505a' },
  { name: 'Gran Franqueo', ground: '#b0a4b4', path: '#7a708a', house: ['#e8a06a', '#a87ac0', '#6a8ac8', '#e8788a'], roof: '#4a3a5a', green: '#5a9a5a', box: '#3ab0a0' },
  { name: 'Estación Lunar', ground: '#c8c8dc', path: '#8a8ab0', house: ['#e8ecf8', '#a8b4e8', '#e8ecf8', '#ffc88a'], roof: '#6a7ad8', green: '#8a7ad8', box: '#a8b4ff' },
] as const;
export const TINT: Record<Stamp, string> = { boat: '#2f6fd0', plane: '#e0402e', tree: '#2f9a4a', house: '#f08a14', moon: '#7a48c0', fish: '#14a0a8' };
/** Dibujos de los sellos, en relieve y en el plano XY. */
const ICONS: Record<Stamp, Part[]> = {
  boat: [box([0.62, 0.17, 0.08], W, [0, -0.24, 0]), box([0.4, 0.12, 0.08], W, [0, -0.36, 0]), box([0.06, 0.62, 0.08], W, [0, 0.1, 0]), ...[0, 1, 2, 3, 4].flatMap((i) => [box([0.36 - i * 0.07, 0.115, 0.07], W, [-0.21 + i * 0.03, -0.07 + i * 0.11, 0]), box([0.28 - i * 0.055, 0.09, 0.07], W, [0.18 - i * 0.025, -0.08 + i * 0.085, 0])])],
  plane: [ball([0.42, 0.085, 0.05], W, [0, 0, 0], [0, 0, 0.5]), ball([0.12, 0.38, 0.05], W, [0, 0, 0], [0, 0, 0.9]), ball([0.07, 0.17, 0.05], W, [-0.3, -0.16, 0], [0, 0, 0.9])],
  tree: [cone(0.3, 0.36, W, [0, -0.06, 0], [0, 0, 0], 12), cone(0.24, 0.32, W, [0, 0.12, 0], [0, 0, 0], 12), cone(0.17, 0.26, W, [0, 0.3, 0], [0, 0, 0], 12), box([0.12, 0.2, 0.08], W, [0, -0.32, 0])],
  house: [box([0.5, 0.42, 0.08], W, [0, -0.18, 0]), box([0.46, 0.46, 0.07], W, [0, 0.06, 0], [0, 0, Math.PI / 4]), box([0.14, 0.26, 0.1], INK, [0, -0.26, 0])],
  moon: Array.from({ length: 11 }, (_, i) => { const a = 0.75 + (i / 10) * 4.8; const r = 0.03 + Math.sin((i / 10) * Math.PI) * 0.12; return ball([r, r, 0.05], W, [Math.cos(a) * (0.36 - r), Math.sin(a) * (0.36 - r), 0]); }),
  fish: [ball([0.28, 0.18, 0.05], W, [-0.06, 0, 0]), ball([0.09, 0.2, 0.05], W, [0.28, 0.08, 0], [0, 0, -0.7]), ball([0.09, 0.2, 0.05], W, [0.28, -0.08, 0], [0, 0, 0.7]), ball([0.04, 0.04, 0.03], INK, [-0.2, 0.05, 0.05])],
};

interface Look { fur: string; belly: string; bill?: [string, 'beak' | 'long' | 'pouch' | 'snout']; extra?: () => Part[]; wing?: string }
const LOOKS: Record<string, Look> = {
  paloma: { fur: '#b8c4d8', belly: '#dce4f0', bill: ['#ff9a5a', 'beak'], wing: '#8a9ab8', extra: () => [tube(0.56, 0.64, 0.24, '#5aa88a', [0, 1.28, 0], [0, 0, 0], 16)] },
  pelicano: { fur: '#ffffff', belly: '#ffffff', bill: ['#ffa02e', 'pouch'], wing: '#d8dce8' },
  perro: { fur: '#d8a060', belly: '#fff0d8', bill: ['#fff0d8', 'snout'], extra: () => [-1, 1].map((k) => ball([0.16, 0.42, 0.2], '#8a5a34', [k * 0.66, 1.66, 0], [0, 0, k * 0.2])) },
  tortuga: { fur: '#7ac86a', belly: '#f0e8a8', extra: () => [ball([0.88, 0.86, 0.5], '#8a6a3a', [0, 0.85, -0.38], [0, 0, 0], 12), ...[[0, 1.3], [-0.4, 0.8], [0.4, 0.8]].map(([x, y]) => ball([0.24, 0.24, 0.1], '#b08a4a', [x!, y!, -0.84])), box([0.3, 0.05, 0.04], INK, [0, 1.52, 0.6])] },
  pinguino: { fur: '#2a3450', belly: '#ffffff', bill: ['#ffb02e', 'beak'], wing: '#1c2438', extra: () => [-1, 1].map((k) => ball([0.27, 0.32, 0.12], W, [k * 0.22, 1.72, 0.46])) },
  ciguena: { fur: '#ffffff', belly: '#ffffff', bill: ['#e8403a', 'long'], wing: '#2a2a38' },
  robot: { fur: '#8ad8e0', belly: '#d8f8ff', extra: () => [box([1.1, 0.86, 0.9], '#8ad8e0', [0, 1.72, 0]), box([0.86, 0.5, 0.06], '#1c3448', [0, 1.76, 0.46]), box([0.6, 0.08, 0.12], W, [0, 1.38, 0.5]), box([0.5, 0.5, 0.03], W, [0, 1.12, 0.62], [-0.3, 0, 0]), ...[-1, 1].map((k) => tube(0.12, 0.12, 0.2, '#e8574a', [k * 0.62, 1.72, 0], [0, 0, Math.PI / 2], 10))] },
  fenix: { fur: '#ff7a2a', belly: '#ffd23f', bill: ['#ffd23f', 'beak'], wing: '#e8402a', extra: () => [-0.5, -0.25, 0, 0.25, 0.5].map((x) => cone(0.12, 0.6, x === 0 ? '#ffd23f' : '#ffa02e', [x * 1.4, 1, -0.7], [-0.7, 0, -x], 5)) },
};
/** Quien reparte: gorra, cartera y mucha prisa. */
export class Postie {
  readonly group = new Group();
  readonly wings: readonly [Group, Group];
  constructor(id: string) {
    const { fur, belly, bill, extra, wing = fur } = LOOKS[id] ?? LOOKS.paloma!;
    const p: Part[] = [ball([0.72, 0.78, 0.62], fur, [0, 0.8, 0], [0, 0, 0], 18), ball([0.52, 0.58, 0.3], belly, [0, 0.74, 0.4]), ball([0.6, 0.55, 0.54], fur, [0, 1.7, 0], [0, 0, 0], 18), ...[-1, 1].flatMap((k) => [ball([0.2, 0.09, 0.3], bill?.[1] === 'snout' ? fur : bill?.[0] ?? fur, [k * 0.28, 0.06, 0.2]), ball([0.14, 0.17, 0.07], W, [k * 0.22, 1.78, 0.48]), ball([0.075, 0.1, 0.04], INK, [k * 0.21, 1.78, 0.55])]),
      ball([0.62, 0.26, 0.58], '#2f5ab0', [0, 2.12, -0.02], [0, 0, 0], 18), ball([0.5, 0.06, 0.34], '#1f3f80', [0, 2.06, 0.46], [0.15, 0, 0]), ball([0.12, 0.1, 0.05], '#ffc82e', [0, 2.2, 0.53]), box([0.13, 1.6, 0.06], '#8a4e2a', [0, 0.95, 0.66], [0, 0, 0.75]), box([0.6, 0.48, 0.28], '#a8642f', [0.68, 0.44, 0.34]), box([0.62, 0.24, 0.3], '#c07a3a', [0.68, 0.58, 0.35]), box([0.3, 0.2, 0.03], '#fff6e0', [0.62, 0.76, 0.34], [0, 0, 0.2])];
    if (bill?.[1] === 'beak') p.push(cone(0.13, 0.32, bill[0], [0, 1.62, 0.64], [1.8, 0, 0], 8));
    else if (bill?.[1] === 'long') p.push(cone(0.1, 0.95, bill[0], [0, 1.54, 0.96], [1.85, 0, 0], 8));
    else if (bill?.[1] === 'pouch') p.push(ball([0.2, 0.08, 0.6], bill[0], [0, 1.66, 0.86]), ball([0.22, 0.26, 0.42], '#ffc070', [0, 1.46, 0.74]));
    else if (bill?.[1] === 'snout') p.push(ball([0.3, 0.22, 0.26], bill[0], [0, 1.54, 0.5]), ball([0.11, 0.08, 0.07], INK, [0, 1.64, 0.74]));
    if (extra) p.push(...extra());
    if (id === 'robot') p.push(...[-1, 1].map((k) => ball([0.1, 0.13, 0.04], '#8affd0', [k * 0.2, 1.78, 0.5])));
    this.group.add(model(fuse(p)));
    this.wings = [-1, 1].map((k) => {
      const pivot = new Group();
      pivot.add(model(fuse([ball([0.14, 0.52, 0.32], wing, [k * 0.08, -0.4, 0])])));
      pivot.position.set(k * 0.68, 1.2, 0);
      this.group.add(pivot);
      return pivot;
    }) as [Group, Group];
  }
}

export class Town extends World {
  readonly bits;
  readonly icons: Record<Stamp, Batch>;
  constructor() {
    super({ mood: MOODS[0]!, near: 45, far: 100, sun: [-7, 13, 9], shadow: 17 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.icons = Object.fromEntries(Object.entries(ICONS).map(([id, parts]) => [id, batch(parts, 24, { shadow: false })])) as Record<Stamp, Batch>;
    this.bits = {
      block: batch([box([1, 1, 1], W)], 80), road: batch([box([1, 0.1, 1], W)], 24),
      // Buzón de los de toda la vida: cuerpo redondo, ranura y pie.
      mailbox: batch([box([2.3, 2.1, 1.7], W, [0, 2.15, 0]), tube(1.15, 1.15, 1.7, W, [0, 3.2, 0], FACE, 26), box([2.4, 0.16, 1.8], '#fff3d8', [0, 1.14, 0]), box([1.5, 0.24, 0.12], INK, [0, 3.62, 0.84]), box([1.7, 0.12, 0.3], '#fff3d8', [0, 3.8, 0.9])], 3), pole: batch([tube(0.24, 0.3, 1.2, INK, [0, 0.55, 0], [0, 0, 0], 12), tube(0.7, 0.8, 0.16, INK, [0, 0.08, 0], [0, 0, 0], 16)], 3), flag: batch([box([0.1, 1, 0.1], W, [0, 0.5, 0]), box([0.56, 0.36, 0.12], '#e8403a', [0.24, 0.84, 0])], 3),
      plate: batch([box([1.02, 1.14, 0.08], '#fffaf0', [0, 0, -0.06]), box([0.86, 0.98, 0.1], W, [0, 0, -0.03]), ...[-1, 1].flatMap((k) => [0, 1, 2, 3, 4].flatMap((i) => [ball([0.075, 0.075, 0.04], '#fffaf0', [(i - 2) * 0.22, k * 0.57, -0.06], [0, 0, 0], 8), ball([0.075, 0.075, 0.04], '#fffaf0', [k * 0.51, (i - 2) * 0.24, -0.06], [0, 0, 0], 8)]))], 24),
      envelope: batch([box([3.3, 2.05, 0.12], W), box([1.5, 0.07, 0.02], INK, [-0.72, -0.2, 0.07]), box([1.1, 0.07, 0.02], INK, [-0.92, -0.42, 0.07]), box([0.7, 0.07, 0.02], INK, [-1.12, 0.02, 0.07]), ...Array.from({ length: 11 }, (_, i) => box([0.17, 0.12, 0.03], i % 2 ? '#2f6db5' : '#d8412f', [-1.5 + i * 0.3, -0.92, 0.06], [0, 0, -0.3]))], 14), waves: batch([0, 1, 2].map((i) => box([0.7, 0.035, 0.02], '#8a94a8', [0.1, 0.62 - i * 0.12, 0.07], [0, 0, 0.12])), 14),
      parcel: batch([box([3, 2.2, 1.5], '#d8a266'), box([0.36, 2.22, 1.52], '#f0cc98', [0, 0, 0]), box([3.02, 0.12, 1.52], '#e83a4a', [0, -0.35, 0]), box([1.2, 0.8, 0.03], '#fff6e0', [-0.8, 0.3, 0.77]), ...[0, 1].map((i) => box([0.8, 0.07, 0.03], INK, [-0.85, 0.42 - i * 0.24, 0.79]))], 8),
      junk: batch([box([3.1, 2.2, 0.08], '#ffe23a'), box([2.8, 0.62, 0.05], '#ff3a8a', [0, 0.62, 0.04]), ...[-1, 1].map((k) => box([1.5, 0.24, 0.06], '#e82a2a', [0, -0.35, 0.07], [0, 0, k * 0.75])), ...[-1, 1].map((k) => cone(0.24, 0.4, '#ff3a8a', [k * 1.1, -0.5, 0.05], [0, 0, k * 0.4], 4))], 8), urgent: batch([box([3.42, 0.3, 0.16], '#ff2a2a', [0, 0.88, 0]), box([0.3, 2.1, 0.16], '#ff2a2a', [-1.56, 0, 0]), tube(0.34, 0.34, 0.1, W, [-1.1, 0.42, 0.1], FACE, 18), box([0.05, 0.22, 0.05], INK, [-1.1, 0.5, 0.17]), box([0.18, 0.05, 0.05], INK, [-1.03, 0.42, 0.17])], 10), mud: batch([[0, 0, 0.52], [0.34, 0.24, 0.34], [-0.36, -0.2, 0.36], [0.3, -0.34, 0.3], [-0.28, 0.36, 0.28]].map(([x, y, r]) => ball([r!, r! * 0.9, 0.1], '#7a4e2e', [x!, y!, 0], [0, 0, 0], 12)), 6), ribbon: batch([box([3.36, 0.22, 0.16], '#ff5a8a'), ball([0.28, 0.18, 0.12], '#ff5a8a', [-0.24, 0.14, 0.12], [0, 0, -0.4]), ball([0.28, 0.18, 0.12], '#ff5a8a', [0.24, 0.14, 0.12], [0, 0, 0.4]), ball(0.12, '#ffc82e', [0, 0.08, 0.2])], 6),
      truck: batch([box([4.2, 2.5, 2.1], '#ffc82e', [-0.8, 1.9, 0]), box([4.24, 0.36, 2.14], '#2f5ab0', [-0.8, 1.3, 0]), box([1.7, 1.75, 2], '#ffc82e', [2.1, 1.5, 0]), box([0.9, 0.8, 1.86], '#bfe8ff', [2.6, 1.95, 0]), box([0.3, 0.3, 2.1], '#fff6e0', [3, 0.8, 0]), box([1.5, 0.96, 0.06], '#fff6e0', [-0.8, 2.3, 1.07]), ...[-1, 1].map((k) => box([0.86, 0.07, 0.03], '#d8412f', [-0.8 + k * 0.36, 2.48, 1.12], [0, 0, k * 0.5]))], 1), wheel: batch([tube(0.52, 0.52, 0.34, INK, [0, 0, 0], FACE, 18), tube(0.24, 0.24, 0.38, '#e8ecf4', [0, 0, 0], FACE, 12), box([0.36, 0.09, 0.4], INK)], 4), puff: batch([ball(0.4, W, [0, 0, 0], [0, 0, 0], 10)], 24, glow(0.8)),
      house: batch([box([3.4, 3.2, 2.6], W, [0, 1.6, 0]), box([0.8, 1.5, 0.1], '#7a4a2e', [-0.8, 0.75, 1.31]), box([0.9, 0.9, 0.1], '#fff6e0', [0.8, 1.8, 1.31]), box([0.7, 0.7, 0.12], '#8ad0f0', [0.8, 1.8, 1.32])], 14), roof: batch([cone(2.75, 1.8, W, [0, 4.1, 0], [0, Math.PI / 4, 0], 4), box([0.44, 1, 0.44], W, [0.9, 4.2, 0.2])], 14), tower: batch([box([2.8, 9, 2.4], W, [0, 4.5, 0]), ...Array.from({ length: 12 }, (_, i) => box([0.55, 0.75, 0.1], '#ffe8a0', [-0.8 + (i % 3) * 0.8, 1.6 + Math.floor(i / 3) * 1.9, 1.21]))], 10), dome: batch([ball([2.1, 1.9, 2.1], W, [0, 0.4, 0], [0, 0, 0], 20), tube(2.2, 2.3, 0.6, '#8a94c8', [0, 0.3, 0], [0, 0, 0], 22), tube(0.5, 0.5, 0.2, '#ffe8a0', [0, 1.1, 1.75], [1.2, 0, 0], 16)], 12), tree: batch([tube(0.18, 0.26, 1.4, '#8a5a34', [0, 0.7, 0], [0, 0, 0], 8), ball([1, 1.1, 1], W, [0, 2, 0], [0, 0, 0], 12), ball([0.7, 0.7, 0.7], W, [0.5, 2.7, 0], [0, 0, 0], 12)], 20), pine: batch([tube(0.18, 0.24, 0.8, '#7a4e2e', [0, 0.4, 0], [0, 0, 0], 8), ...[0, 1, 2].flatMap((i) => [cone(1.15 - i * 0.28, 1.3, W, [0, 1.3 + i * 0.8, 0], [0, 0, 0], 9), cone(0.66 - i * 0.16, 0.7, '#ffffff', [0, 1.64 + i * 0.8, 0], [0, 0, 0], 9)])], 20), palm: batch([tube(0.14, 0.24, 3.2, '#a8764a', [0, 1.6, 0], [0, 0, 0.08], 8), ...[0, 1, 2, 3, 4, 5].map((i) => ball([1, 0.09, 0.3], W, [Math.cos(i * 1.05) * 0.8 - 0.1, 3.15, Math.sin(i * 1.05) * 0.8], [0, -i * 1.05, -0.35]))], 14), rock: batch([rock([0.9, 0.7, 0.8], W)], 16), hill: batch([ball([9, 5, 5], W, [0, 0, 0], [0, 0, 0], 22)], 6), peak: batch([cone(6.5, 9, '#8a9ac0', [0, 4.5, 0], [0, 0.4, 0], 7), cone(2.6, 3.62, W, [0, 7.2, 0], [0, 0.4, 0], 7)], 5), cloud: batch([ball([1.6, 0.7, 0.8], W), ball([1.1, 0.8, 0.8], W, [1.2, 0.2, 0]), ball([1, 0.6, 0.7], W, [-1.2, -0.05, 0])], 10, glow()), star: batch([ball(0.1, W, [0, 0, 0], [0, 0, 0], 6)], 70, glow()), earth: batch([ball(3, '#3a8ae0', [0, 0, 0], [0, 0, 0], 28), ...[[1.2, 1, 2.2], [-1.4, 0.6, 2.1], [0.2, -1.5, 2.3]].map(([x, y, z]) => ball([0.95, 0.7, 0.6], '#6ac86a', [x!, y!, z!]))], 1),
      counter: batch([box([7.4, 0.36, 3], '#e0a868', [0, 1.5, 0]), box([7, 1.3, 2.6], '#b87444', [0, 0.7, 0]), ...[-1, 0, 1].map((k) => box([1.9, 0.9, 0.1], '#d0905a', [k * 2.2, 0.75, 1.3]))], 1), bin: batch([tube(0.95, 0.72, 1.5, '#5ab07a', [0, 0.75, 0], [0, 0, 0], 20), tube(1.02, 1.02, 0.18, '#3a8a5a', [0, 1.5, 0], [0, 0, 0], 20), tube(0.84, 0.84, 0.06, INK, [0, 1.58, 0], [0, 0, 0], 20), ...[0, 1, 2].map((i) => box([0.5, 0.12, 0.05], W, [Math.cos(i * 2.1 + 0.5) * 0.24, 0.8 + Math.sin(i * 2.1 + 0.5) * 0.24, 0.86], [0, 0, i * 2.1 + 2]))], 1), arrow: batch([cone(0.5, 0.8, W, [0, 0, 0], [Math.PI, 0, 0], 4)], 2, glow()),
    };
  }
  begin() { for (const b of [...Object.values(this.icons), ...Object.values(this.bits)]) b.begin(); }
  flush() { for (const b of [...Object.values(this.icons), ...Object.values(this.bits)]) b.flush(); }
}
