import { ExtrudeGeometry, Group, Mesh, MeshLambertMaterial, Path, Shape } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { COLS, ROWS } from './sim';

const W = '#ffffff';
const INK = '#2a1a4a';
const FACE: [number, number, number] = [Math.PI / 2, 0, 0];
export const MOODS: readonly Mood[] = [
  { sky: '#3a2a86', above: '#ece0ff', below: '#8a5ab8', sun: '#fff0d0', ambient: 1.95, power: 1.9 },
  { sky: '#8a3a6a', above: '#ffe8e0', below: '#c86a7a', sun: '#ffe4b8', ambient: 1.95, power: 1.9 },
  { sky: '#1e4a80', above: '#e0f4ff', below: '#4a8ab0', sun: '#fff8e0', ambient: 1.95, power: 1.9 },
  { sky: '#171440', above: '#dcdcff', below: '#5a5aa8', sun: '#f4f0ff', ambient: 1.95, power: 1.9 },
];
export const TEMPLES = [
  { name: 'Templo del alba', board: '#6a4ad0', stone: '#e8dcf8', trim: '#ffc82e' },
  { name: 'Templo del ocaso', board: '#d84a5a', stone: '#ffe0c8', trim: '#ffc82e' },
  { name: 'Templo del agua', board: '#1f8ac0', stone: '#dcf0f8', trim: '#ffe08a' },
  { name: 'Templo de la Luna', board: '#4a50a8', stone: '#c8cce8', trim: '#e8ecff' },
] as const;

const smile = (color: string, y = 0, z = 0.2): Part[] => [...[-1, 1].flatMap((k) => [ball([0.045, 0.06, 0.03], color, [k * 0.13, 0.05 + y, z]), ball([0.05, 0.03, 0.02], '#ff9a7a', [k * 0.21, -0.05 + y, z - 0.01])]), ...[-2, -1, 0, 1, 2].map((i) => ball([0.03, 0.022, 0.022], color, [i * 0.035, -0.09 + y + Math.abs(i) * 0.012, z]))];
const disc = (rim: string, face: string, extra: Part[] = []): Part[] => [tube(0.46, 0.46, 0.26, rim, [0, 0, 0], FACE, 30), tube(0.31, 0.31, 0.34, face, [0, 0, 0], FACE, 26), ...extra];
const rays = (n: number, color: string, r = 0.38): Part[] => Array.from({ length: n }, (_, i) => cone(0.055, 0.13, color, [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r, 0.11], [0, 0, (i / n) * 6.283 - Math.PI / 2], 4));
export const TOKENS: Record<string, () => Part[]> = {
  sol: () => disc('#e8743a', '#ffd84a', [...rays(12, '#ffd84a'), ...smile('#7a3a1a')]),
  girasol: () => disc('#6ab84a', '#7a4a24', [...Array.from({ length: 12 }, (_, i) => ball([0.1, 0.065, 0.05], '#ffd23f', [Math.cos(i * 0.5236) * 0.37, Math.sin(i * 0.5236) * 0.37, 0.12], [0, 0, i * 0.5236])), ...smile('#ffe8a0')]),
  galleta: () => disc('#c88a4a', '#e0a866', [...[[-0.3, 0.25], [0.32, 0.2], [0.05, 0.36], [-0.34, -0.12], [0.3, -0.22], [-0.05, -0.36]].map(([x, y]) => ball(0.06, '#6a3a24', [x!, y!, 0.13])), ...smile('#6a3a24')]),
  leon: () => disc('#c8602a', '#ffc870', [...[-1, 1].map((k) => ball([0.1, 0.1, 0.06], '#ffb04a', [k * 0.24, 0.25, 0.14])), ball([0.05, 0.04, 0.03], '#7a3a24', [0, -0.02, 0.21]), ...smile('#5a2a1a')]),
  naranja: () => disc('#ff8a1e', '#ffb84a', [...Array.from({ length: 8 }, (_, i) => box([0.018, 0.26, 0.02], '#fff0c0', [Math.cos(i * 0.785) * 0.17, Math.sin(i * 0.785) * 0.17, 0.17], [0, 0, i * 0.785 - Math.PI / 2])), tube(0.36, 0.36, 0.28, '#fff0c0', [0, 0, 0], FACE, 26), ...smile('#a84a0a', 0, 0.2)]),
  cohete: () => disc('#ff6a4a', '#ffffff', [ball([0.25, 0.22, 0.06], '#2a3a6a', [0, 0.02, 0.16]), ...smile('#ffffff', 0.03, 0.225), ...[0, 1, 2].map((i) => ball(0.04, '#ffd23f', [Math.cos(i * 2.1 + 1.57) * 0.4, Math.sin(i * 2.1 + 1.57) * 0.4, 0.13]))]),
  volcan: () => disc('#4a2230', '#6a2a30', [...rays(9, '#ff6a2a', 0.36), ...[[-0.2, 0.2], [0.22, 0.16], [0.02, -0.25]].map(([x, y]) => box([0.16, 0.035, 0.03], '#ffa02e', [x!, y!, 0.18], [0, 0, x! * 3])), ...smile('#ffd84a')]),
  corona: () => disc('#e8404a', '#fff0a0', [...[-1, 0, 1].map((k) => cone(0.075, 0.2, '#ffc82e', [k * 0.13, 0.27, 0.17], [0, 0, -k * 0.2], 4)), box([0.38, 0.07, 0.05], '#ffc82e', [0, 0.18, 0.17]), ...smile('#a8402a', -0.05)]),
};
const moon = (): Part[] => disc('#5a6ac0', '#e4ecfa', [...[[-0.12, 0.2, 0.05], [0.2, 0.14, 0.035], [0.16, -0.19, 0.045]].map(([x, y, r]) => ball([r!, r!, 0.02], '#b8c4e4', [x!, y!, 0.17])), ...Array.from({ length: 10 }, (_, i) => ball(0.03, '#dfe8ff', [Math.cos(i * 0.6283) * 0.385, Math.sin(i * 0.6283) * 0.385, 0.13])), ...[-1, 1].map((k) => box([0.1, 0.022, 0.03], INK, [k * 0.12, 0.04, 0.18], [0, 0, k * 0.15])), ...[-2, -1, 0, 1, 2].map((i) => ball(0.02, INK, [i * 0.03, -0.09 + Math.abs(i) * 0.01, 0.18]))]);

