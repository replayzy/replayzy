import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { FIELD, moverAt, PORTAL } from './sim';
import { planetOf } from './levels';
import type { Hole } from './levels';

/** Del campo (100×60) al mundo. */
export const M = 0.2;
export const wx = (x: number) => (x - FIELD.width / 2) * M;
export const wz = (y: number) => (y - FIELD.height / 2) * M;

const LOOKS: { mood: Mood; land: string; land2: string; turf: string; turf2: string; wall: string; cap: string; rim: string; dust: string }[] = [
  { mood: { sky: '#e88a5c', above: '#ffe6d0', below: '#a8503a', sun: '#ffe2b8', ambient: 1.8, power: 2.4 }, land: '#c9593c', land2: '#a8452f', turf: '#e8805a', turf2: '#de7450', wall: '#2f9c8f', cap: '#5fd0be', rim: '#f8ecd0', dust: '#f4c49a' },
  { mood: { sky: '#1f2f6a', above: '#dcecff', below: '#5a6ac0', sun: '#eef6ff', ambient: 1.9, power: 2 }, land: '#8fb4e8', land2: '#6f94d4', turf: '#dff0ff', turf2: '#cfe6fb', wall: '#5b4fc9', cap: '#8f86f0', rim: '#ffffff', dust: '#ffffff' },
  { mood: { sky: '#5a2f8a', above: '#ffe6ff', below: '#4a8a5a', sun: '#ffe9c0', ambient: 1.9, power: 2.2 }, land: '#3f8f6a', land2: '#2f7558', turf: '#8fd66a', turf2: '#82ca5e', wall: '#c23f8a', cap: '#ff7ac0', rim: '#ffe9a0', dust: '#f0d890' },
];

const MARTIAN: Part[] = [
  ball([0.3, 0.42, 0.28], '#9ad06b', [0, 0.42, 0]), ball(0.17, '#ffffff', [0, 0.55, 0.2]), ball(0.085, '#1c2b33', [0, 0.55, 0.34]), box([0.16, 0.04, 0.04], '#1c2b33', [0, 0.27, 0.26]),
  ...[-1, 1].flatMap((s) => [tube(0.02, 0.02, 0.26, '#6fa548', [s * 0.13, 0.9, 0], [0, 0, -s * 0.3], 5), ball(0.07, '#ff6b5a', [s * 0.17, 1.04, 0]), ball([0.08, 0.17, 0.08], '#86bd55', [s * 0.31, 0.42, 0.04], [0, 0, s * 0.7]), ball([0.1, 0.07, 0.14], '#6fa548', [s * 0.13, 0.05, 0.06])]),
];
const DECOR: Part[][][] = [
  [
    [rock([0.9, 0.7, 0.8], '#b5482f', [0, 0.3, 0]), rock([0.5, 0.5, 0.5], '#cf6444', [0.6, 0.2, 0.3])],
    [ball([0.9, 0.8, 0.9], '#bfe8f0', [0, 0, 0]), tube(0.95, 1, 0.2, '#f8ecd0', [0, 0.05, 0], [0, 0, 0], 16), box([0.4, 0.5, 0.4], '#f8ecd0', [0.9, 0.2, 0]), tube(0.03, 0.03, 0.8, '#1c2b33', [0, 1.1, 0]), ball(0.09, '#ff6b5a', [0, 1.5, 0])],
    [tube(0.05, 0.07, 1.4, '#c9d3d6', [0, 0.7, 0]), ball([0.6, 0.16, 0.6], '#f8ecd0', [0, 1.5, 0], [0.6, 0, 0.3]), ball(0.1, '#ffcf33', [0.1, 1.72, 0.14])],
  ],
  [
    [cone(0.4, 1.7, '#bfe0ff', [0, 0.8, 0], [0, 0, 0.1], 5), cone(0.28, 1.1, '#8fc0ff', [0.5, 0.5, 0.2], [0, 0, -0.25], 5), cone(0.2, 0.8, '#e4f3ff', [-0.4, 0.35, 0.1], [0, 0, 0.3], 5)],
    [ball([0.9, 0.7, 0.9], '#ffffff', [0, 0, 0]), box([0.5, 0.5, 0.7], '#e4f0ff', [0, 0.2, 0.7]), box([0.3, 0.36, 0.05], '#34427a', [0, 0.18, 1.06])],
    [rock([0.8, 0.5, 0.7], '#a9c8f4', [0, 0.2, 0]), rock([0.4, 0.4, 0.4], '#ffffff', [0.4, 0.5, 0])],
  ],
  [
    [tube(0.13, 0.2, 1.1, '#f0e4c8', [0, 0.55, 0], [0, 0, 0.06]), ball([0.75, 0.42, 0.75], '#ff6bb0', [-0.03, 1.15, 0]), ball(0.13, '#ffffff', [0.3, 1.46, 0.3]), ball(0.1, '#ffffff', [-0.35, 1.45, 0.2]), ball(0.1, '#ffffff', [0, 1.55, -0.2])],
    [...[0, 1, 2, 3, 4].map((i) => cone(0.16, 1.1, i % 2 ? '#4fc47a' : '#36a864', [Math.cos(i * 1.257) * 0.25, 0.45, Math.sin(i * 1.257) * 0.25], [Math.sin(i * 1.257) * 0.6, 0, -Math.cos(i * 1.257) * 0.6], 4)), ball(0.2, '#ffcf33', [0, 0.5, 0])],
    [tube(0.09, 0.14, 1.5, '#5a3a8a', [0, 0.75, 0]), ball(0.36, '#a56bff', [0, 1.6, 0]), ball(0.24, '#c79bff', [0.4, 1.25, 0.1]), ball(0.2, '#ffcf33', [-0.32, 1.2, 0.1])],
  ],
];

