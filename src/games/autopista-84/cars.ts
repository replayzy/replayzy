import { BoxGeometry, Color, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape, Vector2 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, cut, join, orb, piece, print, ring, rod, slab, strut, turned } from '@/game-kit/studio';
import type { Piece, Triple } from '@/game-kit/studio';
import type { CarKind } from './drive';

type Layer = 'paint' | 'second' | 'trim' | 'metal' | 'glass' | 'red' | 'white' | 'amber' | 'plate';
/** Rueda: lado, a lo largo, radio y ancho. */
type Wheel = readonly [x: number, z: number, radius: number, width: number];
interface Kit { layers: Partial<Record<Layer, Piece[]>>; wheels: readonly Wheel[] }

const RUBBER = '#141414';
const PLASTIC = '#1f2022';

function bend(geometry: BufferGeometry, move: (x: number, y: number, z: number) => Triple, crease = 0.6): Piece {
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) spots.setXYZ(i, ...move(spots.getX(i), spots.getY(i), spots.getZ(i)));
  return toCreasedNormals(geometry, crease);
}
const ease = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

interface Shell {
  /** Silueta de lado, de atrás hacia delante: [adelante, alto]. */
  line: readonly (readonly [number, number])[];
  width: number;
  low?: number;
  axles: readonly number[];
  radius?: number;
  bevel?: number;
  /** Cuánto se estrechan las puntas y cuánto se cierran los costados hacia arriba. */
  taper?: number;
  tumble?: number;
}
function outline({ line, low = 0.24, axles, radius = 0.33 }: Shell, grow = 0) {
  const arch = radius + 0.06 - grow;
  const around = (f: number) => {
    const from = Math.asin(Math.max(-0.9, (low - radius) / arch));
    return Array.from({ length: 15 }, (_, i) => {
      const a = from + ((Math.PI - 2 * from) * i) / 14;
      return [f + Math.cos(a) * arch, radius + Math.sin(a) * arch] as const;
    });
  };
  return [...line, ...axles.flatMap(around)];
}
/** Carrocería: la silueta con grosor, cantos redondos, morro estrecho y costados algo cerrados. */
function shell(spec: Shell): Piece {
  const { line, width, bevel = 0.09, taper = 0.1, tumble = 0.09 } = spec;
  const [back, front] = [line[0]![0], line.at(-1)![0]];
  const half = (front - back) / 2;
  const solid = new ExtrudeGeometry(new Shape(outline(spec).map(([f, y]) => new Vector2(f, y))), { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4 }).translate(0, 0, bevel - width / 2);
  solid.clearGroups();
  // Con triángulos pequeños, la chapa se curva sin aristas raras.
  const fine = new TessellateModifier(0.24, 7).modify(solid);
  return bend(piece(fine, { turn: [0, Math.PI / 2, 0] }), (x, y, z) => {
    const end = ease((Math.abs(z + (front + back) / 2) / half - 0.55) / 0.45);
    const waist = 1 - Math.max(0, y - 0.62) ** 2 * tumble * 3.2 - Math.max(0, 0.62 - y) ** 2 * 0.16;
    return [x * (1 - end * end * taper) * waist, y, z];
  }, 0.5);
}
/** Franja que abraza toda la carrocería por el centro. */
const stripe = (spec: Shell, x: number, width: number, color: string) => {
  const line = spec.line.map(([f, y]) => [f * 1.003, y + 0.006] as const);
  return cut([...line, [line.at(-1)![0], 0.4], [line[0]![0], 0.4]], width, 0, { at: [x, 0, 0], turn: [0, Math.PI / 2, 0], color });
};

interface Cabin { belt: readonly [front: number, rear: number, half: number, y: number]; roof: readonly [front: number, rear: number, half: number, y: number]; post?: number }
/** Cristales, montantes y techo. */
function cabin({ belt, roof, post }: Cabin) {
  const glass = bend(piece(new BoxGeometry(1, 1, 1, 1, 1, 1)), (x, y, z) => {
    const [front, rear, half, high] = y > 0 ? roof : belt;
    return [Math.sign(x) * half, high - (y > 0 ? 0 : 0.03), z < 0 ? -front : -rear];
  }, 0.2);
  const corner = (at: Cabin['belt'], x: number, end: 0 | 1): Triple => [x * at[2], at[3], -at[end]];
  const posts = [-1, 1].flatMap((x) => [strut(corner(belt, x, 0), corner(roof, x, 0), 0.035), strut(corner(belt, x, 1), corner(roof, x, 1), 0.05),
    ...(post === undefined ? [] : [strut([x * belt[2], belt[3], -post], [x * roof[2], roof[3], -post + 0.04], 0.036)])]);
  const top = slab(roof[2] * 2 + 0.08, 0.075, roof[0] - roof[1] + 0.12, 0.035, { at: [0, roof[3] + 0.01, -(roof[0] + roof[1]) / 2] });
  return { glass, paint: [...posts, top] };
}
const plate = (y: number, z: number) => piece(new BoxGeometry(0.52, 0.115, 0.012), { at: [0, y, z] }, true);
const pair = (make: (side: number) => Piece | Piece[]) => [-1, 1].flatMap(make);
const wide = (axles: readonly number[], x: number, radius: number, width: number): Wheel[] => axles.flatMap((f) => [-1, 1].map((s) => [s * x, -f, radius, width] as const));

