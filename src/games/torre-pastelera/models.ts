import { BackSide, BufferAttribute, Color, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2 } from 'three';
import { clamp, lerp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, dome, fbm, fitted, join, noise, orb, piece, Prop, ring, rod, slab, strut, studio, StudioWorld, surface, tone, turned } from '@/game-kit/studio';
import type { Look, Piece, Tone } from '@/game-kit/studio';
import { broadTree, foliage } from '@/game-kit/studio/nature';

const TAU = Math.PI * 2;
const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
const hash = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1;

/** La plaza, por encima de las nubes, el atardecer y el borde del espacio. */
export const MOODS: readonly Mood[] = [
  { sky: '#a8b4b8', above: '#d4e0e8', below: '#8c8070', sun: '#ffeccc', ambient: 0.9, power: 2.9 },
  { sky: '#9cb8cc', above: '#dceaf4', below: '#a4b0b8', sun: '#fff4e0', ambient: 0.95, power: 2.8 },
  { sky: '#b88468', above: '#d8b8a8', below: '#7c5c5c', sun: '#ffb070', ambient: 0.85, power: 3.5 },
  { sky: '#0c1420', above: '#8ca0bc', below: '#3c5878', sun: '#fff6ec', ambient: 0.6, power: 2.9 },
];
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.12, threshold: 1.1, vignette: 0.36, grain: 0.03, contrast: 1.07, saturation: 0.96, ...extra });
export const LOOKS: readonly Look[] = [look(0.86), look(0.84), look(0.88, { shades: '#f4e8f0', lights: '#fff4e4' }), look(0.9, { contrast: 1.1, bloom: 0.07 })];
/** Lo que se ve al fondo: cielo, luz y sombra de las nubes, cuánto cubren y cuánto espacio hay. */
const AIRS = [
  { top: '#5c84a4', middle: '#b4c0c4', low: '#a8b4b8', lit: '#f4f4f0', shade: '#8ca0b0', cover: 0, space: 0 },
  { top: '#2c6494', middle: '#a4c4d8', low: '#6c94b0', lit: '#fcf8f0', shade: '#8ca4b8', cover: 1, space: 0 },
  { top: '#384c74', middle: '#e09c68', low: '#4c4c58', lit: '#f4bc88', shade: '#645458', cover: 0.95, space: 0 },
  { top: '#010204', middle: '#040a14', low: '#0c3050', lit: '#f0f4f8', shade: '#6c8ca8', cover: 0.55, space: 1 },
] as const;
const TINTS = ['top', 'middle', 'low', 'lit', 'shade'] as const;

/** Bizcocho, relleno, cobertura y fruta de cada sabor. */
export const FLAVORS = [
  { cake: '#d8a860', fill: '#dccfb4', cream: '#d8ccb4', fruit: 'raspberry' },
  { cake: '#503024', fill: '#d8c0a4', cream: '#3a2018', fruit: 'cherry' },
  { cake: '#94985c', fill: '#dcd4b8', cream: '#d0c8a8', fruit: 'blueberry' },
  { cake: '#8c3028', fill: '#dcd2c2', cream: '#dcd0c0', fruit: 'cherry' },
  { cake: '#e0bc78', fill: '#b8783c', cream: '#5c3420', fruit: 'raspberry' },
  { cake: '#c89c6c', fill: '#5c3048', cream: '#c4a47c', fruit: 'blueberry' },
] as const;

/** Tela, remate y si es metálico. */
const SHIPS: Record<string, readonly [cloth: string, trim: string, metal?: number]> = {
  gato: ['#d8ccb0', '#7c2c28'], raton: ['#8c9498', '#3c4448'], oso: ['#a87848', '#4c3020'], conejo: ['#e0d4bc', '#b8602c'], rana: ['#74845c', '#d0c498'],
  pinguino: ['#282c30', '#d8d4c8'], zorro: ['#a04c2c', '#e0d0b0'], pulpo: ['#54344c', '#c09c5c'], robot: ['#b4babc', '#5c6468', 0.9],
};

const canvasSkin = () => surface('pastel-lona', {
  size: 512, depth: 3,
  height: (u, v) => clamp(0.55 + fbm(u * 60, v * 60, 2, { period: 60 }) * 0.2 - Math.max(0, 1 - Math.abs(((u * 14) % 1) - 0.5) * 34) * 0.35 - Math.max(0, 1 - Math.abs(((v * 7) % 1) - 0.5) * 60) * 0.2, 0, 1),
  color: (u, v, h) => times([1, 1, 1], 0.66 + h * 0.42 + (fbm(u * 6, v * 6, 4, { period: 6 }) - 0.5) * 0.16),
});

