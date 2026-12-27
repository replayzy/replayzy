import { DoubleSide } from 'three';
import { ball, Batch, box, bright, cone, fuse, model, rock, solid, tube, World } from '@/game-kit/three';
import type { Mood, Part } from '@/game-kit/three';

const INK = '#2a1410';
const CREAM = '#fdeccb';
export const GOLD = '#ffc145';
export const LAVA = '#ff5a2a';
export const MOODS: readonly Mood[] = [
  { sky: '#8fe3ea', above: '#ffffff', below: '#7fc8a0', sun: '#fff2cf', ambient: 1.8, power: 2.4 },
  { sky: '#ff9f6a', above: '#ffd9b0', below: '#8f4a6a', sun: '#ffbf70', ambient: 1.7, power: 2.5 },
  { sky: '#2b1d4f', above: '#8f8aff', below: '#7a2f4a', sun: '#ffb09a', ambient: 1.9, power: 1.9 },
];
export const HEAT: Mood = { sky: '#a5281c', above: '#ffb070', below: '#ff5a2a', sun: '#ffd080', ambient: 1.9, power: 2.4 };

const face = (p: Part[], z: number, w: number, y: number) => {
  for (const k of [-1, 1]) p.push(ball([w * 0.24, w * 0.2, 0.06], CREAM, [k * w * 0.4, y, z]), ball([w * 0.1, w * 0.11, 0.07], INK, [k * w * 0.4, y, z + 0.03]), box([w * 0.56, w * 0.13, 0.1], INK, [k * w * 0.42, y + w * 0.32, z], [0, 0, k * 0.3]));
  p.push(box([w * 0.26, w * 0.4, 0.16], '#c9502a', [0, y - w * 0.18, z]), box([w * 1.05, w * 0.36, 0.08], INK, [0, y - w * 0.62, z]));
  for (let i = 0; i < 4; i++) p.push(box([w * 0.19, w * 0.26, 0.1], CREAM, [(i - 1.5) * w * 0.25, y - w * 0.62, z + 0.01]));
};

function mask(): Part[] {
  const p: Part[] = [tube(0.68, 0.74, 0.22, INK, [0, 0.11, 0], [0, 0, 0], 20), tube(0.62, 0.62, 0.4, '#ffffff', [0, 0.4, 0], [0, 0, 0], 20), tube(0.72, 0.68, 0.14, GOLD, [0, 0.66, 0], [0, 0, 0], 20), ball([0.62, 0.3, 0.62], '#e8542a', [0, 0.72, 0], [0, 0, 0], 16)];
  // La cara mira hacia arriba, que es desde donde se ve la mesa.
  for (const k of [-1, 1]) p.push(ball([0.17, 0.08, 0.14], CREAM, [k * 0.24, 0.97, -0.06]), ball([0.07, 0.06, 0.07], INK, [k * 0.24, 1.03, -0.04]), box([0.32, 0.06, 0.08], INK, [k * 0.26, 0.99, -0.25], [0, k * 0.35, 0]));
  p.push(box([0.44, 0.06, 0.16], INK, [0, 0.92, 0.3], [0.5, 0, 0]));
  for (let i = 0; i < 3; i++) p.push(box([0.1, 0.07, 0.12], CREAM, [(i - 1) * 0.13, 0.94, 0.3], [0.5, 0, 0]));
  for (let i = 0; i < 5; i++) p.push(cone(0.1, 0.42, i % 2 ? GOLD : '#2fae8c', [(i - 2) * 0.24, 0.84, -0.6], [-0.9, 0, 0], 5));
  return p;
}

function statue(): Part[] {
  const p: Part[] = [box([1.7, 3.6, 1.4], '#8a4b2a', [0, 1.8, 0]), box([1.9, 0.4, 1.6], '#6d3419', [0, 0.2, 0]), box([1.9, 0.24, 1.6], GOLD, [0, 3.6, 0])];
  face(p, 0.72, 1.3, 2.5);
  for (let i = 0; i < 5; i++) p.push(cone(0.28, 1.1 + (2 - Math.abs(i - 2)) * 0.35, i % 2 ? GOLD : LAVA, [(i - 2) * 0.4, 4.2, 0], [0, 0, -(i - 2) * 0.16], 5));
  for (const y of [0.6, 1]) for (let i = 0; i < 4; i++) p.push(box([0.4, 0.1, 0.06], GOLD, [(i - 1.5) * 0.4, y, 0.72], [0, 0, i % 2 ? 0.6 : -0.6]));
  return p;
}

