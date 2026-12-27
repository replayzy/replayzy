import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Food, GuestKind } from './days';

const INK = '#3a1330';
const CREAM = '#fff5e1';
const WOOD = '#a5623a';
export const MOODS: readonly Mood[] = [
  { sky: '#8fdcf0', above: '#ffffff', below: '#ffb98a', sun: '#fff0c8', ambient: 2, power: 2.2 },
  { sky: '#ffc07a', above: '#fff0d0', below: '#ff9aa0', sun: '#ffd890', ambient: 2, power: 2.2 },
  { sky: '#2a1450', above: '#d0a8ff', below: '#ff7a6a', sun: '#ffd0a0', ambient: 2.1, power: 1.3 },
];

/** Personas: pies en el suelo, 2,7 de alto, miran hacia +z. */
const SKIN = ['#f0b98f', '#c47f4f', '#8f5633', '#f7d2ae'] as const;
interface Look { skin: string; shirt: string; hair: string }
function body({ skin, shirt }: Look, wide = 1): Part[] {
  return [
    ...[-1, 1].map((s) => tube(0.17, 0.17, 0.7, '#3f4a78', [s * 0.24 * wide, 0.35, 0], [0, 0, 0], 8)), tube(0.42 * wide, 0.56 * wide, 1, shirt, [0, 1.15, 0], [0, 0, 0], 14), ball([0.42 * wide, 0.2, 0.42 * wide], shirt, [0, 1.64, 0]),
    ...[-1, 1].flatMap((s) => [tube(0.13, 0.13, 0.66, shirt, [s * 0.58 * wide, 1.36, 0.16], [-0.5, 0, s * 0.42], 8), ball(0.16, skin, [s * 0.68 * wide, 1.1, 0.36])]),
    ball([0.62, 0.58, 0.58], skin, [0, 2.2, 0], [0, 0, 0], 18), ball(0.09, skin, [0, 2.14, 0.58]), ...[-1, 1].map((s) => ball(0.12, skin, [s * 0.61, 2.18, 0])),
  ];
}
const eyes = (z = 0.53, y = 2.28): Part[] => [-1, 1].flatMap((s) => [ball([0.075, 0.105, 0.05], INK, [s * 0.21, y, z]), ball(0.028, '#ffffff', [s * 0.21 + 0.02, y + 0.045, z + 0.045], [0, 0, 0], 6)]);
const cap = (hair: string): Part[] => [ball([0.66, 0.5, 0.62], hair, [0, 2.42, -0.1], [0, 0, 0], 16), ball([0.5, 0.16, 0.2], hair, [0, 2.6, 0.4], [0.3, 0, 0])];
const sombrero = (color: string, band: string): Part[] => [tube(1.05, 0.95, 0.1, color, [0, 2.62, 0], [0, 0, 0], 20), tube(1.1, 1.08, 0.07, band, [0, 2.67, 0], [0, 0, 0], 20), tube(0.28, 0.46, 0.62, color, [0, 2.96, 0], [0, 0, 0], 14), tube(0.45, 0.47, 0.14, band, [0, 2.75, 0], [0, 0, 0], 14)];

