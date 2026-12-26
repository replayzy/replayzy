import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh, MeshLambertMaterial } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { ground } from './run';

export const MOODS: readonly Mood[] = [
  { sky: '#a9dcf7', above: '#ffffff', below: '#bcd6ee', sun: '#fff3dc', ambient: 2.35, power: 2.7 },
  { sky: '#ffb99a', above: '#ffe6da', below: '#c79ac8', sun: '#ffc79a', ambient: 2.1, power: 2.7 },
  { sky: '#7fc4e6', above: '#e6fbff', below: '#7fb2e0', sun: '#ffffff', ambient: 2.2, power: 2.6 },
  { sky: '#152a5c', above: '#9ab8ff', below: '#3f4f96', sun: '#bfe0ff', ambient: 1.55, power: 1.5 },
];
const SNOW = [['#ffffff', '#e9f3fd'], ['#fff3ee', '#fde4df'], ['#effcff', '#d8f2fd'], ['#dfeaff', '#cfdcfb']] as const;
const PINE = ['#23694f', '#2d7a5c'] as const;
const NAVY = '#17375e';
const RED = '#d5372c';

const eyes = (y: number, z: number, gap: number, size: number): Part[] => [-1, 1].flatMap((s) => [ball(size, '#ffffff', [s * gap, y, z], [0, 0, 0], 8), ball(size * 0.55, '#16161c', [s * gap, y, z + size * 0.6], [0, 0, 0], 8)]);

function pine(snowy: boolean) {
  return fuse([
    tube(0.16, 0.2, 0.7, '#6a4630', [0, 0.3, 0], [0, 0, 0], 6),
    ...[0, 1, 2].flatMap((i) => [
      cone(1.05 - i * 0.26, 1.25, PINE[i % 2]!, [0, 1.15 + i * 0.72, 0], [0, i * 0.5, 0], 7),
      cone(0.78 - i * 0.2, snowy ? 0.86 : 0.5, '#ffffff', [0, 1.4 + i * 0.72, 0], [0, i * 0.5, 0], 7),
    ]),
  ]);
}

