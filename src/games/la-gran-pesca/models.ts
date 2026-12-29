import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, ShaderMaterial } from 'three';
import type { Material, Object3D } from 'three';
import { clamp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { block, cable, data, dome, fbm, Figure, fin, Heaven, join, Mirror, noise, orb, piece, pill, Prop, ring, rod, slab, stone, strut, studio, StudioWorld, submerged, surface, tone, turned, undersea, Water } from '@/game-kit/studio';
import type { Look, Outfit, Piece, Tone, Triple } from '@/game-kit/studio';
import { BODIES, GLOWS } from './fauna';
import type { Species } from './sea';

const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.22, threshold: 1, vignette: 0.38, grain: 0.035, contrast: 1.06, saturation: 0.95, ...extra });
/** De la superficie al fondo: la primera es al aire libre. */
export const MOODS: readonly Mood[] = [
  { sky: '#d4bc98', above: '#c0d8ec', below: '#4c6468', sun: '#ffd8a4', ambient: 1, power: 3.6 },
  { sky: '#1c7488', above: '#b4e4ec', below: '#24505c', sun: '#f4fff0', ambient: 1.3, power: 2.8 },
  { sky: '#10506c', above: '#8cc8dc', below: '#1c3c50', sun: '#c4ecf4', ambient: 1.2, power: 2 },
  { sky: '#08283c', above: '#6c9cb4', below: '#142c3c', sun: '#90c0d4', ambient: 1, power: 1.3 },
  { sky: '#04121c', above: '#4c7488', below: '#0c1c28', sun: '#7098ac', ambient: 0.9, power: 0.9 },
];
export const LOOKS: readonly Look[] = [look(1.12, { saturation: 1.05, vignette: 0.28 }), look(1, { shades: '#e4f4f8' }), look(1.05, { shades: '#dcecf8' }), look(1.15, { bloom: 0.35 }), look(1.25, { bloom: 0.45 })];
/** Hasta dónde llega la tabla de colores del agua. */
const FLOOR = 260;
const murk = () => {
  const stops = ([[0, '#4ca4ac'], [10, '#24808e'], [45, '#12566c'], [90, '#0a3248'], [140, '#051a28'], [260, '#020c14']] as const).map(([y, css]) => [y, tone(css)] as const);
  const pixels = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const y = (i / 255) * FLOOR;
    const k = Math.max(1, stops.findIndex(([at]) => at >= y));
    const [[a, from], [b, to]] = [stops[k - 1]!, stops[k]!];
    const t = clamp((y - a) / (b - a), 0, 1);
    pixels.set([...from.map((n, c) => (n + (to[c]! - n) * t) * 255), 255], i * 4);
  }
  return data(pixels, 256, 1, true);
};
/** Tintes de roca y de lo que crece en ella, por zonas. */
export const WALLS = [
  { rock: '#a89c84', plant: ['#a8584c', '#b88c44', '#8c6c7c'] }, { rock: '#8c9088', plant: ['#a04c5c', '#a88848', '#74647c'] },
  { rock: '#70808c', plant: ['#745c88', '#a0744c', '#54787c'] }, { rock: '#586874', plant: ['#806070', '#587c80', '#8c8468'] }, { rock: '#485460', plant: ['#5c8080', '#806468', '#747c70'] },
] as const;

