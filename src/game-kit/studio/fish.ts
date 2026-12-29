import { clamp } from '../math';
import { fin } from './creature';
import type { Slice } from './creature';
import { orb } from './model';
import type { Piece } from './model';
import { fbm } from './noise';
import { blendTone, tone } from './surface';
import type { Tone } from './surface';

/** Paso suave de 0 a 1 entre dos valores. */
export const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dark = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
/** Ojos a los dos lados: iris y pupila. */
export const eyes = (x: number, y: number, z: number, r: number, iris: string): Piece[] => [-1, 1].flatMap((k) => [
  orb(r, { at: [x, y, k * z], scale: [1, 1, 0.5], color: iris }, 16), orb(r * 0.62, { at: [x + r * 0.08, y, k * (z + r * 0.3)], scale: [1, 1, 0.5], color: '#08090a' }, 14),
]);
/** Lomo oscuro, vientre claro, boca y agalla. */
export const skin = (back: string, side: string, belly: string, more: (c: Tone, t: number, up: number, a: number) => Tone = (c) => c, gill = 0.76) => (t: number, up: number, a: number): Tone => {
  const n = (fbm(t * 9 + 20, a * 1.6 + 20, 3) - 0.5) * 0.24;
  let c = blendTone(blendTone(tone(belly), tone(side), ease(-0.7, -0.15, up + n)), tone(back), ease(0.1, 0.62, up + n));
  c = more(c, t, up, a);
  const slit = Math.exp(-(((t - gill + up * up * 0.045) / 0.006) ** 2)) * ease(-0.8, -0.5, up) * (1 - ease(0.4, 0.65, up));
  const mouth = Math.exp(-(((up + 0.22 + (1 - t) * 2.4) / 0.09) ** 2)) * ease(0.925, 0.95, t);
  return dark(c, (1 - slit * 0.6) * (1 - mouth * 0.75));
};
export const forked = (x: number, high: number, long: number, color: Tone, edge = 0.7): Piece[] => [1, -1].map((k) => fin([[x + 0.03, 0.03 * k, 0], [x, -0.01 * k, 0]], [[x - long, high * k, 0], [x - long * 0.45, 0.01 * k, 0]], color, { bulge: -0.12, rays: 9, edge }));
export const pair = (x: number, y: number, z: number, long: number, drop: number, wide: number, color: Tone): Piece[] => [-1, 1].map((k) => fin([[x, y, k * z], [x - wide * 0.5, y - 0.03, k * z]], [[x - long * 0.55, y - drop, k * (z + long * 0.6)], [x - long, y - drop * 0.85, k * (z + long * 0.35)]], color, { rays: 7, bulge: 0.12, edge: 0.8 }));
export const onTop = (a: number, b: number, y: readonly [number, number], high: readonly [number, number], back: number, color: Tone, rays = 11, edge = 0.75) => fin([[a, y[0], 0], [b, y[1], 0]], [[a - back, y[0] + high[0], 0], [b - back, y[1] + high[1], 0]], color, { rays, edge });

export const TROUT: readonly Slice[] = [[0, 0.05, -0.05, 0.02], [0.12, 0.07, -0.07, 0.045], [0.35, 0.17, -0.17, 0.1], [0.6, 0.23, -0.23, 0.14], [0.78, 0.2, -0.2, 0.14], [0.9, 0.13, -0.14, 0.1], [0.97, 0.055, -0.085, 0.055], [1, -0.005, -0.03, 0.004]];
export const deep = (k: number, w = 1): Slice[] => TROUT.map(([t, a, b, c]) => [t, a * k, b * k, c * w] as const);
