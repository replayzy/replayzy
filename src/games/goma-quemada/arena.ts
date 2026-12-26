import { BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial } from 'three';
import { between, createRng, distance, TAU } from '@/game-kit/math';
import { ball, Batch, box, bright, cone, fuse, rock, tube, World } from '@/game-kit/three';
import type { Part } from '@/game-kit/three';
import type { Look, Track } from './tracks';

/** Metros por unidad de la simulación. */
export const M = 0.06;

const PROPS: Record<Look['prop'], () => Part[][]> = {
  tree: () => [
    [tube(0.25, 0.35, 1.8, '#8a5a3a', [0, 0.9, 0]), rock([1.6, 1.5, 1.6], '#4fa04c', [0, 2.8, 0]), rock([1.1, 1.1, 1.1], '#6dbb58', [0.5, 3.8, 0.3])],
    [tube(0.7, 0.7, 1.2, '#f0c755', [0, 0.7, 0], [1.57, 0, 0]), tube(0.7, 0.7, 1.2, '#e6b53e', [1.5, 0.7, 0.2], [1.57, 0, 0.2]), tube(0.7, 0.7, 1.2, '#f7d470', [0.75, 1.9, 0.1], [1.57, 0, 0])],
  ],
  palm: () => [
    [tube(0.18, 0.3, 4.6, '#b98a5a', [0.2, 2.2, 0], [0, 0, -0.1]), ...[0, 1, 2, 3, 4, 5].map((i) => box([2.3, 0.08, 0.62], i % 2 ? '#3fae62' : '#58c274', [0.45 + Math.cos(i * 1.047) * 1.05, 4.35, Math.sin(i * 1.047) * 1.05], [0, -i * 1.047, -0.35])), ball(0.2, '#7a4a2a', [0.6, 4.3, 0.2]), ball(0.2, '#7a4a2a', [0.3, 4.3, -0.2])],
    [tube(0.05, 0.05, 2.6, '#ffffff', [0, 1.3, 0]), cone(1.6, 0.8, '#ff6b5e', [0, 2.7, 0], [0, 0, 0], 8), box([2.2, 0.12, 0.8], '#ffffff', [0, 0.3, 1.2]), box([0.8, 0.1, 0.8], '#ffd23f', [-0.9, 0.55, 1.2], [0, 0, 0.6])],
  ],
  cactus: () => [
    [tube(0.4, 0.45, 3, '#4f9a5b', [0, 1.5, 0]), ball(0.4, '#4f9a5b', [0, 3, 0]), tube(0.24, 0.24, 1, '#5cab67', [0.75, 1.6, 0], [0, 0, 1.57]), tube(0.24, 0.24, 1, '#5cab67', [1.15, 2.1, 0]), tube(0.22, 0.22, 0.8, '#5cab67', [-0.65, 2, 0], [0, 0, 1.57]), tube(0.22, 0.22, 0.7, '#5cab67', [-0.95, 2.4, 0]), ball(0.16, '#ff7fa8', [0, 3.4, 0])],
    [rock([1.5, 1.8, 1.3], '#c9683c', [0, 0.8, 0]), rock([0.9, 0.9, 0.9], '#dc7f4e', [1.3, 0.4, 0.5])],
  ],
  maple: () => [
    [tube(0.24, 0.34, 2, '#6e4a3a', [0, 1, 0]), rock([1.7, 1.5, 1.6], '#d9642b', [0, 3, 0]), rock([1.1, 1, 1.1], '#f0953a', [0.6, 3.9, 0.3])],
    [tube(0.24, 0.34, 2, '#6e4a3a', [0, 1, 0]), rock([1.5, 1.7, 1.5], '#e8b13a', [0, 3.1, 0]), rock([0.9, 0.9, 0.9], '#c9482f', [-0.7, 2.5, 0.5])],
  ],
  pine: () => [
    [tube(0.24, 0.3, 1, '#7a553f', [0, 0.5, 0]), cone(1.6, 2, '#2f7f70', [0, 1.8, 0]), cone(1.25, 1.7, '#3f9484', [0, 2.9, 0]), cone(0.8, 1.3, '#ffffff', [0, 3.9, 0])],
    [ball([0.9, 0.85, 0.9], '#ffffff', [0, 0.7, 0]), ball(0.62, '#ffffff', [0, 1.9, 0]), ball(0.42, '#ffffff', [0, 2.75, 0]), cone(0.1, 0.5, '#ff8c2e', [0.5, 2.75, 0], [0, 0, -1.57]), box([0.9, 0.12, 0.9], '#d63a3a', [0, 2.35, 0]), box([0.6, 0.5, 0.6], '#22283a', [0, 3.3, 0])],
  ],
  tower: () => [
    [box([5, 9, 5], '#e8806a', [0, 4.5, 0]), box([5.4, 0.4, 5.4], '#fff1cf', [0, 9.1, 0]), ...[1.6, 3.4, 5.2, 7].flatMap((y) => [box([5.06, 0.8, 3.6], '#7fc4e0', [0, y + 0.4, 0]), box([3.6, 0.8, 5.06], '#7fc4e0', [0, y + 0.4, 0])])],
    [box([4.6, 14, 4.6], '#6f86c9', [0, 7, 0]), box([5, 0.4, 5], '#fff1cf', [0, 14.1, 0]), tube(0.05, 0.05, 2.4, '#20242f', [0, 15.4, 0]), ...[1.6, 3.6, 5.6, 7.6, 9.6, 11.6].flatMap((y) => [box([4.66, 1, 3.4], '#dff2fa', [0, y + 0.4, 0]), box([3.4, 1, 4.66], '#dff2fa', [0, y + 0.4, 0])])],
  ],
  house: () => [
    [box([4.4, 3, 4], '#46589a', [0, 1.5, 0]), cone(3.6, 2, '#a34a6a', [0, 4, 0], [0, 0.78, 0], 4), box([0.9, 0.9, 4.06], '#ffd84f', [-1, 1.7, 0]), box([0.9, 0.9, 4.06], '#ffd84f', [1, 1.7, 0]), box([4.46, 0.9, 0.9], '#ffd84f', [0, 1.7, 0])],
    [tube(0.24, 0.34, 1.8, '#4a3a55', [0, 0.9, 0]), rock([1.6, 1.6, 1.6], '#2f6a72', [0, 2.9, 0]), rock([1, 1, 1], '#3c8088', [0.5, 3.9, 0.2])],
  ],
  lava: () => [
    [cone(1.8, 3.4, '#33252f', [0, 1.7, 0], [0, 0, 0], 6), cone(0.7, 0.9, '#ff7a2b', [0, 3.1, 0], [0, 0, 0], 6)],
    [rock([1.6, 1, 1.4], '#40303a', [0, 0.6, 0]), rock([0.6, 0.9, 0.6], '#ff9a3c', [0.6, 0.9, 0.3]), rock([0.4, 0.6, 0.4], '#ffd23f', [-0.6, 0.9, -0.2])],
  ],
};