const reef = () => surface('roca-marina', {
  size: 512, depth: 8,
  height: (u, v) => fbm(u * 5, v * 5, 6, { period: 5, gain: 0.56 }) * 0.75 + (1 - Math.abs(fbm(u * 8, v * 8, 4, { period: 8, z: 5 }) - 0.5) * 2) * 0.25,
  color: (u, v, h) => {
    const k = 0.42 + h * 0.75;
    const algae = clamp((fbm(u * 7, v * 7, 5, { period: 7, z: 11 }) - 0.5) * 5, 0, 1);
    const crust = clamp((fbm(u * 10, v * 10, 4, { period: 10, z: 21 }) - 0.6) * 9, 0, 1);
    const mix = (a: number, b: number, c: number) => (a * (1 - algae * 0.6) + b * algae * 0.6) * (1 - crust * 0.6) + c * crust * 0.6;
    return [mix(k, k * 0.62, k * 1.05), mix(k * 0.96, k * 0.78, k * 0.6), mix(k * 0.88, k * 0.46, k * 0.68)];
  },
  rough: () => 0.95,
});
const planks = () => surface('cubierta-barca', {
  size: 512, depth: 3,
  height: (u, v) => { const seam = (v * 8) % 1; return (seam < 0.06 ? 0.1 : 0.55) + fbm(u * 3, v * 60, 4, { period: 0 }) * 0.3; },
  color: (_, v, h) => { const k = 0.55 + h * 0.5 + (noise(Math.floor(v * 8) * 3.1, 4) - 0.5) * 0.16; return [k * 0.92, k * 0.76, k * 0.56]; },
});
const paint = () => surface('barca-pintura', {
  size: 512, depth: 1.6,
  height: (u, v) => (((v * 7) % 1) < 0.05 ? 0.3 : 0.5) + fbm(u * 6, v * 6, 4, { period: 0 }) * 0.2,
  color: (u, v) => { const k = 0.86 + fbm(u * 9, v * 9, 4) * 0.2; const worn = clamp((fbm(u * 14, v * 5, 5) - 0.62) * 8, 0, 1) * 0.5; return [k * (1 - worn * 0.35), k * (1 - worn * 0.5), k * (1 - worn * 0.65)]; },
  rough: (u, v) => 0.35 + fbm(u * 6, v * 6, 3) * 0.4,
});

/** Casco de barca de pesca con arrufo, de `long` metros. */
function hull(long: number, beam: number): Piece {
  const [nx, na] = [48, 22];
  const [spots, tints, uv, index] = [[] as number[], [] as Tone[], [] as number[], [] as number[]];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) {
    const t = i / nx;
    const side = (j / na) * 2 - 1;
    const full = beam * Math.min(1, 0.72 + t * 1.2) * (1 - Math.max(0, (t - 0.5) / 0.5) ** 2.4);
    const sheer = 0.62 + (t - 0.35) ** 2 * 1.35;
    const keel = -0.62 + Math.max(0, (t - 0.72) / 0.28) ** 2.2 * 0.75;
    const down = 1 - Math.abs(side) ** 2.1;
    const y = sheer - (sheer - keel) * down;
    const flare = Math.sign(side) * Math.min(1, Math.abs(side) ** 0.62);
    spots.push((t - 0.5) * long + (y - keel) * 0.24 * t * t, y, flare * full);
    tints.push(tone(y < -0.02 ? '#6c2c24' : y < 0.06 ? '#e4e0d4' : y > sheer - 0.1 ? '#a87c48' : '#24506c'));
    uv.push(t * long * 0.5, y);
    if (i < nx && j < na) { const k = i * (na + 1) + j; index.push(k, k + 1, k + na + 1, k + 1, k + na + 2, k + na + 1); }
  }
  // Espejo de popa.
  const base = spots.length / 3;
  for (let j = 0; j <= na; j++) { spots.push(...spots.slice(j * 3, j * 3 + 3)); tints.push(tints[j]!); uv.push(spots[j * 3 + 2]!, spots[j * 3 + 1]!); }
  for (let j = 1; j < na; j++) index.push(base, base + j + 1, base + j);
  const shell = new BufferGeometry();
  shell.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)).setIndex(index);
  shell.computeVertexNormals();
  const flat = index.map((i) => tints[i]!);
  const made = piece(shell, {}, true);
  flat.forEach(([r, g, b], i) => made.getAttribute('color').setXYZ(i, r ** 2.2, g ** 2.2, b ** 2.2));
  return made;
}

const CREW: Record<string, Outfit> = {
  abuelo: { top: '#c89428', trousers: '#b88420', boots: '#1c2424', coat: '#5c4418', head: 'beanie', headColor: '#24384c', hair: '#c4c0b8', skin: '#b88464', bulk: 1.12 },
  gato: { top: '#c45c28', trousers: '#24282c', boots: '#c8c4b4', coat: '#e0dccc', head: 'hair', hair: '#3c2418', skin: '#c49070' },
  pirata: { top: '#20303c', trousers: '#2c3034', boots: '#141618', coat: '#8c949c', head: 'beanie', headColor: '#7c2c24', hair: '#1c1814', skin: '#8c5c40', bulk: 1.08 },
  oso: { top: '#7c2c28', trousers: '#4c4434', boots: '#3c2c1c', vest: '#3c4430', head: 'cap', headColor: '#4c4434', hair: '#6c4424', skin: '#c49474', bulk: 1.18 },
  pinguino: { top: '#e0dcd0', trousers: '#1c2838', boots: '#141618', vest: '#1c2838', head: 'cap', headColor: '#e4e0d4', hair: '#20180f', skin: '#a87450' },
  pulpo: { top: '#5c3040', trousers: '#3c4c4c', boots: '#2c4434', vest: '#8c7c54', head: 'hair', hair: '#58301c', skin: '#c89878' },
  robot: { top: '#4c5458', trousers: '#4c5458', boots: '#141618', coat: '#d8dc7c', head: 'helmet', headColor: '#d0d4d4', hair: '#1c1814', skin: '#b07c5c', bulk: 1.06 },
  rey: { top: '#2c4c40', trousers: '#2c4c40', boots: '#141c18', coat: '#c0a45c', head: 'beanie', headColor: '#c0a45c', hair: '#8c8880', skin: '#a87858', bulk: 1.16 },
};
const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });

