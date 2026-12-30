import { Color, MeshPhysicalMaterial, PlaneGeometry, PointLight, RepeatWrapping } from 'three';
import type { Texture } from 'three';
import { clamp } from '@/game-kit/math';
import { bright, model } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendMin, blendTone, cable, cut, dome, Dust, egg, fbm, Heaven, Mirror, noise, orb, piece, print, Prop, ring, rod, sculpt, slab, stone, studio, StudioWorld, surface, tone, tube, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone, Triple } from '@/game-kit/studio';
import { asphalt, broadTree, foliage, palmTree, tuft, wood } from '@/game-kit/studio/nature';
import { cobbles, plaster } from '@/game-kit/studio/town';
import type { Food } from './days';
import { comal, flatbread, folded, heap, serving, topping } from './food';
import type { Layer } from './food';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
export const FLOOR = -1.55;
/** De metros a las medidas del puesto. */
export const M = 1.72;
export const MOODS: readonly Mood[] = [
  { sky: '#b8c8d0', above: '#dce8f0', below: '#a08468', sun: '#fff0d0', ambient: 1.25, power: 3.3 },
  { sky: '#a8d0dc', above: '#e4f0f8', below: '#c8ac80', sun: '#ffecc4', ambient: 1.3, power: 3.4 },
  { sky: '#0c1018', above: '#5c6c8c', below: '#4c3828', sun: '#a4b4dc', ambient: 0.75, power: 0.55 },
];
const LOOKS: readonly Look[] = [
  { exposure: 0.8, bloom: 0.12, threshold: 1, vignette: 0.32, grain: 0.028, contrast: 1.1, saturation: 1.02 },
  { exposure: 0.72, bloom: 0.14, threshold: 1, vignette: 0.28, grain: 0.028, contrast: 1.08, saturation: 1 },
  { exposure: 1, bloom: 0.3, threshold: 1, vignette: 0.42, grain: 0.035, contrast: 1.1, saturation: 1, shades: '#e4ecff', lights: '#fff4e4' },
];
const gray = (k: number): Tone => [k, k, k];
const paint = (roughness = 0.5, metalness = 0, extra: object = {}) => new MeshPhysicalMaterial({ roughness, metalness, vertexColors: true, ...extra });
const skinned = ({ map, normalMap, roughnessMap }: Surface, extra: object = {}) => paint(1, 0, { map, normalMap, roughnessMap, ...extra });
const steel = (color = '#c0c4c8', roughness = 0.34) => paint(roughness, 0.9, { color });
const timber = () => surface('taqueria-madera', {
  size: 512, depth: 1.6,
  height: (u, v) => fbm(u * 5, v * 46, 4) * 0.7 + noise(u * 9, v * 120, 4) * 0.3,
  color: (u, v, h) => { const vein = Math.sin((v * 7 + fbm(u * 2, v * 3, 3) * 3) * TAU) * 0.5 + 0.5; return blendTone(tone('#7c6858'), tone('#fff4e8'), clamp(0.3 + h * 0.55 + vein * 0.25, 0, 1)); },
  rough: (_, __, h) => 0.42 + (1 - h) * 0.3,
});
/** Encimera de tablones, curada con aceite y con marcas de uso. */
const bench = () => surface('taqueria-encimera', {
  size: 1024, depth: 1.8,
  height: (u, v) => { const y = (v * 4) % 1; return clamp(Math.min(y, 1 - y) * 40, 0, 1) * 0.75 + fbm(u * 6, v * 90, 4) * 0.25; },
  color: (u, v, h) => { const row = Math.floor(v * 4); const vein = Math.sin((v * 13 + fbm(u * 2 + row * 5, v * 3, 4) * 3.6) * TAU) * 0.5 + 0.5; const c = blendTone(tone('#8c6c54'), tone('#f4dcc0'), clamp(fbm(u * 4 + row * 9, v * 70, 4) * 0.7 + vein * 0.2 + noise(row * 3, 2, 5) * 0.25, 0, 1)); const k = (0.42 + h * 0.6) * (0.86 + fbm(u * 3, v * 3, 4, { period: 3 }) * 0.28); return [c[0] * k, c[1] * k, c[2] * k]; },
  rough: (u, v, h) => 0.4 + (1 - h) * 0.4 + (fbm(u * 5, v * 5, 3, { period: 5 }) - 0.5) * 0.3,
});
/** Acero de la plancha: rasquetazos y grasa quemada. */
const griddle = () => surface('taqueria-plancha', {
  size: 512, depth: 0.9,
  height: (u, v) => fbm(u * 4, v * 90, 3) * 0.5 + fbm(u * 8, v * 8, 4, { period: 8 }) * 0.5,
  color: (u, v, h) => { const burn = fbm(u * 4, v * 4, 5, { period: 4 }); return blendTone(tone('#1c1a18'), tone('#5c5650'), clamp(burn * 1.3 - 0.35 + (h - 0.5) * 0.5, 0, 1)); },
  rough: (u, v) => 0.22 + fbm(u * 5, v * 5, 4, { period: 5 }) * 0.5,
});
const sand = () => surface('taqueria-arena', { size: 512, depth: 6, height: (u, v) => fbm(u * 6, v * 6, 4, { period: 6 }) * 0.8 + noise(u * 180, v * 180, 3, 180) * 0.2, color: (u, v, h) => gray(0.74 + h * 0.3 + (fbm(u * 2, v * 2, 3, { period: 2 }) - 0.5) * 0.14), rough: () => 1 });
const ripples = () => surface('taqueria-mar', { size: 512, depth: 7, height: (u, v) => fbm(u * 5, v * 12, 5, { period: 0 }), color: (_, __, h) => blendTone(tone('#6ca8ac'), tone('#e4fcf4'), clamp(h * 1.2 - 0.2, 0, 1)), rough: () => 0.18 });
const flags = () => surface('taqueria-acera', { size: 512, depth: 2, height: (u, v) => { const [a, b] = [(u * 2) % 1, (v * 2) % 1]; return clamp(Math.min(a, 1 - a, b, 1 - b) * 40, 0, 1) * 0.7 + fbm(u * 20, v * 20, 3, { period: 20 }) * 0.3; }, color: (u, v, h) => gray((0.5 + h * 0.5) * (0.86 + fbm(u * 4, v * 4, 4, { period: 4 }) * 0.3)), rough: () => 0.9 });

/** Azulejo de Talavera: flor en cruz con los dos colores del puesto. */
const talavera = (skin: string, [a, b]: readonly [string, string]) => print(`taqueria-talavera-${skin}`, 512, 512, (ctx) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    ctx.save(); ctx.translate(i * 256 + 128, j * 256 + 128);
    ctx.fillStyle = '#b8b0a0'; ctx.fillRect(-128, -128, 256, 256); ctx.fillStyle = '#ece4d0'; ctx.fillRect(-124, -124, 248, 248);
    const petal = (r: number, w: number, at: number) => { ctx.beginPath(); ctx.ellipse(0, -at, w, r, 0, 0, TAU); ctx.fill(); };
    if ((i + j) % 2) {
      for (let k = 0; k < 4; k++) { ctx.fillStyle = a; petal(46, 24, 54); ctx.fillStyle = b; petal(26, 10, 54); ctx.rotate(HALF / 2); ctx.fillStyle = b; petal(30, 11, 78); ctx.rotate(HALF / 2); }
      ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = a; ctx.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 46 : 104; ctx.lineTo(Math.cos((k / 16) * TAU) * r, Math.sin((k / 16) * TAU) * r); } ctx.fill();
      ctx.fillStyle = '#ece4d0'; ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.fill(); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill();
    }
    for (let k = 0; k < 4; k++) { ctx.rotate(HALF); ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(124, 124); ctx.arc(124, 124, 34, Math.PI, Math.PI * 1.5); ctx.fill(); }
    ctx.restore();
  }
});
/** Papel picado: el dibujo está recortado, se ve lo que hay detrás. */
const lace = () => print('taqueria-picado', 256, 192, (ctx) => {
  ctx.clearRect(0, 0, 256, 192); ctx.fillStyle = '#ffffff'; ctx.fillRect(2, 0, 252, 150);
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(16 + i * 28, 150, 14, 0, Math.PI); ctx.fill(); }
  ctx.globalCompositeOperation = 'destination-out';
  const hole = (x: number, y: number, rx: number, ry: number, turn = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill(); };
  for (let k = 0; k < 8; k++) { const t = (k / 8) * TAU; hole(128 + Math.cos(t) * 36, 78 + Math.sin(t) * 36, 17, 7, t); }
  for (const x of [38, 218]) { for (let k = 0; k < 5; k++) { const t = (k / 5) * TAU; hole(x + Math.cos(t) * 15, 76 + Math.sin(t) * 15, 7, 5, t); } hole(x, 34, 6, 10); hole(x, 120, 6, 10); }
  for (let i = 0; i < 12; i++) hole(16 + i * 20.4, 14, 5, 5); for (let i = 0; i < 9; i++) hole(16 + i * 28, 148, 6, 6);
});
const flat = (map: Texture, extra: object = {}) => paint(0.6, 0, { map, ...extra });
const panel = (w: number, h: number, at: Triple = [0, 0, 0], turn: Triple = [0, 0, 0]) => piece(new PlaneGeometry(w, h), { at, turn }, true);
const lying = (w: number, d: number, times: readonly [number, number]) => { const g = piece(new PlaneGeometry(w, d), { turn: [-HALF, 0, 0] }, true); const uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * times[0], uv.getY(i) * times[1]); return g; };

