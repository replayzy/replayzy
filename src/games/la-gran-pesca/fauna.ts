import { blendTone, block, cable, fbm, fin, loft, noise, orb, pill, ring, slab, stone, strut, tone, turned } from '@/game-kit/studio';
import type { Piece, Slice, Tone, Triple } from '@/game-kit/studio';
import { clamp } from '@/game-kit/math';
import type { Species } from './sea';

const step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dark = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
/** Ojos a los dos lados: iris y pupila. */
const eyes = (x: number, y: number, z: number, r: number, iris: string): Piece[] => [-1, 1].flatMap((k) => [
  orb(r, { at: [x, y, k * z], scale: [1, 1, 0.5], color: iris }, 16), orb(r * 0.62, { at: [x + r * 0.08, y, k * (z + r * 0.3)], scale: [1, 1, 0.5], color: '#08090a' }, 14),
]);
/** Lomo oscuro, vientre claro, boca y agalla. */
const skin = (back: string, side: string, belly: string, more: (c: Tone, t: number, up: number, a: number) => Tone = (c) => c, gill = 0.76) => (t: number, up: number, a: number): Tone => {
  const n = (fbm(t * 9 + 20, a * 1.6 + 20, 3) - 0.5) * 0.24;
  let c = blendTone(blendTone(tone(belly), tone(side), step(-0.7, -0.15, up + n)), tone(back), step(0.1, 0.62, up + n));
  c = more(c, t, up, a);
  const slit = Math.exp(-(((t - gill + up * up * 0.045) / 0.006) ** 2)) * step(-0.8, -0.5, up) * (1 - step(0.4, 0.65, up));
  const mouth = Math.exp(-(((up + 0.22 + (1 - t) * 2.4) / 0.09) ** 2)) * step(0.925, 0.95, t);
  return dark(c, (1 - slit * 0.6) * (1 - mouth * 0.75));
};
const forked = (x: number, high: number, long: number, color: Tone, edge = 0.7): Piece[] => [1, -1].map((k) => fin([[x + 0.03, 0.03 * k, 0], [x, -0.01 * k, 0]], [[x - long, high * k, 0], [x - long * 0.45, 0.01 * k, 0]], color, { bulge: -0.12, rays: 9, edge }));
const pair = (x: number, y: number, z: number, long: number, drop: number, wide: number, color: Tone): Piece[] => [-1, 1].map((k) => fin([[x, y, k * z], [x - wide * 0.5, y - 0.03, k * z]], [[x - long * 0.55, y - drop, k * (z + long * 0.6)], [x - long, y - drop * 0.85, k * (z + long * 0.35)]], color, { rays: 7, bulge: 0.12, edge: 0.8 }));
const onTop = (a: number, b: number, y: readonly [number, number], high: readonly [number, number], back: number, color: Tone, rays = 11, edge = 0.75) => fin([[a, y[0], 0], [b, y[1], 0]], [[a - back, y[0] + high[0], 0], [b - back, y[1] + high[1], 0]], color, { rays, edge });

const TROUT: readonly Slice[] = [[0, 0.05, -0.05, 0.02], [0.12, 0.07, -0.07, 0.045], [0.35, 0.17, -0.17, 0.1], [0.6, 0.23, -0.23, 0.14], [0.78, 0.2, -0.2, 0.14], [0.9, 0.13, -0.14, 0.1], [0.97, 0.055, -0.085, 0.055], [1, -0.005, -0.03, 0.004]];
const deep = (k: number, w = 1): Slice[] => TROUT.map(([t, a, b, c]) => [t, a * k, b * k, c * w] as const);