/** Dirigible de reparto: trae cada piso colgado de cuatro cabos. */
export class Ship {
  readonly group = new Group();
  private readonly blade: Mesh;
  constructor(id: string) {
    const [cloth, trim, metal = 0] = SHIPS[id] ?? SHIPS.gato!;
    const skin = canvasSkin();
    const add = (pieces: Piece[], material: MeshStandardMaterial) => {
      const mesh = new Mesh(join(pieces), material);
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const fabric = (color: string) => new MeshStandardMaterial({ color, map: skin.map, normalMap: skin.normalMap, roughness: metal ? 0.38 : 0.72, metalness: metal, vertexColors: true });
    // Silueta de zepelín: morro lleno y cola afilada.
    const radius = (t: number) => 0.43 * Math.sqrt(Math.max(0, Math.sin(Math.PI * t ** 0.72))) * (1 - t * 0.12);
    const hull = (from: number, to: number, grow: number) => piece(new LatheGeometry(Array.from({ length: 33 }, (_, i) => { const t = from + ((to - from) * i) / 32; return new Vector2(radius(t) + grow, (t - 0.46) * 2.5); }), 40), { turn: [0, 0, -Math.PI / 2] }, true);
    add([hull(0, 1, 0)], fabric(cloth));
    add([hull(0, 0.07, 0.006), hull(0.44, 0.52, 0.005), ...[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * TAU + Math.PI / 4;
      return slab(0.46, 0.3, 0.025, 0.01, { at: [1.1, Math.cos(a) * 0.25, Math.sin(a) * 0.25], turn: [a, 0, 0] });
    })], fabric(trim));
    add([slab(0.72, 0.17, 0.24, 0.05, { at: [-0.05, -0.56, 0] }), slab(0.76, 0.03, 0.28, 0.01, { at: [-0.05, -0.66, 0] })], std('#5c3c28', 0.5));
    add([slab(0.6, 0.07, 0.25, 0.01, { at: [-0.07, -0.53, 0] })], std('#10181c', 0.1, 0.4));
    add([
      ...[-0.32, 0.22].flatMap((x) => [-1, 1].map((k) => strut([x, -0.48, k * 0.1], [x, -0.36, k * 0.16], 0.01))),
      ring(0.1, 0.014, { at: [0, -0.72, 0], turn: [Math.PI / 2, 0, 0] }), rod(0.05, 0.03, 0.16, { at: [0.38, -0.56, 0], turn: [0, 0, Math.PI / 2] }),
    ], std('#a4a09c', 0.35, 0.95));
    this.blade = add([slab(0.02, 0.44, 0.05, 0.008, { turn: [0, 0.3, 0] }), orb(0.032)], std('#c0a070', 0.4, 0.3));
    this.blade.position.set(0.48, -0.56, 0);
  }
  spin(time: number) {
    this.blade.rotation.x = time * 34;
  }
}

// Repostería
/** Miga con poros: el color lo pone cada sabor. */
const crumb = () => surface('pastel-miga', {
  size: 512, depth: 6,
  height: (u, v) => {
    const pore = Math.max(0, noise(u * 52, v * 52, 3, 52) - 0.66) * 1.5 + Math.max(0, noise(u * 24, v * 24, 8, 24) - 0.78) * 1.8;
    return clamp(0.72 + (fbm(u * 60, v * 60, 3, { period: 60 }) - 0.5) * 0.5 - pore, 0, 1);
  },
  color: (u, v, h) => times([1, 1, 1], 0.6 + h * 0.46 + (fbm(u * 5, v * 5, 4, { period: 5 }) - 0.5) * 0.3),
});
/** Crema alisada con espátula. */
const spatula = () => surface('pastel-crema', {
  size: 512, depth: 3,
  height: (u, v) => fbm(u * 4, v * 26, 3, { period: 0 }) * 0.6 * Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 14) + fbm(u * 5, v * 5, 3, { period: 5 }) * 0.4,
  color: (u, v) => times([1, 1, 1], 0.88 + fbm(u * 5, v * 5, 4, { period: 5, z: 4 }) * 0.2),
  rough: (_, __, h) => 0.34 + h * 0.4,
});
/** Roseta de manga pastelera: estrías que giran al subir. */
function rosette(): Piece {
  const shape = new LatheGeometry([[0.19, 0], [0.205, 0.05], [0.17, 0.12], [0.115, 0.19], [0.05, 0.26], [0, 0.31]].map(([x, y]) => new Vector2(x, y)), 48);
  const spots = shape.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const grow = 0.86 + 0.2 * Math.abs(Math.sin(Math.atan2(z, x) * 4 + y * 11));
    spots.setXYZ(i, x * grow, y, z * grow);
  }
  shape.computeVertexNormals();
  return piece(shape);
}
const raspberry = (): Piece[] => Array.from({ length: 34 }, (_, i) => {
  const t = (i + 0.5) / 34;
  const [a, r] = [i * 2.4, 0.105 * Math.sqrt(Math.max(0.02, 1 - t ** 2.4))];
  return orb(0.036, { at: [Math.cos(a) * r, 0.02 + t * 0.19, Math.sin(a) * r], color: i % 3 ? '#ffffff' : '#d8c8c8' }, 8);
});