/** Fachada de una calle vieja, en metros: zócalo, rejas, cornisa y puerta de madera. */
function front(kind: number) {
  const [walls, trim, doors, glass, iron, low]: Piece[][] = [[], [], [], [], [], []];
  const [wide, tall] = [[4.6, 3.5], [5.4, 6.6], [4.2, 3.8]][kind] as [number, number];
  walls!.push(slab(wide, tall, 2, 0.02, { at: [0, tall / 2, -1] }));
  low!.push(slab(wide + 0.02, 0.85, 0.06, 0.01, { at: [0, 0.42, 0.01] }));
  trim!.push(slab(wide + 0.16, 0.14, 0.24, 0.03, { at: [0, tall - 0.12, 0.05] }), slab(wide + 0.06, 0.08, 0.12, 0.02, { at: [0, tall - 0.34, 0.03] }), slab(wide + 0.03, 0.06, 0.09, 0.01, { at: [0, 0.88, 0.02] }));
  const window = (x: number, y: number, w: number, h: number, balcony = false) => {
    glass!.push(slab(w, h, 0.02, 0.004, { at: [x, y, 0.01] }));
    for (const s of [-1, 1]) { trim!.push(slab(0.14, h + 0.28, 0.1, 0.012, { at: [x + s * (w / 2 + 0.07), y, 0.03] }), slab(w + 0.36, 0.15, 0.12 + (s < 0 ? 0.1 : 0), 0.012, { at: [x, y + s * (h / 2 + 0.07), 0.04] })); }
    doors!.push(slab(0.05, h, 0.04, 0.006, { at: [x, y, 0.03] }), slab(w, 0.04, 0.04, 0.006, { at: [x, y + h * 0.12, 0.03] }));
    const [from, out] = balcony ? [y - h / 2, 0.42] : [y - h / 2, 0.16];
    const high = balcony ? 0.9 : h;
    for (let i = 0; i <= 9; i++) iron!.push(rod(0.009, 0.009, high, { at: [x + (i / 9 - 0.5) * (w + 0.1), from + high / 2, out] }, 6));
    for (const k of balcony ? [0.03, 1] : [0.08, 0.5, 0.92]) iron!.push(slab(w + 0.14, 0.022, 0.022, 0.004, { at: [x, from + high * k, out] }));
    if (balcony) trim!.push(slab(w + 0.3, 0.09, 0.5, 0.02, { at: [x, from - 0.04, 0.22] }));
  };
  const door = (x: number) => {
    for (const s of [-1, 1]) { trim!.push(slab(0.17, 2.5, 0.12, 0.014, { at: [x + s * 0.66, 1.25, 0.04] })); doors!.push(slab(0.55, 2.24, 0.05, 0.008, { at: [x + s * 0.285, 1.13, 0.02] })); for (const [y, h] of [[0.5, 0.66], [1.24, 0.6], [1.88, 0.44]] as const) doors!.push(slab(0.4, h, 0.05, 0.02, { at: [x + s * 0.285, y, 0.045] })); iron!.push(ring(0.05, 0.009, { at: [x + s * 0.1, 1.15, 0.08] })); }
    trim!.push(slab(1.6, 0.2, 0.16, 0.02, { at: [x, 2.52, 0.05] }), slab(1.5, 0.12, 0.4, 0.02, { at: [x, 0.06, 0.18] }));
  };
  if (kind === 0) { door(-1.2); window(0.95, 1.75, 1.05, 1.5); }
  else if (kind === 1) { door(0); window(-1.75, 1.75, 0.9, 1.5); window(1.75, 1.75, 0.9, 1.5); for (const x of [-1.75, 0, 1.75]) window(x, 4.75, 0.85, 1.7, true); }
  else {
    // Tienda: escaparate, toldo y cierre a medio subir.
    glass!.push(slab(2.2, 1.7, 0.02, 0.004, { at: [-0.7, 1.75, 0.01] }));
    for (const s of [-1, 1]) trim!.push(slab(0.1, 1.9, 0.1, 0.01, { at: [-0.7 + s * 1.14, 1.75, 0.03] }), slab(2.38, 0.1, 0.1, 0.01, { at: [-0.7, 1.75 + s * 0.9, 0.03] }));
    doors!.push(slab(0.95, 2.2, 0.05, 0.01, { at: [1.35, 1.1, 0.02] }), slab(0.66, 1.1, 0.05, 0.02, { at: [1.35, 1.45, 0.04] }));
    iron!.push(rod(0.016, 0.016, 0.5, { at: [1.0, 1.1, 0.09] }, 10), ...[-1, 1].map((k) => cable([[-0.7 + k * 1.2, 2.5, 0.04], [-0.7 + k * 1.2, 2.52, 0.86]], 0.012)));
    for (let i = 0; i < 9; i++) low!.push(cut([[0, 0], [0.9, -0.42], [0.9, -0.58], [0.88, -0.44], [0, -0.03]], 0.27, 0.001, { at: [(i - 4) * 0.271 - 0.7, 2.95, 0.03], turn: [0, -HALF, 0], color: i % 2 ? '#e8e0d0' : '#ffffff' }));
  }
  return { walls: walls!, trim: trim!, doors: doors!, glass: glass!, iron: iron!, low: low! };
}
/** Caballito de feria, tallado y pintado. */
const horse = () => sculpt('taqueria-caballito', (x, y, z) => {
  const s = Math.abs(x);
  let d = egg([0, 0, 0], [0.13, 0.16, 0.34])(x, y, z);
  d = blendMin(d, tube([0, 0.08, -0.24], [0, 0.4, -0.42], 0.085)(x, y, z), 0.1);
  d = blendMin(d, tube([0, 0.42, -0.42], [0, 0.28, -0.64], 0.058)(x, y, z), 0.05);
  d = blendMin(d, tube([0.07, -0.08, -0.24], [0.08, -0.26, -0.42], 0.045)(s, y, z), 0.05);
  d = blendMin(d, tube([0.08, -0.26, -0.42], [0.08, -0.46, -0.3], 0.03)(s, y, z), 0.03);
  d = blendMin(d, tube([0.07, -0.08, 0.24], [0.08, -0.3, 0.36], 0.052)(s, y, z), 0.05);
  d = blendMin(d, tube([0.08, -0.3, 0.36], [0.08, -0.5, 0.5], 0.03)(s, y, z), 0.03);
  return blendMin(d, tube([0, 0.08, 0.32], [0, -0.2, 0.48], 0.045)(x, y, z), 0.04);
}, [-0.2, -0.56, -0.74], [0.2, 0.52, 0.58], 0.026).clone();

const jars = (): Layer[] => [
  { shadow: false, pieces: [turned([[0, 0], [0.36, 0], [0.42, 0.06], [0.43, 0.72], [0.36, 0.9], [0.3, 0.98], [0.31, 1.04], [0.29, 1.04], [0.28, 0.97], [0.34, 0.88], [0.405, 0.7], [0.395, 0.08], [0, 0.04]], {}, 40)], material: paint(0.06, 0, { color: '#e4f0ec', transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false }) },
  { pieces: [turned([[0, 1.06], [0.33, 1.05], [0.34, 1.09], [0.1, 1.13], [0, 1.13]], {}, 40), orb(0.045, { at: [0, 1.16, 0] })], material: paint(0.6, 0, { color: '#8c6444' }) },
];
const pour = (profile: readonly (readonly [number, number])[], sides = 36) => turned(profile, {}, sides);