/** Barca de bajura con quien pesca. La punta de la caña queda en `TIP`. */
export const TIP: Triple = [2.95, 2.45, 0.6];
export class Boat {
  readonly group = new Group();
  private readonly angler: Figure;
  constructor(id: string) {
    const [deck, coat] = [planks(), paint()];
    const add = (pieces: Piece[], material: Material, parent: Object3D = this.group) => { const mesh = new Mesh(join(pieces), material); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); };
    const painted = (extra = {}) => new MeshPhysicalMaterial({ map: coat.map, normalMap: coat.normalMap, roughnessMap: coat.roughnessMap, roughness: 0.9, clearcoat: 0.35, clearcoatRoughness: 0.4, vertexColors: true, ...extra });
    const steel = std('#a8adb0', 0.32, 0.9);
    add([hull(4.9, 0.95)], submerged(painted({ side: DoubleSide })));
    add([slab(3.9, 0.05, 1.52, 0.01, { at: [-0.35, 0.42, 0] }), slab(0.9, 0.05, 0.9, 0.01, { at: [1.6, 0.5, 0] })], new MeshStandardMaterial({ map: deck.map, normalMap: deck.normalMap, roughness: 0.85, vertexColors: true }));
    // Caseta con sus ventanas, el palo, las redes y la carga.
    add([slab(1.15, 0.95, 1.05, 0.04, { at: [-1.35, 0.9, 0], color: '#dcd8cc' }), slab(1.42, 0.07, 1.26, 0.03, { at: [-1.3, 1.42, 0], color: '#24506c' }), slab(0.42, 0.02, 0.5, 0.01, { at: [-1.4, 1.48, 0], color: '#c8c4b8' })], painted());
    const glass = [[-1.62, 0.532], [-1.08, 0.532]].map(([x, z]) => slab(0.36, 0.34, 0.02, 0.03, { at: [x!, 1.08, z!] }));
    add([...glass, slab(0.02, 0.34, 0.8, 0.03, { at: [-0.77, 1.08, 0] })], new MeshPhysicalMaterial({ color: '#14242c', roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6, vertexColors: true }));
    add([...[[-1.62, 0.53], [-1.08, 0.53]].flatMap(([x, z]) => [-1, 1].flatMap((k) => [slab(0.42, 0.03, 0.03, 0.006, { at: [x!, 1.08 + k * 0.185, z!], color: '#8c6838' }), slab(0.03, 0.4, 0.03, 0.006, { at: [x! + k * 0.195, 1.08, z!], color: '#8c6838' })]))], std('#ffffff', 0.7));
    add([
      rod(0.03, 0.045, 1.5, { at: [-1.75, 2.15, 0] }), strut([-1.75, 2.6, 0], [-0.7, 2.05, 0], 0.022), strut([-1.75, 2.85, 0], [-2.3, 0.85, 0.5], 0.006), strut([-1.75, 2.85, 0], [-2.3, 0.85, -0.5], 0.006), strut([-1.75, 2.85, 0], [1.9, 1.1, 0], 0.006),
      ...[-1, 1].flatMap((k) => [...[0.55, 1.05, 1.55].map((x) => strut([x, 0.55, k * 0.72], [x, 1.02 + (x - 0.5) * 0.06, k * (0.8 - (x - 0.5) * 0.12)], 0.016)), cable([[0.1, 0.86, k * 0.82], [0.55, 1.02, k * 0.8], [1.55, 1.08, k * 0.67], [2.15, 1.2, k * 0.2]], 0.018)]),
      ring(0.11, 0.02, { at: [-1.75, 2.45, 0.02], turn: [Math.PI / 2, 0, 0] }), rod(0.045, 0.05, 0.09, { at: [-0.9, 1.52, 0.35] }),
    ], steel);
    add([orb(0.045, { at: [-1.75, 2.94, 0] }, 12), orb(0.035, { at: [-0.72, 1.36, 0.45] }, 12)], new MeshBasicMaterial({ color: new Color('#ffe0a8').multiplyScalar(2), vertexColors: true }));
    add([ring(0.17, 0.05, { at: [-1.35, 0.72, 0.56], color: '#c05028' }), ...[0, 1, 2, 3].map((i) => slab(0.05, 0.115, 0.11, 0.02, { at: [-1.35 + Math.cos(i * 1.571 + 0.785) * 0.17, 0.72 + Math.sin(i * 1.571 + 0.785) * 0.17, 0.56], turn: [0, 0, i * 1.571 + 0.785 - Math.PI / 2], color: '#e4e0d4' })), ...[-1.9, -0.3, 0.9].map((x) => pill(0.09, 0.2, { at: [x, 0.36, 0.99], color: '#c8642c' }))], std('#ffffff', 0.55));
    add([...[0, 1].map((i) => slab(0.5, 0.2, 0.36, 0.02, { at: [-0.25, 0.55 + i * 0.21, -0.42], turn: [0, i * 0.12, 0], color: i ? '#3c6c7c' : '#a8a898' })), ...Array.from({ length: 5 }, (_, i) => ring(0.17 - i * 0.018, 0.022, { at: [1.35, 0.55 + i * 0.035, -0.35], turn: [Math.PI / 2, 0, i], color: '#b89c60' }))], std('#ffffff', 0.85));
    add([stone(0.34, 0.5, 4, 6, { at: [-0.35, 0.55, 0.38], scale: [1.1, 0.6, 0.8], color: '#3c5c4c' }), ...Array.from({ length: 6 }, (_, i) => orb(0.055, { at: [-0.62 + i * 0.11, 0.71 + (i % 2) * 0.04, 0.42 + (i % 3) * 0.07], color: '#c87c34' }, 12))], std('#ffffff', 0.95));
    this.angler = new Figure(CREW[id] ?? CREW.abuelo!);
    this.angler.group.position.set(0.62, 0.45, 0.1);
    this.angler.group.rotation.y = -Math.PI / 2;
    this.group.add(this.angler.group);
    // La caña se curva hacia la punta; el carrete va bajo la empuñadura.
    const from: Triple = [0.78, 1.28, 0.2];
    add([cable([from, [1.5, 1.86, 0.32], [2.2, 2.3, 0.46], [2.68, 2.49, 0.55], TIP], 0.017, { color: '#241c18' }), strut(from, [1.08, 1.53, 0.25], 0.028, '#7c6444'), ...[0.4, 0.65, 0.85].map((t) => ring(0.026, 0.005, { at: [from[0] + (TIP[0] - from[0]) * t, 1.28 + 1.16 * t + Math.sin(t * Math.PI) * 0.16 - 0.04, 0.2 + 0.4 * t], turn: [0, Math.PI / 2, 0], color: '#b0b4b4' }))], std('#ffffff', 0.4));
    add([rod(0.075, 0.075, 0.07, { at: [1.02, 1.41, 0.26], turn: [Math.PI / 2, 0, 0] }), rod(0.09, 0.09, 0.012, { at: [1.02, 1.41, 0.3], turn: [Math.PI / 2, 0, 0] }), strut([1.02, 1.41, 0.31], [1.08, 1.33, 0.32], 0.008), orb(0.018, { at: [1.08, 1.33, 0.34] }, 10)], steel);
  }
  /** `pull` de 0 a 1: cuánto tira de la caña. */
  pose(time: number, pull: number) {
    const sway = Math.sin(time * 1.4) * 0.012;
    this.angler.pose({ hip: [0, 0.86 - pull * 0.05, 0.04 + pull * 0.1], lean: [0.1 - pull * 0.28, 0, sway], hands: [[-0.08, 0.98, -0.42], [0.1, 0.83, -0.2]], feet: [[-0.15, 0.07, -0.2], [0.17, 0.07, 0.16]], look: [-0.08, 0], elbows: 0.7 });
  }
}

