import { AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, ShaderMaterial, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, dome, fbm, join, Mirror, noise, orb, piece, pill, print, Prop, ridge, ring, rod, slab, spike, stone, strut, studio, StudioWorld, surface, tone, turned, Water } from '@/game-kit/studio';
import type { Look, Piece, Tone, Triple } from '@/game-kit/studio';

/** Altura del agua. */
export const SEA = -0.55;
interface Zone { mood: Mood; look: Look; deep: string; shallow: string; sky: readonly [string, string, string]; aurora: number; snow: readonly [string, string] }
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.2, threshold: 1, vignette: 0.36, grain: 0.035, contrast: 1.06, saturation: 0.94, ...extra });
export const SEAS: readonly Zone[] = [
  { mood: { sky: '#9db4c2', above: '#c4dcec', below: '#5c7c8c', sun: '#fff0d8', ambient: 0.75, power: 3.1 }, look: look(0.84), deep: '#06202c', shallow: '#1c5a68', sky: ['#5c86a8', '#c0d0d8', '#6c8490'], aurora: 0, snow: ['#dfe6ea', '#a4bccb'] },
  { mood: { sky: '#c09878', above: '#b4c0d8', below: '#5c6878', sun: '#ffc894', ambient: 0.8, power: 3.1 }, look: look(0.86, { shades: '#e8f0ff', lights: '#fff4e4' }), deep: '#0a1c28', shallow: '#2c5060', sky: ['#5c7898', '#f0b488', '#7c6c68'], aurora: 0, snow: ['#e4dfda', '#a4aec0'] },
  { mood: { sky: '#0c1c28', above: '#7ca4c0', below: '#284858', sun: '#c4dcf0', ambient: 1.2, power: 2.4 }, look: look(1.15, { bloom: 0.3 }), deep: '#0a2834', shallow: '#1c5864', sky: ['#0c1c2c', '#1c4450', '#0c2028'], aurora: 1, snow: ['#ccd8e0', '#7c98ac'] },
  { mood: { sky: '#5c6870', above: '#a8b8c4', below: '#48545c', sun: '#e8ecec', ambient: 1.2, power: 2.3 }, look: look(1, { saturation: 0.82 }), deep: '#102830', shallow: '#34585f', sky: ['#3c4850', '#8c989c', '#4c585c'], aurora: 0, snow: ['#d4dade', '#8ca0ac'] },
];

const snowSkin = () => surface('hielo-nieve', {
  size: 512, depth: 5,
  height: (u, v) => fbm(u * 7, v * 7, 6, { period: 7, gain: 0.55 }) * 0.8 + noise(u * 180, v * 180, 2, 180) * 0.12,
  color: (u, v, h) => { const k = 0.9 + (h - 0.5) * 0.22 + (noise(u * 200, v * 200, 5, 200) - 0.5) * 0.06; return [k * 0.985, k * 0.995, k]; },
  rough: (u, v) => 0.75 + noise(u * 160, v * 160, 7, 160) * 0.25,
});
/** Hielo por dentro: vetas blancas, burbujas y fracturas. */
const iceSkin = () => surface('hielo-bloque', {
  size: 512, depth: 3,
  height: (u, v) => fbm(u * 5, v * 5, 5, { period: 5 }) * 0.7 + Math.max(0, 0.02 - Math.abs(fbm(u * 3, v * 3, 4, { period: 3, z: 4 }) - 0.5)) * 9,
  color: (u, v) => {
    const veil = clamp((fbm(u * 4, v * 4, 5, { period: 4, z: 9 }) - 0.42) * 3, 0, 1);
    const seam = Math.max(0, 1 - Math.abs(fbm(u * 3, v * 3, 4, { period: 3, z: 4 }) - 0.5) * 40);
    return blendTone(blendTone([0.52, 0.72, 0.82], [0.86, 0.94, 0.97], veil), [1, 1, 1], seam * 0.7);
  },
  rough: (u, v) => 0.12 + clamp((fbm(u * 6, v * 6, 4, { period: 6, z: 2 }) - 0.4) * 1.6, 0, 0.6),
});
const paintSkin = () => surface('barco-chapa', {
  size: 512, depth: 2,
  height: (u, v) => { const seam = Math.min((u * 3) % 1, (v * 4) % 1); return (seam < 0.02 ? 0.3 : 0.5) + fbm(u * 6, v * 6, 4, { period: 6 }) * 0.15; },
  color: (u, v, h) => { const k = 0.92 + (h - 0.55) * 0.5; const rust = clamp((fbm(u * 9, v * 5, 5, { period: 45 }) - 0.6) * 7, 0, 1) * 0.55; return blendTone([k, k, k], [0.42, 0.26, 0.16], rust); },
  rough: (u, v) => 0.4 + fbm(u * 6, v * 6, 4, { period: 6, z: 4 }) * 0.45,
});
const cracks = () => print('hielo-grietas', 512, 512, (ctx) => {
  ctx.lineCap = 'round';
  const walk = (x: number, y: number, angle: number, long: number, wide: number, seed: number) => {
    let [px, py, a] = [x, y, angle];
    for (let i = 0; i < long; i++) {
      a += (noise(i * 1.7, seed) - 0.5) * 1.5;
      const [nx, ny] = [px + Math.cos(a) * 17, py + Math.sin(a) * 17];
      ctx.strokeStyle = `rgb(8 34 48 / ${0.85 - (i / long) * 0.4})`;
      ctx.lineWidth = wide * (1 - i / long) + 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.strokeStyle = 'rgb(255 255 255 / .8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + 2, py + 3);
      ctx.lineTo(nx + 2, ny + 3);
      ctx.stroke();
      if (wide > 3 && noise(i, seed + 5) > 0.66) walk(nx, ny, a + (noise(i, seed + 9) > 0.5 ? 1 : -1), 6, wide * 0.5, seed + i + 11);
      [px, py] = [nx, ny];
    }
  };
  for (const cx of [130, 390]) for (const cy of [130, 390]) for (let i = 0; i < 5; i++) walk(cx, cy, i * 1.257 + cx, 11, 7, cx + cy * 3 + i * 31);
});

