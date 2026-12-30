import { MeshPhysicalMaterial } from 'three';
import type { Material } from 'three';
import { clamp } from '@/game-kit/math';
import { blendTone, block, cable, fbm, fitted, noise, orb, pill, print, ring, rod, slab, surface, tone, turned } from '@/game-kit/studio';
import type { Piece, Surface, Triple } from '@/game-kit/studio';

export type Layer = { pieces: Piece[]; material: Material; tint?: boolean; shadow?: boolean };
const HALF = Math.PI / 2;
export const paint = (roughness = 0.5, metalness = 0, extra: object = {}) => new MeshPhysicalMaterial({ roughness, metalness, vertexColors: true, ...extra });
export const skinned = ({ map, normalMap, roughnessMap }: Surface, extra: object = {}) => paint(1, 0, { map, normalMap, roughnessMap, ...extra });
/** Madera barnizada, con la veta a lo largo. */
export const timber = () => surface('mudanza-madera', {
  size: 512, depth: 1.4,
  height: (u, v) => fbm(u * 46, v * 5, 4) * 0.7 + noise(u * 120, v * 9, 4) * 0.3,
  color: (u, v, h) => { const ring = Math.sin((u * 9 + fbm(u * 3, v * 2, 3) * 3.4) * Math.PI * 2) * 0.5 + 0.5; return blendTone(tone('#7c7068'), tone('#fff6ec'), clamp(0.35 + h * 0.5 + ring * 0.28, 0, 1)); },
  rough: (_, __, h) => 0.36 + (1 - h) * 0.3,
});
/** Tapicería: el hilo se cruza. */
const weave = () => surface('mudanza-tela', {
  size: 256, depth: 4,
  height: (u, v) => { const [a, b] = [Math.floor(u * 64), Math.floor(v * 64)]; const over = (a + b) % 2; return (over ? Math.sin((u * 64 % 1) * Math.PI) : Math.sin((v * 64 % 1) * Math.PI)) * 0.8 + noise(u * 20, v * 20, 2, 20) * 0.2; },
  color: (u, v, h) => { const k = 0.72 + h * 0.3 + (fbm(u * 6, v * 6, 3, { period: 6 }) - 0.5) * 0.16; return [k, k, k]; }, rough: () => 0.95,
});
const cardboard = () => surface('mudanza-carton', {
  size: 512, depth: 1.2, height: (u, v) => Math.sin(u * Math.PI * 2 * 56) * 0.18 + fbm(u * 14, v * 14, 4, { period: 14 }) * 0.8,
  color: (u, v, h) => blendTone(tone('#94714c'), tone('#c8a274'), clamp(h * 0.7 + fbm(u * 60, v * 60, 2, { period: 60 }) * 0.4, 0, 1)), rough: () => 0.92,
});
const hide = () => surface('mudanza-cuero', { size: 256, depth: 5, height: (u, v) => fbm(u * 26, v * 26, 4, { period: 26 }), color: (_, __, h) => blendTone(tone('#8c7c70'), tone('#ffffff'), h), rough: (_, __, h) => 0.62 - h * 0.25 });
const steel = () => paint(0.28, 0.9, { color: '#b4b8bc' });
const brass = () => paint(0.3, 0.9, { color: '#c09448' });
const strap = '#b8521c';
/** Cincha con trinquete: así viaja lo que no puede abrirse. */
const cinch = (w: number, h: number, d: number, y: number): Piece[] => [slab(w + 0.012, 0.045, d + 0.012, 0.004, { at: [0, y, 0], color: strap }), slab(0.045, 0.012, d + 0.014, 0.003, { at: [-w * 0.22, h + 0.004, 0], color: strap }), ...[-1, 1].map((k) => slab(0.045, h - 0.04, 0.01, 0.003, { at: [-w * 0.22, h / 2 + 0.01, (k * (d + 0.01)) / 2], color: strap }))];

