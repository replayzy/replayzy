import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Material } from 'three';
import { blendMax, blendMin, blendTone, brick, cable, cut, egg, fbm, melt, noise, orb, piece, ring, rod, sculpt, slab, spike, strut, surface, tinted, tone, tube, turned } from '@/game-kit/studio';
import type { Piece, Tone, Triple } from '@/game-kit/studio';

export type Layer = { pieces: Piece[]; material: Material; tint?: boolean; shadow?: boolean };
const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
const HALF = Math.PI / 2;
export const brass = () => new MeshStandardMaterial({ color: '#c89c50', roughness: 0.28, metalness: 0.92, vertexColors: true });
export const paint = (roughness = 0.5, metalness = 0, extra: object = {}) => new MeshPhysicalMaterial({ roughness, metalness, vertexColors: true, ...extra });
const glass = () => paint(0.03, 0, { color: '#d8e8ec', transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false });
/** Mármol veteado. */
export const marble = (name: string, light: string, vein: string) => surface(name, {
  size: 512, height: () => 0.5, depth: 0,
  color: (u, v) => { const w = fbm(u * 4, v * 4, 5, { period: 4 }); const line = Math.abs(Math.sin((u + v) * Math.PI * 2 + w * 9)); return blendTone(tone(vein), tone(light), Math.min(1, 0.2 + line * 2.6)); },
});
const stone = () => { const { map } = marble('museo-marmol', '#dcd8cc', '#a8a498'); return paint(0.36, 0, { map, clearcoat: 0.25 }); };
/** Peana con su cartela. */
const plinth = (h: number, w = 0.92): Layer[] => [
  { pieces: [slab(w + 0.1, 0.08, w + 0.1, 0.015, { at: [0, 0.04, 0] }), slab(w, h - 0.12, w, 0.012, { at: [0, h / 2, 0] }), slab(w + 0.06, 0.05, w + 0.06, 0.015, { at: [0, h - 0.03, 0] })], material: paint(0.6, 0, { color: '#4c4844' }) },
  { pieces: [slab(0.32, 0.1, 0.015, 0.004, { at: [0, h * 0.62, w / 2 + 0.004] })], material: brass() },
];
const raise = (h: number, layers: Layer[]): Layer[] => layers.map((layer) => ({ ...layer, pieces: layer.pieces.map((p) => p.translate(0, h, 0)) }));