/** Lo que distingue a cada puesto, encima del mostrador. */
const KEEPSAKES: Record<string, () => Layer[]> = {
  // Molcajete de piedra volcánica con su salsa.
  taco: () => [
    { pieces: [turned([[0, 0.2], [0.3, 0.2], [0.52, 0.42], [0.58, 0.62], [0.52, 0.63], [0.44, 0.46], [0.2, 0.34], [0, 0.33]], {}, 40), ...[0, 1, 2].map((i) => rod(0.1, 0.07, 0.3, { at: [Math.cos(i * 2.1) * 0.32, 0.14, Math.sin(i * 2.1) * 0.32] }, 14)), cable([[0.05, 0.5, 0], [0.4, 0.78, -0.2], [0.58, 0.94, -0.3]], 0.085)], material: skinned(surface('taqueria-basalto', { size: 256, depth: 9, height: (u, v) => fbm(u * 16, v * 16, 4, { period: 16 }), color: (_, __, h) => gray(0.1 + h * 0.2), rough: () => 0.95 })) },
    { pieces: [rod(0.46, 0.4, 0.06, { at: [0, 0.48, 0], color: '#a02c18' }, 32), ...Array.from({ length: 22 }, (_, i) => stone(0.035, 0.3, i % 7, 1, { at: [Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.52, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i)], color: i % 3 ? '#c04424' : '#5c7c38' }))], material: paint(0.16, 0, { clearcoat: 1 }) },
  ],
  // Nopal en su maceta.
  cactus: () => [
    { pieces: [pour([[0, 0], [0.26, 0], [0.36, 0.4], [0.4, 0.4], [0.41, 0.5], [0.35, 0.5], [0.33, 0.44], [0, 0.44]])], material: paint(0.85, 0, { color: '#a8603c' }) },
    { pieces: ([[0, 0.78, 0, 0.27, 0.38, 0.1, 0], [-0.22, 1.26, 0.03, 0.2, 0.27, -0.3, 0.45], [0.2, 1.3, -0.02, 0.22, 0.3, 0.3, -0.35], [0.36, 1.72, 0, 0.15, 0.2, 0.2, -0.3], [0.05, 1.68, 0, 0.14, 0.19, 0, 0.2]] as const).flatMap(([x, y, z, w, h, ry, rz]) => [orb(1, { at: [x, y, z], turn: [0, ry, rz], scale: [w, h, 0.075], color: '#5c8450' }, 24), ...Array.from({ length: 12 }, (_, i) => orb(0.014, { at: [x + Math.cos(i * 2.4) * w * 0.24 * Math.sqrt(i) * 0.9, y + Math.sin(i * 2.4) * h * 0.24 * Math.sqrt(i) * 0.9, z + 0.07], color: '#e8dcb4' }, 6))]), material: paint(0.55, 0, { clearcoat: 0.2 }) },
    { pieces: [[0.36, 1.94, 0], [0.02, 1.9, 0.02], [-0.36, 1.5, 0.03]].map((at) => orb(0.06, { at: [at[0]!, at[1]!, at[2]!], scale: [1, 1.4, 1], color: '#a83050' }, 14)), material: paint(0.5) },
  ],
  // Sombrero de palma colgado de su horma.
  sombrero: () => [
    { pieces: [turned([[0.86, 0.3], [0.88, 0.27], [0.6, 0.12], [0.4, 0.1], [0.38, 0.14], [0.33, 0.42], [0.22, 0.62], [0.12, 0.66], [0, 0.62], [0.36, 0.13], [0.6, 0.15], [0.86, 0.3]], {}, 56)], material: skinned(surface('taqueria-palma', { size: 256, depth: 4, height: (u, v) => Math.abs(Math.sin(u * 40 * Math.PI)) * Math.abs(Math.sin(v * 40 * Math.PI)), color: (_, __, h) => gray(0.6 + h * 0.4), rough: () => 0.85 }), { color: '#d0b078', side: 2 }) },
    { pieces: [turned([[0.41, 0.12], [0.395, 0.24], [0.38, 0.24], [0.39, 0.12]], {}, 40)], material: paint(0.7, 0, { color: '#7c2c20' }) },
  ],
  // Ristra de chiles secos.
  chile: () => [
    { pieces: [rod(0.018, 0.018, 1.75, { at: [0, 0.88, -0.1] }, 8), rod(0.3, 0.34, 0.06, { at: [0, 0.03, 0] }, 28), cable([[0, 1.74, -0.1], [0, 1.78, 0], [0, 1.7, 0.08]], 0.014)], material: paint(0.5, 0.6, { color: '#3c3430' }) },
    { pieces: Array.from({ length: 54 }, (_, i) => { const [a, y] = [i * 2.399, 1.62 - i * 0.021]; return cable([[Math.cos(a) * 0.04, y, 0.06 + Math.sin(a) * 0.04], [Math.cos(a) * 0.15, y - 0.07, 0.06 + Math.sin(a) * 0.13], [Math.cos(a) * 0.19, y - 0.24, 0.06 + Math.sin(a) * 0.17], [Math.cos(a) * 0.14, y - 0.36, 0.06 + Math.sin(a) * 0.13]], 0.034, { color: i % 4 ? '#8c1c18' : '#6c1410' }); }), material: paint(0.24, 0, { clearcoat: 0.8 }) },
  ],
  // Boya de vidrio en su red.
  pez: () => [
    { pieces: [orb(0.5, { at: [0, 0.55, 0] }, 40)], material: paint(0.05, 0, { color: '#2c7c70', transparent: true, opacity: 0.72, clearcoat: 1 }) },
    { pieces: [...Array.from({ length: 6 }, (_, i) => ring(0.51, 0.014, { at: [0, 0.55, 0], turn: [0, (i * Math.PI) / 6, 0] })), ...[0.2, 0.55, 0.9].map((y) => ring(Math.sqrt(0.26 - (y - 0.55) ** 2), 0.014, { at: [0, y, 0], turn: [HALF, 0, 0] })), ring(0.34, 0.05, { at: [0, 0.05, 0], turn: [HALF, 0, 0] }), ring(0.09, 0.02, { at: [0, 1.13, 0] })], material: paint(0.9, 0, { color: '#a88c60' }) },
  ],
  // Calavera de azúcar.
  calavera: () => {
    const head = sculpt('taqueria-calavera', (x, y, z) => {
      const s = Math.abs(x);
      let d = blendMin(egg([0, 0.66, -0.06], [0.42, 0.42, 0.46])(x, y, z), egg([0, 0.32, 0.12], [0.26, 0.26, 0.25])(x, y, z), 0.12);
      d = blendMin(d, egg([0.22, 0.42, 0.22], [0.11, 0.08, 0.1])(s, y, z), 0.06);
      const dig = (at: Triple, r: Triple, k: number) => { d = -blendMin(-d, egg(at, r)(s, y, z), k); };
      dig([0.17, 0.58, 0.42], [0.12, 0.125, 0.14], 0.03);
      dig([0.02, 0.4, 0.42], [0.045, 0.075, 0.12], 0.02);
      return d + (y < 0.31 && y > 0.13 && z > 0.1 ? Math.max(0, 0.014 - Math.abs(((s * 14) % 1) - 0.5) * 0.05) + Math.max(0, 0.016 - Math.abs(y - 0.22) * 0.9) : 0);
    }, [-0.5, 0.02, -0.6], [0.5, 1.14, 0.5], 0.03).clone();
    const dots = (n: number, r: number, at: Triple, size: number, color: string) => Array.from({ length: n }, (_, i) => orb(size, { at: [at[0] + Math.cos((i / n) * TAU) * r, at[1] + Math.sin((i / n) * TAU) * r, at[2] - Math.abs(Math.cos((i / n) * TAU)) * 0.05], scale: [1, 1, 0.5], color }, 8));
    return [
      { pieces: [piece(head, { color: '#ece8dc' })], material: paint(0.62, 0, { sheen: 0.3 }) },
      { pieces: [...[-1, 1].flatMap((k) => dots(11, 0.155, [k * 0.175, 0.58, 0.37], 0.026, k > 0 ? '#2c7c7c' : '#a83058')), ...dots(8, 0.09, [0, 0.92, 0.28], 0.032, '#c8842c'), orb(0.045, { at: [0, 0.92, 0.32], scale: [1, 1, 0.5], color: '#a83058' }), ...Array.from({ length: 9 }, (_, i) => orb(0.02, { at: [(i - 4) * 0.045, 0.1 + Math.abs(i - 4) * 0.012, 0.33 - Math.abs(i - 4) * 0.018], color: '#6c4c8c' }, 8))], material: paint(0.35, 0, { clearcoat: 0.6 }) },
    ];
  },
  // Máscara de lucha sobre un busto de madera.
  lucha: () => {
    const head = sculpt('taqueria-mascara', (x, y, z) => blendMin(blendMin(egg([0, 0.86, 0], [0.33, 0.42, 0.38])(x, y, z), egg([0, 0.62, 0.12], [0.22, 0.22, 0.24])(x, y, z), 0.12), tube([0, 0.2, -0.04], [0, 0.6, -0.02], 0.17)(x, y, z), 0.06), [-0.42, 0.18, -0.46], [0.42, 1.34, 0.46], 0.03).clone();
    const g = piece(head);
    const [at, ink] = [g.getAttribute('position'), g.getAttribute('color')];
    const [blue, gold, dark] = [tone('#1c4490'), tone('#d0a43c'), tone('#14100e')];
    for (let i = 0; i < at.count; i++) { const [x, y, z] = [Math.abs(at.getX(i)), at.getY(i), at.getZ(i)]; const eye = z > 0.1 ? Math.hypot((x - 0.14) / 1.4, y - 0.9 - (x - 0.14) * 0.3) : 1; const lip = z > 0.1 ? Math.hypot(x / 1.7, y - 0.58) : 1; const c = eye < 0.06 || lip < 0.055 ? dark : eye < 0.095 || lip < 0.085 || (z > 0 && x < 0.03 + Math.max(0, y - 1) * 0.3 && y > 0.98) || y < 0.44 ? gold : blue; ink.setXYZ(i, ...c); }
    return [{ pieces: [g], material: paint(0.32, 0, { clearcoat: 0.5, sheen: 0.4 }) }, { pieces: [rod(0.3, 0.34, 0.12, { at: [0, 0.06, 0] }, 32), rod(0.09, 0.12, 0.2, { at: [0, 0.18, 0] }, 20)], material: skinned(timber(), { color: '#6c4430' }) }];
  },
  // Sol de barro cocido.
  sol: () => [
    { pieces: [cut(Array.from({ length: 64 }, (_, i) => { const r = 0.5 + 0.17 * (Math.abs(((i / 4) % 1) - 0.5) * 2) ** 0.8 * (Math.floor(i / 4) % 2 ? 1 : 0.6); return [Math.cos((i / 64) * TAU) * r, Math.sin((i / 64) * TAU) * r] as const; }), 0.07, 0.02, { at: [0, 0.78, 0], turn: [-0.12, 0, 0] }), orb(0.4, { at: [0, 0.78, 0.03], turn: [-0.12, 0, 0], scale: [1, 1, 0.34] }, 32), ...[-1, 1].flatMap((k) => [orb(0.075, { at: [k * 0.15, 0.86, 0.13], scale: [1, 0.55, 0.5], color: '#e8d4a0' }, 16), cable([[k * 0.06, 0.94, 0.155], [k * 0.15, 0.985, 0.14], [k * 0.25, 0.94, 0.1]], 0.016)]), cable([[0, 0.95, 0.16], [0, 0.76, 0.2]], 0.03), cable([[-0.12, 0.62, 0.13], [0, 0.585, 0.15], [0.12, 0.62, 0.13]], 0.024, { color: '#a8482c' })], material: paint(0.6, 0, { color: '#d09838', clearcoat: 0.25 }) },
    { pieces: [slab(0.6, 0.06, 0.34, 0.02, { at: [0, 0.03, 0] }), slab(0.05, 0.5, 0.05, 0.01, { at: [0, 0.3, -0.09], turn: [-0.12, 0, 0] })], material: skinned(timber(), { color: '#6c4430' }) },
  ],
};
/** De cruda a hecha. */
export const COOK: Record<'carne' | 'pollo' | 'elote', readonly [string, string]> = { carne: ['#c4605c', '#84482c'], pollo: ['#f0c8b8', '#cc8844'], elote: ['#f0d47c', '#dc9c30'] };
export const JUICE = ['#a0183c', '#ecdcc0'] as const;