const fridge = (): Layer[] => [
  { pieces: [slab(0.74, 1.06, 0.6, 0.03, { at: [0, 0.59, -0.04] }), slab(0.74, 0.34, 0.09, 0.03, { at: [0, 0.94, 0.315] }), slab(0.74, 0.68, 0.09, 0.03, { at: [0, 0.415, 0.315] })], material: paint(0.24, 0, { color: '#c4c2b6', clearcoat: 0.9 }) },
  { pieces: [slab(0.68, 1.0, 0.04, 0.005, { at: [0, 0.58, 0.262], color: '#38383c' }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(0.03, 0.03, 0.06, { at: [a * 0.3, 0.03, b * 0.26], color: '#1c1c1e' }, 12))), slab(0.7, 0.05, 0.5, 0.005, { at: [0, 0.055, -0.03], color: '#28282c' })], material: paint(0.8) },
  { pieces: [slab(0.03, 0.2, 0.03, 0.012, { at: [0.3, 0.9, 0.39] }), slab(0.03, 0.3, 0.03, 0.012, { at: [0.3, 0.55, 0.39] }), ...[0.82, 0.98, 0.42, 0.68].map((y) => rod(0.01, 0.01, 0.04, { at: [0.3, y, 0.37], turn: [HALF, 0, 0] }, 8)), slab(0.13, 0.025, 0.012, 0.004, { at: [-0.24, 1.05, 0.362] }), slab(0.08, 0.055, 0.075, 0.008, { at: [-0.163, 1.13, 0.05] })], material: steel() },
  { pieces: cinch(0.75, 1.12, 0.73, 0.735), material: paint(0.8) },
  { pieces: [slab(0.12, 0.15, 0.004, 0.001, { at: [0.02, 0.96, 0.363], turn: [0, 0, 0.09], color: '#e8e0cc' }), slab(0.09, 0.09, 0.004, 0.001, { at: [-0.05, 0.6, 0.363], turn: [0, 0, -0.12], color: '#d8b84c' }), rod(0.016, 0.016, 0.01, { at: [0.02, 1.02, 0.368], turn: [HALF, 0, 0], color: '#a82c24' }, 12)], material: paint(0.8) },
];
const washer = (): Layer[] => [
  { pieces: [slab(0.78, 0.76, 0.72, 0.022, { at: [0, 0.41, 0] }), slab(0.8, 0.03, 0.75, 0.012, { at: [0, 0.795, 0] }), slab(0.76, 0.115, 0.02, 0.006, { at: [0, 0.705, 0.362], color: '#d4d6d8' })], material: paint(0.3, 0, { color: '#ccccc8', clearcoat: 0.7 }) },
  { pieces: [ring(0.225, 0.034, { at: [0, 0.36, 0.368] }), rod(0.036, 0.042, 0.04, { at: [0.03, 0.707, 0.385], turn: [HALF, 0, 0] }, 28), slab(0.03, 0.09, 0.03, 0.01, { at: [0.215, 0.36, 0.4] })], material: steel() },
  { pieces: [turned([[0.2, 0], [0.18, 0.028], [0.1, 0.05], [0, 0.056]], { at: [0, 0.36, 0.372], turn: [HALF, 0, 0] }, 36)], material: paint(0.04, 0.3, { color: '#141c24', clearcoat: 1 }) },
  { pieces: [slab(0.21, 0.075, 0.012, 0.005, { at: [-0.25, 0.707, 0.372], color: '#c0c4c8' }), slab(0.13, 0.05, 0.012, 0.004, { at: [0.22, 0.712, 0.372], color: '#18242c' }), slab(0.76, 0.012, 0.012, 0.002, { at: [0, 0.642, 0.364], color: '#54585c' }), slab(0.13, 0.08, 0.01, 0.004, { at: [0.27, 0.11, 0.362], color: '#c4c6c8' }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(0.032, 0.026, 0.04, { at: [a * 0.32, 0.018, b * 0.29], color: '#1c1c1e' }, 12)))], material: paint(0.6) },
  // La goma enrollada encima, como la dejan los que saben.
  { pieces: [cable(Array.from({ length: 34 }, (_, i): Triple => [Math.cos(i * 0.6) * (0.17 + (i % 9) * 0.004), 0.83 + i * 0.0012, Math.sin(i * 0.6) * (0.15 + (i % 7) * 0.004)]), 0.0165, { color: '#6c7074' }), slab(0.05, 0.03, 0.09, 0.006, { at: [0.17, 0.85, 0], color: strap })], material: paint(0.55) },
];
const legs = (w: number, d: number, h = 0.13): Piece[] => [-1, 1].flatMap((a) => [-1, 1].map((b) => rod(0.032, 0.02, h, { at: [a * w, h / 2, b * d], turn: [b * 0.1, 0, -a * 0.1] }, 12)));
/** Sillón y sofá salen del mismo patrón: brazos, asiento, respaldo y ribetes. */
function couch(wide: number, seats: number): Layer[] {
  const inner = wide - 0.3;
  const each = inner / seats;
  const at = (i: number) => (i - (seats - 1) / 2) * each;
  const cushions = Array.from({ length: seats }, (_, i) => [slab(each - 0.012, 0.17, 0.56, 0.06, { at: [at(i), 0.4, 0.07] }), slab(each - 0.02, 0.36, 0.17, 0.07, { at: [at(i), 0.62, -0.2], turn: [-0.2, 0, 0] })]).flat();
  return [
    { tint: true, pieces: [slab(wide - 0.04, 0.2, 0.74, 0.04, { at: [0, 0.23, 0] }), slab(wide - 0.1, 0.56, 0.16, 0.055, { at: [0, 0.52, -0.32], turn: [-0.08, 0, 0] }), ...[-1, 1].map((k) => slab(0.16, 0.42, 0.76, 0.065, { at: [k * (wide / 2 - 0.1), 0.37, 0.01] })), ...cushions], material: fitted(skinned(weave(), { sheen: 0.35 }), 2.2) },
    { pieces: legs(wide / 2 - 0.12, 0.3), material: fitted(skinned(timber(), { color: '#6c4830' }), 2) },
  ];
}
const armchair = (): Layer[] => couch(0.84, 1);
export const sofa = (): Layer[] => [...couch(1.84, 2), { pieces: [slab(0.32, 0.32, 0.13, 0.06, { at: [0.56, 0.64, -0.05], turn: [-0.35, -0.25, 0.12], color: '#c8b48c' }), slab(0.3, 0.3, 0.12, 0.055, { at: [-0.58, 0.63, -0.05], turn: [-0.35, 0.3, -0.1], color: '#94a09c' })], material: fitted(skinned(weave()), 2.2) }];