/** Seis vecinos distintos y cinco clientes con nombre propio. */
const PEOPLE: readonly (() => Part[])[] = [
  () => [...body({ skin: SKIN[0], shirt: '#ffc72c', hair: '' }), ...eyes(), ...cap('#5a2f1c')],
  () => [...body({ skin: SKIN[1], shirt: '#00a19a', hair: '' }), ...eyes(), ...cap('#2a1720'), ...[-1, 1].map((s) => ball(0.27, '#2a1720', [s * 0.66, 2.5, -0.1])), ...[-1, 1].map((s) => ball(0.1, '#ff5c9a', [s * 0.5, 2.55, 0]))],
  () => [...body({ skin: SKIN[2], shirt: '#ff6a2b', hair: '' }), ...eyes(), ball([0.72, 0.62, 0.68], '#1f1218', [0, 2.52, -0.16], [0, 0, 0], 12)],
  () => [...body({ skin: SKIN[3], shirt: '#7a3bd1', hair: '' }), ...eyes(), ...cap('#d98a2b'), tube(0.24, 0.3, 0.9, '#d98a2b', [0, 1.95, -0.45], [0, 0, 0], 8)],
  () => [...body({ skin: SKIN[1], shirt: '#fff5e1', hair: '' }), ...eyes(), ...sombrero('#f1d08a', '#c4176a'), ball([0.28, 0.07, 0.06], '#2a1720', [0, 2.03, 0.56])],
  () => [...body({ skin: SKIN[0], shirt: '#1f8f5a', hair: '' }), ...eyes(), ball([0.64, 0.42, 0.61], '#e5262b', [0, 2.52, -0.08]), box([0.72, 0.07, 0.42], '#c01a20', [0, 2.56, 0.66], [-0.15, 0, 0])],
];
const SPECIAL: Record<Exclude<GuestKind, 'n'>, () => Part[]> = {
  a: () => [...body({ skin: SKIN[3], shirt: '#c98ad0', hair: '' }), ...eyes(), ...cap('#e6e2ee'), ball(0.3, '#e6e2ee', [0, 2.98, -0.15]), tube(0.6, 0.72, 0.5, '#7a4a96', [0, 1.52, 0], [0, 0, 0], 12), ...[-1, 1].flatMap((s) => [tube(0.17, 0.17, 0.03, '#ffc72c', [s * 0.21, 2.27, 0.57], [Math.PI / 2, 0, 0], 12), tube(0.13, 0.13, 0.04, '#dff4ff', [s * 0.21, 2.27, 0.575], [Math.PI / 2, 0, 0], 12), ball([0.05, 0.07, 0.03], INK, [s * 0.21, 2.27, 0.6])])],
  p: () => [...body({ skin: SKIN[0], shirt: '#3b4460', hair: '' }), ...eyes(), ...cap('#7a3b1e'), cone(0.12, 0.5, '#e5262b', [0, 1.45, 0.47], [Math.PI - 0.1, 0, 0], 4), box([0.6, 0.45, 0.2], '#8a5230', [0.85, 0.85, 0.35])],
  l: () => [
    ...body({ skin: SKIN[1], shirt: SKIN[1], hair: '' }, 1.3), ball([0.65, 0.62, 0.61], '#1f4fd8', [0, 2.22, -0.01], [0, 0, 0], 18), ...[-1, 1].flatMap((s) => [ball([0.2, 0.17, 0.08], '#ffc72c', [s * 0.23, 2.29, 0.53], [0, 0, s * 0.4]), ball([0.1, 0.1, 0.06], '#ffffff', [s * 0.21, 2.28, 0.59]), ball([0.06, 0.08, 0.05], INK, [s * 0.21, 2.28, 0.625])]),
    ball([0.2, 0.12, 0.06], '#ffc72c', [0, 1.98, 0.57]), cone(0.16, 0.4, '#ffc72c', [0, 2.65, 0.42], [0.35, 0, 0], 4), box([1.6, 1.3, 0.08], '#e5262b', [0, 1.1, -0.55], [0.12, 0, 0]), tube(0.78, 0.78, 0.2, '#ffc72c', [0, 0.72, 0], [0, 0, 0], 14),
  ],
  m: () => [...body({ skin: SKIN[1], shirt: '#22202c', hair: '' }), ...eyes(), ...sombrero('#22202c', '#ffc72c'), ball([0.32, 0.08, 0.07], '#2a1720', [0, 2.03, 0.56]), ...[-0.14, 0.14].map((x) => cone(0.13, 0.24, '#e5262b', [x, 1.62, 0.42], [0, 0, x * 11], 5)), ...[0, 1, 2].map((i) => ball(0.05, '#ffc72c', [0, 1.35 - i * 0.2, 0.52 + i * 0.03], [0, 0, 0], 6)), ball([0.4, 0.5, 0.14], '#d98a2b', [0.3, 0.95, 0.62]), ball([0.3, 0.34, 0.13], '#d98a2b', [0.45, 1.4, 0.6]), tube(0.12, 0.12, 0.3, INK, [0.32, 1, 0.68], [Math.PI / 2, 0, 0], 10), box([0.12, 1, 0.08], WOOD, [0.75, 1.95, 0.55], [0, 0, -0.5])],
  c: () => [...body({ skin: SKIN[3], shirt: '#c4176a', hair: '' }), ...eyes(), ...cap('#1f1218'), ball([0.75, 0.3, 0.3], '#1f1218', [0, 1.98, -0.38]), tube(0.75, 0.62, 0.1, '#c4176a', [0.12, 2.86, 0], [0, 0, -0.2], 16), ball([0.45, 0.2, 0.45], '#c4176a', [0.16, 2.92, 0]), cone(0.1, 0.7, '#ffc72c', [0.55, 3.15, 0], [0, 0, -0.5], 6), ...[0, 1, 2, 3, 4].map((i) => ball(0.08, '#ffffff', [Math.sin(i * 0.5 - 1) * 0.42, 1.62 - Math.cos(i * 0.5 - 1) * 0.1, 0.42 + Math.cos(i * 0.5 - 1) * 0.05], [0, 0, 0], 8)), box([0.45, 0.6, 0.06], '#ffffff', [-0.72, 1.2, 0.5], [-0.3, 0.3, 0])],
};