export class Stand extends StudioWorld {
  override readonly mirror: Mirror | null = null;
  readonly dust: Dust;
  readonly bits;
  readonly heaps = {} as Record<Food, Prop>;
  readonly tops = {} as Record<Food, Prop>;
  readonly raw = {} as Record<'carne' | 'pollo' | 'elote', Prop>;
  private readonly heaven = new Heaven(90);
  private readonly place;
  private readonly sea: Texture[] = [];
  private readonly all: Prop[];

  constructor(private readonly where: number, skin: string, colors: readonly [string, string], name = '') {
    super({ mood: MOODS[where]!, near: where === 1 ? 46 : 30, far: where === 1 ? 130 : 80, sun: where === 1 ? [6, 14, 7] : [-7, 13, 8], shadow: 11, detail: 2048 });
    this.look = LOOKS[where]!;
    this.contact = { reach: 0.4, power: 0.85 };
    const night = where === 2;
    this.surroundings = night ? studio(dome('#141c2c', '#2c2420', '#18120e', 0.6), [[[-8, 14, 6], 20, 2, '#ffc078', 7], [[10, 12, -8], 20, 2, '#ffb060', 5]]) : studio(dome('#a4c0dc', '#dcd8cc', '#84705c', 1), [[[-18, 26, 16], 12, 12, '#fff0d8', 6], [[20, 16, -8], 14, 5, '#dce8f4', 1.6]]);
    const s = this.scene;
    s.add(this.heaven);
    const [haze0, clear] = [new Color(MOODS[where]!.sky), ['#5c94c4', '#4c9cc8', '#04060c'][where]!];
    this.heaven.paint(clear, ['#a8c8dc', '#a4d4e0', '#101828'][where]!, haze0, night ? -1 : 0, night ? 0 : 0.6);
    this.dust = new Dust(s, 260, -0.5, 0.9);
    if (night) {
      this.mirror = new Mirror();
      this.mirror.uniforms.wetness.value = 1;
      for (const [x, y, z, power, color] of [[-3.4, 3.7, 0.7, 17, '#ffd8a4'], [3.4, 3.7, 0.7, 17, '#ffd8a4'], [0, 4.4, -6.2, 44, '#ffc890'], [-7, 4.4, -9, 46, '#ff9c54'], [7, 4.4, -10, 46, '#ffb870']] as const) { const lamp = new PointLight(color, power, 16, 1.7); lamp.position.set(x, y, z); s.add(lamp); }
    }
    const [grain, tile] = [timber(), talavera(skin, colors)];
    tile.wrapS = tile.wrapT = RepeatWrapping;
    const board = (color: string, extra: object = {}) => skinned(grain, { color, ...extra });
    const bread = () => flat(comal(), { roughness: 0.85 });
    const taco = folded();
    const glassy = (opacity: number) => paint(0.05, 0, { color: '#e8f4f4', transparent: true, opacity, clearcoat: 1, depthWrite: false });
    const cup = [[0, 0], [0.2, 0], [0.26, 0.78], [0.275, 0.8], [0.25, 0.8], [0.19, 0.05], [0, 0.05]] as const;
    this.bits = {
      deck: new Prop(s, [{ pieces: [slab(24, 0.16, 4.1, 0.02, { at: [0, -0.08, 0] })], material: skinned(bench(), { color: '#c89868', clearcoat: 0.25, clearcoatRoughness: 0.5 }) }], 2),
      ledge: new Prop(s, [
        { pieces: Array.from({ length: 34 }, (_, i) => { const g = slab(0.7, 0.07, 0.36, 0.012, { at: [(i - 16.5) * 0.71, 0.035, 0] }); const [uv, at] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let k = 0; k < uv.count; k++) uv.setXY(k, at.getX(k) / 1.42, (at.getZ(k) + 0.18) / 0.72); return g; }), material: flat(tile, { roughness: 0.24, clearcoat: 1 }) },
        { pieces: [slab(24, 1.7, 0.12, 0.01, { at: [0, -0.86, -0.13] })], material: board('#5c3c2c') },
      ], 1),
      tray: new Prop(s, [{ pieces: [slab(1.0, 0.02, 0.9, 0.01, { at: [0, 0.02, 0] }), ...[-1, 1].flatMap((k) => [slab(0.02, 0.24, 0.9, 0.006, { at: [k * 0.49, 0.13, 0] }), slab(1.0, 0.24, 0.02, 0.006, { at: [0, 0.13, k * 0.44] }), slab(0.09, 0.018, 1.02, 0.008, { at: [k * 0.525, 0.25, 0] }), slab(1.14, 0.018, 0.09, 0.008, { at: [0, 0.25, k * 0.475] })])], material: steel('#c4c8cc', 0.42) }], 12),
      basket: new Prop(s, [
        { pieces: Array.from({ length: 7 }, (_, i) => ring(0.44 + i * 0.012, 0.028, { at: [0, 0.03 + i * 0.045, 0], turn: [HALF, 0, 0], color: i % 3 === 1 ? '#8c4c30' : '#ffffff' })), material: paint(0.85, 0, { color: '#c8a468' }) },
        { pieces: [turned([[0, 0.02], [0.43, 0.02], [0.45, 0.2], [0, 0.2]], {}, 36)], material: paint(0.9, 0, { color: '#8c7048' }) },
        { pieces: Array.from({ length: 6 }, (_, i) => flatbread(0.41, 0.02, 1).rotateY(i * 1.1).translate(Math.sin(i * 2.4) * 0.018, 0.21 + i * 0.034, Math.cos(i * 1.7) * 0.018)), material: bread() },
      ], 2),
      bread: new Prop(s, [{ pieces: [flatbread(0.41, 0.02, 1)], material: bread() }], 4),
      shell: new Prop(s, [{ pieces: [flatbread(0.7, 0.085, 2)], material: bread() }], 6),
      board: new Prop(s, [{ pieces: [turned([[0, 0], [0.86, 0], [0.9, 0.025], [0.9, 0.06], [0.87, 0.075], [0.78, 0.075], [0.76, 0.062], [0, 0.062]], {}, 56), slab(0.3, 0.07, 0.24, 0.03, { at: [0.98, 0.037, 0] })], material: board('#a86c40', { clearcoat: 0.25 }) }], 4),
      match: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.93, 0.018, { at: [0, 0.03, 0], turn: [HALF, 0, 0] })], material: bright(1) }], 4),
      pan: new Prop(s, [
        { pieces: [slab(2.9, 0.16, 2.5, 0.03, { at: [0, 0.06, 0] }), ...[-1, 1].map((k) => slab(0.05, 0.14, 2.4, 0.01, { at: [k * 1.4, 0.17, 0] })), slab(2.8, 0.2, 0.05, 0.01, { at: [0, 0.2, -1.2] })], material: steel('#a8acb0', 0.36) },
        { pieces: [slab(2.72, 0.05, 2.3, 0.01, { at: [0, 0.14, 0.02] })], material: skinned(griddle(), { color: '#d8c8bc', metalness: 0.15, clearcoat: 0.55, clearcoatRoughness: 0.3 }) },
        { pieces: [slab(2.5, 0.02, 0.1, 0.005, { at: [0, 0.155, 1.2], color: '#241c18' }), ...[-0.9, 0, 0.9].map((x) => rod(0.09, 0.1, 0.08, { at: [x, 0.05, 1.28], turn: [HALF, 0, 0], color: '#1c1a1a' }, 24))], material: paint(0.4) },
      ], 1),
      spatula: new Prop(s, [{ pieces: [slab(0.3, 0.012, 0.36, 0.005, { at: [0, 0, 0] }), slab(0.06, 0.014, 0.4, 0.005, { at: [0, 0.03, 0.36], turn: [-0.12, 0, 0] })], material: steel('#c4c8cc', 0.24) }, { pieces: [slab(0.09, 0.05, 0.5, 0.02, { at: [0, 0.07, 0.78], turn: [-0.08, 0, 0] })], material: board('#5c3824') }], 1),
      coaster: new Prop(s, [{ pieces: [slab(0.7, 0.03, 0.7, 0.012, { at: [0, 0.015, 0] })], material: steel('#a4a8ac', 0.6) }], 4),
      glass: new Prop(s, [{ shadow: false, pieces: [turned(cup, {}, 32)], material: glassy(0.2) }], 12),
      juice: new Prop(s, [{ tint: true, pieces: [turned([[0, 0.05], [0.185, 0.05], [0.238, 0.7], [0, 0.7]], {}, 32)], material: paint(0.1, 0, { clearcoat: 1 }) }], 12),
      ice: new Prop(s, [{ shadow: false, pieces: [[0.07, 0, 0.3], [-0.08, 0.05, 1], [0.0, -0.09, 0.7]].map(([x, z, a]) => slab(0.13, 0.13, 0.13, 0.02, { at: [x!, 0, z!], turn: [a!, a! * 2, 0.4] })), material: paint(0.08, 0, { color: '#f0f8f8', transparent: true, opacity: 0.6, clearcoat: 1 }) }], 12),
      straw: new Prop(s, [{ pieces: [rod(0.022, 0.022, 0.95, { at: [0.08, 0.62, 0], turn: [0, 0, -0.2] }, 12)], material: paint(0.6, 0, { color: '#d8c89c' }) }], 12),
      jug: new Prop(s, [{ shadow: false, pieces: [turned([[0, 0], [0.24, 0], [0.29, 0.1], [0.28, 0.42], [0.2, 0.62], [0.23, 0.72], [0.21, 0.72], [0.18, 0.62], [0.26, 0.41], [0.27, 0.12], [0, 0.04]], {}, 36), cable([[0.2, 0.62, 0], [0.42, 0.56, 0], [0.42, 0.26, 0], [0.27, 0.18, 0]], 0.026)], material: glassy(0.36) }, { tint: true, pieces: [turned([[0, 0.04], [0.262, 0.1], [0.255, 0.38], [0, 0.38]], {}, 32)], material: paint(0.1, 0, { clearcoat: 1 }) }], 4),
      stream: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(0.022, 0.03, 1, { at: [0, 0.5, 0] }, 12)], material: paint(0.08, 0, { clearcoat: 1 }) }], 4),
      jar: new Prop(s, [...jars(), { tint: true, pieces: [turned([[0, 0.05], [0.385, 0.08], [0.395, 0.66], [0, 0.66]], {}, 36)], material: paint(0.1, 0, { clearcoat: 1 }) }], 4),
      plate: new Prop(s, [{ pieces: [turned([[0, 0.012], [0.2, 0.012], [0.3, 0.045], [0.305, 0.055], [0.28, 0.05], [0.19, 0.025], [0, 0.025]], {}, 36), ring(0.29, 0.008, { at: [0, 0.052, 0], turn: [HALF, 0, 0], color: '#2c5c8c' })], material: paint(0.2, 0, { clearcoat: 1 }) }], 10),
      taco: new Prop(s, [{ pieces: taco.bread, material: paint(0.85) }, { pieces: taco.fill, material: paint(0.4, 0, { clearcoat: 0.4 }) }], 16),
      lime: new Prop(s, [
        { pieces: [turned([[0, 0], [0.18, 0], [0.3, 0.16], [0.28, 0.16], [0.17, 0.03], [0, 0.03]], {}, 32)], material: paint(0.35, 0, { color: '#3c5c84', clearcoat: 0.8 }) },
        { pieces: Array.from({ length: 11 }, (_, i) => orb(0.08, { at: [Math.cos(i * 2.4) * 0.05 * Math.sqrt(i) * 1.2, 0.12 + (i < 4 ? 0.09 : 0), Math.sin(i * 2.4) * 0.05 * Math.sqrt(i) * 1.2], turn: [i, i * 2, 0], scale: [1.18, 1, 1], color: i % 3 ? '#7c9c3c' : '#94b04c' }, 16)), material: paint(0.42, 0, { clearcoat: 0.35 }) },
      ], 2),
      bottle: new Prop(s, [{ tint: true, pieces: [turned([[0, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.38], [0.09, 0.43], [0, 0.43]], {}, 24)], material: paint(0.3, 0, { clearcoat: 0.4 }) }, { pieces: [turned([[0.095, 0.42], [0.095, 0.48], [0.03, 0.52], [0.012, 0.66], [0, 0.66]], {}, 20)], material: paint(0.45, 0, { color: '#d8d0c0' }) }], 6),
      napkins: new Prop(s, [{ pieces: [slab(0.5, 0.3, 0.26, 0.02, { at: [0, 0.16, 0] })], material: steel('#b0b4b8', 0.24) }, { pieces: [slab(0.36, 0.24, 0.27, 0.01, { at: [0, 0.18, 0] }), ...[-0.07, -0.02, 0.03, 0.08].map((z, i) => slab(0.34, 0.12, 0.008, 0.002, { at: [0, 0.35, z], turn: [z, 0.04 * i, 0] }))], material: paint(0.95, 0, { color: '#e8e4dc' }) }], 1),
      tips: new Prop(s, [{ shadow: false, pieces: [turned([[0, 0], [0.24, 0], [0.26, 0.04], [0.26, 0.5], [0.21, 0.58], [0.22, 0.64], [0.2, 0.64], [0.19, 0.57], [0.24, 0.49], [0.24, 0.05], [0, 0.03]], {}, 32)], material: glassy(0.3) }, { pieces: Array.from({ length: 60 }, (_, i) => rod(0.06, 0.06, 0.013, { at: [Math.cos(i * 2.4) * 0.16 * Math.sqrt((i % 9) / 9), 0.05 + Math.floor(i / 9) * 0.03, Math.sin(i * 2.4) * 0.16 * Math.sqrt((i % 9) / 9)], turn: [Math.sin(i) * 0.4, 0, Math.cos(i * 2) * 0.4], color: i % 4 ? '#c8a04c' : '#b8bcc0' }, 16)), material: paint(0.3, 0.9) }], 1),
      radio: new Prop(s, [{ pieces: [slab(0.95, 0.58, 0.3, 0.06, { at: [0, 0.3, 0] })], material: board('#7c4428', { clearcoat: 0.6 }) }, { pieces: [slab(0.48, 0.42, 0.03, 0.02, { at: [-0.18, 0.3, 0.15], color: '#c0b494' }), ...Array.from({ length: 9 }, (_, i) => slab(0.46, 0.012, 0.03, 0.004, { at: [-0.18, 0.14 + i * 0.04, 0.165], color: '#5c4c38' })), slab(0.3, 0.16, 0.03, 0.01, { at: [0.26, 0.42, 0.15], color: '#e8dcb4' }), ...[0.19, 0.34].map((x) => rod(0.055, 0.055, 0.05, { at: [x, 0.2, 0.17], turn: [HALF, 0, 0], color: '#c8a868' }, 24)), rod(0.008, 0.008, 0.8, { at: [0.5, 0.86, -0.05], turn: [0, 0, -0.3], color: '#b0b4b8' }, 8)], material: paint(0.4) }], 1),
      coin: new Prop(s, [{ pieces: [rod(0.14, 0.14, 0.03, { color: '#c8a04c' }, 28), rod(0.1, 0.1, 0.036, { color: '#c0c4c8' }, 28)], material: paint(0.24, 0.95) }], 24),
      picado: new Prop(s, [{ tint: true, shadow: false, pieces: [panel(1.12, 0.84, [0, -0.42, 0])], material: flat(lace(), { alphaTest: 0.4, side: 2, roughness: 0.9 }) }], 44),
      cord: new Prop(s, [{ shadow: false, pieces: [cable(Array.from({ length: 9 }, (_, i) => [-1 + i / 4, (-1 + i / 4) ** 2, 0] as const), 0.006)], material: paint(0.9, 0, { color: '#2c2420' }) }], 12),
      valance: new Prop(s, [{ tint: true, pieces: [cut([[-0.31, 0.5], [-0.31, 0.06], ...Array.from({ length: 9 }, (_, i) => [-Math.cos((i / 8) * Math.PI) * 0.31, 0.06 - Math.sin((i / 8) * Math.PI) * 0.16] as const), [0.31, 0.5]], 0.015, 0.002)], material: paint(0.92, 0, { side: 2, sheen: 0.2 }) }], 30),
      bulb: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(0.075, { scale: [1, 1.2, 1] }, 14)], material: bright(1) }, { shadow: false, pieces: [rod(0.04, 0.035, 0.09, { at: [0, 0.11, 0] }, 12)], material: paint(0.6, 0, { color: '#1c1a18' }) }], 160),
      keepsake: new Prop(s, (KEEPSAKES[skin] ?? KEEPSAKES.taco!)(), 1),
    };
    for (const food of ['carne', 'pollo', 'elote', 'queso', 'tomate', 'aguacate', 'cebolla', 'chile'] as const) {
      this.heaps[food] = new Prop(s, heap(food), 1);
      if (food !== 'elote') this.tops[food] = new Prop(s, topping(food), 4);
    }
    for (const food of ['carne', 'pollo', 'elote'] as const) this.raw[food] = new Prop(s, serving(food), 8);
    this.place = where === 0 ? this.street(board) : where === 1 ? this.beach(board) : this.fair(board);
    const cart = name ? this.cart(board, tile, colors, name) : {};
    this.all = [...Object.values(this.bits), ...Object.values(this.heaps), ...Object.values(this.tops), ...Object.values(this.raw), ...Object.values(this.place), ...Object.values(cart)] as Prop[];
  }

  private readonly cartProps: Prop[] = [];
  private cart(board: (color: string) => MeshPhysicalMaterial, tile: Texture, [a, b]: readonly [string, string], name: string) {
    const s = this.scene;
    const face = panel(3.2, 0.8, [0, 0.46, 0.56]);
    const uv = face.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i));
    const sign = print(`taqueria-rotulo-${name}`, 1024, 192, (ctx) => { ctx.fillStyle = a; ctx.fillRect(0, 0, 1024, 192); ctx.strokeStyle = b; ctx.lineWidth = 6; ctx.strokeRect(16, 16, 992, 160); ctx.fillStyle = b; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; let size = 120; do { size -= 4; ctx.font = `600 ${size}px 'Barlow Condensed', sans-serif`; } while (ctx.measureText(name.toUpperCase()).width > 900); ctx.fillText(name.toUpperCase(), 512, 102); });
    const stripes = Array.from({ length: 12 }, (_, i) => cut([[0, 0], [1.75, -0.42], [1.76, -0.62], [1.74, -0.44], [0, -0.03]], 0.29, 0.001, { at: [(i - 5.5) * 0.292, 2.62, -0.72], turn: [0, -HALF, 0], color: i % 2 ? b : a }));
    const cart = new Prop(s, [
      { pieces: [slab(3.24, 0.86, 1.08, 0.02, { at: [0, 0.45, 0] }), ...[-1, 1].map((k) => slab(0.06, 1.75, 0.06, 0.01, { at: [k * 1.6, 1.72, 0.5] })), ...[-1, 1].map((k) => slab(0.06, 1.8, 0.06, 0.01, { at: [k * 1.6, 1.75, -0.66] })), slab(3.4, 0.05, 0.3, 0.01, { at: [0, 0.94, 0.66] })], material: board('#6c4430') },
      { pieces: [slab(3.4, 0.05, 1.1, 0.01, { at: [0, 0.9, 0] })], material: steel('#b8bcc0', 0.3) },
      { pieces: [face], material: flat(tile, { roughness: 0.24, clearcoat: 1 }) },
      { pieces: stripes, material: paint(0.9, 0, { side: 2 }) },
      { pieces: [panel(2.4, 0.45, [0, 2.76, 0.62])], material: flat(sign, { roughness: 0.5 }) },
      { pieces: [slab(2.5, 0.54, 0.05, 0.01, { at: [0, 2.76, 0.59] })], material: board('#4c3020') },
    ]);
    this.cartProps.push(cart);
    return { cart };
  }
  putCart(x: number, z: number) { for (const prop of this.cartProps) prop.put(x, FLOOR, z, { s: M }); }

  private ground(pieces: Piece[], material: MeshPhysicalMaterial, y: number, gloss = 0) {
    const mesh = model(pieces[0]!, gloss && this.mirror ? this.mirror.polish(material, gloss) : material);
    mesh.position.y = y;
    mesh.castShadow = false;
    this.scene.add(mesh);
    this.mirror?.hidden.push(mesh);
    return mesh;
  }
  private street(board: (color: string) => MeshPhysicalMaterial) {
    const s = this.scene;
    this.ground([lying(70, 70, [14, 14])], skinned(cobbles(), { color: '#b8aca0' }), FLOOR - 0.12);
    const curb = model(slab(60, 0.3, 6.4, 0.03, { at: [0, FLOOR - 0.15, -3.9] }), skinned(flags(), { color: '#b0a494' }));
    const far = model(slab(60, 0.3, 2.6, 0.03, { at: [0, FLOOR - 0.15, -12] }), skinned(flags(), { color: '#b0a494' }));
    s.add(curb, far);
    const skin = plaster();
    const tree = broadTree();
    const petals = foliage('bush');
    petals.color.setRGB(3.4, 0.62, 3.6);
    const house = (kind: number) => { const f = front(kind); return new Prop(s, [{ tint: true, pieces: f.walls, material: skinned(skin) }, { pieces: f.trim, material: skinned(skin, { color: '#e4dccc' }) }, { pieces: f.doors, material: board(['#4c5c4c', '#5c3824', '#3c4c5c'][kind]!) }, { pieces: f.glass, material: paint(0.08, 0.2, { color: '#28343c', clearcoat: 1 }) }, { pieces: f.iron, material: paint(0.5, 0.6, { color: '#242220' }) }, { pieces: f.low, material: skinned(skin, { color: ['#84584c', '#7c6c60', '#5c7878'][kind]! }) }], 4); };
    return {
      a: house(0), b: house(1), c: house(2),
      trunk: new Prop(s, [{ pieces: tree.trunk, material: wood() }, { tint: true, pieces: tree.leaves, material: foliage('bush') }], 3),
      bloom: new Prop(s, [{ tint: true, pieces: tuft('bush'), material: foliage('bush') }], 60),
      petals: new Prop(s, [{ tint: true, pieces: tuft('bush'), material: petals }], 40),
      pot: new Prop(s, [{ tint: true, pieces: [pour([[0, 0], [0.24, 0], [0.34, 0.42], [0.38, 0.42], [0.39, 0.52], [0.33, 0.52], [0.31, 0.44], [0, 0.44]])], material: paint(0.85) }], 12),
      lamp: new Prop(s, [{ pieces: [turned([[0, 0], [0.2, 0], [0.2, 0.1], [0.12, 0.2], [0.08, 0.6], [0.05, 0.7], [0.04, 3], [0, 3]], {}, 20), ...[-1, 1].map((k) => cable([[0, 2.75, 0], [k * 0.3, 2.95, 0], [k * 0.36, 2.8, 0]], 0.018))], material: paint(0.45, 0.6, { color: '#24282a' }) }, { pieces: [-1, 1].map((k) => turned([[0, 2.5], [0.08, 2.52], [0.12, 2.76], [0, 2.78]], { at: [k * 0.36, 0, 0] }, 12)), material: paint(0.2, 0, { color: '#f0e8d4' }) }], 3),
    };
  }
  private beach(board: (color: string) => MeshPhysicalMaterial) {
    const s = this.scene;
    this.ground([lying(90, 40, [16, 7])], skinned(sand(), { color: '#e4cca0' }), FLOOR);
    s.children.at(-1)!.position.z = 4;
    const wet = this.ground([lying(90, 3, [16, 1])], skinned(sand(), { color: '#a88c64', transparent: true, opacity: 0.8 }), FLOOR + 0.012);
    wet.position.z = -14.6;
    const skin = ripples();
    const water = this.ground([lying(160, 90, [22, 14])], skinned(skin, { color: '#3c949c', clearcoat: 0.8, clearcoatRoughness: 0.15 }), FLOOR + 0.006);
    water.position.z = -60;
    for (const map of [skin.map, skin.normalMap, skin.roughnessMap]) if (map) this.sea.push(map);
    const palm = palmTree();
    const hull = sculpt('taqueria-panga', (x, y, z) => { const wide = 0.62 * Math.sqrt(Math.max(0.02, 1 - Math.max(0, -z / 2.5) ** 2.2)); const keel = 0.1 + Math.max(0, -z - 1.2) * 0.4; const outer = Math.max(Math.abs(x) - wide * (0.7 + y * 0.45), keel * 0.6 - y, y - 0.72 - Math.max(0, -z) * 0.12, Math.abs(z) - 2.45); return Math.max(outer * 0.8, -Math.max(Math.abs(x) - wide * (0.7 + y * 0.45) + 0.07, 0.28 - y, Math.abs(z) - 2.3)); }, [-0.85, -0.05, -2.6], [0.85, 1.15, 2.6], 0.055).clone();
    return {
      palm: new Prop(s, [{ pieces: palm.trunk, material: wood() }, { tint: true, pieces: palm.leaves, material: foliage('palm') }], 8),
      foam: new Prop(s, [{ shadow: false, pieces: [cut([...Array.from({ length: 60 }, (_, i) => [(i / 59 - 0.5) * 60, Math.sin(i * 0.9) * 0.16 + Math.sin(i * 0.37) * 0.3] as const), ...Array.from({ length: 60 }, (_, i) => [((59 - i) / 59 - 0.5) * 60, Math.sin((59 - i) * 0.9) * 0.16 + Math.sin((59 - i) * 0.37) * 0.3 - 0.16 - Math.abs(Math.sin(i * 1.7)) * 0.26] as const)], 0.02, 0.002, { turn: [-HALF, 0, 0] })], material: paint(0.8, 0, { color: '#f4f8f4', transparent: true, opacity: 0.8 }) }], 5),
      palapa: new Prop(s, [
        { pieces: [cable([[0, 0, 0], [0.03, 1.2, 0], [0, 2.5, 0.02]], 0.07), ...Array.from({ length: 8 }, (_, i) => cable([[0, 2.5, 0], [Math.cos(i * 0.785) * 1.45, 1.92, Math.sin(i * 0.785) * 1.45]], 0.025))], material: board('#a08464') },
        { pieces: [0, 1, 2].flatMap((k) => Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * TAU + k * 0.07; const [r0, r1] = [k * 0.42 + 0.02, k * 0.42 + 0.86 + noise(i * 1.7, k * 3, 5) * 0.12]; return cut([[-0.03 - r0 * 0.05, 0], [-0.09 - k * 0.03, r1 - r0], [0.09 + k * 0.03, r1 - r0], [0.03 + r0 * 0.05, 0]], 0.02, 0.004, { color: noise(i * 2.1, k, 7) > 0.5 ? '#c8b080' : '#a88c5c' }).rotateX(HALF + 0.44).translate(0, 2.66 - k * 0.19, r0).rotateY(a); })), material: paint(0.95) },
      ], 5),
      lounge: new Prop(s, [{ pieces: [...Array.from({ length: 11 }, (_, i) => slab(0.62, 0.025, 0.09, 0.008, { at: [0, 0.34, 0.75 - i * 0.12] })), ...Array.from({ length: 7 }, (_, i) => slab(0.62, 0.025, 0.09, 0.008, { at: [0, 0.38 + i * 0.075, -0.6 - i * 0.085], turn: [-0.85, 0, 0] })), ...[-1, 1].flatMap((k) => [slab(0.05, 0.05, 1.5, 0.01, { at: [k * 0.28, 0.31, 0.1] }), ...[0.7, -0.5].map((z) => slab(0.05, 0.32, 0.05, 0.01, { at: [k * 0.28, 0.16, z] }))])], material: board('#b88c5c') }, { tint: true, pieces: [slab(0.54, 0.025, 1.1, 0.01, { at: [0, 0.37, 0.24] })], material: paint(0.95) }], 8),
      boat: new Prop(s, [{ tint: true, pieces: [piece(hull)], material: paint(0.4, 0, { clearcoat: 0.5 }) }, { pieces: [-1.1, 0.2, 1.4].map((z) => slab(1.15, 0.05, 0.28, 0.01, { at: [0, 0.6, z] })), material: board('#a8825c') }, { pieces: [slab(0.3, 0.42, 0.34, 0.08, { at: [0, 0.98, 2.42], color: '#24282c' }), slab(0.12, 0.7, 0.14, 0.03, { at: [0, 0.5, 2.56], color: '#34383c' })], material: paint(0.35) }], 3),
      tuft: new Prop(s, [{ tint: true, shadow: false, pieces: tuft('grass'), material: foliage('grass') }], 60),
    };
  }
  private fair(board: (color: string) => MeshPhysicalMaterial) {
    const s = this.scene;
    this.ground([lying(80, 80, [11, 11])], skinned(asphalt(), { color: '#8c8c94' }), FLOOR, 0.42);
    const canvas = () => paint(0.9, 0, { side: 2, emissive: '#ffb060', emissiveIntensity: 0.06 });
    const [red, cream] = ['#8c2420', '#dcd0b8'];
    const gable = (n: number, r0: number, r1: number, y0: number, y1: number, hang: number) => Array.from({ length: n }, (_, i) => cut([[-Math.tan(Math.PI / n) * r1, 0], [-Math.tan(Math.PI / n) * r0, Math.hypot(r1 - r0, y1 - y0)], [Math.tan(Math.PI / n) * r0, Math.hypot(r1 - r0, y1 - y0)], [Math.tan(Math.PI / n) * r1, 0]], 0.02, 0.002, { color: i % 2 ? red : cream }).rotateX(-Math.atan2(r1 - r0, y1 - y0)).translate(0, y0, r1).rotateY((i / n) * TAU)).concat(Array.from({ length: n * 2 }, (_, i) => cut([[-0.5, 0], [0.5, 0], ...Array.from({ length: 7 }, (__, k) => [Math.cos((k / 6) * Math.PI) * 0.5, -hang * 0.5 - Math.sin((k / 6) * Math.PI) * hang * 0.5] as const)], 0.015, 0.002, { scale: [(Math.tan(Math.PI / n) * r1 * 1.02), 1, 1], color: i % 2 ? red : cream }).translate(0, y0, r1).rotateY(((i + 0.5) / (n * 2)) * TAU)));
    const mount = horse();
    return {
      // Puesto de feria con lona a rayas y estantes iluminados.
      booth: new Prop(s, [
        { pieces: [slab(3, 0.95, 0.7, 0.02, { at: [0, 0.48, 0.6] }), slab(3, 2.4, 0.06, 0.01, { at: [0, 1.2, -0.9] }), ...[-1, 1].flatMap((k) => [slab(0.08, 2.5, 0.08, 0.01, { at: [k * 1.46, 1.25, 0.9] }), slab(0.05, 2.4, 1.7, 0.01, { at: [k * 1.48, 1.2, -0.05] })]), ...[1.25, 1.75].map((y) => slab(2.8, 0.04, 0.35, 0.01, { at: [0, y, -0.68] }))], material: board('#7c4c30') },
        { pieces: Array.from({ length: 12 }, (_, i) => cut([[-1.1, 0.02], [1.5, -0.42], [1.51, -0.68], [1.49, -0.44], [-1.1, -0.01]], 0.26, 0.001, { at: [(i - 5.5) * 0.262, 2.75, 0], turn: [0, -HALF, 0], color: i % 2 ? red : cream })), material: canvas() },
        { pieces: Array.from({ length: 22 }, (_, i) => orb(0.11, { at: [((i % 11) - 5) * 0.25, (i < 11 ? 1.27 : 1.77) + 0.11, -0.68], scale: [1, 1.2, 1], color: ['#a83c2c', '#d0a040', '#3c6c6c', '#c8bca0'][(i * 7) % 4]! }, 14)), material: paint(0.4, 0, { clearcoat: 0.6 }) },
        { shadow: false, pieces: [slab(2.7, 0.03, 0.05, 0.01, { at: [0, 2.32, -0.4], color: '#ffd8a0' })], material: bright(1) },
      ], 5),
      carousel: new Prop(s, [
        { pieces: gable(16, 0.25, 3.2, 3.1, 4.2, 0.4), material: canvas() },
        { pieces: [rod(3.1, 3.2, 0.3, { at: [0, 0.16, 0], color: '#6c2c20' }, 48), rod(0.7, 0.7, 2.9, { at: [0, 1.7, 0], color: '#c8b88c' }, 24), ...Array.from({ length: 12 }, (_, i) => slab(0.3, 1.3, 0.02, 0.01, { color: '#9cb4bc' }).translate(0, 1.9, 0.71).rotateY((i / 12) * TAU)), ring(3.18, 0.05, { at: [0, 3.1, 0], turn: [HALF, 0, 0], color: '#b8904c' }), ring(3.14, 0.04, { at: [0, 0.3, 0], turn: [HALF, 0, 0], color: '#b8904c' }), orb(0.18, { at: [0, 4.3, 0], color: '#b8904c' }, 20)], material: paint(0.35, 0.25, { clearcoat: 0.6 }) },
      ]),
      horse: new Prop(s, [{ tint: true, pieces: [piece(mount)], material: paint(0.3, 0, { clearcoat: 1 }) }, { pieces: [rod(0.022, 0.022, 2.8, { at: [0, 0.5, 0], color: '#c8a050' }, 10), slab(0.3, 0.05, 0.3, 0.02, { at: [0, 0.165, 0.02], color: '#7c2420' }), ring(0.075, 0.014, { at: [0, 0.34, -0.55], turn: [0.6, 0, 0], color: '#c8a050' }), ...Array.from({ length: 6 }, (_, i) => stone(0.045, 0.2, i, 1, { at: [0, 0.2 + i * 0.05, -0.2 - i * 0.034], scale: [0.5, 1.2, 1.2], color: '#2c1c14' }))], material: paint(0.4) }], 12),
      post: new Prop(s, [{ pieces: [rod(0.05, 0.07, 4.6, { at: [0, 2.3, 0] }, 14)], material: paint(0.5, 0.5, { color: '#34302c' }) }], 6),
      wheel: new Prop(s, [{ pieces: [...[-0.3, 0.3].flatMap((z) => [ring(4.6, 0.05, { at: [0, 0, z] }), ring(3.9, 0.03, { at: [0, 0, z] }), ...Array.from({ length: 16 }, (_, i) => cable([[0, 0, z], [Math.cos((i / 16) * TAU) * 4.6, Math.sin((i / 16) * TAU) * 4.6, z]], 0.025))]), rod(0.25, 0.25, 0.9, { turn: [HALF, 0, 0] }, 20)], material: paint(0.4, 0.4, { color: '#b8b4ac' }) }]),
      gondola: new Prop(s, [{ tint: true, pieces: [slab(0.9, 0.42, 0.56, 0.08, { at: [0, -0.62, 0] }), ...[-1, 1].map((k) => rod(0.02, 0.02, 0.6, { at: [k * 0.4, -0.24, 0] }, 8)), slab(1, 0.05, 0.64, 0.03, { at: [0, 0.04, 0] })], material: paint(0.4, 0, { clearcoat: 0.6 }) }], 16),
    };
  }

  /** El sitio: barrio, playa o feria. */
  backdrop(time: number, colors: readonly [string, string], hung = true) {
    const { bits, where } = this;
    this.heaven.update(time);
    if (hung) for (const [k, z, y] of [[0, -5.6, 4.5], [1, -8.4, 5]] as const) for (let i = -7; i <= 7; i++) {
      const [x, sag] = [i * 1.26 + k * 0.5, ((((i + 70) % 5) - 2) / 2.5) ** 2 * 0.3];
      bits.picado.put(x, y + sag - 0.3, z, { rx: Math.sin(time * 1.3 + i * 0.7 + k) * 0.13, ry: Math.sin(time * 0.8 + i) * 0.05, rz: ((((i + 70) % 5) - 2) / 5) * 0.2, color: [colors[0], '#d8ccb0', colors[1], '#8c3c44', '#3c6c6c'][(i + 70 + k * 2) % 5]! });
      if ((i + 70) % 5 === 2) bits.cord.put(x, y - 0.3, z, { sx: 3.15, sy: 0.32 });
    }
    if (where === 0) {
      const p = this.place as ReturnType<Stand['street']>;
      const z = -12.6;
      p.b.put(0.4, FLOOR, z, { s: M, color: '#dcc08c' });
      p.a.put(-8.3, FLOOR, z, { s: M, color: '#c48c70' });
      p.c.put(8.7, FLOOR, z, { s: M, color: '#b8c4b0' });
      p.a.put(-16.3, FLOOR, z, { s: M, color: '#a4b4b8' });
      p.a.put(16.4, FLOOR, z, { s: M, color: '#d4bca0' });
      p.trunk.put(-12.4, FLOOR, -11.5, { s: 1.1, color: '#d8e8a8' });
      p.trunk.put(12.8, FLOOR, -11.4, { s: 1.1, ry: 2, color: '#d8e8a8' });
      for (let i = 0; i < 26; i++) (i % 4 ? p.petals : p.bloom).put(-5 + Math.sin(i * 2.4) * 0.9 + i * 0.07, FLOOR + 3.4 + ((i * 7) % 13) * 0.24, z + 0.35 + ((i * 3) % 5) * 0.1, { s: 0.42, ry: i, color: i % 4 ? '#ffffff' : '#c0d08c' });
      for (const [x, k] of [[-10.6, 1], [-6.6, 0], [-2.1, 1], [2.6, 0], [5.1, 1], [12, 0]] as const) { p.pot.put(x, FLOOR, z + 1, { s: 1.5, color: k ? '#a8603c' : '#3c5c7c' }); for (let i = 0; i < 4; i++) p.bloom.put(x + Math.sin(i * 1.6) * 0.2, FLOOR + 1.05, z + 1 + Math.cos(i * 1.6) * 0.2, { s: 0.42, ry: i * 1.3 + x, color: i % 2 ? '#7c9c4c' : k ? '#b84c3c' : '#8ca858' }); }
      for (const x of [-5.6, 6.4]) p.lamp.put(x, FLOOR, -6.5, { s: M });
    } else if (where === 1) {
      const p = this.place as ReturnType<Stand['beach']>;
      for (const map of this.sea) map.offset.set(time * 0.006, -time * 0.018);
      for (let i = 0; i < 4; i++) { const t = (time * 0.12 + i * 0.25) % 1; p.foam.put(Math.sin(i * 3) * 4, FLOOR + 0.03, -21 + t * 7.2 + Math.sin(t * 9) * 0.2, { sz: 1.4 - t * 0.7, sy: 1 }); }
      for (const [x, z, ry, k] of [[-8, -8.4, 0.4, 0.72], [8.2, -7.8, 2.6, 0.7], [11, -11, 1, 0.8], [-13, -11, 3, 0.8]] as const) p.palm.put(x, FLOOR, z, { ry, s: k, rz: Math.sin(time * 0.5 + x) * 0.01, color: '#b8c884' });
      for (const [x, z] of [[-4.6, -11.4], [1.2, -12.2], [6.4, -11.2]] as const) { p.palapa.put(x, FLOOR, z, { s: 1.35, ry: x }); for (const k of [-1, 1]) p.lounge.put(x + k * 1.15, FLOOR, z + 0.4, { s: M * 0.8, ry: Math.PI + k * 0.1, color: k > 0 ? '#c0644c' : '#e0d8c4' }); }
      const drift = Math.sin(time * 0.1) * 5;
      p.boat.put(drift + 3, FLOOR + 0.02 + Math.sin(time * 1.1) * 0.05, -22, { s: 1.2, ry: 1.2, rz: Math.sin(time * 0.9) * 0.03, color: '#e4e0d4' });
      p.boat.put(-9.4, FLOOR + 0.02, -15.4, { s: 1.2, ry: 0.5, rz: 0.12, color: '#3c7c94' });
      for (let i = 0; i < 26; i++) { const x = ((i * 47) % 260) / 10 - 13; if (Math.abs(x) > 6.5) p.tuft.put(x, FLOOR, -5 - ((i * 13) % 60) / 10, { s: 0.7, ry: i, color: '#b4b478' }); }
    } else {
      const p = this.place as ReturnType<Stand['fair']>;
      const [cx, cz] = [4.8, -14.6];
      p.carousel.put(cx, FLOOR, cz, { s: 1.35, ry: time * 0.25 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + time * 0.25; p.horse.put(cx + Math.sin(a) * 3.3, FLOOR + 1.75 + Math.sin(time * 1.6 + i * 2.1) * 0.28, cz + Math.cos(a) * 3.3, { s: 1.5, ry: a - HALF, color: ['#dcd4c4', '#5c3c2c', '#a89c8c'][i % 3]! }); }
      for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU + time * 0.25; bits.bulb.put(cx + Math.sin(a) * 4.42, FLOOR + 4.1, cz + Math.cos(a) * 4.42, { s: 0.9, color: Math.floor(time * 3 + i) % 3 ? '#ffd090' : '#fff0d0' }); }
      for (const [x, z, ry] of [[-8.2, -10.6, 0.5], [-2.6, -13, 0.12], [11.8, -10.4, -0.5]] as const) p.booth.put(x, FLOOR, z, { s: M, ry });
      p.wheel.put(-9, FLOOR + 9.6, -24, { s: 2, rz: time * 0.08 });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + time * 0.08; p.gondola.put(-9 + Math.cos(a) * 9.2, FLOOR + 9.6 + Math.sin(a) * 9.2, -24, { s: 1.7, color: ['#8c2c24', '#c8983c', '#2c6464'][i % 3]! }); }
      for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + time * 0.08; bits.bulb.put(-9 + Math.cos(a) * 9.2, FLOOR + 9.6 + Math.sin(a) * 9.2, -23.2, { s: 1.5, color: '#ffc47c' }); }
      for (const [x, z] of [[-6.9, -7.4], [0, -7.8], [6.9, -7.4]] as const) p.post.put(x, FLOOR, z, { s: M * 0.86 });
      // Guirnaldas de bombillas de poste a poste.
      for (const [x0, y0] of [[-3.45, 4.7], [3.45, 4.7], [-10.4, 4.7], [10.4, 4.7]] as const) { bits.cord.put(x0, y0 - 0.9, -7.6, { sx: 3.45, sy: 0.9 }); for (let i = 1; i < 9; i++) { const t = i / 4.5 - 1; bits.bulb.put(x0 + t * 3.45, y0 - 1.02 + t * t * 0.9, -7.6, { s: 1.15, color: '#ffd49c' }); } }
    }
  }
  begin() { for (const prop of this.all) prop.begin(); }
  flush() { for (const prop of this.all) prop.flush(); }
}
