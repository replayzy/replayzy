import { Color, Group } from 'three';
import type { BufferGeometry } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Kind } from './kitchen';

const W = '#ffffff';
const NORI = '#22382f';
const RICE = '#fffaf0';
const INK = '#1d2440';
const FACE: [number, number, number] = [Math.PI / 2, 0, 0];
export const MOODS: readonly Mood[] = [
  { sky: '#f6dcae', above: '#ffffff', below: '#d8a878', sun: '#fff6e4', ambient: 1.95, power: 2 },
  { sky: '#bfe4f4', above: '#ffffff', below: '#f0b0c8', sun: '#fffaf0', ambient: 2, power: 2 },
  { sky: '#2c2a62', above: '#e4dcff', below: '#8a5a90', sun: '#ffe0b8', ambient: 1.95, power: 1.8 },
  { sky: '#dceaf6', above: '#ffffff', below: '#a8c4e4', sun: '#ffffff', ambient: 2, power: 1.9 },
];
export const PLACES = [
  { name: 'El puerto', wave: ['#1f4a80', '#2f66a4'], foam: '#fff6e0', sun: '#d8402e', hill: '#c88a5a', cap: '#fff6e0' },
  { name: 'El jardín de cerezos', wave: ['#2a8a9a', '#3aa4b0'], foam: '#ffe4ee', sun: '#ff9ab8', hill: '#8ac48a', cap: '#ffc4d8' },
  { name: 'La noche de los farolillos', wave: ['#222a70', '#323c8c'], foam: '#a8b4ff', sun: '#ffe8a0', hill: '#443a80', cap: '#5a4c9a' },
  { name: 'El lago nevado', wave: ['#4a84c0', '#6a9cd4'], foam: '#ffffff', sun: '#ffc88a', hill: '#a8bcd8', cap: '#ffffff' },
] as const;