/** Ingredientes sueltos, de unos 0,5 de lado. */
const FOOD: Record<Food, () => Part[]> = {
  carne: () => [rock([0.2, 0.1, 0.16], '#ffffff', [-0.13, 0.08, 0.05]), rock([0.19, 0.1, 0.17], '#f2e4dc', [0.14, 0.08, -0.04], [0, 1, 0]), rock([0.16, 0.09, 0.14], '#ffffff', [0, 0.18, 0.02], [0, 2, 0])],
  pollo: () => [ball([0.2, 0.15, 0.26], '#ffffff', [-0.05, 0.13, 0], [0, 0.6, 0], 10), tube(0.05, 0.05, 0.3, '#fff5e1', [0.18, 0.1, 0.22], [Math.PI / 2, 0.7, 0], 6), ball(0.07, '#fff5e1', [0.28, 0.1, 0.34], [0, 0, 0], 6)],
  elote: () => [tube(0.12, 0.15, 0.62, '#ffffff', [0, 0.15, 0], [0, 0, Math.PI / 2], 9), ...[0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((k) => box([0.09, 0.05, 0.09], '#fff2c0', [-0.21 + i * 0.13, 0.28, -0.1 + k * 0.1]))), ...[-1, 1].map((s) => box([0.26, 0.05, 0.2], '#3f9a4a', [0.36, 0.13, s * 0.1], [0, s * 0.4, 0.2]))],
  queso: () => [0, 1, 2, 3, 4].map((i) => box([0.36, 0.05, 0.06], i % 2 ? '#ffd23a' : '#ffc21a', [((i * 3) % 5) * 0.05 - 0.1, 0.06 + i * 0.025, i * 0.07 - 0.14], [0, i * 0.7, 0.1])),
  tomate: () => [-1, 1].flatMap((s) => [tube(0.16, 0.16, 0.06, '#e5262b', [s * 0.12, 0.08 + (s + 1) * 0.03, s * 0.05], [0.15, 0, s * 0.2], 12), tube(0.12, 0.12, 0.065, '#ff7a5c', [s * 0.12, 0.085 + (s + 1) * 0.03, s * 0.05], [0.15, 0, s * 0.2], 10)]),
  aguacate: () => [-1, 1].flatMap((s) => [ball([0.11, 0.06, 0.2], '#2f7d3b', [s * 0.13, 0.08, 0], [0, s * 0.4, 0], 10), ball([0.085, 0.05, 0.165], '#d6e27a', [s * 0.13, 0.11, 0], [0, s * 0.4, 0], 10)]),
  cebolla: () => [-1, 0, 1].flatMap((s) => [tube(0.13, 0.13, 0.045, '#b04aa2', [s * 0.13, 0.08 + (s + 1) * 0.03, s * 0.08], [0.1, 0, s * 0.2], 12), tube(0.1, 0.1, 0.05, '#fbe9fa', [s * 0.13, 0.082 + (s + 1) * 0.03, s * 0.08], [0.1, 0, s * 0.2], 12)]),
  chile: () => [-1, 1].flatMap((s) => [cone(0.08, 0.38, '#38a83c', [s * 0.1, 0.1, 0.04], [Math.PI / 2, 0, s * 0.4], 7), tube(0.025, 0.025, 0.1, '#1f6a2a', [s * 0.14, 0.1, -0.18], [Math.PI / 2, 0, 0], 5)]),
};
/** De cruda a hecha y de hecha a carbón. */
export const COOK: Record<'carne' | 'pollo' | 'elote', readonly [string, string]> = { carne: ['#ff8a90', '#8a4526'], pollo: ['#ffd9cf', '#e0913a'], elote: ['#fff0a0', '#ffb81f'] };