/** Cinta plana que sigue la pista entre dos distancias al centro. */
function ribbon(track: Track, from: number, to: number, y: number, colorAt: (i: number) => string, step = 1) {
  const { line } = track;
  const n = line.length;
  const [points, colors]: number[][] = [[], []];
  const tint = new Color();
  const edge = (i: number, side: number) => {
    const [a, b, c] = [line[(i - 1 + n) % n]!, line[i % n]!, line[(i + 1) % n]!];
    const heading = Math.atan2(c.y - a.y, c.x - a.x);
    return [(b.x - Math.sin(heading) * side) * M, y, (b.y + Math.cos(heading) * side) * M];
  };
  for (let i = 0; i < n; i += step) {
    const [a, b, c, d] = [edge(i, from), edge(i, to), edge(i + 1, from), edge(i + 1, to)];
    points!.push(...a, ...b, ...c, ...b, ...d, ...c);
    tint.set(colorAt(i));
    for (let k = 0; k < 6; k++) colors!.push(tint.r, tint.g, tint.b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points!), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors!), 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, side: 2 }));
  mesh.receiveShadow = true;
  return mesh;
}

/** El circuito en 3D: asfalto, pianos, decorado, meta y público. */
export class Arena extends World {
  readonly items: Record<'coin' | 'box' | 'pad' | 'oil' | 'rocket' | 'skid' | 'smoke' | 'flame', Batch>;

