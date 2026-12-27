import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#1f1c17';
const W = '#ffffff';
export const MOODS: readonly Mood[] = [
  { sky: '#3a3f78', above: '#c8ccff', below: '#6a5a90', sun: '#e8e4ff', ambient: 1.9, power: 2 },
  { sky: '#5a3f4a', above: '#ffe4c8', below: '#8a5a50', sun: '#ffe0b0', ambient: 1.9, power: 2.1 },
  { sky: '#7fc4e8', above: '#ffffff', below: '#7a9a50', sun: '#fff2c8', ambient: 1.8, power: 2.2 },
  { sky: '#22305a', above: '#a8b8f0', below: '#4a5a60', sun: '#ffd8a8', ambient: 1.9, power: 1.9 },
];
export const PLACES = [
  { name: 'El dormitorio', tiles: ['#5a78c8', '#f4ead0', '#c84a5a', '#e8b84a'], ground: '#8a6a80', skin: '#f0b898', hair: '#6a4030' },
  { name: 'La cocina', tiles: ['#fff6ec', '#e8564a', '#fff6ec', '#e8564a'], ground: '#c89a68', skin: '#d89a70', hair: '#2f2620' },
  { name: 'El pícnic', tiles: ['#ffd85a', '#fff8e4', '#ff9a4a', '#fff8e4'], ground: '#8ac850', skin: '#f4c4a0', hair: '#d8782e' },
  { name: 'El camping', tiles: ['#3f9a7a', '#2f8468', '#f0c84a', '#2f8468'], ground: '#54705a', skin: '#a86a48', hair: '#3a2a4a' },
] as const;
const hand = (skin: string): Part[] => [ball([0.8, 0.3, 0.8], skin), ...[0, 1, 2, 3].map((i) => ball([0.2, 0.19, 0.66], skin, [-0.56 + i * 0.37, 0, -0.95 - (i === 1 || i === 2 ? 0.16 : 0)])), ball([0.22, 0.2, 0.56], skin, [0.86, 0, -0.1], [0, -0.8, 0]), tube(0.44, 0.52, 1.7, '#7a9ae0', [0, 0, 1.45], [Math.PI / 2, 0, 0], 12), tube(0.6, 0.6, 0.26, '#f4ead0', [0, 0, 0.85], [Math.PI / 2, 0, 0], 12)];