/** Lo que corona cada puesto. */
const TOPPERS: Record<string, () => Part[]> = {
  taco: () => [tube(0.75, 0.75, 0.16, '#e8b04a', [0, 0.1, -0.2], [Math.PI / 2, 0, 0], 20), ball([0.62, 0.3, 0.16], '#38a83c', [0, 0.62, 0]), ball(0.17, '#e5262b', [-0.3, 0.75, 0.05]), ball(0.17, '#ffc21a', [0.25, 0.8, 0.05]), tube(0.75, 0.75, 0.16, '#f7cd6b', [0, 0, 0.2], [Math.PI / 2, 0, 0], 20), ...[-1, 1].map((s) => ball([0.08, 0.12, 0.05], INK, [s * 0.22, 0.32, 0.3])), ball([0.14, 0.07, 0.04], '#a3203a', [0, 0.12, 0.3])],
  cactus: () => [tube(0.32, 0.36, 1.2, '#38a060', [0, 0.6, 0]), ball(0.32, '#38a060', [0, 1.2, 0]), ...[-1, 1].flatMap((s) => [ball(0.18, '#38a060', [s * 0.45, 0.7, 0]), tube(0.17, 0.17, 0.4, '#38a060', [s * 0.55, 0.9, 0]), ball(0.17, '#38a060', [s * 0.55, 1.1, 0])]), ball(0.18, '#ff5c9a', [0.1, 1.52, 0]), ...[-1, 1].map((s) => ball([0.06, 0.09, 0.05], INK, [s * 0.13, 1, 0.31]))],
  sombrero: () => [tube(1.1, 0.95, 0.12, '#f1d08a', [0, 0.35, 0], [0, 0, 0], 22), tube(1.14, 1.12, 0.08, '#e5262b', [0, 0.42, 0], [0, 0, 0], 22), tube(0.26, 0.45, 0.7, '#f1d08a', [0, 0.75, 0]), tube(0.45, 0.47, 0.14, '#e5262b', [0, 0.5, 0]), ...[-1, 1].map((s) => ball([0.36, 0.13, 0.12], INK, [s * 0.32, 0.08, 0.35], [0, 0, s * 0.35]))],
  chile: () => [cone(0.34, 1.3, '#e5262b', [0, 0.65, 0], [Math.PI, 0, 0.25], 12), ball(0.34, '#e5262b', [-0.17, 1.28, 0]), tube(0.06, 0.08, 0.35, '#38a83c', [-0.24, 1.7, 0], [0, 0, 0.3]), ...[-1, 1].map((s) => ball([0.06, 0.1, 0.05], INK, [s * 0.12 - 0.13, 1.15, 0.31]))],
  pez: () => [ball([0.8, 0.48, 0.24], '#35c7e0', [0, 0.55, 0], [0, 0, 0], 16), cone(0.42, 0.6, '#ff8a3c', [-0.95, 0.55, 0], [0, 0, -Math.PI / 2], 4), cone(0.26, 0.4, '#ff8a3c', [0, 1.05, 0], [0, 0, 0], 4), ball([0.12, 0.14, 0.06], '#ffffff', [0.45, 0.68, 0.2]), ball([0.06, 0.08, 0.05], INK, [0.48, 0.68, 0.25])],
  calavera: () => [ball([0.6, 0.55, 0.5], '#ffffff', [0, 0.78, 0], [0, 0, 0], 16), box([0.56, 0.4, 0.5], '#ffffff', [0, 0.28, 0.08]), ...[-1, 1].flatMap((s) => [ball([0.17, 0.18, 0.1], INK, [s * 0.23, 0.76, 0.43]), ...[0, 1, 2, 3, 4].map((i) => ball(0.055, s > 0 ? '#ff5c9a' : '#00a19a', [s * 0.23 + Math.cos(i * 1.26) * 0.22, 0.76 + Math.sin(i * 1.26) * 0.23, 0.43], [0, 0, 0], 6))]), cone(0.07, 0.12, INK, [0, 0.55, 0.5], [0, 0, 0], 3), ...[-2, -1, 0, 1, 2].map((i) => box([0.03, 0.2, 0.02], INK, [i * 0.1, 0.24, 0.34])), ball(0.13, '#ffb43a', [0, 1.15, 0.35])],
  lucha: () => [ball([0.6, 0.66, 0.55], '#1f4fd8', [0, 0.7, 0], [0, 0, 0], 16), ...[-1, 1].flatMap((s) => [ball([0.22, 0.18, 0.1], '#ffc72c', [s * 0.24, 0.8, 0.47], [0, 0, s * 0.4]), ball([0.1, 0.1, 0.08], '#ffffff', [s * 0.22, 0.79, 0.53])]), ball([0.24, 0.14, 0.1], '#ffc72c', [0, 0.42, 0.48]), cone(0.18, 0.5, '#ffc72c', [0, 1.2, 0.38], [0.3, 0, 0], 4)],
  sol: () => [tube(0.6, 0.6, 0.2, '#ffc72c', [0, 0.75, 0], [Math.PI / 2, 0, 0], 20), ...Array.from({ length: 12 }, (_, i) => cone(0.15, 0.4, i % 2 ? '#ff8a3c' : '#ffc72c', [Math.cos(i * 0.5236) * 0.8, 0.75 + Math.sin(i * 0.5236) * 0.8, 0], [0, 0, i * 0.5236 - Math.PI / 2], 4)), ...[-1, 1].map((s) => ball([0.07, 0.1, 0.05], INK, [s * 0.2, 0.85, 0.12])), ball([0.2, 0.08, 0.04], '#c4176a', [0, 0.58, 0.12])],
};
export const topper = (skin: string) => fuse((TOPPERS[skin] ?? TOPPERS.taco!)());