const BALLS: Record<string, Part[]> = {
  clasica: [ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 16), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.16, '#d3dde0', [Math.cos(i * 1.047) * 0.92, Math.sin(i * 2) * 0.3, Math.sin(i * 1.047) * 0.92], [0, 0, 0], 6))],
  coral: [ball(1, '#ff6b5a', [0, 0, 0], [0, 0, 0], 16), tube(1.01, 1.01, 0.3, '#ffd1b0', [0, 0, 0], [0.4, 0, 0], 18)],
  playa: [ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 16), ball([1.03, 1.03, 0.4], '#ffcf33', [0, 0, 0], [0, 0, 0], 16), ball([0.4, 1.03, 1.03], '#2f7de0', [0, 0, 0], [0, 0, 0], 16)],
  sandia: [ball(1, '#3fae4a', [0, 0, 0], [0, 0, 0], 16), ball([1.02, 1.02, 0.25], '#1f7a34', [0, 0, 0], [0, 0, 0], 16), ball([0.25, 1.02, 1.02], '#1f7a34', [0, 0, 0], [0, 0, 0], 16), ball([0.6, 0.6, 0.6], '#ff5a6e', [0, 0.46, 0], [0, 0, 0], 12)],
  ojo: [ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 16), ball([0.55, 0.3, 0.55], '#7a4cf0', [0, 0.8, 0], [0, 0, 0], 12), ball([0.28, 0.2, 0.28], '#1c1230', [0, 0.96, 0], [0, 0, 0], 10)],
  disco: [rock(1.05, '#c9d3e6'), rock(1.04, '#ff7ac8', [0, 0, 0], [0.5, 0.5, 0]), rock(1.03, '#6fd8ff', [0, 0, 0], [1, 0.2, 0.7])],
  saturno: [ball(0.88, '#e8b13c', [0, 0, 0], [0, 0, 0], 16), tube(1.5, 1.5, 0.08, '#fff0b8', [0, 0, 0], [0.35, 0, 0.2], 22)],
  sol: [ball(0.86, '#ff9a1f', [0, 0, 0], [0, 0, 0], 14), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(0.22, 0.5, '#ffe45c', [Math.cos(i * 0.785) * 1, 0, Math.sin(i * 0.785) * 1], [0, -i * 0.785, -1.57], 5)), cone(0.22, 0.5, '#ffe45c', [0, 1, 0], [0, 0, 0], 5)],
};