  constructor(track: Track) {
    const { look, line, width } = track;
    super({ mood: look.mood, near: 55, far: 170, sun: [-12, 20, 9], shadow: 20 });
    const { scene } = this;
    const rng = createRng(line.length * 31);
    const xs = line.map((point) => point.x);
    const ys = line.map((point) => point.y);
    const [x1, x2, y1, y2] = [Math.min(...xs) - 900, Math.max(...xs) + 900, Math.min(...ys) - 900, Math.max(...ys) + 900];

    const ground = new Batch(scene, box([1, 0.1, 1], '#ffffff', [0, -0.12, 0]), 1);
    ground.begin();
    ground.put(((x1 + x2) / 2) * M, 0, ((y1 + y2) / 2) * M, { sx: (x2 - x1 + 4000) * M, sz: (y2 - y1 + 4000) * M, color: look.ground });
    ground.flush();
    const patches = new Batch(scene, tube(1, 1, 0.04, '#ffffff', [0, -0.05, 0], [0, 0, 0], 9), 90);
    patches.begin();
    for (let i = 0; i < 90; i++) patches.put(between(rng, x1, x2) * M, 0, between(rng, y1, y2) * M, { sx: between(rng, 4, 13), sz: between(rng, 3, 8), ry: rng() * TAU, color: look.patch });
    patches.flush();

    const half = width / 2;
    scene.add(
      ribbon(track, -half - 13, half + 13, 0.012, () => '#fff1cf'),
      ribbon(track, -half - 11, -half + 1, 0.026, (i) => (Math.floor(i / 2) % 2 ? '#fff1cf' : look.curb)),
      ribbon(track, half - 1, half + 11, 0.026, (i) => (Math.floor(i / 2) % 2 ? '#fff1cf' : look.curb)),
      ribbon(track, -half, half, 0.04, () => look.road),
      ribbon(track, -2.4, 2.4, 0.055, () => '#e9e4d2', 3),
    );

    const [a, b] = [line[0]!, line[1]!];
    const start = Math.atan2(b.y - a.y, b.x - a.x);
    const flag = new Batch(scene, box([1, 0.02, 1], '#ffffff'), 24, { shadow: false });
    flag.begin();
    const cell = (width * M) / 10;
    for (let row = 0; row < 10; row++) for (let col = 0; col < 2; col++) {
      const [along, side] = [col * cell, (row - 4.5) * cell];
      flag.put(a.x * M + Math.cos(start) * along - Math.sin(start) * side, 0.07, a.y * M + Math.sin(start) * along + Math.cos(start) * side, { ry: -start, sx: cell, sz: cell, color: (row + col) % 2 ? '#ffffff' : '#20242f' });
    }
    flag.flush();
    const wide = width * M + 3;
    const arch = new Batch(scene, fuse([
      box([0.5, 5.4, 0.5], '#20242f', [0, 2.7, -wide / 2]), box([0.5, 5.4, 0.5], '#20242f', [0, 2.7, wide / 2]), box([0.6, 1.3, wide + 0.8], look.curb, [0, 5.4, 0]), box([0.64, 0.16, wide + 0.9], '#fff1cf', [0, 6.1, 0]), box([0.64, 0.16, wide + 0.9], '#fff1cf', [0, 4.7, 0]),
      ...Array.from({ length: 9 }, (_, i) => box([0.68, 0.5, wide / 18], i % 2 ? '#20242f' : '#ffffff', [0, 5.65, ((i - 4) * wide) / 18])), ...Array.from({ length: 9 }, (_, i) => box([0.68, 0.5, wide / 18], i % 2 ? '#ffffff' : '#20242f', [0, 5.15, ((i - 4) * wide) / 18])),
    ]), 1);
    arch.begin();
    arch.put(a.x * M, 0, a.y * M, { ry: -start });
    arch.flush();

    // Decorado: siempre en el mismo sitio y nunca sobre la pista.
    const kinds = PROPS[look.prop]().map((parts) => new Batch(scene, fuse(parts), 230));
    for (const kind of kinds) kind.begin();
    const big = look.prop === 'tower' ? 60 : look.prop === 'house' ? 50 : 26;
    const free = (x: number, y: number, r: number) => line.every((point) => distance(point.x, point.y, x, y) > half + r + 18);
    for (let i = 0, placed = 0; i < 1500 && placed < 330; i++) {
      // Casi todo cerca de la pista, que es donde se mira.
      const near = line[Math.floor(rng() * line.length)]!;
      const [x, y] = i % 5 ? [near.x + between(rng, -330, 330), near.y + between(rng, -330, 330)] : [between(rng, x1, x2), between(rng, y1, y2)];
      if (!free(x, y, big)) continue;
      placed += 1;
      kinds[rng() < 0.82 ? 0 : 1]!.put(x * M, 0, y * M, { s: between(rng, 0.8, 1.35), ry: rng() * TAU });
    }
    for (const kind of kinds) kind.flush();
    const hills = new Batch(scene, rock([1, 1, 1], '#ffffff'), 46, { shadow: false });
    hills.begin();
    const [cx, cy, reach] = [(x1 + x2) / 2, (y1 + y2) / 2, Math.max(x2 - x1, y2 - y1) / 2 + 300];
    for (let i = 0; i < 46; i++) {
      const angle = (i / 46) * TAU;
      hills.put((cx + Math.cos(angle) * reach) * M, -2, (cy + Math.sin(angle) * reach) * M, { sx: between(rng, 14, 24), sy: between(rng, 8, 24), sz: between(rng, 14, 24), ry: rng() * TAU, color: look.hill });
    }
    hills.flush();

    this.stands(track, rng, look);
    const glow = { material: bright(), shadow: false };
    this.items = {
      coin: new Batch(scene, fuse([tube(0.42, 0.42, 0.1, '#ffc21f', [0, 0, 0], [1.57, 0, 0], 16), tube(0.27, 0.27, 0.13, '#fff0a0', [0, 0, 0], [1.57, 0, 0], 16)]), 90, glow),
      box: new Batch(scene, fuse([box([1, 1, 1], '#ff8a1f'), box([1.04, 0.24, 1.04], '#fff1cf'), box([0.24, 1.04, 1.04], '#fff1cf'), ball(0.3, '#ff3b5c', [0, 0.62, 0])]), 24, glow),
      pad: new Batch(scene, fuse([box([2.6, 0.03, 2.4], '#1fd1ff'), ...[-0.8, 0, 0.8].flatMap((x) => [box([0.9, 0.05, 0.26], '#ffffff', [x, 0.02, 0.32], [0, 0.7, 0]), box([0.9, 0.05, 0.26], '#ffffff', [x, 0.02, -0.32], [0, -0.7, 0])])]), 12, glow),
      oil: new Batch(scene, fuse([tube(1, 1, 0.03, '#17131f', [0, 0, 0], [0, 0, 0], 12), tube(0.5, 0.5, 0.04, '#5a4a80', [0.2, 0, 0.1], [0, 0, 0], 10)]), 12, glow),
      rocket: new Batch(scene, fuse([tube(0.2, 0.2, 1, '#ff3b5c', [0, 0, 0], [0, 0, 1.57]), cone(0.2, 0.4, '#ffffff', [0.7, 0, 0], [0, 0, -1.57]), box([0.3, 0.06, 0.8], '#ffd23f', [-0.4, 0, 0])]), 8, glow),
      skid: new Batch(scene, box([0.75, 0.01, 0.26], '#20202a'), 700, { material: bright(0.45), shadow: false }),
      smoke: new Batch(scene, rock(1, '#ffffff'), 160, { material: bright(0.55), shadow: false }),
      flame: new Batch(scene, cone(0.22, 1, '#ffffff', [-0.5, 0, 0], [0, 0, 1.57], 7), 6, glow),
    };
  }