const nigiri = (top: Part[]): Part[] => [ball([0.95, 0.42, 0.55], RICE, [0, -0.3, 0], [0, 0, 0], 16), ...top];
const maki = (skin: string, inside: string, core: Part[]): Part[] => [tube(0.95, 0.95, 0.9, skin, [0, 0, 0], FACE, 24), tube(0.84, 0.84, 0.94, inside, [0, 0, 0], FACE, 24), ...core];
const both = (make: (z: number) => Part[]): Part[] => [...make(0.46), ...make(-0.46)];
/** Cada alimento y el color de su interior al cortarlo. */
export const FOOD_LOOK: Record<Kind, { parts: () => Part[]; inside: string; juice: string }> = {
  salmon: { inside: '#ffb08a', juice: '#ff8a5a', parts: () => nigiri([ball([1.12, 0.34, 0.62], '#ff7a42', [0, 0.12, 0], [0, 0, 0], 18), ...[-0.66, -0.33, 0, 0.33, 0.66].map((x) => ball([0.05, 0.3, 0.58], '#ffd0b0', [x, 0.17, 0.02], [0, 0, -0.35]))]) },
  egg: { inside: '#fff0a8', juice: '#ffd24a', parts: () => nigiri([box([1.9, 0.44, 1], '#ffc832', [0, 0.16, 0]), box([1.92, 0.1, 1.02], '#ffe07a', [0, 0.36, 0]), box([0.42, 1.02, 1.16], NORI, [0, -0.1, 0])]) },
  shrimp: { inside: '#ffe0d0', juice: '#ff9a7a', parts: () => nigiri([ball([1.05, 0.32, 0.55], '#ffd8c4', [0, 0.14, 0], [0, 0, 0], 16), ...[-0.6, -0.25, 0.1, 0.45].map((x) => ball([0.11, 0.33, 0.57], '#ff6a4a', [x, 0.16, 0])), ...[-1, 1].map((k) => ball([0.34, 0.12, 0.2], '#ff5a3a', [1.18, 0.2 + k * 0.14, 0], [0, 0, k * 0.5]))]) },
  roll: { inside: RICE, juice: '#ff8a5a', parts: () => maki(NORI, RICE, both((z) => [box([0.42, 0.42, 0.08], '#ff7a42', [-0.12, 0.12, z], [0, 0, 0.3]), box([0.26, 0.4, 0.08], '#8ac84a', [0.24, -0.06, z], [0, 0, -0.2]), box([0.36, 0.18, 0.08], '#ffd24a', [-0.06, -0.26, z])])) },
  cucumber: { inside: '#e4f4b8', juice: '#9ad85a', parts: () => maki('#3f8a3a', '#d4ec9a', both((z) => [tube(0.5, 0.5, 0.04, '#e8f8c0', [0, 0, z], FACE, 18), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.13, 0.07, 0.05], '#a4c85a', [Math.cos(i * 1.047) * 0.34, Math.sin(i * 1.047) * 0.34, z], [0, 0, i * 1.047]))])) },
  avocado: { inside: '#e4ec8a', juice: '#c4d84a', parts: () => [ball([0.8, 1.05, 0.66], '#4a6a2a', [0, 0, -0.08], [0, 0, 0], 18), ball([0.68, 0.92, 0.3], '#d8e46a', [0, 0, 0.42], [0, 0, 0], 18), ball(0.36, '#8a5230', [0, -0.18, 0.62], [0, 0, 0], 14)] },
  onigiri: { inside: RICE, juice: '#ffffff', parts: () => [ball([0.6, 0.6, 0.42], RICE, [0, 0.42, 0], [0, 0, 0], 16), ...[-1, 1].map((k) => ball([0.6, 0.55, 0.44], RICE, [k * 0.45, -0.4, 0], [0, 0, 0], 16)), ball([0.7, 0.62, 0.44], RICE, [0, -0.1, 0], [0, 0, 0], 16), box([0.72, 0.8, 0.94], NORI, [0, -0.62, 0])] },
  koi: { inside: '#fff0b0', juice: '#ffd23f', parts: () => [ball([1.1, 0.56, 0.42], '#ffc82e', [0, 0, 0], [0, 0, 0], 18), ball([0.4, 0.34, 0.3], '#ff7a2a', [0.1, 0.24, 0.16]), ball([0.28, 0.26, 0.26], '#ff7a2a', [-0.5, 0.12, 0.2]), ...[-1, 1].map((k) => ball([0.48, 0.2, 0.09], '#fff0a0', [-1.25, k * 0.24, 0], [0, 0, -k * 0.5])), cone(0.36, 0.5, '#fff0a0', [0, 0.62, 0], [0, 0, 0.5], 4), ball([0.13, 0.13, 0.08], W, [0.74, 0.12, 0.32]), ball([0.07, 0.07, 0.05], INK, [0.77, 0.12, 0.38])] },
  ice: { inside: '#ffffff', juice: '#8ae8ff', parts: () => [rock([0.95, 0.95, 0.85], '#6ad8ff'), rock([0.6, 0.55, 0.6], '#d8f8ff', [0.14, 0.22, 0.4]), rock(0.3, W, [-0.42, 0.4, 0.5])] },
  wasabi: { inside: '#d8ffa0', juice: '#8ae04a', parts: () => [ball([0.85, 0.6, 0.85], '#8ad84a', [0, -0.25, 0]), ball([0.6, 0.5, 0.6], '#9ae85a', [0.05, 0.2, 0]), ball([0.32, 0.34, 0.32], '#b0f47a', [-0.04, 0.6, 0]), ...[-1, 1].flatMap((k) => [ball([0.11, 0.14, 0.05], INK, [k * 0.24, 0.12, 0.58]), box([0.24, 0.07, 0.05], INK, [k * 0.26, 0.34, 0.56], [0, 0, k * 0.4])])] },
  puffer: { inside: W, juice: '#e8503a', parts: () => [ball([0.92, 0.86, 0.86], '#8a4ac8', [0, 0.04, 0], [0, 0, 0], 18), ball([0.76, 0.6, 0.74], '#ffe8d0', [0, -0.26, 0.18], [0, 0, 0], 16), ...Array.from({ length: 24 }, (_, i) => { const y = 1 - (i / 23) * 2; const r = Math.sqrt(1 - y * y); const a = i * 2.4; return cone(0.1, 0.36, '#ff5a4a', [Math.cos(a) * r * 0.98, y * 0.95, Math.sin(a) * r * 0.94], [0, -a, -Math.acos(y)], 5); }), ...[-1, 1].flatMap((k) => [ball([0.22, 0.24, 0.1], W, [k * 0.34, 0.24, 0.78]), ball([0.1, 0.12, 0.06], INK, [k * 0.28, 0.22, 0.87]), box([0.42, 0.1, 0.08], INK, [k * 0.36, 0.52, 0.8], [0, 0, k * 0.45])]), ball([0.2, 0.13, 0.08], '#c82a4a', [0, -0.14, 0.9])] },
};

