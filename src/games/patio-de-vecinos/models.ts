import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const W = '#ffffff';
const INK = '#1c1a34';
export const MOODS: readonly Mood[] = [
  { sky: '#2a2f6a', above: '#c8d0ff', below: '#6a5a90', sun: '#ffe8d0', ambient: 1.9, power: 1.6 }, { sky: '#28507a', above: '#d8ecff', below: '#6a7aa8', sun: '#fff0d8', ambient: 1.9, power: 1.6 },
  { sky: '#4a2a68', above: '#ecd0ff', below: '#8a5a88', sun: '#ffe0d0', ambient: 1.9, power: 1.6 }, { sky: '#142c48', above: '#b8d8f8', below: '#48688a', sun: '#e8f0ff', ambient: 1.9, power: 1.6 },
  { sky: '#4a6498', above: '#f0f6ff', below: '#8a9cc8', sun: '#fff8f0', ambient: 2, power: 1.6 }, { sky: '#38205a', above: '#ffd8f0', below: '#8a4a80', sun: '#ffd8b0', ambient: 1.9, power: 1.6 },
];
export const BLOCK = [
  { wall: ['#d8805a', '#cf7650'], trim: '#fff0d8', roof: '#8a3a34', floor: '#7a6a88' }, { wall: ['#f0ece4', '#e6e2da'], trim: '#3a8ac8', roof: '#3a78b8', floor: '#6a88a0' }, { wall: ['#e8b04a', '#dea640'], trim: '#fff4e0', roof: '#a8483a', floor: '#8a6a78' },
  { wall: ['#6a8ab0', '#6080a6'], trim: '#e8f4ff', roof: '#3a4a6a', floor: '#4a5c78' }, { wall: ['#b86a5a', '#ae6050'], trim: '#ffffff', roof: '#f4faff', floor: '#e4eef8' }, { wall: ['#e87a9a', '#de7090'], trim: '#fff0c0', roof: '#6a3a9a', floor: '#6a4a80' },
] as const;
/** Persianas: cada tipo de vecino tiene su color. */
export const BLIND: Record<string, string> = { n: '#5a72b8', r: '#e8704a', c: '#3aa890', x: '#9a5ad0', o: '#a89878', s: '#707890', '1': '#d8485a', '2': '#38a0d8', '3': '#5ab848' };

