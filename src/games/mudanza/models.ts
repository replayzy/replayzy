import { MeshPhysicalMaterial } from 'three';
import { clamp } from '@/game-kit/math';
import { bright, model } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cut, dome, fbm, join, Mirror, noise, piece, print, Prop, rod, slab, studio, StudioWorld, surface, tone, } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone, Triple } from '@/game-kit/studio';
import { broadTree, foliage, tuft, wood } from '@/game-kit/studio/nature';
import { LOADS, paint, pile, skinned, sofa, timber } from './goods';
import type { Room } from './rooms';

const HALF = Math.PI / 2;
const gray = (k: number): Tone => [k, k, k];
const day = (sky: string, above: string, below: string, sun: string, power = 3.1): Mood => ({ sky, above, below, sun, ambient: 1.25, power });
export const MOODS: readonly Mood[] = [day('#a8b4bc', '#dce4ec', '#84786c', '#fff0d8'), day('#a4b498', '#dce8ec', '#7c7c5c', '#fff0d4'), day('#b09c78', '#e4dccc', '#8c7050', '#ffe0b4', 3.3), day('#b4b0a0', '#e0e8ec', '#98886c', '#fff0dc'), day('#9ca0a4', '#dce0e8', '#787878', '#f8f0e4', 2.8), day('#a0a088', '#ece4d8', '#8c7c5c', '#ffe8c4', 3.2)];
export const LOOK: Look = { exposure: 0.76, bloom: 0.12, threshold: 1, vignette: 0.32, grain: 0.028, contrast: 1.12, saturation: 1 };
type Outside = 'calle' | 'jardin' | 'tierra' | 'plaza' | 'grava';
interface Home { floor: () => Surface; tint: readonly [string, string]; gloss: number; wall: string; out: string; brick: boolean; trim: string; outside: Outside; leaf: string; sofa: string; decor: readonly number[] }
const TAU = Math.PI * 2;
/** Tarima: cuatro tablas por casilla, con las testas al tresbolillo. */
const planks = () => surface('mudanza-tarima', {
  size: 1024, depth: 1.5,
  height: (u, v) => { const n = 8; const row = Math.floor(v * n); const y = (v * n) % 1; const x = (u + noise(row, 3, 7) * 0.9) % 1; const edge = Math.min(Math.min(y, 1 - y) * 14, Math.min(x, 1 - x) * 110); return clamp(edge, 0, 1) * 0.8 + fbm(u * 6, v * 90, 3) * 0.12; },
  color: (u, v, h) => { const row = Math.floor(v * 8); const x = u + noise(row, 3, 7) * 0.9; const id = noise(row * 3.3, Math.floor(x) * 5.1, 9); const grain = fbm(u * 5 + row * 7, v * 110, 4); const t = clamp(grain * 0.75 + id * 0.45, 0, 1); const c = blendTone(tone('#8c7c70'), tone('#f8f0e8'), t); const k = 0.36 + h * 0.72; return [c[0] * k, c[1] * k, c[2] * k]; },
  rough: (_, __, h) => 0.34 + (1 - h) * 0.4,
});
const tiled = (name: string, n: number, draw: (a: number, b: number, i: number, j: number) => Tone, rough = 0.4) => () => surface(name, {
  size: 512, depth: 1.6,
  height: (u, v) => { const [a, b] = [(u * n) % 1, (v * n) % 1]; return clamp(Math.min(a, 1 - a, b, 1 - b) * (120 / n), 0, 1) * 0.75 + fbm(u * 8, v * 8, 3, { period: 8 }) * 0.15; },
  color: (u, v, h) => { const c = draw((u * n) % 1, (v * n) % 1, Math.floor(u * n), Math.floor(v * n)); const k = (0.5 + h * 0.6) * (0.9 + fbm(u * 5, v * 5, 4, { period: 5 }) * 0.2); return [c[0] * k, c[1] * k, c[2] * k]; },
  rough: (_, __, h) => rough + (1 - h) * 0.4,
});
/** Baldosa hidráulica: el dibujo se completa cada cuatro piezas. */
const hydraulic = tiled('mudanza-hidraulica', 4, (a, b, i, j) => {
  const [x, y] = [i % 2 ? 1 - a : a, j % 2 ? 1 - b : b];
  const [cream, rust, slate] = [tone('#e4d8bc'), tone('#a85c3c'), tone('#54686c')];
  const r = Math.hypot(x, y);
  const petal = 0.52 + 0.22 * Math.cos(Math.atan2(y, x) * 4);
  if (r < petal * 0.42) return rust;
  if (r < petal) return cream;
  if (Math.hypot(1 - x, 1 - y) < 0.36) return Math.hypot(1 - x, 1 - y) < 0.18 ? cream : slate;
  return Math.abs(r - 0.86) < 0.05 ? slate : cream;
}, 0.5);
const terracotta = tiled('mudanza-barro', 2, (a, b, i, j) => { const t = noise(i * 3.7, j * 5.3, 4); const c = blendTone(tone('#c08060'), tone('#e8b490'), t * 0.7 + fbm(a * 3 + i, b * 3 + j, 3) * 0.5); return c; }, 0.52);
const checker = tiled('mudanza-marmol', 2, (a, b, i, j) => { const w = fbm(a * 3 + i * 7, b * 3 + j * 5, 5); const line = Math.min(1, Math.abs(Math.sin((a + b) * 3 + w * 9)) * 2.4 + 0.2); return (i + j) % 2 ? blendTone(tone('#a8a098'), tone('#f4f0e8'), line) : blendTone(tone('#7c746c'), tone('#38342f'), line); }, 0.14);
const stoneware = tiled('mudanza-gres', 2, () => gray(1), 0.3);
const concrete = () => surface('mudanza-microcemento', { size: 512, depth: 0.7, height: (u, v) => fbm(u * 6, v * 6, 5, { period: 6 }), color: (u, v, h) => gray(0.84 + (h - 0.5) * 0.14 + (fbm(u * 2, v * 2, 3, { period: 2 }) - 0.5) * 0.08), rough: (_, __, h) => 0.3 + h * 0.06 });
export const HOMES: readonly Home[] = [
  { floor: planks, tint: ['#d8a878', '#cc9c6c'], gloss: 0.12, wall: '#e0d8c8', out: '#a08c78', brick: true, trim: '#ece8e0', outside: 'calle', leaf: '#ffffff', sofa: '#4c6474', decor: [0, 1, 2, 3] },
  { floor: terracotta, tint: ['#ffffff', '#f0ece8'], gloss: 0.08, wall: '#dccca8', out: '#d8ccb4', brick: false, trim: '#7c5c3c', outside: 'jardin', leaf: '#e8ffd8', sofa: '#a85c3c', decor: [0, 3, 1, 2] },
  { floor: hydraulic, tint: ['#ffffff', '#f0ece8'], gloss: 0.06, wall: '#b0b89c', out: '#94785c', brick: true, trim: '#6c4c34', outside: 'tierra', leaf: '#d8d8a8', sofa: '#6c7050', decor: [2, 0, 3, 2] },
  { floor: stoneware, tint: ['#b0a898', '#a49c8c'], gloss: 0.22, wall: '#c4b49c', out: '#dcd4c4', brick: false, trim: '#3c342c', outside: 'plaza', leaf: '#ffffff', sofa: '#2c5c5c', decor: [2, 0, 2, 3] },
  { floor: concrete, tint: ['#b4b4b0', '#a8a8a6'], gloss: 0.24, wall: '#e4e2dc', out: '#8c8c8a', brick: false, trim: '#d0cec8', outside: 'plaza', leaf: '#e0ecd8', sofa: '#383c44', decor: [2, 2, 3, 2] },
  { floor: checker, tint: ['#dcd8d4', '#ccc8c4'], gloss: 0.26, wall: '#7c8c8c', out: '#d0c0a0', brick: false, trim: '#c09c54', outside: 'grava', leaf: '#d8ecc8', sofa: '#7c2430', decor: [2, 0, 2, 0] },
];
const plaster = () => surface('mudanza-yeso', { size: 512, depth: 1, height: (u, v) => fbm(u * 40, v * 40, 3, { period: 40 }), color: (u, v, h) => gray(0.93 + (h - 0.5) * 0.06 + (fbm(u * 2, v * 2, 3, { period: 2 }) - 0.5) * 0.05), rough: () => 0.88 });
const bricks = () => surface('mudanza-ladrillo', {
  size: 512, depth: 5,
  height: (u, v) => { const row = Math.floor(v * 12); const [a, b] = [(u * 4 + (row % 2) / 2) % 1, (v * 12) % 1]; return clamp(Math.min(Math.min(a, 1 - a) * 18, Math.min(b, 1 - b) * 7), 0, 1) * 0.7 + fbm(u * 30, v * 30, 3, { period: 30 }) * 0.3; },
  color: (u, v, h) => { const row = Math.floor(v * 12); const id = noise(Math.floor(u * 4 + (row % 2) / 2) % 4 * 3.1, row * 2.7, 6); return h < 0.42 ? tone('#d0c8bc') : blendTone(tone('#b88470'), tone('#ffdcc8'), id * 0.8 + h * 0.2); }, rough: () => 0.92,
});
const GROUND: Record<Outside, { make: () => Surface; color: string }> = {
  calle: { color: '#a8a49c', make: tiled('mudanza-acera', 4, () => gray(0.92), 0.85) },
  jardin: { color: '#7c8c50', make: () => surface('mudanza-cesped', { size: 512, depth: 7, height: (u, v) => fbm(u * 60, v * 60, 3, { period: 60 }) * 0.7 + fbm(u * 5, v * 5, 3, { period: 5 }) * 0.3, color: (u, v, h) => blendTone(tone('#8c8c64'), tone('#f4ffd0'), clamp(h * 0.9 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.6, 0, 1)), rough: () => 1 }) },
  tierra: { color: '#b8946c', make: () => surface('mudanza-tierra', { size: 512, depth: 5, height: (u, v) => fbm(u * 20, v * 20, 5, { period: 20 }), color: (u, v, h) => gray(0.7 + (h - 0.5) * 0.6 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.3), rough: () => 1 }) },
  plaza: { color: '#b4aca0', make: tiled('mudanza-plaza', 1, () => gray(0.94), 0.7) },
  grava: { color: '#c8b490', make: () => surface('mudanza-grava', { size: 512, depth: 9, height: (u, v) => noise(u * 70, v * 70, 2, 70) * 0.7 + noise(u * 150, v * 150, 5, 150) * 0.3, color: (u, v, h) => gray(0.62 + h * 0.42 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.2), rough: () => 1 }) },
};
/** Láminas enmarcadas: un par de grabados de botánica y una marina. */
const etching = () => print('mudanza-lamina', 512, 256, (ctx) => {
  for (const [i, bg] of ['#e8e0cc', '#c8d0cc'].entries()) {
    ctx.save(); ctx.translate(i * 256, 0); ctx.fillStyle = '#f0ece0'; ctx.fillRect(0, 0, 256, 256); ctx.fillStyle = bg; ctx.fillRect(30, 30, 196, 196); ctx.lineCap = 'round';
    if (i === 0) { ctx.strokeStyle = '#3c5434'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(128, 214); ctx.quadraticCurveTo(116, 140, 134, 54); ctx.stroke(); for (let k = 0; k < 9; k++) { const s = k % 2 ? 1 : -1; const y = 190 - k * 15; ctx.fillStyle = k % 3 ? '#547048' : '#3c5434'; ctx.beginPath(); ctx.ellipse(126 + s * 28, y - 12, 27, 8.5, -s * 0.62, 0, TAU); ctx.fill(); } ctx.fillStyle = '#a84c34'; ctx.beginPath(); ctx.arc(134, 52, 11, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = '#5c7c88'; ctx.fillRect(30, 140, 196, 86); ctx.strokeStyle = 'rgb(230 236 232 / .7)'; ctx.lineWidth = 2; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo(40 + (k * 53) % 160, 150 + k * 5); ctx.lineTo(62 + (k * 53) % 160, 150 + k * 5); ctx.stroke(); } ctx.fillStyle = '#28343c'; ctx.beginPath(); ctx.moveTo(92, 146); ctx.lineTo(166, 146); ctx.lineTo(154, 160); ctx.lineTo(102, 160); ctx.fill(); ctx.fillStyle = '#ece4d0'; ctx.beginPath(); ctx.moveTo(126, 142); ctx.lineTo(126, 66); ctx.lineTo(168, 142); ctx.moveTo(120, 142); ctx.lineTo(120, 82); ctx.lineTo(94, 142); ctx.fill(); }
    ctx.restore();
  }
});
const face = (w: number, h: number, at: Triple, from: number, wide: number): Piece => { const g = block(w, h, 0.004); const [uv, spot] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let i = 0; i < uv.count; i++) uv.setXY(i, from + (spot.getX(i) / w + 0.5) * wide, spot.getY(i) / h + 0.5); return piece(g, { at }, true); };
/** Lo mojado: una sola lámina con el borde redondeado, no un cuadrado por casilla. */
function puddle(room: Room, id: string, alpha: boolean) {
  const k = 72;
  const { cols, rows, wet } = room;
  const inset = alpha ? 0.05 : 0.1;
  return print(`mudanza-charco-${id}-${alpha ? 'a' : 'c'}`, cols * k, rows * k, (ctx) => {
    ctx.fillStyle = alpha ? '#000000' : '#a4ccd8'; ctx.fillRect(0, 0, cols * k, rows * k);
    ctx.fillStyle = alpha ? 'rgb(205 205 205)' : '#3c84a8';
    wet.forEach((on, cell) => {
      if (!on) return;
      const [x, y] = [cell % cols, Math.floor(cell / cols)];
      const [l, r, t, b] = [wet[cell - 1], wet[cell + 1], wet[cell - cols], wet[cell + cols]].map((v) => (v ? 0 : inset)) as [number, number, number, number];
      const c = (a: number, d: number) => (a && d ? 0.26 * k : 0);
      ctx.beginPath(); ctx.roundRect((x + l) * k, (y + t) * k, (1 - l - r) * k, (1 - t - b) * k, [c(l, t), c(r, t), c(r, b), c(l, b)]); ctx.fill();
    });
  });
}
/** Furgón de reparto, con la caja, la cabina y su franja. Mira hacia +z. */
function truck(): { pieces: Piece[]; material: MeshPhysicalMaterial }[] {
  const side = (points: readonly (readonly [number, number])[], depth: number, bevel: number, x = 0, color = '#ffffff') => cut(points, depth, bevel, { turn: [0, -HALF, 0], at: [x, 0, 0], color });
  const cab = [[1.12, 0.42], [2.9, 0.42], [2.98, 0.62], [2.95, 1.06], [2.2, 1.24], [1.72, 2.02], [1.12, 2.08]] as const;
  return [
    { pieces: [slab(2.06, 2.05, 3.7, 0.04, { at: [0, 1.68, -0.85] }), side(cab, 1.86, 0.05)], material: paint(0.3, 0, { color: '#a8a69e', clearcoat: 0.6 }) },
    { pieces: [...[-1, 1].flatMap((k) => [slab(0.02, 0.42, 3.6, 0.004, { at: [k * 1.035, 1.18, -0.85], color: '#1c4c84' }), slab(0.02, 0.07, 3.6, 0.004, { at: [k * 1.035, 1.5, -0.85], color: '#d8a43c' }), ...[-1, 1].map((d) => slab(0.02, 0.07, 3.62, 0.01, { at: [k * 1.03, 1.68 + d * 1.0, -0.85], color: '#a4a4a0' }))]), slab(1.6, 0.36, 0.02, 0.004, { at: [0, 2.35, 1.0], color: '#1c4c84' })], material: paint(0.45) },
    { pieces: [slab(1.62, 0.02, 0.86, 0.01, { at: [0, 1.65, 1.985], turn: [1.02, 0, 0] }), ...[-1, 1].flatMap((k) => [side([[1.34, 1.24], [2.12, 1.24], [1.7, 1.9], [1.34, 1.94]], 0.02, 0.004, k * 0.985)])], material: paint(0.05, 0.3, { color: '#141c22', clearcoat: 1 }) },
    { pieces: [slab(1.9, 0.2, 3.9, 0.02, { at: [0, 0.5, -0.8], color: '#28282a' }), slab(1.94, 0.24, 0.16, 0.05, { at: [0, 0.48, 2.98], color: '#2c2c2e' }), slab(1.0, 0.2, 0.04, 0.01, { at: [0, 0.78, 2.99], color: '#18181a' }), ...[-1, 1].flatMap((k) => [...[2.05, -1.55].flatMap((z) => [rod(0.4, 0.4, 0.26, { at: [k * 0.86, 0.4, z], turn: [0, 0, HALF], color: '#1c1c1c' }, 36), rod(0.23, 0.2, 0.28, { at: [k * 0.865, 0.4, z], turn: [0, 0, k * HALF], color: '#b0b0ac' }, 24), rod(0.07, 0.07, 0.31, { at: [k * 0.865, 0.4, z], turn: [0, 0, HALF], color: '#6c6c6c' }, 12)]), slab(0.09, 0.32, 0.16, 0.03, { at: [k * 1.13, 1.42, 2.12], color: '#1c1c1e' }), cable([[k * 0.95, 1.3, 2.12], [k * 1.1, 1.3, 2.12]], 0.02, { color: '#1c1c1e' }), slab(0.02, 0.03, 0.17, 0.006, { at: [k * 0.985, 1.12, 1.5], color: '#1c1c1e' })])], material: paint(0.7) },
    { pieces: [-1, 1].flatMap((k) => [slab(0.34, 0.17, 0.08, 0.03, { at: [k * 0.72, 0.8, 2.95], color: '#e8ecec' }), slab(0.1, 0.16, 0.08, 0.02, { at: [k * 0.94, 0.8, 2.93], color: '#d8782c' }), slab(0.12, 0.3, 0.03, 0.01, { at: [k * 0.9, 0.85, -2.71], color: '#a81c1c' })]), material: paint(0.08, 0.2, { clearcoat: 1 }) },
  ];
}