function palm(): Part[] {
  const p: Part[] = [];
  for (let i = 0; i < 6; i++) p.push(tube(0.17 - i * 0.012, 0.21 - i * 0.012, 0.76, i % 2 ? '#a8713f' : '#94602f', [i * i * 0.035, 0.36 + i * 0.7, 0], [0, 0, -0.03 * i], 7));
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785;
    p.push(ball([1.05, 0.07, 0.3], i % 2 ? '#2fae5c' : '#46c46a', [0.95 + Math.cos(a) * 0.85, 4.35, Math.sin(a) * 0.85], [0, -a, -0.32], 7), ball([0.6, 0.06, 0.2], '#2a9550', [0.95 + Math.cos(a) * 1.75, 3.86, Math.sin(a) * 1.75], [0, -a, -0.85], 6));
  }
  for (let i = 0; i < 3; i++) p.push(ball(0.19, '#7a4a2a', [0.95 + Math.cos(i * 2.1) * 0.22, 4.1, Math.sin(i * 2.1) * 0.22], [0, 0, 0], 8));
  return p;
}

function volcano(): Part[] {
  const p: Part[] = [];
  for (let i = 0; i < 6; i++) p.push(tube(2.1 + i * 1.05, 3.15 + i * 1.05, 1.5, i % 2 ? '#5a2a44' : '#4a2136', [0, 8.2 - i * 1.5, 0], [0, i * 0.4, 0], 9));
  for (let i = 0; i < 9; i++) p.push(rock(0.7 + (i % 3) * 0.3, '#6a3450', [Math.cos(i * 0.7) * 2.2, 8.8, Math.sin(i * 0.7) * 2.2]));
  for (let i = 0; i < 12; i++) p.push(rock([1.8, 1.1, 1.6], i % 2 ? '#2f8a58' : '#3a9f60', [Math.cos(i * 0.52) * 8.6, 0.3, Math.sin(i * 0.52) * 8.6], [0, i, 0]));
  return p;
}

const BALLS: Record<string, Part[]> = {
  acero: [ball(1, '#dfe7ea', [0, 0, 0], [0, 0, 0], 20), ball([1.02, 0.22, 1.02], '#8fa3ad', [0, 0, 0], [0, 0, 0], 20)],
  coco: [ball(1, '#7a4a2a', [0, 0, 0], [0, 0, 0], 16), ...[-1, 1].map((k) => ball(0.2, INK, [k * 0.3, 0.75, 0.5])), ball(0.2, INK, [0, 0.45, 0.82]), ball([1.02, 0.12, 1.02], CREAM, [0, -0.2, 0], [0.5, 0, 0], 16)],
  playa: [ball(1, '#ffffff', [0, 0, 0], [0, 0, 0], 18), ...['#ff5a5a', '#ffc145', '#2f9fd8'].map((c, i) => ball([1.02, 1.02, 0.3], c, [0, 0, 0], [0, i * 1.047, 0], 18))],
  pina: [ball(1, GOLD, [0, 0, 0], [0, 0, 0], 16), ...Array.from({ length: 14 }, (_, i) => ball(0.17, '#d98a1f', [Math.cos(i * 2.4) * 0.92, ((i % 5) - 2) * 0.3, Math.sin(i * 2.4) * 0.92])), ...[0, 1, 2, 3].map((i) => cone(0.24, 0.8, '#3f9c4a', [Math.cos(i * 1.57) * 0.2, 1.15, Math.sin(i * 1.57) * 0.2], [Math.sin(i * 1.57) * 0.4, 0, -Math.cos(i * 1.57) * 0.4], 5))],
  pez: [ball(1, '#ffd36e', [0, 0, 0], [0, 0, 0], 16), ball([0.95, 0.6, 0.95], '#ffffff', [0, -0.42, 0], [0, 0, 0], 16), ...[-1, 1].flatMap((k) => [ball(0.27, '#ffffff', [k * 0.5, 0.45, 0.72]), ball(0.13, INK, [k * 0.52, 0.5, 0.94]), cone(0.3, 0.5, '#2f9fd8', [k * 1.1, 0, 0], [0, 0, -k * 1.57], 5)]), ...Array.from({ length: 12 }, (_, i) => cone(0.08, 0.3, '#d98a1f', [Math.cos(i * 0.52), 0.35, Math.sin(i * 0.52)], [Math.sin(i * 0.52) * 1.2, 0, -Math.cos(i * 0.52) * 1.2], 4))],
  lava: [ball(1, '#ff5a2a', [0, 0, 0], [0, 0, 0], 16), ...Array.from({ length: 16 }, (_, i) => rock(0.36, INK, [Math.cos(i * 2.4) * Math.sin(i * 0.2 + 0.1) * 0.8, Math.cos(i * 0.2 + 0.1) * 0.8, Math.sin(i * 2.4) * Math.sin(i * 0.2 + 0.1) * 0.8]))],
  perla: [ball(1, '#4a4f8a', [0, 0, 0], [0, 0, 0], 20), ball([1.02, 0.3, 1.02], '#b9a8ff', [0, 0.1, 0], [0.6, 0, 0.3], 20)],
  tiki: (() => { const p = [ball(1, '#2fae8c', [0, 0, 0], [0, 0, 0], 16)]; face(p, 0.86, 1.2, 0.25); p.push(ball([1.03, 0.2, 1.03], GOLD, [0, 0.72, 0], [0, 0, 0], 16)); return p; })(),
};
export const ballModel = (id: string) => model(fuse(BALLS[id] ?? BALLS.acero!));