const LOOKS: Record<string, { coat: string; trim: string; legs: string; skis: string; skin: string; hat: (skin: string, coat: string) => Part[] }> = {
  clasico: { coat: '#f3b63a', trim: RED, legs: NAVY, skis: RED, skin: '#f0bd97', hat: () => [ball([0.25, 0.2, 0.25], RED, [0, 0.13, -0.01]), tube(0.255, 0.255, 0.09, '#ffffff', [0, 0.06, 0], [0, 0, 0], 12), ball(0.09, '#ffffff', [0, 0.35, 0]), box([0.38, 0.12, 0.06], '#2fb0d8', [0, 0.02, 0.2])] },
  pinguino: { coat: '#22262f', trim: '#ff9a1f', legs: '#ff9a1f', skis: '#2fb0d8', skin: '#22262f', hat: () => [ball([0.18, 0.2, 0.08], '#ffffff', [0, -0.02, 0.19]), cone(0.07, 0.2, '#ff9a1f', [0, -0.04, 0.34], [Math.PI / 2, 0, 0], 6), ...eyes(0.05, 0.22, 0.08, 0.05)] },
  yeti: { coat: '#dff1fb', trim: '#5aa0d8', legs: '#cfe6f5', skis: '#7a4fd0', skin: '#dff1fb', hat: () => [ball([0.17, 0.15, 0.06], '#7fb8e6', [0, -0.03, 0.21]), ...eyes(0.03, 0.24, 0.07, 0.05), ...[-1, 1].map((s) => cone(0.06, 0.2, '#f7e6b0', [s * 0.18, 0.26, 0], [0, 0, -s * 0.5], 6)), box([0.12, 0.05, 0.02], '#ffffff', [0, -0.11, 0.26])] },
  oso: { coat: '#2f9e6a', trim: '#ffffff', legs: '#9a6236', skis: '#ffcf33', skin: '#9a6236', hat: () => [...[-1, 1].map((s) => ball(0.09, '#9a6236', [s * 0.18, 0.2, 0])), ball([0.12, 0.09, 0.1], '#e8c49a', [0, -0.06, 0.21]), ball(0.04, '#22181a', [0, -0.03, 0.31]), ...eyes(0.05, 0.2, 0.09, 0.045)] },
  abuela: { coat: '#9a56d8', trim: '#ffcf33', legs: '#4a2f7a', skis: '#ff7ac8', skin: '#f2c8a8', hat: () => [ball([0.26, 0.24, 0.25], '#eef0f6', [0, 0.07, -0.04]), ball(0.13, '#eef0f6', [0, 0.32, -0.06]), ...[-1, 1].map((s) => tube(0.075, 0.075, 0.02, '#17375e', [s * 0.09, 0.01, 0.22], [Math.PI / 2, 0, 0], 12)), ball([0.05, 0.02, 0.02], RED, [0, -0.11, 0.21])] },
  reno: { coat: RED, trim: '#ffffff', legs: '#8a5a36', skis: '#2f9e6a', skin: '#b5774a', hat: () => [...[-1, 1].flatMap((s) => [tube(0.025, 0.03, 0.34, '#5a3a22', [s * 0.17, 0.34, 0], [0, 0, -s * 0.5], 6), tube(0.02, 0.025, 0.18, '#5a3a22', [s * 0.29, 0.4, 0], [0, 0, -s * 1.3], 6), ball([0.1, 0.05, 0.04], '#b5774a', [s * 0.26, 0.14, 0])]), ball([0.12, 0.1, 0.14], '#d9a878', [0, -0.05, 0.2]), ball(0.065, '#ff2b2b', [0, -0.01, 0.34]), ...eyes(0.08, 0.19, 0.09, 0.045)] },
  astronauta: { coat: '#ffffff', trim: '#ff7a1f', legs: '#e6eaf2', skis: '#ff7a1f', skin: '#ffffff', hat: () => [ball(0.31, '#ffffff', [0, 0.02, 0]), ball([0.23, 0.2, 0.2], '#1f3f7a', [0, 0.02, 0.15]), ball([0.06, 0.05, 0.02], '#9fe0ff', [0.08, 0.1, 0.33])] },
  dorado: { coat: '#ffc93a', trim: '#ffffff', legs: '#e8a51f', skis: '#ffe58a', skin: '#ffd76a', hat: () => [ball([0.26, 0.23, 0.26], '#e8a51f', [0, 0.08, -0.01]), box([0.4, 0.13, 0.08], '#2c2c3a', [0, 0.03, 0.2]), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.16, '#fff3b0', [Math.sin(i * 1.257) * 0.17, 0.33, Math.cos(i * 1.257) * 0.17], [0, 0, 0], 4))] },
};

/** Quien baja: mira hacia -z. Las piezas se mueven para agacharse, inclinarse y girar. */
export class Skier {
  readonly group = new Group();
  private readonly spin = new Group();
  private readonly torso = new Group();
  private readonly skis: Mesh[];
  private readonly legs: Mesh[];
  private readonly arms: Mesh[];
  private readonly scarf: Mesh[];
  readonly helmet: Mesh;
  readonly jet: Mesh;