const feather = (tone: string): Part[] => [
  ball([0.36, 0.42, 0.32], tone, [0, 0.42, 0], [0, 0, 0], 18), ball([0.25, 0.3, 0.12], '#f8ecd4', [0, 0.36, 0.23], [0, 0, 0], 14), ball([0.38, 0.32, 0.33], tone, [0, 0.86, 0], [0, 0, 0], 18), ...[-1, 1].flatMap((k) => [cone(0.09, 0.24, tone, [k * 0.24, 1.18, 0.02], [0, 0, -k * 0.4], 8), ball([0.18, 0.18, 0.07], '#f8ecd4', [k * 0.15, 0.89, 0.27], [0, k * 0.25, 0], 16), ball([0.115, 0.12, 0.05], '#ffc83a', [k * 0.145, 0.89, 0.32], [0, k * 0.25, 0], 14), ball([0.07, 0.08, 0.04], INK, [k * 0.135, 0.89, 0.352]), ball(0.022, W, [k * 0.115, 0.92, 0.388]), ball([0.08, 0.05, 0.1], '#ff9a2a', [k * 0.13, 0.03, 0.08])]), cone(0.055, 0.14, '#ff9a2a', [0, 0.79, 0.36], [2.5, 0, 0], 8),
];
const WEAR: Record<string, (a: string, b: string) => Part[]> = {
  sereno: (a, b) => [tube(0.33, 0.3, 0.16, a, [0, 1.16, 0], [0, 0, 0], 18), ball([0.3, 0.04, 0.2], INK, [0, 1.09, 0.22]), ball(0.06, b, [0, 1.17, 0.31]), tube(0.32, 0.36, 0.12, a, [0, 0.62, 0], [0, 0, 0], 18)], pijama: (a, b) => [cone(0.33, 0.62, a, [0.06, 1.34, -0.04], [-0.1, 0, -0.35], 16), tube(0.35, 0.35, 0.11, b, [0, 1.09, 0], [0, 0, 0], 18), ball(0.1, b, [0.24, 1.6, -0.06]), ...[0, 1, 2].map((i) => ball(0.035, b, [0, 0.28 + i * 0.13, 0.35]))],
  cartero: (a, b) => [tube(0.34, 0.3, 0.16, a, [0, 1.16, 0], [0, 0, 0], 18), ball([0.3, 0.04, 0.2], b, [0, 1.09, 0.22]), box([0.36, 0.28, 0.14], b, [0.36, 0.3, 0.12], [0, 0.5, 0]), box([0.05, 0.6, 0.05], b, [0, 0.52, 0.34], [0, 0, 0.7])], chef: (a, b) => [tube(0.26, 0.26, 0.26, a, [0, 1.2, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4].map((i) => ball(0.18, a, [Math.sin(i * 1.257) * 0.16, 1.42, Math.cos(i * 1.257) * 0.16])), tube(0.3, 0.36, 0.1, b, [0, 0.62, 0], [0, 0, 0], 18)],
  pirata: (a, b) => [ball([0.44, 0.13, 0.3], a, [0, 1.15, 0], [0, 0, 0], 16), ball([0.32, 0.22, 0.13], a, [0, 1.27, 0.1]), ball([0.07, 0.07, 0.03], b, [0, 1.29, 0.23]), ball([0.12, 0.12, 0.04], a, [0.15, 0.89, 0.37]), box([0.5, 0.03, 0.03], a, [0, 0.98, 0.33], [0, 0, 0.25])], mago: (a, b) => [tube(0.5, 0.5, 0.05, a, [0, 1.1, 0], [0, 0, 0], 22), cone(0.32, 0.72, a, [0, 1.45, -0.02], [-0.1, 0, -0.1], 18), tube(0.31, 0.32, 0.08, b, [0, 1.16, 0], [0, 0, 0], 18), ...[0, 1, 2].map((i) => ball([0.05, 0.05, 0.03], b, [-0.1 + i * 0.1, 1.32 + i * 0.12, 0.2 - i * 0.05]))],
  astro: (a, b) => [tube(0.4, 0.42, 0.1, a, [0, 0.64, 0], [0, 0, 0], 20), ball([0.42, 0.2, 0.38], a, [0, 1.13, -0.06], [0, 0, 0], 18), ...[-1, 1].map((k) => ball([0.09, 0.14, 0.14], b, [k * 0.4, 0.9, 0])), tube(0.02, 0.02, 0.24, a, [0.2, 1.38, 0]), ball(0.06, b, [0.2, 1.52, 0]), box([0.36, 0.36, 0.18], a, [0, 0.45, -0.34])], rey: (a, b) => [tube(0.28, 0.26, 0.16, b, [0, 1.18, 0], [0, 0, 0], 18), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [cone(0.08, 0.2, b, [Math.sin(i * 1.047) * 0.25, 1.33, Math.cos(i * 1.047) * 0.25], [0, 0, 0], 6), ball(0.035, a, [Math.sin(i * 1.047) * 0.27, 1.18, Math.cos(i * 1.047) * 0.27])]), ball([0.44, 0.5, 0.14], a, [0, 0.42, -0.26], [0, 0, 0], 16), tube(0.31, 0.37, 0.11, W, [0, 0.63, 0], [0, 0, 0], 18)],
};
/** El búho sereno: vuela hasta la ventana y llama con los nudillos. */
export class Owl {
  readonly group = new Group();
  private readonly wings: Group[] = [];
  constructor(skin: string, a: string, b: string) {
    this.group.add(model(fuse([...feather('#a8744a'), ...(WEAR[skin] ?? WEAR.sereno!)(a, b)])));
    for (const side of [-1, 1]) {
      const wing = new Group();
      wing.add(model(fuse([ball([0.26, 0.12, 0.2], '#8a5a38', [side * 0.24, 0, 0], [0, 0, 0], 12), ball([0.18, 0.08, 0.14], '#6e4629', [side * 0.44, -0.02, -0.02], [0, 0, 0], 12), ...(side > 0 ? [tube(0.015, 0.015, 0.2, INK, [0.5, -0.16, 0.1]), tube(0.09, 0.11, 0.2, '#ffe88a', [0.5, -0.36, 0.1], [0, 0, 0], 8), tube(0.12, 0.05, 0.05, INK, [0.5, -0.24, 0.1], [3.14, 0, 0], 8), tube(0.11, 0.11, 0.03, INK, [0.5, -0.47, 0.1], [0, 0, 0], 8)] : [])])));
      wing.position.set(side * 0.3, 0.55, 0);
      this.wings.push(wing);
      this.group.add(wing);
    }
  }
  pose(time: number, flap: number, knock: number) {
    for (const [i, wing] of this.wings.entries()) wing.rotation.z = (i ? 1 : -1) * (Math.sin(time * (8 + flap * 14)) * (0.25 + flap * 0.4) - (i ? 0.1 : 0.1));
    this.group.rotation.x = Math.sin(knock * 18) * knock * 0.35;
  }
}

