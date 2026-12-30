import { clamp } from '../math';
import { block, rod, slab } from './model';
import type { Piece } from './model';
import { fbm, noise } from './noise';
import { blendTone, surface, tone } from './surface';
import type { Tone } from './surface';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
/** Revoco viejo, en gris: el color lo pone la pared. */
export const plaster = () => surface('ciudad-revoco', {
  size: 512, depth: 2, height: (u, v) => fbm(u * 30, v * 30, 4, { period: 30 }),
  color: (u, v) => times([1, 1, 1], 0.82 + (fbm(u * 3, v * 3, 5, { period: 3 }) - 0.5) * 0.5 + (fbm(u * 24, v * 2, 3, { period: 0 }) - 0.5) * 0.1),
});
export const tiles = () => surface('ciudad-tejas', {
  size: 512, depth: 9,
  height: (u, v) => Math.abs(Math.sin(u * 9 * Math.PI)) * 0.7 + ((v * 7) % 1) * 0.3,
  color: (u, v, h) => times(blendTone(tone('#6c3828'), tone('#c0805c'), clamp(noise(Math.floor(u * 9), Math.floor(v * 7), 4) * 0.8 + h * 0.3, 0, 1)), 0.66 + h * 0.36),
});
export const cobbles = () => surface('ciudad-adoquin', {
  size: 1024, depth: 7,
  height: (u, v) => {
    const row = Math.floor(v * 16);
    const x = (u * 12 + (row % 2) * 0.5 + 12) % 1;
    const y = (v * 16) % 1;
    const edge = Math.min(x, 1 - x, y, 1 - y) + (fbm(u * 60, v * 60, 2, { period: 60 }) - 0.5) * 0.08;
    return clamp(edge * 5, 0, 0.75) + fbm(u * 40, v * 40, 3, { period: 40 }) * 0.25;
  },
  color: (u, v, h) => {
    const id = noise(Math.floor(u * 12 + (Math.floor(v * 16) % 2) * 0.5) % 12, Math.floor(v * 16), 6);
    return times(blendTone(tone('#847c70'), tone('#aca090'), id), 0.46 + h * 0.52 + (fbm(u * 3, v * 3, 4, { period: 3 }) - 0.5) * 0.3);
  },
  rough: (_, __, h) => 0.95 - h * 0.25,
});
/** Casa de ciudad vieja: zócalo, balcones, contraventanas y tejado a dos aguas. */
export function house(wide: number, floors: number, deep: number) {
  const tall = floors * 1.15 + 0.35;
  const [walls, trim, glass, shutters, iron]: Piece[][] = [[slab(wide, tall, deep, 0.02, { at: [0, tall / 2, 0] })], [slab(wide + 0.08, 0.34, deep + 0.08, 0.02, { at: [0, 0.17, 0] }), slab(wide + 0.2, 0.1, deep + 0.2, 0.02, { at: [0, tall, 0] })], [], [], []];
  const columns = Math.round(wide / 0.95);
  for (const face of [0, 1, 2, 3]) {
    const [long, off] = face % 2 ? [deep, wide / 2] : [wide, deep / 2];
    const n = face % 2 ? Math.round(deep / 1.1) : columns;
    const put = (list: Piece[], w: number, h: number, d: number, x: number, y: number, out: number) => list.push(slab(w, h, d, 0.01).translate(x, y, off + out).rotateY((face * Math.PI) / 2));
    for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) {
      const [x, y] = [((i + 0.5) / n - 0.5) * long * 0.92, 0.95 + j * 1.15];
      const door = j === 0 && face === 0 && i === Math.floor(n / 2);
      if (door) { put(trim!, 0.6, 1.2, 0.06, x, 0.6, 0.01); put(shutters!, 0.46, 1.06, 0.06, x, 0.55, 0.03); continue; }
      put(trim!, 0.5, 0.76, 0.05, x, y, 0.005);
      put(glass!, 0.38, 0.64, 0.03, x, y, 0.024);
      put(trim!, 0.03, 0.64, 0.03, x, y, 0.035);
      put(trim!, 0.38, 0.025, 0.03, x, y + 0.08, 0.035);
      if (j > 0) for (const k of [-1, 1]) put(shutters!, 0.2, 0.7, 0.03, x + k * 0.36, y, 0.025);
      if (j === 1 && face === 0) { put(trim!, 0.8, 0.05, 0.3, x, y - 0.4, 0.14); put(iron!, 0.8, 0.02, 0.02, x, y - 0.08, 0.28); for (let b = 0; b < 9; b++) put(iron!, 0.014, 0.3, 0.014, x - 0.39 + b * 0.0975, y - 0.24, 0.28); }
    }
  }
  const [half, rise] = [deep / 2 + 0.22, 0.95];
  const roof = [-1, 1].map((k) => slab(wide + 0.36, 0.09, Math.hypot(half, rise), 0.02, { at: [0, tall + rise / 2 + 0.03, (k * half) / 2], turn: [k * Math.atan2(rise, half), 0, 0] }));
  roof.push(rod(0.07, 0.07, wide + 0.38, { at: [0, tall + rise + 0.06, 0], turn: [0, 0, Math.PI / 2] }, 10));
  for (let i = 1; i < 6; i++) for (const k of [-1, 1]) walls!.push(block(0.1, rise / 6, (deep - 0.1) * (1 - i / 6.2), { at: [k * (wide / 2 - 0.05), tall + (rise * (i - 0.5)) / 6.4, 0] }));
  trim!.push(slab(0.4, 0.8, 0.34, 0.02, { at: [wide * 0.28, tall + rise, -deep * 0.16] }), slab(0.48, 0.08, 0.42, 0.02, { at: [wide * 0.28, tall + rise + 0.4, -deep * 0.16] }));
  return { walls: walls!, trim: trim!, glass: glass!, shutters: shutters!, iron: iron!, roof };
}