/** Cabeza flotante de cada rival, con lo suyo puesto. */
const RIVALS: readonly { fur: string; extra: () => Part[] }[] = [
  { fur: '#5ac8e8', extra: () => [cone(0.5, 0.8, '#ff8ab0', [0, 1.1, -0.1], [0, 0, 0], 4), ...[-1, 1].map((k) => ball([0.5, 0.26, 0.1], '#ff8ab0', [k * 1.1, 0, -0.1], [0, 0, k * 0.5])), ball([0.2, 0.14, 0.1], '#e86a8a', [0, -0.38, 0.86])] },
  { fur: '#a8643a', extra: () => [...[-1, 1].flatMap((k) => [cone(0.18, 0.9, '#fff0d8', [k * 0.85, 0.95, 0], [0, 0, -k * 0.6], 8), ball([0.3, 0.16, 0.1], '#a8643a', [k * 1.05, 0.4, 0])]), ball([0.5, 0.34, 0.3], '#ffd8b8', [0, -0.38, 0.72]), ...[-1, 1].map((k) => ball([0.06, 0.08, 0.05], INK, [k * 0.18, -0.36, 1])), tube(0.2, 0.2, 0.05, '#ffc82e', [0, -0.62, 0.98], FACE, 14)] },
  { fur: '#ffb0d0', extra: () => [ball([0.62, 0.6, 0.55], '#8ad0ff', [1.05, 0.5, -0.4], [0, 0, 0], 16), ...[-1, 1].map((k) => ball([0.07, 0.1, 0.05], INK, [1.05 + k * 0.2, 0.55, 0.14])), ball([0.6, 0.28, 0.6], '#c8508a', [0, 0.78, 0]), ball([0.4, 0.2, 0.4], '#3a7ac8', [1.05, 0.98, -0.4]), ball([0.18, 0.06, 0.06], '#c8508a', [0, -0.4, 0.88])] },
  { fur: '#ff6a5a', extra: () => [-1, 1].flatMap((k) => [ball([0.34, 0.42, 0.25], '#ff6a5a', [k * 1.3, 0.55, 0.2], [0, 0, -k * 0.3]), cone(0.18, 0.4, '#ff6a5a', [k * 1.15, 1.05, 0.2], [0, 0, k * 0.2], 5), cone(0.18, 0.4, '#ff6a5a', [k * 1.5, 1.02, 0.2], [0, 0, -k * 0.4], 5), tube(0.06, 0.06, 0.5, '#d84a4a', [k * 0.3, 0.95, 0.3]), ball(0.17, '#ff8a7a', [k * 0.3, 1.24, 0.3])]) },
  { fur: '#ffc05a', extra: () => [...Array.from({ length: 14 }, (_, i) => ball([0.38, 0.38, 0.3], '#d8662a', [Math.cos(i * 0.449) * 0.98, Math.sin(i * 0.449) * 0.98, -0.25])), ball([0.3, 0.2, 0.2], '#fff0d8', [0, -0.32, 0.84]), ball([0.11, 0.08, 0.07], '#7a3a24', [0, -0.18, 1]), ...[-0.3, 0, 0.3].map((x) => cone(0.13, 0.4, '#ffe04a', [x, 1.45 - Math.abs(x) * 0.3, 0.1], [0, 0, -x], 4))] },
  { fur: '#ffdcc0', extra: () => [ball([0.98, 0.7, 0.8], '#8a5ac8', [0, 0.5, -0.32]), ...[-1, 1].map((k) => ball([0.28, 0.8, 0.3], '#8a5ac8', [k * 0.88, -0.2, -0.2])), ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => ball([0.14, 0.09, 0.1], '#7ae08a', [x, 0.86 - Math.abs(x) * 0.2, 0.55], [0, 0, x])), ball([0.14, 0.07, 0.06], '#e86a7a', [0, -0.42, 0.88])] },
  { fur: '#e8d8a8', extra: () => [box([2.6, 0.1, 0.1], '#c88a2a', [0, 1.1, 0]), box([0.1, 0.5, 0.1], '#c88a2a', [0, 0.95, 0]), ...[-1, 1].flatMap((k) => [box([0.04, 0.6, 0.04], '#c88a2a', [k * 1.25, 0.8, 0]), ball([0.36, 0.14, 0.36], '#ffc82e', [k * 1.25, 0.48, 0])]), box([0.3, 0.05, 0.05], INK, [0, -0.36, 0.9])] },
  { fur: '#a83a6a', extra: () => [...[0, 1, 2, 3, 4].map((i) => ball(0.26 - i * 0.02, i % 2 ? '#a83a6a' : '#d85a8a', [0.75 + Math.sin(i * 0.7) * 0.35, 0.6 + i * 0.32, -0.4 + i * 0.1])), cone(0.17, 0.42, '#ffc82e', [0.5, 2.1, 0.1], [0, 0, 1.4], 5), ...[-1, 1].map((k) => ball([0.28, 0.2, 0.2], '#d85a8a', [k * 1.15, -0.4, 0.4])), box([0.36, 0.06, 0.05], '#ffd8e8', [0, -0.4, 0.9])] },
  { fur: '#c8945a', extra: () => [ball([0.9, 0.4, 0.8], '#3a8a5a', [0, 0.72, -0.05]), cone(0.4, 0.9, '#3a8a5a', [0.35, 1.2, -0.1], [0, 0, -0.7], 8), ball([0.09, 0.45, 0.05], '#ff6a4a', [-0.6, 1.2, 0.1], [0, 0, 0.5]), tube(0.04, 0.04, 1.9, '#8a5a34', [1.25, 0, 0.1]), ...[-1, 1].map((k) => tube(0.05, 0.05, 1, '#c8743a', [1.42, k * 0.48, 0.1], [0, 0, k * 0.35])), box([0.34, 0.06, 0.05], '#7a4a2a', [0, -0.4, 0.9])] },
  { fur: '#d8dce8', extra: () => [...[-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => ball(0.2 - i * 0.035, '#8a7a9a', [k * (0.5 + i * 0.16), 0.9 + i * 0.2 - (i === 3 ? 0.05 : 0), -0.1 - i * 0.12]))), cone(0.24, 0.8, W, [0, -1, 0.5], [Math.PI, 0, 0], 8), ...[-1, 1].map((k) => ball([0.34, 0.14, 0.1], '#d8dce8', [k * 1, 0.25, 0], [0, 0, -k * 0.3])), ball([0.12, 0.08, 0.06], '#6a5a7a', [0, -0.24, 0.94])] },
  { fur: '#4a9ae0', extra: () => [cone(0.75, 1.1, '#4a9ae0', [0, 1.05, 0], [0, 0, 0], 16), ball([0.3, 0.2, 0.1], '#d8f4ff', [-0.4, 0.45, 0.76], [0, 0, 0.5]), ...[-1, 1].map((k) => ball(0.2, '#8ad0ff', [k * 1.25, 0.4 + k * 0.4, 0.2])), ball([0.24, 0.07, 0.05], '#d8f4ff', [0, -0.4, 0.9])] },
  { fur: '#fff4e4', extra: () => [...Array.from({ length: 11 }, (_, i) => ball(0.34, W, [Math.cos(i * 0.57) * 0.75, 0.45 + Math.sin(i * 0.57) * 0.45, -0.2])), ...[-1, 1].flatMap((k) => [0, 1, 2, 3, 4].map((i) => ball(0.23 - i * 0.03, '#c8843a', [k * (0.95 + Math.sin(i * 1.1) * 0.3), 0.55 - Math.sin(i * 0.9) * 0.5, 0.1 + i * 0.08]))), ball([0.13, 0.09, 0.07], '#e88a8a', [0, -0.24, 0.94])] },
  { fur: '#3a3a6a', extra: () => [ball([0.8, 0.8, 0.3], '#5a5a98', [0.25, 0.1, 0.72]), ...[-1, 1].map((k) => ball(0.14, W, [k * 0.3, 0.1, 0.98])), ...[-1, 1].map((k) => ball(0.07, INK, [k * 0.3, 0.1, 1.1]))] },
  { fur: '#8a94c8', extra: () => [ball([0.7, 0.98, 0.5], '#fff0b0', [0.38, 0, 0.55]), cone(0.4, 0.9, '#5a6ad8', [-0.2, 1.2, 0], [0, 0, 0.4], 12), ball(0.13, W, [-0.42, 1.66, 0])] },
  { fur: '#8a94c8', extra: () => [ball([0.7, 0.98, 0.5], '#ffe0a0', [-0.38, 0, 0.55]), ...[0, 1, 2].map((i) => ball(0.1, '#ffe08a', [1 + i * 0.25, 0.5 - i * 0.45, 0.2]))] },
  { fur: '#fff6cc', extra: () => [...[[-0.6, 0.5, 0.2], [0.65, 0.3, 0.16], [0.45, -0.6, 0.2], [-0.55, -0.5, 0.13]].map(([x, y, r]) => ball([r!, r!, 0.08], '#e8d8a0', [x!, y!, 0.68])), ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => cone(0.14, 0.44, '#8ab0ff', [x, 1.2 - Math.abs(x) * 0.35, 0.1], [0, 0, -x], 4)), ball([0.2, 0.08, 0.06], '#c87a6a', [0, -0.42, 0.9])] },
];
const head = (fur: string, eyes: boolean): Part[] => [ball([1, 0.98, 0.95], fur, [0, 0, 0], [0, 0, 0], 24), ...(eyes ? [-1, 1].flatMap((k) => [ball([0.21, 0.24, 0.1], W, [k * 0.34, 0.12, 0.86]), ball([0.11, 0.14, 0.06], INK, [k * 0.32, 0.1, 0.96]), ball(0.045, W, [k * 0.32 + 0.04, 0.17, 1.02]), box([0.3, 0.07, 0.06], INK, [k * 0.35, 0.44, 0.86], [0, 0, k * 0.2])]) : [])];