/** Cabezas de vecinos: conejo, oso, gato, rana, cerdito y perro. */
const face = (tone: string, extra: Part[]): Part[] => [ball([0.3, 0.27, 0.2], tone, [0, 0, 0], [0, 0, 0], 16), ...[-1, 1].flatMap((k) => [ball([0.036, 0.05, 0.03], INK, [k * 0.11, 0.04, 0.185]), ball(0.012, W, [k * 0.1, 0.065, 0.212]), ball([0.05, 0.03, 0.02], '#ff9a90', [k * 0.18, -0.05, 0.155])]), ball([0.05, 0.02, 0.02], INK, [0, -0.09, 0.19]), ...extra];
const HEADS: Part[][] = [
  face('#f4f0f4', [...[-1, 1].flatMap((k) => [ball([0.07, 0.22, 0.05], '#f4f0f4', [k * 0.12, 0.36, 0], [0, 0, -k * 0.15]), ball([0.035, 0.15, 0.03], '#ffb0c0', [k * 0.12, 0.36, 0.035], [0, 0, -k * 0.15])]), ball([0.035, 0.025, 0.02], '#ff8aa0', [0, -0.02, 0.2])]), face('#b07a4a', [...[-1, 1].map((k) => ball(0.1, '#b07a4a', [k * 0.23, 0.2, 0])), ball([0.13, 0.09, 0.07], '#f0d8b0', [0, -0.05, 0.17]), ball([0.045, 0.03, 0.03], INK, [0, -0.01, 0.24])]),
  face('#ff9a4a', [...[-1, 1].map((k) => cone(0.1, 0.2, '#ff9a4a', [k * 0.18, 0.27, 0], [0, 0, -k * 0.25], 4)), ball([0.03, 0.02, 0.02], '#ff6a7a', [0, -0.02, 0.2]), ...[-1, 1].map((k) => box([0.18, 0.012, 0.01], W, [k * 0.24, -0.05, 0.17]))]), face('#7ac850', [...[-1, 1].flatMap((k) => [ball(0.11, '#7ac850', [k * 0.15, 0.22, 0.03]), ball(0.065, W, [k * 0.15, 0.24, 0.11]), ball(0.035, INK, [k * 0.15, 0.24, 0.165])]), ball([0.17, 0.02, 0.03], '#3a7a2a', [0, -0.08, 0.17])]),
  face('#ffa8b8', [...[-1, 1].map((k) => cone(0.09, 0.15, '#ff90a4', [k * 0.19, 0.25, 0.03], [0.4, 0, -k * 0.4], 4)), ball([0.1, 0.075, 0.06], '#ff8098', [0, -0.03, 0.2]), ...[-1, 1].map((k) => ball([0.018, 0.026, 0.01], '#a84058', [k * 0.035, -0.03, 0.258]))]), face('#f0dcb8', [...[-1, 1].map((k) => ball([0.08, 0.19, 0.06], '#9a6a40', [k * 0.28, 0.04, 0.02], [0, 0, k * 0.2])), ball([0.09, 0.11, 0.03], '#9a6a40', [0.11, 0.05, 0.165]), ball([0.05, 0.035, 0.03], INK, [0, -0.01, 0.2])]),
];
const arrow = (turn: number, reach = 0.17): Part[] => [box([reach, 0.05, 0.03], W, [0, 0, 0]).rotateZ(turn), box([0.1, 0.05, 0.03], W, [0, 0, 0], [0, 0, -0.8]).translate(reach, 0.03, 0).rotateZ(turn), box([0.1, 0.05, 0.03], W, [0, 0, 0], [0, 0, 0.8]).translate(reach, -0.03, 0).rotateZ(turn)];
const SIGNS: Record<string, Part[]> = {
  r: [...arrow(0), ...arrow(Math.PI)], c: [...arrow(Math.PI / 2, 0.12), ...arrow(-Math.PI / 2, 0.12)], x: [0, 1, 2, 3].flatMap((i) => arrow(Math.PI / 4 + i * Math.PI / 2, 0.11)), o: [ball([0.075, 0.075, 0.03], W, [0, 0, 0], [0, 0, 0], 14)], s: [box([0.34, 0.06, 0.03], W, [0, 0, 0], [0, 0, 0.75]), box([0.34, 0.06, 0.03], W, [0, 0, 0], [0, 0, -0.75])],
  '1': [-1, 1].map((k) => ball([0.075, 0.075, 0.03], W, [k * 0.13, 0, 0])).concat(box([0.26, 0.04, 0.03], W, [0, 0, 0])),
};

