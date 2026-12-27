import { Group, Mesh, MeshLambertMaterial, ExtrudeGeometry, Shape } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Point } from './sky';

const W = '#ffffff';
const INK = '#141c3a';
const FACE: [number, number, number] = [Math.PI / 2, 0, 0];
export const MOODS: readonly Mood[] = [
  { sky: '#1c2a6a', above: '#dce4ff', below: '#5a5aa8', sun: '#fff0d8', ambient: 1.9, power: 1.9 },
  { sky: '#0f3a62', above: '#d8f4ff', below: '#3a7aa0', sun: '#f0faff', ambient: 1.9, power: 1.9 },
  { sky: '#46245e', above: '#ffe4f0', below: '#a05a70', sun: '#ffe4c0', ambient: 1.9, power: 1.9 },
  { sky: '#123c4a', above: '#e0fff4', below: '#4a80a0', sun: '#f4fffa', ambient: 1.9, power: 1.9 },
];
export const SKIES = [
  { name: 'Cielo del bosque', ground: '#2f5a5a', hill: '#24406a', deep: '#1f2f62' },
  { name: 'Cielo del mar', ground: '#e0c890', hill: '#1f6a92', deep: '#16507a' },
  { name: 'Cielo del desierto', ground: '#c8784a', hill: '#8a4a6a', deep: '#6a3868' },
  { name: 'Cielo del norte', ground: '#dcecf8', hill: '#5a94b0', deep: '#2f6480' },
] as const;