type Bit = 'land' | 'field' | 'stripe' | 'rim' | 'wall' | 'cap' | 'disc' | 'soft' | 'mill' | 'hub' | 'arrow' | 'gem' | 'flag' | 'pole' | 'martian' | 'dot' | 'rock';
/** Un hoyo en 3D: isla, muros, trampas y público. */
export class Links extends World {
  readonly bits: Record<Bit, Batch>;
  private readonly decor: Batch[];
  private readonly hole: Hole;
  private readonly look: (typeof LOOKS)[number];

  constructor(hole: Hole) {
    const look = LOOKS[planetOf(hole)]!;
    super({ mood: look.mood, near: 34, far: 70, sun: [-7, 15, 5], shadow: 14 });
    this.hole = hole;
    this.look = look;
    const make = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const flat = { shadow: false };
    const disc = tube(1, 1, 1, '#ffffff', [0, 0, 0], [0, 0, 0], 32);
    this.bits = {
      land: make([box([1, 1, 1], '#ffffff')], 2), field: make([box([1, 1, 1], '#ffffff')], 1), stripe: make([box([1, 1, 1], '#ffffff')], 12),
      rim: make([box([1, 1, 1], '#ffffff')], 60), wall: make([box([1, 1, 1], '#ffffff')], 24), cap: make([box([1, 1, 1], '#ffffff')], 24),
      disc: make([disc], 60, flat), soft: make([disc.clone()], 40, { material: bright(0.35), shadow: false }),
      mill: make([box([2, 0.5, 0.3], '#ffcf33', [0, 0.3, 0]), box([0.3, 0.5, 2], '#ffcf33', [0, 0.3, 0]), ...[0.72].flatMap((k) => [box([0.3, 0.52, 0.32], '#e8452f', [k, 0.3, 0]), box([0.3, 0.52, 0.32], '#e8452f', [-k, 0.3, 0]), box([0.32, 0.52, 0.3], '#e8452f', [0, 0.3, k]), box([0.32, 0.52, 0.3], '#e8452f', [0, 0.3, -k])])], 4),
      hub: make([tube(0.4, 0.5, 0.7, '#f8ecd0', [0, 0.35, 0]), ball(0.3, '#e8452f', [0, 0.75, 0])], 4),
      arrow: make([box([0.5, 0.03, 0.14], '#ffffff', [-0.12, 0, 0.15], [0, 0.7, 0]), box([0.5, 0.03, 0.14], '#ffffff', [-0.12, 0, -0.15], [0, -0.7, 0])], 40, { material: bright(), shadow: false }),
      gem: make([cone(0.22, 0.3, '#ffffff', [0, 0.15, 0], [0, 0, 0], 6), cone(0.22, 0.3, '#d8fff8', [0, -0.15, 0], [3.14, 0, 0], 6)], 3, { material: bright(), shadow: true }),
      pole: make([tube(0.04, 0.04, 2.2, '#ffffff', [0, 1.1, 0], [0, 0, 0], 6), ball(0.09, '#ffcf33', [0, 2.22, 0])], 1),
      flag: make([box([0.9, 0.55, 0.05], '#ffffff', [0.47, 0, 0])], 1),
      martian: make(MARTIAN, 8), dot: make([ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 8)], 60, { material: bright(0.8), shadow: false }),
      rock: make([rock(1, '#ffffff')], 60),
    };
    this.decor = DECOR[planetOf(hole)]!.map((parts) => make(parts, 14));
  }

  /** Todo menos la bola. `over` hace saltar al público. */
  paint(clock: number, time: number, gems: readonly { x: number; y: number }[], over: boolean) {
    const { bits, hole, look } = this;
    for (const batch of [...Object.values(bits), ...this.decor]) batch.begin();
    const [w, h] = [FIELD.width * M, FIELD.height * M];
    bits.land.put(0, -1, 0, { sx: 130, sz: 130, sy: 0.5, color: look.land });
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.4;
      const far = 15 + (i % 7) * 2.6;
      bits.disc.put(Math.cos(angle) * far, -0.74, Math.sin(angle) * far * 0.85, { s: 1 + (i % 4) * 0.8, sy: 0.02, color: look.land2 });
    }
    // El público y los adornos, alrededor.
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      const [x, z] = [Math.cos(angle) * (w / 2 + 2.6 + (i % 3) * 1.5), Math.sin(angle) * (h / 2 + 2.4 + (i % 4) * 1.3)];
      if (i % 5 === 1) bits.martian.put(x, -0.72 + Math.abs(Math.sin(time * (over ? 9 : 2) + i)) * (over ? 0.7 : 0.08), z, { ry: Math.atan2(-x, -z), s: 1.3 });
      else this.decor[i % 3]!.put(x, -0.74, z, { ry: i, s: 1 + (i % 4) * 0.2 });
    }
    // El campo, con agujeros de verdad donde hay vacío.
    bits.field.put(0, -0.3, 0, { sx: w, sy: 0.6, sz: h, color: look.turf });
    for (let i = 0; i < 5; i++) bits.stripe.put(-w / 2 + (i * 2 + 0.5) * (w / 10), 0.004, 0, { sx: w / 10, sy: 0.01, sz: h, color: look.turf2 });
    for (const side of [-1, 1]) {
      bits.rim.put(0, 0.02, side * (h / 2 + 0.2), { sx: w + 0.8, sy: 0.7, sz: 0.4, color: look.rim });
      bits.rim.put(side * (w / 2 + 0.2), 0.02, 0, { sx: 0.4, sy: 0.7, sz: h, color: look.rim });
    }
    for (const [x, y, r] of hole.dust ?? []) {
      bits.disc.put(wx(x), 0.012, wz(y), { s: r * M, sy: 0.02, color: look.dust });
      for (let i = 0; i < 6; i++) bits.rock.put(wx(x) + Math.cos(i * 2.4) * r * M * 0.7, 0.03, wz(y) + Math.sin(i * 2.4) * r * M * 0.7, { s: 0.08 + (i % 3) * 0.03, sy: 0.5, color: look.rim });
    }
    for (const [x, y, r] of hole.craters ?? []) {
      [look.land2, '#7a2f2a', '#4d1a22', '#24101a'].forEach((color, i) => bits.disc.put(wx(x), 0.014 + i * 0.006, wz(y), { s: r * M * (1.06 - i * 0.24), sy: 0.02, color }));
      for (let i = 0; i < 9; i++) bits.rock.put(wx(x) + Math.cos(i * 0.698) * r * M * 1.08, 0.02, wz(y) + Math.sin(i * 0.698) * r * M * 1.08, { s: 0.14 + (i % 3) * 0.04, sy: 0.6, color: look.land });
      bits.soft.put(wx(x), 0.05, wz(y), { s: r * M * (1.9 - ((time * 0.5) % 1) * 0.9), sy: 0.01, color: '#3a1a2a' });
    }
    for (const [x, y, r] of hole.geysers ?? []) {
      bits.disc.put(wx(x), 0.016, wz(y), { s: r * M, sy: 0.03, color: '#2f9fc0' });
      bits.disc.put(wx(x), 0.03, wz(y), { s: r * M * 0.7, sy: 0.03, color: '#8fe8f4' });
      for (let i = 0; i < 3; i++) {
        const k = (time * 0.8 + i / 3) % 1;
        bits.soft.put(wx(x), 0.06, wz(y), { s: r * M * k * 1.9, sy: 0.01, color: '#d8fbff' });
        bits.dot.put(wx(x) + Math.sin(i * 2 + time) * 0.12, k * 2.2, wz(y), { s: 0.3 * (1 - k) + 0.05, color: '#e8fdff' });
      }
    }
    for (const [x, y, pw, ph] of hole.pits ?? []) {
      bits.wall.put(wx(x + pw / 2), 0.012, wz(y + ph / 2), { sx: pw * M + 0.12, sy: 0.02, sz: ph * M + 0.12, color: look.rim });
      bits.cap.put(wx(x + pw / 2), 0.02, wz(y + ph / 2), { sx: pw * M, sy: 0.02, sz: ph * M, color: '#120a24' });
      for (let i = 0; i < 6; i++) bits.dot.put(wx(x + ((i * 0.37 + 0.12) % 1) * pw), 0.035, wz(y + ((i * 0.61 + 0.2) % 1) * ph), { s: 0.035 + Math.sin(time * 3 + i) * 0.012, color: '#fff6c8' });
    }
    for (const [x, y, bw, bh, dx, dy] of hole.boosts ?? []) {
      bits.wall.put(wx(x + bw / 2), 0.014, wz(y + bh / 2), { sx: bw * M, sy: 0.02, sz: bh * M, color: '#ff8a1f' });
      for (let i = 0; i < 6; i++) {
        const k = ((i / 6 + time * 0.7) % 1) - 0.5;
        for (const side of [-0.25, 0.25]) bits.arrow.put(wx(x + bw / 2 + (dx ? k * bw * dx : side * bw)), 0.05, wz(y + bh / 2 + (dy ? k * bh * dy : side * bh)), { ry: Math.atan2(-dy, dx), color: '#fff0a0' });
      }
    }
    for (const [ax, ay, bx, by] of hole.portals ?? []) for (const [x, y, color] of [[ax, ay, '#3fd0ff'], [bx, by, '#ff9a3f']] as const) {
      bits.disc.put(wx(x), 0.02, wz(y), { s: PORTAL * M * 1.25, sy: 0.05, color: '#ffffff' });
      bits.disc.put(wx(x), 0.035, wz(y), { s: PORTAL * M, sy: 0.05, color });
      bits.disc.put(wx(x) + Math.cos(time * 5) * 0.1, 0.05, wz(y) + Math.sin(time * 5) * 0.1, { s: PORTAL * M * 0.55, sy: 0.05, color: '#1a1030' });
      bits.soft.put(wx(x), 0.25 + Math.sin(time * 3) * 0.12, wz(y), { s: PORTAL * M * 1.1, sy: 0.03, color });
    }
    const block = (x: number, y: number, bw: number, bh: number, wall: string, cap: string) => {
      bits.wall.put(wx(x + bw / 2), 0.27, wz(y + bh / 2), { sx: bw * M, sy: 0.54, sz: bh * M, color: wall });
      bits.cap.put(wx(x + bw / 2), 0.57, wz(y + bh / 2), { sx: bw * M + 0.08, sy: 0.1, sz: bh * M + 0.08, color: cap });
    };
    for (const [x, y, bw, bh] of hole.walls ?? []) block(x, y, bw, bh, look.wall, look.cap);
    for (const mover of hole.movers ?? []) {
      const { x, y } = moverAt(mover, clock);
      block(x, y, mover[2], mover[3], '#d9452f', '#ffcf33');
    }
    for (const [x, y, half, turns] of hole.mills ?? []) {
      bits.mill.put(wx(x), 0, wz(y), { ry: -clock * turns * Math.PI * 2, sx: half * M, sz: half * M });
      bits.hub.put(wx(x), 0, wz(y));
    }
    gems.forEach(({ x, y }, i) => bits.gem.put(wx(x), 0.42 + Math.sin(time * 3 + i) * 0.07, wz(y), { ry: time * 2, color: '#3fe8d4' }));
    const [cx, cz] = [wx(hole.cup[0]), wz(hole.cup[1])];
    bits.disc.put(cx, 0.018, cz, { s: 0.64, sy: 0.03, color: '#ffffff' });
    bits.disc.put(cx, 0.03, cz, { s: 0.52, sy: 0.03, color: '#0f0a18' });
    bits.pole.put(cx, 0, cz);
    bits.flag.put(cx, 1.88, cz, { ry: Math.sin(time * 3) * 0.3 + 0.2, color: '#ff4a5a' });
  }

  flush() {
    for (const batch of [...Object.values(this.bits), ...this.decor]) batch.flush();
  }
}

/** La bola elegida, que rueda de verdad. */
export class GolfBall {
  readonly group = new Group();
  private readonly mesh: Mesh;
  constructor(id: string) {
    this.mesh = model(fuse(BALLS[id] ?? BALLS.clasica!));
    this.mesh.scale.setScalar(0.32);
    this.group.add(this.mesh);
  }
  roll(dx: number, dz: number) {
    this.mesh.rotateOnWorldAxis(this.group.up.clone().set(dz, 0, -dx).normalize(), Math.hypot(dx, dz) / 0.32);
  }
}
