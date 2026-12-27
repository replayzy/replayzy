import { Group } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { PALETTES } from './bag';

const W = '#ffffff';
const INK = '#2a2430';
export const MOODS: readonly Mood[] = [
  { sky: '#a8dcf4', above: '#ffffff', below: '#f0dcb8', sun: '#fff6dc', ambient: 1.95, power: 2 },
  { sky: '#ffc89a', above: '#fff4e0', below: '#f0a878', sun: '#ffe0b0', ambient: 1.9, power: 2 },
  { sky: '#8a8ae0', above: '#f0ecff', below: '#a088c8', sun: '#ffe4d0', ambient: 1.95, power: 1.8 },
];
export const HOUSES = [
  { name: 'La casa de los limones', wall: '#ffd86a', trim: '#ffffff' },
  { name: 'La pastelería', wall: '#ffa8b4', trim: '#fff4e0' },
  { name: 'La escuela de fado', wall: '#a4d8c0', trim: '#ffffff' },
  { name: 'La estación', wall: '#f4ecd8', trim: '#4a86c8' },
  { name: 'El balcón de Amalia', wall: '#ff9a6a', trim: '#fff0d0' },
  { name: 'El palacete', wall: '#b8b0f0', trim: '#ffe08a' },
] as const;
const FACE: [number, number, number] = [Math.PI / 2, 0, 0];
const disc = (r: number, color: string, x: number, y: number, z: number, sides = 16): Part => tube(r, r, 0.05, color, [x, y, z], FACE, sides);
const gem = (size: number, color: string, z: number): Part => box([size, size, 0.05], color, [0, 0, z], [0, 0, Math.PI / 4]);

/** Los cuatro dibujos del taller, en relieve y con los colores de la colección. */
function tiles([base, main, light, accent]: readonly [string, string, string, string]): Part[][] {
  const slab = (color: string): Part => box([0.95, 0.95, 0.34], color);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  return [
    [slab(base), ...corners.flatMap(([x, y]) => [disc(0.17, main, x * 0.27, y * 0.27, 0.17), disc(0.08, accent, x * 0.27, y * 0.27, 0.19)]), gem(0.24, main, 0.18), ...[0, 1].map((k) => box([0.86, 0.05, 0.04], light, [0, 0, 0.165], [0, 0, k * Math.PI / 2]))],
    [slab(base), ...[0, 1, 2, 3].map((i) => ball([0.27, 0.12, 0.07], i % 2 ? main : light, [Math.cos(i * 1.571 + 0.785) * 0.27, Math.sin(i * 1.571 + 0.785) * 0.27, 0.17], [0, 0, i * 1.571 + 0.785])), ...[0, 1, 2, 3].map((i) => disc(0.07, main, Math.cos(i * 1.571) * 0.37, Math.sin(i * 1.571) * 0.37, 0.17, 10)), disc(0.13, accent, 0, 0, 0.21)],
    [slab(main), ...corners.map(([x, y]) => disc(0.15, light, x * 0.3, y * 0.3, 0.17)), disc(0.25, base, 0, 0, 0.18, 20), disc(0.14, main, 0, 0, 0.2), disc(0.06, accent, 0, 0, 0.22, 10)],
    [slab(accent), gem(0.62, base, 0.17), gem(0.36, main, 0.19), disc(0.07, base, 0, 0, 0.21, 10), ...corners.map(([x, y]) => disc(0.07, main, x * 0.36, y * 0.36, 0.17, 10))],
  ];
}