/** Bloque arrancado a golpes: cantos romos y caras onduladas. */
function chunk(w: number, h: number, d: number, round: number, rough: number, seed: number, pose = {}): Piece {
  const source = new BoxGeometry(w, h, d, 16, 10, 11);
  source.deleteAttribute('normal');
  source.deleteAttribute('uv');
  const geometry = mergeVertices(source, 1e-4);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const p = [spots.getX(i), spots.getY(i), spots.getZ(i)] as const;
    const q = p.map((n, k) => clamp(n, round - [w, h, d][k]! / 2, [w, h, d][k]! / 2 - round));
    const away = p.map((n, k) => n - q[k]!);
    const long = Math.hypot(...away) || 1;
    const r = Math.min(long, round) * (1 - fbm(p[0] * 2.4 + seed * 9 + 9, p[1] * 2.4 + 9, 4, { z: p[2] * 2.4 + 9 }) * rough);
    spots.setXYZ(i, ...(q.map((n, k) => n + (away[k]! / long) * r) as [number, number, number]));
  }
  geometry.computeVertexNormals();
  return piece(geometry, pose);
}

/** Casco por cuadernas: proa a la derecha, con la obra viva de otro color. `full` es lo llena que va la proa. */
function hull(long: number, beam: number, deck: number, colors: readonly [string, string, string], { sheer = 0.16, full = 2.4, stern = 0.75, keel = -0.42 } = {}): Piece {
  const [nx, ny] = [48, 14];
  const geometry = new PlaneGeometry(1, 1, nx, ny * 2);
  const spots = geometry.getAttribute('position');
  const [low, line, high] = colors.map((c) => new Color(c));
  const paint: Color[] = [];
  for (let i = 0; i < spots.count; i++) {
    const [s, around] = [spots.getX(i) + 0.5, spots.getY(i) * 2];
    const v = Math.abs(around);
    const t = s * 2 - 1;
    const plan = t > 0 ? 1 - t ** full : 1 - (1 - stern) * (-t) ** 3;
    const y = lerp(keel, deck + sheer * t * t * (t > 0 ? 1.5 : 0.6), v);
    const flare = v ** (t > 0.3 ? 0.42 + t * 0.35 : 0.3);
    const rake = t > 0 ? -(1 - v) * 0.3 * t * t : 0;
    spots.setXYZ(i, (t * long) / 2 + rake, y, Math.sign(around) * (beam / 2) * plan * flare);
    paint.push(y < SEA + 0.62 ? low! : y < SEA + 0.68 ? line! : high!);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(paint.flatMap((c) => c.toArray())), 3));
  const flat = geometry.toNonIndexed();
  const tints = flat.getAttribute('tint');
  const made = piece(flat);
  made.setAttribute('color', tints);
  return made;
}
/** Cubierta a la medida del casco. */
function deckOf(long: number, beam: number, y: number, color: string, { sheer = 0.16, full = 2.4, stern = 0.75 } = {}): Piece {
  const geometry = new PlaneGeometry(1, 1, 40, 6).rotateX(-Math.PI / 2);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const t = spots.getX(i) * 2;
    const plan = t > 0 ? 1 - t ** full : 1 - (1 - stern) * (-t) ** 3;
    spots.setXYZ(i, (t * long) / 2 * 0.985, y + sheer * t * t * (t > 0 ? 1.5 : 0.6), spots.getZ(i) * beam * plan * 0.95);
  }
  geometry.computeVertexNormals();
  return piece(geometry, { color });
}
type Kit = { paint: Piece[]; metal?: Piece[]; glass?: Piece[]; wood?: Piece[]; cloth?: Piece[]; lamp?: Piece[] };
const windows = (y: number, z: number, xs: readonly number[], w = 0.13, h = 0.12) => xs.map((x) => slab(w, h, 0.03, 0.01, { at: [x, y, z] }));
const rails = (long: number, z: number, y: number) => [...[-1, 1].flatMap((k) => [strut([-long / 2, y + 0.2, k * z], [long / 2, y + 0.2, k * z], 0.01), ...Array.from({ length: 12 }, (_, i): Piece => strut([-long / 2 + (i * long) / 11, y, k * z], [-long / 2 + (i * long) / 11, y + 0.2, k * z], 0.008))])];
const SHIPS: Record<string, () => Kit> = {
  polar: () => ({
    paint: [hull(2.9, 1.06, 0.42, ['#5c1712', '#e4e2dc', '#b3261d']), deckOf(2.9, 1.06, 0.4, '#5a6a5c'), slab(1.15, 0.36, 0.74, 0.04, { at: [-0.15, 0.6, 0], color: '#e4e2dc' }), slab(0.8, 0.3, 0.66, 0.04, { at: [-0.05, 0.92, 0], color: '#e4e2dc' }), slab(0.5, 0.24, 0.86, 0.03, { at: [0.12, 1.18, 0], color: '#e4e2dc' }), slab(0.36, 0.46, 0.34, 0.06, { at: [-0.5, 1.12, 0], color: '#b3261d' }), block(0.37, 0.1, 0.35, { at: [-0.5, 1.3, 0], color: '#1c1e20' }), rod(0.26, 0.26, 0.02, { at: [-1.08, 0.47, 0], color: '#3c5c48' })],
    metal: [rod(0.018, 0.03, 0.8, { at: [0, 1.6, 0] }), strut([-0.02, 1.75, -0.2], [-0.02, 1.75, 0.2], 0.012), orb(0.09, { at: [0.2, 1.4, 0.2] }), strut([0.85, 0.5, 0.1], [0.62, 1, 0.1], 0.03), strut([0.62, 1, 0.1], [1.12, 1.06, 0.1], 0.022), ...rails(2.1, 0.46, 0.44)],
    glass: [slab(0.03, 0.12, 0.76, 0.01, { at: [0.375, 1.2, 0] }), ...windows(1.2, 0.432, [-0.02, 0.14, 0.3]), ...windows(0.92, 0.335, [-0.35, -0.15, 0.05, 0.25], 0.09, 0.09), ...windows(0.62, 0.375, [-0.6, -0.36, -0.12, 0.12, 0.34], 0.08, 0.08)],
    lamp: [orb(0.03, { at: [0, 2.02, 0] })],
  }),
  pesquero: () => ({
    paint: [hull(2.8, 1.02, 0.4, ['#5c2018', '#e4e2dc', '#28557c'], { sheer: 0.26 }), deckOf(2.8, 1.02, 0.36, '#7c6c54', { sheer: 0.26 }), slab(0.62, 0.62, 0.66, 0.05, { at: [0.52, 0.74, 0], color: '#e0ddd2' }), slab(0.74, 0.05, 0.78, 0.02, { at: [0.5, 1.07, 0], color: '#28557c' }), slab(0.42, 0.18, 0.4, 0.02, { at: [-0.35, 0.5, 0.12], color: '#c87a2c' }), slab(0.3, 0.16, 0.34, 0.02, { at: [-0.1, 0.48, -0.2], color: '#5c7c84' })],
    metal: [strut([-0.95, 0.4, -0.4], [-0.95, 1.5, -0.3], 0.035), strut([-0.95, 0.4, 0.4], [-0.95, 1.5, 0.3], 0.035), strut([-0.95, 1.5, -0.34], [-0.95, 1.5, 0.34], 0.035), rod(0.025, 0.035, 1.5, { at: [0.12, 1.15, 0] }), strut([0.12, 0.9, 0], [-0.95, 1.5, 0], 0.02), strut([0.12, 1.8, 0], [-0.95, 1.5, 0], 0.008), strut([0.12, 1.8, 0], [1.25, 0.75, 0], 0.008), rod(0.13, 0.13, 0.5, { at: [-0.68, 0.56, 0], turn: [Math.PI / 2, 0, 0] }), ...rails(2, 0.45, 0.42)],
    glass: [slab(0.03, 0.18, 0.54, 0.01, { at: [0.84, 0.88, 0] }), ...windows(0.88, 0.332, [0.34, 0.52, 0.7], 0.12, 0.16)],
    cloth: [stone(0.3, 0.5, 4, 4, { at: [-1.0, 0.45, 0], scale: [0.8, 0.4, 1.1], color: '#2c6c64' })], lamp: [orb(0.035, { at: [0.12, 1.92, 0] })],
  }),
  vikingo: () => ({
    paint: [...[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((x, i) => rod(0.17, 0.17, 0.04, { at: [x, 0.36, 0.44 - Math.abs(x) * 0.09], turn: [Math.PI / 2, 0, 0], color: i % 2 ? '#a88434' : '#7c2c20' })), ...[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((x) => orb(0.045, { at: [x, 0.36, 0.47 - Math.abs(x) * 0.09], color: '#8c9094' }))],
    wood: [hull(3, 0.92, 0.3, ['#4c3422', '#3c281a', '#7c5636'], { sheer: 0.36, full: 2, stern: 0.05 }), deckOf(3, 0.92, 0.2, '#8c6c48', { sheer: 0.3, full: 2, stern: 0.05 }), rod(0.035, 0.05, 1.6, { at: [0, 1, 0], color: '#6c4c30' }), strut([-0.85, 1.66, 0.03], [0.85, 1.66, 0.03], 0.03, '#6c4c30'), ...[-1, 1].flatMap((k) => [strut([k * 1.42, 0.45, 0], [k * 1.62, 1, 0], 0.05, '#5c3e26'), ring(0.13, 0.04, { at: [k * 1.52, 1.08, 0], color: '#5c3e26' }, 4.6)]), ...[-0.72, -0.36, 0, 0.36, 0.72].map((x) => strut([x, 0.3, 0.3], [x - 0.16, -0.6, 1.05], 0.018, '#8c6c48'))],
    cloth: [sail()],
  }),
  vapor: () => ({
    paint: [hull(3, 0.96, 0.4, ['#5c1c16', '#c8a868', '#1c2024'], { sheer: 0.12, full: 3 }), deckOf(3, 0.96, 0.38, '#8c6c48', { sheer: 0.12, full: 3 }), slab(1.8, 0.24, 0.64, 0.03, { at: [-0.05, 0.52, 0], color: '#e4e0d4' }), slab(1.4, 0.2, 0.54, 0.03, { at: [-0.05, 0.75, 0], color: '#e4e0d4' }), slab(0.26, 0.2, 0.62, 0.02, { at: [0.58, 0.95, 0], color: '#7c5436' }), ...[-0.5, -0.1, 0.3].flatMap((x) => [rod(0.12, 0.13, 0.7, { at: [x, 1.15, 0], turn: [0, 0, 0.08], color: '#c08a3c' }), rod(0.125, 0.125, 0.16, { at: [x - 0.03, 1.48, 0], turn: [0, 0, 0.08], color: '#15171a' })])],
    metal: [rod(0.02, 0.03, 1.2, { at: [1, 0.95, 0], color: '#8c6c48' }), rod(0.02, 0.03, 1.2, { at: [-1.05, 0.95, 0], color: '#8c6c48' }), strut([1, 1.5, 0], [-1.05, 1.5, 0], 0.006), ...rails(2.3, 0.42, 0.42)],
    glass: [...windows(0.53, 0.325, [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6], 0.08, 0.08), ...windows(0.76, 0.275, [-0.6, -0.4, -0.2, 0, 0.2, 0.4], 0.08, 0.08)],
  }),
  pato: () => ({
    paint: [hull(2.5, 1.2, 0.4, ['#4c1c16', '#1c1e20', '#1c1e20'], { sheer: 0.24, full: 3, stern: 0.85 }), deckOf(2.5, 1.2, 0.36, '#4c5c54', { sheer: 0.24, full: 3, stern: 0.85 }), slab(1, 0.36, 0.78, 0.05, { at: [0.12, 0.6, 0], color: '#d09a24' }), slab(0.62, 0.36, 0.66, 0.05, { at: [0.22, 0.96, 0], color: '#e4e0d4' }), slab(0.7, 0.05, 0.76, 0.02, { at: [0.22, 1.17, 0], color: '#d09a24' }), rod(0.12, 0.13, 0.6, { at: [-0.3, 1.05, 0], color: '#d09a24' }), rod(0.125, 0.125, 0.14, { at: [-0.3, 1.32, 0], color: '#15171a' })],
    metal: [rod(0.09, 0.09, 0.5, { at: [-0.75, 0.56, 0], turn: [Math.PI / 2, 0, 0] }), rod(0.02, 0.03, 0.7, { at: [0.1, 1.5, 0] })],
    glass: [slab(0.03, 0.17, 0.56, 0.01, { at: [0.54, 1, 0] }), ...windows(1, 0.332, [0.04, 0.22, 0.4], 0.13, 0.17)],
    wood: [-1, 1].flatMap((k) => [-0.85, -0.4, 0.05, 0.5].map((x) => ring(0.13, 0.055, { at: [x, 0.14, k * 0.6], color: '#17181a' }))), lamp: [orb(0.035, { at: [0.1, 1.88, 0] })],
  }),
  orca: () => ({
    paint: [hull(3.1, 0.9, 0.36, ['#1c2024', '#17191c', '#6c767c'], { sheer: 0.14, full: 1.9 }), deckOf(3.1, 0.9, 0.34, '#4c5458', { sheer: 0.14, full: 1.9 }), slab(1.2, 0.3, 0.6, 0.08, { at: [-0.15, 0.52, 0], color: '#7c868c' }), slab(0.62, 0.28, 0.5, 0.08, { at: [0.05, 0.8, 0], color: '#7c868c' }), orb(0.17, { at: [0.95, 0.52, 0], scale: [1.1, 0.8, 1], color: '#6c767c' })],
    metal: [strut([1, 0.56, 0], [1.42, 0.66, 0], 0.028), strut([-0.15, 0.9, -0.14], [-0.1, 1.5, 0], 0.02), strut([-0.15, 0.9, 0.14], [-0.1, 1.5, 0], 0.02), strut([-0.35, 0.9, 0], [-0.1, 1.5, 0], 0.02), slab(0.05, 0.14, 0.42, 0.01, { at: [-0.05, 1.4, 0] }), ...rails(2.2, 0.4, 0.38)],
    glass: [slab(0.03, 0.12, 0.44, 0.01, { at: [0.37, 0.84, 0] }), ...windows(0.84, 0.252, [-0.1, 0.06, 0.22], 0.12, 0.1)],
  }),
  submarino: () => ({
    paint: [pill(0.42, 2, { at: [0, 0.02, 0], turn: [0, 0, Math.PI / 2], color: '#d0a024' }), slab(1.9, 0.08, 0.4, 0.03, { at: [0, 0.43, 0], color: '#3c4448' }), pill(0.2, 0.34, { at: [0.15, 0.68, 0], turn: [0, 0, Math.PI / 2], color: '#d0a024' }), slab(0.5, 0.36, 0.36, 0.1, { at: [0.12, 0.62, 0], color: '#d0a024' }), ...[-1, 1].map((k) => slab(0.34, 0.04, 0.4, 0.02, { at: [-1.1, 0.02, k * 0.5], color: '#a87c18' }))],
    metal: [rod(0.025, 0.025, 0.6, { at: [0.12, 1.05, 0] }), strut([0.12, 1.34, 0], [0.28, 1.34, 0], 0.03), ring(0.17, 0.03, { at: [1.33, 0.02, 0], turn: [0, Math.PI / 2, 0] }), ...[-0.55, 0, 0.55].map((x) => ring(0.13, 0.025, { at: [x, 0.06, 0.41] }))],
    glass: [...[-0.55, 0, 0.55].map((x) => rod(0.12, 0.12, 0.03, { at: [x, 0.06, 0.41], turn: [Math.PI / 2, 0, 0] })), orb(0.16, { at: [1.32, 0.02, 0] })],
  }),
  platillo: () => ({
    paint: [slab(1.7, 0.3, 0.72, 0.1, { at: [0.1, 0.42, 0], color: '#d4d6d4' }), slab(0.7, 0.26, 0.6, 0.1, { at: [0.45, 0.68, 0], color: '#d4d6d4' }), block(1.72, 0.05, 0.73, { at: [0.1, 0.38, 0], color: '#1f6c70' }), slab(2.5, 0.08, 1.16, 0.03, { at: [0, 0.22, 0], color: '#4c5458' })],
    metal: [-1, 1].flatMap((k) => [ring(0.3, 0.035, { at: [-0.95, 0.68, k * 0.32], turn: [0, Math.PI / 2, 0] }), rod(0.05, 0.05, 0.24, { at: [-0.95, 0.68, k * 0.32], turn: [0, 0, Math.PI / 2] }), ...[0, 1, 2, 3].map((i) => slab(0.02, 0.5, 0.06, 0.005, { at: [-0.95, 0.68, k * 0.32], turn: [i * 0.785, 0, 0] })), slab(0.2, 0.44, 0.03, 0.01, { at: [-1.18, 0.66, k * 0.32] })]),
    glass: [slab(0.03, 0.15, 0.46, 0.01, { at: [0.8, 0.72, 0] }), ...windows(0.72, 0.302, [0.25, 0.42, 0.6], 0.13, 0.13), ...windows(0.46, 0.362, [-0.5, -0.3, -0.1], 0.13, 0.09)],
    wood: [slab(2.7, 0.62, 1.3, 0.28, { at: [0, -0.1, 0], color: '#1a1c1e' })],
  }),
};
function sail(): Piece {
  const geometry = new PlaneGeometry(1.6, 1, 24, 14);
  const spots = geometry.getAttribute('position');
  const tints = new Float32Array(spots.count * 3);
  const [linen, red] = [new Color('#d8cdb4'), new Color('#8c2f22')];
  for (let i = 0; i < spots.count; i++) {
    const [x, y] = [spots.getX(i), spots.getY(i)];
    spots.setXYZ(i, x, y + 1.14, 0.06 + Math.cos((x / 1.6) * Math.PI) * Math.cos(y * 2.6) * 0.26);
    (Math.floor((x + 0.8) / 0.2) % 2 ? red : linen).toArray(tints, i * 3);
  }
  geometry.setAttribute('tint', new BufferAttribute(tints, 3)).computeVertexNormals();
  const flat = geometry.toNonIndexed();
  const kept = flat.getAttribute('tint');
  const made = piece(flat);
  made.setAttribute('color', kept);
  return made;
}

export class Ship {
  readonly group = new Group();
  constructor(id: string) {
    const kit = (SHIPS[id] ?? SHIPS.polar!)();
    const skin = paintSkin();
    for (const map of [skin.map, skin.normalMap, skin.roughnessMap]) map?.repeat.set(0.8, 0.8);
    const materials = {
      paint: new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, roughnessMap: skin.roughnessMap, roughness: 1, metalness: 0.1, side: DoubleSide, vertexColors: true }),
      metal: new MeshStandardMaterial({ color: '#c4c8c8', roughness: 0.38, metalness: 0.85, vertexColors: true }),
      glass: new MeshPhysicalMaterial({ color: '#16222a', roughness: 0.06, clearcoat: 1, envMapIntensity: 1.8, vertexColors: true }),
      wood: new MeshStandardMaterial({ normalMap: skin.normalMap, roughness: 0.8, side: DoubleSide, vertexColors: true }),
      cloth: new MeshStandardMaterial({ roughness: 0.95, side: DoubleSide, vertexColors: true }),
      lamp: new MeshBasicMaterial({ color: new Color('#ffd8a0').multiplyScalar(4), vertexColors: true }),
    };
    const prop = new Prop(this.group, (Object.keys(kit) as (keyof Kit)[]).map((key) => ({ pieces: kit[key]!, material: materials[key] })));
    prop.begin();
    prop.put(0, 0, 0);
    prop.flush();
  }
}