interface Look { body: string; belly: string; wing: string; extra: (p: Part[]) => void }
const LOOKS: Record<string, Look> = {
  zum: { body: '#5a5570', belly: '#e04a40', wing: '#dff0ff', extra: (p) => p.push(ball([0.1, 0.18, 0.1], '#8a84a8', [0, 0.5, 0.35])) },
  abeja: { body: '#ffc82e', belly: '#ffc82e', wing: '#fff6d8', extra: (p) => p.push(...[-0.25, -0.6, -0.95].map((z, i) => tube(0.32 - i * 0.05, 0.32 - i * 0.05, 0.14, '#2a2620', [0, -0.03 - i * 0.07, z], [Math.PI / 2, 0, 0], 12)), ...[-1, 1].map((k) => ball(0.08, '#2a2620', [k * 0.24, 0.75, 0.5]))) },
  conde: { body: '#2a2238', belly: '#c8202e', wing: '#e8d0e8', extra: (p) => p.push(cone(0.55, 0.9, '#c8202e', [0, 0.12, -0.25], [-1.1, 0, 0], 8), cone(0.12, 0.34, W, [0, -0.1, 0.72], [Math.PI, 0, 0], 4), ball([0.3, 0.12, 0.3], '#120e1c', [0, 0.43, 0.42])) },
  piloto: { body: '#8a5a34', belly: '#d8a060', wing: '#f4ead0', extra: (p) => p.push(ball([0.35, 0.3, 0.35], '#6a4024', [0, 0.27, 0.36]), ...[-1, 1].map((k) => ball(0.13, '#6a4024', [k * 0.35, 0.1, 0.35])), box([0.62, 0.08, 0.1], '#f4ead0', [0, 0.36, 0.66]), ball([0.3, 0.14, 0.24], '#e8303a', [0, -0.18, 0.2]), box([0.2, 0.06, 0.8], '#e8303a', [0.2, 0, -0.4], [0, 0.3, 0])) },
  ninja: { body: '#26304a', belly: '#36446a', wing: '#a8e4ff', extra: (p) => p.push(tube(0.36, 0.36, 0.12, '#4ad0ff', [0, 0.3, 0.4], [0.2, 0, 0], 12), box([0.1, 0.05, 0.6], '#4ad0ff', [0.12, 0.34, -0.15], [0.2, 0.2, 0]), box([0.08, 0.08, 1], '#c8d4e8', [-0.2, 0.36, -0.1], [0.3, 0.5, 0])) },
  punki: { body: '#3a3a44', belly: '#5aff7a', wing: '#d8ffe0', extra: (p) => p.push(...[0, 1, 2, 3].map((i) => cone(0.1, 0.46, '#5aff7a', [0, 0.52 - Math.abs(i - 1) * 0.06, 0.56 - i * 0.17], [0.4 - i * 0.35, 0, 0], 5)), ...[-1, 1].map((k) => cone(0.05, 0.16, W, [k * 0.36, 0, 0], [0, 0, -k * 1.57], 4))) },
  reina: { body: '#c85ac8', belly: '#ff9ad8', wing: '#fff0c8', extra: (p) => p.push(tube(0.2, 0.16, 0.16, '#ffd23f', [0, 0.48, 0.38], [0, 0, 0], 8), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.16, '#ffd23f', [Math.cos(i * 1.257) * 0.17, 0.62, 0.38 + Math.sin(i * 1.257) * 0.17], [0, 0, 0], 4)), tube(0.36, 0.36, 0.1, '#ffffff', [0, 0.02, 0.18], [Math.PI / 2, 0, 0], 10)) },
  robot: { body: '#c8d4e0', belly: '#ff5a3a', wing: '#a8ffee', extra: (p) => p.push(box([0.5, 0.2, 0.3], '#8a98a8', [0, 0.32, 0.3]), tube(0.02, 0.02, 0.36, '#8a98a8', [0, 0.6, 0.3]), ball(0.07, '#ff5a3a', [0, 0.8, 0.3]), box([0.2, 0.1, 0.24], '#ffd23f', [0, -0.16, -1.2])) },
};

/** Mira hacia +z; las alas baten solas. */
export class Bug {
  readonly group = new Group();
  private readonly wings: Mesh[];
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.zum!;
    const p: Part[] = [ball([0.32, 0.34, 0.4], look.body, [0, 0.02, 0]), ball(0.34, look.body, [0, 0.16, 0.42]), ball([0.27, 0.26, 0.6], look.belly, [0, -0.1, -0.62], [0.2, 0, 0]), ball([0.29, 0.2, 0.2], look.body, [0, -0.02, -0.4]), cone(0.055, 0.85, INK, [0, -0.02, 1.05], [Math.PI / 2 + 0.25, 0, 0], 5), ...[-1, 1].flatMap((k) => [ball([0.17, 0.19, 0.12], W, [k * 0.16, 0.27, 0.65]), ball(0.075, INK, [k * 0.15, 0.27, 0.76]), tube(0.018, 0.018, 0.34, INK, [k * 0.13, 0.54, 0.5], [0, 0, -k * 0.4]), ...[-0.25, 0.05, 0.3].flatMap((z) => [tube(0.028, 0.028, 0.5, INK, [k * 0.42, -0.1, z], [0, 0, k * 1.1], 5), tube(0.022, 0.022, 0.5, INK, [k * 0.68, -0.35, z], [0, 0, k * 0.25], 5)])])];
    look.extra(p);
    this.group.add(model(fuse(p)));
    this.wings = [-1, 1].map((k) => { const wing = model(fuse([ball([0.72, 0.035, 0.3], look.wing, [k * 0.72, 0, -0.12], [0, k * 0.3, 0])])); wing.position.set(k * 0.12, 0.3, 0); this.group.add(wing); return wing; });
  }
  buzz(time: number) {
    this.wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.35 + Math.sin(time * 70) * 0.6); });
  }
}