const T = 0.21;
/** El piso en corte: tabiques finos, suelo de verdad y la calle alrededor. */
export class House extends StudioWorld {
  override readonly mirror = new Mirror();
  readonly bits;
  readonly items: Prop[];
  constructor(room: Room, zone: number, id: string) {
    super({ mood: MOODS[zone]!, near: 26, far: 70, sun: [-5.5, 12, 6.5], shadow: 11, detail: 2048 });
    this.look = LOOK;
    this.contact = { reach: 0.4, power: 0.9 };
    this.surroundings = studio(dome('#a8c0dc', '#dcd8cc', '#786c5c', 1), [[[-16, 24, 18], 12, 12, '#fff0d8', 6], [[20, 16, -8], 14, 5, '#dce8f4', 1.6]]);
    this.mirror.uniforms.wetness.value = 1;
    const s = this.scene;
    const { cols, rows, walls } = room;
    const home = HOMES[zone]!;
    const spot = (cell: number): [number, number] => [(cell % cols) - (cols - 1) / 2, Math.floor(cell / cols) - (rows - 1) / 2];
    const seed = Number(id);

    const outside = GROUND[home.outside];
    const ground = model(block(70, 0.2, 70, { at: [0, -0.28, 0], color: outside.color }), skinned(outside.make()));
    ground.castShadow = false;
    const skin = home.floor();
    const boards = this.mirror.polish(skinned(skin), home.gloss);
    const base = walls.flatMap((wall, cell) => { if (wall) return []; const [x, y] = spot(cell); return [block(1, 0.2, 1, { at: [x, -0.1, y], color: home.tint[((cell % cols) + Math.floor(cell / cols)) % 2]! })]; });
    const floor = model(join(base), boards);
    floor.castShadow = false;
    s.add(ground, floor);
    this.mirror.hidden.push(floor, ground);
    if (room.wet.some(Boolean)) {
      const film = this.mirror.polish(paint(0.05, 0, { map: puddle(room, id, false), alphaMap: puddle(room, id, true), alphaTest: 0.04, transparent: true, depthWrite: false, clearcoat: 1 }), 0.5);
      const sheet = block(cols, 0.004, rows, { at: [0, 0.006, 0] });
      const [uv, at] = [sheet.getAttribute('uv'), sheet.getAttribute('position')];
      for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / cols + 0.5, 0.5 - at.getZ(i) / rows);
      const water = model(sheet, film);
      water.castShadow = false;
      s.add(water);
      this.mirror.hidden.push(water);
    }

