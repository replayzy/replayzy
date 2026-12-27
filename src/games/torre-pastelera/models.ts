import { Group } from 'three';
import type { Mesh } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const DARK = '#4a2430';
export const MOODS: readonly Mood[] = [
  { sky: '#ffd9e2', above: '#ffffff', below: '#ffb9a8', sun: '#fff1d6', ambient: 1.9, power: 2.2 },
  { sky: '#a9e2ff', above: '#ffffff', below: '#ffe3ee', sun: '#fff8e0', ambient: 2, power: 2.2 },
  { sky: '#ff9f86', above: '#ffe2c8', below: '#b0628f', sun: '#ffd08a', ambient: 1.8, power: 2.4 },
  { sky: '#2a1f5c', above: '#b7a8ff', below: '#54317c', sun: '#ffe3f4', ambient: 1.9, power: 2.1 },
];

/** Bizcocho, crema y adorno de cada sabor. */
export const FLAVORS = [
  { cake: '#f2c27b', cream: '#fff7ea', dot: '#e8405c' },
  { cake: '#7a4433', cream: '#ffa9c0', dot: '#fff3e2' },
  { cake: '#a9cf72', cream: '#fff7ea', dot: '#7a4433' },
  { cake: '#f0708c', cream: '#ffe69a', dot: '#ffffff' },
  { cake: '#ffe0a0', cream: '#8a4b36', dot: '#ffd23f' },
  { cake: '#9a7be0', cream: '#e9dcff', dot: '#ff7aa8' },
] as const;

interface Look { fur: string; soft: string; ears: (p: Part[], fur: string, soft: string) => void }
const pair = (make: (side: number) => Part[]) => [-1, 1].flatMap(make);
const LOOKS: Record<string, Look> = {
  gato: { fur: '#ffffff', soft: '#f7a8bb', ears: (p, f, s) => p.push(...pair((k) => [cone(0.15, 0.28, f, [k * 0.23, 0.36, 0], [0, 0, -k * 0.25], 4), cone(0.08, 0.17, s, [k * 0.23, 0.35, 0.07], [0, 0, -k * 0.25], 4)])) },
  raton: { fur: '#a9a4b8', soft: '#ffb9c8', ears: (p, f, s) => p.push(...pair((k) => [ball([0.2, 0.2, 0.06], f, [k * 0.34, 0.3, 0]), ball([0.13, 0.13, 0.06], s, [k * 0.34, 0.3, 0.03])])) },
  oso: { fur: '#a8683c', soft: '#f2c27b', ears: (p, f, s) => p.push(...pair((k) => [ball(0.14, f, [k * 0.3, 0.32, 0]), ball(0.08, s, [k * 0.3, 0.32, 0.09])])) },
  conejo: { fur: '#f4e3d0', soft: '#ff9a4a', ears: (p, f, s) => p.push(...pair((k) => [ball([0.09, 0.34, 0.07], f, [k * 0.3, 0.42, -0.06], [0, 0, -k * 0.4]), ball([0.05, 0.24, 0.05], s, [k * 0.3, 0.42, 0], [0, 0, -k * 0.4])])) },
  rana: { fur: '#8fcf5a', soft: '#e8f7c0', ears: (p, f) => p.push(...pair((k) => [ball(0.15, f, [k * 0.24, 0.32, 0.12])])) },
  pinguino: { fur: '#2b3550', soft: '#ffffff', ears: (p) => p.push(ball([0.34, 0.27, 0.1], '#ffffff', [0, -0.02, 0.35])) },
  zorro: { fur: '#e8752f', soft: '#ffffff', ears: (p, f) => p.push(...pair((k) => [cone(0.16, 0.34, f, [k * 0.25, 0.38, 0], [0, 0, -k * 0.2], 4), cone(0.08, 0.15, '#4a2430', [k * 0.27, 0.48, 0.02], [0, 0, -k * 0.2], 4)])) },
  pulpo: { fur: '#8a5bd0', soft: '#d9b8ff', ears: (p, f) => { for (let i = 0; i < 8; i++) p.push(ball([0.09, 0.24, 0.09], f, [Math.cos(i * 0.785) * 0.3, -0.42, Math.sin(i * 0.785) * 0.3], [Math.sin(i * 0.785) * -0.5, 0, Math.cos(i * 0.785) * 0.5])); } },
  robot: { fur: '#b9c6d6', soft: '#4fd8e8', ears: (p, _, s) => p.push(...pair((k) => [tube(0.1, 0.1, 0.12, s, [k * 0.44, 0.04, 0], [0, 0, Math.PI / 2])]), box([0.6, 0.24, 0.1], '#26303f', [0, 0.05, 0.36])) },
};

