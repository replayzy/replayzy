import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const BLACK = '#22262f';
const YELLOW = '#ffcd00';

interface Look { coat: string; belly: string; feet: string; face: (parts: Part[]) => void; tail?: (parts: Part[]) => void; wing?: string }
const beak = (p: Part[], color: string, w = 0.26) => p.push(box([w, 0.1, 0.24], color, [0, -0.04, 0.33]));
const snout = (p: Part[], color: string, nose: string) => p.push(box([0.28, 0.2, 0.18], color, [0, -0.06, 0.3]), box([0.12, 0.07, 0.05], nose, [0, 0, 0.4]));
const ears = (p: Part[], color: string, inside: string, h = 0.18) => [-1, 1].forEach((side) => p.push(box([0.14, h, 0.1], color, [side * 0.17, 0.22 + h / 2, -0.02]), box([0.07, h * 0.6, 0.02], inside, [side * 0.17, 0.22 + h / 2, 0.035])));
const helmet = (p: Part[]) => p.push(tube(0.2, 0.3, 0.2, YELLOW, [0, 0.33, 0], [0, 0, 0], 10), tube(0.34, 0.34, 0.04, YELLOW, [0, 0.24, 0.04], [0, 0, 0], 12), box([0.07, 0.09, 0.46], '#ffffff', [0, 0.41, 0]));

/** Animales de bloque, con el mismo cuerpo y cada uno su cara. */
const LOOKS: Record<string, Look> = {
  pato: { coat: '#ffffff', belly: '#ffffff', feet: '#ff8a1f', wing: '#e6ebf2', face: (p) => { beak(p, '#ff8a1f'); helmet(p); }, tail: (p) => p.push(box([0.2, 0.12, 0.2], '#ffffff', [0, 0.5, -0.36], [0.6, 0, 0])) },
  gallina: { coat: '#c9733a', belly: '#f2c48a', feet: '#ffb52e', wing: '#a85a2a', face: (p) => { beak(p, '#ffb52e', 0.14); p.push(box([0.08, 0.2, 0.3], '#e02b20', [0, 0.33, 0.02]), box([0.12, 0.14, 0.06], '#e02b20', [0, -0.18, 0.3])); }, tail: (p) => p.push(box([0.12, 0.34, 0.2], '#8a451e', [0, 0.62, -0.36], [-0.4, 0, 0])) },
  rana: { coat: '#58c14a', belly: '#f4ffd0', feet: '#3f9c36', face: (p) => { p.push(box([0.46, 0.05, 0.04], '#2f7a2a', [0, -0.12, 0.29])); [-1, 1].forEach((s) => p.push(ball(0.13, '#58c14a', [s * 0.17, 0.27, 0.06]), ball(0.09, '#ffffff', [s * 0.17, 0.29, 0.13]), ball(0.05, BLACK, [s * 0.17, 0.29, 0.2]))); } },
  cerdo: { coat: '#ff9fb0', belly: '#ffc4ce', feet: '#e8627c', face: (p) => { snout(p, '#ff8098', '#c8405c'); ears(p, '#ff8098', '#e8627c', 0.12); }, tail: (p) => p.push(ball(0.07, '#e8627c', [0, 0.5, -0.36])) },
  pinguino: { coat: '#22262f', belly: '#ffffff', feet: '#ff9a1f', wing: '#22262f', face: (p) => { p.push(box([0.42, 0.34, 0.04], '#ffffff', [0, -0.06, 0.285])); beak(p, '#ff9a1f', 0.16); p.push(box([0.24, 0.12, 0.06], '#e02b20', [0, -0.28, 0.27])); } },
  zorro: { coat: '#f0742a', belly: '#ffffff', feet: '#5a2f1c', face: (p) => { snout(p, '#ffffff', BLACK); ears(p, '#f0742a', '#5a2f1c', 0.22); }, tail: (p) => p.push(box([0.2, 0.2, 0.42], '#f0742a', [0, 0.5, -0.46], [0.5, 0, 0]), box([0.17, 0.17, 0.16], '#ffffff', [0, 0.65, -0.7], [0.5, 0, 0])) },
  panda: { coat: '#ffffff', belly: '#ffffff', feet: BLACK, wing: BLACK, face: (p) => { snout(p, '#ffffff', BLACK); [-1, 1].forEach((s) => p.push(box([0.17, 0.18, 0.03], BLACK, [s * 0.15, 0.07, 0.285]), box([0.16, 0.14, 0.1], BLACK, [s * 0.23, 0.29, 0]))); } },
  dino: { coat: '#3fae8c', belly: '#ffe9a0', feet: '#2c8568', face: (p) => { p.push(box([0.4, 0.22, 0.26], '#3fae8c', [0, -0.08, 0.36]), box([0.42, 0.03, 0.27], '#22705a', [0, -0.12, 0.37])); [0.14, -0.06, -0.24].forEach((z) => p.push(cone(0.09, 0.2, YELLOW, [0, 0.34, z], [0, 0, 0], 4))); }, tail: (p) => p.push(box([0.24, 0.2, 0.4], '#3fae8c', [0, 0.32, -0.42]), cone(0.08, 0.18, YELLOW, [0, 0.5, -0.4], [0, 0, 0], 4)) },
  unicornio: { coat: '#ffffff', belly: '#ffe3f3', feet: '#c49bff', face: (p) => { snout(p, '#ffe3f3', '#ff7ac8'); ears(p, '#ffffff', '#ff7ac8', 0.13); p.push(cone(0.07, 0.36, YELLOW, [0, 0.43, 0.14], [0.3, 0, 0], 6), box([0.12, 0.42, 0.16], '#ff7ac8', [0, 0.1, -0.32]), box([0.13, 0.2, 0.16], '#6fd8ff', [0, -0.14, -0.33])); }, tail: (p) => p.push(box([0.13, 0.34, 0.14], '#ff7ac8', [0, 0.42, -0.38], [0.4, 0, 0])) },
  robot: { coat: '#a9b7c9', belly: '#5c6b80', feet: '#ff8a1f', wing: '#7f8ea3', face: (p) => { beak(p, '#ff8a1f'); p.push(box([0.5, 0.15, 0.04], BLACK, [0, 0.08, 0.28]), box([0.4, 0.07, 0.03], '#28d7ff', [0, 0.08, 0.305]), tube(0.02, 0.02, 0.22, BLACK, [0, 0.38, 0]), ball(0.07, '#ff3b5c', [0, 0.52, 0])); } },
};