/** Media pieza: lo que pasa del corte se aplasta contra él y toma el color de dentro. */
function halve(geometry: BufferGeometry, side: -1 | 1, inside: string) {
  const half = geometry.clone();
  const [spots, tints] = [half.getAttribute('position'), half.getAttribute('color')];
  const { r, g, b } = new Color(inside);
  for (let i = 0; i < spots.count; i++) if (spots.getX(i) * side < 0) {
    spots.setX(i, 0);
    tints.setXYZ(i, r, g, b);
  }
  half.computeVertexNormals();
  return half;
}

const eyes = (y: number, z: number, gap = 0.2): Part[] => [-1, 1].flatMap((k) => [ball([0.1, 0.13, 0.05], INK, [k * gap, y, z]), ball(0.035, W, [k * gap + 0.03, y + 0.05, z + 0.045])]);
const ears = (color: string, inner: string): Part[] => [-1, 1].flatMap((k) => [cone(0.21, 0.4, color, [k * 0.36, 2.18, 0], [0, 0, -k * 0.25], 4), cone(0.11, 0.24, inner, [k * 0.35, 2.15, 0.1], [0, 0, -k * 0.25], 4)]);
const band = (color = '#d8402e'): Part[] => [tube(0.6, 0.6, 0.13, W, [0, 1.86, 0], [0, 0, 0], 18), ball([0.11, 0.09, 0.05], color, [0, 1.86, 0.6]), ...[-1, 1].map((k) => box([0.14, 0.3, 0.05], W, [0.1 + k * 0.1, 1.75, -0.62], [0, 0, k * 0.4]))];
const LOOKS: Record<string, { fur: string; coat: string; extra: () => Part[] }> = {
  maki: { fur: '#f8f2e4', coat: '#2a5ab0', extra: () => [...ears('#f8f2e4', '#ff9ab0'), ball([0.26, 0.2, 0.1], '#e8944a', [0.3, 1.86, 0.4]), ball([0.07, 0.05, 0.04], '#ff8aa0', [0, 1.5, 0.62]), ...band()] },
  panda: { fur: '#ffffff', coat: '#3a8a5a', extra: () => [...[-1, 1].flatMap((k) => [ball(0.21, INK, [k * 0.46, 2.1, 0]), ball([0.18, 0.21, 0.06], INK, [k * 0.23, 1.6, 0.53], [0, 0, -k * 0.4]), ball([0.06, 0.08, 0.03], W, [k * 0.21, 1.63, 0.59])]), ball([0.09, 0.06, 0.05], INK, [0, 1.46, 0.6]), ...band('#3a8a5a')] },
  kappa: { fur: '#5ab86a', coat: '#c87a3a', extra: () => [tube(0.38, 0.44, 0.12, '#9ae8ff', [0, 2.2, 0], [0, 0, 0], 18), ...Array.from({ length: 9 }, (_, i) => cone(0.13, 0.4, '#2a4a2a', [Math.cos(i * 0.7) * 0.46, 2.06, Math.sin(i * 0.7) * 0.46], [Math.sin(i * 0.7) * 2.4, 0, -Math.cos(i * 0.7) * 2.4], 4)), ball([0.26, 0.1, 0.18], '#ffc82e', [0, 1.42, 0.6])] },
  zorro: { fur: '#ffffff', coat: '#c23525', extra: () => [...ears('#ffffff', '#ff5a4a'), ball([0.22, 0.15, 0.2], W, [0, 1.42, 0.56]), ball(0.07, INK, [0, 1.48, 0.76]), ...[-1, 1].map((k) => ball([0.16, 0.045, 0.04], '#ff5a4a', [k * 0.4, 1.46, 0.52], [0, 0, k * 0.3])), ball([0.08, 0.15, 0.04], '#ff5a4a', [0, 1.9, 0.56])] },
  pulpo: { fur: '#e8607a', coat: '#f0b52b', extra: () => [ball([0.7, 0.62, 0.62], '#e8607a', [0, 1.98, -0.06]), tube(0.12, 0.17, 0.18, '#ff8aa0', [0, 1.4, 0.64], FACE, 10), ...[-1, 1].map((k) => ball([0.1, 0.06, 0.04], '#ff9ab8', [k * 0.4, 1.46, 0.52])), ...band('#e8607a')] },
  oni: { fur: '#4a7ae0', coat: '#ffc82e', extra: () => [...[-1, 1].flatMap((k) => [cone(0.13, 0.46, '#ffe8b0', [k * 0.3, 2.3, 0.1], [0, 0, -k * 0.25], 6), cone(0.05, 0.16, W, [k * 0.13, 1.48, 0.6], [0, 0, 0], 4)]), ...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => ball(0.2, '#2a2a38', [x, 2.1 - Math.abs(x) * 0.3, 0.1])), box([0.42, 0.06, 0.05], '#a83040', [0, 1.4, 0.58])] },
  samurai: { fur: '#f4c8a0', coat: '#2a2a40', extra: () => [ball([0.68, 0.46, 0.66], '#c23525', [0, 1.96, -0.04]), tube(0.7, 0.88, 0.2, '#a82a1c', [0, 1.84, -0.06], [0, 0, 0], 18), ...[-1, 1].map((k) => box([0.12, 0.62, 0.06], '#ffd23f', [k * 0.24, 2.42, 0.42], [0, 0, -k * 0.55])), ball(0.13, '#ffd23f', [0, 2.12, 0.6]), ball([0.08, 0.05, 0.04], '#c23525', [0, 1.4, 0.6])] },
  dorado: { fur: '#ffc82e', coat: '#c23525', extra: () => [...ears('#ffc82e', '#ff7a5a'), ball([0.07, 0.05, 0.04], '#ff7a5a', [0, 1.5, 0.62]), tube(0.5, 0.52, 0.12, '#d8402e', [0, 1.2, 0], [0, 0, 0], 18), ball(0.14, '#fff0a0', [0, 1.12, 0.5]), ...[-1, 1].flatMap((k) => [0, 1].map((i) => box([0.32, 0.025, 0.02], '#8a5a1a', [k * 0.46, 1.5 - i * 0.09, 0.5], [0, 0, k * (0.1 - i * 0.2)])))] },
};
/** El chef va de pie en el barco y reparte tajos al aire. */
export class Chef {
  readonly group = new Group();
  readonly arm = new Group();
  constructor(id: string) {
    const { fur, coat, extra } = LOOKS[id] ?? LOOKS.maki!;
    this.group.add(model(fuse([ball([0.52, 0.62, 0.44], coat, [0, 0.68, 0]), box([0.6, 0.5, 0.1], W, [0, 0.52, 0.4]), ball([0.62, 0.56, 0.56], fur, [0, 1.62, 0]), ...(id === 'panda' ? [] : eyes(1.62, 0.53)), ball([0.15, 0.32, 0.15], coat, [-0.55, 0.78, 0.12], [-0.4, 0, -0.4]), ball(0.15, fur, [-0.66, 0.54, 0.28]), ...extra()])));
    this.arm.add(model(fuse([ball([0.15, 0.34, 0.15], coat, [0, 0.22, 0]), ball(0.16, fur, [0, 0.54, 0]), box([0.08, 0.34, 0.12], '#5a3a2a', [0, 0.72, 0]), box([0.05, 0.86, 0.3], '#e8f0fa', [0, 1.3, 0.05]), box([0.06, 0.86, 0.05], W, [0, 1.3, 0.2])])));
    this.arm.position.set(0.5, 0.95, 0.1);
    this.group.add(this.arm);
  }
}

