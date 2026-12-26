import { MeshLambertMaterial } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { BugKind, TowerKind } from './levels';

export const HOURS: readonly Mood[] = [
  { sky: '#9be4f2', above: '#ffffff', below: '#ffd9a0', sun: '#fff1d6', ambient: 1.9, power: 2.5 },
  { sky: '#ffb98a', above: '#ffe3cc', below: '#e8967a', sun: '#ffc48a', ambient: 1.7, power: 2.5 },
  { sky: '#223a78', above: '#b9b8ff', below: '#8a6a9a', sun: '#dcd8ff', ambient: 1.55, power: 1.5 },
];
export const SANDS = [
  { a: '#ffdc96', b: '#f9c873', road: '#d9a052', sea: '#23bccb' },
  { a: '#ffcb8c', b: '#fbbf7a', road: '#c98a4c', sea: '#1c93b0' },
  { a: '#f2d49c', b: '#e6c488', road: '#a87c4e', sea: '#2a6fb8' },
] as const;
const CREAM = '#fff6dc';
const RED = '#e8452f';
const YELLOW = '#ffcf33';
const DARK = '#33231c';

const eyes = (y: number, z: number, gap: number, size: number): Part[] => [-1, 1].flatMap((s) => [ball(size, '#ffffff', [s * gap, y, z]), ball(size * 0.55, '#1c1a20', [s * gap, y + size * 0.1, z + size * 0.62])]);