export class Island extends World {
  readonly bits;
  constructor(skin: string) {
    super({ mood: MOODS[0]!, near: 30, far: 85, sun: [-7, 16, 5], shadow: 14 });
    const batch = (parts: Part[], max: number, options = {}) => new Batch(this.scene, fuse(parts), max, options);
    const glow = { material: bright(), shadow: false };
    this.bits = {
      sea: batch([tube(80, 80, 0.2, '#1fa7b8', [0, -1.6, 0], [0, 0, 0], 40)], 1), sand: batch([tube(1, 1.12, 1, '#ffffff', [0, 0, 0], [0, 0, 0], 28)], 6),
      base: batch([box([9.4, 0.9, 16.4], '#6d3419', [0, -0.62, 0]), box([9.9, 0.3, 16.9], '#8a4b2a', [0, -0.9, 0])], 1), floor: batch([box([9, 0.2, 16], '#ffffff', [0, -0.1, 0])], 3), disc: batch([tube(1, 1, 0.02, '#ffffff', [0, 0, 0], [0, 0, 0], 40)], 30, { shadow: false }),
      cane: batch([tube(0.16, 0.16, 1, '#ffffff', [0, 0, 0], [0, 0, Math.PI / 2], 8)], 90), knot: batch([tube(0.19, 0.19, 0.1, '#a86f2c', [0, 0, 0], [0, 0, Math.PI / 2], 8)], 160),
      mask: batch(mask(), 3), torch: batch([tube(0.09, 0.14, 0.7, '#8a4b2a', [0, 0.35, 0]), tube(0.28, 0.16, 0.28, INK, [0, 0.76, 0]), tube(0.42, 0.42, 0.05, GOLD, [0, 0.03, 0], [0, 0, 0], 16)], 3), flame: batch([cone(0.26, 0.8, '#ffffff', [0, 0.4, 0], [0, 0, 0], 6)], 40, glow),
      totem: batch(small(), 4), kicker: batch([box([1, 0.5, 1], '#ffffff', [0, 0.25, 0])], 2), wedge: batch([wedge()], 2, { material: both() }), wedge2: batch([wedge(-1)], 2, { material: both() }), band: batch([box([1, 0.3, 0.16], '#ffffff', [0, 0.36, 0])], 4),
      flipper: batch([box([1.72, 0.34, 0.3], GOLD, [0.92, 0.3, 0]), tube(0.29, 0.29, 0.4, GOLD, [0, 0.3, 0], [0, 0, 0], 16), tube(0.15, 0.15, 0.5, LAVA, [0, 0.32, 0], [0, 0, 0], 14), tube(0.17, 0.17, 0.34, GOLD, [1.8, 0.3, 0], [0, 0, 0], 12), box([1.6, 0.12, 0.38], LAVA, [0.95, 0.28, 0])], 2),
      shell: batch([ball([0.24, 0.1, 0.22], '#ffb3a0', [0, 0.16, 0], [0, 0, 0], 8), ...[-2, -1, 0, 1, 2].map((i) => box([0.045, 0.06, 0.34], '#fff3e2', [i * 0.075, 0.24, 0.02], [0, i * 0.24, 0]))], 10),
      ring: batch(Array.from({ length: 12 }, (_, i) => rock(0.27, i % 2 ? '#5a2a44' : '#4a2136', [Math.cos(i * 0.524) * 0.72, 0.1, Math.sin(i * 0.524) * 0.72], [i, i, 0])), 1), lava: batch([tube(1, 1, 0.04, '#ffffff', [0, 0, 0], [0, 0, 0], 24)], 6, glow),
      statue: batch(statue(), 4), palm: batch(palm(), 18), volcano: batch(volcano(), 1), flow: batch([ball([0.5, 0.2, 1.5], '#ffffff')], 40, glow), smoke: batch([rock(1, '#ffffff')], 30, { shadow: false }),
      wave: batch([box([2.2, 0.03, 0.14], '#ffffff')], 60, { material: bright(0.55), shadow: false }), bird: batch([box([0.5, 0.06, 0.16], '#ffffff', [0.25, 0, 0], [0, 0, 0.35]), box([0.5, 0.06, 0.16], '#ffffff', [-0.25, 0, 0], [0, 0, -0.35])], 6), hut: batch(hut(), 4),
    };
    this.balls = Array.from({ length: 6 }, () => { const mesh = ballModel(skin); mesh.visible = false; this.scene.add(mesh); return mesh; });
  }
  readonly balls;
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}

