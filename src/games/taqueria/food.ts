import { MeshPhysicalMaterial } from 'three';
import type { Material } from 'three';
import { blendTone, block, cable, cut, fbm, noise, piece, print, rod, sculpt, slab, stone, tone } from '@/game-kit/studio';
import type { Piece, Triple } from '@/game-kit/studio';
import type { Drink, Food } from './days';

export type Layer = { pieces: Piece[]; material: Material; tint?: boolean; shadow?: boolean };
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
/** Azar con memoria: el mismo montón sale siempre igual. */
const dice = (seed: number) => { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
type Dice = () => number;
const juicy = (roughness = 0.32, clearcoat = 0.5, extra: object = {}) => new MeshPhysicalMaterial({ roughness, clearcoat, clearcoatRoughness: 0.25, vertexColors: true, ...extra });
const pick = <T>(r: Dice, list: readonly T[]) => list[Math.floor(r() * list.length)]!;

/** Un trocito de cada cosa, como sale del cuchillo. */
const BIT: Record<Food, (r: Dice, at: Triple, k: number) => Piece[]> = {
  carne: (r, at, k) => [stone(0.066 * k, 0.32, Math.floor(r() * 9), 2, { at, turn: [r() * 6, r() * 6, r() * 6], scale: [1.35, 0.72, 0.95], color: pick(r, ['#ffffff', '#d8c8c0', '#f0e0d8', '#b0a098']) })],
  pollo: (r, at, k) => [stone(0.074 * k, 0.2, Math.floor(r() * 9), 2, { at, turn: [r() * 0.8, r() * 6, r() * 0.8], scale: [1.7, 0.62, 0.8], color: pick(r, ['#ffffff', '#f4e4d0', '#d8bc9c']) })],
  elote: () => [],
  queso: (r, at, k) => [block(0.23 * k, 0.018 * k, 0.026 * k, { at, turn: [r() * 0.6 - 0.3, r() * 6, r() * 0.6 - 0.3], color: pick(r, ['#f0d488', '#ecc868', '#f8e4a8']) })],
  tomate: (r, at, k) => [slab(0.09 * k, 0.07 * k, 0.085 * k, 0.014 * k, { at, turn: [r() * 6, r() * 6, r() * 6], color: pick(r, ['#c02c1c', '#d0402c', '#a82014', '#dc6044']) })],
  aguacate: (r, at, k) => { const [tip, spin] = [HALF + r() * 0.7 - 0.35, r() * 6]; const lay = (g: Piece) => g.rotateX(tip).rotateY(spin).translate(...at); const arc = (a: number, b: number) => [...Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 2.6 + 0.27; return [Math.cos(t) * a * k, Math.sin(t) * a * k] as const; }), ...Array.from({ length: 9 }, (_, i) => { const t = ((8 - i) / 8) * 2.6 + 0.27; return [Math.cos(t) * b * k, Math.sin(t) * b * k] as const; })]; return [lay(cut(arc(0.168, 0.066), 0.05 * k, 0.012 * k, { color: '#bcc468' })), lay(cut(arc(0.186, 0.156), 0.044 * k, 0.005 * k, { color: '#54742c' }))]; },
  cebolla: (r, at, k) => { const [turn, a] = [[r() * 0.9 - 0.45, r() * 6, r() * 0.6 - 0.3] as Triple, 0.08 + r() * 0.05]; return [cable(Array.from({ length: 6 }, (_, i): Triple => { const t = i * 0.52; return [Math.cos(t) * a * k, 0, Math.sin(t) * a * k]; }), 0.015 * k, { at, turn, scale: [1, 0.8, 1], color: pick(r, ['#ecdce0', '#94447c', '#d4a4c0', '#f0e8e8']) })]; },
  chile: (r, at, k) => { const turn: Triple = [r() * 1.1 - 0.55, r() * 6, r() * 0.9 - 0.45]; const ringed = (a: number, h: number, c: string) => rod(a * k, a * k, h * k, { at, turn, color: c }, 14); return [ringed(0.078, 0.034, '#3c7430'), ringed(0.063, 0.037, '#b8cc84'), ringed(0.03, 0.04, '#e4e4b8')]; },
};
const COUNT: Record<Food, readonly [heap: number, taco: number]> = { carne: [130, 34], pollo: [96, 24], elote: [0, 0], queso: [230, 52], tomate: [120, 26], aguacate: [38, 9], cebolla: [130, 26], chile: [70, 13] };
/** Mazorca con sus granos y las hojas retiradas. */
function cob(at: Triple, ry: number, husk = true): { corn: Piece[]; leaves: Piece[] } {
  const shape = (x: number) => 0.105 * Math.sqrt(Math.max(0.08, 1 - ((x + 0.04) / 0.36) ** 4)) * (1 - Math.max(0, -x - 0.05) * 0.9);
  const corn = [rod(0.07, 0.085, 0.6, { turn: [0, 0, Math.PI / 2] }, 14)];
  for (let i = 0; i < 17; i++) for (let j = 0; j < 14; j++) { const x = -0.3 + i * 0.036; const a = (j / 14) * TAU + (i % 2) * 0.06; const r = shape(x); corn.push(slab(0.034, 0.034, 0.04, 0.011, { color: noise(i * 2.3, j * 1.9, 4) > 0.62 ? '#f0dcb4' : '#ffffff' }).translate(0, r, 0).rotateX(a).translate(x, 0, 0)); }
  const leaves = husk ? [-0.5, 0, 0.5].map((k) => cable([[0.27, 0, 0], [0.38, 0.05, k * 0.12], [0.52, 0.02, k * 0.3], [0.6, -0.04, k * 0.4]], 0.028, { scale: [1, 0.5, 1], color: k ? '#94a45c' : '#b4bc78' })) : [];
  const move = (g: Piece) => g.rotateY(ry).translate(...at);
  return { corn: corn.map(move), leaves: leaves.map(move) };
}
const skinOf: Record<Food, () => Material> = {
  carne: () => juicy(0.42, 0.55), pollo: () => juicy(0.44, 0.45), elote: () => juicy(0.3, 0.6), queso: () => juicy(0.6, 0.05), tomate: () => juicy(0.18, 0.9), aguacate: () => juicy(0.4, 0.25), cebolla: () => juicy(0.22, 0.7, { transparent: false }), chile: () => juicy(0.26, 0.7),
};
/** Montón que llena la cubeta. */
export function heap(food: Food): Layer[] {
  if (food === 'elote') { const cobs = [[-0.02, 0.17, -0.26], [0.02, 0.17, 0], [-0.02, 0.17, 0.26], [0, 0.32, -0.12], [0.01, 0.32, 0.13]].map((at, i) => cob(at as unknown as Triple, (i % 2) * Math.PI + (i - 2) * 0.05, false)); return [{ tint: true, pieces: cobs.flatMap(({ corn }) => corn.map((g) => g.scale(1.22, 1.05, 1.04))), material: skinOf.elote() }]; }
  const r = dice(food.length * 31 + food.charCodeAt(1));
  const pieces = [slab(0.86, 0.12, 0.76, 0.03, { at: [0, 0.13, 0], color: '#a89888' })];
  if (food !== 'carne' && food !== 'pollo') pieces.pop();
  for (let i = 0; i < COUNT[food][0]; i++) {
    const [u, v] = [r() * 2 - 1, r() * 2 - 1];
    const top = 0.2 + (1 - u * u) * (1 - v * v) * 0.17;
    const reach = food === 'aguacate' ? 0.72 : 1;
    pieces.push(...BIT[food](r, [u * 0.4 * reach, top - r() * r() * 0.14, v * 0.35 * reach], 1.12));
  }
  return [{ tint: true, pieces, material: skinOf[food]() }];
}
/** Lo que cae sobre la tortilla. */
export function topping(food: Food): Layer[] {
  const r = dice(food.length * 13 + food.charCodeAt(0));
  const pieces: Piece[] = [];
  const meat = food === 'carne' || food === 'pollo';
  for (let i = 0; i < COUNT[food][1]; i++) {
    const [a, d] = [i * 2.399 + food.charCodeAt(2), Math.sqrt((i + 0.4) / COUNT[food][1]) * (meat ? 0.46 : 0.47)];
    pieces.push(...BIT[food](r, [Math.cos(a) * d * 1.08, (meat ? 0.05 : 0.09) + (1 - (d / 0.5) ** 2) * 0.09 + r() * 0.03, Math.sin(a) * d * 0.95], 1.15));
  }
  return [{ tint: true, pieces, material: skinOf[food]() }];
}
/** Ración en la plancha. */
export function serving(food: 'carne' | 'pollo' | 'elote'): Layer[] {
  if (food === 'elote') { const { corn, leaves } = cob([0, 0.12, 0], 0.5); return [{ tint: true, pieces: corn.map((g) => g.scale(1.15, 1.15, 1.15)), material: skinOf.elote() }, { pieces: leaves.map((g) => g.scale(1.15, 1.15, 1.15)), material: juicy(0.7, 0) }]; }
  const r = dice(food.length);
  const n = food === 'carne' ? 62 : 40;
  return [{ tint: true, pieces: Array.from({ length: n }, (_, i) => { const [a, d] = [i * 2.399, Math.sqrt((i + 0.5) / n) * 0.42]; return BIT[food](r, [Math.cos(a) * d, 0.035 + (1 - (d / 0.42) ** 2) * 0.12 * r(), Math.sin(a) * d], 1.3); }).flat(), material: skinOf[food]() }];
}
/** Tortilla de maíz: manchas del comal, borde irregular. */
export const comal = () => print('taqueria-tortilla', 512, 512, (ctx) => {
  ctx.fillStyle = '#e4c890'; ctx.fillRect(0, 0, 512, 512);
  const r = dice(5);
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgb(${r() > 0.5 ? '255 240 200' : '150 100 50'} / ${0.05 + r() * 0.09})`; ctx.beginPath(); ctx.arc(r() * 512, r() * 512, 1 + r() * 6, 0, 7); ctx.fill(); }
  for (let i = 0; i < 46; i++) { const [x, y, s] = [r() * 512, r() * 512, 6 + r() * 20]; const g = ctx.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgb(84 44 20 / ${0.3 + r() * 0.45})`); g.addColorStop(0.6, 'rgb(150 90 40 / .22)'); g.addColorStop(1, 'rgb(150 90 40 / 0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7); ctx.fill(); }
});
export const flatbread = (radius: number, lift: number, seed: number): Piece => {
  const g = piece(sculpt(`taqueria-tortilla-${seed}`, (x, y, z) => { const d = Math.hypot(x, z); const a = Math.atan2(z, x); const edge = 0.5 + (fbm(Math.cos(a) * 2 + 5 + seed, Math.sin(a) * 2 + 5, 3) - 0.5) * 0.05; const rise = (d / 0.5) ** 3 * lift + (fbm(x * 4 + seed + 9, z * 4 + 9, 3) - 0.5) * 0.03; return Math.max(Math.abs(y - rise) - 0.011, (d - edge) * 0.8); }, [-0.56, -0.05, -0.56], [0.56, 0.17, 0.56], 0.0165).clone());
  const [spot, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) * 0.86 + 0.5, spot.getZ(i) * 0.86 + 0.5);
  return g.scale(radius * 2, radius * 1.6, radius * 2);
};
/** Taco ya doblado, para llevárselo a la boca. */
export const folded = (): { bread: Piece[]; fill: Piece[] } => {
  const r = dice(3);
  const half = Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * 0.1, Math.sin((i / 12) * Math.PI) * 0.085] as const);
  return { bread: [-1, 1].map((k) => cut(half, 0.005, 0.001, { at: [0, 0, k * 0.017], turn: [k * 0.16, 0, 0], color: '#d8b87c' })), fill: Array.from({ length: 26 }, (_, i) => { const t = (i / 25) * Math.PI; return stone(0.011, 0.3, i % 7, 1, { at: [Math.cos(t) * 0.098, Math.sin(t) * 0.086 + r() * 0.01, (r() - 0.5) * 0.024], color: pick(r, ['#6c3820', '#c83420', '#5c8438', '#ecd488', '#e8dce0']) }); }) };
};

