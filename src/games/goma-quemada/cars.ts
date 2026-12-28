import { block, orb, piece, ring, rod, slab, turned } from '@/game-kit/studio';
import type { Piece } from '@/game-kit/studio';
import { add, cabin, formula, lines, pair, PLASTIC, plate, Ride, shell, stripe, tips, wide } from '@/game-kit/studio/car';
import type { Cabin, CarDesign, Kit, Shell } from '@/game-kit/studio/car';

/** Metros por unidad de la simulación. */
export const M = 0.08;
/** Los coches van un pelo por debajo de su tamaño real para que quepan seis en la pista. */
const SIZE = 0.92;

interface Plan { spec: Shell; top: Cabin; half: number; doors: readonly number[]; lamps: readonly [front: number, rear: number]; louvres?: boolean }
/** Lo que tiene cualquier turismo de carreras: carrocería, cristales, faldones, luces y dorsal. */
function racer({ spec, top, half, doors, lamps: [front, rear], louvres = false }: Plan): Kit {
  const [nose, tail] = [-Math.max(...spec.line.map(([f]) => f)), -Math.min(...spec.line.map(([f]) => f))];
  const [, r1, , high] = top.roof;
  const made = cabin(top);
  return {
    wheels: wide(spec.axles, half - 0.09, spec.radius ?? 0.32, 0.27),
    layers: {
      paint: [shell(spec), ...made.paint],
      second: pair((s) => rod(0.27, 0.27, 0.012, { at: [s * (half + 0.004), 0.66, -0.12], turn: [0, 0, Math.PI / 2] }, 36)),
      glass: [made.glass],
      trim: [
        slab(half * 1.5, 0.05, 0.34, 0.02, { at: [0, 0.27, nose + 0.1], color: PLASTIC }), slab(half * 1.94, 0.2, 0.12, 0.05, { at: [0, 0.4, tail - 0.01], color: PLASTIC }),
        slab(half * 1.3, 0.16, 0.04, 0.015, { at: [0, 0.42, nose + 0.01], color: '#0b0c0d' }), slab(half * 1.8, 0.12, tail - nose - 0.5, 0.04, { at: [0, 0.24, (nose + tail) / 2], color: '#0c0c0c' }),
        ...pair((s) => [slab(0.12, 0.1, 0.17, 0.03, { at: [s * (half + 0.03), 1.0, -top.belt[0] + 0.2], color: PLASTIC }), slab(0.03, 0.11, 2, 0.012, { at: [s * half, 0.24, 0.02], color: PLASTIC }), block(0.006, 0.02, 0.13, { at: [s * (half + 0.002), 0.82, 0.12], color: '#0a0a0a' })]),
        ...lines(half + 0.001, 0.62, 0.4, doors), rod(0.007, 0.012, 0.5, { at: [0.3, high + 0.24, -r1 - 0.12], turn: [0.3, 0, 0], color: '#0a0a0a' }, 6),
        ...pair((s) => block(0.02, 0.012, 0.42, { at: [s * 0.24 - 0.1, top.belt[3] + 0.05, -top.belt[0] - 0.02], turn: [0, 0.9, 0], color: '#0a0a0a' })),
        ...(louvres ? Array.from({ length: 5 }, (_, i) => block(half * 1.15, 0.012, 0.05, { at: [0, high - 0.06 - i * 0.052, -r1 + 0.16 + i * 0.15], color: '#121314' })) : []),
        ...Array.from({ length: 5 }, (_, i) => slab(0.02, 0.12, 0.3, 0.008, { at: [(i - 2) * 0.24, 0.29, tail - 0.16], color: '#0c0c0d' })),
      ],
      metal: tips(half * 0.55, 0.31, tail - 0.1),
      red: pair((s) => slab(half * 0.42, 0.12, 0.05, 0.015, { at: [s * half * 0.62, rear, tail - 0.01] })),
      amber: pair((s) => slab(0.09, 0.12, 0.05, 0.015, { at: [s * half * 0.9, rear, tail - 0.03] })),
      white: pair((s) => slab(half * 0.4, 0.1, 0.06, 0.025, { at: [s * half * 0.62, front, nose + 0.02] })),
      plate: [plate(0.44, tail + 0.055)],
    },
  };
}
/** Alerón trasero sobre dos soportes. */
const wing = (width: number, y: number, z: number, deck: number): Piece[] => [slab(width, 0.035, 0.34, 0.012, { at: [0, y, z], turn: [-0.14, 0, 0] }), ...pair((s) => [slab(0.025, 0.2, 0.42, 0.01, { at: [s * width * 0.5, y, z] }), slab(0.03, y - deck, 0.12, 0.01, { at: [s * width * 0.3, (y + deck) / 2, z] })])];