/** Quien lleva los pisos por el aire, con gorro de hélice. */
export class Baker {
  readonly group = new Group();
  private readonly blade: Mesh;
  constructor(id: string) {
    const look = LOOKS[id] ?? LOOKS.gato!;
    const parts: Part[] = [ball([0.44, 0.39, 0.4], look.fur), ball([0.29, 0.3, 0.25], look.fur, [0, -0.44, 0]), ball([0.24, 0.24, 0.1], '#ffffff', [0, -0.43, 0.2]), box([0.1, 0.05, 0.04], '#e8405c', [0, -0.26, 0.28])];
    look.ears(parts, look.fur, look.soft);
    if (id !== 'pinguino' && id !== 'robot') parts.push(ball([0.18, 0.12, 0.1], look.soft === look.fur ? '#fff' : look.soft, [0, -0.1, 0.34]));
    const eye = id === 'robot' ? '#4fd8e8' : DARK;
    parts.push(...pair((k) => [ball([0.06, 0.09, 0.05], eye, [k * 0.17, 0.06, id === 'pinguino' || id === 'robot' ? 0.44 : 0.37]), ball(0.022, '#fff', [k * 0.17 + 0.02, 0.1, id === 'pinguino' || id === 'robot' ? 0.48 : 0.415]), ball([0.08, 0.17, 0.08], look.fur, [k * 0.3, -0.42, 0.06], [0, 0, k * 0.7])]));
    parts.push(id === 'pinguino' ? cone(0.08, 0.16, '#ffb52e', [0, -0.06, 0.48], [Math.PI / 2, 0, 0], 5) : ball([0.045, 0.035, 0.03], id === 'raton' ? '#ff7a95' : DARK, [0, -0.05, 0.44]));
    // Gorro de cocina
    parts.push(tube(0.24, 0.22, 0.18, '#ffffff', [0, 0.42, 0]), ball([0.32, 0.17, 0.32], '#ffffff', [0, 0.56, 0]), tube(0.025, 0.025, 0.2, DARK, [0, 0.76, 0]));
    this.blade = model(fuse([box([1.1, 0.03, 0.13], '#e8405c'), box([0.13, 0.031, 1.1], '#ffd23f'), ball(0.06, DARK)]));
    this.blade.position.y = 0.87;
    this.group.add(model(fuse(parts)), this.blade);
  }
  spin(time: number) {
    this.blade.rotation.y = time * 26;
  }
}

function house(wall: string, roof: string): Part[] {
  const p: Part[] = [box([2.6, 3, 2.4], wall, [0, 1.5, 0]), cone(2.15, 1.5, roof, [0, 3.75, 0], [0, Math.PI / 4, 0], 4), box([0.7, 1.25, 0.08], DARK, [0, 0.62, 1.21]), box([0.56, 1.1, 0.1], '#ffd9a8', [0, 0.56, 1.21])];
  for (const x of [-0.8, 0.8]) p.push(box([0.62, 0.7, 0.08], '#ffffff', [x, 2, 1.21]), box([0.48, 0.56, 0.1], '#8fd8f0', [x, 2, 1.21]), box([0.72, 0.1, 0.24], roof, [x, 1.6, 1.3]));
  // Tejado con goterones de azúcar
  for (let i = 0; i < 6; i++) p.push(ball([0.24, 0.2 + (i % 3) * 0.1, 0.12], '#ffffff', [-1.2 + i * 0.48, 3, 1.24]));
  p.push(ball(0.24, '#e8405c', [0, 4.6, 0]));
  return p;
}

