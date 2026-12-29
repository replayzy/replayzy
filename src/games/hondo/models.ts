import { AdditiveBlending, Color, DoubleSide, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SpotLight } from 'three';
import type { Mood } from '@/game-kit/three';
import { bubbleSkin, cable, chest, cut, dive, dome, ease, eyes, fan, fin, forked, halo, Haze, kelp, loft, murk, orb, pair, piece, Prop, reef, ring, rod, skin, slab, sponge, staghorn, stone, strut, studio, StudioWorld, submerged, tone, turned, undersea, wreck } from '@/game-kit/studio';
import type { Look, Piece, Triple } from '@/game-kit/studio';
import { PLACE } from './cave';

const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.28, threshold: 1, vignette: 0.42, grain: 0.035, contrast: 1.06, saturation: 0.96, ...extra });
/** Arrecife, naufragio, abismo y ciudad hundida. */
export const MOODS: readonly Mood[] = [
  { sky: '#1c7080', above: '#a8e0e8', below: '#2c5058', sun: '#f0fff4', ambient: 1.3, power: 2.4 },
  { sky: '#1c4c44', above: '#94bca8', below: '#24403c', sun: '#d0e4c4', ambient: 1.1, power: 1.7 },
  { sky: '#040f1a', above: '#56809c', below: '#0c1c28', sun: '#7ca0bc', ambient: 0.95, power: 0.9 },
  { sky: '#164048', above: '#a4b8a8', below: '#2c3c38', sun: '#ecd8ac', ambient: 1.1, power: 1.9 },
];
export const LOOKS: readonly Look[] = [look(1.02), look(1.1, { saturation: 0.9 }), look(1.25, { bloom: 0.45 }), look(1.08, { lights: '#fff6e4' })];
/** Foco del submarino, reflejos del sol y niebla en cada zona. */
export const AIR = [
  { beam: 26, glint: 0.8, haze: '#1c5c68', sun: 1 }, { beam: 60, glint: 0.35, haze: '#163c36', sun: 0.6 }, { beam: 120, glint: 0, haze: '#04101a', sun: 0 }, { beam: 60, glint: 0.5, haze: '#17383a', sun: 0.8 },
] as const;
export const PAINT = [
  { rock: '#a49c88', edge: '#d0c0a0', plants: ['#a4505c', '#b88c44', '#74647c', '#8c5c44'] },
  { rock: '#7c8474', edge: '#8c8c70', plants: ['#6c7c48', '#8c7c4c', '#587464', '#7c6450'] },
  { rock: '#5c6470', edge: '#6c747c', plants: ['#5c8080', '#806474', '#747c70', '#6c7c94'] },
  { rock: '#a4947c', edge: '#c0ac88', plants: ['#54806c', '#a4844c', '#5c7c80', '#98684c'] },
] as const;
const FAR = PLACE * 4;

