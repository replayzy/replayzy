import { clamp } from '@/game-kit/math';
import { ball, Batch, box, bright, cone, fuse, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import { HEIGHT, LANE, LANES } from './course';
import type { Course } from './course';

/** Un barrio por cada tramo: cambia la hora y los colores. */
interface Quarter { mood: Mood; windows: string; walls: readonly string[]; roofs: readonly string[] }
const QUARTERS: Quarter[] = [
  {
    mood: { sky: '#ffbf94', above: '#ffd9dc', below: '#7a4f9a', sun: '#ffdcae', ambient: 1.7, power: 2.2 },
    windows: '#ffe9a8', walls: ['#e0707a', '#f0b27c', '#a85a94', '#f6d3a3', '#7f569c'], roofs: ['#cf7a66', '#c26a78', '#b0628a', '#d18c6e', '#a36294'],
  },
  {
    mood: { sky: '#2b2f66', above: '#c3c6f5', below: '#5a4a86', sun: '#d9e0ff', ambient: 1.7, power: 1.5 },
    windows: '#ffd84f', walls: ['#3d4390', '#51489c', '#2f5a97', '#6a4a9e', '#38407f'], roofs: ['#5b5fb8', '#6c58b0', '#4a74b8', '#7a5cb8', '#525ab0'],
  },
  {
    mood: { sky: '#bfe3f7', above: '#ffffff', below: '#a9c3de', sun: '#fff4d6', ambient: 2, power: 2.4 },
    windows: '#4f7fa8', walls: ['#f2f7fb', '#cfe0ee', '#f7d9d0', '#d6e8da', '#e8ddf0'], roofs: ['#eaf3fa', '#dbe9f4', '#f2f6fb', '#d3e3f0', '#e6eef7'],
  },
  {
    mood: { sky: '#6fd0f2', above: '#ffffff', below: '#c9a77a', sun: '#fff1c2', ambient: 1.9, power: 2.9 },
    windows: '#2f6d8f', walls: ['#ffffff', '#ffd46b', '#ff9f80', '#8fdcc0', '#ffb8d0'], roofs: ['#e07a4a', '#d9693f', '#e88f55', '#cf6a4c', '#dd7d5b'],
  },
];
export const QUARTER = 550;

const unit = (): Part[] => [box([1, 1, 1], '#ffffff', [0, 0.5, 0])];
function windowParts(): Part[] {
  const parts: Part[] = [];
  for (let row = 0; row < 7; row++) for (let col = 0; col < 3; col++) {
    if ((row * 7 + col * 5) % 6 === 0) continue;
    const [y, along] = [0.09 + row * 0.13, (col - 1) * 0.29];
    parts.push(box([0.012, 0.062, 0.13], '#ffffff', [0.503, y, along]), box([0.012, 0.062, 0.13], '#ffffff', [-0.503, y, along]), box([0.13, 0.062, 0.012], '#ffffff', [along, y, 0.503]));
  }
  return parts;
}

const hash = (n: number) => {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
const sway = (t: number) => Math.sin(t) * 0.12;

/** La ciudad y todo lo que hay en los tejados. */
export class City extends World {
  private readonly batches: Record<string, Batch>;

  constructor() {
    super({ mood: QUARTERS[0]!.mood, near: 45, far: 135, sun: [-10, 17, 6], shadow: 20 });
    const add = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const plank: Part[] = [];
    for (let i = 0; i < 8; i++) plank.push(box([0.92, 0.07, 1.86], i % 2 ? '#ffffff' : '#ececec', [i - 3.5, 0, 0]));
    this.batches = {
      wall: add(unit(), 90),
      window: add(windowParts(), 80, { material: bright(), shadow: false }),
      slab: add(unit(), 30),
      tiles: add(plank, 80),
      chimney: add([
        box([1.7, 0.82, 0.9], '#b5533c', [0, 0.41, 0]), box([1.9, 0.18, 1.08], '#7b3340', [0, 0.9, 0]),
        box([0.5, 0.2, 0.92], '#cf6b4c', [-0.45, 0.28, 0]), box([0.5, 0.2, 0.92], '#cf6b4c', [0.4, 0.56, 0]),
        tube(0.17, 0.2, 0.3, '#f0a35e', [-0.45, 1.1, 0]), tube(0.17, 0.2, 0.3, '#f0a35e', [0.45, 1.1, 0]),
      ], 60),
      washing: add([
        tube(0.08, 0.1, 2.9, '#7a4a35', [-1.05, 1.45, 0]), tube(0.08, 0.1, 2.9, '#7a4a35', [1.05, 1.45, 0]), box([2.2, 0.05, 0.05], '#fff6df', [0, 2.72, 0]),
        box([0.62, 1.25, 0.07], '#ff5d73', [-0.62, 2.05, 0]), box([0.26, 0.42, 0.07], '#ff5d73', [-1, 2.42, 0], [0, 0, -0.5]), box([0.62, 1.45, 0.07], '#fff6df', [0.08, 1.95, 0]), box([0.62, 0.16, 0.08], '#39a0ed', [0.08, 1.6, 0]),
        box([0.24, 1.2, 0.07], '#39c0a5', [0.6, 2.08, 0]), box([0.24, 1.2, 0.07], '#39c0a5', [0.9, 2.08, 0]), box([0.54, 0.3, 0.08], '#2ba78e', [0.75, 2.55, 0]),
      ], 60),
      tank: add([
        ...[[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].map(([x, z]) => box([0.16, 0.9, 0.16], '#5d3b2e', [x!, 0.45, z!])),
        tube(0.98, 0.98, 1.8, '#c98a4b', [0, 1.75, 0], [0, 0, 0], 14), tube(1.01, 1.01, 0.12, '#6b4a3a', [0, 1.2, 0], [0, 0, 0], 14), tube(1.01, 1.01, 0.12, '#6b4a3a', [0, 2.25, 0], [0, 0, 0], 14),
        cone(1.15, 0.75, '#4f7d8f', [0, 3, 0], [0, 0, 0], 14), ball(0.12, '#ffd23f', [0, 3.42, 0]),
      ], 60),
      shed: add([box([1.96, 1, 1], '#ffffff', [0, 0.5, 0]), box([2.12, 0.09, 1], '#ffe9c9', [0, 0.985, 0])], 40),
      ramp: add([box([1.7, 0.14, 1], '#e8b06a', [0, 0, 0]), ...[-0.4, -0.2, 0, 0.2, 0.4].map((z) => box([1.72, 0.05, 0.03], '#a86f3a', [0, 0.09, z]))], 30),
      robot: add([
        box([1.5, 1.5, 1.3], '#f5f7fb', [0, 1.05, 0]), box([1.56, 0.35, 1.36], '#ff7a2f', [0, 0.45, 0]), box([1.12, 0.6, 0.06], '#1d2440', [0, 1.35, 0.66]),
        ball([0.13, 0.17, 0.06], '#5dffe0', [-0.27, 1.36, 0.69]), ball([0.13, 0.17, 0.06], '#5dffe0', [0.27, 1.36, 0.69]),
        tube(0.24, 0.3, 0.3, '#1d2440', [0, 1.95, 0]), ball([0.26, 0.24, 0.26], '#ff3b5c', [0, 2.2, 0]),
        tube(0.72, 0.8, 0.22, '#39c0a5', [0, 0.16, 0.5]), box([0.12, 0.12, 1], '#1d2440', [-0.85, 1, 0.3], [0.5, 0, 0]), box([0.12, 0.12, 1], '#1d2440', [0.85, 1, 0.3], [0.5, 0, 0]),
      ], 20),
      fish: add([
        ball([0.2, 0.17, 0.36], '#ffd23f', [0, 0, 0], [0, 0, 0], 8), cone(0.22, 0.28, '#ffa91f', [0, 0, 0.42], [-1.57, 0, 0], 4), ball([0.21, 0.08, 0.2], '#fff3b0', [0, 0.06, -0.08], [0, 0, 0], 8),
        ball(0.05, '#5a3200', [-0.15, 0.05, -0.22], [0, 0, 0], 6), ball(0.05, '#5a3200', [0.15, 0.05, -0.22], [0, 0, 0], 6),
      ], 170, { material: bright(), shadow: false }),
      magnet: add([tube(0.13, 0.13, 0.5, '#ff3b5c', [-0.28, 0.1, 0]), tube(0.13, 0.13, 0.5, '#ff3b5c', [0.28, 0.1, 0]), box([0.82, 0.26, 0.26], '#ff3b5c', [0, -0.22, 0]), box([0.28, 0.2, 0.28], '#ffffff', [-0.28, 0.4, 0]), box([0.28, 0.2, 0.28], '#ffffff', [0.28, 0.4, 0])], 6),
      wings: add([ball([0.5, 0.18, 0.12], '#ffffff', [-0.4, 0.1, 0], [0, 0, -0.5]), ball([0.5, 0.18, 0.12], '#ffffff', [0.4, 0.1, 0], [0, 0, 0.5]), ball([0.36, 0.13, 0.1], '#bfe6ff', [-0.3, -0.15, 0], [0, 0, -0.35]), ball([0.36, 0.13, 0.1], '#bfe6ff', [0.3, -0.15, 0], [0, 0, 0.35]), ball(0.16, '#ffd23f')], 8),
      double: add([rock([0.5, 0.5, 0.2], '#a259ff'), box([0.62, 0.13, 0.42], '#ffffff', [0, 0, 0], [0, 0, 0.78]), box([0.62, 0.13, 0.42], '#ffffff', [0, 0, 0], [0, 0, -0.78])], 6),
      spring: add([...[0, 1, 2, 3].map((i) => tube(0.34, 0.34, 0.08, '#2ee6a8', [0, -0.35 + i * 0.2, 0], [0.15, 0, 0])), box([0.8, 0.1, 0.6], '#ffffff', [0, 0.42, 0])], 6),
      halo: add([tube(0.78, 0.78, 0.05, '#ffffff', [0, 0, 0], [1.57, 0, 0], 20)], 8, { material: bright(0.35), shadow: false }),
      plant: add([tube(0.24, 0.17, 0.36, '#c4603f', [0, 0.18, 0]), rock([0.36, 0.42, 0.36], '#5aa95a', [0, 0.62, 0]), rock([0.2, 0.2, 0.2], '#ff7fa8', [0.12, 0.86, 0.12])], 60),
      cloud: add([rock([3, 1.1, 1.6], '#ffffff', [0, 0, 0]), rock([2, 1.2, 1.5], '#ffffff', [1.9, 0.3, 0.2]), rock([1.7, 0.9, 1.3], '#ffffff', [-2, 0.1, -0.2])], 14, { material: bright(0.75), shadow: false }),
    };
  }

  /** Prepara todo lo que se ve desde el punto `d`. */
  show(course: Course, d: number, time: number) {
    const place = Math.max(0, d / QUARTER);
    const index = Math.floor(place);
    const now = QUARTERS[index % QUARTERS.length]!;
    const next = QUARTERS[(index + 1) % QUARTERS.length]!;
    this.blend(now.mood, next.mood, clamp((place - index - 0.88) / 0.12, 0, 1));
    const quarterAt = (at: number) => QUARTERS[Math.floor(Math.max(0, at) / QUARTER) % QUARTERS.length]!;
    const { batches: b } = this;
    for (const batch of Object.values(b)) batch.begin();

    for (const roof of course.roofs) {
      if (roof.d > d + 135) continue;
      const color = quarterAt(roof.d).roofs[roof.tone]!;
      const middle = -(roof.d + roof.len / 2);
      b.wall!.put(0, -24, middle, { sx: 8.6, sy: 23.6, sz: roof.len, color: quarterAt(roof.d).walls[(roof.tone + 2) % 5]! });
      b.slab!.put(0, -0.42, middle, { sx: 9.2, sy: 0.38, sz: roof.len + 0.3, color: '#fff0d8' });
      for (const side of [-1, 1]) b.slab!.put(side * 4.35, -0.05, middle, { sx: 0.35, sy: 0.5, sz: roof.len, color: '#fff0d8' });
      const first = Math.max(0, Math.floor((d - 12 - roof.d) / 2));
      for (let i = first; i < roof.len / 2 && roof.d + i * 2 < d + 90; i++) b.tiles!.put(0, -0.035, -(roof.d + 1 + i * 2), { color });
      for (let i = 0; i * 9 < roof.len - 6; i++) {
        const at = roof.d + 4 + i * 9;
        if (at > d - 8 && at < d + 80) b.plant!.put((hash(at) < 0.5 ? -1 : 1) * 4.35, 0.42, -at, { s: 0.8 + hash(at + 3) * 0.5, ry: at });
      }
    }
    // Calles a los lados: casas de distinta altura, siempre las mismas en el mismo sitio.
    for (let i = Math.floor((d - 16) / 13); i * 13 < d + 135; i++) for (const side of [-1, 1]) {
      const n = i * 2 + (side > 0 ? 1 : 0);
      const wide = 7 + hash(n + 0.3) * 5;
      const tall = 17 + hash(n) * 19;
      const put = { sx: wide, sy: tall, sz: 11.6 };
      const x = side * (8.6 + wide / 2 + hash(n + 0.7) * 3);
      const quarter = quarterAt(i * 13);
      b.wall!.put(x, -26, -i * 13, { ...put, color: quarter.walls[Math.floor(hash(n + 0.9) * 5)]! });
      b.window!.put(x, -26, -i * 13, { ...put, color: quarter.windows });
      b.slab!.put(x, tall - 26.1, -i * 13, { sx: wide + 0.7, sy: 0.6, sz: 12.2, color: quarter.roofs[Math.floor(hash(n + 0.4) * 5)]! });
    }
    for (let i = Math.floor(d / 34); i < d / 34 + 4; i++) b.cloud!.put((hash(i) < 0.5 ? -1 : 1) * (16 + hash(i + 0.5) * 26), 15 + hash(i + 0.2) * 10, -i * 34 - 20, { s: 0.8 + hash(i + 0.8) });

    for (const block of course.blocks) {
      if (block.d > d + 120) continue;
      const [x, z] = [block.lane * LANE, -(block.d + block.len / 2)];
      if (block.kind === 'shed') {
        const body = block.len - block.ramp;
        const color = ['#4fb0c6', '#f2845c', '#8bbf5a', '#b57bd6'][Math.floor(hash(block.d) * 4)]!;
        b.shed!.put(x, 0, -(block.d + block.ramp + body / 2), { sy: HEIGHT.shed, sz: body, color });
        if (block.ramp) b.ramp!.put(x, HEIGHT.shed / 2 - 0.1, -(block.d + block.ramp / 2), { rx: Math.atan2(HEIGHT.shed, block.ramp), sz: Math.hypot(HEIGHT.shed, block.ramp) });
      } else if (block.kind === 'robot') b.robot!.put(x, Math.abs(Math.sin(time * 9 + block.lane)) * 0.05, z, { rz: Math.sin(time * 6) * 0.03 });
      else b[block.kind]!.put(x, 0, z, block.kind === 'washing' ? { rx: sway(time * 2 + block.d) } : {});
    }
    for (const { lane, y, d: at, taken } of course.fish) if (!taken && at < d + 75) b.fish!.put(lane * LANE, y + Math.sin(time * 3 + at) * 0.07, -at, { ry: time * 3 + at * 0.3 });
    for (const { kind, lane, d: at, taken } of course.powers) if (!taken && at < d + 100) {
      const y = 1.15 + Math.sin(time * 3) * 0.12;
      b[kind]!.put(lane * LANE, y, -at, { ry: time * 2, s: 1.15 });
      b.halo!.put(lane * LANE, y, -at, { s: 1 + Math.sin(time * 5) * 0.08 });
    }
  }

  /** Lo que lleva encima el gato mientras vuela o tira del imán. */
  wear(kind: 'wings' | 'magnet', x: number, y: number, z: number, time: number) {
    this.batches[kind]!.put(x, y, z, kind === 'wings' ? { s: 1.5, rx: Math.sin(time * 16) * 0.3 } : { s: 0.7, ry: time * 3 });
  }

  flush() {
    for (const batch of Object.values(this.batches)) batch.flush();
  }
}

export const laneAt = (x: number) => LANES.reduce((a, b) => (Math.abs(b * LANE - x) < Math.abs(a * LANE - x) ? b : a));
