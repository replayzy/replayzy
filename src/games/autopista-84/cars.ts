import type { Material } from 'three';
import { block, orb, piece, ring, rod, slab, turned } from '@/game-kit/studio';
import type { Piece } from '@/game-kit/studio';
import { add, BUBBLE, cabin, carrier, chrome, COUPE, lines, lorry, materials, MUSCLE, pair, PLASTIC, plate, RUBBER, saloon, shell, stripe, tips, van, WEDGE, wheel, wide, formula } from '@/game-kit/studio/car';
import type { CarDesign, Kit, Layer } from '@/game-kit/studio/car';
import type { CarKind } from './drive';

export const TRAFFIC: Record<CarKind, () => Kit> = {
  sedan: saloon,
  van: () => van(false),
  taxi: () => add(saloon(), { white: [slab(0.5, 0.15, 0.17, 0.04, { at: [0, 1.5, 0.35] })], second: pair((s) => block(0.006, 0.16, 2.2, { at: [s * 0.852, 0.74, 0.1] })) }),
  truck: lorry,
  ramp: carrier,
  police: () => add(saloon(), { second: pair((s) => block(0.006, 0.24, 3.1, { at: [s * 0.852, 0.72, 0.05] })), trim: [slab(1.1, 0.05, 0.26, 0.02, { at: [0, 1.45, 0.3], color: PLASTIC })], glass: pair((s) => slab(0.46, 0.12, 0.22, 0.04, { at: [s * 0.3, 1.52, 0.3] })) }),
};

/** Coches de quien juega: carrocería, colores y acabado. */
export const PLAYERS: Record<string, CarDesign> = {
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
  formula: { color: '#a3201b', second: '#e6e0d2', build: formula },
  neon: { color: '#11172c', second: '#c63a2c', metal: 0.7, build: () => {
    const top = cabin({ belt: [0.72, -1.55, 0.8, 0.93], roof: [-0.05, -0.92, 0.6, 1.24] });
    return { wheels: wide(WEDGE.axles, 0.84, 0.34, 0.27), layers: {
      paint: [shell({ ...WEDGE, line: [[-2.16, 0.32], [-2.22, 0.62], [-2.18, 0.92], [-2.0, 0.985], [-1.2, 0.99], [0.6, 0.9], [1.5, 0.76], [2.16, 0.58], [2.22, 0.48], [2.2, 0.28]] }), ...top.paint], glass: [top.glass],
      trim: [slab(1.7, 0.24, 0.04, 0.015, { at: [0, 0.74, 2.205], color: '#08090b' }), ...Array.from({ length: 7 }, (_, i) => block(1.08, 0.014, 0.07, { at: [0, 1.18 - i * 0.032, 0.98 + i * 0.1], color: '#0c0d0f' })), ...lines(0.961, 0.64, 0.4, [-0.62, 0.42]), slab(1.74, 0.2, 0.13, 0.05, { at: [0, 0.42, 2.2], color: '#0c0d0f' }), slab(1.6, 0.1, 3.9, 0.04, { at: [0, 0.25, 0], color: '#0c0c0c' })],
      metal: tips(0.55, 0.3, 2.18), red: [slab(1.58, 0.055, 0.05, 0.012, { at: [0, 0.79, 2.21] }), slab(0.5, 0.025, 0.04, 0.01, { at: [0, 0.53, -2.21] })], white: pair((s) => slab(0.34, 0.05, 0.05, 0.015, { at: [s * 0.62, 0.55, -2.19] })), plate: [plate(0.52, 2.27)],
    } };
  } },
};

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