function small(): Part[] {
  const p: Part[] = [box([0.5, 1, 0.6], '#2fae8c', [0, 0.5, 0]), box([0.58, 0.16, 0.7], GOLD, [0, 1.02, 0])];
  for (const k of [-1, 1]) for (const s of [-1, 1]) p.push(box([0.06, 0.16, 0.16], CREAM, [s * 0.25, 0.68, k * 0.14]), box([0.07, 0.08, 0.08], INK, [s * 0.255, 0.68, k * 0.14]));
  p.push(box([0.52, 0.14, 0.4], INK, [0, 0.34, 0]), cone(0.16, 0.36, LAVA, [0, 1.26, 0], [0, 0, 0], 5));
  return p;
}
/** Se ve por las dos caras: al espejarlo se le da la vuelta. */
const both = () => Object.assign(solid(), { side: DoubleSide });
/** Triángulo de los rebotadores, en la esquina que mira a la pala. */
function wedge(side = 1): Part {
  const part = tube(1, 1, 0.5, '#ffffff', [0, 0.25, 0], [0, 0, 0], 3);
  // Tres vértices de un prisma, llevados a las esquinas del rebotador.
  const position = part.getAttribute('position');
  const corners = [[84, 410], [122, 484], [84, 462]] as const;
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const near = Math.hypot(x, z) < 0.1 ? null : Math.round((Math.atan2(x, z) + Math.PI * 2) / (Math.PI * 2 / 3)) % 3;
    const [cx, cy] = near === null ? [96.7, 452] : corners[near]!;
    position.setXYZ(i, side * ((cx - 190) / 40), position.getY(i), (cy - 330) / 40);
  }
  part.computeVertexNormals();
  return part;
}
function hut(): Part[] {
  const p: Part[] = [cone(2.1, 1.6, '#d9a441', [0, 2.9, 0], [0, 0, 0], 8), cone(1.5, 1.2, '#e8bd62', [0, 3.5, 0], [0, 0, 0], 8), box([2.4, 0.9, 0.5], '#a8713f', [0, 0.45, 0.9]), box([2.7, 0.14, 0.8], GOLD, [0, 0.95, 0.9])];
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(tube(0.09, 0.09, 2.4, '#8a4b2a', [x * 1.2, 1.2, z * 0.9]));
  ['#ff5a5a', '#2fae8c', '#ffc145'].forEach((c, i) => p.push(tube(0.12, 0.08, 0.36, c, [(i - 1) * 0.6, 1.2, 0.9]), ball(0.09, '#fff', [(i - 1) * 0.6, 1.4, 0.9])));
  return p;
}