export class Cat {
  readonly group = new Group();
  readonly tail = new Group();
  constructor() {
    const fur = '#3a3440';
    this.group.add(model(fuse([
      ball([0.62, 0.42, 0.4], fur, [0, 0.55, 0]), ball([0.3, 0.26, 0.2], W, [0.36, 0.45, 0.24]), ball([0.42, 0.38, 0.38], fur, [0.62, 1.06, 0.08]), ball([0.22, 0.15, 0.14], W, [0.68, 0.94, 0.38]), ball([0.06, 0.045, 0.04], '#ff8aa0', [0.7, 1, 0.52]),
      ...[-1, 1].flatMap((k) => [cone(0.15, 0.3, fur, [0.62 + k * 0.23, 1.46, 0.06], [0, 0, -k * 0.2], 4), cone(0.08, 0.17, '#ff9ab0', [0.62 + k * 0.23, 1.43, 0.13], [0, 0, -k * 0.2], 4), ball([0.1, 0.12, 0.05], '#ffe04a', [0.68 + k * 0.17, 1.13, 0.4]), ball([0.045, 0.09, 0.03], INK, [0.69 + k * 0.17, 1.13, 0.45]), ball([0.11, 0.26, 0.12], fur, [-0.32, 0.2, k * 0.18]), ball([0.11, 0.26, 0.12], fur, [0.36, 0.2, k * 0.18]), ball([0.13, 0.08, 0.14], W, [-0.3, 0.05, k * 0.18 + 0.02]), ball([0.13, 0.08, 0.14], W, [0.4, 0.05, k * 0.18 + 0.02])]),
      tube(0.3, 0.3, 0.09, '#e8404a', [0.52, 0.8, 0.06], [0, 0, 0.35], 14), ball(0.09, '#ffd23e', [0.66, 0.72, 0.34]),
    ])));
    this.tail.add(model(fuse([0, 1, 2, 3, 4, 5].map((i) => ball(0.13 - i * 0.006, i > 4 ? W : fur, [-0.12 * i, 0.17 * i + Math.sin(i) * 0.04, 0])))));
    this.tail.position.set(-0.52, 0.66, 0);
    this.group.add(this.tail);
  }
}