export class Pantry extends World {
  readonly bits;
  readonly houses: Batch[];
  constructor() {
    super({ mood: MOODS[0]!, near: 26, far: 72, sun: [-7, 16, 9], shadow: 11 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    this.bits = {
      cake: batch([box([1, 1, 1], '#ffffff')], 90), drip: batch([ball([0.13, 0.2, 0.13], '#ffffff', [0, 0, 0], [0, 0, 0], 7)], 1400), berry: batch([ball([0.13, 0.15, 0.13], '#ffffff', [0, 0.1, 0], [0, 0, 0], 8)], 160),
      plate: batch([tube(2.7, 2.5, 0.16, '#ffffff', [0, 0, 0], [0, 0, 0], 32), tube(2.75, 2.75, 0.05, '#f7a8bb', [0, 0.06, 0], [0, 0, 0], 32)], 12), pillar: batch([tube(0.13, 0.13, 1.1, '#ffffff'), ball([0.22, 0.09, 0.22], '#ffd36e', [0, 0.5, 0]), ball([0.22, 0.09, 0.22], '#ffd36e', [0, -0.5, 0])], 50),
      rope: batch([tube(0.018, 0.018, 1, DARK)], 4), stick: batch([tube(0.05, 0.05, 1, '#ffffff'), ball(0.36, '#ffffff', [0, 0.7, 0])], 50), bush: batch([rock(0.7, '#ffffff', [0, 0.4, 0]), rock(0.5, '#ffffff', [0.6, 0.25, 0.1])], 50),
      cloud: batch([ball([1.5, 0.9, 1], '#ffffff'), ball([1.1, 0.75, 0.9], '#ffffff', [1.3, -0.15, 0.1]), ball([1, 0.65, 0.8], '#ffffff', [-1.3, -0.2, 0])], 50, { shadow: false }),
      balloon: batch([ball([1.3, 1.5, 1.3], '#ffffff', [0, 2.6, 0]), box([0.7, 0.5, 0.7], '#a8683c'), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => tube(0.02, 0.02, 1.4, DARK, [x * 0.4, 0.9, z * 0.4], [z * 0.15, 0, -x * 0.15])))], 10), donut: batch(donut(), 14), star: batch([rock(0.16, '#ffffff')], 160, { material: bright(), shadow: false }),
      ground: batch([tube(46, 46, 0.4, '#ffffff', [0, -0.2, 0], [0, 0, 0], 40)], 1), path: batch([tube(1, 1, 0.06, '#ffffff', [0, 0, 0], [0, 0, 0], 32)], 6), cherry: batch([ball(0.3, '#e8203f'), tube(0.025, 0.025, 0.5, '#5a7a2a', [0.08, 0.4, 0], [0, 0, -0.3])], 6), ring: batch([tube(1, 1, 0.02, '#ffffff', [0, 0, 0], [0, 0, 0], 32)], 6, { material: bright(0.35), shadow: false }),
    };
    this.houses = [house('#ffe9c9', '#e8708c'), house('#d5f0e4', '#8a5bd0'), house('#ffd0d9', '#5fb8a8')].map((parts) => batch(parts, 14));
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.houses]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.houses]) b.flush(); }

  /** Pueblo de dulce abajo; nubes, globos y rosquillas en órbita según se sube. */
  town(height: number, time: number) {
    const { bits, houses } = this;
    if (height < 26) {
      bits.ground.put(0, -2.6, 0, { color: '#ffb7c8' });
      bits.path.put(0, -2.38, 0, { s: 6.2, sy: 1, color: '#fff0e0' });
      bits.path.put(0, -2.35, 0, { s: 5.4, sy: 1, color: '#ffd1a8' });
      for (let i = 0; i < 26; i++) {
        const angle = i * 0.4833 + (i % 2) * 0.1;
        // Hueco por donde mira la cámara.
        if (Math.cos(angle - 0.62) > 0.72) continue;
        const far = i % 2 ? 10.5 : 16 + (i % 3) * 1.6;
        houses[i % 3]!.put(Math.sin(angle) * far, -2.4, Math.cos(angle) * far, { ry: angle + Math.PI, s: 1 + (i % 4) * 0.12, sy: 1 + (i % 5) * 0.1 });
        bits.stick.put(Math.sin(angle + 0.24) * 8.2, -1.9, Math.cos(angle + 0.24) * 8.2, { color: ['#ff7a95', '#8fd8f0', '#ffd23f', '#a9cf72'][i % 4]! });
        bits.bush.put(Math.sin(angle + 0.1) * 7.7, -2.4, Math.cos(angle + 0.1) * 7.7, { ry: i, color: i % 2 ? '#a4e0b0' : '#ffd0e4', s: 0.8 });
      }
    }
    for (let i = 0; i < 44; i++) {
      const y = 11 + i * 1.35;
      if (Math.abs(y - height) > 24) continue;
      const angle = i * 2.4 + time * 0.012;
      bits.cloud.put(Math.sin(angle) * (9 + (i % 4) * 2.6), y, Math.cos(angle) * (9 + (i % 4) * 2.6), { ry: angle, s: 0.8 + (i % 3) * 0.35, color: y > 48 ? '#8d6fd0' : y > 34 ? '#ffd0c0' : '#ffffff' });
      if (i % 5 === 2) bits.balloon.put(Math.sin(angle + 1) * 11, y + Math.sin(time + i) * 0.4, Math.cos(angle + 1) * 11, { color: ['#ff8aa0', '#ffe08a', '#a8e0ff'][i % 3]! });
    }
    if (height > 34) for (let i = 0; i < 150; i++) {
      const y = 50 + ((i * 7.31) % 70) + Math.floor(Math.max(0, height - 90) / 70) * 70;
      const angle = i * 1.7;
      bits.star.put(Math.sin(angle) * 26, y, Math.cos(angle) * 26, { s: 0.7 + Math.sin(time * 3 + i) * 0.3, color: i % 5 ? '#ffffff' : '#ffd23f' });
    }
    const first = Math.max(0, Math.floor((height - 62) / 7));
    for (let i = first; i < first + 7; i++) bits.donut.put(Math.sin(i * 2.1) * 9.5, 62 + i * 7, Math.cos(i * 2.1) * 9.5, { rx: 1.1, rz: time * 0.2 + i, s: 1.2 + (i % 3) * 0.5, color: ['#ff9ec0', '#9fe6d8', '#ffd98a'][i % 3]! });
  }
}

function donut(): Part[] {
  const p: Part[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    p.push(ball([0.34, 0.27, 0.34], '#d99a58', [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], [0, 0, 0], 8), ball([0.33, 0.24, 0.33], '#ffffff', [Math.cos(a) * 0.85, 0.09, Math.sin(a) * 0.85], [0, 0, 0], 8));
  }
  return p;
}