/** Berlina de tres volúmenes de los ochenta. */
const SALOON: Shell = { width: 1.7, axles: [1.36, -1.24], line: [[-2.2, 0.3], [-2.21, 0.62], [-2.17, 0.9], [-2.1, 0.95], [-1.3, 0.985], [0.86, 0.94], [1.6, 0.87], [2.08, 0.79], [2.17, 0.72], [2.18, 0.3]] };
function saloon(): Kit {
  const top = cabin({ belt: [0.92, -1.5, 0.77, 0.95], roof: [0.18, -1.02, 0.6, 1.385], post: -0.35 });
  return {
    wheels: wide(SALOON.axles, 0.75, 0.31, 0.2),
    layers: {
      paint: [shell(SALOON), ...top.paint],
      glass: [top.glass],
      trim: [
        slab(1.68, 0.17, 0.14, 0.05, { at: [0, 0.46, 2.23], color: PLASTIC }), slab(1.66, 0.19, 0.14, 0.05, { at: [0, 0.44, -2.2], color: PLASTIC }), slab(1.24, 0.17, 0.05, 0.015, { at: [0, 0.69, -2.17], color: '#0c0d0e' }),
        ...pair((s) => [block(0.02, 0.07, 3.0, { at: [s * 0.853, 0.56, 0.05], color: PLASTIC }), slab(0.12, 0.11, 0.17, 0.03, { at: [s * 0.86, 1.02, -0.68], color: PLASTIC }), ...[-0.95, 0.35, 1.3].map((z) => block(0.004, 0.5, 0.012, { at: [s * 0.851, 0.68, z], color: '#0a0a0a' }))]),
        block(1.5, 0.012, 0.012, { at: [0, 0.975, 1.42], color: '#0a0a0a' }), slab(1.5, 0.12, 4, 0.04, { at: [0, 0.24, 0], color: '#0c0c0c' }), block(0.62, 0.17, 0.012, { at: [0, 0.71, 2.2], color: '#101112' }),
      ],
      metal: [rod(0.028, 0.028, 0.14, { at: [-0.5, 0.26, 2.22], turn: [Math.PI / 2, 0, 0] })],
      red: pair((s) => slab(0.36, 0.17, 0.05, 0.015, { at: [s * 0.55, 0.71, 2.19] })),
      amber: pair((s) => slab(0.1, 0.17, 0.05, 0.015, { at: [s * 0.77, 0.71, 2.18] })),
      white: pair((s) => slab(0.34, 0.15, 0.05, 0.02, { at: [s * 0.56, 0.69, -2.18] })),
      plate: [plate(0.71, 2.212)],
    },
  };
}
const add = (kit: Kit, more: Kit['layers']): Kit => {
  const layers = { ...kit.layers };
  for (const [name, pieces] of Object.entries(more) as [Layer, Piece[]][]) layers[name] = [...(layers[name] ?? []), ...pieces];
  return { ...kit, layers };
};

const BOX: Shell = { width: 1.82, axles: [1.55, -1.45], low: 0.28, line: [[-2.38, 0.32], [-2.39, 0.7], [-2.37, 1.08], [1.5, 1.08], [2.05, 1.0], [2.36, 0.84], [2.4, 0.32]], tumble: 0.02 };
/** Furgoneta. `glazed`: con ventanas también atrás. */
function van(glazed: boolean): Kit {
  const top = cabin({ belt: [1.72, -2.36, 0.88, 1.06], roof: [1.02, -2.3, 0.8, 1.96], post: 0.35 });
  const sheet = (s: number, z: number, length: number) => bend(block(0.03, 0.88, length), (x, y, k) => [s * (0.875 - (y + 0.44) * 0.086) + x, 1.51 + y, z + k]);
  return {
    wheels: wide(BOX.axles, 0.8, 0.33, 0.21),
    layers: {
      paint: [shell(BOX), ...top.paint],
      second: [...(glazed ? pair((s) => [sheet(s, 0.62, 0.12), sheet(s, 1.55, 0.12)]) : [...pair((s) => sheet(s, 0.98, 2.66)), bend(block(1.6, 0.88, 0.02), (x, y, z) => [x * (1 - y * 0.05), 1.5 + y, 2.345 + z])])],
      glass: [top.glass, ...(glazed ? [] : pair((s) => block(0.5, 0.42, 0.02, { at: [s * 0.36, 1.58, 2.365] })))],
      trim: [slab(1.82, 0.2, 0.15, 0.05, { at: [0, 0.44, 2.42], color: PLASTIC }), slab(1.8, 0.22, 0.15, 0.05, { at: [0, 0.44, -2.42], color: PLASTIC }), slab(1.2, 0.2, 0.04, 0.015, { at: [0, 0.76, -2.39], color: '#0c0d0e' }), slab(1.6, 0.12, 4.4, 0.04, { at: [0, 0.27, 0], color: '#0c0c0c' }),
        block(0.012, 1.45, 0.012, { at: [0, 1.2, 2.395], color: '#0a0a0a' }), ...pair((s) => [slab(0.13, 0.24, 0.12, 0.03, { at: [s * 0.98, 1.28, -1.5], color: PLASTIC }), block(0.02, 0.09, 2.1, { at: [s * 0.91, 0.6, 0.02], color: PLASTIC })])],
      red: pair((s) => slab(0.13, 0.42, 0.05, 0.02, { at: [s * 0.81, 0.86, 2.38] })), amber: pair((s) => slab(0.13, 0.12, 0.05, 0.02, { at: [s * 0.81, 1.15, 2.37] })),
      white: pair((s) => slab(0.26, 0.2, 0.05, 0.02, { at: [s * 0.7, 0.76, -2.4] })), plate: [plate(0.7, 2.4)],
    },
  };
}