/** Flechas, copa y raya de rotulador: lo que lleva una caja de verdad. */
const stamp = () => print('mudanza-sello', 256, 256, (ctx) => {
  ctx.clearRect(0, 0, 256, 256); ctx.strokeStyle = ctx.fillStyle = 'rgb(48 34 24 / .85)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const x of [50, 106]) { ctx.beginPath(); ctx.moveTo(x, 118); ctx.lineTo(x, 36); ctx.moveTo(x - 20, 58); ctx.lineTo(x, 34); ctx.lineTo(x + 20, 58); ctx.stroke(); }
  ctx.fillRect(26, 130, 104, 8);
  ctx.beginPath(); ctx.moveTo(172, 34); ctx.lineTo(222, 34); ctx.quadraticCurveTo(222, 84, 197, 86); ctx.quadraticCurveTo(172, 84, 172, 34); ctx.moveTo(197, 86); ctx.lineTo(197, 126); ctx.moveTo(176, 132); ctx.lineTo(218, 132); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(30, 196); for (let i = 1; i < 18; i++) ctx.lineTo(30 + i * 9, 196 + Math.sin(i * 1.9) * 13 - (i % 5 === 0 ? 14 : 0)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(34, 226); ctx.lineTo(168, 221); ctx.stroke();
});
const decal = (w: number, h: number, at: Triple, turn: Triple = [0, 0, 0]): Piece => { const g = block(w, h, 0.002); const [uv, spot] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) / w + 0.5, spot.getY(i) / h + 0.5); return g.rotateX(turn[0]).rotateY(turn[1]).translate(...at); };
const tape = (h: number, d: number): Piece[] => [slab(0.065, 0.004, d + 0.004, 0.001, { at: [0, h + 0.001, 0] }), ...[-1, 1].map((k) => slab(0.065, 0.13, 0.004, 0.001, { at: [0, h - 0.064, (k * (d + 0.003)) / 2] }))];
const boxes = (): Layer[] => {
  const small = (list: Piece[]) => list.map((g) => g.rotateY(0.24).translate(-0.05, 0.505, -0.02));
  const flaps = (w: number, h: number, d: number): Piece[] => [slab(w, h, d, 0.008, { at: [0, h / 2, 0] }), ...[-1, 1].map((k) => slab(w - 0.004, 0.006, d / 2 - 0.004, 0.002, { at: [0, h + 0.002, (k * d) / 4] }))];
  return [
    { pieces: [...flaps(0.8, 0.5, 0.72), ...small(flaps(0.52, 0.36, 0.46))], material: skinned(cardboard()) },
    { pieces: [...tape(0.508, 0.72), ...small(tape(0.368, 0.46))], material: paint(0.25, 0, { color: '#b08c54', clearcoat: 0.5, transparent: true, opacity: 0.85 }) },
    { shadow: false, pieces: [decal(0.34, 0.34, [0.19, 0.25, 0.3615]), decal(0.34, 0.34, [0.4015, 0.25, 0.05], [0, HALF, 0]), ...small([decal(0.22, 0.22, [0.13, 0.17, 0.2315])])], material: paint(0.9, 0, { map: stamp(), transparent: true, depthWrite: false }) },
  ];
};
const drawers = (): Layer[] => [
  { pieces: [slab(0.84, 0.035, 0.66, 0.01, { at: [0, 0.735, 0] }), slab(0.8, 0.56, 0.6, 0.01, { at: [0, 0.44, -0.01] }), ...[0.27, 0.45, 0.63].map((y) => slab(0.75, 0.16, 0.04, 0.012, { at: [0, y, 0.3] })), ...legs(0.33, 0.23, 0.18)], material: skinned(timber(), { color: '#8c5c3c', clearcoat: 0.35 }) },
  { pieces: [...[0.27, 0.45, 0.63].flatMap((y) => [-0.2, 0.2].map((x) => orb(0.022, { at: [x, y, 0.338] }, 12))), turned([[0, 0], [0.075, 0], [0.07, 0.02], [0.02, 0.05], [0.014, 0.1], [0.03, 0.16], [0.012, 0.22], [0.012, 0.3]], { at: [0.2, 0.752, -0.05] }, 24)], material: brass() },
  { pieces: [turned([[0.15, 0], [0.1, 0.17], [0.096, 0.17], [0.146, 0]], { at: [0.2, 0.99, -0.05] }, 32)], material: paint(0.85, 0, { color: '#dccfb0', side: 2 }) },
  { pieces: [slab(0.24, 0.03, 0.17, 0.004, { at: [-0.18, 0.768, 0.05], turn: [0, 0.3, 0], color: '#6c2c28' }), slab(0.21, 0.026, 0.15, 0.004, { at: [-0.17, 0.796, 0.045], turn: [0, 0.12, 0], color: '#2c4454' })], material: paint(0.75) },
];
const crate = (): Layer[] => [
  { pieces: [slab(0.76, 0.72, 0.68, 0.004, { at: [0, 0.4, 0], color: '#a89070' }), ...[-1, 1].flatMap((k) => [0.12, 0.26, 0.4, 0.54, 0.68].map((y, i) => slab(0.8, 0.125, 0.025, 0.005, { at: [0, y, k * 0.35], color: i % 2 ? '#e8d4b0' : '#d8c09a' }))), ...[-1, 1].flatMap((k) => [0.12, 0.26, 0.4, 0.54, 0.68].map((y, i) => slab(0.025, 0.125, 0.7, 0.005, { at: [k * 0.39, y, 0], color: i % 2 ? '#d8c09a' : '#e8d4b0' }))), ...[-0.32, -0.16, 0, 0.16, 0.32].map((x, i) => slab(0.15, 0.025, 0.76, 0.005, { at: [x, 0.77, 0], color: i % 2 ? '#e4cfa8' : '#d4bc94' })), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => slab(0.09, 0.72, 0.03, 0.006, { at: [a * 0.36, 0.4, b * 0.375], color: '#c8ac80' }))), ...[-1, 1].map((k) => slab(0.8, 0.028, 0.08, 0.005, { at: [0, 0.79, k * 0.3], color: '#c8ac80' })), ...[-0.3, 0.3].map((x) => slab(0.09, 0.05, 0.7, 0.006, { at: [x, 0.025, 0], color: '#a88c64' }))], material: skinned(timber()) },
  { pieces: [-1, 1].flatMap((a) => [0.12, 0.4, 0.68].flatMap((y) => [-1, 1].map((b) => rod(0.008, 0.008, 0.006, { at: [a * 0.36, y, b * 0.392], turn: [HALF, 0, 0] }, 8)))), material: steel() },
  { shadow: false, pieces: [decal(0.42, 0.42, [0, 0.4, 0.364])], material: paint(0.9, 0, { map: stamp(), transparent: true, depthWrite: false }) },
];
const trunk = (): Layer[] => [
  { pieces: [slab(0.82, 0.36, 0.62, 0.02, { at: [0, 0.21, 0] }), slab(0.82, 0.16, 0.62, 0.05, { at: [0, 0.48, 0] })], material: fitted(skinned(hide(), { color: '#5c4030', clearcoat: 0.25 }), 1.6) },
  { pieces: [slab(0.84, 0.03, 0.64, 0.008, { at: [0, 0.395, 0] }), ...[-0.24, 0.24].flatMap((x) => [slab(0.05, 0.54, 0.65, 0.02, { at: [x, 0.3, 0] })])], material: fitted(skinned(hide(), { color: '#a87848' }), 2) },
  { pieces: [...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0.06, 0.52].map((y) => slab(0.09, 0.08, 0.09, 0.014, { at: [a * 0.38, y, b * 0.28] })))), slab(0.09, 0.1, 0.02, 0.006, { at: [0, 0.4, 0.325] }), ...[-0.24, 0.24].map((x) => ring(0.028, 0.007, { at: [x, 0.36, 0.336] }))], material: brass() },
  { pieces: [rod(0.2, 0.2, 0.2, { at: [0.1, 0.66, -0.02], color: '#8c9c94' }, 40), rod(0.21, 0.21, 0.06, { at: [0.1, 0.75, -0.02], color: '#d8d0bc' }, 40), slab(0.42, 0.006, 0.035, 0.002, { at: [0.1, 0.783, -0.02], color: '#94443c' })], material: paint(0.7) },
];
const bookcase = (): Layer[] => [
  { pieces: [...[-1, 1].map((k) => slab(0.04, 1.1, 0.4, 0.006, { at: [k * 0.4, 0.57, -0.08] })), slab(0.76, 1.08, 0.02, 0.003, { at: [0, 0.57, -0.27] }), ...[0.06, 0.4, 0.74].map((y) => slab(0.77, 0.03, 0.38, 0.004, { at: [0, y, -0.08] })), slab(0.88, 0.04, 0.44, 0.01, { at: [0, 1.13, -0.08] }), slab(0.84, 0.07, 0.42, 0.006, { at: [0, 0.035, -0.08] })], material: skinned(timber(), { color: '#7c5438', clearcoat: 0.3 }) },
  { pieces: [0.075, 0.415, 0.755].flatMap((y, row) => { const list: Piece[] = []; for (let x = -0.36, i = 0; x < 0.33; i++) { const w = 0.03 + noise(i * 1.7, row * 3, 4) * 0.04; const h = 0.2 + noise(i * 2.3, row, 8) * 0.09; if (noise(i * 5.1, row * 2, 6) > 0.24) list.push(slab(w - 0.003, h, 0.2, 0.003, { at: [x + w / 2, y + h / 2, 0], turn: [0, 0, i % 7 === 5 ? -0.09 : 0], color: ['#6c2c28', '#2c4454', '#c0ac84', '#3c5040', '#8c6434', '#d4ccb8', '#38323c'][Math.floor(noise(i * 3.1, row * 7, 2) * 6.99)]! })); x += w; } return list; }), material: paint(0.7) },
  { pieces: [slab(0.3, 0.035, 0.22, 0.004, { at: [-0.18, 1.17, -0.06], turn: [0, 0.2, 0], color: '#3c5040' }), pill(0.05, 0.02, { at: [0.2, 1.19, -0.06], color: '#a4a8a0' })], material: paint(0.6) },
];
const [N, L, S, C, D, X, T, B] = [fridge, washer, armchair, boxes, drawers, crate, trunk, bookcase];
/** Lo que hay que mover en cada casa. El primero siempre es el que se nombra. */
export const LOADS: readonly (readonly (() => Layer[])[])[] = [[N, L, S, C], [S, D, C, L], [T, D, C, S], [T, S, D, N], [X, B, C, T], [D, T, B, S]];
export const pile = boxes;