export class Rival {
  readonly group = new Group();
  constructor(index: number) {
    const { fur, extra } = RIVALS[index] ?? RIVALS[0]!;
    this.group.add(model(fuse([...head(fur, index !== 12), ...extra()])));
  }
}
/** Quien juega: su ficha, en grande y con manos. */
export class Champion {
  readonly group = new Group();
  constructor(id: string) {
    const token = model(fuse(TOKENS[id]?.() ?? TOKENS.sol!()));
    token.scale.setScalar(2.3);
    const limbs = model(fuse([-1, 1].flatMap((k) => [ball(0.2, '#fff6e0', [k * 1.25, -0.2, 0.3]), ball([0.26, 0.16, 0.36], '#a8402a', [k * 0.4, -1.32, 0.2]), tube(0.06, 0.06, 0.4, '#fff6e0', [k * 0.36, -1.12, 0.1])])));
    this.group.add(token, limbs);
  }
}

export class Temple extends World {
  readonly bits;
  readonly board: Mesh<ExtrudeGeometry, MeshLambertMaterial>;
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 45, far: 110, sun: [-6, 11, 13], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    // Placa con un agujero por casilla; las fichas caen por detrás.
    const [w, h, r] = [COLS / 2 + 0.28, ROWS / 2 + 0.24, 0.42];
    const plate = new Shape().moveTo(-w + r, -h).lineTo(w - r, -h).absarc(w - r, -h + r, r, -Math.PI / 2, 0, false).lineTo(w, h - r).absarc(w - r, h - r, r, 0, Math.PI / 2, false).lineTo(-w + r, h).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false).lineTo(-w, -h + r).absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
    for (let i = 0; i < COLS * ROWS; i++) plate.holes.push(new Path().absarc((i % COLS) - 3, 2.5 - Math.floor(i / COLS), 0.405, 0, Math.PI * 2, true));
    this.board = new Mesh(new ExtrudeGeometry(plate, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2, curveSegments: 20 }), new MeshLambertMaterial({ color: W }));
    this.board.position.z = 0.16;
    this.board.castShadow = this.board.receiveShadow = true;
    this.scene.add(this.board);
    this.bits = {
      mine: batch(TOKENS[skin]?.() ?? TOKENS.sol!(), 46), theirs: batch(moon(), 46), ghost: batch([tube(0.37, 0.37, 0.1, W, [0, 0, 0], FACE, 26)], 10, glow(0.45)), back: batch([box([7.5, 6.4, 0.2], W)], 1), hole: batch([tube(0.43, 0.43, 0.05, W, [0, 0, 0], FACE, 24)], 42),
      ring: batch(Array.from({ length: 20 }, (_, i) => ball(0.07, W, [Math.cos(i * 0.31416) * 0.46, Math.sin(i * 0.31416) * 0.46, 0], [0, 0, 0], 6)), 10, glow()), stud: batch([ball([0.075, 0.075, 0.05], W, [0, 0, 0], [0, 0, Math.PI / 4], 4)], 40), gem: batch([...[0, 1, 2, 3, 4].map((i) => cone(0.12, 0.26, '#ffe04a', [Math.sin(i * 1.2566) * 0.13, Math.cos(i * 1.2566) * 0.13, 0], [0, 0, -i * 1.2566], 4)), ball([0.14, 0.14, 0.08], '#fff0a0')], 12), rock: batch([tube(0.44, 0.44, 0.3, '#5a5470', [0, 0, 0], FACE, 9), ...[[-0.16, 0.12, 0.1], [0.17, -0.05, 0.08], [-0.05, -0.2, 0.07]].map(([x, y, r2]) => ball([r2!, r2!, 0.04], '#3f3a54', [x!, y!, 0.15]))], 4), arrow: batch([cone(0.24, 0.4, W, [0, 0, 0], [Math.PI, 0, 0], 4)], 2, glow()), comet: batch([ball(0.3, '#ffe08a'), cone(0.28, 1.8, '#ff8a4a', [0, 1, 0], [0, 0, 0], 10), ball(0.18, W, [0, -0.08, 0.16])], 1, glow()),
      slab: batch([box([1, 1, 1], W)], 24), column: batch([tube(0.5, 0.58, 7, W, [0, 3.5, 0], [0, 0, 0], 18), ...Array.from({ length: 10 }, (_, i) => box([0.07, 6.6, 0.07], '#fffaf4', [Math.cos(i * 0.628) * 0.54, 3.5, Math.sin(i * 0.628) * 0.54])), box([1.5, 0.4, 1.5], W, [0, 7.1, 0]), box([1.5, 0.3, 1.5], W, [0, 0.1, 0])], 8), dish: batch([tube(0.7, 0.3, 0.5, W, [0, 0, 0], [0, 0, 0], 16), tube(0.14, 0.24, 1.6, W, [0, -1, 0], [0, 0, 0], 10)], 4), flame: batch([ball([0.32, 0.6, 0.32], '#ff9a2e', [0, 0.6, 0]), ball([0.18, 0.36, 0.2], '#ffe87a', [0, 0.5, 0.14])], 4, glow()), dot: batch([ball(0.08, W, [0, 0, 0], [0, 0, 0], 6)], 110, glow()), wheel: batch([...Array.from({ length: 48 }, (_, i) => box([0.62, 0.09, 0.04], W, [Math.cos(i * 0.1309) * 9.4, Math.sin(i * 0.1309) * 9.4, 0], [0, 0, i * 0.1309 + Math.PI / 2])), ...Array.from({ length: 24 }, (_, i) => box([i % 2 ? 0.8 : 1.8, 0.08, 0.04], W, [Math.cos(i * 0.2618) * 8, Math.sin(i * 0.2618) * 8, 0], [0, 0, i * 0.2618]))], 1, glow(0.35)), cloud: batch([ball([2.2, 0.8, 1], W), ball([1.5, 0.95, 1], W, [1.5, 0.25, 0]), ball([1.4, 0.7, 0.9], W, [-1.6, 0, 0])], 12),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