function lorry(): Kit {
  const doors = 5.5;
  return {
    wheels: [...wide([4.35, -2.6], 0.98, 0.5, 0.28), ...wide([-3.75], 0.98, 0.5, 0.28)],
    layers: {
      paint: [slab(2.36, 2.75, 7.7, 0.05, { at: [0, 2.32, 1.63] })],
      second: [slab(2.26, 1.95, 1.9, 0.16, { at: [0, 1.62, -4.5] }), slab(2.1, 0.55, 1.5, 0.2, { at: [0, 2.75, -4.35] })],
      glass: [slab(2.0, 0.74, 0.06, 0.02, { at: [0, 2.05, -5.45] }), ...pair((s) => block(0.04, 0.66, 0.9, { at: [s * 1.13, 2.03, -4.7] }))],
      trim: [block(1.0, 0.24, 10, { at: [0, 0.78, 0.2], color: '#161718' }), slab(2.3, 0.4, 0.2, 0.06, { at: [0, 0.6, -5.4], color: PLASTIC }), block(2.2, 0.12, 0.1, { at: [0, 0.5, 5.35], color: '#26272a' }), block(1.5, 0.5, 0.05, { at: [0, 1.25, -5.46], color: '#0d0e10' }),
        ...pair((s) => [block(0.5, 0.42, 0.02, { at: [s * 0.95, 0.42, 4.5], color: '#0d0d0d' }), block(0.04, 0.4, 3.4, { at: [s * 1.12, 0.72, 0], color: '#2a2b2e' }), slab(0.14, 0.42, 0.1, 0.03, { at: [s * 1.3, 2.0, -5.2], color: PLASTIC })]), block(0.014, 2.6, 0.01, { at: [0, 2.32, doors - 0.015], color: '#0a0a0a' })],
      metal: [...pair((s) => [0.28, 0.82].map((x) => rod(0.02, 0.02, 2.55, { at: [s * x, 2.32, doors + 0.02] }, 8))), ...pair((s) => [0.28, 0.82].map((x) => slab(0.05, 0.03, 0.22, 0.01, { at: [s * x - s * 0.08, 1.55, doors + 0.03], turn: [0, Math.PI / 2, 0] }))), block(2.38, 0.06, 0.05, { at: [0, 0.98, doors] }), block(2.38, 0.06, 0.05, { at: [0, 3.68, doors] })],
      red: [...pair((s) => slab(0.34, 0.13, 0.05, 0.015, { at: [s * 0.86, 0.76, 5.42] })), ...pair((s) => block(0.5, 0.05, 0.012, { at: [s * 0.86, 1.06, doors + 0.012] }))], amber: pair((s) => slab(0.12, 0.13, 0.05, 0.015, { at: [s * 0.6, 0.76, 5.42] })),
      white: pair((s) => slab(0.34, 0.2, 0.06, 0.02, { at: [s * 0.85, 0.78, -5.5] })), plate: [plate(0.76, 5.42)],
    },
  };
}
/** Portacoches con la rampa echada. */
function carrier(): Kit {
  const [z0, y0, z1, y1] = [4.4, 0.16, -1.5, 1.95];
  const tilt = Math.atan2(y1 - y0, z0 - z1);
  const long = Math.hypot(y1 - y0, z0 - z1);
  const middle: Triple = [0, (y0 + y1) / 2, (z0 + z1) / 2];
  return {
    wheels: wide([3.2, -0.6], 0.96, 0.46, 0.26),
    layers: {
      second: [slab(2.2, 1.7, 1.9, 0.14, { at: [0, 1.45, -3.4] }), slab(1.9, 0.3, 1.2, 0.12, { at: [0, 2.35, -3.3] })],
      glass: [slab(1.95, 0.66, 0.06, 0.02, { at: [0, 1.85, -4.35] }), ...pair((s) => block(0.04, 0.6, 0.85, { at: [s * 1.1, 1.85, -3.6] })), block(1.5, 0.45, 0.04, { at: [0, 1.95, -2.45] })],
      metal: [block(2.3, 0.07, long, { at: middle, turn: [tilt, 0, 0] })],
      trim: [block(0.9, 0.2, 7, { at: [0, 0.62, -0.7], color: '#17181a' }), ...pair((s) => Array.from({ length: 9 }, (_, i) => {
        const t = (i + 0.5) / 9;
        return block(0.15, 0.15, long / 9 - 0.005, { at: [s * 1.12, y0 + (y1 - y0) * t + 0.09, z0 + (z1 - z0) * t], turn: [tilt, 0, 0], color: i % 2 ? '#141414' : '#d9a514' });
      })), ...pair((s) => strut([s * 0.95, 0.6, -1.3], [s * 0.95, 1.9, -1.4], 0.07, '#232427')), slab(2.24, 0.36, 0.2, 0.05, { at: [0, 0.55, -4.35], color: PLASTIC })],
      red: pair((s) => slab(0.13, 0.2, 0.05, 0.015, { at: [s * 1.12, 0.62, 3.6] })), amber: [...pair((s) => orb(0.1, { at: [s * 0.7, 2.58, -3.2], scale: [1, 0.9, 1] })), block(1.2, 0.05, 0.05, { at: [0, 2.52, -2.72] })],
      white: pair((s) => slab(0.32, 0.18, 0.06, 0.02, { at: [s * 0.82, 0.75, -4.4] })),
    },
  };
}