    // Tabiques: solo tienen grueso junto a una habitación; detrás ya es la calle.
    const [inner, outer, tops, trims, wood0, glass, frames]: Piece[][] = [[], [], [], [], [], [], []];
    const open = (col: number, row: number) => col >= 0 && row >= 0 && col < cols && row < rows && !walls[row * cols + col];
    const reach = new Set<number>();
    const queue = walls.flatMap((_, c) => (c < cols || c >= cols * (rows - 1) || c % cols === 0 || c % cols === cols - 1 ? [c] : []));
    for (const cell of queue) { if (reach.has(cell) || !walls[cell]) continue; reach.add(cell); const [c, r] = [cell % cols, Math.floor(cell / cols)]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (c + dx >= 0 && c + dx < cols && r + dy >= 0 && r + dy < rows) queue.push(cell + dx + dy * cols); }
    let decor = seed;
    walls.forEach((wall, cell) => {
      if (!wall) return;
      const [x, y] = spot(cell);
      const [c, r] = [cell % cols, Math.floor(cell / cols)];
      const [n, e, so, w] = [open(c, r - 1), open(c + 1, r), open(c, r + 1), open(c - 1, r)];
      const [ne, se, sw, nw] = [open(c + 1, r - 1), open(c + 1, r + 1), open(c - 1, r + 1), open(c - 1, r - 1)];
      if (![n, e, so, w, ne, se, sw, nw].some(Boolean)) return;
      const low = n || ((ne || nw) && !e && !w && !so);
      const h = low ? 0.3 : 1.06;
      const put = (list: Piece[], color: string, x0: number, x1: number, z0: number, z1: number, y0 = -0.2, y1 = h) => { if (x1 - x0 > 0.001 && z1 - z0 > 0.001) list.push(block(x1 - x0, y1 - y0, z1 - z0, { at: [x + (x0 + x1) / 2, (y0 + y1) / 2, y + (z0 + z1) / 2], color })); };
      const cap = (x0: number, x1: number, z0: number, z1: number) => put(tops!, '#46413b', x0, x1, z0, z1, h, h + 0.012);
      const full = (e && w) || (n && so) || !reach.has(cell);
      if (full) {
        put(inner!, home.wall, -0.5, 0.5, -0.5, 0.5);
        cap(-0.5, 0.5, -0.5, 0.5);
        if (!so && reach.has(cell + cols)) put(outer!, home.out, -0.5, 0.5, 0.5, 0.505);
        if (!e && reach.has(cell + 1)) put(outer!, home.out, 0.5, 0.505, -0.5, 0.5);
        if (!w && reach.has(cell - 1)) put(outer!, home.out, -0.505, -0.5, -0.5, 0.5);
      } else {
        const P = 0.05;
        const [a, b, d, f] = [n ? P : 0, so ? P : 0, w ? P : 0, e ? P : 0];
        if (e) { put(inner!, home.wall, 0.5 - P, 0.5, -0.5, 0.5); put(outer!, home.out, 0.5 - T, 0.5 - P, -0.5 + a, 0.5 - b); cap(0.5 - T, 0.5, -0.5, 0.5); }
        if (w) { put(inner!, home.wall, -0.5, -0.5 + P, -0.5, 0.5); put(outer!, home.out, -0.5 + P, -0.5 + T, -0.5 + a, 0.5 - b); cap(-0.5, -0.5 + T, -0.5, 0.5); }
        if (so) { put(inner!, home.wall, -0.5, 0.5, 0.5 - P, 0.5); put(outer!, home.out, -0.5 + d, 0.5 - f, 0.5 - T, 0.5 - P); cap(-0.5, 0.5, 0.5 - T, 0.5); }
        if (n) { put(inner!, home.wall, -0.5, 0.5, -0.5, -0.5 + P); put(outer!, home.out, -0.5 + d, 0.5 - f, -0.5 + P, -0.5 + T); cap(-0.5, 0.5, -0.5, -0.5 + T); }
        for (const [on, px, pz] of [[ne && !n && !e, 1, -1], [se && !so && !e, 1, 1], [sw && !so && !w, -1, 1], [nw && !n && !w, -1, -1]] as const) if (on) { const [x0, x1] = px > 0 ? [0.5 - T, 0.5] : [-0.5, -0.5 + T]; const [z0, z1] = pz > 0 ? [0.5 - T, 0.5] : [-0.5, -0.5 + T]; put(outer!, home.out, x0, x1, z0, z1); cap(x0, x1, z0, z1); }
      }
      // Zócalo en cada cara que da a una habitación.
      for (const [i, on] of [so, e, n, w].entries()) if (on) trims!.push(slab(1.004, 0.085, 0.022, 0.006, { color: home.trim }).translate(0, 0.043, 0.51).rotateY(i * HALF).translate(x, 0, y));
      if (!so || low || room.doors.includes(cell + cols)) return;
      const z = y + 0.5;
      const kind = home.decor[decor++ % home.decor.length]!;
      const bar = (list: Piece[], bw: number, bh: number, bd: number, at: Triple, color: string) => list.push(slab(bw, bh, bd, 0.008, { at: [x + at[0], at[1], z + at[2]], color }));
      if (kind === 0) {
        const c0 = zone === 0 || zone === 4 ? '#e8e4dc' : home.trim;
        glass!.push(block(0.62, 0.5, 0.01, { at: [x, 0.68, z + 0.004] }));
        for (const k of [-1, 1]) { bar(wood0!, 0.05, 0.6, 0.05, [k * 0.33, 0.68, 0.012], c0); bar(wood0!, 0.7, 0.05, 0.05, [0, 0.68 + k * 0.275, 0.012], c0); }
        bar(wood0!, 0.03, 0.5, 0.04, [0, 0.68, 0.01], c0); bar(wood0!, 0.78, 0.03, 0.1, [0, 0.385, 0.03], c0);
      } else if (kind === 1) {
        for (let i = 0; i < 8; i++) bar(wood0!, 0.056, 0.42, 0.055, [(i - 3.5) * 0.07, 0.36, 0.05], '#e4e0d8');
        bar(wood0!, 0.62, 0.03, 0.12, [0, 0.66, 0.05], '#b08c64');
      } else if (kind === 2) {
        const pick = (cell * 7 + seed) % 2;
        frames!.push(face(0.42, 0.42, [x, 0.7, z + 0.03], pick / 2, 0.5));
        for (const k of [-1, 1]) { bar(wood0!, 0.03, 0.48, 0.035, [k * 0.225, 0.7, 0.016], zone > 4 ? '#b89044' : '#38302a'); bar(wood0!, 0.48, 0.03, 0.035, [0, 0.7 + k * 0.225, 0.016], zone > 4 ? '#b89044' : '#38302a'); }
      } else { bar(wood0!, 0.07, 0.07, 0.012, [0.3, 0.62, 0.004], '#ece8e0'); bar(wood0!, 0.03, 0.045, 0.014, [0.3, 0.62, 0.008], '#d8d4cc'); bar(wood0!, 0.07, 0.07, 0.012, [-0.28, 0.2, 0.004], '#ece8e0'); }
    });
    const solid = (list: Piece[], material: MeshPhysicalMaterial) => { if (list.length) s.add(model(join(list), material)); };
    solid(inner!, skinned(plaster()));
    solid(outer!, skinned(home.brick ? bricks() : plaster()));
    solid(tops!, paint(0.85));
    solid(trims!, paint(0.45, zone === 5 ? 0.6 : 0));
    solid(wood0!, paint(0.4, 0, { clearcoat: 0.2 }));
    solid(glass!, paint(0.05, 0.1, { color: '#94b0c4', emissive: '#c8dcec', emissiveIntensity: 0.35, clearcoat: 1 }));
    solid(frames!, paint(0.5, 0, { map: etching(), clearcoat: 0.6 }));