/** Distancia al borde de la banquisa: negativa dentro del canal. */
function shore(x: number, z: number) {
  const jag = (fbm(x * 0.55 + 40, z * 0.55 + 40, 4) - 0.42) * 2.2 + Math.abs(fbm(x * 1.7 + 9, z * 1.7 + 9, 3) - 0.5) * 0.7;
  return Math.max(Math.abs(x) - 7.25, -z - 8.5) - Math.max(0, jag);
}
/** Banquisa alrededor del canal, con crestas de presión y témpanos al fondo. */
function pack(zone: Zone, seed: number) {
  const geometry = new PlaneGeometry(66, 50, 330, 250).rotateX(-Math.PI / 2).translate(0, 0, -6);
  const spots = geometry.getAttribute('position');
  const colors = new Float32Array(spots.count * 3);
  const uv = new Float32Array(spots.count * 2);
  const [snow, shadow] = zone.snow.map(tone) as [Tone, Tone];
  for (let i = 0; i < spots.count; i++) {
    const [x, z] = [spots.getX(i), spots.getZ(i)];
    const e = shore(x, z);
    let y = SEA - 1.4;
    let c = tone('#4c9cb0');
    if (e > 0) {
      const inland = clamp((e - 0.4) / 5, 0, 1);
      const drift = fbm(x * 0.42 + seed * 7 + 30, z * 0.42 + 30, 5);
      const press = clamp(ridge(x * 0.19 + seed * 3 + 20, z * 0.19 + 20, 5) - 0.62, 0, 1) ** 1.3 * 9;
      y = SEA + 0.34 + drift * 0.42 + press * inland + clamp((e - 6) / 9, 0, 1) * ridge(x * 0.09 + 20, z * 0.09 + 20 + seed, 5) ** 3 * 5;
      c = blendTone(blendTone(shadow, snow, clamp(drift * 1.6 - 0.1, 0, 1)), tone('#74b4c8'), clamp(1 - e / 0.28, 0, 1) * 0.75);
      c = blendTone(c, tone('#94bccc'), clamp(press * 0.5, 0, 0.5) * inland);
    }
    spots.setY(i, y);
    colors.set(c.map((n) => n ** 2.2), i * 3);
    uv.set([x / 4, (z + y) / 4], i * 2);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3)).setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const skin = snowSkin();
  const mesh = new Mesh(geometry as BufferGeometry, new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, roughnessMap: skin.roughnessMap, roughness: 1, vertexColors: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
/** Cielo que solo se ve en el agua: nubes, o cortinas de aurora de noche. */
function heaven({ sky, aurora }: Zone) {
  const mesh = new Mesh(new SphereGeometry(95, 32, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: { top: { value: new Color(sky[0]) }, middle: { value: new Color(sky[1]) }, aurora: { value: aurora }, time: { value: 0 } },
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 top, middle; uniform float aurora, time; varying vec3 way;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float layers(vec2 p) { return soft(p) * .5 + soft(p * 2.1 + 3.) * .27 + soft(p * 4.3 + 7.) * .15 + soft(p * 8.7) * .08; }
      void main() { vec3 w = normalize(way); float h = max(w.y, 0.); vec3 c = mix(middle, top, pow(h, .5)); vec2 p = w.xz / (h + .25);
        c = mix(c, vec3(dot(middle, vec3(.36))) * 1.5, smoothstep(.42, .8, layers(p * 1.6 + time * .01)) * .7 * (1. - aurora));
        float band = p.y * .9 + sin(p.x * 1.3 + time * .12) * .35 + layers(p * 1.4 + time * .05) * .8;
        float veil = pow(max(0., 1. - abs(fract(band) - .5) * 2.6), 2.) * (.55 + .45 * layers(vec2(p.x * 9., time * .3)));
        c += mix(vec3(.05, .8, .42), vec3(.1, .5, .62), layers(p + 4.)) * veil * aurora * 2.6;
        gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`,
  }));
  mesh.renderOrder = -5;
  return mesh;
}

export class Arctic extends StudioWorld {
  readonly bits;
  readonly water: Water;
  /** Focos del barco. */
  readonly beam = new PointLight('#ffe4bc', 0, 11, 1.4);
  private readonly heaven;
  constructor(sea: number) {
    const zone = SEAS[sea]!;
    super({ mood: zone.mood, near: 34, far: 80, sun: [-12, 11, 5], shadow: 14, detail: 2048 });
    this.look = zone.look;
    this.surroundings = studio(dome(...zone.sky, 1), [[[-60, 44, -24], 26, 26, zone.mood.sun, 5]]);
    const s = this.scene;
    this.mirror = new Mirror();
    this.heaven = heaven(zone);
    this.water = new Water(this.mirror, [40, 34], [120, 100], SEA, [0, 1], { deep: zone.deep, shallow: zone.shallow, scale: 0.22, choppy: 0.34, gloss: 0.16 }, (x, z) => clamp(0.34 + shore(x, z) * 0.55, 0, 0.42), (x, z) => clamp(0.95 + shore(x, z) * 0.55, 0.06, 1));
    this.beam.intensity = [4, 7, 26, 14][sea]!;
    s.add(this.beam, this.heaven, this.water.mesh, pack(zone, sea));

    const [snow, ice, steelSkin] = [snowSkin(), iceSkin(), paintSkin()];
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const white = () => new MeshStandardMaterial({ map: snow.map, normalMap: snow.normalMap, roughness: 0.9, color: zone.snow[0], vertexColors: true });
    const frozen = () => new MeshPhysicalMaterial({ map: ice.map, normalMap: ice.normalMap, roughnessMap: ice.roughnessMap, roughness: 1, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.3, emissive: '#0c3a50', emissiveIntensity: 0.35, vertexColors: true });
    const sheet = (color: string) => new MeshStandardMaterial({ color, map: steelSkin.map, normalMap: steelSkin.normalMap, roughness: 0.5, metalness: 0.35, vertexColors: true });
    const steel = std('#a8adb0', 0.35, 0.9);
    const lamp = (color: string, power: number) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), vertexColors: true });
    const cap = (seed: number) => chunk(1.38, 0.2, 0.9, 0.1, 1, seed, { at: [0, 0.8, 0] });
    this.bits = {
      snow: new Prop(s, [{ pieces: [chunk(1.42, 0.8, 0.94, 0.16, 0.7, 1, { at: [0, 0.4, 0] }), cap(2)], material: white() }], 70),
      ice: new Prop(s, [{ tint: true, pieces: [chunk(1.42, 0.84, 0.94, 0.13, 0.9, 3, { at: [0, 0.42, 0] })], material: frozen() }], 70),
      crack: new Prop(s, [{ shadow: false, pieces: [chunk(1.45, 0.87, 0.97, 0.13, 0.9, 3, { at: [0, 0.425, 0] })], material: new MeshStandardMaterial({ map: cracks(), transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true }) }], 70),
      stone: new Prop(s, [{ pieces: [stone(0.62, 0.5, 3, 7, { at: [-0.12, 0.3, 0], scale: [1.05, 0.95, 0.75] }), stone(0.42, 0.5, 6, 6, { at: [0.42, 0.22, 0.08] })], material: new MeshStandardMaterial({ map: snow.map, normalMap: snow.normalMap, color: '#4c5054', roughness: 0.85, vertexColors: true }) }, { pieces: [chunk(0.72, 0.16, 0.5, 0.08, 1, 8, { at: [-0.14, 0.82, -0.04] })], material: white() }], 24),
      drums: new Prop(s, [
        { pieces: [-0.35, 0.35].flatMap((x) => [rod(0.31, 0.31, 0.82, { at: [x, 0.5, 0] }, 28), ...[0.12, 0.36, 0.64, 0.88].map((y) => ring(0.31, 0.02, { at: [x, y, 0], turn: [Math.PI / 2, 0, 0] }))]), material: sheet('#b0281c') },
        { pieces: [-0.35, 0.35].flatMap((x) => [rod(0.315, 0.315, 0.16, { at: [x, 0.5, 0] }, 28)]), material: std('#d8a428', 0.6) },
        { pieces: [chunk(1.4, 0.22, 0.92, 0.1, 0.8, 9, { at: [0, 0.06, 0] })], material: white() },
      ], 30),
      cargo: new Prop(s, [
        { pieces: [chunk(1.42, 0.5, 0.94, 0.13, 0.9, 11, { at: [0, 0.25, 0] })], material: frozen() },
        { pieces: [slab(0.92, 0.42, 0.6, 0.05, { at: [0, 0.62, 0], turn: [0, 0.12, 0] })], material: sheet('#d0702c') },
        { pieces: [-0.28, 0.28].map((x) => slab(0.07, 0.44, 0.63, 0.01, { at: [x, 0.62, -x * 0.12], turn: [0, 0.12, 0] })), material: std('#24282a', 0.7) },
      ], 12),
      /** Cañón de nieve como los de las pistas: una turbina sobre su pie. */
      blower: new Prop(s, [
        { pieces: [turned([[0.3, -0.34], [0.34, -0.3], [0.34, 0.22], [0.4, 0.36], [0.36, 0.36], [0.3, 0.22], [0.28, -0.3]], { at: [0, 0.82, 0], turn: [Math.PI / 2 - 0.35, 0, 0] })], material: sheet('#c8a024') },
        { pieces: [ring(0.37, 0.03, { at: [0, 0.7, 0.34], turn: [0.35, 0, 0] }), rod(0.06, 0.06, 0.5, { at: [0, 0.8, 0.04], turn: [Math.PI / 2 - 0.35, 0, 0] }), ...Array.from({ length: 6 }, (_, i) => piece(slab(0.06, 0.28, 0.02, 0.005, { at: [0, 0.16, 0] }), { at: [0, 0.79, 0.08], turn: [0.35, 0, i * 1.047] })), rod(0.07, 0.09, 0.5, { at: [0, 0.4, 0] }), ...[0, 1, 2].map((i) => strut([0, 0.36, 0], [Math.cos(i * 2.094 + 0.5) * 0.5, 0.08, Math.sin(i * 2.094 + 0.5) * 0.36], 0.035))], material: steel },
        { pieces: [chunk(1.4, 0.22, 0.92, 0.1, 0.8, 9, { at: [0, 0.04, 0] })], material: white() },
      ], 10),
      buoy: new Prop(s, [
        { pieces: [orb(0.275, {}, 32)], material: new MeshPhysicalMaterial({ color: '#e0561c', roughness: 0.35, clearcoat: 0.8, vertexColors: true }) },
        { pieces: [rod(0.279, 0.279, 0.09, {}, 32), rod(0.05, 0.05, 0.6, {}, 12)], material: std('#e8e4da', 0.5) },
      ], 14),
      streak: new Prop(s, [{ tint: true, shadow: false, pieces: [piece(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), {}, true)], material: halo() }], 130),
      shell: new Prop(s, [{ shadow: false, pieces: [pill(0.05, 0.3, { turn: [Math.PI / 2, 0, 0] })], material: lamp('#ffb060', 3.5) }], 30),
      lump: new Prop(s, [{ pieces: [stone(0.24, 0.6, 4, 4)], material: white() }], 16),
      net: new Prop(s, [
        { pieces: Array.from({ length: 27 }, (_, i) => pill(0.09, 0.2, { at: [-6.76 + i * 0.52, 0.08, 0], turn: [0, 0, Math.PI / 2], color: i % 4 ? '#d8782c' : '#e8e4da' })), material: std('#ffffff', 0.5) },
        { pieces: [strut([-6.9, 0.08, 0], [6.9, 0.08, 0], 0.02)], material: std('#c8b890', 0.9) },
      ]),
      gun: new Prop(s, [{ pieces: [rod(0.045, 0.06, 0.7, { at: [0, 0.72, -0.3], turn: [-1.4, 0, 0] }), slab(0.24, 0.22, 0.3, 0.04, { at: [0, 0.66, 0] }), rod(0.12, 0.14, 0.2, { at: [0, 0.52, 0] })], material: std('#4c5458', 0.4, 0.8) }], 2),
      fish: new Prop(s, [{ pieces: [sardine()], material: new MeshPhysicalMaterial({ roughness: 0.22, metalness: 0.6, clearcoat: 1, side: DoubleSide, vertexColors: true }) }], 40),
      crate: new Prop(s, [
        { tint: true, pieces: [slab(0.8, 0.46, 0.56, 0.05)], material: sheet('#ffffff') },
        { pieces: [slab(0.84, 0.05, 0.6, 0.02, { at: [0, 0.07, 0] }), ...[-0.24, 0.24].map((x) => slab(0.08, 0.14, 0.03, 0.01, { at: [x, 0.06, 0.3] })), strut([-0.14, 0.28, 0], [0.14, 0.28, 0], 0.02)], material: steel },
      ], 12),
      brash: new Prop(s, [{ tint: true, pieces: [chunk(0.5, 0.16, 0.4, 0.07, 1, 13)], material: frozen() }], 70),
      colossus: new Prop(s, [{ pieces: [stone(1.35, 0.62, 5, 9, { at: [0, 0.75, 0], scale: [1.12, 1.05, 0.92] }), stone(0.8, 0.7, 8, 8, { at: [0.55, 1.75, -0.1], scale: [0.8, 1.35, 0.8] }), stone(0.6, 0.7, 2, 8, { at: [-0.7, 1.4, 0.1], scale: [0.9, 1.2, 0.9] })], material: frozen() }, { pieces: [stone(0.8, 0.5, 6, 6, { at: [-0.1, 1.72, -0.15], scale: [1, 0.2, 0.7] })], material: white() }]),
      wounds: new Prop(s, [{ shadow: false, pieces: [stone(1.36, 0.62, 5, 9, { at: [0, 0.755, 0], scale: [1.125, 1.055, 0.925] })], material: new MeshStandardMaterial({ map: cracks(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true }) }]),
      hut: new Prop(s, [
        { pieces: [slab(2.2, 0.9, 1, 0.05, { at: [0, 0.7, 0] })], material: sheet('#a8321f') },
        { pieces: [slab(2.3, 0.1, 1.1, 0.05, { at: [0, 1.2, 0] })], material: white() },
        { pieces: [...[-0.8, 0.8].flatMap((x) => [-0.4, 0.4].map((z) => rod(0.04, 0.04, 0.6, { at: [x, 0, z] }))), rod(0.05, 0.05, 0.5, { at: [0.7, 1.4, 0.1] })], material: steel },
        { pieces: windows(0.78, 0.505, [-0.6, 0, 0.6], 0.34, 0.3), material: lamp('#ffc070', sea === 2 ? 2.4 : 0.9), shadow: false },
      ], 4),
      mast: new Prop(s, [{ pieces: [...[0, 1, 2].map((i) => strut([Math.cos(i * 2.094) * 0.26, -0.3, Math.sin(i * 2.094) * 0.26], [Math.cos(i * 2.094) * 0.05, 4, Math.sin(i * 2.094) * 0.05], 0.025)), ...Array.from({ length: 24 }, (_, i) => { const at = (n: number): Triple => { const k = 0.26 - (n / 24) * 0.21; return [Math.cos(n * 2.094) * k, -0.3 + (n / 24) * 4.3, Math.sin(n * 2.094) * k]; }; return strut(at(i), at(i + 1), 0.012); })], material: steel }, { shadow: false, pieces: [orb(0.07, { at: [0, 4.05, 0] })], material: lamp('#ff3a20', 3) }], 2),
      stake: new Prop(s, [{ pieces: [rod(0.018, 0.018, 1.1, { at: [0, 0.4, 0] }), slab(0.26, 0.16, 0.01, 0.002, { at: [0.14, 0.86, 0] })], material: std('#c04c24', 0.8) }], 24),
    };
  }
  begin(time: number) {
    this.water.update(time);
    this.heaven.material.uniforms.time!.value = time;
    for (const prop of Object.values(this.bits)) prop.begin();
  }
  flush() { for (const prop of Object.values(this.bits)) prop.flush(); }
}
/** Resplandor blando, tumbado sobre el agua. */
const halo = () => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: `varying vec2 at; varying vec3 ink; void main() { at = uv * 2. - 1.; mat4 m = mat4(1.); ink = vec3(1.);
    #ifdef USE_INSTANCING
    m = instanceMatrix;
    #endif
    #ifdef USE_INSTANCING_COLOR
    ink = instanceColor;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * m * vec4(position, 1.); }`,
  fragmentShader: 'varying vec2 at; varying vec3 ink; void main() { gl_FragColor = vec4(ink * pow(max(0., 1. - length(at)), 2.), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
});
/** Sardina: lomo oscuro, costado de plata. */
function sardine(): Piece {
  const body = new SphereGeometry(0.3, 28, 16);
  const spots = body.getAttribute('position');
  const tints = new Float32Array(spots.count * 3);
  const [back, side] = [new Color('#28465c'), new Color('#dfe6ea')];
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const thin = x > 0 ? 1 - (x / 0.3) ** 2 * 0.75 : 1;
    back.clone().lerp(side, clamp(0.6 - y * 5, 0, 1)).toArray(tints, i * 3);
    spots.setXYZ(i, x * 1.35, y * 0.46 * thin, z * 0.26 * thin);
  }
  body.setAttribute('tint', new BufferAttribute(tints, 3)).computeVertexNormals();
  const flat = body.toNonIndexed();
  const kept = flat.getAttribute('tint');
  const made = piece(flat);
  made.setAttribute('color', kept);
  const tail = [-1, 1].map((k) => spike(0.07, 0.24, { at: [0.46, k * 0.07, 0], turn: [0, 0, Math.PI / 2 + k * 0.5], scale: [1, 1, 0.2], color: '#5c7484' }, 8));
  return join([made, ...tail]);
}
