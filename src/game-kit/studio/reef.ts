import { AdditiveBlending, ShaderMaterial } from 'three';
import { clamp } from '../math';
import { fin } from './creature';
import { block, cable, orb, ring, slab, stone, strut, turned } from './model';
import type { Piece } from './model';
import { fbm, noise } from './noise';
import { data, surface, tone } from './surface';

/** Tabla del color del agua: cada parada dice a qué distancia y de qué color, hasta `far`. */
export const murk = (far: number, colors: readonly (readonly [number, string])[]) => {
  const stops = colors.map(([y, css]) => [y, tone(css)] as const);
  const pixels = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const y = (i / 255) * far;
    const k = Math.max(1, stops.findIndex(([at]) => at >= y));
    const [[a, from], [b, to]] = [stops[k - 1]!, stops[k]!];
    const t = clamp((y - a) / (b - a), 0, 1);
    pixels.set([...from.map((n, c) => (n + (to[c]! - n) * t) * 255), 255], i * 4);
  }
  return data(pixels, 256, 1, true);
};
export const reef = () => surface('roca-marina', {
  size: 512, depth: 8,
  height: (u, v) => fbm(u * 5, v * 5, 6, { period: 5, gain: 0.56 }) * 0.75 + (1 - Math.abs(fbm(u * 8, v * 8, 4, { period: 8, z: 5 }) - 0.5) * 2) * 0.25,
  color: (u, v, h) => {
    const k = 0.42 + h * 0.75;
    const algae = clamp((fbm(u * 7, v * 7, 5, { period: 7, z: 11 }) - 0.5) * 5, 0, 1);
    const crust = clamp((fbm(u * 10, v * 10, 4, { period: 10, z: 21 }) - 0.6) * 9, 0, 1);
    const mix = (a: number, b: number, c: number) => (a * (1 - algae * 0.6) + b * algae * 0.6) * (1 - crust * 0.6) + c * crust * 0.6;
    return [mix(k, k * 0.74, k * 1.08), mix(k * 0.96, k * 0.8, k * 0.86), mix(k * 0.88, k * 0.58, k * 0.8)];
  },
  rough: () => 0.95,
});
/** Resplandor blando de una lámpara o de algo que brilla. */
export const halo = () => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: `varying vec2 on; varying vec3 ink; void main() { on = uv * 2. - 1.; mat4 m = mat4(1.); ink = vec3(1.);
    #ifdef USE_INSTANCING
    m = instanceMatrix;
    #endif
    #ifdef USE_INSTANCING_COLOR
    ink = instanceColor;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * m * vec4(position, 1.); }`,
  fragmentShader: 'varying vec2 on; varying vec3 ink; void main() { float k = max(0., 1. - length(on)); gl_FragColor = vec4(ink * k * k, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
});
export const bubbleSkin = () => new ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 way, eyeAt; void main() { mat4 m = mat4(1.);
    #ifdef USE_INSTANCING
    m = instanceMatrix;
    #endif
    vec4 p = modelViewMatrix * m * vec4(position, 1.); eyeAt = -p.xyz; way = normalize(position); gl_Position = projectionMatrix * p; }`,
  fragmentShader: 'varying vec3 way, eyeAt; void main() { float rim = pow(1. - max(dot(normalize(way), normalize(eyeAt)), 0.), 2.2); float spot = smoothstep(.93, .98, dot(normalize(way), normalize(vec3(-.4, .75, .5)))); gl_FragColor = vec4(vec3(.8, .95, .96), rim * .5 + spot * .8 + .04);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
});

export const fan = (): Piece[] => {
  const twigs: Piece[] = [];
  const grow = (x: number, y: number, a: number, long: number, thick: number, level: number) => {
    const [nx, ny] = [x + Math.sin(a) * long, y + Math.cos(a) * long];
    twigs.push(strut([x, y, Math.sin(x * 9) * 0.03], [nx, ny, Math.sin(nx * 9) * 0.03], thick));
    if (level) for (const k of level > 3 ? [-0.55, 0, 0.5] : [-0.42, 0.38]) grow(nx, ny, a + k * (0.8 + noise(nx * 7 + 9, ny * 7 + 9) * 0.5), long * 0.76, thick * 0.74, level - 1);
  };
  grow(0, 0, 0, 0.3, 0.032, 5);
  return twigs;
};
export const kelp = (seed: number): Piece[] => Array.from({ length: 4 }, (_, i) => {
  const x = (i - 1.5) * 0.2;
  const high = 1.8 + noise(i * 3 + seed, 2) * 1.8;
  return Array.from({ length: 9 }, (_, k) => {
    const y = (k / 9) * high;
    const bend = (n: number) => x + Math.sin(n * 1.3 + i * 2 + seed) * 0.14;
    const side = k % 2 ? 1 : -1;
    return [strut([bend(y), y, 0], [bend(y + high / 9), y + high / 9, 0], 0.013), fin([[bend(y), y, 0], [bend(y), y + 0.03, 0]], [[bend(y) + side * (0.16 + noise(k, i) * 0.12), y + 0.42 + noise(i, k) * 0.2, 0.1 * side], [bend(y) + side * 0.06, y + 0.5 + noise(i, k) * 0.2, 0.05 * side]], [1, 1, 1], { rays: 2, bulge: 0.12 })];
  }).flat();
}).flat();
export const staghorn = (): Piece[] => Array.from({ length: 11 }, (_, i) => { const a = i * 2.4; const r = 0.12 + (i % 4) * 0.12; const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; const h = 0.5 + (i % 3) * 0.18; return [cable([[x * 0.3, 0, z * 0.3], [x * 0.9, h * 0.4, z * 0.9], [x * 1.5, h * 0.75, z * 1.5], [x * 1.6, h, z * 1.6]], 0.042), cable([[x * 0.9, h * 0.4, z * 0.9], [x * 1.9, h * 0.6, z * 1.3], [x * 2.1, h * 0.85, z * 1.4]], 0.032), orb(0.042, { at: [x * 1.6, h, z * 1.6] }, 8), orb(0.032, { at: [x * 2.1, h * 0.85, z * 1.4] }, 8)]; }).flat();
export const sponge = (): Piece[] => [[0, 0, 0.9], [0.26, 0.08, 0.62], [-0.23, 0.12, 0.7], [0.06, -0.24, 0.5]].map(([x, z, h]) => turned([[0.07, 0], [0.1, h! * 0.4], [0.13, h! * 0.85], [0.125, h!], [0.09, h!], [0.075, h! * 0.7], [0, h! * 0.65]], { at: [x!, 0, z!], turn: [z! * 0.5, 0, -x! * 0.6] }, 18));
/** Cuadernas y quilla de un barco hundido. */
export const wreck = (): Piece[] => [
  ...Array.from({ length: 11 }, (_, i) => { const x = (i - 5) * 0.95; const w = 1.9 * (1 - (Math.abs(i - 4.5) / 6.4) ** 2.2); const broken = i % 4 === 1 ? 0.55 : 1; return [-1, 1].map((k) => cable([[x, 0, 0], [x, 0.25, k * w * 0.62], [x, 1.1 * broken + 0.2, k * w], [x + 0.05, 2.5 * broken, k * w * 1.04]], 0.085)); }).flat(),
  strut([-5.2, 0, 0], [5, 0, 0], 0.16), cable([[4.9, 0, 0], [5.7, 1.2, 0], [6, 2.9, 0]], 0.14), strut([-1.2, 0.1, 0], [-2.6, 5.2, 0.6], 0.11), strut([-2.9, 3.9, 0.3], [-1.3, 4.3, 0.7], 0.05), // Tablazón que aguanta, con huecos y tablas sueltas.
  ...[-1, 1].flatMap((k) => Array.from({ length: 42 }, (_, i) => {
    const [row, col] = [Math.floor(i / 6), i % 6];
    if (noise(i * 2.3 + k * 7 + 9, row * 1.9 + 4) > 0.42 + (6 - row) * 0.09) return [];
    const x = -4 + col * 1.6;
    const t = 0.12 + row * 0.13;
    const w = 1.9 * (1 - (Math.abs(x / 0.95 + 0.5) / 6.4) ** 2.2);
    return [slab(1.62, 0.3, 0.07, 0.015, { at: [x, 0.05 + t * t * 2.6, k * w * Math.min(1.03, t * 1.9)], turn: [k * (t < 0.5 ? 0.9 - t * 1.4 : 0.12), 0, (noise(i, 3) - 0.5) * 0.09] })];
  }).flat()),
  slab(2.4, 0.12, 2.6, 0.03, { at: [3.4, 2.3, 0], turn: [0, 0, 0.08] }), slab(1.3, 0.9, 1.5, 0.04, { at: [3.6, 2.8, 0], turn: [0, 0, 0.1] }),
];
/** Cofre de madera con herrajes, medio comido por el mar. */
export const chest = (): Piece[] => [
    ...[0, 1, 2, 3].map((i) => slab(1, 0.12, 0.62, 0.012, { at: [0, -0.34 + i * 0.124, 0], color: i % 2 ? '#5c4028' : '#6c4c30' })), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return slab(1, 0.05, 0.17, 0.012, { at: [0, 0.1 + Math.sin(a) * 0.24, Math.cos(a) * 0.28], turn: [Math.PI / 2 - a, 0, 0], color: i % 2 ? '#5c4028' : '#64462c' }); }),
    ...[-0.4, 0, 0.4].flatMap((x) => [slab(0.075, 0.52, 0.66, 0.01, { at: [x, -0.15, 0], color: '#54483c' }), ring(0.31, 0.022, { at: [x, 0.1, 0], turn: [0, Math.PI / 2, 0], scale: [1, 0.88, 1.7], color: '#54483c' }, Math.PI), ...[-0.3, -0.05].flatMap((y) => [-1, 1].map((k) => orb(0.018, { at: [x, y, k * 0.335], color: '#8c7c5c' }, 8)))]), slab(0.17, 0.2, 0.05, 0.015, { at: [0, 0.06, 0.34], color: '#b08c3c' }), block(0.03, 0.07, 0.02, { at: [0, 0.03, 0.367], color: '#141210' }), ...[-1, 1].map((k) => ring(0.07, 0.014, { at: [k * 0.53, -0.1, 0], turn: [0, Math.PI / 2, 0], color: '#8c7040' })), ...[0, 1, 2, 3, 4, 5].map((i) => stone(0.045 + (i % 3) * 0.018, 0.4, i, 2, { at: [-0.45 + i * 0.17, -0.34 + (i % 2) * 0.05, 0.31], color: '#a8a890' })), cable([[-0.5, 0.2, 0.2], [-0.42, 0.36, 0.1], [-0.2, 0.36, 0.05], [-0.12, 0.3, 0.24]], 0.02, { color: '#4c5c30' })];