const COUPE: Plan = {
  spec: { width: 1.8, axles: [1.34, -1.26], radius: 0.33, bevel: 0.1, line: [[-2.06, 0.3], [-2.12, 0.6], [-2.08, 0.9], [-1.95, 0.96], [-1.5, 0.98], [0.75, 0.92], [1.5, 0.82], [2.02, 0.68], [2.12, 0.56], [2.1, 0.28]] },
  top: { belt: [0.8, -1.72, 0.8, 0.94], roof: [0.02, -0.9, 0.6, 1.31], post: -0.42 }, half: 0.9, doors: [-0.82, 0.44], lamps: [0.6, 0.74], louvres: true,
};
const SALOON: Plan = {
  spec: { width: 1.78, axles: [1.38, -1.26], radius: 0.33, bevel: 0.09, line: [[-2.18, 0.3], [-2.21, 0.62], [-2.17, 0.92], [-2.08, 0.98], [-1.3, 1.0], [0.86, 0.95], [1.6, 0.88], [2.06, 0.79], [2.16, 0.68], [2.16, 0.28]] },
  top: { belt: [0.9, -1.52, 0.79, 0.96], roof: [0.18, -1.0, 0.62, 1.4], post: -0.35 }, half: 0.89, doors: [-0.92, 0.0, 0.92], lamps: [0.7, 0.76],
};
const MUSCLE: Plan = {
  spec: { width: 1.9, axles: [1.45, -1.32], radius: 0.36, bevel: 0.11, line: [[-2.3, 0.32], [-2.36, 0.62], [-2.3, 0.95], [-2.2, 1.02], [-1.4, 1.05], [-0.6, 0.98], [0.7, 0.98], [1.9, 0.92], [2.28, 0.84], [2.34, 0.6], [2.3, 0.32]] },
  top: { belt: [0.55, -1.75, 0.83, 0.99], roof: [-0.1, -1.0, 0.64, 1.35] }, half: 0.95, doors: [-0.62, 0.72], lamps: [0.74, 0.78],
};
const WEDGE: Plan = {
  spec: { width: 1.94, axles: [1.32, -1.3], radius: 0.34, bevel: 0.07, taper: 0.07, tumble: 0.14, line: [[-2.1, 0.32], [-2.18, 0.62], [-2.14, 0.9], [-1.5, 0.98], [-0.3, 0.93], [0.6, 0.8], [1.5, 0.62], [2.2, 0.44], [2.24, 0.36], [2.2, 0.28]] },
  top: { belt: [0.95, -1.2, 0.76, 0.86], roof: [-0.12, -0.7, 0.55, 1.14] }, half: 0.97, doors: [-0.6, 0.36], lamps: [0.47, 0.74], louvres: true,
};
const BUBBLE: Plan = {
  spec: { width: 1.5, axles: [0.98, -0.94], radius: 0.28, bevel: 0.17, taper: 0.2, line: [[-1.52, 0.3], [-1.6, 0.48], [-1.57, 0.7], [-1.44, 0.86], [-1.1, 0.93], [0.6, 0.92], [1.0, 0.89], [1.36, 0.77], [1.55, 0.58], [1.55, 0.4], [1.48, 0.28]] },
  top: { belt: [0.64, -1.24, 0.65, 0.91], roof: [0.2, -0.98, 0.53, 1.34], post: -0.32 }, half: 0.75, doors: [-0.46, 0.34], lamps: [0.64, 0.66],
};
const VINTAGE: Plan = {
  spec: { width: 1.7, axles: [1.3, -1.22], radius: 0.34, bevel: 0.17, taper: 0.2, line: [[-2.0, 0.36], [-2.08, 0.6], [-2.0, 0.88], [-1.7, 1.02], [-1.0, 1.08], [0.6, 1.06], [1.3, 1.02], [1.86, 0.9], [2.04, 0.68], [2.02, 0.36]] },
  top: { belt: [0.72, -1.4, 0.72, 1.05], roof: [0.3, -0.9, 0.58, 1.5], post: -0.3 }, half: 0.85, doors: [-0.62, 0.4], lamps: [0.76, 0.72],
};
const TRUCK: Plan = {
  spec: { width: 1.92, axles: [1.42, -1.36], radius: 0.42, bevel: 0.08, low: 0.42, line: [[-2.3, 0.44], [-2.32, 0.8], [-2.3, 1.12], [-0.6, 1.14], [0.8, 1.12], [1.7, 1.08], [2.14, 1.0], [2.22, 0.8], [2.2, 0.44]] },
  top: { belt: [0.86, -0.56, 0.86, 1.13], roof: [0.34, -0.44, 0.72, 1.68], post: 0.02 }, half: 0.96, doors: [-0.8, 0.5], lamps: [0.86, 0.92],
};