  constructor(skin: string) {
    const look = LOOKS[skin] ?? LOOKS.clasico!;
    this.skis = [-1, 1].map((s) => model(fuse([box([0.15, 0.05, 1.5], look.skis, [s * 0.17, 0.03, 0.05]), box([0.15, 0.05, 0.3], look.skis, [s * 0.17, 0.1, 0.9], [-0.5, 0, 0]), box([0.17, 0.1, 0.34], '#2a2d38', [s * 0.17, 0.09, -0.02])])));
    this.legs = [-1, 1].map((s) => model(fuse([tube(0.12, 0.1, 0.46, look.legs, [s * 0.15, 0.34, 0], [0.12, 0, 0], 8)])));
    this.torso.add(model(fuse([ball([0.29, 0.36, 0.25], look.coat, [0, 0.28, 0]), tube(0.295, 0.295, 0.08, look.trim, [0, 0.14, 0], [0, 0, 0], 14), tube(0.2, 0.22, 0.1, look.trim, [0, 0.56, 0], [0, 0, 0], 12)])));
    const head = model(fuse([ball(0.24, look.skin, [0, 0, 0]), ...look.hat(look.skin, look.coat)]));
    head.position.set(0, 0.78, 0.03);
    this.arms = [-1, 1].map((s) => {
      const arm = model(fuse([ball([0.1, 0.24, 0.1], look.coat, [0, -0.17, 0], [0, 0, 0], 8), ball(0.095, look.trim, [0, -0.38, 0.02], [0, 0, 0], 8), tube(0.018, 0.018, 1, '#5b6474', [0, -0.55, -0.35], [1.05, 0, 0], 5)]));
      arm.position.set(s * 0.29, 0.45, 0.02);
      return arm;
    });
    this.scarf = [0, 1, 2].map((i) => model(fuse([box([0.13, 0.05, 0.27], i % 2 ? '#ffffff' : look.trim, [0, 0, -0.13])])));
    this.helmet = model(fuse([ball([0.31, 0.27, 0.32], '#ffcf33', [0, 0.1, -0.02]), box([0.08, 0.05, 0.6], RED, [0, 0.36, -0.02])]));
    this.helmet.position.set(0, 0.82, 0.02);
    this.jet = model(fuse([-1, 1].flatMap((s) => [tube(0.1, 0.1, 0.46, '#e8ecf4', [s * 0.13, 0.34, -0.3]), cone(0.1, 0.16, RED, [s * 0.13, 0.65, -0.3]), cone(0.09, 0.4, '#ffb01f', [s * 0.13, -0.08, -0.3], [Math.PI, 0, 0])])));
    this.torso.add(head, ...this.arms, this.helmet, this.jet);
    this.torso.position.y = 0.5;
    this.spin.add(...this.skis, ...this.legs, this.torso, ...this.scarf);
    this.spin.rotation.y = Math.PI;
    this.group.add(this.spin);
  }

  /** `lean` a los lados, `air` de 0 a 1 en el aire, `trick` de 0 a 1 durante la pirueta. */
  pose({ lean, air, tuck, trick, kind, time, fallen }: { lean: number; air: number; tuck: number; trick: number; kind: number; time: number; fallen: number }) {
    const turn = trick * Math.PI * 2;
    this.spin.position.set(0, kind === 0 && trick > 0 ? Math.sin(trick * Math.PI) * 0.3 : 0, 0);
    this.spin.rotation.set(kind === 0 ? -turn : kind === 3 ? -Math.sin(trick * Math.PI) * 1.35 : 0, Math.PI + (kind === 1 || kind === 2 ? turn : 0) + fallen * 9, (kind === 2 ? Math.sin(trick * Math.PI) * 1.2 : 0) + lean * 0.42);
    if (fallen > 0) this.spin.rotation.x = Math.sin(fallen * Math.PI) * 1.4;
    this.torso.rotation.set(0.25 + tuck * 0.5 - air * 0.15, 0, lean * 0.22);
    this.torso.position.y = 0.52 - tuck * 0.12 + Math.sin(time * 13) * 0.012 * (1 - air);
    const wide = air * 0.9 + (trick > 0 ? 0.7 : 0) + fallen * 1.2;
    this.arms.forEach((arm, i) => arm.rotation.set(-0.5 + tuck * 0.3 + Math.sin(time * 3) * 0.05, 0, (i ? 1 : -1) * (0.35 + wide)));
    this.skis.forEach((ski, i) => ski.rotation.set(-air * 0.18, (i ? 1 : -1) * (air * 0.1 + (trick > 0 && kind === 3 ? 0.35 : 0)), 0));
    this.scarf.forEach((part, i) => {
      part.position.set(Math.sin(time * 10 - i) * 0.05 * i, 1.02 + Math.sin(time * 12 - i * 0.9) * 0.05 * (i + 1) + i * 0.02 - tuck * 0.2, -0.16 - i * 0.25);
      part.rotation.set(Math.sin(time * 12 - i) * 0.3, Math.sin(time * 9 - i) * 0.25, 0);
    });
  }
}

/** Lo que está en el horizonte no se pierde en la niebla. */
const far = (opacity: number) => {
  const material = bright(opacity);
  material.fog = false;
  return material;
};