/** La cabeza dormida del fondo: abre un ojo cuando le pican. */
export class Sleeper {
  readonly group = new Group();
  private readonly lids: Mesh[];
  private readonly mouth: Mesh;
  private readonly heads: Mesh[];
  constructor() {
    this.heads = PLACES.map(({ skin, hair }, i) => {
      const p: Part[] = [ball([1.75, 1.6, 1.5], skin, [0, 1.3, 0]), ball([0.42, 0.36, 0.4], skin, [0, 1.15, 1.5]), ...[-1, 1].flatMap((k) => [ball([0.3, 0.42, 0.2], skin, [k * 1.75, 1.25, 0]), ball([0.42, 0.4, 0.2], W, [k * 0.66, 1.6, 1.22]), ball([0.2, 0.22, 0.1], INK, [k * 0.62, 1.55, 1.38])])];
      if (i === 0) p.push(cone(1.45, 2.6, '#c84a5a', [0.4, 3.1, -0.4], [-0.3, 0, -0.35], 12), tube(1.58, 1.62, 0.5, '#f4ead0', [0, 2.2, -0.1], [-0.15, 0, 0], 14), ball(0.38, '#f4ead0', [0.95, 4.2, -0.75]));
      else if (i === 1) p.push(ball([1.8, 1.1, 1.5], hair, [0, 2.2, -0.35]), ...[-1, 0, 1].map((k) => tube(0.34, 0.34, 1.1, '#ff8ac0', [k * 0.95, 2.95 - Math.abs(k) * 0.35, 0], [0, 0, Math.PI / 2], 10)));
      else if (i === 2) p.push(ball([1.8, 1, 1.5], hair, [0, 2.1, -0.4]), tube(2.5, 2.6, 0.16, '#f0d890', [0, 2.5, 0], [0.1, 0, 0], 18), ball([1.35, 0.9, 1.3], '#f0d890', [0, 2.7, -0.1]), tube(1.38, 1.4, 0.24, '#e8564a', [0, 2.65, -0.1], [0.1, 0, 0], 16));
      else p.push(ball([1.85, 1.3, 1.6], '#e8703a', [0, 2.15, -0.35]), tube(1.7, 1.75, 0.4, '#f4ead0', [0, 1.95, -0.05], [-0.15, 0, 0], 14), ball(0.42, '#f4ead0', [0, 3.5, -0.3]), ...[-1, 1].map((k) => ball([0.3, 0.6, 0.6], '#e8703a', [k * 1.75, 1.35, -0.1])));
      const mesh = model(fuse(p));
      this.group.add(mesh);
      return mesh;
    });
    this.lids = PLACES.flatMap(({ skin }) => [-1, 1].map((k) => { const lid = model(fuse([ball([0.46, 0.45, 0.25], skin, [0, 0, 0]), box([0.6, 0.07, 0.08], INK, [0, -0.1, 0.24])])); lid.position.set(k * 0.66, 1.6, 1.24); this.group.add(lid); return lid; }));
    this.mouth = model(fuse([ball([0.32, 0.3, 0.12], '#6a2a30')]));
    this.mouth.position.set(0, 0.55, 1.36);
    this.group.add(this.mouth);
  }
  set(place: number, awake: number, time: number) {
    this.heads.forEach((head, i) => { head.visible = i === place; });
    this.lids.forEach((lid, i) => { lid.visible = i >> 1 === place && awake < 0.5; });
    const snore = 0.6 + Math.sin(time * 1.6) * 0.4;
    this.mouth.scale.set(awake > 0.5 ? 1.5 : snore, awake > 0.5 ? 0.35 : snore, 1);
    this.group.scale.setScalar(1 + Math.sin(time * 1.6) * 0.02);
  }
}