const chrome = (y: number, z: number, width: number) => slab(width, 0.1, 0.11, 0.045, { at: [0, y, z] });
/** Coches del garaje y de los rivales. */
const CARS: Record<string, CarDesign> = {
  chispa: { color: '#a3241b', second: '#ece4d2', build: () => add(racer(COUPE), { paint: wing(1.5, 1.2, 1.9, 0.95), second: [stripe(COUPE.spec, 0, 0.34, '#ffffff'), block(0.34, 0.006, 0.86, { at: [0, 1.359, 0.44] })] }) },
  mini: { color: '#2f6f73', second: '#ece6d8', build: () => add(racer(BUBBLE), {
    second: [slab(1.06, 0.03, 1.2, 0.012, { at: [0, 1.394, 0.4] }), stripe(BUBBLE.spec, -0.15, 0.13, '#ffffff'), stripe(BUBBLE.spec, 0.15, 0.13, '#ffffff')],
    white: pair((s) => orb(0.1, { at: [s * 0.46, 0.68, -1.46], scale: [1, 1, 0.4] })), metal: [chrome(0.4, -1.54, 1.2), ...pair((s) => ring(0.105, 0.014, { at: [s * 0.46, 0.68, -1.46] }))],
  }) },
  abuelo: { color: '#c08a2e', second: '#4a2a1a', build: () => add(racer(VINTAGE), {
    second: [slab(1.14, 0.04, 1.3, 0.02, { at: [0, 1.56, 0.3] })], white: pair((s) => orb(0.12, { at: [s * 0.55, 0.82, -1.92], scale: [1, 1, 0.45] })),
    metal: [chrome(0.44, -2.08, 1.6), chrome(0.44, 2.1, 1.6), ...pair((s) => [ring(0.125, 0.016, { at: [s * 0.55, 0.82, -1.93] }), block(0.012, 0.03, 2.6, { at: [s * 0.857, 0.84, 0] })]), ...Array.from({ length: 7 }, (_, i) => block(0.014, 0.2, 0.03, { at: [(i - 3) * 0.075, 0.76, -2.04] }))],
    trim: [slab(0.62, 0.26, 0.04, 0.05, { at: [0, 0.76, -2.0], color: '#0c0d0e' })],
  }) },
  muro: { color: '#4b5836', second: '#d8d2c0', build: () => add(racer(TRUCK), {
    trim: [slab(1.6, 0.05, 1.5, 0.02, { at: [0, 1.15, 1.42], color: '#111213' }), slab(1.8, 0.24, 0.14, 0.05, { at: [0, 0.68, -2.24], color: PLASTIC }), ...pair((s) => [slab(0.24, 0.08, 1.0, 0.03, { at: [s * 0.94, 0.97, -1.42], color: PLASTIC }), slab(0.24, 0.08, 1.0, 0.03, { at: [s * 0.94, 0.97, 1.36], color: PLASTIC })])],
    metal: [...pair((s) => rod(0.032, 0.032, 0.72, { at: [s * 0.72, 1.48, 0.72] })), rod(0.032, 0.032, 1.5, { at: [0, 1.83, 0.72], turn: [0, 0, Math.PI / 2] })], white: [-0.45, -0.15, 0.15, 0.45].map((x) => rod(0.085, 0.085, 0.07, { at: [x, 1.8, -0.2], turn: [Math.PI / 2, 0, 0] })),
  }) },
  rayo: { color: '#c4521a', second: '#17191c', metal: 0.4, build: () => add(racer(WEDGE), { second: [...wing(1.78, 1.24, 1.98, 0.95), stripe(WEDGE.spec, -0.52, 0.12, '#ffffff'), stripe(WEDGE.spec, 0.52, 0.12, '#ffffff')], trim: pair((s) => slab(0.1, 0.24, 0.62, 0.04, { at: [s * 0.92, 0.74, 0.62], color: '#101112' })) }) },
  taxi: { color: '#d19a1a', second: '#1b1c1e', build: () => add(racer(SALOON), { white: [slab(0.5, 0.14, 0.17, 0.04, { at: [0, 1.51, 0.4] })], second: pair((s) => block(0.006, 0.1, 3.0, { at: [s * 0.892, 0.86, 0.05] })) }) },
  cometa: { color: '#dcd8cc', second: '#1f4e80', build: formula },
  patrulla: { color: '#1c3358', second: '#e4e4e0', build: () => add(racer(MUSCLE), { second: pair((s) => block(0.006, 0.4, 1.3, { at: [s * 0.952, 0.66, 0.05] })), trim: [slab(1.1, 0.04, 0.26, 0.02, { at: [0, 1.42, 0.5], color: PLASTIC })], glass: pair((s) => slab(0.46, 0.12, 0.22, 0.04, { at: [s * 0.3, 1.49, 0.5] })) }) },
  oro: { color: '#b08228', second: '#1a1712', metal: 0.95, build: () => add(racer(WEDGE), { paint: wing(1.7, 1.16, 1.98, 0.95), metal: pair((s) => turned([[0.05, 0], [0.065, 0], [0.065, 0.2], [0.05, 0.2]], { at: [s * 0.2, 0.36, 2.1], turn: [Math.PI / 2, 0, 0] }, 20)), second: [piece(block(1.0, 0.006, 0.5), { at: [0, 1.186, 0.4] })] }) },
};

/** Un coche en la pista. */
export class Car {
  private readonly ride: Ride;
  constructor(id: string) {
    this.ride = new Ride(CARS[id] ?? CARS.chispa!);
    this.group.scale.setScalar(SIZE);
  }
  get group() {
    return this.ride.group;
  }
  /** `x` y `z` en metros; `heading`, el rumbo de la simulación. `turn`: metros rodados. */
  pose(x: number, z: number, heading: number, { steer = 0, roll = 0, lift = 0, turn = 0, spin = 0, brake = false, night = 0 } = {}) {
    this.group.position.set(x, 0.04 + lift, z);
    this.group.rotation.set(brake ? -0.02 : 0, face(heading) + spin, roll, 'YXZ');
    this.ride.pose(turn / SIZE, steer, brake, night);
  }
}
/** Giro de algo que mira al frente para que siga un rumbo. */
export const face = (heading: number) => -heading - Math.PI / 2;