/** Los bichos miran hacia +z. Lo que va en blanco se tiñe al dibujarlo. */
function crab(shell: string, dark: string, claws = true): Part[] {
  return [
    ball([0.3, 0.19, 0.24], shell, [0, 0.22, 0]),
    ball([0.26, 0.09, 0.2], CREAM, [0, 0.13, 0.04]),
    ...[-1, 1].flatMap((s) => [
      tube(0.022, 0.022, 0.16, dark, [s * 0.1, 0.42, 0.12]),
      tube(0.045, 0.045, 0.2, dark, [s * 0.33, 0.24, 0.16], [0.4, 0, s * 1.1]),
      ...(claws ? [
        ball([0.12, 0.11, 0.13], shell, [s * 0.43, 0.32, 0.26]),
        cone(0.055, 0.17, shell, [s * 0.38, 0.4, 0.36], [1, 0, s * 0.35], 6),
        cone(0.055, 0.17, shell, [s * 0.48, 0.4, 0.36], [1, 0, -s * 0.35], 6),
      ] : []),
    ]),
    ...eyes(0.51, 0.12, 0.1, 0.07),
    box([0.12, 0.02, 0.02], dark, [0, 0.2, 0.24]),
  ];
}
const BODIES: Record<BugKind, () => Part[]> = {
  c: () => crab('#f0452e', '#a82318'),
  r: () => [...crab('#ff9d1f', '#b85a08'), box([0.5, 0.06, 0.07], '#2f6fd0', [0, 0.35, 0.14])],
  e: () => [
    ...crab('#d98a5a', '#8a4a2a'),
    ball([0.3, 0.3, 0.32], '#a98bd8', [0, 0.42, -0.14]), ball([0.22, 0.22, 0.22], '#c5abf0', [0.06, 0.64, -0.16]), ball([0.14, 0.15, 0.14], '#a98bd8', [0.1, 0.82, -0.16]), cone(0.08, 0.18, '#c5abf0', [0.12, 0.98, -0.16]),
  ],
  g: () => [
    ball([0.17, 0.16, 0.32], '#ffffff', [0, 0, 0]), ball(0.14, '#ffffff', [0, 0.12, 0.28]), cone(0.06, 0.2, '#ff9a1f', [0, 0.1, 0.47], [Math.PI / 2, 0, 0], 6),
    box([0.2, 0.04, 0.24], '#5c6675', [0, 0.02, -0.36]), ...eyes(0.17, 0.35, 0.075, 0.045), box([0.24, 0.03, 0.05], '#33231c', [0, 0.24, 0.34], [0.2, 0, 0]),
  ],
  l: () => [
    tube(0.27, 0.27, 0.56, '#d8dde6', [0, 0.36, 0], [0, 0, 0], 14), tube(0.275, 0.275, 0.3, '#2f7de0', [0, 0.36, 0], [0, 0, 0], 14), tube(0.29, 0.29, 0.05, '#f2f5fa', [0, 0.65, 0], [0, 0, 0], 14),
    ball([0.13, 0.08, 0.02], '#ffcf33', [0, 0.32, 0.275]), ...eyes(0.72, 0.13, 0.1, 0.07), ...[-1, 1].map((s) => ball([0.1, 0.09, 0.11], '#ff9d1f', [s * 0.36, 0.26, 0.16])),
  ],
  p: () => [
    ball([0.29, 0.33, 0.28], '#e05aa8', [0, 0.47, 0]), ball([0.24, 0.12, 0.23], '#f07fc0', [0, 0.27, 0.02]), ...eyes(0.5, 0.24, 0.11, 0.085),
    ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.075, 0.07, 0.2], '#c9408e', [Math.sin(i * 1.05) * 0.27, 0.09, Math.cos(i * 1.05) * 0.27], [0, i * 1.05, 0])),
    box([0.22, 0.09, 0.1], '#ffffff', [0, 0.8, 0]), box([0.08, 0.06, 0.02], RED, [0, 0.8, 0.055]),
  ],
  k: () => [
    ...crab('#c2263a', '#6a1020', false),
    ...[-1, 1].flatMap((s) => [ball([0.17, 0.16, 0.15], '#e23a4c', [s * 0.49, 0.36, 0.24]), cone(0.085, 0.3, '#e23a4c', [s * 0.4, 0.54, 0.3], [0.35, 0, s * 0.2], 7), cone(0.085, 0.3, '#e23a4c', [s * 0.58, 0.54, 0.3], [0.35, 0, -s * 0.25], 7)]),
    tube(0.17, 0.15, 0.1, '#ffc52e', [0, 0.42, -0.06]), ...[0, 1, 2, 3, 4].map((i) => cone(0.05, 0.14, '#ffc52e', [Math.sin(i * 1.257) * 0.14, 0.53, Math.cos(i * 1.257) * 0.14 - 0.06], [0, 0, 0], 4)), ball(0.045, '#3ad0ff', [0, 0.44, 0.1]),
  ],
};
const leg = (color: string) => fuse([tube(0.03, 0.022, 0.24, color, [0, -0.06, 0], [0, 0, 0], 5)]);

/** Torretas de arena con un juguete encima. La base crece con el nivel. */
const mound = (level: number) => {
  const h = [0.24, 0.42, 0.6][level - 1]!;
  return fuse([
    tube(0.36, 0.44, h, '#f3c677', [0, h / 2, 0], [0, 0, 0], 14), tube(0.4, 0.4, 0.07, '#e0aa58', [0, h, 0], [0, 0, 0], 14),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box([0.13, 0.11, 0.11], '#f3c677', [Math.sin(i * 0.785) * 0.36, h + 0.08, Math.cos(i * 0.785) * 0.36], [0, i * 0.785, 0])),
    ...(level > 1 ? [0, 1, 2, 3].map((i) => ball([0.07, 0.08, 0.03], level === 3 ? '#ffcf33' : '#ff8fa3', [Math.sin(i * 1.57 + 0.4) * 0.4, h * 0.55, Math.cos(i * 1.57 + 0.4) * 0.4], [0, i * 1.57 + 0.4, 0])) : []),
  ]);
};
export const moundTop = (level: number) => [0.28, 0.46, 0.64][level - 1]!;