/** Busto clásico con rizos y manto. */
const bust = (): Layer[] => [...plinth(0.62), ...raise(0.62, [{ pieces: [piece(sculpt('museo-busto', (x, y, z) => {
  const s = Math.abs(x);
  let d = blendMin(egg([0, 0.98, -0.01], [0.17, 0.225, 0.2])(x, y, z), egg([0, 0.85, 0.06], [0.115, 0.13, 0.12])(x, y, z), 0.06);
  d = blendMin(d, tube([0, 1.0, 0.185], [0, 0.915, 0.235], 0.017, 0.03)(x, y, z), 0.025);
  d = blendMin(d, tube([0.02, 1.025, 0.168], [0.115, 1.03, 0.13], 0.02, 0.018)(s, y, z), 0.02);
  d = blendMax(d, -egg([0.063, 0.985, 0.2], [0.032, 0.02, 0.03])(s, y, z), 0.02); d = Math.min(d, egg([0.063, 0.984, 0.158], [0.024, 0.018, 0.02])(s, y, z));
  d = blendMin(d, tube([-0.04, 0.862, 0.168], [0.04, 0.862, 0.168], 0.017)(x, y, z), 0.014); d = blendMin(d, egg([0, 0.79, 0.14], [0.05, 0.045, 0.045])(x, y, z), 0.03);
  d = blendMin(d, egg([0.172, 0.95, -0.01], [0.022, 0.05, 0.032])(s, y, z), 0.012);
  const a = Math.atan2(x, z);
  const hair = Math.max(egg([0, 1.03, -0.035], [0.2, 0.225, 0.215])(x, y, z) - Math.sin(a * 11 + Math.sin(y * 40) * 1.2) * Math.sin(y * 52 + a * 3) * 0.018, 0.9 - y + (z > 0.02 ? 0.17 + (z - 0.02) * 0.6 : 0));
  d = blendMin(d, hair, 0.012);
  d = blendMin(d, tube([0, 0.82, -0.02], [0, 0.56, 0], 0.092, 0.115)(x, y, z), 0.05);
  let body = melt(0.1, tube([0.1, 0.5, 0], [0.3, 0.45, -0.01], 0.12, 0.13), egg([0, 0.36, 0.03], [0.3, 0.24, 0.17]))(s, y, z);
  body = Math.max(body, 0.2 - y + s * s * 0.6); body -= Math.sin((x * 0.8 + y) * 48 + z * 9) * 0.011 * (x + y * 0.4 < 0.3 ? 1 : 0);
  return Math.min(blendMin(d, body, 0.03), blendMax(Math.hypot(x, z) - 0.1 - Math.abs(y - 0.12) * 0.6, Math.abs(y - 0.12) - 0.12, 0.01));
}, [-0.48, -0.01, -0.28], [0.48, 1.3, 0.32], 0.0155).clone())], material: stone() }])];
/** Ánfora griega de figuras negras. */
const amphora = (): Layer[] => {
  const outline = [[0, 0], [0.13, 0], [0.13, 0.04], [0.06, 0.08], [0.13, 0.2], [0.29, 0.5], [0.33, 0.72], [0.27, 0.9], [0.12, 1.0], [0.1, 1.18], [0.17, 1.25], [0.15, 1.27], [0.08, 1.2]] as const;
  const clay = (x: number, y: number, z: number): Tone => { const a = Math.atan2(x, z); const orange = tone('#b0562c'); const black = tone('#1c1614'); const key = (((a * 9 + 40) % 1) > 0.5) !== (((y * 26) % 1) > 0.5); if (y < 0.2 || y > 1.02) return black; if ((y > 0.84 && y < 0.93) || (y > 0.36 && y < 0.42)) return key ? black : orange; if (y > 0.93 || y < 0.36) return Math.sin(a * 16) > 0.2 ? black : orange; const f = Math.sin(a * 3); return Math.hypot(f * 0.5 - 0.12, (y - 0.74) * 5) < 0.17 || Math.hypot(f * 0.42 - 0.05, (y - 0.58) * 3.2) < 0.26 || Math.abs(Math.sin(a * 3 + (y - 0.5) * 6) - 0.75) < 0.05 ? black : times(orange, 0.9 + noise(a * 9, y * 9, 3) * 0.2); };
  return [...plinth(0.5), ...raise(0.5, [{ pieces: [piece(tinted(turned(outline.flatMap((p, i) => { const q = outline[i + 1]; return q ? [0, 0.2, 0.4, 0.6, 0.8].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as const) : [p]; }), {}, 64), clay).clone(), {}, true)].map((g, i) => { if (i === 0) { const spot = g.getAttribute('position'); const color = g.getAttribute('color'); for (let n = 0; n < spot.count; n++) color.setXYZ(n, ...clay(spot.getX(n), spot.getY(n), spot.getZ(n))); } return g; }), material: paint(0.32, 0, { clearcoat: 0.4 }) }, { pieces: [-1, 1].map((k) => cable([[k * 0.09, 1.16, 0], [k * 0.22, 1.2, 0], [k * 0.29, 1.05, 0], [k * 0.27, 0.88, 0]], 0.024, { color: '#1c1614' })), material: paint(0.35) }])];
};
/** Sarcófago de pie, con rayas de oro y lapislázuli. */
const sarcophagus = (): Layer[] => {
  const shape = () => sculpt('museo-sarcofago', (x, y, z) => {
    const s = Math.abs(x);
    const wide = y < 1.25 ? 0.24 + Math.min(1, y / 1.1) * 0.13 : 0.37 - (y - 1.25) * 0.5;
    let d = blendMax(blendMax(Math.max((Math.hypot(s / wide, (z + 0.02) / 0.24) - 1) * 0.24, y - 1.95), 0.02 - y, 0.03), -z - 0.18, 0.02);
    d = blendMin(d, egg([0, 1.6, 0.06], [0.25, 0.32, 0.22])(x, y, z), 0.06); d = blendMin(d, egg([0, 1.58, 0.2], [0.135, 0.18, 0.11])(x, y, z), 0.012);
    d = blendMin(d, tube([0, 1.62, 0.31], [0, 1.55, 0.335], 0.012, 0.02)(x, y, z), 0.015); d = blendMin(d, tube([0, 1.43, 0.27], [0, 1.27, 0.3], 0.024, 0.032)(x, y, z), 0.012);
    d = blendMin(d, tube([0.16, 1.45, 0.17], [0.15, 1.1, 0.23], 0.065, 0.05)(s, y, z), 0.015);
    d = blendMin(d, tube([0.27, 1.06, 0.14], [0.03, 1.1, 0.27], 0.055, 0.045)(s, y, z), 0.02);
    return blendMin(d, brick([0, 0.1, 0.08], [0.25, 0.1, 0.22], 0.04)(x, y, z), 0.03);
  }, [-0.46, -0.02, -0.26], [0.46, 2.0, 0.4], 0.0185);
  const paintIt = (x: number, y: number, z: number): Tone => {
    const [gold, blue, red] = [tone('#cc9434'), tone('#1c4474'), tone('#94341c')];
    const s = Math.abs(x);
    if (Math.hypot(s / 0.135, (y - 1.58) / 0.175) < 0.95 && z > 0.2) { if (Math.abs(y - 1.625 + s * 0.05) < 0.012 && s > 0.02 && s < 0.1) return tone('#14100c'); if (Math.abs(y - 1.665) < 0.008 && s > 0.02 && s < 0.1) return blue; return gold; }
    if (y > 1.1 && (y > 1.3 || (s > 0.08 && z > 0.14))) return Math.sin(y * 88) > 0 ? gold : blue;
    if (y > 1.12) return [gold, blue, red, gold][Math.floor(Math.hypot(x, y - 1.42) * 26) % 4]!;
    if (Math.abs(s - 0.05) < 0.007 || Math.abs((y * 5) % 1) < 0.07) return gold;
    if (s < 0.05) return noise(x * 60, y * 46, 3) > 0.52 ? tone('#28180c') : tone('#dcc088');
    return Math.sin(y * 62) * Math.sin(s * 62) > 0.1 ? blue : (Math.floor(y * 10) % 2 ? red : gold);
  };
  return [...plinth(0.22, 1), ...raise(0.22, [{ pieces: [piece(tinted(shape(), paintIt).clone())].map((g) => { const [spot, color] = [g.getAttribute('position'), g.getAttribute('color')]; for (let i = 0; i < spot.count; i++) color.setXYZ(i, ...paintIt(spot.getX(i), spot.getY(i), spot.getZ(i))); return g; }), material: paint(0.36, 0.35, { clearcoat: 0.3 }) }])];
};
/** Obelisco de granito con inscripciones. */
const obelisk = (): Layer[] => [...plinth(0.4, 0.8), ...raise(0.4, [{ pieces: [piece(rod(0.17, 0.27, 1.9, { at: [0, 0.95, 0], turn: [0, Math.PI / 4, 0] }, 4)), rod(0.001, 0.17, 0.26, { at: [0, 2.03, 0], turn: [0, Math.PI / 4, 0], color: '#d8b060' }, 4)], material: paint(0.4, 0, { color: '#94604c', map: marble('museo-granito', '#c8b0a0', '#7c6458').map }) }, { pieces: Array.from({ length: 13 }, (_, i) => { const y = 0.25 + i * 0.125; const z = 0.196 - y * 0.038; return i % 3 === 0 ? ring(0.034, 0.007, { at: [0, y, z] }) : i % 3 === 1 ? slab(0.1, 0.014, 0.01, 0.003, { at: [0, y, z] }) : cut([[-0.03, -0.035], [0.03, -0.035], [0.012, 0.035], [-0.012, 0.035]], 0.01, 0, { at: [0, y, z] }); }), material: paint(0.6, 0, { color: '#2c1c18' }) }])];
/** Esqueleto de terópodo, vértebra a vértebra. */
const skeleton = (): Layer[] => {
  const spine = (t: number): Triple => [-1.5 + t * 2.55, 1.0 + Math.sin(t * 2.7) * 0.22 + (t > 0.78 ? (t - 0.78) * 2.1 : 0), Math.sin(t * 3) * 0.05];
  const bones: Piece[] = [];
  for (let i = 0; i < 44; i++) { const t = i / 43; const [x, y, z] = spine(t); const r = 0.018 + 0.034 * Math.sin(Math.min(1, t * 1.35) * 2.3); bones.push(slab(0.044, r * 1.9, r * 1.7, 0.008, { at: [x, y, z] }), slab(0.018, r * 2.4, 0.012, 0.004, { at: [x - 0.012, y + r * 1.7, z], turn: [0, 0, 0.3] })); }
  for (let i = 0; i < 11; i++) { const [x, y, z] = spine(0.52 + i * 0.026); const s = 0.6 + Math.sin((i / 10) * 3.14) * 0.5; for (const k of [-1, 1]) bones.push(cable([[x, y, z], [x, y - 0.06 * s, z + k * 0.19 * s], [x + 0.03, y - 0.28 * s, z + k * 0.22 * s], [x + 0.09, y - 0.44 * s, z + k * 0.07]], 0.0135)); }
  for (const k of [-1, 1]) {
    const step = k * 0.17;
    bones.push(cable([[-0.36, 1.2, k * 0.05], [-0.2, 1.28, k * 0.1], [0.0, 1.24, k * 0.06]], 0.04), strut([-0.2, 1.17, k * 0.13], [0.04 + step, 0.76, k * 0.19], 0.04), strut([0.04 + step, 0.76, k * 0.19], [-0.2 + step, 0.36, k * 0.2], 0.029), strut([-0.2 + step, 0.36, k * 0.2], [-0.08 + step, 0.07, k * 0.2], 0.024), orb(0.052, { at: [0.04 + step, 0.76, k * 0.19] }, 12), orb(0.04, { at: [-0.2 + step, 0.36, k * 0.2] }, 12));
    for (const a of [-0.4, 0, 0.4]) bones.push(cable([[-0.08 + step, 0.07, k * 0.2], [0.03 + step, 0.045, k * 0.2 + a * 0.12], [0.14 + step, 0.018, k * 0.2 + a * 0.3]], 0.0145), spike(0.015, 0.06, { at: [0.17 + step, 0.018, k * 0.2 + a * 0.36], turn: [0, 0, -HALF - 0.2] }, 7));
    bones.push(strut([0.6, 1.06, k * 0.14], [0.68, 0.9, k * 0.16], 0.015), strut([0.68, 0.9, k * 0.16], [0.79, 0.95, k * 0.15], 0.012));
  }
  const skull = sculpt('museo-craneo', (x, y, z) => {
    const s = Math.abs(z);
    let d = blendMin(egg([0.0, 0.02, 0], [0.14, 0.13, 0.095])(x, y, z), brick([0.23, -0.01, 0], [0.18, 0.075 - x * 0.05, 0.062], 0.03)(x, y, z), 0.05);
    for (const [a, b, r] of [[0.03, 0.045, 0.045], [0.17, 0.01, 0.048], [0.35, 0.01, 0.02], [-0.085, 0.01, 0.036]] as const) d = blendMax(d, r - Math.hypot(x - a, y - b, (s - 0.09) * 0.45), 0.012);
    d = Math.min(d, tube([-0.06, -0.12, 0.08], [0.36, -0.145, 0.03], 0.034, 0.024)(x, y, s));
    const tooth = ((x * 27) % 1 + 1) % 1 - 0.5;
    return x > 0.08 && x < 0.4 ? Math.min(d, Math.max(Math.abs(tooth) / 27 - 0.011 + Math.abs(y + 0.087) * 0.16, Math.abs(y + 0.09) - 0.042, Math.abs(s - 0.058 + x * 0.04) - 0.009)) : d;
  }, [-0.17, -0.2, -0.13], [0.43, 0.17, 0.13], 0.0105);
  bones.push(piece(skull.clone(), { at: [1.12, 1.67, 0.02], turn: [0, 0, -0.12], scale: 1.12 }));
  const ivory = surface('museo-hueso', { size: 256, depth: 3, height: (u, v) => fbm(u * 6, v * 6, 4, { period: 6 }), color: (_, __, h) => blendTone(tone('#7c5c3c'), tone('#dcc8a0'), Math.min(1, h * 1.5)) });
  return [{ pieces: [slab(2.9, 0.22, 1.1, 0.03, { at: [0, 0.11, 0] })], material: paint(0.7, 0, { color: '#3c342c' }) }, ...raise(0.22, [{ pieces: bones, material: paint(0.62, 0, { map: ivory.map, normalMap: ivory.normalMap }) }, { pieces: [rod(0.014, 0.014, 1.2, { at: [-0.75, 0.6, 0] }, 8), rod(0.014, 0.014, 1.15, { at: [0.5, 0.58, 0] }, 8)], material: paint(0.4, 0.8, { color: '#38383c' }) }])];
};
/** Amonites pulido en su soporte. */
const ammonite = (): Layer[] => [...plinth(0.6), ...raise(0.6, [{ pieces: Array.from({ length: 74 }, (_, i) => { const a = i * 0.235; const r = 0.035 * Math.exp(a * 0.145); const w = r * 0.46; return ring(w * 0.72, w * 0.36, { at: [Math.cos(a) * r, 0.52 + Math.sin(a) * r, 0], turn: [HALF, a, 0, ] as Triple, scale: [1, 1, 1], color: i % 2 ? '#a87c54' : '#6c4c34' }); }), material: paint(0.25, 0.1, { clearcoat: 0.8 }) }, { pieces: [cable([[-0.2, 0, 0], [-0.18, 0.14, 0.05], [0, 0.18, 0.05], [0.18, 0.14, 0.05], [0.2, 0, 0]], 0.018)], material: brass() }])];
/** Cápsula espacial tostada por la reentrada. */
const capsule = (): Layer[] => [{ pieces: [slab(1.7, 0.2, 1.7, 0.03, { at: [0, 0.1, 0] })], material: paint(0.6, 0, { color: '#2c2e34' }) }, ...raise(0.2, [
  { pieces: [piece(tinted(turned(Array.from({ length: 21 }, (_, i) => [0.74 - i * 0.0265, 0.34 + i * 0.056] as const), {}, 72), () => [1, 1, 1]).clone())].map((g) => { const [spot, color] = [g.getAttribute('position'), g.getAttribute('color')]; for (let i = 0; i < spot.count; i++) { const [x, y, z] = [spot.getX(i), spot.getY(i), spot.getZ(i)]; const a = Math.atan2(x, z); const seam = Math.abs(((a * 3.82 + 30) % 1) - 0.5) < 0.035 || Math.abs((y * 4.6) % 1) < 0.05; color.setXYZ(i, ...times(blendTone(tone('#3c2c22'), tone('#b0a898'), Math.min(1, Math.max(0, (y - 0.3) * 1.3 + fbm(a * 2 + 9, y * 3, 4) - 0.4))), seam ? 0.5 : 1)); } return g; }), material: paint(0.42, 0.55) },
  { pieces: [turned([[0, 0.13], [0.35, 0.15], [0.62, 0.23], [0.77, 0.33], [0.74, 0.36]], { color: '#38281e' }, 60), rod(0.2, 0.23, 0.12, { at: [0, 1.5, 0], color: '#54504a' }, 30), rod(0.09, 0.12, 0.16, { at: [0, 1.62, 0], color: '#7c7870' }, 20)], material: paint(0.7, 0.2) },
  { pieces: [[0.0, 0.92], [0.85, 0.98], [-0.85, 0.98]].map(([a, y]) => slab(0.2, 0.2, 0.03, 0.03, { at: [0, 0, 0] }).rotateX(-0.44).translate(0, 0, 0.47).rotateY(a!).translate(0, y!, 0)), material: paint(0.05, 0.4, { color: '#141c28', clearcoat: 1 }) },
  { pieces: [[0.0, 0.92], [0.85, 0.98], [-0.85, 0.98]].map(([a, y]) => ring(0.13, 0.017).rotateX(-0.44).translate(0, 0, 0.485).rotateY(a!).translate(0, y!, 0)).concat([-0.6, 0.6].map((x) => strut([x, 0, 0.4], [x * 0.7, 0.28, 0.3], 0.03)), [-0.6, 0.6].map((x) => strut([x, 0, -0.4], [x * 0.7, 0.28, -0.3], 0.03))), material: paint(0.35, 0.85, { color: '#a4a4a4' }) },
])];
/** Satélite de los primeros: esfera pulida y cuatro antenas. */
const satellite = (): Layer[] => [...plinth(0.6), ...raise(0.6, [{ pieces: [orb(0.3, { at: [0, 0.86, 0] }, 40), ring(0.303, 0.012, { at: [0, 0.86, 0], turn: [HALF - 0.3, 0, 0] }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [strut([a! * 0.13, 0.98, b! * 0.2], [a! * 0.42, 0.42, b! * 0.62], 0.008), rod(0.02, 0.028, 0.08, { at: [a! * 0.13, 0.98, b! * 0.2], turn: [b! * 0.8, 0, -a! * 0.5] }, 12)])], material: paint(0.1, 0.95, { color: '#d0d4d8' }) }, { pieces: [rod(0.014, 0.02, 0.6, { at: [0, 0.3, 0] }, 10)], material: paint(0.4, 0.8, { color: '#28282c' }) }])];
/** Ballena azul colgada, modelada a escala. */
const whale = (): Layer[] => {
  const form = () => sculpt('museo-ballena', (x, y, z) => {
    const s = Math.abs(z);
    const t = (x + 1.25) / 2.5;
    const [mid, r] = [0.06 * Math.sin(t * 3) - Math.max(0, 0.3 - t) * -0.28, 0.25 * Math.max(0.04, Math.sin(Math.min(1, Math.max(0, t * 0.93 + 0.05)) ** 0.8 * Math.PI) ** 0.8)];
    let d = Math.max((Math.hypot((y - mid) / 0.95, z) - r) * 0.8, Math.abs(x) - 1.2);
    if (y < mid - r * 0.15 && t > 0.42) d += Math.max(0, Math.sin(z * 118)) * 0.009;
    d = blendMax(d, 0.006 - Math.abs(y - mid + 0.045 - (t - 0.7) * 0.12) - (t < 0.72 ? 1 : 0), 0.008);
    d = blendMin(d, tube([0.42, -0.1, 0.18], [0.13, -0.24, 0.48], 0.05, 0.014)(x, y, s), 0.04);
    d = blendMin(d, Math.max(tube([-1.12, 0.09, 0.02], [-1.34, 0.12, 0.36], 0.05, 0.014)(x, y, s), Math.abs(y - 0.1) - 0.024), 0.03);
    return blendMin(d, tube([-0.62, 0.17, 0], [-0.72, 0.235, 0], 0.028, 0.008)(x, y, z), 0.03);
  }, [-1.45, -0.35, -0.56], [1.24, 0.34, 0.56], 0.0215);
  const skin = (x: number, y: number, z: number): Tone => { const spot = fbm(x * 5 + 9, z * 5 + y * 5 + 9, 4); if (Math.hypot(x - 0.68, y + 0.02) < 0.02 && Math.abs(z) > 0.15) return [0.02, 0.02, 0.03]; return blendTone(tone('#34566c'), tone('#a4b8bc'), Math.min(1, Math.max(0, (spot - 0.55) * 2.4) + Math.max(0, -y * 3.4 - 0.12))); };
  return [{ pieces: [piece(form().clone(), { at: [0, 1.5, 0] })].map((g) => { const [spot, color] = [g.getAttribute('position'), g.getAttribute('color')]; for (let i = 0; i < spot.count; i++) color.setXYZ(i, ...skin(spot.getX(i), spot.getY(i) - 1.5, spot.getZ(i))); return g; }), material: paint(0.38, 0, { clearcoat: 0.4 }) }, { pieces: [slab(1.1, 0.14, 0.7, 0.03, { at: [0, 0.07, 0] }), rod(0.03, 0.045, 1.3, { at: [0.1, 0.75, 0] }, 14)], material: paint(0.4, 0.7, { color: '#3c4044' }) }];
};
/** Escafandra de buzo, de cobre y latón. */
const helmet = (): Layer[] => [...plinth(0.62), ...raise(0.62, [
  { pieces: [turned([[0.24, 0.28], [0.29, 0.4], [0.31, 0.56], [0.28, 0.72], [0.19, 0.84], [0, 0.89]], {}, 44), turned([[0.46, 0], [0.45, 0.07], [0.36, 0.16], [0.26, 0.23], [0.26, 0.29], [0.24, 0.29]], {}, 44)], material: paint(0.3, 0.85, { color: '#a85c34' }) },
  { pieces: [ring(0.265, 0.02, { at: [0, 0.29, 0], turn: [HALF, 0, 0] }), ...[0, HALF * 0.95, -HALF * 0.95].flatMap((a) => [ring(0.125, 0.021).translate(0, 0.56, 0.29).rotateY(a), ...[-0.05, 0.05].map((x) => rod(0.007, 0.007, 0.23, { at: [x, 0.56, 0.315] }, 6).rotateY(a)), ...Array.from({ length: 8 }, (_, i) => orb(0.013, { at: [Math.cos(i * 0.785) * 0.125, 0.56 + Math.sin(i * 0.785) * 0.125, 0.312] }, 8).rotateY(a))]), ...Array.from({ length: 12 }, (_, i) => rod(0.018, 0.018, 0.05, { at: [Math.cos(i * 0.524) * 0.39, 0.13, Math.sin(i * 0.524) * 0.39] }, 8))], material: brass() },
  { pieces: [0, HALF * 0.95, -HALF * 0.95].map((a) => rod(0.115, 0.115, 0.02, { turn: [HALF, 0, 0] }, 24).translate(0, 0.56, 0.285).rotateY(a)), material: paint(0.04, 0.2, { color: '#101c20', clearcoat: 1 }) },
])];
const vitrine = (h: number): Layer[] => [{ shadow: false, pieces: [slab(0.84, h, 0.84, 0.01, { at: [0, h / 2, 0] })], material: glass() }, { pieces: [-1, 1].flatMap((a) => [-1, 1].map((b) => slab(0.02, h, 0.02, 0.004, { at: [a * 0.42, h / 2, b * 0.42] }))).concat([-1, 1].flatMap((k) => [slab(0.86, 0.02, 0.02, 0.004, { at: [0, h, k * 0.42] }), slab(0.02, 0.02, 0.86, 0.004, { at: [k * 0.42, h, 0] })])), material: brass() }];
const velvet = () => paint(0.95, 0, { color: '#5c1428', sheen: 0.6 });
/** Corona real sobre su cojín. */
const crown = (): Layer[] => [...plinth(0.7), ...raise(0.7, [...vitrine(0.86),
  { pieces: [slab(0.58, 0.16, 0.58, 0.075, { at: [0, 0.1, 0] })], material: velvet() },
  { pieces: [turned([[0.19, 0.18], [0.215, 0.2], [0.21, 0.29], [0.225, 0.31], [0.2, 0.31], [0.19, 0.18]], {}, 48), ...Array.from({ length: 8 }, (_, i) => [cut([[-0.05, 0], [0.05, 0], [0.022, 0.05], [0.04, 0.1], [0, 0.15], [-0.04, 0.1], [-0.022, 0.05]], 0.014, 0.004).translate(0, 0.3, 0.21).rotateY(i * 0.785)]).flat(), ...[0, 1].map((i) => cable([[-0.2, 0.4, 0], [-0.15, 0.56, 0], [0, 0.61, 0], [0.15, 0.56, 0], [0.2, 0.4, 0]], 0.014).rotateY(i * HALF)), orb(0.03, { at: [0, 0.65, 0] }, 14)], material: paint(0.16, 0.95, { color: '#dcae4c' }) },
  { pieces: Array.from({ length: 16 }, (_, i) => orb(0.018, { at: [0, 0.25, 0.217], scale: [1, i % 2 ? 1.5 : 1, 0.6], color: ['#b01c2c', '#e4ecf0', '#1c4c9c', '#e4ecf0'][i % 4]! }, 10).rotateY(i * 0.3927)), material: paint(0.04, 0.1, { clearcoat: 1 }) },
])];
/** Collar de esmeraldas en su busto de terciopelo. */
const necklace = (): Layer[] => [...plinth(0.7), ...raise(0.7, [...vitrine(0.86),
  { pieces: [piece(sculpt('museo-expositor', (x, y, z) => { const s = Math.abs(x); return blendMin(blendMin(tube([0, 0.36, 0], [0, 0.62, -0.02], 0.09, 0.066)(x, y, z), tube([0, 0.33, 0], [0.17, 0.29, -0.01], 0.09, 0.085)(s, y, z), 0.09), egg([0, 0.18, 0.02], [0.2, 0.2, 0.1])(x, y, z), 0.08); }, [-0.3, -0.03, -0.14], [0.3, 0.7, 0.16], 0.016).clone())], material: velvet() },
  { pieces: Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * 2 - 1; const big = 1 - Math.abs(t); return orb(0.012 + big * 0.013, { at: [t * 0.135, 0.29 + t * t * 0.17, 0.085 + big * 0.038], scale: [0.8, 1.15, 0.55], color: i % 2 ? '#e4ecf0' : '#1c7c4c' }, 10); }).concat(orb(0.036, { at: [0, 0.235, 0.137], scale: [0.8, 1.2, 0.5], color: '#1c7c4c' }, 14)), material: paint(0.04, 0.1, { clearcoat: 1 }) },
])];
/** Dos piezas grandes para cada exposición. */
export const EXHIBITS: readonly (readonly (() => Layer[])[])[] = [[bust, amphora], [sarcophagus, obelisk], [skeleton, ammonite], [capsule, satellite], [whale, helmet], [crown, necklace]];