export class Room extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 28, far: 60, sun: [-7, 18, 5], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const ringParts = (r: number, thick: number) => Array.from({ length: 32 }, (_, i) => box([(r * 6.4) / 32, 0.02, thick], W, [Math.sin(i * 0.19635) * r, 0, Math.cos(i * 0.19635) * r], [0, i * 0.19635, 0]));
    this.bits = {
      tile: batch([box([1.86, 0.3, 1.86], W, [0, -0.15, 0]), ball([0.93, 0.17, 0.93], W, [0, -0.06, 0])], 150), ground: batch([box([90, 0.4, 70], W, [0, -1.8, 0])], 1), pillow: batch([ball([4.4, 0.95, 1.9], W, [0, 0, 0])], 2), foot: batch([ball([0.42, 0.42, 0.75], W, [0, 0.35, 0]), ...[0, 1, 2, 3, 4].map((i) => ball(0.2 - i * 0.018, W, [-0.34 + i * 0.17, 0.48, 0.72 - i * 0.06]))], 3), arm: batch([ball([0.45, 0.24, 0.45], W, [0, 0.32, 0]), ...[0, 1, 2, 3].map((i) => ball([0.11, 0.11, 0.34], W, [-0.3 + i * 0.2, 0.34, 0.55])), tube(0.27, 0.36, 0.9, W, [0, 0.24, -0.65], [1.4, 0, 0], 9)], 3), belly: batch([ball([0.95, 0.5, 0.85], W, [0, 0.05, 0]), ball([0.12, 0.05, 0.12], '#a86a58', [0, 0.54, 0.1])], 3),
      drop: batch([ball([0.36, 0.34, 0.36], W), cone(0.33, 0.56, W, [0, 0.38, 0], [0, 0, 0], 12)], 3, glow()), shine: batch([ball([0.08, 0.13, 0.05], W)], 3, glow()), ring: batch(ringParts(1, 0.075), 30, glow()), wide: batch(ringParts(1, 0.04), 30, glow(0.9)), disc: batch([tube(1, 1, 0.02, W, [0, 0, 0], [0, 0, 0], 32)], 20, glow(0.3)), band: batch([box([1, 0.02, 1], W)], 6, glow(0.3)), dash: batch([box([0.5, 0.02, 0.12], W)], 60, glow()), tick: batch([box([0.09, 0.02, 0.24], W)], 60, glow()),
      puff: batch([ball(0.5, W, [0, 0, 0], [0, 0, 0], 9)], 100), swat: batch([box([2.2, 0.12, 2.4], W, [0, 0, 0]), ...[-0.7, 0, 0.7].flatMap((x) => [-0.8, 0, 0.8].map((z) => box([0.4, 0.14, 0.45], '#a81e18', [x, 0, z]))), tube(0.1, 0.12, 4.6, '#f4ead0', [0, 0, 3.4], [Math.PI / 2, 0, 0])], 6), can: batch([tube(0.5, 0.5, 1.5, '#3f9a5a', [0, 0, 0], [0, 0, 0], 14), tube(0.51, 0.51, 0.6, '#ffe04a', [0, 0, 0], [0, 0, 0], 14), tube(0.2, 0.42, 0.24, '#d8e0e8', [0, 0.86, 0], [0, 0, 0], 14), box([0.26, 0.26, 0.36], '#e03a34', [0, 1.1, 0.06]), ball([0.2, 0.09, 0.05], INK, [0, 0, 0.5])], 6), racket: batch([...ringParts(1.05, 0.2), ...[-0.6, -0.3, 0, 0.3, 0.6].flatMap((k) => [box([0.03, 0.03, 1.8], '#ffffff', [k, 0, 0]), box([1.8, 0.03, 0.03], '#ffffff', [0, 0, k])]), tube(0.13, 0.17, 1.7, '#ffd23f', [0, 0, 1.9], [Math.PI / 2, 0, 0])], 6), spark: batch([box([0.08, 0.08, 0.9], W)], 40, glow()), lamp: batch([tube(0.5, 0.6, 0.26, '#3a3a4a', [0, 0.13, 0], [0, 0, 0], 10), tube(0.36, 0.36, 1.1, '#8ad0ff', [0, 0.8, 0], [0, 0, 0], 10), ...[0, 1, 2, 3, 4, 5].map((i) => tube(0.045, 0.045, 1.1, '#3a3a4a', [Math.cos(i * 1.047) * 0.5, 0.8, Math.sin(i * 1.047) * 0.5])), cone(0.66, 0.45, '#3a3a4a', [0, 1.55, 0], [0, 0, 0], 10)], 6), heart: batch([ball(0.12, W)], 1),
      hands: batch(hand('#f0b898'), 8), slipper: batch([ball([0.45, 0.3, 0.9], W, [0, 0.1, 0]), ball([0.5, 0.4, 0.5], W, [0, 0.25, 0.35]), ball(0.18, '#ffffff', [0, 0.65, 0.4])], 4), table: batch([box([2.2, 0.2, 2.2], '#a8703f', [0, 1, 0]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box([0.2, 2.4, 0.2], '#8a5a34', [a * 0.9, -0.2, b * 0.9]))), tube(0.3, 0.45, 0.7, '#5a78c8', [0, 1.4, 0]), cone(0.95, 0.9, '#ffe9a0', [0, 2.2, 0], [0, 0, 0], 14)], 3), plate: batch([tube(1, 0.7, 0.16, W, [0, 0.08, 0], [0, 0, 0], 18), tube(0.7, 0.7, 0.03, '#d8e8f0', [0, 0.17, 0], [0, 0, 0], 18), ball([0.55, 0.3, 0.45], '#c87a3a', [0, 0.32, 0]), ...[0, 1, 2, 3].map((i) => ball(0.13, '#7fc84a', [Math.cos(i * 1.6) * 0.62, 0.26, Math.sin(i * 1.6) * 0.5]))], 4), mug: batch([tube(0.5, 0.42, 0.95, W, [0, 0.48, 0], [0, 0, 0], 14), tube(0.42, 0.42, 0.03, '#6a4024', [0, 0.95, 0], [0, 0, 0], 14), tube(0.24, 0.24, 0.12, W, [0.58, 0.5, 0], [Math.PI / 2, 0, 0], 10)], 4), basket: batch([box([2.4, 1, 1.5], '#c8904a', [0, 0.5, 0]), box([2.5, 0.16, 1.6], '#a8703a', [0, 1.02, 0]), box([0.14, 1.1, 0.14], '#a8703a', [-1.1, 1.5, 0]), box([0.14, 1.1, 0.14], '#a8703a', [1.1, 1.5, 0]), box([2.34, 0.14, 0.14], '#a8703a', [0, 2, 0]), ...[-0.6, 0, 0.6].map((x, i) => ball(0.38, ['#e8392f', '#7fc84a', '#ffb02e'][i]!, [x, 1.2, 0.1]))], 2),
      flower: batch([tube(0.04, 0.05, 0.8, '#4f9a3a', [0, 0.4, 0]), ...[0, 1, 2, 3, 4].map((i) => ball([0.18, 0.08, 0.18], W, [Math.cos(i * 1.257) * 0.22, 0.82, Math.sin(i * 1.257) * 0.22])), ball(0.14, '#ffd23f', [0, 0.86, 0])], 40), tree: batch([tube(0.3, 0.45, 1.4, '#6a4a34', [0, 0.7, 0]), cone(1.9, 2.4, W, [0, 2.2, 0], [0, 0, 0], 9), cone(1.4, 2, W, [0, 3.6, 0], [0, 0, 0], 9), cone(0.9, 1.6, W, [0, 4.8, 0], [0, 0, 0], 9)], 20), tent: batch([cone(3.4, 3.8, '#ff8a3a', [0, 1.9, 0], [0, Math.PI / 4, 0], 4), cone(1.2, 2.6, '#6a3420', [0, 1.3, 1.5], [0.32, Math.PI / 4, 0], 4)], 2), fire: batch([...[0, 1, 2, 3, 4, 5, 6].map((i) => rock(0.34, '#8a8a98', [Math.cos(i * 0.9) * 1.1, 0.1, Math.sin(i * 0.9) * 1.1])), ...[0, 1, 2].map((i) => tube(0.16, 0.16, 1.6, '#7a4a2a', [0, 0.25, 0], [Math.PI / 2, i * 1.05, 0]))], 2), flame: batch([cone(0.5, 1.3, W, [0, 0.65, 0], [0, 0, 0], 7)], 6, glow()), star: batch([ball(0.09, W)], 60, glow()),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