/** Quien cruza. Mira hacia +z. */
export class Critter {
  readonly group = new Group();
  private readonly head: Mesh;
  private readonly wings: Mesh[];
  private readonly body = new Group();
  readonly helmet: Mesh;

  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.pato!;
    const body: Part[] = [box([0.54, 0.46, 0.56], look.coat, [0, 0.4, 0]), box([0.38, 0.32, 0.03], look.belly, [0, 0.38, 0.285]), ...[-0.14, 0.14].map((x) => box([0.17, 0.18, 0.26], look.feet, [x, 0.09, 0.05]))];
    look.tail?.(body);
    const face: Part[] = [box([0.56, 0.48, 0.54], look.coat)];
    if (id !== 'rana' && id !== 'robot') [-1, 1].forEach((s) => face.push(box([0.09, 0.13, 0.03], id === 'panda' ? '#ffffff' : BLACK, [s * 0.15, 0.07, id === 'pinguino' ? 0.31 : 0.3]), box([0.035, 0.045, 0.02], id === 'panda' ? BLACK : '#ffffff', [s * 0.15 + 0.02, 0.1, id === 'pinguino' ? 0.327 : 0.318])));
    look.face(face);
    this.head = model(fuse(face));
    this.head.position.set(0, 0.85, 0.05);
    this.wings = [-1, 1].map((side) => { const wing = model(fuse([box([0.09, 0.3, 0.34], look.wing ?? look.feet, [0, -0.1, 0])])); wing.position.set(side * 0.31, 0.52, 0); return wing; });
    const cap: Part[] = [];
    helmet(cap);
    this.helmet = model(fuse(cap));
    this.helmet.position.set(0, 0.9, 0.05);
    this.helmet.scale.setScalar(1.12);
    this.helmet.visible = false;
    this.body.add(model(fuse(body)), this.head, ...this.wings, this.helmet);
    this.group.add(this.body);
  }

  pose(hop: number, flying: boolean, time: number) {
    const lift = Math.sin(hop * Math.PI);
    const flap = flying ? 0.9 + Math.sin(time * 30) * 0.8 : lift * 1.2;
    this.wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * flap));
    const breath = 1 + Math.sin(time * 5) * 0.02;
    this.body.scale.set(1 - lift * 0.08, hop < 1 ? 1 + lift * 0.14 : breath, 1);
    this.head.rotation.z = Math.sin(time * 1.7) * 0.05;
  }
}