// Dibujos de la comanda: a color, sin contorno, hechos de los mismos trozos.
type Pen = CanvasRenderingContext2D;
const shade = (css: string, k: number) => { const c = tone(css); const t = k > 0 ? blendTone(c, [1, 1, 1], k) : ([c[0] * (1 + k), c[1] * (1 + k), c[2] * (1 + k)] as const); return `rgb(${t.map((v) => Math.round(Math.min(1, v) ** (1 / 2.2) * 255)).join(' ')})`; };
const blob = (ctx: Pen, x: number, y: number, rx: number, ry: number, turn: number, css: string) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.fillStyle = shade(css, -0.55); ctx.beginPath(); ctx.ellipse(0, 1.6, rx, ry, 0, 0, 7); ctx.fill(); ctx.rotate(-turn); const g = ctx.createRadialGradient(-rx * 0.3, -ry * 0.5, 0, 0, 0, rx * 1.15); g.addColorStop(0, shade(css, 0.32)); g.addColorStop(0.5, css); g.addColorStop(1, shade(css, -0.4)); ctx.rotate(turn); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore(); };
const DRAW: Record<Food | Drink, (ctx: Pen, r: Dice) => void> = {
  carne: (ctx, r) => { for (let i = 0; i < 26; i++) { const a = r() * 7; const d = Math.sqrt(1 - i / 26) * 36; blob(ctx, 64 + Math.cos(a) * d, 70 + Math.sin(a) * d * 0.7 - i * 0.5, 13, 9, r() * 3, pick(r, ['#7c4428', '#643018', '#94583a'])); } },
  pollo: (ctx, r) => { for (let i = 0; i < 14; i++) { const a = r() * 7; const d = Math.sqrt(1 - i / 14) * 32; blob(ctx, 64 + Math.cos(a) * d, 70 + Math.sin(a) * d * 0.7 - i, 24, 10, r() * 1.6 - 0.8, pick(r, ['#d89c50', '#c4803c', '#e4b878'])); } },
  elote: (ctx) => { ctx.translate(64, 64); ctx.rotate(-0.6); for (const k of [-1, 0, 1]) { ctx.fillStyle = k ? '#7c9448' : '#94a85c'; ctx.beginPath(); ctx.moveTo(-26, k * 10); ctx.quadraticCurveTo(-54, k * 26, -60, k * 22); ctx.quadraticCurveTo(-46, k * 2, -26, -k * 6); ctx.fill(); } blob(ctx, 6, 0, 44, 20, 0, '#c88c24'); for (let i = 0; i < 12; i++) for (let j = -2; j <= 2; j++) { const x = -32 + i * 6.8; const h = Math.sqrt(Math.max(0.1, 1 - ((x - 6) / 46) ** 4)); blob(ctx, x, j * 7.4 * h, 3.7, 3.7 * h, 0, (i * 3 + j) % 5 ? '#f0bc3c' : '#e09c28'); } },
  queso: (ctx, r) => { ctx.lineCap = 'round'; for (let i = 0; i < 54; i++) { const a = r() * 7; const d = Math.sqrt(1 - i / 54) * 36; const [x, y, t] = [64 + Math.cos(a) * d, 72 + Math.sin(a) * d * 0.62 - i * 0.24, r() * 3.1]; const c = pick(r, ['#f0cc5c', '#ecc04c', '#f8dc88']); for (const [o, w, k] of [[1.8, 6, -0.5], [0, 5, 0]] as const) { ctx.strokeStyle = shade(c, k); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - Math.cos(t) * 13, y - Math.sin(t) * 13 + o); ctx.lineTo(x + Math.cos(t) * 13, y + Math.sin(t) * 13 + o); ctx.stroke(); } } },
  tomate: (ctx, r) => { for (let i = 0; i < 30; i++) { const a = r() * 7; const d = Math.sqrt(1 - i / 30) * 36; ctx.save(); ctx.translate(64 + Math.cos(a) * d, 70 + Math.sin(a) * d * 0.68 - i * 0.4); ctx.rotate(r() * 1.5); const c = pick(r, ['#d03420', '#bc2818', '#dc5038']); ctx.fillStyle = shade(c, -0.5); ctx.fillRect(-8, -5, 17, 16); ctx.fillStyle = c; ctx.fillRect(-8, -8, 16, 15); ctx.fillStyle = 'rgb(255 220 200 / .5)'; ctx.fillRect(-6, -6, 6, 3); ctx.restore(); } },
  aguacate: (ctx) => { for (const [x, y, t] of [[50, 50, -0.4], [64, 62, -0.15], [76, 76, 0.1]] as const) { ctx.save(); ctx.translate(x, y); ctx.rotate(t); for (const [w, c, o] of [[24, '#2c4420', 2], [22, '#54782c', 0], [15, '#c8d078', 0], [7, '#e8e49c', -2]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 22 + o, 34, Math.PI * 1.17, Math.PI * 1.83); ctx.stroke(); } ctx.restore(); } },
  cebolla: (ctx, r) => { ctx.lineCap = 'round'; for (let i = 0; i < 22; i++) { const a = r() * 7; const d = Math.sqrt(1 - i / 22) * 28; const [x, y, t, s] = [64 + Math.cos(a) * d, 70 + Math.sin(a) * d * 0.7, r() * 6, 11 + r() * 9]; for (const [w, c] of [[8, '#7c3064'], [5.4, i % 3 ? '#f0dce8' : '#c878a8']] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, s, t, t + 2.3); ctx.stroke(); } } },
  chile: (ctx) => { for (const [x, y, s] of [[42, 78, 20], [84, 82, 19], [64, 50, 23]] as const) { blob(ctx, x, y, s, s * 0.86, 0, '#3c7c30'); ctx.fillStyle = '#c0d48c'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.76, s * 0.64, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#94b464'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(i * 2.1 + 0.5) * s * 0.7, y + Math.sin(i * 2.1 + 0.5) * s * 0.58); } ctx.stroke(); ctx.fillStyle = '#f0ecc0'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(x + Math.cos(i * 0.9) * s * 0.4, y + Math.sin(i * 0.9) * s * 0.33, 2.6, 2, i, 0, 7); ctx.fill(); } } },
  jamaica: (ctx) => glass(ctx, '#8c1434', '#c43858'), horchata: (ctx) => glass(ctx, '#dcc8a4', '#f4e8d0'),
};
function glass(ctx: Pen, dark: string, light: string) {
  const body = (top: number, inset: number) => { ctx.beginPath(); ctx.moveTo(34 + inset, top); ctx.lineTo(94 - inset, top); ctx.lineTo(87 - inset, 116 - inset); ctx.lineTo(41 + inset, 116 - inset); ctx.closePath(); };
  ctx.fillStyle = 'rgb(120 140 150 / .55)'; body(18, 0); ctx.fill();
  const g = ctx.createLinearGradient(36, 0, 92, 0); g.addColorStop(0, dark); g.addColorStop(0.35, light); g.addColorStop(1, dark); ctx.fillStyle = g; body(34, 5); ctx.fill();
  ctx.fillStyle = 'rgb(255 255 255 / .35)'; for (const [x, y, t] of [[50, 44, 0.3], [70, 50, -0.4], [58, 62, 0.8]] as const) { ctx.save(); ctx.translate(x, y); ctx.rotate(t); ctx.fillRect(-8, -8, 16, 16); ctx.restore(); }
  ctx.fillStyle = 'rgb(255 255 255 / .5)'; ctx.fillRect(43, 24, 4, 78);
  ctx.strokeStyle = '#c8a054'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(70, 60); ctx.lineTo(84, 4); ctx.stroke();
}
const icons = new Map<string, HTMLCanvasElement>();
/** Dibujo de un ingrediente o bebida, centrado, de `size` puntos de lado. */
export function icon(ctx: Pen, item: Food | Drink, x: number, y: number, size: number) {
  let art = icons.get(item);
  if (!art) {
    art = document.createElement('canvas');
    art.width = art.height = 128;
    const pen = art.getContext('2d');
    if (pen) DRAW[item](pen, dice(item.length));
    icons.set(item, art);
  }
  ctx.drawImage(art, x - size / 2, y - size / 2, size, size);
}