export class Yard extends World {
  readonly bits;
  readonly heads: Batch[];
  readonly signs: Record<string, Batch>;
  constructor() {
    super({ mood: MOODS[0]!, near: 60, far: 120, sun: [-5, 9, 14], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.heads = HEADS.map((parts) => batch(parts, 40, { shadow: false }));
    this.signs = Object.fromEntries(Object.entries(SIGNS).map(([kind, parts]) => [kind, batch(parts, 40, glow())]));
    this.bits = {
      wall: batch([box([1.62, 1.72, 0.5], W, [0, 0, -0.62])], 90), brick: batch([box([0.3, 0.1, 0.04], W, [-0.62, 0.68, -0.36]), box([0.24, 0.1, 0.04], W, [0.64, -0.5, -0.36])], 90, { shadow: false }), lit: batch([box([1, 1.06, 0.04], W, [0, 0.02, -0.34])], 60, glow()), dark: batch([box([1, 1.06, 0.04], '#232a58', [0, 0.02, -0.35])], 60, { shadow: false }), frame: batch([box([1.2, 0.11, 0.24], W, [0, 0.6, -0.26]), ...[-1, 1].map((k) => box([0.1, 1.2, 0.2], W, [k * 0.55, 0.03, -0.27])), box([1.3, 0.12, 0.42], W, [0, -0.56, -0.18])], 60), blind: batch([...[0, 1, 2, 3, 4, 5].map((i) => box([0.99, 0.155, 0.06], W, [0, -0.09 - i * 0.176, -0.2])), box([0.99, 1.05, 0.03], '#c8cce0', [0, -0.53, -0.22])], 60), plate: batch([box([0.62, 0.34, 0.08], W, [0, -0.72, 0.03])], 60),
      pot: batch([tube(0.1, 0.07, 0.15, '#c8603a', [0, 0.07, 0], [0, 0, 0], 10), ...[0, 1, 2, 3].map((i) => ball([0.08, 0.1, 0.08], '#4aa850', [Math.sin(i * 1.571) * 0.07, 0.2, Math.cos(i * 1.571) * 0.07])), ball(0.055, '#ff6a8a', [0.03, 0.3, 0.05]), ball(0.05, '#ffd23f', [-0.07, 0.28, 0.03])], 60), z: batch([box([0.2, 0.045, 0.03], W, [0, 0.1, 0]), box([0.24, 0.045, 0.03], W, [0, 0, 0], [0, 0, 0.75]), box([0.2, 0.045, 0.03], W, [0, -0.1, 0])], 120, glow(0.9)), rope: batch([tube(0.025, 0.025, 1, W, [0, 0, 0], [0, 0, 1.571], 6)], 40), cloth: batch([box([0.26, 0.3, 0.04], W, [0, -0.17, 0]), ...[-1, 1].map((k) => box([0.12, 0.12, 0.04], W, [k * 0.17, -0.09, 0], [0, 0, k * 0.5]))], 60), roof: batch([box([1.76, 0.3, 1.5], W, [0, 0.1, -0.3]), ...[-2, -1, 0, 1, 2].map((i) => tube(0.17, 0.17, 1.2, W, [i * 0.35, 0.3, -0.2], [1.1, 0, 0], 10))], 8), chimney: batch([box([0.5, 1.1, 0.5], '#a85a48', [0, 0.55, 0]), box([0.66, 0.16, 0.66], '#d8c8b8', [0, 1.1, 0])], 6), smoke: batch([ball(0.24, W, [0, 0, 0], [0, 0, 0], 10)], 20, glow(0.35)), floor: batch([box([60, 0.4, 26], W, [0, -0.2, 4])], 1), tile: batch([box([1.5, 0.05, 1.5], W, [0, 0, 0])], 80), door: batch([box([1, 1.5, 0.1], '#5a3424', [0, 0.75, 0]), box([1.24, 0.14, 0.3], W, [0, 1.55, 0]), ...[-1, 1].map((k) => box([0.12, 1.5, 0.2], W, [k * 0.56, 0.75, 0])), ball(0.05, '#ffcf4a', [0.32, 0.75, 0.09])], 1), far: batch([box([1, 1, 0.5], W, [0, 0.5, 0])], 24, { shadow: false }), farlit: batch([box([0.34, 0.42, 0.05], W, [0, 0, 0])], 110, glow(0.6)), star: batch([ball(0.07, W, [0, 0, 0], [0, 0, 0], 5)], 70, glow()), moon: batch([ball(1.3, '#fff4d0', [0, 0, 0], [0, 0, 0], 24)], 1, glow()), halo: batch([ball(1.9, '#fff4d0', [0, 0, -1], [0, 0, 0], 24)], 1, glow(0.14)), ring: batch([-1, 1].flatMap((k) => [box([1.42, 0.09, 0.05], W, [0, k * 0.72, 0.1]), box([0.09, 1.42, 0.05], W, [k * 0.7, 0, 0.1])]), 60, glow(0.95)), flake: batch([ball(0.05, W, [0, 0, 0], [0, 0, 0], 5)], 90, glow(0.9)), lamp: batch([ball([0.17, 0.2, 0.17], W, [0, 0, 0], [0, 0, 0], 12)], 40, glow()), tree: batch([tube(0.09, 0.13, 0.9, '#6a4430', [0, 0.45, 0]), ball(0.6, '#3a8a6a', [0, 1.3, 0], [0, 0, 0], 12), ball(0.42, '#48a07a', [0.35, 1.6, 0.1], [0, 0, 0], 12), box([0.8, 0.4, 0.8], '#c86a48', [0, 0.2, 0])], 4), cat: batch([ball([0.2, 0.17, 0.32], '#2a2844', [0, 0.17, 0]), ball(0.16, '#2a2844', [0, 0.36, 0.24]), ...[-1, 1].flatMap((k) => [cone(0.06, 0.12, '#2a2844', [k * 0.09, 0.52, 0.24], [0, 0, 0], 4), ball(0.03, '#ffe06a', [k * 0.06, 0.38, 0.38])]), tube(0.035, 0.04, 0.4, '#2a2844', [0, 0.4, -0.3], [-0.4, 0, 0], 6)], 2),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.heads, ...Object.values(this.signs)]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.heads, ...Object.values(this.signs)]) b.flush(); }
}