/** Juguetes: apuntan hacia +z. */
const TOYS: Record<TowerKind, () => Part[]> = {
  pistol: () => [
    box([0.17, 0.2, 0.5], '#35c25c', [0, 0.26, 0]), box([0.13, 0.28, 0.14], YELLOW, [0, 0.1, -0.15], [0.25, 0, 0]), tube(0.055, 0.07, 0.24, YELLOW, [0, 0.29, 0.34], [Math.PI / 2, 0, 0]),
    ball([0.15, 0.14, 0.18], '#4fd4ee', [0, 0.44, -0.06]), tube(0.05, 0.05, 0.06, RED, [0, 0.59, -0.06]), box([0.19, 0.05, 0.3], '#1f8f42', [0, 0.2, 0.05]),
  ],
  bucket: () => [
    tube(0.29, 0.21, 0.4, RED, [0, 0.22, 0], [0, 0, 0], 16), tube(0.31, 0.31, 0.05, '#ff7a5c', [0, 0.42, 0], [0, 0, 0], 16), tube(0.265, 0.265, 0.02, '#4fd4ee', [0, 0.445, 0], [0, 0, 0], 16),
    ...[0, 1, 2, 3, 4].map((i) => ball([0.055, 0.055, 0.02], YELLOW, [Math.sin(i * 1.257) * 0.262, 0.24, Math.cos(i * 1.257) * 0.262], [0, i * 1.257, 0])),
  ],
  fan: () => [tube(0.03, 0.035, 0.62, '#ffffff', [0, 0.31, 0])],
  jelly: () => [
    ball([0.3, 0.26, 0.3], '#b06cf5', [0, 0.52, 0]), ball([0.31, 0.07, 0.31], '#d9b0ff', [0, 0.42, 0]), ...eyes(0.55, 0.26, 0.1, 0.07),
    ...[0, 1, 2, 3, 4, 5].map((i) => tube(0.03, 0.015, 0.34, '#d9b0ff', [Math.sin(i * 1.05) * 0.17, 0.22, Math.cos(i * 1.05) * 0.17], [0, 0, Math.sin(i) * 0.2], 6)),
  ],
  catapult: () => [
    ...[-1, 1].flatMap((s) => [box([0.08, 0.1, 0.62], '#9a6236', [s * 0.2, 0.07, 0]), box([0.07, 0.38, 0.08], '#b5774a', [s * 0.2, 0.24, 0.05]), ...[-0.22, 0.22].map((z) => tube(0.09, 0.09, 0.05, '#6a3f22', [s * 0.27, 0.08, z], [0, 0, Math.PI / 2]))]),
    tube(0.03, 0.03, 0.46, '#6a3f22', [0, 0.38, 0.05], [0, 0, Math.PI / 2]),
  ],
  parasol: () => [
    tube(0.03, 0.03, 0.86, '#ffffff', [0, 0.43, 0]),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(0.24, 0.24, i % 2 ? '#ffffff' : '#ff5c8a', [Math.sin(i * 0.785) * 0.27, 0.8, Math.cos(i * 0.785) * 0.27], [Math.cos(i * 0.785) * 0.3, 0, -Math.sin(i * 0.785) * 0.3], 5)),
    cone(0.36, 0.2, '#ff5c8a', [0, 0.93, 0], [0, 0, 0], 8), ball(0.045, YELLOW, [0, 1.05, 0]),
  ],
};

