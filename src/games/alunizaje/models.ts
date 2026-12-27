import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshLambertMaterial } from 'three';
import { createRng } from '@/game-kit/math';
import { ball, Batch, box, bright, cone, fuse, model, rock, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';
import type { Flight } from './flight';

const W = '#ffffff';
const INK = '#1c2030';
export const MOODS: readonly Mood[] = [
  { sky: '#141a3c', above: '#dce4ff', below: '#5a6090', sun: '#fffaf0', ambient: 1.7, power: 2.3 },
  { sky: '#ffb088', above: '#ffe8d8', below: '#c85a3a', sun: '#fff0d8', ambient: 1.85, power: 2.1 },
  { sky: '#1c3a6c', above: '#e0f8ff', below: '#4a90c0', sun: '#f4fbff', ambient: 1.8, power: 2.1 },
  { sky: '#ffb84a', above: '#fff0c8', below: '#8a4aa0', sun: '#ffe8b0', ambient: 1.8, power: 2 },
];
export const LANDS = [
  { ground: ['#c0c4d8', '#b2b6cc', '#cdd1e2'], far: '#7d83a8', prop: '#a0a6c0', trim: '#e4e8f4' },
  { ground: ['#e0683c', '#d25c34', '#ec7a4a'], far: '#c8583c', prop: '#b84a2c', trim: '#ff9a68' },
  { ground: ['#d4f0fc', '#bfe6f8', '#e8f9ff'], far: '#6aa8d8', prop: '#8ad4f4', trim: '#ffffff' },
  { ground: ['#8a58b0', '#7d4ca4', '#9a68c0'], far: '#b0608a', prop: '#5ac8a0', trim: '#c89ae0' },
] as const;

const legs = (color: string): Part[] => [-1, 1].flatMap((k) => [tube(0.08, 0.08, 1.35, color, [k * 1.15, -0.85, 0.25], [0, 0, k * 0.5], 8), tube(0.34, 0.38, 0.12, color, [k * 1.46, -1.44, 0.25], [0, 0, 0], 12), tube(0.07, 0.07, 1.2, color, [k * 0.9, -0.8, -0.6], [0.3, 0, k * 0.35], 8)]);
/** Quien pilota se ve por la ventanilla. */
const pilot = (y: number, z: number, r = 0.42): Part[] => [ball([r + 0.1, r + 0.1, 0.16], INK, [0, y, z]), ball([r, r, 0.17], '#8ad8ff', [0, y, z + 0.03]), ball(r * 0.62, '#f4c09a', [0, y - 0.05, z + 0.06]), ...[-1, 1].map((k) => ball(r * 0.11, INK, [k * r * 0.24, y, z + 0.06 + r * 0.58])), ball([r * 0.7, r * 0.34, r * 0.5], '#e8404a', [0, y + r * 0.42, z + 0.02])];
const nozzle = (y = -0.8, color = '#6a7088'): Part => tube(0.32, 0.56, 0.5, color, [0, y, 0], [0, 0, 0], 14);
const SHIPS: Record<string, () => Part[]> = {
  aguila: () => [box([2, 0.85, 1.7], '#f0b52b', [0, -0.2, 0]), box([2.1, 0.16, 1.8], '#c88a1a', [0, 0.18, 0]), ball([0.98, 0.85, 0.85], '#f0ece0', [0, 0.85, 0]), box([0.5, 0.5, 0.5], '#d0d4e0', [-0.85, 0.7, 0]), tube(0.03, 0.03, 0.8, '#d0d4e0', [0.55, 1.85, 0]), tube(0.4, 0.1, 0.16, '#d0d4e0', [0.55, 2.25, 0], [0.5, 0, 0], 14), nozzle(), ...legs('#d0d4e0'), ...pilot(0.9, 0.74)],
  platillo: () => [ball([1.75, 0.5, 1.4], '#8ad8c8', [0, 0, 0], [0, 0, 0], 20), ball([1.8, 0.16, 1.45], '#7a4cf0', [0, -0.02, 0], [0, 0, 0], 20), ball([0.85, 0.8, 0.8], '#c8f4ff', [0, 0.5, 0]), ...[-1.2, -0.6, 0, 0.6, 1.2].map((x) => ball(0.13, '#ffe04a', [x, -0.02, 1.42 - Math.abs(x) * 0.42])), nozzle(-0.6, '#7a4cf0'), ...legs('#5aa898'), ...pilot(0.62, 0.66, 0.36)],
  tetera: () => [ball([1.15, 0.98, 1], '#e8606a', [0, 0.15, 0], [0, 0, 0], 20), tube(0.62, 0.66, 0.14, '#fff0e0', [0, 1.06, 0], [0, 0, 0], 18), ball([0.55, 0.22, 0.55], '#e8606a', [0, 1.12, 0]), ball(0.17, '#ffc82e', [0, 1.42, 0]), tube(0.13, 0.26, 1, '#e8606a', [1.25, 0.55, 0], [0, 0, -0.8], 12), ...[0, 1, 2, 3, 4].map((i) => ball(0.15, '#fff0e0', [-1.05 - Math.sin(i * 0.78) * 0.45, 0.75 - i * 0.28, 0])), nozzle(-0.82, '#fff0e0'), ...legs('#fff0e0'), ...pilot(0.3, 0.86, 0.44)],
  abeja: () => [ball([1.2, 0.85, 0.9], '#ffc82e', [0, 0.2, 0], [0, 0, 0], 20), ...[-0.55, 0.62].map((x) => tube(0.79, 0.79, 0.26, INK, [x, 0.2, 0], [0, 0, Math.PI / 2], 20)), ...[-1, 1].map((k) => ball([0.35, 0.85, 0.09], '#e8f8ff', [k * 0.45, 1.4, -0.3], [0, 0, -k * 0.5])), ...[-1, 1].flatMap((k) => [tube(0.03, 0.03, 0.5, INK, [0.85 + k * 0.12, 1.15, 0.2], [0, 0, -k * 0.3], 6), ball(0.1, INK, [0.85 + k * 0.2, 1.4, 0.2])]), nozzle(-0.72, INK), ...legs(INK), ...pilot(0.28, 0.82, 0.4)],
  submarino: () => [ball([1.45, 0.8, 0.85], '#ffb02e', [0, 0.1, 0], [0, 0, 0], 20), box([0.85, 0.7, 0.65], '#ffb02e', [-0.1, 0.95, 0]), tube(0.07, 0.07, 0.7, '#e8eef8', [0.15, 1.55, 0]), box([0.34, 0.14, 0.14], '#e8eef8', [0.26, 1.88, 0]), box([0.22, 1.05, 0.12], '#3a8ae0', [-1.45, 0.1, 0]), box([1.9, 0.12, 0.05], '#3a8ae0', [0, -0.2, 0.85]), ...[-0.85, 0.85].map((x) => tube(0.2, 0.2, 0.1, '#8ad8ff', [x, 0.2, 0.72], [Math.PI / 2, 0, 0], 14)), nozzle(-0.75, '#3a8ae0'), ...legs('#3a8ae0'), ...pilot(0.25, 0.76, 0.42)],
  calabaza: () => [...[-0.62, -0.32, 0, 0.32, 0.62].map((x) => ball([0.56, 0.92, 0.9 - Math.abs(x) * 0.25], Math.abs(x) === 0.32 ? '#f07a1a' : '#ff8a2a', [x, 0.15, 0], [0, 0, 0], 14)), tube(0.1, 0.16, 0.45, '#4a9a4a', [0.05, 1.18, 0], [0, 0, -0.25], 8), ball([0.42, 0.06, 0.24], '#4a9a4a', [0.42, 1.05, 0.1], [0, 0, -0.3]), nozzle(-0.8, '#4a9a4a'), ...legs('#ffd86a'), ...pilot(0.25, 0.84, 0.46)],
  cohete: () => [tube(0.75, 0.9, 1.9, W, [0, 0.4, 0], [0, 0, 0], 18), cone(0.76, 1.15, '#e8404a', [0, 1.9, 0], [0, 0, 0], 18), tube(0.92, 0.92, 0.2, '#e8404a', [0, -0.48, 0], [0, 0, 0], 18), ...[-1, 1].map((k) => box([0.55, 1, 0.14], '#e8404a', [k * 1.02, -0.25, -0.1], [0, 0, k * 0.35])), nozzle(-0.8), ...legs('#e8404a'), ...pilot(0.75, 0.7, 0.42)],
  corona: () => [ball([1.1, 0.85, 0.95], '#ffc82e', [0, 0.1, 0], [0, 0, 0], 20), ...Array.from({ length: 9 }, (_, i) => cone(0.21, 0.62, '#fff3c0', [Math.cos(i * 0.698) * 0.85, 1, Math.sin(i * 0.698) * 0.75], [Math.sin(i * 0.698) * 0.25, 0, -Math.cos(i * 0.698) * 0.25], 4)), tube(1.12, 1.12, 0.17, '#e8404a', [0, 0.02, 0], [0, 0, 0], 22), ...[-0.8, 0.8].map((x) => ball(0.13, '#8ad8ff', [x, 0.02, 0.76])), nozzle(-0.72, '#c88a1a'), ...legs('#c88a1a'), ...pilot(0.25, 0.84, 0.42)],
};

export class Lander {
  readonly group = new Group();
  readonly flame = new Group();
  constructor(id: string) {
    this.group.add(model(fuse((SHIPS[id] ?? SHIPS.aguila!)())), this.flame);
    for (const [r, h, color] of [[0.42, 1.7, '#ff8a2a'], [0.27, 1.15, '#fff3a0']] as const) {
      const jet = new Batch(this.flame, fuse([cone(r, h, color, [0, -h / 2, 0], [Math.PI, 0, 0], 12)]), 1, { material: bright(), shadow: false });
      jet.begin();
      jet.put(0, 0, 0);
      jet.flush();
    }
    this.flame.position.y = -1;
  }
}

/** Terreno en relieve: el perfil del vuelo, estirado hacia el fondo y hacia la cámara. */
function relief(flight: Flight, tones: readonly string[]) {
  const rng = createRng(77);
  const depth = [14, 13, 7, 2.6, -2.6, -6, -11, -18, -27];
  const xs = Array.from({ length: Math.ceil((flight.length + 90) / 1.7) }, (_, i) => i * 1.7 - 45);
  const points = xs.map((x) => depth.map((z) => {
    const y = flight.ground(x);
    if (z > 3) return [x, y - (z - 2.6) * 0.75 - rng() * 0.5 - (z > 13 ? 45 : 0), z] as const;
    if (z < -3) return [x + rng() - 0.5, y * (1 + z * 0.012) + Math.sin(x * 0.13 + z) * 1.6 + (rng() - 0.4) * 1.5 - (z + 3) * 0.05, z] as const;
    return [x, y, z] as const;
  }));
  const spots: number[] = [];
  const tints: number[] = [];
  const colors = tones.map((tone) => new Color(tone));
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < depth.length - 1; k++) {
    const [a, b, c, d] = [points[i]![k]!, points[i + 1]![k]!, points[i + 1]![k + 1]!, points[i]![k + 1]!];
    for (const face of [[a, b, c], [a, c, d]]) {
      const { r, g, b: blue } = colors[Math.floor(rng() * colors.length)]!;
      for (const spot of face) {
        spots.push(...spot);
        tints.push(r, g, blue);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(tints), 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

export class Moon extends World {
  readonly bits;
  constructor(flight: Flight) {
    super({ mood: MOODS[flight.level.moon]!, near: 90, far: 260, sun: [-14, 26, 20], shadow: 28 });
    const land = LANDS[flight.level.moon]!;
    this.scene.add(relief(flight, land.ground));
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = (opacity = 1) => ({ material: bright(opacity), shadow: false });
    this.bits = {
      pad: batch([box([1, 0.5, 5], '#5a6280', [0, -0.27, 0]), box([0.98, 0.08, 4.8], '#e8ecf6', [0, 0, 0]), box([0.08, 0.1, 4.8], '#ff8a2a', [-0.42, 0.01, 0]), box([0.08, 0.1, 4.8], '#ff8a2a', [0.42, 0.01, 0])], 8), mark: batch([tube(1.5, 1.5, 0.06, W, [0, 0.04, 0], [0, 0, 0], 28), tube(1.15, 1.15, 0.08, '#e8ecf6', [0, 0.04, 0], [0, 0, 0], 28)], 8), lamp: batch([ball(0.28, W)], 30, glow()), post: batch([tube(0.07, 0.07, 1, '#8a92b0', [0, 0.5, 0])], 30), arrow: batch([cone(0.8, 1.3, W, [0, 0, 0], [Math.PI, 0, 0], 4)], 2, glow()),
      suit: batch([ball([0.3, 0.38, 0.26], W, [0, 0.75, 0]), ball(0.36, W, [0, 1.32, 0]), box([0.42, 0.5, 0.24], '#c8d0e4', [0, 0.8, -0.28]), ...[-1, 1].flatMap((k) => [ball([0.13, 0.26, 0.14], W, [k * 0.15, 0.27, 0]), ball([0.15, 0.09, 0.2], '#5a6280', [k * 0.15, 0.07, 0.04])])], 8), face: batch([ball([0.28, 0.24, 0.14], INK, [0, 1.33, 0.26]), ball([0.2, 0.18, 0.1], '#f4c09a', [0, 1.31, 0.33]), ...[-1, 1].map((k) => ball(0.032, INK, [k * 0.08, 1.34, 0.43])), ball([0.05, 0.02, 0.02], '#a83a3a', [0, 1.24, 0.42])], 8), arm: batch([ball([0.1, 0.27, 0.1], W, [0, 0.22, 0])], 16),
      gem: batch([cone(0.62, 0.85, W, [0, 0.42, 0], [0, 0, 0], 6), cone(0.62, 0.62, W, [0, -0.31, 0], [Math.PI, 0, 0], 6)], 3, { material: bright(0.92) }), halo: batch([ball(1.25, W, [0, 0, 0], [0, 0, 0], 16)], 4, glow(0.22)), rock: batch([rock(1, '#8a6a5a'), rock(0.6, '#a8826a', [0.4, 0.3, 0.4])], 14), fire: batch([cone(0.9, 3.4, W, [0, 1.6, 0], [0, 0, 0], 10)], 14, glow(0.75)), target: batch([tube(1.4, 1.4, 0.05, W, [0, 0, 0], [0, 0, 0], 24)], 14, glow(0.4)), vent: batch([cone(2.1, 1.9, W, [0, 0.3, 0], [0, 0, 0], 10), tube(0.75, 0.75, 0.3, INK, [0, 1.15, 0], [0, 0, 0], 12)], 4), jet: batch([ball(1, W, [0, 0, 0], [0, 0, 0], 12)], 60, glow(0.55)), dot: batch([ball(0.13, W, [0, 0, 0], [0, 0, 0], 8)], 24, glow()),
      dome: batch([ball([3, 2.7, 2.6], '#e8ecf6', [0, 0, 0], [0, 0, 0], 22), tube(3.1, 3.2, 0.6, '#ff8a2a', [0, 0.2, 0], [0, 0, 0], 24), box([1.3, 1.8, 0.5], '#5a6280', [0, 0.85, 2.4]), ...[-1, 1].map((k) => tube(0.5, 0.5, 0.2, '#8ad8ff', [k * 1.65, 1.4, 1.75], [Math.PI / 2, 0, k * 0.5], 16)), tube(0.06, 0.06, 2.4, '#8a92b0', [0, 3.6, 0]), tube(0.9, 0.2, 0.36, '#e8ecf6', [0, 4.8, 0], [0.6, 0, 0], 16)], 2), rover: batch([box([2.4, 0.5, 1.3], '#e8ecf6', [0, 0.75, 0]), box([0.9, 0.7, 1], '#ff8a2a', [-0.5, 1.3, 0]), box([0.12, 0.5, 0.9], '#8ad8ff', [0.02, 1.3, 0]), ...[-0.85, 0, 0.85].flatMap((x) => [-0.7, 0.7].map((z) => tube(0.36, 0.36, 0.3, INK, [x, 0.36, z], [Math.PI / 2, 0, 0], 12)))], 2), boulder: batch([rock([1, 0.8, 1], W, [0, 0.3, 0])], 90), star: batch([box([0.5, 0.5, 0.1], W)], 160, glow()), peak: batch([cone(1, 1, W, [0, 0.5, 0], [0, 0.4, 0], 5)], 40), puff: batch([ball([1, 0.5, 0.6], W, [0, 0, 0], [0, 0, 0], 12)], 24, glow(0.3)),
      prop: batch(flight.level.moon === 0 ? [tube(1.5, 2, 0.5, land.trim, [0, 0.1, 0], [0, 0, 0], 14), tube(1.2, 1.2, 0.52, '#7d83a8', [0, 0.11, 0], [0, 0, 0], 14)] : flight.level.moon === 1 ? [tube(0.8, 1.3, 2.2, land.prop, [0, 1, 0], [0, 0, 0], 7), tube(1.3, 0.9, 0.8, land.trim, [0, 2.4, 0], [0, 0, 0], 7)] : flight.level.moon === 2 ? [cone(0.7, 3.4, land.prop, [0, 1.6, 0], [0, 0, 0.1], 5), cone(0.5, 2.1, W, [0.75, 0.9, 0.2], [0, 0, -0.3], 5), cone(0.42, 1.7, '#6ac0ec', [-0.7, 0.7, 0], [0, 0, 0.35], 5)] : [tube(0.18, 0.26, 1.8, '#ffe8c8', [0, 0.8, 0], [0, 0, 0], 8), ball([1.1, 0.6, 1.1], land.prop, [0, 1.8, 0]), ball([0.2, 0.12, 0.2], '#fff3c0', [0.45, 2.2, 0.5]), ball([0.15, 0.1, 0.15], '#fff3c0', [-0.4, 2.2, 0.6])], 50),
      earth: batch([ball(9, '#3a8ae0', [0, 0, 0], [0, 0, 0], 28), ball([4.5, 3.5, 2], '#5ac86a', [-3, 2, 7.4]), ball([3, 4, 2], '#5ac86a', [4, -2.6, 7]), ball([5, 1, 2], W, [1, 5.4, 6.8], [0, 0, 0.3]), ball([4, 0.9, 2], W, [-3.5, -4, 7], [0, 0, -0.2])], 1, glow()), giant: batch([ball(20, '#f0c89a', [0, 0, 0], [0, 0, 0], 32), ...([[9, '#d8986a', 3], [3, '#fff0d0', 2.2], [-3, '#d8986a', 2.6], [-9, '#e8b080', 2.4]] as const).map(([y, color, h]) => tube(Math.sqrt(400 - y * y) + 0.15, Math.sqrt(400 - y * y) + 0.15, h, color, [0, y, 0], [0, 0, 0], 32)), ball([4, 2.4, 2], '#e8603a', [7, -4, 18])], 1, glow()), ringed: batch([ball(8, '#fff0b8', [0, 0, 0], [0, 0, 0], 28), tube(14, 14, 0.25, '#ffe08a', [0, 0, 0], [0, 0, 0], 36), tube(11.5, 11.5, 0.3, '#f0b86a', [0, 0, 0], [0, 0, 0], 36)], 1, glow()), sunny: batch([ball(4, '#fff6d8', [0, 0, 0], [0, 0, 0], 24)], 1, glow()),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