export const MOODS: readonly Mood[] = [
  { sky: '#9fe0ff', above: '#ffffff', below: '#8fbf80', sun: '#fff3d0', ambient: 1.9, power: 2.3 },
  { sky: '#ffd99a', above: '#fff2d8', below: '#b8a060', sun: '#ffdb9a', ambient: 1.9, power: 2.4 },
  { sky: '#cfe3f7', above: '#ffffff', below: '#a9b8d8', sun: '#f2f6ff', ambient: 2, power: 1.9 },
  { sky: '#7fe6e8', above: '#ffffff', below: '#e8cf98', sun: '#fff6d8', ambient: 1.9, power: 2.5 },
];
/** Los dos tonos de hierba, el agua y el asfalto de cada barrio. */
export const PAINT = [
  { a: '#7ccf52', b: '#6fc247', water: '#3fa9ee', road: '#565d6b' },
  { a: '#d8c24e', b: '#cbb342', water: '#4a9fd8', road: '#8a6a4c' },
  { a: '#f3f8ff', b: '#e2ecfa', water: '#6fb4e8', road: '#5f6880' },
  { a: '#ffe3a3', b: '#f8d78e', water: '#22c3d6', road: '#6b6470' },
] as const;

const wheels = (w: number, z = 0.3): Part[] => [-w * 0.3, w * 0.3].flatMap((x) => [-z, z].map((d) => tube(0.14, 0.14, 0.12, BLACK, [x, 0.14, d], [1.57, 0, 0], 10)));
/** Los vehículos se tintan con el color de la copia: el blanco es la chapa. Miran hacia +x. */
const VEHICLES: (() => Part[])[] = [
  () => [box([1.2, 0.3, 0.66], '#ffffff', [0, 0.32, 0]), box([0.66, 0.26, 0.58], '#bfe6ff', [-0.06, 0.58, 0]), box([0.6, 0.06, 0.6], '#ffffff', [-0.06, 0.73, 0]), box([0.04, 0.1, 0.5], '#fff6a8', [0.6, 0.36, 0]), box([0.04, 0.1, 0.5], '#ff5a4a', [-0.6, 0.36, 0]), ...wheels(1.2)],
  () => [box([1.2, 0.3, 0.66], '#ffffff', [0, 0.32, 0]), box([0.6, 0.26, 0.58], '#bfe6ff', [-0.02, 0.58, 0]), box([0.54, 0.06, 0.6], '#ffffff', [-0.02, 0.73, 0]), box([0.2, 0.12, 0.3], BLACK, [-0.02, 0.82, 0]), box([1.21, 0.08, 0.67], BLACK, [0, 0.32, 0]), box([0.04, 0.1, 0.5], '#fff6a8', [0.6, 0.4, 0]), ...wheels(1.2)],
  () => [box([1.2, 0.5, 0.68], '#ffffff', [0, 0.46, 0]), box([0.3, 0.24, 0.6], '#bfe6ff', [0.46, 0.62, 0]), box([0.8, 0.05, 0.7], '#ffffff', [-0.1, 0.74, 0]), box([0.9, 0.12, 0.26], '#b5794a', [-0.1, 0.84, 0]), box([0.04, 0.1, 0.5], '#fff6a8', [0.6, 0.34, 0]), ...wheels(1.2)],
];
const LONG: (() => Part[])[] = [
  () => [box([1.5, 0.86, 0.74], '#f4f6fa', [-0.32, 0.68, 0]), box([1.3, 0.14, 0.76], '#ffffff', [-0.32, 0.62, 0]), box([0.56, 0.62, 0.68], '#ffffff', [0.76, 0.52, 0]), box([0.1, 0.24, 0.6], '#bfe6ff', [1.02, 0.66, 0]), box([0.04, 0.1, 0.56], '#fff6a8', [1.06, 0.34, 0]), ...wheels(2.6, 0.32)],
  () => [box([2.14, 0.8, 0.74], '#ffffff', [0, 0.62, 0]), box([1.9, 0.24, 0.76], '#bfe6ff', [0, 0.78, 0]), ...[-0.6, -0.1, 0.4].map((x) => box([0.07, 0.26, 0.77], '#ffffff', [x, 0.78, 0])), box([0.05, 0.36, 0.62], '#bfe6ff', [1.06, 0.7, 0]), box([0.05, 0.1, 0.56], '#fff6a8', [1.07, 0.32, 0]), ...wheels(2.4, 0.33)],
];