interface CastleSkin { wall: string; trim: string; roof: string; flag: string }
const CASTLES: Record<string, CastleSkin> = {
  arena: { wall: '#f0bf6c', trim: '#dba351', roof: '#e8452f', flag: '#e8452f' },
  pirata: { wall: '#9a6a42', trim: '#6e4526', roof: '#2c2f3a', flag: '#1c1d24' },
  piedra: { wall: '#b4b9c4', trim: '#868d9c', roof: '#2f6fd0', flag: '#e8452f' },
  coral: { wall: '#ff9aac', trim: '#e8627c', roof: '#1fb5c4', flag: '#fff3b0' },
  chuche: { wall: '#ffd1ea', trim: '#ff8fc4', roof: '#9a56d8', flag: '#4fd4ee' },
  hielo: { wall: '#c9ecff', trim: '#8fc8f0', roof: '#4a7fe0', flag: '#ffffff' },
  volcan: { wall: '#57383f', trim: '#ff6a1f', roof: '#2c1a20', flag: '#ffb01f' },
  oro: { wall: '#ffcb3f', trim: '#e09a16', roof: '#c2263a', flag: '#c2263a' },
};
export function castle(skin: string) {
  const { wall, trim, roof } = CASTLES[skin] ?? CASTLES.arena!;
  const teeth = (r: number, y: number, x: number, z: number, n: number) => Array.from({ length: n }, (_, i) => box([0.13, 0.14, 0.13], wall, [x + Math.sin((i / n) * 6.283) * r, y, z + Math.cos((i / n) * 6.283) * r], [0, (i / n) * 6.283, 0]));
  const turret = (x: number, z: number, h: number, r: number, top: boolean): Part[] => [
    tube(r, r * 1.12, h, wall, [x, h / 2, z], [0, 0, 0], 14), tube(r * 1.16, r * 1.16, 0.09, trim, [x, h, z], [0, 0, 0], 14),
    ...(top ? [cone(r * 1.22, r * 2.1, roof, [x, h + r * 1.05 + 0.04, z], [0, 0, 0], 14)] : teeth(r, h + 0.1, x, z, 7)),
    box([0.1, 0.17, 0.04], DARK, [x, h * 0.66, z + r * 1.02]),
  ];
  return fuse([
    tube(1.05, 1.2, 0.16, trim, [0, 0.06, 0], [0, 0, 0], 20),
    ...turret(0, -0.12, 1.5, 0.36, true),
    ...[[-0.62, 0.42], [0.62, 0.42], [-0.62, -0.62], [0.62, -0.62]].flatMap(([x, z]) => turret(x!, z!, 0.84, 0.23, false)),
    box([1.2, 0.5, 0.16], wall, [0, 0.32, 0.46]), ...[-0.42, -0.14, 0.14, 0.42].map((x) => box([0.14, 0.12, 0.17], wall, [x, 0.62, 0.46])),
    ...[-0.62, 0.62].map((x) => box([0.16, 0.5, 1.1], wall, [x, 0.32, -0.1])),
    box([0.34, 0.36, 0.05], DARK, [0, 0.27, 0.54]), tube(0.17, 0.17, 0.05, DARK, [0, 0.44, 0.54], [Math.PI / 2, 0, 0]),
  ]);
}
export const flagColor = (skin: string) => (CASTLES[skin] ?? CASTLES.arena!).flag;

function palm() {
  const bend = (i: number) => 0.02 * i * i;
  return fuse([
    ...[0, 1, 2, 3, 4, 5].map((i) => tube(0.08 - i * 0.005, 0.1 - i * 0.005, 0.36, i % 2 ? '#a8713f' : '#93602f', [bend(i), 0.17 + i * 0.33, 0], [0, 0, -0.04 * i], 7)),
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
      const a = i * 0.9;
      return [box([0.62, 0.04, 0.2], i % 2 ? '#3aa84a' : '#2f9340', [0.5 + Math.cos(a) * 0.32, 2.12, Math.sin(a) * 0.32], [0, -a, 0.12]), box([0.5, 0.04, 0.16], '#55c25c', [0.5 + Math.cos(a) * 0.82, 1.98, Math.sin(a) * 0.82], [0, -a, -0.5])];
    }),
    ball(0.1, '#6a3f22', [0.42, 1.96, 0.12]), ball(0.1, '#6a3f22', [0.6, 1.96, -0.1]),
  ]);
}

const water = (opacity: number) => new MeshLambertMaterial({ vertexColors: true, transparent: opacity < 1, opacity });