/** Cara inferior del agua: claridad que baila y se apaga a lo lejos. */
const ceiling = () => new ShaderMaterial({
  side: BackSide,
  uniforms: { ...undersea, sunTone: { value: new Color('#d8f4ec') } },
  vertexShader: 'varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }',
  fragmentShader: `uniform sampler2D caustic, depths; uniform float tide; uniform vec3 sunTone; varying vec3 at;
    void main() {
      vec2 p = at.xz * vec2(.05, .09);
      float a = texture2D(caustic, p + tide * vec2(.012, .02)).r, b = texture2D(caustic, p * 1.7 - tide * vec2(.018, .011)).r, c = texture2D(caustic, p * .4 + tide * .006).r;
      vec3 deep = texture2D(depths, vec2(.01, .5)).rgb;
      float window = exp(-dot(at.xz - vec2(5., -7.), at.xz - vec2(5., -7.)) * .006);
      vec3 ink = deep * .75 + sunTone * (min(a, b) * .9 + c * .16 + .1) * (.35 + window * 1.5);
      gl_FragColor = vec4(mix(ink, deep, 1. - exp(-distance(at, cameraPosition) * .02)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
    }`,
});
/** El agua que se ve al fondo, más oscura cuanto más abajo, con sombras de relieve lejano. */
const beyond = () => new ShaderMaterial({
  uniforms: { ...undersea },
  vertexShader: 'varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }',
  fragmentShader: `uniform sampler2D depths; varying vec3 at;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 c = texture2D(depths, vec2(clamp(-at.y / ${FLOOR}., .002, .998), .5)).rgb;
      float cliff = abs(at.x) - 13. - (soft(vec2(at.y * .11, 3. + step(0., at.x) * 9.)) * 9. + soft(vec2(at.y * .42, 7. + step(0., at.x) * 4.)) * 2.6);
      c *= 1. - smoothstep(-.6, .6, cliff) * .3;
      c *= 1.12 - .3 * smoothstep(0., 26., abs(at.x - 2.));
      gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
    }`,
});
/** Haces de sol que bajan desde la superficie. */
const shafts = () => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { ...undersea },
  vertexShader: 'varying vec3 at; varying vec2 on; void main() { on = uv; at = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }',
  fragmentShader: `uniform sampler2D caustic; uniform float tide; varying vec3 at; varying vec2 on;
    void main() {
      float across = (at.x - at.y * .28) * .024 + at.z * .01;
      float beam = texture2D(caustic, vec2(across + tide * .0035, tide * .006)).r * .6 + texture2D(caustic, vec2(across * 2.3 - tide * .005, .4 + tide * .004)).r * .4;
      float edge = smoothstep(0., .16, on.x) * smoothstep(1., .84, on.x) * smoothstep(1., .985, on.y);
      gl_FragColor = vec4(vec3(.55, .86, .84) * pow(beam, 1.5) * edge * exp(at.y * .05) * .26, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
    }`,
});
/** Resplandor blando de una lámpara o de algo que brilla. */
const halo = () => new ShaderMaterial({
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
const bubbleSkin = () => new ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 way, eyeAt; void main() { mat4 m = mat4(1.);
    #ifdef USE_INSTANCING
    m = instanceMatrix;
    #endif
    vec4 p = modelViewMatrix * m * vec4(position, 1.); eyeAt = -p.xyz; way = normalize(position); gl_Position = projectionMatrix * p; }`,
  fragmentShader: 'varying vec3 way, eyeAt; void main() { float rim = pow(1. - max(dot(normalize(way), normalize(eyeAt)), 0.), 2.2); float spot = smoothstep(.93, .98, dot(normalize(way), normalize(vec3(-.4, .75, .5)))); gl_FragColor = vec4(vec3(.8, .95, .96), rim * .5 + spot * .8 + .04);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }',
});

const fan = (): Piece[] => {
  const twigs: Piece[] = [];
  const grow = (x: number, y: number, a: number, long: number, thick: number, level: number) => {
    const [nx, ny] = [x + Math.sin(a) * long, y + Math.cos(a) * long];
    twigs.push(strut([x, y, Math.sin(x * 9) * 0.03], [nx, ny, Math.sin(nx * 9) * 0.03], thick));
    if (level) for (const k of level > 3 ? [-0.55, 0, 0.5] : [-0.42, 0.38]) grow(nx, ny, a + k * (0.8 + noise(nx * 7 + 9, ny * 7 + 9) * 0.5), long * 0.76, thick * 0.74, level - 1);
  };
  grow(0, 0, 0, 0.3, 0.032, 5);
  return twigs;
};
const kelp = (seed: number): Piece[] => Array.from({ length: 4 }, (_, i) => {
  const x = (i - 1.5) * 0.2;
  const high = 1.8 + noise(i * 3 + seed, 2) * 1.8;
  return Array.from({ length: 9 }, (_, k) => {
    const y = (k / 9) * high;
    const bend = (n: number) => x + Math.sin(n * 1.3 + i * 2 + seed) * 0.14;
    const side = k % 2 ? 1 : -1;
    return [strut([bend(y), y, 0], [bend(y + high / 9), y + high / 9, 0], 0.013), fin([[bend(y), y, 0], [bend(y), y + 0.03, 0]], [[bend(y) + side * (0.16 + noise(k, i) * 0.12), y + 0.42 + noise(i, k) * 0.2, 0.1 * side], [bend(y) + side * 0.06, y + 0.5 + noise(i, k) * 0.2, 0.05 * side]], [1, 1, 1], { rays: 2, bulge: 0.12 })];
  }).flat();
}).flat();
const staghorn = (): Piece[] => Array.from({ length: 11 }, (_, i) => { const a = i * 2.4; const r = 0.12 + (i % 4) * 0.12; const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; const h = 0.5 + (i % 3) * 0.18; return [cable([[x * 0.3, 0, z * 0.3], [x * 0.9, h * 0.4, z * 0.9], [x * 1.5, h * 0.75, z * 1.5], [x * 1.6, h, z * 1.6]], 0.042), cable([[x * 0.9, h * 0.4, z * 0.9], [x * 1.9, h * 0.6, z * 1.3], [x * 2.1, h * 0.85, z * 1.4]], 0.032), orb(0.042, { at: [x * 1.6, h, z * 1.6] }, 8), orb(0.032, { at: [x * 2.1, h * 0.85, z * 1.4] }, 8)]; }).flat();
const sponge = (): Piece[] => [[0, 0, 0.9], [0.26, 0.08, 0.62], [-0.23, 0.12, 0.7], [0.06, -0.24, 0.5]].map(([x, z, h]) => turned([[0.07, 0], [0.1, h! * 0.4], [0.13, h! * 0.85], [0.125, h!], [0.09, h!], [0.075, h! * 0.7], [0, h! * 0.65]], { at: [x!, 0, z!], turn: [z! * 0.5, 0, -x! * 0.6] }, 18));
/** Cuadernas y quilla de un barco hundido. */
const wreck = (): Piece[] => [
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
const lighthouse = () => [turned([[1.5, 0], [1.42, 0.5], [0.72, 7.4], [1, 7.6], [1, 7.8], [0.62, 7.8]], { color: '#dcd8cc' }, 28), ...[1.6, 4.2].map((y) => turned([[1.3 - y * 0.098 + 0.13, y], [1.3 - (y + 1.2) * 0.098 + 0.13, y + 1.2]], { color: '#8c3428' }, 28)), rod(0.5, 0.5, 1, { at: [0, 8.3, 0], color: '#a8bcc0' }), turned([[0.75, 8.8], [0.5, 9.2], [0, 9.5]], { color: '#8c3428' }, 24), slab(1.6, 1.3, 1.4, 0.04, { at: [2.1, 0.65, 0.2], color: '#d4d0c4' }), slab(1.8, 0.16, 1.6, 0.04, { at: [2.1, 1.36, 0.2], color: '#8c4c34' })];

export class Ocean extends StudioWorld {
  readonly bits;
  readonly fish;
  /** Foco del anzuelo: abajo del todo es la única luz. */
  readonly lamp = new PointLight('#ffe8c0', 0, 22, 0.9);
  private readonly heaven = new Heaven();
  private readonly water: Water;
  private readonly glows;
  private readonly sheet = new Mirror();
  private readonly open: Object3D[];
  private readonly sunlit: Object3D[];
  constructor() {
    super({ mood: MOODS[0]!, near: 40, far: 150, sun: [-7, 13, 12], shadow: 15, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#9cc4d4', '#7ca4ac', '#1c3c44', 1), [[[-30, 50, 24], 30, 30, '#fff0d4', 4]]);
    undersea.depths.value = murk();
    undersea.floor.value = FLOOR;
    const s = this.scene;
    this.heaven.paint('#2c6ca4', '#e8c8a0', '#e0bc90', 0, 0.3);
    this.mirror = this.sheet;
    this.water = new Water(this.sheet, [150, 100], [60, 60], 0, [0, -48.8], { deep: '#0c3c48', shallow: '#2c747c', scale: 0.16, choppy: 0.42, gloss: 0.1 }, (_, z) => (z > 0 ? 0.2 : 0.1), (_, z) => clamp(0.65 + z * 0.02, 0, 1));
    const roof = new Mesh(new PlaneGeometry(150, 100, 1, 1).rotateX(-Math.PI / 2).translate(0, -0.03, -48.8), ceiling());
    const wall = new Mesh(new PlaneGeometry(150, 300).translate(0, -150.05, -34), beyond());
    const rays = [-3, -9, -16].map((z, i) => { const mesh = new Mesh(new PlaneGeometry(46, 62).translate(i * 3 - 2, -31.05, z), shafts()); mesh.renderOrder = 3 + i; return mesh; });
    s.add(this.heaven, this.water.mesh, roof, wall, ...rays, this.lamp);
    this.sheet.hidden.push(roof, wall, ...rays);
    this.open = [this.heaven, this.water.mesh];
    this.sunlit = [roof, ...rays];

    const skin = reef();
    const wet = (color: string, roughness = 0.9, extra = {}) => submerged(new MeshStandardMaterial({ color, roughness, side: DoubleSide, vertexColors: true, ...extra }));
    const rocky = () => submerged(new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, roughness: 1, vertexColors: true }));
    const fishy = (kind: Species) => {
      const hard = kind === 'bota' || kind === 'cofre';
      const scaly = !hard && !['tiburon', 'calamar', 'tortuga', 'farol', 'globo'].includes(kind);
      const swim = hard ? 0 : ({ tortuga: 0.01, globo: 0.03, tiburon: 0.1, leviatan: 0.12, calamar: 0.05 } as Partial<Record<Species, number>>)[kind] ?? 0.07;
      return submerged(new MeshPhysicalMaterial({ roughness: hard ? 0.85 : 0.38, metalness: scaly && kind !== 'payaso' ? 0.3 : 0, clearcoat: hard ? 0 : 0.5, clearcoatRoughness: 0.35, side: DoubleSide, vertexColors: true }), { swim, scaly });
    };
    this.fish = Object.fromEntries(Object.entries(BODIES).map(([kind, make]) => [kind, new Prop(s, [{ tint: true, pieces: make(), material: fishy(kind as Species) }], kind === 'leviatan' || kind === 'cofre' ? 8 : 40)])) as Record<Species, Prop>;
    this.glows = Object.fromEntries(Object.entries(GLOWS).map(([kind, make]) => [kind, new Prop(s, [{ shadow: false, pieces: make(), material: new MeshBasicMaterial({ color: new Color('#a8f0dc').multiplyScalar(2.4), vertexColors: true }) }], kind === 'farol' ? 40 : 8)])) as Partial<Record<Species, Prop>>;
    const crag = (seed: number): Piece[] => [stone(1.5, 0.75, seed, 12, { scale: [1.15, 1, 1] }), stone(0.8, 0.7, seed + 3, 8, { at: [0.7, 0.75, 0.55] }), stone(0.65, 0.7, seed + 5, 7, { at: [-0.75, -0.6, 0.65] })];
    this.bits = {
      rockA: new Prop(s, [{ tint: true, pieces: crag(1), material: rocky() }], 60), rockB: new Prop(s, [{ tint: true, pieces: crag(12), material: rocky() }], 60),
      back: new Prop(s, [{ tint: true, shadow: false, pieces: [stone(2.6, 0.8, 7, 12, { scale: [1.2, 1, 0.8] }), stone(1.6, 0.8, 9, 9, { at: [1.2, 1.7, 0.5] })], material: rocky() }], 60),
      fan: new Prop(s, [{ tint: true, pieces: fan(), material: wet('#ffffff') }], 30), staghorn: new Prop(s, [{ tint: true, pieces: staghorn(), material: wet('#ffffff') }], 30), sponge: new Prop(s, [{ tint: true, pieces: sponge(), material: wet('#ffffff') }], 30),
      brain: new Prop(s, [{ tint: true, pieces: [stone(0.42, 0.12, 4, 12, { scale: [1, 0.72, 1] }), stone(0.24, 0.12, 6, 9, { at: [0.45, -0.04, 0.15], scale: [1, 0.75, 1] })], material: rocky() }], 30),
      kelp: new Prop(s, [{ pieces: kelp(1), material: wet('#6c7034', 0.6) }], 30),
      wreck: new Prop(s, [{ pieces: wreck(), material: submerged(new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, color: '#7c6c54', roughness: 1, vertexColors: true })) }]),
      line: new Prop(s, [{ pieces: [rod(0.0125, 0.0125, 1, {}, 6)], material: new MeshBasicMaterial({ color: '#dce8e4', vertexColors: true }), shadow: false }], 3),
      hook: new Prop(s, [
        { pieces: [strut([0, 0, 0], [0, 0.42, 0], 0.028), cable(Array.from({ length: 9 }, (_, i): Triple => [0.17 - Math.cos(i * 0.44) * 0.17, -Math.sin(i * 0.44) * 0.2, 0]), 0.028), fin([[0.325, 0.03, 0], [0.345, 0.02, 0]], [[0.33, 0.18, 0], [0.34, 0.18, 0]], [1, 1, 1], { rays: 1 }), strut([0.33, 0.13, 0], [0.26, 0.04, 0], 0.014), ring(0.045, 0.014, { at: [0, 0.46, 0] })], material: std('#c8ccd0', 0.22, 0.95) },
        { pieces: [turned([[0, 0], [0.07, 0.04], [0.1, 0.13], [0.08, 0.26], [0.03, 0.34], [0, 0.35]], { at: [0, 0.6, 0] }, 20)], material: std('#54585c', 0.5, 0.8) },
        { pieces: [turned([[0.101, 0.71], [0.104, 0.74], [0.099, 0.78]], {}, 20)], material: std('#c8502c', 0.5) },
      ]),
      bubble: new Prop(s, [{ shadow: false, pieces: [orb(1, {}, 14)], material: bubbleSkin() }], 70),
      mote: new Prop(s, [{ shadow: false, pieces: [orb(1, {}, 6)], material: submerged(new MeshStandardMaterial({ color: '#c8d8d0', roughness: 1, vertexColors: true })) }], 90),
      halo: new Prop(s, [{ tint: true, shadow: false, pieces: [piece(new PlaneGeometry(2, 2), {}, true)], material: halo() }], 40),
      isle: new Prop(s, [{ pieces: [stone(5, 0.7, 5, 12, { scale: [2.2, 0.5, 1] }), stone(3.2, 0.7, 8, 10, { at: [5, 0.2, 0.5], scale: [1.6, 0.5, 1] })], material: new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, color: '#a09c80', roughness: 1, vertexColors: true }) }], 4),
      light: new Prop(s, [{ pieces: lighthouse(), material: std('#ffffff', 0.8) }]),
      gull: new Prop(s, [{ pieces: [pill(0.05, 0.22, { turn: [Math.PI / 2, 0, 0], color: '#e4e4e0' }), ...[-1, 1].flatMap((k) => [fin([[0, 0, -0.07], [0, 0, 0.08]], [[k * 0.32, 0.12, -0.1], [k * 0.32, 0.12, 0.04]], tone('#d4d8d8'), { rays: 2 }), fin([[k * 0.32, 0.12, -0.1], [k * 0.32, 0.12, 0.04]], [[k * 0.7, 0.04, 0.1], [k * 0.66, 0.04, 0.12]], tone('#6c7074'), { rays: 2 })])], material: new MeshStandardMaterial({ side: DoubleSide, roughness: 0.9, vertexColors: true }) }], 6),
      mark: new Prop(s, [{ shadow: false, pieces: [block(1, 0.025, 0.01)], material: new MeshBasicMaterial({ color: '#e4f0ec', transparent: true, opacity: 0.5, vertexColors: true }) }], 8),
    };
  }
  /** Quita lo que no se ve según la altura del ojo, y mueve el agua. */
  begin(time: number, eye: number) {
    undersea.tide.value = time % 900;
    this.water.update(time);
    this.heaven.update(time);
    const above = eye > -9;
    for (const item of this.open) item.visible = above;
    for (const item of this.sunlit) item.visible = eye > -75;
    this.mirror = above ? this.sheet : null;
    for (const prop of [...Object.values(this.bits), ...Object.values(this.fish), ...Object.values(this.glows)]) prop.begin();
  }
  swim(kind: Species, ...at: Parameters<Prop['put']>) {
    this.fish[kind].put(...at);
    this.glows[kind]?.put(...at);
  }
  flush() { for (const prop of [...Object.values(this.bits), ...Object.values(this.fish), ...Object.values(this.glows)]) prop.flush(); }
}