const ears = (color: string, inner: string, tall = 0.42): Part[] => [-1, 1].flatMap((k) => [cone(0.2, tall, color, [k * 0.38, 2.12, 0], [0, 0, -k * 0.25], 4), cone(0.11, tall * 0.6, inner, [k * 0.37, 2.1, 0.09], [0, 0, -k * 0.25], 4)]);
const cap = (color: string, trim: string): Part[] => [tube(0.52, 0.6, 0.18, trim, [0, 2.04, 0], [0, 0, 0], 18), cone(0.52, 0.9, color, [0.1, 2.5, 0], [0, 0, -0.25], 14), cone(0.26, 0.6, color, [0.42, 2.72, 0], [0, 0, -1.5], 10), ball(0.15, W, [0.74, 2.68, 0])];
const LOOKS: Record<string, { fur: string; belly: string; extra: () => Part[] }> = {
  liron: { fur: '#c89a6a', belly: '#fff0d8', extra: () => [...[-1, 1].flatMap((k) => [ball([0.26, 0.28, 0.1], '#c89a6a', [k * 0.5, 2, -0.05]), ball([0.17, 0.19, 0.08], '#ffb8a8', [k * 0.5, 2, 0.02])]), ball(0.08, '#5a3a2a', [0, 1.52, 0.62]), ball([0.6, 0.2, 0.2], '#a87a4a', [0.75, 0.3, -0.35], [0, 0.4, 0.4]), ...cap('#5a7ae0', '#ffe08a')] },
  buho: { fur: '#a8764a', belly: '#ffe8c0', extra: () => [...[-1, 1].flatMap((k) => [ball([0.27, 0.28, 0.1], '#ffe8c0', [k * 0.24, 1.66, 0.48]), cone(0.14, 0.34, '#7a4e2e', [k * 0.4, 2.12, 0], [0, 0, -k * 0.4], 4), tube(0.25, 0.25, 0.04, '#e8c04a', [k * 0.25, 1.66, 0.61], FACE, 20), tube(0.2, 0.2, 0.05, W, [k * 0.25, 1.66, 0.61], FACE, 20)]), cone(0.1, 0.22, '#ffa02e', [0, 1.48, 0.62], [2.5, 0, 0], 4)] },
  gato: { fur: '#3a3458', belly: '#5a5480', extra: () => [...ears('#3a3458', '#c88aff'), ball([0.08, 0.05, 0.04], '#ff9ac8', [0, 1.52, 0.62]), ball(0.13, '#ffe08a', [0, 1.98, 0.46]), tube(0.09, 0.12, 0.9, '#3a3458', [0.72, 0.7, -0.4], [0, 0, -0.5], 8)] },
  erizo: { fur: '#f0d0a8', belly: '#fff0d8', extra: () => [...Array.from({ length: 26 }, (_, i) => { const a = (i % 9) * 0.42 - 1.7; const row = Math.floor(i / 9); return cone(0.16, 0.5, '#8a6a54', [Math.sin(a) * 0.62, 0.9 + row * 0.5 + Math.cos(a) * 0.3, -0.35 - row * 0.05], [-0.6, 0, -a], 5); }), ball([0.2, 0.15, 0.24], '#f0d0a8', [0, 1.5, 0.56]), ball(0.08, INK, [0, 1.54, 0.8])] },
  marciano: { fur: '#7ae08a', belly: '#b8f8b8', extra: () => [...[-1, 1].flatMap((k) => [tube(0.035, 0.035, 0.6, '#7ae08a', [k * 0.28, 2.3, 0], [0, 0, -k * 0.35], 6), ball(0.13, '#ff7ab8', [k * 0.4, 2.62, 0])]), ball([0.2, 0.05, 0.04], '#3a8a4a', [0, 1.44, 0.58])] },
  robot: { fur: '#d8e0f0', belly: '#ffffff', extra: () => [box([1.12, 0.82, 0.9], '#d8e0f0', [0, 1.66, 0]), box([0.9, 0.52, 0.06], INK, [0, 1.68, 0.46]), ...[-1, 1].map((k) => ball([0.11, 0.13, 0.04], '#5af0ff', [k * 0.22, 1.7, 0.5])), tube(0.03, 0.03, 0.5, '#8a94b0', [0, 2.3, 0]), ball(0.12, '#ff6a4a', [0, 2.58, 0]), ...[-1, 1].map((k) => box([0.9, 0.5, 0.05], '#3a5ac0', [k * 1, 0.9, -0.25], [0, 0, k * 0.2]))] },
  luna: { fur: '#fff0b0', belly: '#fff8d8', extra: () => [ball([0.78, 0.76, 0.6], '#fff0b0', [0, 1.72, -0.06], [0, 0, 0], 20), ...[[-0.45, 2.05, 0.4], [0.5, 1.9, 0.38], [0.35, 1.35, 0.42]].map(([x, y, z]) => ball([0.13, 0.13, 0.05], '#e8d080', [x!, y!, z!])), ...[-1, 1].map((k) => ball([0.1, 0.06, 0.04], '#ffb0a0', [k * 0.42, 1.52, 0.53])), ...cap('#5a6ad8', W).map((part) => part.translate(0, 0.22, 0))] },
  estrella: { fur: '#ffc82e', belly: '#ffe88a', extra: () => [...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return cone(0.4, 0.8, '#ffc82e', [Math.sin(a) * 0.72, 1.68 + Math.cos(a) * 0.72, 0], [0, 0, -a], 5); }), ball([0.16, 0.06, 0.04], '#c85a2a', [0, 1.46, 0.6]), ...[-1, 1].map((k) => ball([0.1, 0.06, 0.04], '#ff8a5a', [k * 0.42, 1.52, 0.5]))] },
};
/** Vigila el cielo junto a su telescopio. */
export class Astronomer {
  readonly group = new Group();
  readonly lids: Group;
  constructor(id: string) {
    const { fur, belly, extra } = LOOKS[id] ?? LOOKS.liron!;
    const eyed = id === 'robot' ? [] : [-1, 1].flatMap((k) => [ball([0.1, 0.13, 0.05], INK, [k * 0.24, 1.68, id === 'buho' ? 0.63 : 0.54]), ball(0.035, W, [k * 0.24 + 0.03, 1.73, id === 'buho' ? 0.68 : 0.59])]);
    this.group.add(model(fuse([ball([0.62, 0.7, 0.54], fur, [0, 0.7, 0], [0, 0, 0], 18), ball([0.42, 0.5, 0.26], belly, [0, 0.66, 0.36]), ball([0.62, 0.56, 0.56], fur, [0, 1.66, 0], [0, 0, 0], 18), ...eyed, ...[-1, 1].flatMap((k) => [ball([0.2, 0.11, 0.28], fur, [k * 0.28, 0.08, 0.2]), ball([0.13, 0.3, 0.14], fur, [k * 0.58, 0.88, 0.16], [-0.5, 0, k * 0.5])]), ...extra()])));
    this.lids = new Group();
    this.lids.add(model(fuse([-1, 1].map((k) => ball([0.14, 0.16, 0.06], id === 'buho' ? '#ffe8c0' : fur, [k * 0.24, 1.68, id === 'buho' ? 0.65 : 0.56])))));
    if (id !== 'robot') this.group.add(this.lids);
  }
}

/** Un cristal del dibujo, tallado con bisel. Coordenadas de lámina a unidades del mundo. */
export function pane(points: readonly Point[], color: string, unit: number) {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo((x - 50) * unit, (50 - y) * unit) : shape.lineTo((x - 50) * unit, (50 - y) * unit)));
  const geometry = new ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.09, bevelOffset: -0.12, bevelSegments: 1, steps: 1 });
  const material = new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.22, transparent: true, opacity: 0.94, flatShading: true });
  const mesh = new Mesh(geometry, material);
  mesh.position.z = -0.34;
  return mesh;
}