export class Street extends World {
  readonly bits;
  readonly tiles: Batch[];
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 50, far: 130, sun: [-7, 10, 15], shadow: 15 });
    const palette = PALETTES[skin] ?? PALETTES.lisboa!;
    const [, main, light, accent] = palette;
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const plaque = disc(0.4, W, 0, 0, 0.21, 22);
    this.tiles = [...tiles(palette).map((parts) => batch(parts, 120)), batch([box([0.95, 0.95, 0.24], '#c8a088'), ...([[-0.22, 0.24], [0.26, 0.24], [0, 0], [-0.26, -0.24], [0.22, -0.24]] as const).map(([x, y]) => box([0.42, 0.2, 0.05], '#b0644a', [x, y, 0.13]))], 24)];
    this.bits = {
      block: batch([box([1, 1, 1], W)], 260), flash: batch([box([0.98, 0.98, 0.1], W)], 80, glow(0.8)), hint: batch([box([0.9, 0.9, 0.06], W)], 70, glow(0.55)),
      sol: batch([plaque, disc(0.19, '#ffb81e', 0, 0, 0.25, 18), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone(0.065, 0.13, '#ff8a2a', [Math.cos(i * 0.785) * 0.28, Math.sin(i * 0.785) * 0.28, 0.24], [0, 0, i * 0.785 - 1.571], 4)), ...[-1, 1].map((k) => ball([0.025, 0.035, 0.02], INK, [k * 0.07, 0.03, 0.28])), box([0.11, 0.025, 0.02], INK, [0, -0.07, 0.28])], 80),
      pez: batch([plaque, ball([0.24, 0.14, 0.07], '#2a9ad8', [0.05, 0, 0.25]), cone(0.14, 0.18, '#2a9ad8', [-0.25, 0, 0.25], [0, 0, -1.571], 4), ball([0.09, 0.05, 0.04], '#8ad8ff', [0.02, -0.02, 0.31]), ball(0.035, W, [0.18, 0.04, 0.31]), ball(0.018, INK, [0.19, 0.04, 0.34]), cone(0.07, 0.1, '#1a78b8', [0.02, 0.16, 0.25], [0, 0, 0], 4)], 80),
      gallo: batch([plaque, ball([0.17, 0.13, 0.07], INK, [-0.02, -0.07, 0.25]), ball([0.08, 0.14, 0.06], INK, [0.12, 0.08, 0.25], [0, 0, -0.2]), ...[0, 1, 2].map((i) => ball([0.045, 0.045, 0.04], '#e8303a', [0.07 + i * 0.055, 0.24 - i * 0.02, 0.25])), cone(0.04, 0.09, '#ffb81e', [0.25, 0.11, 0.25], [0, 0, -1.571], 4), ...[0, 1, 2].map((i) => ball([0.045, 0.15, 0.04], (['#e8303a', '#2a9ad8', '#ffb81e'] as const)[i]!, [-0.17 - i * 0.045, 0.06 - i * 0.05, 0.25], [0, 0, 0.4 + i * 0.35])), ball([0.045, 0.05, 0.03], '#e8303a', [-0.02, -0.07, 0.31]), ball(0.02, W, [0.14, 0.13, 0.31])], 80),
      hammer: batch([tube(0.09, 0.09, 1, '#c88a4a', [0, -0.2, 0], [0, 0, 0], 10), box([0.8, 0.36, 0.34], '#7a8498', [0, 0.38, 0]), box([0.1, 0.4, 0.38], '#a8b4c8', [0.38, 0.38, 0])], 2), turn: batch([...Array.from({ length: 9 }, (_, i) => box([0.24, 0.15, 0.2], W, [Math.sin(i * 0.6) * 0.45, Math.cos(i * 0.6) * 0.45, 0], [0, 0, -i * 0.6])), cone(0.25, 0.36, W, [Math.sin(5.55) * 0.45, Math.cos(5.55) * 0.45, 0], [0, 0, 2.5], 4)], 2), swap: batch([-1, 1].flatMap((k) => [box([0.62, 0.15, 0.2], W, [-k * 0.08, k * 0.22, 0]), cone(0.23, 0.32, W, [k * 0.38, k * 0.22, 0], [0, 0, -k * 1.571], 4)]), 2), button: batch([tube(0.95, 1, 0.3, W, [0, 0, 0], FACE, 28), tube(0.82, 0.82, 0.32, main, [0, 0, 0.02], FACE, 28)], 4),
      frame: batch([box([9, 9, 0.5], main), box([8.7, 8.7, 0.52], accent), box([8.3, 8.3, 0.54], light)], 1), socket: batch([box([0.94, 0.94, 0.12], W)], 64), sign: batch([box([1, 1.5, 0.3], '#8a5a3a'), box([0.97, 1.26, 0.34], '#fdf6e4')], 1), plank: batch([box([1, 0.24, 1.3], '#c88a4a'), box([1, 0.06, 1.34], '#e0a868', [0, 0.1, 0])], 6), pole: batch([tube(0.09, 0.09, 1, '#9aa4b4')], 12), pot: batch([tube(0.42, 0.3, 0.6, '#c86a3a', [0, 0.3, 0], [0, 0, 0], 14), ball([0.5, 0.42, 0.45], '#4a9a4a', [0, 0.85, 0]), ...[0, 1, 2, 3, 4].map((i) => ball(0.13, i % 2 ? '#ff5a78' : '#ffffff', [Math.cos(i * 1.3) * 0.36, 0.9 + Math.sin(i * 2.1) * 0.2, 0.36]))], 8), pane: batch([box([1.7, 2.6, 0.2], W), box([1.35, 2.2, 0.24], '#5a9ac8'), box([0.1, 2.2, 0.28], W), box([1.35, 0.1, 0.28], W, [0, 0.3, 0]), box([2, 0.24, 0.6], W, [0, -1.4, 0.1])], 20), roof: batch([box([1, 0.5, 2.2], '#d8623a', [0, 0, 0.2]), ...Array.from({ length: 9 }, (_, i) => tube(0.055, 0.055, 2.4, '#b84a2a', [-0.45 + i * 0.112, 0.25, 0.2], FACE, 8))], 6), flag: batch([cone(0.34, 0.62, W, [0, -0.3, 0], [Math.PI, 0, 0], 3)], 40), cloud: batch([ball([1.6, 0.9, 0.5], W), ball([1.1, 0.7, 0.5], W, [1.3, -0.15, 0]), ball([1.1, 0.6, 0.5], W, [-1.4, -0.2, 0])], 5, glow()), tram: batch([box([6, 2.5, 2], '#ffc82e', [0, 1.7, 0]), box([6.1, 0.8, 2.05], '#f4f0e0', [0, 0.9, 0]), ...[-2, -0.7, 0.7, 2].map((x) => box([1, 1, 2.1], '#5a9ac8', [x, 2.1, 0])), box([6.4, 0.3, 2.3], '#a83a2a', [0, 3.05, 0]), ...[-1.8, 1.8].map((x) => tube(0.45, 0.45, 2.1, INK, [x, 0.4, 0], FACE, 14))], 1),
    };
  }
  begin() { for (const b of [...this.tiles, ...Object.values(this.bits)]) b.begin(); }
  flush() { for (const b of [...this.tiles, ...Object.values(this.bits)]) b.flush(); }
}