export const TRAFFIC: Record<CarKind, () => Kit> = {
  sedan: saloon,
  van: () => van(false),
  taxi: () => add(saloon(), { white: [slab(0.5, 0.15, 0.17, 0.04, { at: [0, 1.5, 0.35] })], second: pair((s) => block(0.006, 0.16, 2.2, { at: [s * 0.852, 0.74, 0.1] })) }),
  truck: lorry,
  ramp: carrier,
  police: () => add(saloon(), { second: pair((s) => block(0.006, 0.24, 3.1, { at: [s * 0.852, 0.72, 0.05] })), trim: [slab(1.1, 0.05, 0.26, 0.02, { at: [0, 1.45, 0.3], color: PLASTIC })], glass: pair((s) => slab(0.46, 0.12, 0.22, 0.04, { at: [s * 0.3, 1.52, 0.3] })) }),
};

const COUPE: Shell = { width: 1.72, axles: [1.36, -1.22], line: [[-2.12, 0.3], [-2.16, 0.6], [-2.12, 0.93], [-2.0, 0.985], [-1.6, 0.99], [0.75, 0.92], [1.5, 0.83], [2.1, 0.69], [2.2, 0.6], [2.2, 0.3]] };
const MUSCLE: Shell = { width: 1.88, axles: [1.45, -1.32], radius: 0.36, bevel: 0.11, line: [[-2.3, 0.32], [-2.36, 0.62], [-2.3, 0.95], [-2.2, 1.02], [-1.4, 1.05], [-0.6, 0.98], [0.7, 0.98], [1.9, 0.92], [2.28, 0.84], [2.34, 0.6], [2.3, 0.32]] };
const WEDGE: Shell = { width: 1.92, axles: [1.32, -1.3], radius: 0.34, bevel: 0.07, taper: 0.07, tumble: 0.14, line: [[-2.1, 0.32], [-2.18, 0.62], [-2.14, 0.9], [-1.5, 0.98], [-0.3, 0.93], [0.6, 0.8], [1.5, 0.62], [2.2, 0.44], [2.24, 0.36], [2.2, 0.28]] };
const BUBBLE: Shell = { width: 1.42, axles: [0.98, -0.92], radius: 0.27, bevel: 0.17, taper: 0.22, line: [[-1.5, 0.3], [-1.6, 0.46], [-1.57, 0.68], [-1.42, 0.84], [-1.1, 0.91], [0.6, 0.9], [1.0, 0.88], [1.34, 0.77], [1.53, 0.6], [1.55, 0.42], [1.48, 0.3]] };
const NOSE: Shell = { width: 0.62, axles: [], bevel: 0.1, taper: 0.4, line: [[-1.2, 0.2], [-1.2, 0.75], [-0.6, 0.86], [-0.1, 0.64], [0.6, 0.6], [1.6, 0.42], [2.2, 0.3], [2.25, 0.2]] };

const chrome = (y: number, z: number, w: number) => slab(w, 0.11, 0.12, 0.045, { at: [0, y, z] });
const tips = (x: number, y: number, z: number) => pair((s) => turned([[0.03, 0], [0.042, 0], [0.042, 0.16], [0.032, 0.16], [0.03, 0.02]], { at: [s * x, y, z], turn: [Math.PI / 2, 0, 0] }, 20));
const lines = (half: number, y: number, tall: number, doors: readonly number[]) => pair((s) => doors.map((z) => block(0.004, tall, 0.012, { at: [s * half, y, z], color: '#0a0a0a' })));