// La plaza
const plaster = () => surface('pastel-revoco', {
  size: 512, depth: 2, height: (u, v) => fbm(u * 30, v * 30, 4, { period: 30 }),
  color: (u, v) => times([1, 1, 1], 0.82 + (fbm(u * 3, v * 3, 5, { period: 3 }) - 0.5) * 0.5 + (fbm(u * 24, v * 2, 3, { period: 0 }) - 0.5) * 0.1),
});
const tiles = () => surface('pastel-tejas', {
  size: 512, depth: 9,
  height: (u, v) => Math.abs(Math.sin(u * 9 * Math.PI)) * 0.7 + ((v * 7) % 1) * 0.3,
  color: (u, v, h) => times(blendTone(tone('#6c3828'), tone('#c0805c'), clamp(noise(Math.floor(u * 9), Math.floor(v * 7), 4) * 0.8 + h * 0.3, 0, 1)), 0.66 + h * 0.36),
});
const cobbles = () => surface('pastel-adoquin', {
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
function house(wide: number, floors: number, deep: number) {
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

/** Nube suelta: una lámina que mira a la cámara, con relieve y sombra por debajo. */
const vapour = () => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { lit: { value: new Color() }, shade: { value: new Color() }, time: { value: 0 } },
  vertexShader: `varying vec2 on; varying float seed; void main() { on = uv * 2. - 1.; mat4 m = mat4(1.);
    #ifdef USE_INSTANCING
    m = instanceMatrix;
    #endif
    seed = fract(dot(m[3].xz, vec2(.37, .71))) * 40.; vec4 p = modelViewMatrix * vec4(m[3].xyz, 1.);
    p.xy += position.xy * vec2(length(m[0].xyz), length(m[1].xyz)); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 lit, shade; uniform float time; varying vec2 on; varying float seed;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float layers(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += soft(p) * a; p = p * 2.03 + 17.1; a *= .5; } return s; }
    float body(vec2 q) { float flat0 = q.y < -.1 ? (q.y + .1) * 2.4 : q.y; return 1. - length(vec2(q.x * .95, flat0 * 1.25)) + (layers(q * 2.2 + seed + time * .01) - .5) * 1.25; }
    void main() { float n = body(on); float edge = smoothstep(1., .72, max(abs(on.x), abs(on.y))); float a = smoothstep(.12, .62, n) * edge; if (a < .01) discard;
      float light = clamp(.55 + (n - body(on + vec2(-.12, .16))) * 1.5 + on.y * .4, 0., 1.);
      gl_FragColor = vec4(mix(shade, lit, light), a * .92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
/** Fondo: cielo arriba y, por debajo del horizonte, el mar de nubes o la Tierra. */
class Below extends Mesh<SphereGeometry, ShaderMaterial> {
  constructor() {
    super(new SphereGeometry(90, 40, 28), new ShaderMaterial({
      side: BackSide, depthWrite: false, depthTest: false,
      uniforms: { ...Object.fromEntries(TINTS.map((key) => [key, { value: new Color() }])), cover: { value: 0 }, space: { value: 0 }, time: { value: 0 } },
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 top, middle, low, lit, shade; uniform float cover, space, time; varying vec3 way;
        float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float layers(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += soft(p) * a; p = p * 2.03 + 17.1; a *= .5; } return s; }
        void main() {
          vec3 w = normalize(way); float h = w.y + space * .2;
          vec3 c = mix(middle, top, pow(max(h, 0.), .5));
          vec2 g = w.xz / (abs(w.y) + .5) * 150.; float s = hash(floor(g));
          c += space * step(0., h) * step(.988, s) * smoothstep(.45, .05, length(fract(g) - .5)) * (.25 + (s - .988) * 60.);
          if (h < 0.) {
            float d = -h + mix(.05, .16, space); vec2 p = w.xz / d * mix(1.5, 1.9, space) + vec2(time * .006, 0.);
            float land = smoothstep(.5, .56, layers(p * .55 + 30.)) * space;
            vec3 base = mix(low, mix(vec3(.05, .075, .035), vec3(.16, .12, .07), layers(p * 2.)), land);
            float warp = layers(p * .8 + 4.); float n = layers(p * mix(1.1, 1.5, space) + warp * 1.6);
            float veil = smoothstep(.66 - cover * .34, .84 - cover * .22, n);
            float light = clamp(.5 + (n - layers(p * mix(1.1, 1.5, space) + warp * 1.6 + vec2(-.1, -.14))) * 4.4, 0., 1.);
            vec3 sea = mix(base, mix(shade, lit, light), veil * step(.001, cover));
            c = mix(c, sea, smoothstep(0., mix(.16, .012, space), -h) * mix(1., .92, space));
          }
          c += space * vec3(.16, .42, .8) * (exp(-abs(h) * mix(26., 60., step(0., h))) * .9);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.renderOrder = -10;
    this.frustumCulled = false;
  }
}

export class Pantry extends StudioWorld {
  readonly bits;
  private readonly houses: Prop[];
  private readonly below = new Below();
  private readonly cloudy = vapour();
  constructor() {
    super({ mood: MOODS[0]!, near: 26, far: 72, sun: [-7, 15, 8], shadow: 11, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#a4bccc', '#c8ccc8', '#786c60', 0.75), [[[-26, 40, 20], 26, 20, '#fff0d8', 5], [[30, 20, -30], 14, 34, '#dce8f0', 2.2], [[20, 34, 30], 30, 6, '#ffffff', 1.8]]);
    const s = this.scene;
    s.add(this.below);
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const glossy = (color = '#ffffff', roughness = 0.3) => new MeshPhysicalMaterial({ color, roughness, clearcoat: 0.8, clearcoatRoughness: 0.18, vertexColors: true });
    const textured = ({ map, normalMap, roughnessMap }: ReturnType<typeof surface>, extra: object = {}) => new MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, vertexColors: true, ...extra });
    const [miga, crema, wall, roof, floor] = [crumb(), spatula(), plaster(), tiles(), cobbles()];
    const cube = (material: MeshStandardMaterial, max: number, bevel = 0.012) => new Prop(s, [{ tint: true, pieces: [slab(1, 1, 1, bevel)], material }], max);
    const marble = () => glossy('#dcd8d0', 0.32);
    const lay = piece(new PlaneGeometry(130, 130), { turn: [-Math.PI / 2, 0, 0] }, true);
    const uv = lay.getAttribute('uv') as BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 22);
    const tree = broadTree();
    const small = (list: Piece[], k: number) => list.map((part) => part.scale(k, k, k));
    const berries = (pieces: Piece[], material: MeshStandardMaterial, extra: Piece[] = []) => new Prop(s, [{ pieces, material }, ...(extra.length ? [{ pieces: extra, material: std('#54682c', 0.7) }] : [])], 60);
    this.bits = {
      sponge: cube(fitted(textured(miga), 0.95), 130), cream: cube(fitted(new MeshPhysicalMaterial({ map: crema.map, normalMap: crema.normalMap, roughnessMap: crema.roughnessMap, roughness: 1, clearcoat: 0.35, clearcoatRoughness: 0.35, vertexColors: true }), 0.5), 130),
      leaf: cube(fitted(new MeshStandardMaterial({ normalMap: crema.normalMap, roughnessMap: crema.roughnessMap, roughness: 0.75, metalness: 1, vertexColors: true }), 0.9), 40),
      jelly: new Prop(s, [{ tint: true, pieces: [slab(1, 1, 1, 0.03)], material: new MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.78, envMapIntensity: 1.6, vertexColors: true }) }], 20),
      // Canto redondeado de la cobertura y gotas que resbalan.
      lip: new Prop(s, [{ tint: true, pieces: [rod(1, 1, 1, { turn: [0, 0, Math.PI / 2] }, 14)], material: glossy() }], 170),
      corner: new Prop(s, [{ tint: true, pieces: [orb(1, {}, 12)], material: glossy() }], 170),
      drip: new Prop(s, [{ tint: true, pieces: [turned([[0, -0.26], [0.034, -0.254], [0.058, -0.232], [0.062, -0.2], [0.052, -0.15], [0.055, -0.06], [0.08, 0], [0.13, 0.04], [0, 0.07]], {}, 12)], material: glossy() }], 1500),
      raspberry: berries(raspberry(), glossy('#a01c30', 0.42)), blueberry: berries([orb(0.085, { at: [0, 0.075, 0] }, 16), ring(0.026, 0.009, { at: [0.02, 0.155, 0], turn: [Math.PI / 2, 0.2, 0] })], std('#34405c', 0.62)),
      cherry: berries([orb(0.115, { at: [0, 0.1, 0], scale: [1, 0.92, 1] }, 20)], glossy('#6c0c18', 0.14), [cable([[0, 0.18, 0], [0.02, 0.3, 0.01], [0.09, 0.43, 0.02]], 0.009)]),
      rosette: new Prop(s, [{ tint: true, pieces: [rosette()], material: glossy('#ffffff', 0.5) }], 70),
      board: new Prop(s, [{ pieces: [slab(1, 0.05, 1, 0.012), slab(0.94, 0.05, 0.94, 0.012, { at: [0, -0.04, 0] })], material: std('#c8b484', 0.34, 0.9) }], 14),
      column: new Prop(s, [{ pieces: [rod(0.075, 0.09, 0.8, {}, 20), turned([[0, 0.36], [0.09, 0.36], [0.13, 0.42], [0.14, 0.46], [0, 0.46]]), turned([[0, -0.46], [0.15, -0.46], [0.15, -0.42], [0.1, -0.38], [0.09, -0.34], [0, -0.34]])], material: marble() }], 50),
      rope: new Prop(s, [{ pieces: [rod(0.011, 0.011, 1, {}, 6)], material: std('#4c4034', 0.9) }], 4), pin: new Prop(s, [{ pieces: [rod(0.02, 0.02, 0.2, {}, 10), ring(0.04, 0.012, { at: [0, 0.13, 0] })], material: std('#b4b4b0', 0.3, 0.95) }], 4),
      ground: new Prop(s, [{ pieces: [lay], material: textured(floor), shadow: true }]),
      plinth: new Prop(s, [
        { pieces: [0, 1, 2].map((i) => slab(7.4 - i * 0.9, 0.24, 7.4 - i * 0.9, 0.03, { at: [0, 0.12 + i * 0.24, 0] })), material: textured(wall, { color: '#a49c90' }) },
        { pieces: [turned([[0, 0.72], [1.7, 0.72], [1.7, 0.8], [1.1, 0.88], [0.62, 1.02], [0.56, 1.3], [0.62, 1.5], [1.3, 1.62], [2.9, 1.68], [3.06, 1.76], [3.02, 1.8], [0, 1.8]], {}, 64)], material: marble() },
      ]),
      tree: new Prop(s, [{ pieces: small(tree.trunk, 0.52), material: std('#5c4836', 0.95) }, { pieces: small(tree.leaves, 0.52), material: foliage('bush'), tint: true }], 26),
      lamp: new Prop(s, [
        { pieces: [turned([[0, 0], [0.16, 0], [0.14, 0.12], [0.06, 0.2], [0.035, 0.4], [0.03, 2.2], [0.09, 2.26], [0, 2.26]], {}, 14), turned([[0.15, 2.62], [0.16, 2.65], [0.05, 2.76], [0, 2.86]], {}, 6)], material: std('#24282a', 0.5, 0.6) },
        { pieces: [rod(0.14, 0.09, 0.36, { at: [0, 2.44, 0] }, 6)], material: new MeshStandardMaterial({ color: '#e8dcc0', emissive: '#ffd8a0', emissiveIntensity: 0.35, roughness: 0.3, vertexColors: true }) },
      ], 14),
      cloud: new Prop(s, [{ shadow: false, pieces: [piece(new PlaneGeometry(2, 2), {}, true)], material: this.cloudy }], 60),
    };
    this.houses = ([[3.4, 3, 2.8, '#c8b490', '#4c5c54'], [2.9, 4, 2.8, '#b88c70', '#34444c'], [4.2, 3, 3, '#d0c8b8', '#6c4434']] as const).map(([wide, floors, deep, paint, wood]) => {
      const parts = house(wide, floors, deep);
      return new Prop(s, [
        { pieces: parts.walls, material: textured(wall, { color: paint }) }, { pieces: parts.trim, material: std('#b0a898', 0.9) }, { pieces: parts.glass, material: std('#1c2830', 0.08, 0.5) },
        { pieces: parts.shutters, material: std(wood, 0.75) }, { pieces: parts.iron, material: std('#1c2022', 0.5, 0.6) }, { pieces: parts.roof, material: textured(roof) },
      ], 14);
    });
  }

  private get props() {
    return [...Object.values(this.bits), ...this.houses];
  }
  begin(height: number, time: number) {
    for (const prop of this.props) prop.begin();
    const up = clamp(height / 20, 0, 2.999);
    const from = Math.floor(up);
    const t = clamp((up - from - 0.35) * 2, 0, 1);
    this.blend(MOODS[from]!, MOODS[from + 1]!, t);
    this.look = LOOKS[t > 0.5 ? from + 1 : from]!;
    const [a, b] = [AIRS[from]!, AIRS[from + 1]!];
    const { uniforms } = this.below.material;
    for (const key of TINTS) (uniforms[key]!.value as Color).set(a[key]).lerp(SPARE.set(b[key]), t);
    uniforms.cover!.value = lerp(a.cover, b.cover, t) * clamp((height - 20) / 8, 0, 1);
    (uniforms.low!.value as Color).lerp(this.sky, 1 - clamp((height - 20) / 8, 0, 1));
    uniforms.space!.value = lerp(a.space, b.space, t);
    uniforms.time!.value = this.cloudy.uniforms.time!.value = time;
    (this.cloudy.uniforms.lit!.value as Color).copy(uniforms.lit!.value as Color);
    (this.cloudy.uniforms.shade!.value as Color).copy(uniforms.shade!.value as Color);
    // La ciudad se pierde en la bruma antes de quitarla.
    const veil = clamp((height - 10) / 14, 0, 1);
    this.fog.near = lerp(20, 13, veil);
    this.fog.far = lerp(58, 25, veil);
    this.town(height, time);
  }
  flush() {
    for (const prop of this.props) prop.flush();
    this.below.position.copy(this.camera.position);
  }

  private town(height: number, time: number) {
    const { bits, houses } = this;
    if (height < 25) {
      bits.ground.put(0, -2.6, 0);
      bits.plinth.put(0, -2.6, 0);
      for (let i = 0; i < 26; i++) {
        const angle = i * 0.4833 + (i % 2) * 0.1;
        // Hueco por donde mira la cámara.
        if (Math.cos(angle - 0.62) > 0.72) continue;
        const far = i % 2 ? 11.5 : 17 + (i % 3) * 1.6;
        houses[i % 3]!.put(Math.sin(angle) * far, -2.6, Math.cos(angle) * far, { ry: angle + Math.PI, s: 1 + (i % 4) * 0.08 });
        if (i % 2) bits.tree.put(Math.sin(angle + 0.24) * 8.6, -2.6, Math.cos(angle + 0.24) * 8.6, { ry: i * 2, s: 0.85 + hash(i) * 0.3, color: ['#8c9c54', '#7c9050', '#a0a05c'][i % 3]! });
        else bits.lamp.put(Math.sin(angle + 0.1) * 7.2, -2.6, Math.cos(angle + 0.1) * 7.2, { ry: i });
      }
    }
    for (let i = 0; i < 40; i++) {
      const y = 12 + i * 1.3;
      if (Math.abs(y - height + 2) > 18) continue;
      const angle = i * 2.4 + time * 0.01;
      // Delante de la torre no pasa ninguna.
      if (Math.cos(angle - 0.6) > 0.35) continue;
      const far = 10 + (i % 4) * 3;
      const size = 2.6 + hash(i) * 2.6;
      bits.cloud.put(Math.sin(angle) * far, y, Math.cos(angle) * far, { sx: size * 1.5, sy: size * 0.8 });
    }
  }
}
const SPARE = new Color();