const TREES: (() => Part[])[][] = [
  [
    () => [tube(0.1, 0.13, 0.5, '#8a5a34', [0, 0.25, 0], [0, 0, 0], 6), box([0.74, 0.6, 0.74], '#3f9c3a', [0, 0.8, 0]), box([0.52, 0.44, 0.52], '#52b44a', [0, 1.28, 0])],
    () => [tube(0.05, 0.05, 1, '#c9ccd0', [0, 0.5, 0], [0, 0, 0], 6), tube(0.34, 0.34, 0.06, '#e02b20', [0, 1.1, 0], [1.57, 0, 0], 16), box([0.4, 0.13, 0.08], '#ffffff', [0, 1.1, 0.01])],
    () => [box([0.34, 0.5, 0.34], '#e02b20', [0, 0.25, 0]), tube(0.12, 0.2, 0.2, '#e02b20', [0, 0.58, 0], [0, 0, 0], 8), box([0.5, 0.13, 0.13], '#c9ccd0', [0, 0.36, 0])],
  ],
  [
    () => [tube(0.36, 0.36, 0.66, '#e8b84a', [0, 0.36, 0], [1.57, 0, 0], 14), tube(0.2, 0.2, 0.68, '#c99a34', [0, 0.36, 0], [1.57, 0, 0], 12)],
    () => [box([0.09, 1.1, 0.09], '#8a5a34', [0, 0.55, 0]), box([0.8, 0.09, 0.09], '#8a5a34', [0, 0.78, 0]), box([0.44, 0.4, 0.2], '#3f7ad0', [0, 0.7, 0]), ball(0.17, '#ffe2a6', [0, 1.1, 0]), cone(0.28, 0.24, '#c9733a', [0, 1.32, 0])],
    () => [tube(0.12, 0.15, 0.6, '#8a5a34', [0, 0.3, 0], [0, 0, 0], 6), rock([0.48, 0.5, 0.48], '#e8862e', [0, 1, 0]), rock(0.3, '#d9642b', [0.24, 1.3, 0.1])],
  ],
  [
    () => [tube(0.09, 0.11, 0.3, '#6a4a38', [0, 0.15, 0], [0, 0, 0], 6), cone(0.46, 0.6, '#3f8a72', [0, 0.55, 0]), cone(0.36, 0.5, '#ffffff', [0, 0.9, 0]), cone(0.25, 0.42, '#3f8a72', [0, 1.18, 0]), cone(0.14, 0.24, '#ffffff', [0, 1.4, 0])],
    () => [ball(0.34, '#ffffff', [0, 0.3, 0]), ball(0.25, '#ffffff', [0, 0.78, 0]), ball(0.18, '#ffffff', [0, 1.12, 0]), cone(0.05, 0.24, '#ff8a1f', [0, 1.12, 0.26], [1.57, 0, 0]), tube(0.13, 0.13, 0.2, BLACK, [0, 1.34, 0]), tube(0.22, 0.22, 0.04, BLACK, [0, 1.25, 0]), tube(0.21, 0.21, 0.08, '#e02b20', [0, 0.98, 0])],
    () => [rock([0.42, 0.36, 0.4], '#9fb0cc', [0, 0.25, 0]), rock([0.34, 0.16, 0.32], '#ffffff', [0, 0.5, 0])],
  ],
  [
    () => [tube(0.08, 0.13, 1.1, '#b98350', [0, 0.55, 0], [0, 0, 0.1], 6), ...[0, 1, 2, 3, 4, 5].map((i) => box([0.62, 0.05, 0.2], i % 2 ? '#3fae5a' : '#58c14a', [-0.06 + Math.cos(i * 1.047) * 0.3, 1.1, Math.sin(i * 1.047) * 0.3], [0, -i * 1.047, -0.35])), ball(0.09, '#8a5a34', [0.06, 1.02, 0.1])],
    () => [tube(0.04, 0.04, 1.2, '#ffffff', [0, 0.6, 0], [0, 0, 0], 6), cone(0.62, 0.34, '#ff5a6e', [0, 1.26, 0], [0, 0, 0], 8), cone(0.34, 0.2, '#ffffff', [0, 1.36, 0], [0, 0, 0], 8)],
    () => [box([0.56, 0.36, 0.56], '#f0c878', [0, 0.18, 0]), box([0.32, 0.34, 0.32], '#f0c878', [0, 0.5, 0]), ...[-0.2, 0.2].flatMap((x) => [-0.2, 0.2].map((z) => tube(0.08, 0.1, 0.3, '#e0b45c', [x, 0.46, z], [0, 0, 0], 6))), box([0.18, 0.12, 0.02], '#e02b20', [0.08, 0.86, 0])],
  ],
];