/** Fondo de la cueva: agua que se pierde entre siluetas de roca, con claridad arriba. */
const vista = () => new ShaderMaterial({
  uniforms: { ...undersea, open: { value: 1 } },
  vertexShader: 'varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }',
  fragmentShader: `uniform sampler2D depths; uniform float open; varying vec3 at;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec3 c = textureLod(depths, vec2(fract(at.x / ${FAR}.), .5), 0.).rgb;
      vec3 ink = c * (1.15 + at.y * .03 + open * .5 * exp(-(at.y - 13.) * (at.y - 13.) * .012));
      for (float i = 0.; i < 3.; i++) {
        float x = at.x * (.07 + i * .035) + cameraPosition.x * (.045 - i * .015) + i * 19.;
        float hill = -13. + i * 1.6 * -1. + soft(vec2(x, i)) * 8. + soft(vec2(x * 3.7, i + 4.)) * 2.4;
        float roof = 15. + i * 1.4 - soft(vec2(x + 40., i)) * 7. - soft(vec2(x * 4.1, i + 9.)) * 2.;
        float solid = max(smoothstep(.25, -.25, at.y - hill), smoothstep(-.25, .25, at.y - roof) * (1. - open * .75));
        ink = mix(ink, c * (.84 - i * .17), solid);
      }
      gl_FragColor = vec4(ink, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
    }`,
});
const shafts = () => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { ...undersea, open: { value: 1 } },
  vertexShader: 'varying vec3 at; varying vec2 on; void main() { on = uv; at = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }',
  fragmentShader: `uniform sampler2D caustic; uniform float tide, open; varying vec3 at; varying vec2 on;
    void main() {
      float across = (at.x - at.y * .4) * .019 + at.z * .013;
      float beam = texture2D(caustic, vec2(across + tide * .003, tide * .006)).r * .65 + texture2D(caustic, vec2(across * 2.2 - tide * .004, .4 + tide * .004)).r * .35;
      gl_FragColor = vec4(vec3(.6, .88, .84) * pow(beam, 1.5) * smoothstep(0., .8, on.y) * open * .3, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
    }`,
});
/** Medusa: campana translúcida que late, con luz en el borde. */
const jellySkin = () => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { tide: undersea.tide },
  vertexShader: `uniform float tide; varying vec3 way, eyeAt, ink; varying float low;
    void main() { mat4 m = mat4(1.); ink = vec3(1.); vec3 p = position;
    #ifdef USE_INSTANCING
    m = instanceMatrix;
    #endif
    #ifdef USE_INSTANCING_COLOR
    ink = instanceColor;
    #endif
    low = p.y; float hang = max(0., -p.y);
    p.x += sin(tide * 2.2 + p.y * 3.4 + position.z * 5.) * .13 * hang; p.z += cos(tide * 1.8 + p.y * 2.9 + position.x * 5.) * .1 * hang;
    vec4 spot = modelViewMatrix * m * vec4(p, 1.); eyeAt = -spot.xyz; way = normalMatrix * mat3(m) * normal; gl_Position = projectionMatrix * spot; }`,
  fragmentShader: `varying vec3 way, eyeAt, ink; varying float low;
    void main() { float rim = 1. - abs(dot(normalize(way), normalize(eyeAt)));
      float veil = low > 0. ? .16 + pow(rim, 1.8) * .85 : .55 * exp(low * .7);
      vec3 c = mix(ink, vec3(1., .96, .92), pow(rim, 3.) * .5);
      gl_FragColor = vec4(c * (.75 + rim * .55), veil);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`,
});
const jelly = (): Piece[] => [
  turned([[0.62, 0.0], [0.7, 0.06], [0.7, 0.2], [0.6, 0.42], [0.38, 0.58], [0, 0.65]], {}, 36), turned([[0.46, 0.05], [0.44, 0.24], [0.28, 0.4], [0, 0.45]], {}, 24),
  ...Array.from({ length: 14 }, (_, i) => { const a = i * 0.449; const [x, z] = [Math.cos(a) * 0.62, Math.sin(a) * 0.62]; const long = 0.8 + (i % 4) * 0.22; return cable([[x, 0.03, z], [x * 0.92, -long * 0.35, z * 0.92], [x * 1.02, -long * 0.7, z], [x * 0.85, -long, z * 0.9]], 0.011); }),
  ...Array.from({ length: 4 }, (_, i) => { const a = i * 1.57 + 0.4; const [x, z] = [Math.cos(a) * 0.16, Math.sin(a) * 0.16]; return cable([[x, 0.2, z], [x * 1.2, -0.25, z * 1.2], [x * 0.7, -0.6, z * 0.9], [x * 1.1, -0.95, z]], 0.045); }),
];
/** Mina de amarre con sus espoletas. */
const mine = (): { body: Piece[]; horns: Piece[] } => {
  const ways: Triple[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0.62, 0.62, 0.48], [-0.62, 0.62, 0.48], [0.62, -0.62, 0.48], [-0.62, -0.62, 0.48], [0, 0.1, 1], [0.7, 0.7, -0.2], [-0.7, 0.7, -0.2]];
  return { body: [orb(0.56, {}, 32), ring(0.565, 0.028, { turn: [Math.PI / 2, 0, 0] }), ...Array.from({ length: 16 }, (_, i) => orb(0.024, { at: [Math.cos(i * 0.393) * 0.555, 0.07, Math.sin(i * 0.393) * 0.555] }, 8)), ring(0.1, 0.025, { at: [0, -0.62, 0] }), rod(0.15, 0.18, 0.08, { at: [0, -0.55, 0] })], horns: ways.map(([x, y, z]) => strut([x * 0.53, y * 0.53, z * 0.53], [x * 0.76, y * 0.76, z * 0.76], 0.045)).concat(ways.map(([x, y, z]) => orb(0.055, { at: [x * 0.77, y * 0.77, z * 0.77] }, 12))) };
};
const link = (): Piece[] => [ring(0.055, 0.018, { at: [0, 0.06, 0], scale: [0.8, 1.5, 1] }), ring(0.055, 0.018, { at: [0, -0.06, 0], turn: [0, Math.PI / 2, 0], scale: [0.8, 1.5, 1] })];
/** Barracuda, con la boca entreabierta. Mira a -x, que es hacia donde nada. */
const hunter = (): Piece[] => [
  loft(1.7, [[0, 0.05, -0.05, 0.03], [0.15, 0.09, -0.08, 0.06], [0.45, 0.19, -0.18, 0.13], [0.72, 0.17, -0.17, 0.13], [0.86, 0.12, -0.13, 0.09], [0.96, 0.05, -0.07, 0.045], [1, 0.0, -0.03, 0.01]], skin('#2c3c40', '#94a4a4', '#dce0d8', (had, t, up) => { const k = 1 - 0.4 * ease(0.55, 0.8, Math.sin(t * 60)) * ease(0, 0.3, up) * (1 - ease(0.7, 0.75, t)); return [had[0] * k, had[1] * k, had[2] * k]; }, 0.78)),
  ...Array.from({ length: 12 }, (_, i) => strut([0.62 + (i >> 1) * 0.035, -0.055, (i % 2 ? 1 : -1) * (0.06 - (i >> 1) * 0.007)], [0.625 + (i >> 1) * 0.035, -0.095, (i % 2 ? 1 : -1) * (0.058 - (i >> 1) * 0.007)], 0.006, '#ece8dc')),
  ...forked(-0.82, 0.3, 0.3, tone('#38484c')), fin([[0.05, 0.17, 0], [-0.12, 0.15, 0]], [[-0.1, 0.36, 0], [-0.18, 0.22, 0]], tone('#38484c')), fin([[-0.42, 0.1, 0], [-0.56, 0.07, 0]], [[-0.56, 0.26, 0], [-0.62, 0.12, 0]], tone('#38484c')), fin([[-0.42, -0.1, 0], [-0.56, -0.07, 0]], [[-0.56, -0.26, 0], [-0.62, -0.12, 0]], tone('#38484c')), ...pair(0.32, -0.08, 0.12, 0.26, 0.08, 0.08, tone('#6c7c7c')), ...eyes(0.6, 0.04, 0.085, 0.045, '#d8c060'),
].map((part) => part.rotateY(Math.PI));
const sprat = (): Piece[] => [loft(0.42, [[0, 0.02, -0.02, 0.01], [0.5, 0.06, -0.065, 0.03], [0.85, 0.045, -0.045, 0.025], [1, 0, -0.01, 0.003]], skin('#48606c', '#c0ccd0', '#e8ece8'), {}, [14, 10]), ...forked(-0.2, 0.08, 0.09, tone('#8c9ca0'))];
/** Cachalote. */
const whale = (): Piece[] => [
  loft(14, [[0, 0.16, -0.16, 0.12], [0.12, 0.42, -0.42, 0.3], [0.35, 1.25, -1.2, 1], [0.6, 1.7, -1.7, 1.5], [0.82, 1.75, -1.55, 1.45], [0.95, 1.65, -1.05, 1.15], [0.995, 1.2, -0.5, 0.6], [1, 0.9, -0.2, 0.2]], skin('#3c4850', '#4c5860', '#6c7478', (had) => had, 2), {}, [70, 30]),
  loft(4.4, [[0, 0.05, -0.16, 0.3], [0.5, 0.04, -0.17, 0.22], [1, 0, -0.08, 0.08]], () => tone('#8c9090'), { at: [4, -1.62, 0], turn: [0, 0, 0.05] }, [20, 14]),
  ...[-1, 1].flatMap((k) => [fin([[-6.7, 0, k * 0.1], [-7.1, 0, k * 0.05]], [[-7.7, 0.1, k * 2.1], [-8.1, 0.1, k * 1.3]], tone('#3c4850'), { rays: 2, bulge: 0.12 }), fin([[1.9, -1.1, k * 1.35], [0.8, -1.2, k * 1.3]], [[0.8, -2, k * 2.7], [0.2, -1.9, k * 2.5]], tone('#3c4850'), { rays: 2, bulge: 0.12 })]), ...eyes(2.6, -0.75, 1.42, 0.09, '#241c18'),
];
/** Fuste acanalado de `high` metros, con basa y capitel si está entero. */
const column = (high: number, whole: boolean): Piece[] => {
  const round = Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * Math.PI * 2; const r = 0.5 - Math.abs(Math.sin(a * 10)) * 0.045; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
  const drums = Math.ceil(high / 1.1);
  return [
    ...Array.from({ length: drums }, (_, i) => cut(round, high / drums - 0.03, 0.015, { at: [Math.sin(i * 5) * 0.025, 0.45 + (i + 0.5) * (high / drums), 0], turn: [-Math.PI / 2, 0, 0] })),
    slab(1.4, 0.22, 1.4, 0.03, { at: [0, 0.11, 0] }), turned([[0.66, 0.2], [0.7, 0.27], [0.62, 0.34], [0.58, 0.4], [0.52, 0.46]], {}, 32),
    ...(whole ? [turned([[0.48, 0], [0.55, 0.1], [0.72, 0.28], [0.75, 0.32]], { at: [0, 0.45 + high, 0] }, 32), slab(1.55, 0.2, 1.55, 0.03, { at: [0, 0.87 + high, 0] })] : [stone(0.46, 0.4, 3, 5, { at: [0.05, 0.5 + high, 0], scale: [1, 0.4, 1] })]),
  ];
};
/** Templo caído: seis columnas, entablamento partido y frontón. */
const temple = (): Piece[] => [
  ...[0, 1, 2].map((i) => slab(13 - i * 0.9, 0.36, 5 - i * 0.8, 0.03, { at: [0, 0.18 + i * 0.36, 0] })),
  ...[-5, -3, -1, 1, 3, 5].flatMap((x, i) => column(i === 4 ? 2.4 : 5, i !== 4).map((part) => part.translate(x, 1.08, 0.9))),
  slab(8.6, 0.75, 1.5, 0.04, { at: [-1.9, 7.45, 0.9] }), slab(1.8, 0.7, 1.4, 0.04, { at: [5.2, 7.42, 0.9], turn: [0, 0, -0.05] }), slab(8.8, 0.16, 1.8, 0.03, { at: [-1.9, 7.9, 0.9] }),
  cut([[-6.2, 0], [2.3, 0], [1.5, 0.7], [0.7, 0.9], [-0.6, 1.9]], 0.9, 0.04, { at: [0, 8, 0.9] }), slab(2, 0.7, 1.2, 0.04, { at: [3.6, 1.3, 2.6], turn: [0.2, 0.5, 0.35] }),
];
/** Chimenea volcánica del fondo. */
const smoker = (): Piece[] => [[0, 0, 4.2, 0.8], [1.1, 0.3, 2.6, 0.55], [-0.9, 0.4, 3.1, 0.6]].flatMap(([x, z, h, r]) => [turned(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [r! * (1.3 - t * 0.95 + Math.sin(i * 2.7 + x! * 3) * 0.13), t * h!] as const; }), { at: [x!, 0, z!], turn: [0, 0, -x! * 0.05] }, 14), stone(r! * 1.2, 0.6, 4, 6, { at: [x!, 0.1, z!], scale: [1.2, 0.6, 1.2] })]);
const oyster = (): Piece[] => [[0.0, 1], [-1.15, -1]].map(([tilt, k]) => {
  const shell = fin([[-0.12, 0, 0], [0.12, 0, 0]], [[-0.5, 0, 0.72], [0.5, 0, 0.72]], tone(k! > 0 ? '#d4c4ac' : '#c8b4a4'), { rays: 9, bulge: 0.28 });
  const spots = shell.getAttribute('position');
  for (let i = 0; i < spots.count; i++) { const [x, z] = [spots.getX(i), spots.getZ(i)]; spots.setY(i, -0.2 * k! * Math.max(0, 1 - ((x / 0.62) ** 2 + ((z - 0.42) / 0.5) ** 2))); }
  shell.computeVertexNormals();
  return shell.rotateX(tilt!).translate(0, -0.12, -0.32);
});
const torpedo = (): Piece[] => [turned([[0, -0.52], [0.07, -0.5], [0.13, -0.32], [0.14, 0.3], [0.1, 0.45], [0, 0.52]], { turn: [0, 0, -Math.PI / 2] }, 22), ...[0, 1, 2, 3].map((i) => slab(0.16, i % 2 ? 0.34 : 0.02, i % 2 ? 0.02 : 0.34, 0.008, { at: [-0.42, 0, 0] }))];