/** Coches de quien juega: carrocería, colores y acabado. */
const PLAYERS: Record<string, { color: string; second: string; metal?: number; build: () => Kit }> = {
  rayas: { color: '#e4dcc8', second: '#b23a24', build: () => {
    const top = cabin({ belt: [0.82, -1.86, 0.78, 0.94], roof: [0.02, -0.86, 0.6, 1.3], post: -0.42 });
    const bands = ['#9c2c20', '#c8622a', '#d9a03a'];
    return { wheels: wide(COUPE.axles, 0.77, 0.32, 0.23), layers: {
      paint: [shell(COUPE), ...top.paint, slab(1.5, 0.045, 0.34, 0.02, { at: [0, 1.13, 2.0], turn: [-0.1, 0, 0] }), ...pair((s) => slab(0.05, 0.16, 0.2, 0.02, { at: [s * 0.62, 1.05, 2.0] }))],
      glass: [top.glass],
      trim: [...bands.flatMap((color, i) => [stripe(COUPE, -0.17 + i * 0.17, 0.15, color), block(0.15, 0.006, 0.98, { at: [-0.17 + i * 0.17, 1.352, 0.42], color })]), slab(1.7, 0.2, 0.14, 0.05, { at: [0, 0.44, 2.17], color: PLASTIC }), slab(1.7, 0.2, 0.14, 0.05, { at: [0, 0.42, -2.2], color: PLASTIC }), slab(1.42, 0.2, 0.03, 0.01, { at: [0, 0.71, 2.14], color: '#121314' }),
        ...lines(0.861, 0.66, 0.42, [-0.85, 0.42]), ...pair((s) => slab(0.13, 0.11, 0.16, 0.03, { at: [s * 0.87, 1.0, -0.55], color: PLASTIC })), slab(1.5, 0.12, 3.9, 0.04, { at: [0, 0.24, 0], color: '#0c0c0c' }), ...Array.from({ length: 5 }, (_, i) => block(1.06, 0.012, 0.05, { at: [0, 1.235 - i * 0.055, 1.05 + i * 0.16], color: '#121314' }))],
      metal: tips(0.5, 0.27, 2.12), red: pair((s) => slab(0.34, 0.14, 0.05, 0.015, { at: [s * 0.52, 0.71, 2.155] })), amber: pair((s) => slab(0.12, 0.14, 0.05, 0.015, { at: [s * 0.76, 0.71, 2.14] })), white: pair((s) => slab(0.36, 0.1, 0.05, 0.02, { at: [s * 0.55, 0.56, -2.21] })), plate: [plate(0.44, 2.246)],
    } };
  } },
  furgo: { color: '#4d7f7c', second: '#e6dfcc', build: () => add(van(true), {
    metal: [...[-1.2, 0, 1.3].map((z) => rod(0.022, 0.022, 1.7, { at: [0, 2.1, z], turn: [0, 0, Math.PI / 2] }, 10)), ...pair((s) => rod(0.022, 0.022, 3, { at: [s * 0.72, 2.1, 0.05], turn: [Math.PI / 2, 0, 0] }, 10)), chrome(0.5, 2.5, 1.6)],
    second: [slab(1.56, 0.02, 4.2, 0.01, { at: [0, 2.015, 0.6], scale: [1, 1, 0.78] }), piece(orb(1, {}, 32), { at: [0.22, 2.17, 0.1], scale: [0.27, 0.045, 1.55] })],
    trim: [piece(orb(1, {}, 32), { at: [0.22, 2.172, 0.1], scale: [0.05, 0.046, 1.56], color: '#a5402c' })],
  }) },
  huevo: { color: '#b9c9b4', second: '#e9e4d6', build: () => {
    const top = cabin({ belt: [0.62, -1.08, 0.62, 0.89], roof: [0.2, -0.72, 0.5, 1.29], post: -0.32 });
    return { wheels: wide(BUBBLE.axles, 0.61, 0.26, 0.15), layers: {
      paint: [shell(BUBBLE), ...top.paint], second: [slab(0.72, 0.03, 0.6, 0.012, { at: [0, 1.345, 0.22] })], glass: [top.glass],
      metal: [chrome(0.42, 1.56, 1.2), chrome(0.4, -1.52, 1.2), ...pair((s) => [ring(0.105, 0.014, { at: [s * 0.46, 0.66, -1.44] }), rod(0.016, 0.016, 0.24, { at: [s * 0.69, 1.02, -0.42] })])],
      trim: [...lines(0.711, 0.62, 0.36, [-0.45, 0.32]), slab(1.2, 0.1, 2.7, 0.04, { at: [0, 0.24, 0], color: '#0c0c0c' }), ...Array.from({ length: 6 }, (_, i) => block(0.56, 0.012, 0.03, { at: [0, 0.79 - i * 0.028, 1.475 + i * 0.02], color: '#161718' }))],
      red: pair((s) => slab(0.1, 0.17, 0.06, 0.03, { at: [s * 0.52, 0.62, 1.52] })), amber: pair((s) => slab(0.1, 0.07, 0.06, 0.03, { at: [s * 0.52, 0.74, 1.49] })), white: pair((s) => orb(0.1, { at: [s * 0.46, 0.66, -1.44], scale: [1, 1, 0.4] })), plate: [plate(0.54, 1.6)],
    } };
  } },
  musculo: { color: '#16181c', second: '#b4541c', metal: 0.5, build: () => {
    const top = cabin({ belt: [0.55, -1.75, 0.82, 0.99], roof: [-0.1, -1.0, 0.63, 1.34] });
    return { wheels: wide(MUSCLE.axles, 0.83, 0.36, 0.28), layers: {
      paint: [shell(MUSCLE), ...top.paint, slab(0.62, 0.12, 0.85, 0.05, { at: [0, 1.0, -1.25] }), slab(1.7, 0.05, 0.3, 0.02, { at: [0, 1.12, 2.16], turn: [-0.2, 0, 0] })],
      second: [stripe(MUSCLE, -0.27, 0.3, '#ffffff'), stripe(MUSCLE, 0.27, 0.3, '#ffffff'), ...pair((s) => block(0.3, 0.006, 1.02, { at: [s * 0.27, 1.392, 0.55] }))], glass: [top.glass],
      metal: [chrome(0.48, 2.36, 1.78), chrome(0.46, -2.34, 1.78), ...tips(0.62, 0.28, 2.26)],
      trim: [slab(1.62, 0.23, 0.04, 0.015, { at: [0, 0.75, 2.335], color: '#0b0b0c' }), slab(1.5, 0.22, 0.04, 0.015, { at: [0, 0.72, -2.32], color: '#0b0b0c' }), ...lines(0.941, 0.68, 0.46, [-0.65, 0.7]), slab(1.6, 0.12, 4.2, 0.04, { at: [0, 0.27, 0], color: '#0c0c0c' })],
      red: pair((s) => [0.34, 0.53, 0.72].map((x) => slab(0.15, 0.15, 0.05, 0.02, { at: [s * x, 0.75, 2.35] }))), white: pair((s) => orb(0.1, { at: [s * 0.62, 0.72, -2.33], scale: [1, 1, 0.4] })), plate: [plate(0.62, 2.43)],
    } };
  } },
  helados: { color: '#e9e4d8', second: '#a94a52', build: () => add(van(false), {
    trim: [slab(1.3, 0.72, 0.03, 0.01, { at: [0, 1.56, 2.37], color: '#1a1c1e' }), ...pair((s) => Array.from({ length: 8 }, (_, i) => block(0.55, 0.012, 0.21, { at: [s * 1.06, 1.93, 0.1 + i * 0.21], turn: [0, 0, -s * 0.42], color: i % 2 ? '#ece6da' : '#a94a52' }))), turned([[0, 0], [0.13, 0.42], [0.14, 0.44], [0, 0.44]], { at: [0, 2.03, -0.9], color: '#b98142' }, 24), orb(0.17, { at: [0, 2.56, -0.9], color: '#efe6d4' }), orb(0.12, { at: [0, 2.72, -0.9], color: '#efe6d4' })],
    second: [slab(1.62, 0.09, 0.03, 0.01, { at: [0, 1.06, 2.385] }), ...pair((s) => block(0.012, 0.1, 4.3, { at: [s * 0.906, 0.86, 0] }))], metal: [chrome(0.5, 2.5, 1.6)],
  }) },
  cuna: { color: '#a9adb0', second: '#26282b', metal: 0.75, build: () => {
    const top = cabin({ belt: [0.95, -1.2, 0.76, 0.86], roof: [-0.12, -0.7, 0.55, 1.14] });
    return { wheels: wide(WEDGE.axles, 0.84, 0.34, 0.3), layers: {
      paint: [shell(WEDGE), ...top.paint, slab(1.86, 0.05, 0.42, 0.02, { at: [0, 1.25, 2.02], turn: [-0.12, 0, 0] }), ...pair((s) => [slab(0.05, 0.36, 0.3, 0.02, { at: [s * 0.86, 1.08, 1.98] }), slab(0.06, 0.32, 0.3, 0.02, { at: [s * 0.62, 1.1, 1.0] })])], glass: [top.glass],
      trim: [slab(1.72, 0.26, 0.04, 0.015, { at: [0, 0.7, 2.15], color: '#0b0b0c' }), ...Array.from({ length: 6 }, (_, i) => block(1.0, 0.016, 0.09, { at: [0, 1.07 - i * 0.03, 0.98 + i * 0.15], color: '#121314' })), ...pair((s) => slab(0.1, 0.24, 0.62, 0.04, { at: [s * 0.9, 0.74, 0.55], color: '#101112' })), ...lines(0.961, 0.6, 0.34, [-0.6, 0.35]), slab(1.7, 0.18, 0.12, 0.03, { at: [0, 0.38, 2.14], color: '#0c0c0c' }), slab(1.6, 0.1, 3.9, 0.04, { at: [0, 0.25, 0], color: '#0c0c0c' })],
      metal: [...tips(0.16, 0.36, 2.14), ...tips(0.27, 0.36, 2.14)], red: pair((s) => slab(0.42, 0.13, 0.05, 0.015, { at: [s * 0.58, 0.72, 2.17] })), amber: pair((s) => slab(0.12, 0.13, 0.05, 0.015, { at: [s * 0.29, 0.72, 2.17] })), white: pair((s) => slab(0.3, 0.04, 0.05, 0.015, { at: [s * 0.62, 0.45, -2.2] })), plate: [plate(0.56, 2.2)],
    } };
  } },
  formula: { color: '#a3201b', second: '#e6e0d2', build: () => ({
    wheels: [...wide([1.55], 0.82, 0.31, 0.3), ...wide([-1.4], 0.8, 0.35, 0.46)],
    layers: {
      paint: [shell(NOSE), ...pair((s) => slab(0.5, 0.34, 1.7, 0.08, { at: [s * 0.52, 0.34, 0.25] })), slab(1.52, 0.03, 0.42, 0.012, { at: [0, 1.0, 2.05], turn: [-0.16, 0, 0] })],
      second: [...pair((s) => [slab(0.03, 0.42, 0.62, 0.012, { at: [s * 0.77, 0.86, 2.02] }), slab(0.03, 0.2, 0.42, 0.01, { at: [s * 0.8, 0.24, -2.12] })]), slab(1.6, 0.025, 0.34, 0.01, { at: [0, 0.22, -2.14], turn: [-0.08, 0, 0] }), slab(1.5, 0.025, 0.24, 0.01, { at: [0, 1.1, 2.24], turn: [-0.45, 0, 0] }), orb(0.15, { at: [0, 0.9, 0.12], scale: [0.95, 1, 1.05] })],
      glass: [slab(0.2, 0.075, 0.05, 0.02, { at: [0, 0.915, -0.03] })],
      metal: [ring(0.17, 0.022, { at: [0, 0.86, 0.42] }), ...pair((s) => [strut([s * 0.2, 0.42, 1.4], [s * 0.72, 0.36, 1.4], 0.018), strut([s * 0.2, 0.56, 1.2], [s * 0.72, 0.42, 1.4], 0.018), strut([s * 0.15, 0.42, -1.4], [s * 0.74, 0.34, -1.55], 0.016), strut([s * 0.15, 0.3, -1.7], [s * 0.74, 0.3, -1.55], 0.016)]), ...tips(0.16, 0.4, 1.95)],
      trim: [slab(0.34, 0.32, 0.9, 0.08, { at: [0, 0.42, 1.6], color: '#26282b' }), slab(1.3, 0.05, 3.0, 0.02, { at: [0, 0.14, 0.3], color: '#101112' }), slab(0.06, 0.5, 0.2, 0.02, { at: [0, 0.76, 2.0], color: '#17181a' }), slab(0.42, 0.18, 0.5, 0.05, { at: [0, 0.68, 0], color: '#0c0c0d' }), ...pair((s) => block(0.42, 0.26, 0.02, { at: [s * 0.52, 0.34, 1.1], color: '#0d0d0e' }))],
      red: [slab(0.16, 0.1, 0.04, 0.015, { at: [0, 0.5, 2.08] })],
    },
  }) },
  neon: { color: '#11172c', second: '#c63a2c', metal: 0.7, build: () => {
    const top = cabin({ belt: [0.72, -1.55, 0.8, 0.93], roof: [-0.05, -0.92, 0.6, 1.24] });
    return { wheels: wide(WEDGE.axles, 0.84, 0.34, 0.27), layers: {
      paint: [shell({ ...WEDGE, line: [[-2.16, 0.32], [-2.22, 0.62], [-2.18, 0.92], [-2.0, 0.985], [-1.2, 0.99], [0.6, 0.9], [1.5, 0.76], [2.16, 0.58], [2.22, 0.48], [2.2, 0.28]] }), ...top.paint], glass: [top.glass],
      trim: [slab(1.7, 0.24, 0.04, 0.015, { at: [0, 0.74, 2.205], color: '#08090b' }), ...Array.from({ length: 7 }, (_, i) => block(1.08, 0.014, 0.07, { at: [0, 1.18 - i * 0.032, 0.98 + i * 0.1], color: '#0c0d0f' })), ...lines(0.961, 0.64, 0.4, [-0.62, 0.42]), slab(1.74, 0.2, 0.13, 0.05, { at: [0, 0.42, 2.2], color: '#0c0d0f' }), slab(1.6, 0.1, 3.9, 0.04, { at: [0, 0.25, 0], color: '#0c0c0c' })],
      metal: tips(0.55, 0.3, 2.18), red: [slab(1.58, 0.055, 0.05, 0.012, { at: [0, 0.79, 2.21] }), slab(0.5, 0.025, 0.04, 0.01, { at: [0, 0.53, -2.21] })], white: pair((s) => slab(0.34, 0.05, 0.05, 0.015, { at: [s * 0.62, 0.55, -2.19] })), plate: [plate(0.52, 2.27)],
    } };
  } },
};