  /** Gradas llenas junto a la salida, y farolas si es de noche. */
  private stands(track: Track, rng: () => number, look: Look) {
    const { line, width } = track;
    const [a, b] = [line[0]!, line[Math.min(8, line.length - 1)]!];
    const heading = Math.atan2(b.y - a.y, b.x - a.x);
    const side = width / 2 + 95;
    const base = [(a.x + Math.cos(heading) * 120 + Math.sin(heading) * side) * M, (a.y + Math.sin(heading) * 120 - Math.cos(heading) * side) * M] as const;
    const steps = new Batch(this.scene, box([20, 0.7, 1.2], '#ffffff', [0, 0.35, 0]), 5);
    const crowd = new Batch(this.scene, fuse([box([0.5, 0.6, 0.4], '#ffffff', [0, 0.3, 0]), ball(0.2, '#ffd9b0', [0, 0.78, 0])]), 160);
    steps.begin();
    crowd.begin();
    const shirts = ['#ff5c5c', '#ffd23f', '#3fa7ff', '#5ad17f', '#b07bff', '#ffffff'];
    for (let row = 0; row < 4; row++) {
      const back = row * 1.2;
      const [x, z] = [base[0] + Math.sin(heading) * back, base[1] - Math.cos(heading) * back];
      steps.put(x, row * 0.7, z, { ry: -heading, color: row % 2 ? '#d8dcea' : '#f4f6fb' });
      for (let i = 0; i < 24; i++) if (rng() < 0.85) crowd.put(x + Math.cos(heading) * (i - 11.5) * 0.8, (row + 1) * 0.7, z + Math.sin(heading) * (i - 11.5) * 0.8, { color: shirts[Math.floor(rng() * shirts.length)]! });
    }
    steps.flush();
    crowd.flush();
    if (!look.lights) return;
    const lamps = new Batch(this.scene, fuse([tube(0.07, 0.1, 4.4, '#20242f', [0, 2.2, 0]), box([0.1, 0.1, 1.4], '#20242f', [0, 4.4, 0.6])]), 60);
    const bulbs = new Batch(this.scene, fuse([box([0.3, 0.12, 0.8], '#fff3b0', [0, 4.3, 1.1]), tube(2.6, 2.6, 0.02, '#6a6a7a', [0, 0.066, 2.4], [0, 0, 0], 16)]), 60, { material: bright(0.5), shadow: false });
    lamps.begin();
    bulbs.begin();
    for (let i = 0; i < line.length; i += 9) {
      const [p, q] = [line[i]!, line[(i + 1) % line.length]!];
      const turn = Math.atan2(q.y - p.y, q.x - p.x);
      const flip = (i / 9) % 2 ? 1 : -1;
      const [x, z] = [(p.x - Math.sin(turn) * flip * (width / 2 + 22)) * M, (p.y + Math.cos(turn) * flip * (width / 2 + 22)) * M];
      const ry = -turn + (flip > 0 ? Math.PI : 0);
      lamps.put(x, 0, z, { ry });
      bulbs.put(x, 0, z, { ry });
    }
    lamps.flush();
    bulbs.flush();
  }
}