/** Todas miran a +x y miden cerca de 1,5 de largo. */
export const BODIES: Record<Species, () => Piece[]> = {
  sardina: () => [loft(1.35, deep(0.86, 0.85), skin('#24445c', '#a8bcc4', '#e4e8e4', (c, t, up) => dark(c, 1 - 0.5 * step(0.62, 0.9, 1 - Math.abs(((t * 11) % 1) - 0.5) * 2) * Math.exp(-(((up - 0.32) / 0.13) ** 2)) * step(0.72, 0.7, t)))),
    ...forked(-0.64, 0.24, 0.3, tone('#7c8c94')), onTop(0.08, -0.14, [0.17, 0.16], [0.15, 0.05], 0.1, tone('#6c8088'), 8), fin([[-0.2, -0.15, 0], [-0.42, -0.09, 0]], [[-0.28, -0.24, 0], [-0.46, -0.13, 0]], tone('#a4acac'), { rays: 7 }), ...pair(0.28, -0.12, 0.1, 0.2, 0.08, 0.08, tone('#a4b0b4')), ...eyes(0.5, 0.035, 0.077, 0.045, '#c8b878')],
  payaso: () => [loft(1.15, deep(1.35, 1.15), skin('#c4541c', '#dc6c20', '#e08c40', (c, t, up) => {
    const band = (at: number, wide: number) => { const d = Math.abs(t - at - (1 - up * up) * 0.025); return [step(wide + 0.018, wide + 0.006, d), step(wide + 0.008, wide - 0.004, d)] as const; };
    return ([[0.74, 0.045], [0.42, 0.04], [0.1, 0.03]] as const).reduce<Tone>((had, [at, wide]) => { const [black, white] = band(at, wide); return blendTone(blendTone(had, tone('#141414'), black), tone('#ece8dc'), white); }, c);
  })), fin([[-0.52, 0.09, 0], [-0.52, -0.09, 0]], [[-0.86, 0.2, 0], [-0.86, -0.2, 0]], tone('#d4642c'), { bulge: 0.16, rays: 9, edge: 0.35 }), onTop(0.24, -0.34, [0.27, 0.17], [0.13, 0.17], 0.1, tone('#d4601c'), 13, 0.3), fin([[0, -0.29, 0], [-0.34, -0.17, 0]], [[-0.14, -0.44, 0], [-0.48, -0.3, 0]], tone('#d4601c'), { rays: 9, edge: 0.3 }), ...pair(0.18, -0.06, 0.15, 0.3, 0.1, 0.14, tone('#d8702c')), ...eyes(0.4, 0.06, 0.1, 0.05, '#c86820')],
  dorada: () => [loft(1.5, deep(1.45, 1.05).map(([t, a, b, w]) => [t, a * 1.06, b * 0.92, w] as const), skin('#4c5c60', '#a8b0a8', '#e0dccc', (c, t, up) => blendTone(dark(c, 0.92 + 0.12 * Math.sin(up * 42)), tone('#d8a838'), Math.exp(-(((t - 0.885) / 0.022) ** 2)) * step(0.05, 0.4, up)))),
    ...forked(-0.72, 0.36, 0.36, tone('#6c7474')), onTop(0.2, -0.5, [0.35, 0.16], [0.17, 0.1], 0.08, tone('#747c78'), 17), fin([[-0.15, -0.26, 0], [-0.5, -0.12, 0]], [[-0.24, -0.38, 0], [-0.56, -0.22, 0]], tone('#8c908c'), { rays: 9 }), ...pair(0.26, -0.12, 0.13, 0.42, 0.14, 0.09, tone('#a4a498')), ...eyes(0.51, 0.09, 0.1, 0.058, '#c0a44c')],
  espada: () => [loft(2, deep(0.95, 1.05).map(([t, a, b, w]) => [t * 0.98, a, b, w] as const), skin('#1c3048', '#4c6880', '#ccd4d4', (c) => c, 0.8)), turned([[0.045, 0], [0.034, 0.3], [0.018, 0.75], [0, 1]], { at: [0.92, -0.01, 0], turn: [0, 0, -Math.PI / 2], scale: [0.5, 1, 1], color: '#3c4c5c' }, 14),
    ...forked(-0.96, 0.52, 0.34, tone('#24384c')), fin([[0.42, 0.18, 0], [0.12, 0.2, 0]], [[0.16, 0.62, 0], [0.06, 0.34, 0]], tone('#24384c'), { bulge: -0.1 }), fin([[-0.42, -0.14, 0], [-0.6, -0.09, 0]], [[-0.62, -0.32, 0], [-0.68, -0.14, 0]], tone('#34485c')), ...pair(0.4, -0.13, 0.12, 0.46, 0.22, 0.09, tone('#2c4054')), ...eyes(0.77, 0.03, 0.1, 0.05, '#4c6474')],
  tiburon: () => [loft(2.2, [[0, 0.05, -0.05, 0.03], [0.12, 0.08, -0.07, 0.06], [0.35, 0.18, -0.16, 0.15], [0.6, 0.27, -0.24, 0.23], [0.8, 0.22, -0.21, 0.21], [0.92, 0.13, -0.1, 0.14], [1, 0.03, 0.0, 0.012]], (t, up, a) => {
    const n = (fbm(t * 7 + 20, a + 20, 3) - 0.5) * 0.3;
    const c = blendTone(tone('#d8dcd8'), tone('#566670'), step(-0.32, -0.12, up + n));
    const slits = [0.7, 0.722, 0.744, 0.766].reduce((sum, at) => sum + Math.exp(-(((t - at) / 0.004) ** 2)), 0) * step(-0.45, -0.3, up) * (1 - step(0.25, 0.4, up));
    const mouth = Math.exp(-(((up + 0.62 + (0.93 - t) * 1.2) / 0.1) ** 2)) * step(0.83, 0.87, t) * (1 - step(0.94, 0.96, t));
    return dark(c, (1 - slits * 0.7) * (1 - mouth * 0.85));
  }), fin([[0.3, 0.25, 0], [-0.08, 0.21, 0]], [[-0.1, 0.66, 0], [-0.18, 0.34, 0]], tone('#4c5c66'), { bulge: -0.08, edge: 0.85 }), fin([[-1.06, 0.05, 0], [-1.09, -0.02, 0]], [[-1.52, 0.56, 0], [-1.32, 0.1, 0]], tone('#4c5c66'), { bulge: -0.1, edge: 0.8 }), fin([[-1.06, -0.03, 0], [-1.09, 0.03, 0]], [[-1.3, -0.32, 0], [-1.28, 0.06, 0]], tone('#4c5c66'), { bulge: -0.1 }), ...pair(0.36, -0.13, 0.19, 0.66, 0.24, 0.3, tone('#50606a')), ...pair(-0.42, -0.12, 0.09, 0.26, 0.1, 0.12, tone('#50606a')), onTop(-0.66, -0.78, [0.09, 0.07], [0.09, 0.03], 0.07, tone('#4c5c66'), 4), ...eyes(0.86, 0.05, 0.14, 0.032, '#1c2024')],
  globo: () => [loft(1.25, [[0, 0.05, -0.05, 0.04], [0.12, 0.09, -0.09, 0.07], [0.28, 0.27, -0.32, 0.25], [0.52, 0.42, -0.5, 0.42], [0.74, 0.36, -0.42, 0.38], [0.9, 0.2, -0.18, 0.2], [0.97, 0.09, -0.08, 0.08], [1, 0.03, -0.03, 0.01]], (t, up, a) => {
    const spot = step(0.56, 0.66, noise(t * 13 + 5, a * 3.2 + 9));
    const c = blendTone(tone('#ece4cc'), blendTone(tone('#c0a058'), tone('#54432a'), spot), step(-0.25, 0.1, up));
    return dark(c, 1 - step(0.965, 0.985, t) * 0.6);
  }), ...Array.from({ length: 120 }, (_, i) => { const u = 1 - (2 * (i + 0.5)) / 120; const a = i * 2.399; const w = Math.sqrt(1 - u * u); const [x, y, z] = [Math.cos(a) * w * 0.38, -0.03 + u * 0.44, Math.sin(a) * w * 0.4]; return strut([x, y, z], [x * 1.2 - 0.03, y * 1.18, z * 1.2], 0.007, '#d8ccac'); }), fin([[-0.6, 0.05, 0], [-0.6, -0.05, 0]], [[-0.86, 0.13, 0], [-0.86, -0.13, 0]], tone('#b89c5c'), { rays: 7 }), onTop(-0.3, -0.44, [0.24, 0.14], [0.14, 0.12], 0.14, tone('#b89c5c'), 6), ...[-1, 1].map((k) => fin([[0.14, 0.06, k * 0.4], [0.1, -0.12, k * 0.4]], [[-0.04, 0.14, k * 0.6], [-0.08, -0.16, k * 0.58]], tone('#c8b070'), { rays: 7 })), ...eyes(0.4, 0.16, 0.25, 0.085, '#c89c34')],
  farol: () => [loft(1.3, [[0, 0.06, -0.06, 0.05], [0.14, 0.12, -0.12, 0.09], [0.36, 0.3, -0.32, 0.25], [0.62, 0.42, -0.44, 0.36], [0.84, 0.34, -0.42, 0.33], [0.95, 0.2, -0.36, 0.25], [1, 0.08, -0.3, 0.12]], (t, up, a) => dark(blendTone(tone('#4c3c38'), tone('#241c20'), fbm(t * 8 + 9, a * 2 + 9, 4)), 1 - step(0.86, 0.9, t) * Math.exp(-(((up + 0.12) / 0.34) ** 2)) * 0.92)),
    ...Array.from({ length: 22 }, (_, i) => { const a = ((i % 11) / 10 - 0.5) * 2.1; const low = i > 10; const [x, z] = [0.44 + Math.cos(a) * 0.17, Math.sin(a) * 0.29]; return strut([x, low ? -0.23 : 0.14, z], [x + 0.015, low ? -0.05 - (i % 3) * 0.035 : -0.05 + (i % 3) * 0.035, z * 0.97], 0.011, '#d8d4c0'); }),
    cable([[0.36, 0.38, 0], [0.42, 0.72, 0], [0.62, 0.82, 0], [0.8, 0.64, 0]], 0.014, { color: '#3c3034' }), ...Array.from({ length: 5 }, (_, i) => strut([-0.1 - i * 0.07, 0.34 - i * 0.05, 0], [-0.16 - i * 0.08, 0.46 - i * 0.05, 0], 0.011, '#2c2428')), fin([[-0.62, 0.06, 0], [-0.62, -0.06, 0]], [[-0.94, 0.24, 0], [-0.94, -0.24, 0]], tone('#3c3034'), { rays: 7, edge: 1.4 }), ...pair(0, -0.1, 0.33, 0.24, 0.03, 0.12, tone('#3c3034')), ...eyes(0.36, 0.22, 0.26, 0.045, '#8c9c9c')],
  calamar: () => [loft(1.5, [[0, 0.17, -0.17, 0.17], [0.1, 0.2, -0.2, 0.2], [0.4, 0.21, -0.21, 0.21], [0.75, 0.13, -0.13, 0.13], [1, 0, 0, 0.004]], (t, up, a) => blendTone(tone('#dcb0a0'), tone('#8c3428'), clamp(step(0.45, 0.7, noise(t * 34, a * 8 + 20)) * 0.7 + step(-0.4, 0.8, up) * 0.45, 0, 1)), { at: [0.45, 0, 0] }),
    ...[-1, 1].map((k) => fin([[1.16, 0, k * 0.02], [0.66, 0, k * 0.11]], [[1.0, 0.02, k * 0.2], [0.74, 0.02, k * 0.52]], tone('#b05c4c'), { bulge: 0.35, rays: 5 })), stone(0.19, 0.05, 3, 5, { at: [-0.42, 0, 0], scale: [1.05, 0.88, 0.92], color: '#b46c5c' }),
    ...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.3; const [y, z] = [Math.sin(a), Math.cos(a)]; return cable([[-0.52, y * 0.1, z * 0.1], [-0.78, y * 0.17, z * 0.17], [-1.02, y * 0.12 + 0.03, z * 0.18], [-1.2 - (i % 3) * 0.06, y * 0.18, z * 0.12]], 0.03, { color: i % 2 ? '#b46c5c' : '#a45848' }); }),
    ...[-1, 1].flatMap((k) => [cable([[-0.52, 0, k * 0.06], [-1, -0.06, k * 0.12], [-1.4, 0.03, k * 0.08], [-1.68, -0.02, k * 0.1]], 0.017, { color: '#c48474' }), pill(0.034, 0.13, { at: [-1.74, -0.02, k * 0.1], turn: [0, 0, 1.4], color: '#c48474' })]), ...eyes(-0.4, 0.03, 0.155, 0.075, '#c8b88c')],
  tortuga: () => [
    loft(1.2, [[0, 0.02, -0.03, 0.02], [0.08, 0.1, -0.06, 0.18], [0.3, 0.23, -0.1, 0.38], [0.6, 0.28, -0.11, 0.46], [0.85, 0.19, -0.09, 0.34], [1, 0.05, -0.03, 0.06]], (t, up, a) => {
      if (up < -0.08) return tone('#d8c890');
      const [x, z] = [t * 5.2, Math.cos(a) * 1.7];
      const cell = (n: number) => Math.abs(((n % 1) + 1) % 1 - 0.5);
      const seam = Math.max(step(0.42, 0.48, cell(x + Math.round(z) * 0.5)), step(0.42, 0.48, cell(z + 0.5)));
      return dark(blendTone(blendTone(tone('#4c4424'), tone('#94743c'), fbm(t * 14 + 9, a * 5 + 9, 3)), tone('#c8b478'), seam * 0.75), 1);
    }),
    loft(0.44, [[0, 0.08, -0.08, 0.07], [0.35, 0.11, -0.1, 0.1], [0.7, 0.11, -0.09, 0.09], [0.93, 0.05, -0.07, 0.05], [1, 0, -0.04, 0.01]], (t, up, a) => blendTone(tone('#d0c490'), tone('#5c5c34'), step(-0.2, 0.1, up) * (0.55 + noise(t * 12, a * 4 + 20) * 0.6)), { at: [0.76, 0.03, 0] }, [24, 16]),
    ...[-1, 1].flatMap((k) => [fin([[0.46, -0.02, k * 0.34], [0.2, -0.04, k * 0.4]], [[0.06, -0.24, k * 1.0], [-0.12, -0.2, k * 0.86]], tone('#7c7444'), { bulge: 0.14, rays: 5, edge: 1.25 }), fin([[-0.34, -0.03, k * 0.26], [-0.5, -0.03, k * 0.15]], [[-0.7, -0.1, k * 0.46], [-0.78, -0.09, k * 0.28]], tone('#7c7444'), { bulge: 0.2, rays: 4, edge: 1.2 })]), ...eyes(0.84, 0.07, 0.08, 0.026, '#3c3420')],
  bota: () => [
    loft(0.62, [[0, 0.27, -0.29, 0.21], [0.3, 0.23, -0.25, 0.19], [0.8, 0.21, -0.22, 0.17], [1, 0.22, -0.24, 0.18]], (t, _, a) => dark(blendTone(tone('#6c4c30'), tone('#3c3420'), fbm(t * 5 + 9, a * 2 + 9, 4)), t > 0.94 ? 0.6 : 1), { at: [-0.16, 0.12, 0], turn: [0, 0, Math.PI / 2] }, [24, 24]),
    loft(0.86, [[0, 0.14, -0.13, 0.12], [0.2, 0.24, -0.15, 0.17], [0.5, 0.14, -0.15, 0.16], [0.8, 0.06, -0.15, 0.17], [1, -0.05, -0.12, 0.05]], (t, up, a) => dark(blendTone(tone('#64472c'), tone('#34301c'), fbm(t * 6 + 3, a * 2 + 9, 4)), 1 + up * 0.1), { at: [0.06, -0.26, 0] }, [28, 20]),
    slab(0.88, 0.05, 0.32, 0.02, { at: [0.06, -0.425, 0], color: '#201c18' }), slab(0.24, 0.1, 0.29, 0.02, { at: [-0.23, -0.48, 0], color: '#201c18' }), ...[0, 1, 2, 3].map((i) => strut([0.02 + i * 0.05, 0.04 - i * 0.055, -0.07], [0.05 + i * 0.05, 0.03 - i * 0.055, 0.07], 0.011, '#a89468')), cable([[0.05, 0.04, 0.06], [0.16, 0.1, 0.14], [0.24, -0.02, 0.18]], 0.01, { color: '#a89468' }), ...[0, 1, 2, 3, 4].map((i) => stone(0.035 + (i % 2) * 0.015, 0.4, i, 2, { at: [-0.3 + i * 0.11, -0.1 - (i % 3) * 0.1, 0.17], color: '#b8b4a0' }))],
  cofre: () => [
    ...[0, 1, 2, 3].map((i) => slab(1, 0.12, 0.62, 0.012, { at: [0, -0.34 + i * 0.124, 0], color: i % 2 ? '#5c4028' : '#6c4c30' })), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return slab(1, 0.05, 0.17, 0.012, { at: [0, 0.1 + Math.sin(a) * 0.24, Math.cos(a) * 0.28], turn: [Math.PI / 2 - a, 0, 0], color: i % 2 ? '#5c4028' : '#64462c' }); }),
    ...[-0.4, 0, 0.4].flatMap((x) => [slab(0.075, 0.52, 0.66, 0.01, { at: [x, -0.15, 0], color: '#54483c' }), ring(0.31, 0.022, { at: [x, 0.1, 0], turn: [0, Math.PI / 2, 0], scale: [1, 0.88, 1.7], color: '#54483c' }, Math.PI), ...[-0.3, -0.05].flatMap((y) => [-1, 1].map((k) => orb(0.018, { at: [x, y, k * 0.335], color: '#8c7c5c' }, 8)))]), slab(0.17, 0.2, 0.05, 0.015, { at: [0, 0.06, 0.34], color: '#b08c3c' }), block(0.03, 0.07, 0.02, { at: [0, 0.03, 0.367], color: '#141210' }), ...[-1, 1].map((k) => ring(0.07, 0.014, { at: [k * 0.53, -0.1, 0], turn: [0, Math.PI / 2, 0], color: '#8c7040' })), ...[0, 1, 2, 3, 4, 5].map((i) => stone(0.045 + (i % 3) * 0.018, 0.4, i, 2, { at: [-0.45 + i * 0.17, -0.34 + (i % 2) * 0.05, 0.31], color: '#a8a890' })), cable([[-0.5, 0.2, 0.2], [-0.42, 0.36, 0.1], [-0.2, 0.36, 0.05], [-0.12, 0.3, 0.24]], 0.02, { color: '#4c5c30' })],
  leviatan: () => {
    const crest = (n: number, at: (i: number) => Triple, high: number) => Array.from({ length: n }, (_, i) => { const [x, y, z] = at(i / (n - 1)); return fin([[x + 0.05, y, z], [x - 0.05, y, z]], [[x - 0.1, y + high * (0.6 + Math.sin((i / (n - 1)) * Math.PI) * 0.6), z], [x - 0.12, y + high * 0.4, z]], tone('#3c5444'), { rays: 2, edge: 1.5 }); });
    return [loft(2.5, [[0, 0.02, -0.02, 0.015], [0.12, 0.07, -0.07, 0.055], [0.35, 0.2, -0.2, 0.17], [0.55, 0.29, -0.3, 0.25], [0.72, 0.24, -0.25, 0.21], [0.82, 0.22, -0.2, 0.19], [0.92, 0.12, -0.1, 0.13], [1, 0.03, -0.02, 0.03]], (t, up, a) => {
      const c = blendTone(blendTone(tone('#a8a478'), tone('#34584c'), step(-0.5, -0.1, up)), tone('#14282c'), step(0, 0.6, up + (fbm(t * 12 + 9, a * 3 + 9, 4) - 0.5) * 0.9));
      return dark(c, 0.85 + noise(t * 60, a * 9 + 20) * 0.3);
    }), loft(0.62, [[0, 0.02, -0.08, 0.13], [0.5, 0.02, -0.09, 0.12], [1, 0, -0.03, 0.03]], (_, up) => (up > 0.4 ? tone('#6c3438') : tone('#8c8c68')), { at: [0.9, -0.17, 0], turn: [0, 0, -0.24] }, [20, 16]),
      ...Array.from({ length: 26 }, (_, i) => { const t = (i >> 1) / 12; const k = i % 2 ? 1 : -1; const x = 0.72 + t * 0.48; return strut([x, -0.02 - t * 0.02, k * (0.15 - t * 0.11)], [x + 0.015, -0.12 - (i % 3) * 0.015, k * (0.15 - t * 0.11)], 0.011, '#dcd8c4'); }),
      ...crest(17, (t) => [0.62 - t * 1.6, 0.25 - (t - 0.2) ** 2 * 0.26, 0], 0.2), ...pair(0.3, -0.16, 0.2, 0.7, 0.3, 0.28, tone('#2c4840')), ...pair(-0.48, -0.1, 0.11, 0.42, 0.18, 0.18, tone('#2c4840')), fin([[-1.0, 0.07, 0], [-1.24, 0, 0]], [[-1.36, 0.36, 0], [-1.72, 0.12, 0]], tone('#2c4840'), { rays: 9 }), fin([[-1.0, -0.07, 0], [-1.24, 0, 0]], [[-1.3, -0.24, 0], [-1.72, 0.1, 0]], tone('#2c4840'), { rays: 9 }), ...eyes(0.8, 0.12, 0.15, 0.042, '#c8a030')];
  },
};
/** Partes que brillan solas. */
export const GLOWS: Partial<Record<Species, () => Piece[]>> = {
  farol: () => [orb(0.055, { at: [0.8, 0.6, 0], color: '#a8f0dc' }, 14)],
  leviatan: () => Array.from({ length: 22 }, (_, i) => orb(0.014, { at: [0.6 - (i >> 1) * 0.15, -0.06 - Math.sin((i >> 1) * 0.28) * 0.05, (i % 2 ? 1 : -1) * (0.245 - Math.abs((i >> 1) - 3) * 0.018)], color: '#6cd8c8' }, 8)),
};