/** Una rueda con el neumático, la llanta de cinco radios y el disco detrás. Mira hacia +x. */
function wheel(radius: number, width: number) {
  const [r, w] = [radius, width / 2];
  const flat = { turn: [0, 0, -Math.PI / 2] } as const;
  return {
    trim: [turned([[r * 0.66, -w], [r * 0.93, -w], [r, -w * 0.7], [r, w * 0.7], [r * 0.93, w], [r * 0.66, w]], { ...flat, color: RUBBER }, 36), rod(r * 0.64, r * 0.64, w * 0.8, { ...flat, color: '#0b0b0b' }, 24)],
    metal: [turned([[r * 0.67, w * 0.96], [r * 0.6, w * 0.98], [r * 0.57, w * 0.5]], flat, 36), rod(r * 0.15, r * 0.17, w * 0.3, { at: [w * 0.75, 0, 0], ...flat }, 16),
      ...Array.from({ length: 5 }, (_, i) => piece(slab(0.03, r * 0.5, r * 0.17, 0.01, { at: [w * 0.75, r * 0.37, 0] }), { turn: [(i * Math.PI * 2) / 5, 0, 0] }))],
  };
}

function materials(metal: number): Record<Layer, MeshStandardMaterial> {
  const paint = () => new MeshPhysicalMaterial({ metalness: metal, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, vertexColors: true });
  const lamp = (color: string, glow: string, power: number) => new MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: power, roughness: 0.2, vertexColors: true });
  return {
    paint: paint(), second: paint(), trim: new MeshStandardMaterial({ roughness: 0.62, vertexColors: true }), metal: new MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: 0.24, vertexColors: true }),
    glass: new MeshPhysicalMaterial({ color: '#0b0f12', roughness: 0.05, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.2, vertexColors: true }),
    red: lamp('#7a0d0a', '#ff1c0c', 0.5), amber: lamp('#a8560e', '#ff8a14', 0.15), white: lamp('#e8e6dc', '#fff0d0', 0.3),
    plate: new MeshStandardMaterial({ roughness: 0.5, map: plateMap(), vertexColors: true }),
  };
}
const plateMap = () => print('matricula', 256, 56, (ctx) => {
  ctx.fillStyle = '#ece9df';
  ctx.fillRect(0, 0, 256, 56);
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 50);
  ctx.fillStyle = '#17181a';
  ctx.font = '600 44px "Barlow Condensed", Arial Narrow, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RZ 1984 S', 128, 30);
}, "600 44px 'Barlow Condensed'");