const picado = (color: string): Part[] => [box([0.95, 0.5, 0.02], color, [0, -0.28, 0]), ...[-0.32, 0, 0.32].map((x) => cone(0.17, 0.2, color, [x, -0.6, 0], [Math.PI, Math.PI / 4, 0], 4)), ...[-0.25, 0, 0.25].map((x) => ball([0.07, 0.07, 0.02], INK, [x, -0.26, 0], [0, 0, 0], 6))];
const house = (): Part[] => [box([4.4, 4.6, 2], '#ffffff', [0, 2.3, 0]), box([4.7, 0.3, 2.3], CREAM, [0, 4.7, 0]), box([1, 2, 0.1], WOOD, [-1.2, 1, 1.02]), ...[[0.8, 1.5], [0.8, 3.5], [-1.2, 3.5]].flatMap(([x, y]) => [box([1.1, 1.1, 0.08], CREAM, [x!, y!, 1.01]), box([0.85, 0.85, 0.1], '#3f6f9a', [x!, y!, 1.03]), box([1.3, 0.16, 0.4], '#c0522e', [x!, y! - 0.62, 1.15]), ...[-0.35, 0, 0.35].map((k) => ball(0.16, k ? '#ff5c9a' : '#ffc72c', [x! + k, y! - 0.45, 1.2], [0, 0, 0], 7))])];
const palm = (): Part[] => [...[0, 1, 2, 3, 4].map((i) => tube(0.16, 0.2, 1.1, i % 2 ? '#a5703f' : '#94623a', [i * i * 0.05, 0.5 + i * 1, 0], [0, 0, -0.08 * i], 7)), ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [box([1.3, 0.07, 0.42], '#2f9a5a', [0.85 + Math.cos(i * 0.9) * 0.7, 5.15, Math.sin(i * 0.9) * 0.7], [0, -i * 0.9, 0.12]), box([1.1, 0.07, 0.34], '#45b56e', [0.85 + Math.cos(i * 0.9) * 1.7, 4.85, Math.sin(i * 0.9) * 1.7], [0, -i * 0.9, -0.5])])];

const FLOOR = -1.55;
type Bit = 'block' | 'shine' | 'tray' | 'tortilla' | 'shell' | 'front' | 'board' | 'glass' | 'juice' | 'straw' | 'house' | 'picado' | 'palm' | 'umbrella' | 'bulb' | 'gondola' | 'wheel' | 'star' | 'steam' | 'smile' | 'frown' | 'ring' | 'coin' | 'tent' | 'shadow' | 'heart' | 'sun';

export class Stand extends World {
  readonly bits: Record<Bit, Batch>;
  readonly people: Batch[];
  readonly special = {} as Record<Exclude<GuestKind, 'n'>, Batch>;
  readonly food = {} as Record<Food, Batch>;
  private readonly all: Batch[];