export class Sea extends World {
  readonly bits;
  readonly foods = {} as Record<Kind, readonly [Batch, Batch, Batch]>;
  constructor() {
    super({ mood: MOODS[0]!, near: 40, far: 110, sun: [-6, 12, 14], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    for (const [kind, { parts, inside }] of Object.entries(FOOD_LOOK)) {
      const whole = fuse(parts());
      this.foods[kind as Kind] = [new Batch(this.scene, halve(whole, -1, inside), 24), new Batch(this.scene, whole, 30), new Batch(this.scene, halve(whole, 1, inside), 24)];
    }
    this.bits = {
      // Olas de estampa: discos concéntricos de canto.
      wave: batch([tube(1.7, 1.7, 0.3, W, [0, 0, 0], FACE, 26)], 90), foam: batch([1.42, 0.86].flatMap((r) => [tube(r, r, 0.04, W, [0, 0, 0.16 + (1.42 - r) * 0.1], FACE, 24)]), 90), inner: batch([tube(1.18, 1.18, 0.05, W, [0, 0, 0.18], FACE, 24), tube(0.58, 0.58, 0.05, W, [0, 0, 0.26], FACE, 20)], 90),
      sun: batch([tube(5, 5, 0.2, W, [0, 0, 0], FACE, 44)], 1, glow()), cloud: batch([ball([2.4, 0.42, 0.2], W, [0, 0, 0], [0, 0, 0], 20), ball([1.5, 0.36, 0.2], W, [1.5, 0.45, 0], [0, 0, 0], 20), ball([1.4, 0.32, 0.2], W, [-1.3, -0.4, 0], [0, 0, 0], 20)], 8, glow()), hill: batch([cone(5.4, 8, W, [0, 4, 0], [0, 0.3, 0], 9)], 4), cap: batch([cone(2, 2.95, W, [0, 6.62, 0.05], [0, 0.3, 0], 9)], 4),
      boat: batch([box([7, 0.9, 2.2], '#b8703a', [0, 0.1, 0]), box([7.1, 0.2, 2.3], '#e0a05a', [0, 0.55, 0]), ...[-1, 1].flatMap((k) => [box([1.9, 0.9, 2.2], '#b8703a', [k * 4.05, 0.5, 0], [0, 0, k * 0.45]), box([1.95, 0.2, 2.3], '#e0a05a', [k * 3.98, 0.92, 0], [0, 0, k * 0.45])]), box([5.6, 0.14, 0.05], '#d8402e', [0, 0.1, 1.13]), ...[-2.8, 2.8].map((x) => tube(0.09, 0.09, 4.2, '#8a4a2a', [x, 2.6, -0.8])), box([7.4, 0.24, 2.6], '#d8402e', [0, 4.8, -0.4]), box([6.6, 0.4, 2.2], '#a82a1c', [0, 5.1, -0.4]), ...[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, i) => box([1.1, 0.8, 0.06], i % 2 ? '#2a5ab0' : '#fff6e0', [x, 4.3, 0.85]))], 1), lamp: batch([ball([0.46, 0.56, 0.46], W, [0, 0, 0], [0, 0, 0], 14)], 12, glow()), lampRim: batch([tube(0.26, 0.26, 0.14, INK, [0, 0.54, 0]), tube(0.26, 0.26, 0.14, INK, [0, -0.54, 0]), tube(0.02, 0.02, 0.7, INK, [0, 0.95, 0])], 12), board: batch([box([1, 1.9, 0.3], '#b8703a'), box([0.97, 1.7, 0.34], '#fff6e0')], 1), petal: batch([ball([0.16, 0.1, 0.03], W, [0, 0, 0], [0, 0, 0], 6)], 60, glow(0.9)), tree: batch([tube(0.22, 0.42, 4.4, '#6a4030', [0, 2, 0], [0, 0, 0.1], 8), ...([[0, 4.7, 1.7], [-1.5, 4, 1.25], [1.5, 4.1, 1.3], [0.7, 5.5, 1.15], [-0.8, 5.3, 1.1]] as const).map(([x, y, r]) => ball([r, r * 0.8, r * 0.7], W, [x, y, 0], [0, 0, 0], 12))], 4), torii: batch([...[-1.8, 1.8].map((x) => tube(0.24, 0.28, 5.4, '#d8402e', [x, 2.4, 0], [0, 0, 0], 12)), box([5.6, 0.42, 0.6], '#d8402e', [0, 5.1, 0]), box([6.1, 0.24, 0.7], INK, [0, 5.42, 0]), box([4.4, 0.32, 0.4], '#d8402e', [0, 4.1, 0])], 1),
      tuna: batch([ball([3.6, 1.45, 1], '#3a5a9a', [0, 0.15, 0], [0, 0, 0], 26), ball([3.3, 1.1, 1.02], '#dce8f4', [0.1, -0.35, 0.06], [0, 0, 0], 24), ...[-1, 1].map((k) => ball([1.5, 0.44, 0.2], '#2a4680', [-4.1, k * 0.95, 0], [0, 0, -k * 0.75])), cone(0.7, 1.7, '#ffc82e', [-0.4, 1.8, 0], [0, 0, 0.7], 4), cone(0.55, 1.3, '#ffc82e', [-0.5, -1.7, 0], [0, 0, 2.5], 4), ball([0.34, 0.36, 0.12], W, [2.3, 0.35, 0.82]), ball([0.17, 0.2, 0.08], INK, [2.38, 0.35, 0.92]), box([0.62, 0.13, 0.1], INK, [2.3, 0.78, 0.86], [0, 0, -0.35]), box([0.9, 0.09, 0.06], INK, [2.95, -0.25, 0.68], [0, 0.5, 0.2]), ball([0.75, 0.22, 0.12], '#2a4680', [0.7, -0.3, 1.02], [0, 0, 0.5])], 1), scar: batch([box([0.16, 1.7, 0.1], '#ff8a6a')], 16),
    };
  }
  begin() { for (const b of [...Object.values(this.foods).flat(), ...Object.values(this.bits)]) b.begin(); }
  flush() { for (const b of [...Object.values(this.foods).flat(), ...Object.values(this.bits)]) b.flush(); }
}