/** Capas de un coche del tráfico, con las ruedas ya puestas. */
export function trafficLayers(kind: CarKind) {
  const { layers, wheels } = TRAFFIC[kind]();
  const all = add({ layers, wheels }, {
    trim: wheels.flatMap(([x, z, r, w]) => wheel(r, w).trim.map((p) => piece(p, { at: [x, r, z], turn: [0, x < 0 ? Math.PI : 0, 0], color: RUBBER }))),
    metal: wheels.flatMap(([x, z, r, w]) => wheel(r, w).metal.map((p) => piece(p, { at: [x, r, z], turn: [0, x < 0 ? Math.PI : 0, 0] }))),
  }).layers;
  const made = materials(0.25);
  made.second.color.set({ sedan: '#ffffff', taxi: '#1b1c1e', van: '#ffffff', truck: '#9aa3a8', ramp: '#b9601f', police: '#1d3a66' }[kind]);
  return { lights: [made.red, made.white] as const, layers: (Object.entries(all) as [Layer, Piece[]][]).map(([name, pieces]) => ({ pieces, material: made[name] as Material, tint: name === 'paint' || (kind === 'van' && name === 'second') })) };
}

/** El coche de quien juega: ruedas que giran y luces que responden. */
export class Ride {
  readonly group = new Group();
  private readonly hubs: { spin: Group; steer: Group; radius: number; front: boolean }[] = [];
  private readonly made;
  constructor(id: string) {
    const { color, second, metal = 0.2, build } = PLAYERS[id] ?? PLAYERS.rayas!;
    const { layers, wheels } = build();
    this.made = materials(metal);
    this.made.paint.color.copy(new Color(color));
    this.made.second.color.copy(new Color(second));
    const mesh = (pieces: Piece[], material: Material) => {
      const item = new Mesh(join(pieces), material);
      item.castShadow = item.receiveShadow = true;
      return item;
    };
    for (const [name, pieces] of Object.entries(layers) as [Layer, Piece[]][]) this.group.add(mesh(pieces, this.made[name]));
    for (const [x, z, radius, width] of wheels) {
      const [steer, side, spin] = [new Group(), new Group(), new Group()];
      const parts = wheel(radius, width);
      spin.add(mesh(parts.trim.map((p) => piece(p, { color: RUBBER })), this.made.trim), mesh(parts.metal, this.made.metal));
      side.rotation.y = x < 0 ? Math.PI : 0;
      side.add(spin);
      steer.position.set(x, radius, z);
      steer.add(side);
      this.group.add(steer);
      this.hubs.push({ spin, steer, radius, front: z < 0 });
    }
  }
  /** `roll`: metros recorridos. */
  pose(roll: number, steer: number, brake: boolean, night: number) {
    for (const { spin, steer: hub, radius, front } of this.hubs) {
      spin.rotation.x = ((-roll / radius) * (hub.position.x < 0 ? -1 : 1)) % (Math.PI * 2);
      if (front) hub.rotation.y = -steer * 0.3;
    }
    this.made.red.emissiveIntensity = brake ? 3.2 : 0.5 + night * 1.3;
    this.made.white.emissiveIntensity = 0.3 + night * 3;
  }
}