const COLS = 25;
const ROWS = 62;
const [STEP_X, STEP_D] = [2.1, 2.1] as const;

/** La montaña y todo lo que hay en ella. */
export class Mountain extends World {
  readonly bits: Record<'pine' | 'fir' | 'rock' | 'log' | 'snowman' | 'person' | 'ramp' | 'flake' | 'magnet' | 'rocket' | 'helmet' | 'double' | 'halo' | 'pole' | 'flag' | 'house' | 'light' | 'ice' | 'peak' | 'puff' | 'cable' | 'chair' | 'star' | 'aurora' | 'print' | 'tent', Batch>;
  private readonly all: Batch[];
  private readonly snow: Mesh;
  private readonly spots = new Float32Array((COLS - 1) * (ROWS - 1) * 18);
  private readonly tints = new Float32Array((COLS - 1) * (ROWS - 1) * 18);

  constructor() {
    super({ mood: MOODS[0]!, near: 45, far: 122, sun: [-12, 20, 4], shadow: 20 });
    const s = this.scene;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.spots, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('color', new BufferAttribute(this.tints, 3).setUsage(DynamicDrawUsage));
    this.snow = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    this.snow.receiveShadow = true;
    this.snow.frustumCulled = false;
    // El sombreado plano se calcula en la gráfica, pero el material pide normales igualmente.
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.spots.length), 3));
    s.add(this.snow);
    const glow = { material: bright(), shadow: false } as const;
    this.bits = {
      pine: new Batch(s, pine(true), 260),
      fir: new Batch(s, pine(false), 200),
      rock: new Batch(s, fuse([rock([1, 0.75, 0.8], '#76849a', [0, 0.35, 0]), rock([0.6, 0.4, 0.5], '#94a3b8', [0.5, 0.2, 0.35]), ball([0.72, 0.24, 0.55], '#ffffff', [0, 0.92, 0], [0, 0, 0], 8)]), 60),
      log: new Batch(s, fuse([tube(0.4, 0.4, 6.4, '#8a5a36', [0, 0.38, 0], [0, 0, Math.PI / 2], 9), ...[-1, 1].map((k) => tube(0.36, 0.36, 0.05, '#e0b582', [k * 3.2, 0.38, 0], [0, 0, Math.PI / 2], 9)), ball([2.6, 0.13, 0.34], '#ffffff', [0, 0.76, 0], [0, 0, 0], 8)]), 12),
      snowman: new Batch(s, fuse([ball(0.62, '#ffffff', [0, 0.52, 0]), ball(0.44, '#ffffff', [0, 1.28, 0]), ball(0.31, '#ffffff', [0, 1.84, 0]), cone(0.07, 0.36, '#ff8a1f', [0, 1.84, 0.42], [Math.PI / 2, 0, 0], 6), ...[-1, 1].flatMap((k) => [ball(0.045, '#1c1a20', [k * 0.11, 1.94, 0.28]), tube(0.03, 0.03, 0.7, '#6a4630', [k * 0.62, 1.42, 0], [0, 0, -k * 1.1], 5)]), tube(0.36, 0.36, 0.05, '#22262f', [0, 2.06, 0]), tube(0.23, 0.23, 0.34, '#22262f', [0, 2.24, 0]), tube(0.32, 0.34, 0.12, RED, [0, 1.6, 0])]), 24),
      person: new Batch(s, fuse([ball([0.3, 0.38, 0.26], '#ffffff', [0, 0.86, 0]), tube(0.2, 0.17, 0.5, '#3a4256', [0, 0.36, 0]), ball(0.22, '#f0bd97', [0, 1.36, 0]), ball([0.24, 0.17, 0.24], '#ffffff', [0, 1.47, 0]), ...[-1, 1].flatMap((k) => [box([0.13, 0.05, 1.5], '#2a2d38', [k * 0.17, 0.03, 0]), ball([0.09, 0.25, 0.09], '#ffffff', [k * 0.36, 0.84, 0], [0, 0, k * 0.4])])]), 14),
      ramp: new Batch(s, fuse([box([4, 0.16, 3.4], '#7fd4f5', [0, 0.52, 0.5], [0.3, 0, 0]), box([4, 0.06, 0.5], '#ffffff', [0, 0.86, -0.4], [0.3, 0, 0]), ...[-0.9, 0.9].map((x) => box([0.9, 0.05, 0.3], RED, [x, 0.62, 0.45], [0.3, x * 0.7, 0])), ...[-2, 2].flatMap((x) => [tube(0.05, 0.05, 2.2, NAVY, [x, 1.1, -0.9]), box([0.08, 0.5, 0.8], '#ffcf33', [x, 1.9, -0.5])])]), 8),
      flake: new Batch(s, fuse([0, 1, 2].map((i) => box([0.62, 0.12, 0.09], i ? '#7fd4ff' : '#c9f0ff', [0, 0, 0], [0, 0, i * Math.PI / 3])).concat(ball(0.12, '#ffffff', [0, 0, 0], [0, 0, 0], 6))), 220, glow),
      magnet: new Batch(s, fuse([tube(0.13, 0.13, 0.5, RED, [-0.24, 0.1, 0]), tube(0.13, 0.13, 0.5, RED, [0.24, 0.1, 0]), tube(0.13, 0.13, 0.52, RED, [0, -0.16, 0], [0, 0, Math.PI / 2]), tube(0.135, 0.135, 0.16, '#eef2f8', [-0.24, 0.4, 0]), tube(0.135, 0.135, 0.16, '#eef2f8', [0.24, 0.4, 0])]), 6),
      rocket: new Batch(s, fuse([tube(0.2, 0.2, 0.7, '#eef2f8', [0, 0.1, 0]), cone(0.2, 0.34, RED, [0, 0.62, 0], [0, 0, 0], 12), cone(0.17, 0.36, '#ffb01f', [0, -0.42, 0], [Math.PI, 0, 0]), ...[-1, 1].map((k) => box([0.2, 0.26, 0.05], RED, [k * 0.26, -0.14, 0])), ball(0.09, '#2fb0d8', [0, 0.2, 0.17])]), 6),
      helmet: new Batch(s, fuse([ball([0.42, 0.36, 0.46], '#ffcf33', [0, 0, 0]), box([0.1, 0.07, 0.86], RED, [0, 0.34, 0]), box([0.6, 0.16, 0.12], '#22262f', [0, -0.08, 0.4])]), 6),
      double: new Batch(s, fuse([ball([0.44, 0.44, 0.1], '#ffcf33'), ball([0.36, 0.36, 0.115], '#ff9a1f'), box([0.3, 0.08, 0.26], '#ffffff', [0, 0, 0], [0, 0, 0.785]), box([0.3, 0.08, 0.26], '#ffffff', [0, 0, 0], [0, 0, -0.785])]), 6),
      halo: new Batch(s, fuse([tube(0.9, 0.9, 0.03, '#ffffff', [0, 0, 0], [0, 0, 0], 26)]), 10, { material: bright(0.45), shadow: false }),
      pole: new Batch(s, fuse([tube(0.06, 0.06, 2.1, NAVY, [0, 1.05, 0], [0, 0, 0], 7)]), 60),
      flag: new Batch(s, fuse([box([1, 0.72, 0.05], '#ffffff', [0.5, 0, 0]), box([1, 0.14, 0.056], '#ffffff', [0.5, 0, 0])]), 60),
      house: new Batch(s, fuse([box([4.4, 2.4, 4], '#a8683a', [0, 1.2, 0]), box([4.5, 0.5, 4.1], '#7c7f8c', [0, 0.25, 0]), ...[-1, 1].flatMap((k) => [box([3.3, 0.26, 5], '#ffffff', [k * 1.25, 3.1, 0], [0, 0, -k * 0.62]), box([3.1, 0.12, 4.8], '#6a3f22', [k * 1.2, 2.94, 0], [0, 0, -k * 0.62])]), box([0.6, 1.3, 0.6], '#7c7f8c', [1.2, 3.7, -0.8]), ball([0.36, 0.14, 0.36], '#ffffff', [1.2, 4.38, -0.8], [0, 0, 0], 8), box([0.9, 1.6, 0.1], '#5a3a22', [0, 0.95, 2.02])]), 18),
      light: new Batch(s, fuse([box([0.8, 0.8, 0.06], '#ffe08a')]), 60, glow),
      ice: new Batch(s, fuse([cone(1, 3.4, '#8fdcf5', [0, 1.5, 0], [0, 0, 0.12], 5), cone(0.7, 2.2, '#c4f0ff', [0.9, 0.9, 0.3], [0, 0.4, -0.2], 5), cone(0.5, 1.6, '#6fc4ea', [-0.8, 0.7, 0.2], [0, 0.2, 0.3], 5)]), 60),
      peak: new Batch(s, fuse([cone(1, 1, '#c3d6ee', [0, 0.5, 0], [0, 0, 0], 6), cone(0.5, 0.5, '#ffffff', [0, 0.76, 0], [0, 0, 0], 6)]), 16, { material: far(1), shadow: false }),
      puff: new Batch(s, fuse([rock(1, '#ffffff')]), 90, { shadow: false }),
      cable: new Batch(s, fuse([box([0.05, 0.05, 1], '#3a4256', [0, 0, 0.5])]), 8, glow),
      chair: new Batch(s, fuse([tube(0.04, 0.04, 1.5, '#3a4256', [0, -0.7, 0]), box([1.6, 0.1, 0.6], RED, [0, -1.5, 0.1]), box([1.6, 0.6, 0.08], RED, [0, -1.2, -0.2])]), 12, { shadow: false }),
      star: new Batch(s, fuse([ball(0.35, '#ffffff', [0, 0, 0], [0, 0, 0], 5)]), 60, { material: far(1), shadow: false }),
      aurora: new Batch(s, fuse([box([1, 1, 0.1], '#ffffff')]), 60, { material: far(0.32), shadow: false }),
      print: new Batch(s, fuse([box([0.13, 0.02, 1], '#b9d4ea')]), 220, { material: bright(0.7), shadow: false }),
      tent: new Batch(s, fuse([cone(1.5, 2, '#ff9a4a', [0, 1, 0], [0, 0.4, 0], 5), ball([1.4, 0.2, 1.4], '#ffffff', [0, 0.05, 0], [0, 0, 0], 8)]), 10),
    };
    this.all = Object.values(this.bits);
  }

  /** La nieve se rehace alrededor de quien baja. `d` es el origen: todo se dibuja relativo a él. */
  shape(d: number, zone: number, mix: number) {
    const from = Math.floor((d - 14) / STEP_D);
    const [a, b] = SNOW[zone % 4]!;
    const [a2, b2] = SNOW[(zone + 1) % 4]!;
    const one = new Color(a).lerp(new Color(a2), mix);
    const two = new Color(b).lerp(new Color(b2), mix);
    const base = ground(d, 0);
    const heights: number[] = [];
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) heights.push(ground((from + j) * STEP_D, (i - (COLS - 1) / 2) * STEP_X) - base);
    let n = 0;
    const put = (i: number, j: number, color: Color) => {
      this.spots[n] = (i - (COLS - 1) / 2) * STEP_X;
      this.spots[n + 1] = heights[j * COLS + i]!;
      this.spots[n + 2] = -((from + j) * STEP_D - d);
      this.tints[n] = color.r;
      this.tints[n + 1] = color.g;
      this.tints[n + 2] = color.b;
      n += 3;
    };
    for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < COLS - 1; i++) {
      // Dos triángulos por casilla, cada uno con su tono, para que no parezca un tablero.
      const [color, other] = [0, 1].map((k) => (((Math.sin(i * 12.99 + (from + j) * 78.23 + k * 37.7) * 43758.5) % 1) + 1) % 1 < 0.4 ? two : one) as [Color, Color];
      put(i, j, color); put(i + 1, j, color); put(i, j + 1, color);
      put(i + 1, j, other); put(i + 1, j + 1, other); put(i, j + 1, other);
    }
    this.snow.geometry.getAttribute('position').needsUpdate = true;
    this.snow.geometry.getAttribute('color').needsUpdate = true;
    return base;
  }

  begin() {
    for (const batch of this.all) batch.begin();
  }
  flush() {
    for (const batch of this.all) batch.flush();
  }
}