    this.items = LOADS[zone]!.map((make) => new Prop(s, make(), 8));
    const tree = broadTree();
    const edge = (w: number, d: number, t: number): Piece[] => [-1, 1].flatMap((k) => [block(w, 0.004, t, { at: [0, 0, (k * (d - t)) / 2] }), block(t, 0.004, d - t * 2, { at: [(k * (w - t)) / 2, 0, 0] })]);
    const tape = () => paint(0.7);
    this.bits = {
      // Cinta de carrocero azul: así se marca en el suelo dónde va cada cosa.
      goal: new Prop(s, [{ tint: true, shadow: false, pieces: [...edge(0.86, 0.86, 0.07), slab(0.62, 0.005, 0.07, 0.001, { turn: [0, 0.785, 0] }), slab(0.62, 0.006, 0.07, 0.001, { turn: [0, -0.785, 0] })], material: tape() }], 12),
      rug: new Prop(s, [{ tint: true, shadow: false, pieces: [...edge(1.88, 0.88, 0.07), slab(1.76, 0.005, 0.07, 0.001, { turn: [0, 0.39, 0] }), slab(1.76, 0.006, 0.07, 0.001, { turn: [0, -0.39, 0] })], material: tape() }], 4),
      fit: new Prop(s, [{ tint: true, shadow: false, pieces: edge(0.96, 0.96, 0.05), material: bright(0.9) }], 12),
      fits: new Prop(s, [{ tint: true, shadow: false, pieces: edge(1.96, 0.96, 0.05), material: bright(0.9) }], 4),
      sofa: new Prop(s, sofa(), 4),
      plate: new Prop(s, [{ pieces: [slab(0.84, 0.03, 0.84, 0.008, { at: [0, 0.014, 0], color: '#4c5054' }), ...Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => slab(0.085, 0.008, 0.022, 0.003, { at: [(i - 2) * 0.12, 0.032, (j - 2) * 0.12], turn: [0, (i + j) % 2 ? 0.785 : -0.785, 0], color: '#7c8084' }))).flat()], material: paint(0.36, 0.75) }, { tint: true, shadow: false, pieces: edge(0.74, 0.74, 0.035).map((g) => g.translate(0, 0.031, 0)), material: bright(1.25) }], 4),
      leaf: new Prop(s, [{ pieces: [slab(0.228, 1.0, 0.035, 0.006, { at: [0.117, 0.51, 0] }), ...[0.28, 0.74].map((y) => slab(0.15, 0.38, 0.05, 0.01, { at: [0.117, y, 0] }))], material: skinned(timber(), { color: '#8c5c3c', clearcoat: 0.3 }) }, { pieces: [0.2, 0.8].map((y) => rod(0.009, 0.009, 0.07, { at: [0.003, y, 0] }, 8)), material: paint(0.3, 0.9, { color: '#b89048' }) }], 16),
      jamb: new Prop(s, [{ pieces: [...[-1, 1].map((k) => slab(0.035, 1.05, 0.16, 0.006, { at: [k * 0.485, 0.52, 0] })), slab(0.96, 0.012, 0.05, 0.003, { at: [0, 0.004, 0] })], material: paint(0.45, 0, { color: '#5c3c28' }) }], 4),
      van: new Prop(s, truck(), 1),
      pile: new Prop(s, pile(), 6),
      trunk: new Prop(s, [{ tint: true, pieces: tree.trunk, material: wood() }, { tint: true, pieces: tree.leaves, material: foliage('bush') }], 8),
      bush: new Prop(s, [{ tint: true, pieces: tuft('bush'), material: foliage('bush') }], 60),
      grass: new Prop(s, [{ tint: true, shadow: false, pieces: tuft('grass'), material: foliage('grass') }], 420),
      kerb: new Prop(s, [{ pieces: Array.from({ length: 24 }, (_, i) => slab(1.19, 0.2, 0.22, 0.02, { at: [(i - 11.5) * 1.2, -0.17, 0] })), material: paint(0.85, 0, { color: '#9c988f' }) }], 1),
      road: new Prop(s, [{ shadow: false, pieces: [block(60, 0.02, 12, { at: [0, -0.175, 6.1], color: '#4c4c4e' })], material: paint(0.9) }], 1),
    };
  }
  begin() { for (const b of [...Object.values(this.bits), ...this.items]) b.begin(); }
  flush() { for (const b of [...Object.values(this.bits), ...this.items]) b.flush(); }
}