export class Sea extends StudioWorld {
  readonly bits;
  /** Foco de proa. */
  readonly beam = new SpotLight('#ffeed0', 0, 26, 0.42, 0.65, 1.1);
  private readonly back;
  private readonly rays;
  constructor() {
    super({ mood: MOODS[0]!, near: 30, far: 80, sun: [-7, 11, 17], shadow: 15, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#8cc0cc', '#4c7c88', '#14282e', 1), [[[-30, 50, 24], 30, 30, '#f4fff4', 3.5]]);
    dive(murk(FAR, [[0, '#1c7080'], [225, '#1c7080'], [290, '#1c4c44'], [485, '#1c4c44'], [545, '#040f1a'], [750, '#040f1a'], [810, '#164048'], [1000, '#164048'], [FAR, '#1c7080']]), FAR, { cave: true, thick: 0.075 });
    const s = this.scene;
    this.haze = new Haze();
    this.haze.density = 0.045;
    this.haze.start = 16;
    this.haze.height = 400;
    this.haze.level = -20;
    this.back = new Mesh(new PlaneGeometry(130, 70), vista());
    this.rays = new Mesh(new PlaneGeometry(70, 30), shafts());
    this.rays.renderOrder = 2;
    this.back.frustumCulled = this.rays.frustumCulled = false;
    s.add(this.back, this.rays, this.beam, this.beam.target);

    const coat = reef();
    const std = (color: string, roughness: number, metalness = 0) => submerged(new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true }));
    const rocky = (color = '#ffffff') => submerged(new MeshStandardMaterial({ map: coat.map, normalMap: coat.normalMap, color, roughness: 1, vertexColors: true }));
    const wet = (color = '#ffffff', roughness = 0.9) => submerged(new MeshStandardMaterial({ color, roughness, side: DoubleSide, vertexColors: true }));
    const crag = (seed: number): Piece[] => [stone(1.5, 0.62, seed, 11, { scale: [1.1, 1.1, 1.2] }), stone(0.75, 0.7, seed + 3, 7, { at: [0.8, 0.5, 0.75] })];
    const glow = (color: string, power: number) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), vertexColors: true });
    const bomb = mine();
    this.bits = {
      rockA: new Prop(s, [{ tint: true, pieces: crag(1), material: rocky() }], 100), rockB: new Prop(s, [{ tint: true, pieces: crag(12), material: rocky() }], 100),
      lip: new Prop(s, [{ tint: true, pieces: [stone(0.95, 0.55, 6, 8, { scale: [1.15, 0.42, 1.25] })], material: rocky() }], 90),
      far: new Prop(s, [{ tint: true, shadow: false, pieces: [stone(2.6, 0.9, 7, 12, { scale: [1.35, 0.95, 0.7] }), stone(1.5, 0.95, 3, 9, { at: [1.5, 1.7, 0.2], scale: [0.8, 1.3, 0.7] }), stone(1.3, 0.95, 15, 9, { at: [-1.6, 1.1, 0.5], scale: [1.1, 0.9, 0.7] }), stone(0.8, 0.95, 21, 7, { at: [0.3, 2.6, 0.1], scale: [0.8, 1.2, 0.8] })], material: rocky() }], 60),
      fan: new Prop(s, [{ tint: true, pieces: fan(), material: wet() }], 40), staghorn: new Prop(s, [{ tint: true, pieces: staghorn(), material: wet() }], 40), sponge: new Prop(s, [{ tint: true, pieces: sponge(), material: wet() }], 40),
      kelp: new Prop(s, [{ pieces: kelp(1), material: wet('#6c7034', 0.6) }], 40),
      pearl: new Prop(s, [{ pieces: [orb(0.19, {}, 22)], material: new MeshPhysicalMaterial({ color: '#f4ece4', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.6, emissive: '#8c7c74', emissiveIntensity: 0.5, vertexColors: true }) }], 80),
      shell: new Prop(s, [{ pieces: oyster(), material: submerged(new MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, side: DoubleSide, vertexColors: true })) }], 14),
      halo: new Prop(s, [{ tint: true, shadow: false, pieces: [piece(new PlaneGeometry(2, 2), {}, true)], material: halo() }], 150),
      bubble: new Prop(s, [{ shadow: false, pieces: [orb(1, {}, 24)], material: bubbleSkin() }], 80),
      mote: new Prop(s, [{ shadow: false, pieces: [orb(1, {}, 6)], material: submerged(new MeshStandardMaterial({ color: '#c8d8d0', roughness: 1, vertexColors: true })) }], 90),
      tank: new Prop(s, [
        { pieces: [turned([[0, -0.4], [0.15, -0.38], [0.19, -0.32], [0.19, 0.2], [0.14, 0.32], [0.06, 0.37], [0.05, 0.42]], {}, 24)], material: std('#d8b03c', 0.35, 0.3) },
        { pieces: [rod(0.05, 0.05, 0.12, { at: [0, 0.46, 0] }), rod(0.028, 0.028, 0.2, { at: [0, 0.47, 0], turn: [0, 0, Math.PI / 2] }), ring(0.195, 0.016, { at: [0, -0.1, 0], turn: [Math.PI / 2, 0, 0] })], material: std('#8c9498', 0.35, 0.9) },
      ], 6),
      jelly: new Prop(s, [{ tint: true, shadow: false, pieces: jelly(), material: jellySkin() }], 18),
      mine: new Prop(s, [{ pieces: bomb.body, material: rocky('#8c6c5c') }, { pieces: bomb.horns, material: std('#a8583c', 0.6, 0.4) }], 16),
      chain: new Prop(s, [{ pieces: link(), material: std('#5c544c', 0.7, 0.6) }], 200),
      fish: new Prop(s, [{ pieces: hunter(), material: submerged(new MeshPhysicalMaterial({ roughness: 0.35, metalness: 0.35, clearcoat: 0.5, side: DoubleSide, vertexColors: true }), { scaly: true }) }], 10),
      tiny: new Prop(s, [{ shadow: false, pieces: sprat(), material: submerged(new MeshStandardMaterial({ roughness: 0.4, metalness: 0.4, side: DoubleSide, vertexColors: true })) }], 160),
      chest: new Prop(s, [{ pieces: chest(), material: wet() }], 6),
      torpedo: new Prop(s, [{ pieces: torpedo(), material: std('#7c8c90', 0.35, 0.7) }, { pieces: [turned([[0.143, 0.1], [0.143, 0.2]], { turn: [0, 0, -Math.PI / 2] }, 22), turned([[0.1, 0.45], [0, 0.525]], { turn: [0, 0, -Math.PI / 2] }, 22)], material: std('#b8482c', 0.45) }], 24),
      shield: new Prop(s, [{ shadow: false, pieces: [ring(0.3, 0.035), ring(0.3, 0.035, { turn: [0, Math.PI / 2, 0] })], material: glow('#7cd0dc', 1.5) }], 4),
      spike: new Prop(s, [{ tint: true, pieces: [stone(0.78, 0.4, 3, 9, { at: [0, 0.25, 0], scale: [1, 0.9, 1] }), stone(0.56, 0.4, 5, 8, { at: [0.05, 0.9, 0], scale: [1, 1.1, 1] }), stone(0.32, 0.4, 7, 7, { at: [0, 1.5, 0.02], scale: [1, 1.7, 1] })], material: rocky() }], 10),
      ship: new Prop(s, [{ pieces: wreck(), material: rocky('#8c7c60') }], 3),
      anchor: new Prop(s, [{ pieces: [strut([0, 0, 0], [0, 2.4, 0], 0.09), cable([[-0.9, 0.55, 0], [-0.55, 0.08, 0], [0, -0.05, 0], [0.55, 0.08, 0], [0.9, 0.55, 0]], 0.09), strut([-0.55, 2.1, 0], [0.55, 2.1, 0], 0.06), ring(0.18, 0.04, { at: [0, 2.55, 0] }), ...[-1, 1].map((k) => cut([[0, 0], [0.34, 0.1], [0.05, 0.42]], 0.12, 0.02, { at: [k * 0.72, 0.45, 0], turn: [0, k > 0 ? 0 : Math.PI, 0] }))], material: rocky('#7c5c48') }], 4),
      temple: new Prop(s, [{ pieces: temple(), material: rocky('#d4c4a4') }], 3), column: new Prop(s, [{ pieces: column(3.4, false), material: rocky('#d4c4a4') }], 10),
      smoker: new Prop(s, [{ pieces: smoker(), material: rocky('#6c6460') }], 6),
      whale: new Prop(s, [{ shadow: false, pieces: whale(), material: submerged(new MeshStandardMaterial({ roughness: 0.6, normalMap: coat.normalMap, vertexColors: true }), { swim: 0.02 }) }]),
      spark: new Prop(s, [{ shadow: false, pieces: [orb(0.05, {}, 8)], material: glow('#74d8c8', 1.8) }], 60),
    };
  }
  /** `cx` es el centro de la vista; `sun`, cuánto entra de arriba. */
  begin(time: number, cx: number, y: number, sun: number) {
    undersea.tide.value = time % 900;
    this.back.position.set(cx, y * 0.4, -34);
    this.rays.position.set(cx, 3, -5);
    this.back.material.uniforms.open!.value = this.rays.material.uniforms.open!.value = sun;
    this.rays.visible = sun > 0.02;
    this.haze!.begin();
    for (const prop of Object.values(this.bits)) prop.begin();
  }
  flush() { for (const prop of Object.values(this.bits)) prop.flush(); }
}