  constructor(place: number) {
    super({ mood: MOODS[place]!, near: 40, far: 90, sun: [-7, 13, 9], shadow: 13 });
    const s = this.scene;
    const shine = { material: bright(), shadow: false } as const;
    this.people = PEOPLE.map((parts) => new Batch(s, fuse(parts()), 8));
    for (const kind of Object.keys(SPECIAL) as Exclude<GuestKind, 'n'>[]) this.special[kind] = new Batch(s, fuse(SPECIAL[kind]()), 4);
    for (const food of Object.keys(FOOD) as Food[]) this.food[food] = new Batch(s, fuse(FOOD[food]()), 40);
    this.bits = {
      block: new Batch(s, fuse([box([1, 1, 1], '#ffffff')]), 420), shine: new Batch(s, fuse([box([1, 1, 1], '#ffffff')]), 60, shine),
      tray: new Batch(s, fuse([box([1.06, 0.1, 0.96], '#e8e4ee', [0, 0.05, 0]), ...[-1, 1].flatMap((k) => [box([0.08, 0.3, 0.96], '#ffffff', [k * 0.5, 0.15, 0]), box([1.06, 0.3, 0.08], '#ffffff', [0, 0.15, k * 0.45])])]), 12),
      tortilla: new Batch(s, fuse([tube(0.4, 0.4, 0.05, '#f7cd6b', [0, 0, 0], [0, 0, 0], 18), ...[[0.15, 0.1], [-0.18, 0.12], [0.02, -0.2], [-0.1, -0.08]].map(([x, z]) => ball([0.06, 0.02, 0.05], '#d99a3c', [x!, 0.025, z!], [0, 0, 0], 6))]), 30),
      shell: new Batch(s, fuse([tube(0.72, 0.72, 0.08, '#e8b04a', [0, 0.08, 0], [0, 0, 0], 22)]), 6),
      front: new Batch(s, fuse([tube(0.72, 0.72, 0.09, '#f7cd6b', [0, 0, 0], [Math.PI / 2, 0, 0], 22), ...[[0.3, 0.2], [-0.35, 0.3], [0.05, 0.45], [-0.1, 0.1]].map(([x, y]) => ball([0.09, 0.06, 0.02], '#dfa23c', [x!, y!, 0.05], [0, 0, 0], 6))]), 8),
      board: new Batch(s, fuse([tube(0.92, 0.92, 0.09, '#b97648', [0, 0.05, 0], [0, 0, 0], 26), tube(0.8, 0.8, 0.1, '#d99a62', [0, 0.055, 0], [0, 0, 0], 26)]), 4),
      glass: new Batch(s, fuse([tube(0.27, 0.21, 0.78, '#ffffff', [0, 0.39, 0], [0, 0, 0], 16)]), 6, { material: bright(0.35), shadow: false }),
      juice: new Batch(s, fuse([tube(0.235, 0.18, 0.7, '#ffffff', [0, 0.35, 0], [0, 0, 0], 16)]), 6), straw: new Batch(s, fuse([tube(0.03, 0.03, 0.9, '#ffffff', [0.05, 0.7, 0], [0, 0, -0.2], 6)]), 6),
      house: new Batch(s, fuse(house()), 9), picado: new Batch(s, fuse(picado('#ffffff')), 40, { shadow: false }), palm: new Batch(s, fuse(palm()), 8),
      umbrella: new Batch(s, fuse([tube(0.05, 0.05, 2.4, '#ffffff', [0, 1.2, 0]), cone(1.5, 0.7, '#e5262b', [0, 2.5, 0], [0, 0, 0], 10), box([0.7, 0.1, 1.6], '#ffc72c', [1.5, 0.06, 0])]), 6),
      bulb: new Batch(s, fuse([ball(0.13, '#ffffff', [0, 0, 0], [0, 0, 0], 8)]), 90, shine),
      wheel: new Batch(s, fuse([...Array.from({ length: 16 }, (_, i) => box([1.62, 0.12, 0.12], i % 2 ? '#ff5c9a' : '#ffc72c', [Math.cos(i * 0.3927) * 4, Math.sin(i * 0.3927) * 4, 0], [0, 0, i * 0.3927 + Math.PI / 2])), ...Array.from({ length: 8 }, (_, i) => box([8, 0.08, 0.08], '#8fd8ff', [0, 0, 0], [0, 0, i * 0.3927]))]), 1, shine),
      gondola: new Batch(s, fuse([box([0.7, 0.5, 0.5], '#ffffff', [0, -0.5, 0]), cone(0.5, 0.3, CREAM, [0, -0.05, 0], [0, 0, 0], 6)]), 8),
      tent: new Batch(s, fuse([...Array.from({ length: 10 }, (_, i) => box([0.68, 2.2, 0.3], i % 2 ? '#e5262b' : CREAM, [Math.sin(i * 0.628) * 1.05, 1.1, Math.cos(i * 0.628) * 1.05], [0, i * 0.628, 0])), cone(1.7, 1.5, '#e5262b', [0, 2.9, 0], [0, 0, 0], 10), ball(0.16, '#ffc72c', [0, 3.75, 0])]), 6),
      star: new Batch(s, fuse([ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 5)]), 60, shine), steam: new Batch(s, fuse([rock(1, '#ffffff')]), 30, { material: bright(0.4), shadow: false }),
      smile: new Batch(s, fuse([0, 1, 2, 3, 4].map((i) => box([0.085, 0.045, 0.04], INK, [(i - 2) * 0.07, Math.abs(i - 2) ** 1.6 * 0.022, 0], [0, 0, (i - 2) * 0.35]))), 8, { shadow: false }), frown: new Batch(s, fuse([...[0, 1, 2, 3, 4].map((i) => box([0.085, 0.045, 0.04], INK, [(i - 2) * 0.06, -(Math.abs(i - 2) ** 1.6) * 0.022, 0], [0, 0, -(i - 2) * 0.35])), ...[-1, 1].map((k) => box([0.2, 0.05, 0.04], INK, [k * 0.21, 0.42, 0], [0, 0, k * 0.4]))]), 8, { shadow: false }),
      ring: new Batch(s, fuse(Array.from({ length: 24 }, (_, i) => box([0.24, 0.03, 0.1], '#ffffff', [Math.cos(i * 0.2618) * 0.86, 0, Math.sin(i * 0.2618) * 0.86], [0, -i * 0.2618 + Math.PI / 2, 0]))), 6, shine),
      coin: new Batch(s, fuse([tube(0.2, 0.2, 0.06, '#ffc72c', [0, 0, 0], [0, 0, 0], 14), tube(0.13, 0.13, 0.07, '#ffe28a', [0, 0, 0], [0, 0, 0], 12)]), 30),
      shadow: new Batch(s, fuse([tube(0.7, 0.7, 0.02, INK, [0, 0, 0], [0, 0, 0], 16)]), 8, { material: bright(0.25), shadow: false }),
      heart: new Batch(s, fuse([ball(0.13, '#ff3b6a', [-0.09, 0.05, 0], [0, 0, 0], 8), ball(0.13, '#ff3b6a', [0.09, 0.05, 0], [0, 0, 0], 8), cone(0.2, 0.3, '#ff3b6a', [0, -0.12, 0], [Math.PI, 0, 0], 8)]), 24, shine),
      sun: new Batch(s, fuse([tube(1, 1, 0.1, '#fff0b8', [0, 0, 0], [Math.PI / 2, 0, 0], 30)]), 1, shine),
    };
    this.all = [...Object.values(this.bits), ...Object.values(this.food), ...Object.values(this.special), ...this.people];
  }

  person(kind: GuestKind, look: number) {
    return kind === 'n' ? this.people[look % this.people.length]! : this.special[kind];
  }

  /** El sitio: barrio, playa o feria. */
  backdrop(place: number, time: number) {
    const { bits } = this;
    const { block } = bits;
    const flags = ['#ffc72c', '#00a19a', '#ff6a2b', '#fff5e1', '#c4176a', '#7a3bd1'];
    for (const [k, z, y] of [[0, -4.2, 5.1], [1, -7, 5.9]] as const) for (let i = -8; i <= 8; i++) {
      const sag = (Math.abs((i + 40) % 6) - 3) ** 2 * 0.05;
      const x = i * 1.15 + k * 0.5;
      if (place === 2) bits.bulb.put(x, y + sag - 0.4, z, { color: flags[(i + 12) % 6]!, s: 0.9 + Math.sin(time * 3 + i * 2) * 0.2 });
      bits.picado.put(x, y + sag, z, { rx: Math.sin(time * 1.7 + i + k) * 0.16, color: flags[(i + 12 + k) % 6]! });
    }
    if (place === 0) {
      block.put(0, FLOOR - 0.5, -8, { sx: 60, sy: 1, sz: 24, color: '#e8b98a' });
      for (let i = -9; i <= 9; i++) block.put(i * 1.6, FLOOR + 0.02, -5.6 + (i % 2) * 0.1, { sx: 1.45, sy: 0.06, sz: 1.4, color: i % 2 ? '#d99f72' : '#cf9468' });
      ['#ff8a5c', '#ffd05a', '#4fc0b4', '#ff7fa8', '#8f9af0', '#ffb04a', '#5fc58a'].forEach((color, i) => bits.house.put((i - 3) * 4.7, FLOOR, -11 - (i % 2) * 0.8, { sy: 1 + ((i * 3) % 4) * 0.1, color }));
      block.put(3.2, FLOOR + 4, -19, { sx: 3, sy: 11, sz: 3, color: '#fff0d8' });
      bits.tent.put(3.2, FLOOR + 9.2, -19, { s: 1.2 });
    } else if (place === 1) {
      block.put(0, FLOOR - 0.5, -4, { sx: 70, sy: 1, sz: 16, color: '#ffe0a0' });
      block.put(0, FLOOR - 0.52, -40, { sx: 160, sy: 1, sz: 62, color: '#22b0b8' });
      for (let i = 0; i < 9; i++) block.put(((i * 5.7 + time * 0.5) % 44) - 22, FLOOR + 0.03, -14 - (i % 4) * 3.2, { sx: 3, sy: 0.04, sz: 0.14, color: '#d8fff8' });
      block.put(0, FLOOR + 0.02, -12 + Math.sin(time) * 0.2, { sx: 70, sy: 0.06, sz: 0.5, color: '#ffffff' });
      bits.sun.put(-6, 5.5, -60, { s: 6 });
      for (const [x, z, ry] of [[-6.5, -8, 0.4], [6.6, -7.5, 2.6], [9, -10, 1], [-10.5, -10, 3]] as const) bits.palm.put(x, FLOOR, z, { ry });
      for (const [x, z] of [[-3.6, -9.6], [0.4, -10.2], [4.2, -9.2]] as const) bits.umbrella.put(x, FLOOR, z);
      const boat = Math.sin(time * 0.12) * 9;
      block.put(boat, FLOOR + 0.5 + Math.sin(time * 1.4) * 0.08, -26, { sx: 3, sy: 0.8, sz: 1.2, color: '#e5262b' });
      bits.picado.put(boat, FLOOR + 4.2, -26, { s: 3, color: '#ffffff' });
    } else {
      block.put(0, FLOOR - 0.5, -14, { sx: 70, sy: 1, sz: 32, color: '#5a3470' });
      for (let i = 0; i < 40; i++) bits.star.put(((i * 37) % 80) - 40, 9 + ((i * 17) % 24), -50, { s: 0.09 + Math.abs(Math.sin(time * 1.4 + i)) * 0.11 });
      const [wx, wy, wz] = [5.4, 4.6, -16];
      bits.wheel.put(wx, wy, wz, { rz: time * 0.18, s: 1.15 });
      for (let i = 0; i < 8; i++) {
        const a = time * 0.18 + i * 0.7854;
        bits.gondola.put(wx + Math.cos(a) * 4.6, wy + Math.sin(a) * 4.6, wz + 0.2, { color: flags[i % 6]! });
      }
      for (const s of [-1, 1]) block.put(wx + s * 1.5, wy - 3, wz - 0.3, { sx: 0.25, sy: 7, sz: 0.25, rz: s * 0.45, color: '#7a4a96' });
      for (const [x, z, k] of [[-8.6, -11, 1.4], [-3.8, -12.5, 1.6], [0.6, -13, 1.2], [10.6, -11, 1.4]] as const) bits.tent.put(x, FLOOR, z, { s: k });
      for (let i = 0; i < 14; i++) bits.bulb.put(-11 + i * 1.7, 2.7 + Math.sin(i * 1.4) * 0.5, -10, { color: i % 2 ? '#ffe28a' : '#ff8ac0', s: 1.2 });
    }
  }

  begin() {
    for (const batch of this.all) batch.begin();
  }
  flush() {
    for (const batch of this.all) batch.flush();
  }
}
export { FLOOR, model };