/** La playa entera y sus moldes. */
export class Shore extends World {
  readonly bugs = {} as Record<BugKind, Batch>;
  readonly toys = {} as Record<TowerKind, Batch>;
  readonly mounds: Batch[];
  readonly bits: Record<'tile' | 'road' | 'leg' | 'wing' | 'vane' | 'arm' | 'ball' | 'drop' | 'ring' | 'ice' | 'foam' | 'sea' | 'print' | 'flag' | 'pole' | 'bar' | 'sand' | 'zap' | 'spot', Batch>;
  readonly props: Record<'palm' | 'rock' | 'star' | 'shell' | 'towel' | 'float' | 'boat', Batch>;
  private readonly all: Batch[];

  constructor(hour: number, skin: string) {
    super({ mood: HOURS[hour]!, near: 24, far: 60, sun: [-7, 14, 6], shadow: 12 });
    const s = this.scene;
    for (const kind of Object.keys(BODIES) as BugKind[]) this.bugs[kind] = new Batch(s, fuse(BODIES[kind]()), 60);
    for (const kind of Object.keys(TOYS) as TowerKind[]) this.toys[kind] = new Batch(s, fuse(TOYS[kind]()), 60);
    this.mounds = [1, 2, 3].map((level) => new Batch(s, mound(level), 60));
    const { sea } = SANDS[hour]!;
    this.bits = {
      sand: new Batch(s, fuse([box([1, 0.4, 1], '#ffffff', [0, -0.2, 0])]), 4),
      tile: new Batch(s, fuse([box([0.98, 0.3, 0.98], '#ffffff', [0, -0.05, 0])]), 90),
      road: new Batch(s, fuse([box([1, 0.1, 1], '#ffffff', [0, -0.04, 0])]), 90),
      print: new Batch(s, fuse([ball([0.045, 0.012, 0.07], '#ffffff', [0, 0.012, 0], [0, 0, 0], 6)]), 180, { shadow: false }),
      leg: new Batch(s, leg('#ffffff'), 480, { shadow: false }),
      wing: new Batch(s, fuse([box([0.5, 0.035, 0.2], '#e6ebf2', [0.25, 0, 0]), box([0.2, 0.034, 0.16], '#33231c', [0.55, 0, -0.02])]), 60),
      vane: new Batch(s, fuse([0, 1, 2, 3].map((i) => {
        const a = i * Math.PI / 2;
        return box([0.2, 0.36, 0.035], [RED, YELLOW, '#1fb5c4', '#ffffff'][i]!, [Math.sin(a + 0.32) * 0.2, Math.cos(a + 0.32) * 0.2, 0], [0, 0.25, -a]);
      }).concat(ball(0.05, DARK, [0, 0, 0.03]))), 60),
      arm: new Batch(s, fuse([box([0.06, 0.06, 0.62], '#d99a5c', [0, 0, -0.2]), tube(0.13, 0.08, 0.1, '#6a3f22', [0, 0.05, -0.5])]), 60),
      ball: new Batch(s, fuse([ball(0.15, '#ffffff'), ...[0, 1, 2].map((i) => box([0.31, 0.31, 0.06], i % 2 ? YELLOW : RED, [0, 0, 0], [0, i * 1.05, 0.785]))]), 60),
      drop: new Batch(s, fuse([ball(0.09, '#5fdcf2', [0, 0, 0], [0, 0, 0], 8)]), 120, { material: bright(), shadow: false }),
      ring: new Batch(s, fuse([tube(1, 1, 0.02, '#ffffff', [0, 0, 0], [0, 0, 0], 40)]), 6, { material: bright(0.28), shadow: false }),
      spot: new Batch(s, fuse([-1, 1].flatMap((k) => [box([1.02, 0.05, 0.07], '#ffffff', [0, 0, k * 0.48]), box([0.07, 0.05, 1.02], '#ffffff', [k * 0.48, 0, 0])])), 2, { material: bright(), shadow: false }),
      ice: new Batch(s, fuse([rock([0.42, 0.4, 0.42], '#c9f2ff', [0, 0.3, 0])]), 60, { material: bright(0.5), shadow: false }),
      sea: new Batch(s, fuse([box([1, 0.1, 1], sea)]), 3, { material: water(0.88), shadow: false }),
      foam: new Batch(s, fuse([ball([0.6, 0.05, 0.16], '#ffffff', [0, 0, 0], [0, 0, 0], 8)]), 120, { material: bright(0.85), shadow: false }),
      flag: new Batch(s, fuse([box([0.36, 0.2, 0.02], '#ffffff', [0.18, 0, 0])]), 24),
      pole: new Batch(s, fuse([tube(0.018, 0.018, 0.5, '#ffffff', [0, 0.25, 0], [0, 0, 0], 6)]), 24),
      bar: new Batch(s, fuse([box([1, 0.09, 0.02], '#ffffff', [0.5, 0, 0])]), 120, { material: bright(), shadow: false }),
      zap: new Batch(s, fuse([box([0.06, 0.06, 1], '#f4e0ff', [0, 0, 0.5])]), 90, { material: bright(), shadow: false }),
    };
    this.props = {
      palm: new Batch(s, palm(), 40),
      rock: new Batch(s, fuse([rock([0.4, 0.34, 0.36], '#9a8f88', [-0.06, 0.24, 0]), rock([0.24, 0.2, 0.22], '#b3a79e', [0.24, 0.18, 0.16]), ball([0.09, 0.03, 0.09], '#5fae5a', [-0.1, 0.55, 0])]), 40),
      star: new Batch(s, fuse([0, 1, 2, 3, 4].map((i) => ball([0.06, 0.035, 0.15], '#ff8a5c', [Math.sin(i * 1.257) * 0.1, 0.03, Math.cos(i * 1.257) * 0.1], [0, i * 1.257, 0], 7))), 30),
      shell: new Batch(s, fuse([ball([0.12, 0.07, 0.1], '#fff0f0', [0, 0.04, 0], [0, 0, 0], 8), ball([0.05, 0.05, 0.05], '#ffb0b8', [0, 0.05, -0.1], [0, 0, 0], 6)]), 30),
      towel: new Batch(s, fuse([box([0.8, 0.03, 1.5], '#ffffff', [0, 0.02, 0]), ...[-0.5, 0, 0.5].map((z) => box([0.81, 0.032, 0.18], RED, [0, 0.022, z])), tube(0.03, 0.03, 1.5, '#ffffff', [0.7, 0.75, 0]), cone(0.85, 0.42, YELLOW, [0.7, 1.45, 0], [0, 0, 0], 10)]), 12),
      float: new Batch(s, fuse([0, 1, 2, 3, 4, 5, 6, 7].map((i) => ball([0.14, 0.12, 0.19], i % 2 ? '#ffffff' : RED, [Math.sin(i * 0.785) * 0.3, 0.05, Math.cos(i * 0.785) * 0.3], [0, i * 0.785 + 1.57, 0], 8))), 6),
      boat: new Batch(s, fuse([ball([0.42, 0.26, 0.95], '#ffffff', [0, 0.1, 0]), box([0.6, 0.06, 1.3], '#b5774a', [0, 0.3, 0]), tube(0.03, 0.03, 1.7, '#8a5a36', [0, 1.1, 0]), cone(0.62, 1.4, RED, [0, 1.2, -0.3], [0, 0, 0], 3)]), 3),
    };
    this.all = [...Object.values(this.bugs), ...Object.values(this.toys), ...this.mounds, ...Object.values(this.bits), ...Object.values(this.props)];
    this.keep = model(castle(skin));
    this.keep.name = 'castillo';
    s.add(this.keep);
  }
  readonly keep;

  begin() {
    for (const batch of this.all) batch.begin();
  }
  flush() {
    for (const batch of this.all) batch.flush();
  }
}