type Bit = 'ground' | 'line' | 'log' | 'pad' | 'foam' | 'sleeper' | 'metal' | 'engine' | 'wagon' | 'post' | 'lamp' | 'coin' | 'big' | 'helmet' | 'wings' | 'clock' | 'magnet' | 'gull' | 'halo' | 'tuft';
export class Streets extends World {
  readonly bits: Record<Bit, Batch>;
  readonly cars: Batch[];
  readonly long: Batch[];
  readonly trees: Batch[][];
  private readonly all: Batch[];

  constructor() {
    super({ mood: MOODS[0]!, near: 20, far: 46, sun: [-7, 16, 6], shadow: 15 });
    const make = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = { material: bright(), shadow: false };
    this.cars = VEHICLES.map((parts) => make(parts(), 60));
    this.long = LONG.map((parts) => make(parts(), 40));
    this.trees = TREES.map((zone) => zone.map((parts) => make(parts(), 130)));
    this.bits = {
      ground: make([box([60, 1, 1], '#ffffff', [0, -0.5, 0])], 40),
      line: make([box([0.5, 0.02, 0.07], '#ffffff')], 220, { shadow: false }),
      tuft: make([cone(0.05, 0.2, '#ffffff', [0, 0.1, 0], [0, 0, 0.2], 4), cone(0.05, 0.26, '#ffffff', [0.08, 0.12, 0.03], [0, 0, -0.2], 4)], 160),
      log: make([tube(0.34, 0.34, 1, '#a8693a', [0, 0, 0], [0, 0, 1.57], 10), tube(0.27, 0.27, 1.02, '#e5b27c', [0, 0, 0], [0, 0, 1.57], 10), box([0.7, 0.03, 0.1], '#7d4a24', [0, 0.335, 0.08])], 90),
      pad: make([tube(0.42, 0.38, 0.09, '#46b04a', [0, 0, 0], [0, 0, 0], 12), tube(0.33, 0.33, 0.1, '#5fc95a', [0, 0.005, 0], [0, 0, 0], 12), ball([0.09, 0.09, 0.09], '#ff9ac8', [0.26, 0.09, -0.2])], 60),
      foam: make([box([0.6, 0.02, 0.06], '#ffffff')], 150, { material: bright(0.45), shadow: false }),
      sleeper: make([box([0.24, 0.06, 0.86], '#6a4a38')], 260),
      metal: make([box([60, 0.08, 0.08], '#d7dbe0')], 24),
      engine: make([box([1.7, 0.9, 0.78], YELLOW, [0, 0.68, 0]), box([0.5, 0.5, 0.74], YELLOW, [1, 0.5, 0], [0, 0, -0.3]), box([0.4, 0.34, 0.8], '#bfe6ff', [0.72, 0.86, 0]), box([1.72, 0.16, 0.8], BLACK, [0, 0.42, 0]), box([0.05, 0.14, 0.5], '#fff6a8', [1.27, 0.42, 0]), box([1.9, 0.2, 0.6], BLACK, [0, 0.14, 0])], 12),
      wagon: make([box([1.86, 0.84, 0.76], '#f4f6fa', [0, 0.66, 0]), box([1.87, 0.12, 0.77], '#e02b20', [0, 0.42, 0]), ...[-0.6, 0, 0.6].map((x) => box([0.36, 0.26, 0.78], '#4a5568', [x, 0.78, 0])), box([1.7, 0.2, 0.6], BLACK, [0, 0.14, 0])], 60),
      post: make([tube(0.05, 0.05, 1.3, '#ffffff', [0, 0.65, 0], [0, 0, 0], 6), box([0.62, 0.24, 0.12], BLACK, [0, 1.3, 0])], 40),
      lamp: make([ball(0.09, '#ffffff')], 60, glow),
      coin: make([tube(0.23, 0.23, 0.09, '#d9913a', [0, 0, 0], [1.57, 0, 0], 14), ...[[-0.08, 0.08], [0.1, 0.05], [0, -0.1]].map(([x, y]) => ball([0.045, 0.045, 0.06], '#5a2f1c', [x!, y!, 0], [0, 0, 0], 6))], 60),
      big: make([tube(0.34, 0.34, 0.12, '#ffcf4a', [0, 0, 0], [1.57, 0, 0], 16), tube(0.24, 0.24, 0.14, '#fff0a0', [0, 0, 0], [1.57, 0, 0], 16)], 12, glow),
      helmet: make([tube(0.2, 0.3, 0.22, YELLOW, [0, 0.06, 0], [0, 0, 0], 10), tube(0.36, 0.36, 0.05, YELLOW, [0, -0.05, 0.03])], 8),
      wings: make([-1, 1].flatMap((s) => [box([0.3, 0.12, 0.08], '#ffffff', [s * 0.2, 0.06, 0], [0, 0, s * 0.5]), box([0.26, 0.1, 0.07], '#dce8ff', [s * 0.24, -0.06, 0], [0, 0, s * 0.3])]), 8),
      clock: make([box([0.22, 0.56, 0.2], BLACK), ball(0.075, '#ff4a3a', [0, 0.17, 0.1]), ball(0.075, YELLOW, [0, 0, 0.1]), ball(0.075, '#4ade5a', [0, -0.17, 0.1])], 8),
      magnet: make([box([0.13, 0.36, 0.13], '#e02b20', [-0.16, 0, 0]), box([0.13, 0.36, 0.13], '#e02b20', [0.16, 0, 0]), box([0.45, 0.13, 0.13], '#e02b20', [0, 0.18, 0]), box([0.14, 0.1, 0.14], '#ffffff', [-0.16, -0.2, 0]), box([0.14, 0.1, 0.14], '#ffffff', [0.16, -0.2, 0])], 8),
      halo: make([tube(0.42, 0.42, 0.02, '#ffffff', [0, 0, 0], [0, 0, 0], 20)], 30, { material: bright(0.4), shadow: false }),
      gull: make([box([0.6, 0.4, 1], '#ffffff'), box([0.5, 0.4, 0.4], '#ffffff', [0, 0.26, 0.6]), box([0.2, 0.14, 0.4], '#ff9a1f', [0, 0.22, 0.95]), box([1.5, 0.08, 0.5], '#c9d3e0', [-0.95, 0.1, 0], [0, 0, 0.25]), box([1.5, 0.08, 0.5], '#c9d3e0', [0.95, 0.1, 0], [0, 0, -0.25]), box([0.52, 0.06, 0.1], BLACK, [0, 0.38, 0.79])], 1),
    };
    this.all = [...this.cars, ...this.long, ...this.trees.flat(), ...Object.values(this.bits)];
  }
  begin() {
    for (const batch of this.all) batch.begin();
  }
  flush() {
    for (const batch of this.all) batch.flush();
  }
}