export class Night extends World {
  readonly bits;
  constructor() {
    super({ mood: MOODS[0]!, near: 45, far: 120, sun: [-6, 10, 14], shadow: 13 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    const spikes = (n: number, r: number): Part[] => [ball([r * 0.42, r * 0.42, r * 0.3], W, [0, 0, 0], [0, 0, 0], 12), ...Array.from({ length: n }, (_, i) => cone(r * 0.24, r * (i % 2 ? 0.62 : 1), W, [Math.sin((i / n) * 6.283) * r * (i % 2 ? 0.45 : 0.6), Math.cos((i / n) * 6.283) * r * (i % 2 ? 0.45 : 0.6), 0], [0, 0, (-i / n) * 6.283], 4))];
    this.bits = {
      star: batch(spikes(8, 0.5), 20), halo: batch([ball([0.72, 0.72, 0.04], W, [0, 0, 0], [0, 0, 0], 24)], 40, glow(0.25)), ring: batch(Array.from({ length: 24 }, (_, i) => box([0.17, 0.07, 0.05], W, [Math.sin(i * 0.2618) * 0.66, Math.cos(i * 0.2618) * 0.66, 0], [0, 0, -i * 0.2618])), 20, glow()),
      dash: batch([ball([0.12, 0.05, 0.05], W, [0, 0, 0], [0, 0, 0], 8)], 560, glow()), beam: batch([tube(0.085, 0.085, 1, W, [0, 0, 0], [0, 0, Math.PI / 2], 10)], 70, glow()), glare: batch([box([1, 0.42, 0.02], W)], 70, glow(0.22)), arrow: batch([cone(0.24, 0.44, W, [0, 0, 0], [0, 0, -Math.PI / 2], 4)], 20, glow()), eye: batch([ball([0.24, 0.27, 0.1], W, [0, 0, 0], [0, 0, 0], 14), ball([0.12, 0.15, 0.07], INK, [0.04, 0, 0.08], [0, 0, 0], 12), ball(0.05, W, [0.08, 0.07, 0.15])], 2),
      dot: batch([ball(0.07, W, [0, 0, 0], [0, 0, 0], 6)], 130, glow()), moon: batch([ball(1.8, '#fff4cc', [0, 0, 0], [0, 0, 0], 28), ...[[-0.6, 0.5, 0.35], [0.5, -0.3, 0.45], [0.3, 0.8, 0.22], [-0.5, -0.7, 0.25]].map(([x, y, r]) => ball([r!, r!, 0.12], '#e8d490', [x!, y!, 1.58]))], 1, glow()), aurora: batch([box([1.2, 5, 0.05], W)], 46, glow(0.2)), comet: batch([ball(0.18, W), cone(0.15, 2.6, W, [-1.4, 0, 0], [0, 0, Math.PI / 2], 8)], 2, glow(0.8)),
      ground: batch([ball([26, 6, 12], W, [0, 0, 0], [0, 0, 0], 40)], 1), hill: batch([ball([8, 4.4, 4], W, [0, 0, 0], [0, 0, 0], 22)], 10), scope: batch([...[0, 1, 2].map((i) => tube(0.06, 0.08, 2.2, '#8a5a34', [Math.sin(i * 2.1) * 0.5, 0.95, Math.cos(i * 2.1) * 0.5], [-Math.cos(i * 2.1) * 0.45, 0, Math.sin(i * 2.1) * 0.45], 8)), tube(0.34, 0.24, 2.2, '#e8b04a', [0.35, 2.35, 0], [0, 0, -0.75], 18), tube(0.4, 0.4, 0.3, '#c8743a', [1.1, 3.05, 0], [0, 0, -0.75], 18), tube(0.18, 0.18, 0.5, '#c8743a', [-0.55, 1.5, 0], [0, 0, -0.75], 14)], 1), pine: batch([tube(0.16, 0.22, 0.8, '#5a3a34', [0, 0.4, 0], [0, 0, 0], 8), ...[0, 1, 2].map((i) => cone(1.05 - i * 0.26, 1.5, W, [0, 1.4 + i * 0.85, 0], [0, 0, 0], 9))], 18), palm: batch([tube(0.13, 0.22, 3, '#8a5a44', [0, 1.5, 0], [0, 0, 0.1], 8), ...[0, 1, 2, 3, 4, 5].map((i) => ball([0.95, 0.09, 0.28], W, [Math.cos(i * 1.05) * 0.75 - 0.15, 2.95, Math.sin(i * 1.05) * 0.75], [0, -i * 1.05, -0.35]))], 14), cactus: batch([ball([0.34, 1.4, 0.34], W, [0, 1.3, 0]), ...[-1, 1].flatMap((k) => [ball([0.5, 0.2, 0.2], W, [k * 0.5, 1.2 + k * 0.2, 0]), ball([0.2, 0.55, 0.2], W, [k * 0.85, 1.6 + k * 0.2, 0])])], 14), rock: batch([rock([0.8, 0.55, 0.7], W)], 14), dome: batch([tube(1.5, 1.6, 1.9, '#e8e4f8', [0, 0.95, 0], [0, 0, 0], 22), ball([1.62, 1.5, 1.62], '#7a8ae0', [0, 1.9, 0], [0, 0, 0], 22), box([0.6, 1.3, 0.5], INK, [0.4, 2.7, 1], [-0.6, 0.4, 0]), tube(0.28, 0.34, 1.6, '#e8b04a', [0.55, 3.1, 1.3], [0.8, 0, -0.35], 14), box([0.7, 1.1, 0.1], '#a8642f', [0, 0.55, 1.6]), ...[-1, 1].map((k) => box([0.36, 0.42, 0.1], '#ffe08a', [k * 0.85, 1.1, 1.36], [0, k * 0.55, 0]))], 1),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
