import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, FrontSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Points, RingGeometry, ShaderMaterial, SphereGeometry } from 'three';
import type { Side } from 'three';
import { clamp, createRng, TAU } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, data, dome, fbm, noise, piece, print, Prop, ridge, ring, rod, slab, stone, strut, studio, StudioWorld, surface, turned } from '@/game-kit/studio';
import type { Look, Piece, Tone } from '@/game-kit/studio';

export const ZONES = ['Nebulosa', 'Los Anillos', 'Cinturón helado', 'Vía Láctea', 'Supernova', 'Última Frontera'] as const;
const mood = (sky: string, above: string, below: string, sun: string, power = 4.2): Mood => ({ sky, above, below, sun, ambient: 0.32, power });
export const MOODS: readonly Mood[] = [
  mood('#07080c', '#c8b0a8', '#2c4048', '#fff2e0'), mood('#0a0806', '#d8c0a0', '#403424', '#ffe8c4'), mood('#04080e', '#a8c8e0', '#243c50', '#f0f6ff'),
  mood('#060608', '#c8c4c0', '#30343c', '#fff4e4'), mood('#0a0605', '#e0a888', '#243c40', '#ffdcb8'), mood('#030406', '#98b0b0', '#1c2a2c', '#f4faff', 4.6),
];
/** Gas de fondo de cada zona: fondo, dos colores de nube y cuánto se nota. */
const CLOUDS: readonly (readonly [string, string, string, number])[] = [
  ['#05070b', '#b04a3c', '#3c8a94', 1], ['#070605', '#a87844', '#5c4c3c', 0.8], ['#03070c', '#3c78a4', '#8cb8cc', 0.75],
  ['#060608', '#b89870', '#4c5c78', 1.1], ['#070504', '#e0743c', '#2c8088', 1.2], ['#020304', '#3c6460', '#28343c', 0.6],
];
/** Tierras y gases de cada zona. */
export const TONES = [
  ['#c89a74', '#a8a49c', '#b87450', '#d8c8a8', '#8ca4ac'], ['#d0ac78', '#b89478', '#c8c0b0', '#e0cca0', '#988878'], ['#b8d0dc', '#a0b4c4', '#dce4e8', '#88a8bc', '#c4c8cc'],
  ['#b0a494', '#c89880', '#d0b888', '#98a898', '#a8a8b0'], ['#c07850', '#d09c68', '#a86048', '#d8c0a0', '#988078'], ['#98b0a4', '#b4b89c', '#88a4ac', '#b0a8a0', '#c8c4b0'],
] as const;

type Spot = readonly [number, number, number];
/** Punto de la esfera para cada punto de la textura: así no hay costura ni polos aplastados. */
const globe = (u: number, v: number): Spot => {
  const [a, p] = [u * TAU, v * Math.PI];
  return [Math.cos(a) * Math.sin(p), -Math.cos(p), Math.sin(a) * Math.sin(p)];
};
const cloudy = ([x, y, z]: Spot, f: number, octaves: number, shift = 0) => fbm(x * f + 20 + shift, y * f + 20, octaves, { z: z * f + 20 });
const IMPACTS = (() => {
  const rng = createRng(77);
  return Array.from({ length: 110 }, () => {
    const [y, a] = [rng() * 2 - 1, rng() * TAU];
    const r = Math.sqrt(1 - y * y);
    return { at: [Math.cos(a) * r, y, Math.sin(a) * r] as Spot, r: 0.03 + rng() ** 3 * 0.24 };
  });
})();
function craters([x, y, z]: Spot) {
  let h = 0;
  for (const { at, r } of IMPACTS) {
    const d = Math.hypot(x - at[0], y - at[1], z - at[2]) / r;
    if (d < 1) h += (d ** 3 - 0.75) * r * 1.6;
    else if (d < 1.6) h += 0.4 * r * (1 - (d - 1) / 0.6) ** 2;
  }
  return h;
}
const grey = (k: number): Tone => [k, k, k];
const SKINS = {
  /** Sin aire: cráteres y mares oscuros. */
  bare: () => surface('orbita-crateres', {
    size: 512, depth: 9,
    height: (u, v) => { const p = globe(u, v); return clamp(0.5 + craters(p) + (cloudy(p, 5, 5) - 0.5) * 0.5, 0, 1); },
    color: (u, v, h) => { const p = globe(u, v); return grey(clamp(0.42 + h * 0.6 - clamp((cloudy(p, 1.6, 3, 9) - 0.5) * 4, 0, 1) * 0.3, 0.12, 1)); },
  }),
  /** Desierto con cañones y casquetes. */
  desert: () => surface('orbita-desierto', {
    size: 512, depth: 7,
    height: (u, v) => { const p = globe(u, v); return clamp(cloudy(p, 3.2, 6) * 0.8 + craters(p) * 0.5 + 0.1 - Math.max(0, ridge(p[0] * 1.6 + 9, p[1] * 1.6 + 9, 3, p[2] * 1.6 + 9) - 0.82) * 1.4, 0, 1); },
    color: (u, v, h) => {
      const p = globe(u, v);
      const land = blendTone([0.42, 0.33, 0.29], [1, 0.95, 0.88], clamp(h * 1.9 - 0.45, 0, 1));
      return blendTone(land, [1, 1, 1], clamp((Math.abs(p[1]) - 0.86 + (h - 0.5) * 0.25) * 14, 0, 1));
    },
  }),
  /** Mares, continentes y hielo en los polos. */
  ocean: () => surface('orbita-oceano', {
    size: 512, depth: 6,
    height: (u, v) => Math.max(0.52, cloudy(globe(u, v), 1.9, 6)),
    color: (u, v, h) => {
      const p = globe(u, v);
      const wet = blendTone([0.03, 0.12, 0.24], [0.08, 0.3, 0.4], clamp((cloudy(p, 1.9, 4) - 0.4) * 8, 0, 1));
      const land = blendTone([0.2, 0.28, 0.13], [0.56, 0.45, 0.3], clamp((h - 0.53) * 9 + (cloudy(p, 4, 3, 5) - 0.5) * 2, 0, 1));
      return blendTone(h > 0.522 ? land : wet, [0.92, 0.95, 0.97], clamp((Math.abs(p[1]) - 0.84 + (h - 0.52)) * 16, 0, 1));
    },
    rough: (_, __, h) => (h > 0.522 ? 0.95 : 0.32),
  }),
  /** Hielo agrietado. */
  ice: () => surface('orbita-hielo', {
    size: 512, depth: 5,
    height: (u, v) => { const p = globe(u, v); return clamp(0.35 + cloudy(p, 5, 5) * 0.4 + craters(p) * 0.25 - crack(p) * 0.25, 0, 1); },
    color: (u, v, h) => { const p = globe(u, v); return blendTone(blendTone([0.62, 0.74, 0.8], [0.97, 0.98, 1], clamp(h * 2.4 - 0.7, 0, 1)), [0.5, 0.36, 0.28], crack(p) * 0.75); },
    rough: (u, v) => 0.35 + noise(u * 24, v * 24, 4, 24) * 0.4,
  }),
  /** Bandas que se enroscan y alguna tormenta. */
  gas: () => surface('orbita-gas', {
    size: 512, depth: 0.6,
    height: (u, v) => { const [x, y, z] = globe(u, v); const swirl = (fbm(x * 3 + 20, y * 9 + 20, 5, { z: z * 3 + 20 }) - 0.5) * 0.22; return fbm(4, (y + swirl) * 7 + 30, 4); },
    color: (u, v, h) => {
      const p = globe(u, v);
      const band = blendTone([0.5, 0.36, 0.27], [1, 0.96, 0.88], clamp((h - 0.28) * 2.3, 0, 1));
      const d = Math.hypot(p[0] - 0.86, (p[1] + 0.34) * 1.9, p[2] - 0.38);
      return blendTone(band, [0.7, 0.34, 0.22], clamp((0.26 - d) * 9, 0, 1) * (0.7 + Math.sin(d * 60) * 0.2));
    },
  }),
  /** Costra negra. Las grietas van aparte, encendidas. */
  lava: () => surface('orbita-lava', {
    size: 512, depth: 8,
    height: (u, v) => { const p = globe(u, v); return clamp(cloudy(p, 5, 5) * 0.7 + 0.2 - melt(p) * 0.4, 0, 1); },
    color: (_, __, h) => blendTone([0.05, 0.045, 0.045], [0.26, 0.23, 0.22], h),
  }),
  embers: () => surface('orbita-brasas', { size: 512, height: () => 0, color: (u, v) => { const k = melt(globe(u, v)); return [clamp(k * 1.5, 0, 1), clamp(k * k * 0.75, 0, 1), k ** 4 * 0.3]; } }),
  /** Superficie de estrella: células brillantes y manchas. */
  star: () => surface('orbita-estrella', {
    size: 512, height: () => 0,
    color: (u, v) => { const p = globe(u, v); const k = clamp(ridge(p[0] * 5 + 20, p[1] * 5 + 20, 4, p[2] * 5 + 20) * 0.7 + cloudy(p, 2.4, 3) * 0.7 - 0.25, 0, 1); return blendTone([0.75, 0.22, 0.04], [1, 0.86, 0.56], k); },
  }),
};
const crack = ([x, y, z]: Spot) => clamp((ridge(x * 1.9 + 20, y * 1.9 + 20, 3, z * 1.9 + 20) - 0.8) * 7, 0, 1);
const melt = ([x, y, z]: Spot) => clamp((ridge(x * 2.3 + 30, y * 2.3 + 30, 4, z * 2.3 + 30) - 0.72) * 5, 0, 1);

/** Nubes sueltas alrededor de los mundos con mar. */
let veil: ReturnType<typeof data> | null = null;
function weather() {
  if (veil) return veil;
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [a, b, c] = globe(x / size, y / size);
    const bend = cloudy([a, b, c], 2, 3, 7) * 1.4;
    const k = clamp((fbm(a * 2.6 + 20 + bend, b * 5 + 20 + bend, 5, { z: c * 2.6 + 20 }) - 0.5) * 5, 0, 1);
    pixels.set([255, 255, 255, k * 235], (y * size + x) * 4);
  }
  return (veil = data(pixels, size, size, true));
}
/** Anillos: surcos, huecos y polvo, de dentro afuera. */
let grooves: ReturnType<typeof data> | null = null;
function furrows() {
  if (grooves) return grooves;
  const pixels = new Uint8Array(512 * 4 * 4);
  for (let x = 0; x < 512; x++) {
    const t = x / 512;
    const k = 0.55 + fbm(t * 34 + 3, 2, 5) * 0.55;
    const gap = Math.abs(t - 0.62) < 0.035 || Math.abs(t - 0.9) < 0.008 ? 0.06 : 1;
    const alpha = clamp(t * 9, 0, 1) * clamp((1 - t) * 14, 0, 1) * gap * (0.35 + fbm(t * 22 + 9, 7, 4) * 0.95) * (t < 0.22 ? 0.45 : 1);
    for (let y = 0; y < 4; y++) pixels.set([k * 255, k * 0.93 * 255, k * 0.82 * 255, clamp(alpha, 0, 1) * 255].map((n) => Math.min(255, n)), (y * 512 + x) * 4);
  }
  return (grooves = data(pixels, 512, 4, true));
}

const PLACE = `mat4 m = mat4(1.); ink = vec3(1.);
  #ifdef USE_INSTANCING
  m = instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  ink = instanceColor;
  #endif
`;
const FINISH = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Mancha de luz que mira a cámara. `spikes` le pone los destellos de un telescopio. */
const glow = (power: number, spikes = false) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { power: { value: power } },
  vertexShader: `varying vec2 at; varying vec3 ink; void main() { at = uv * 2. - 1.; ${PLACE} gl_Position = projectionMatrix * modelViewMatrix * m * vec4(position, 1.); }`,
  fragmentShader: `uniform float power; varying vec2 at; varying vec3 ink; void main() { float d = length(at); float a = pow(max(0., 1. - d), 3.) + .5 * smoothstep(.16, .0, d);
    ${spikes ? 'a = smoothstep(.13, .02, d) * 2. + pow(max(0., 1. - d), 5.) * .5; vec2 k = vec2(abs(at)); a += (exp(-k.y * 70.) * pow(max(0., 1. - k.x), 3.) + exp(-k.x * 70.) * pow(max(0., 1. - k.y), 3.)) * .9;' : ''}
    gl_FragColor = vec4(ink * a * power, 1.);${FINISH} }`,
});
/** Atmósfera: brilla en el borde y solo del lado del sol. */
const air = (side: Side, power: number) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, side, uniforms: { power: { value: power }, outer: { value: side === BackSide ? 1 : 0 } },
  vertexShader: `varying vec3 ink, face, way; varying float day; void main() { ${PLACE} vec4 p = modelViewMatrix * m * vec4(position, 1.); vec3 n = normalize(mat3(m) * normal); day = dot(n, normalize(vec3(-10., 6., 5.))); face = normalize(normalMatrix * n); way = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float power, outer; varying vec3 ink, face, way; varying float day; void main() { float d = abs(dot(normalize(face), normalize(way)));
    float a = mix(pow(1. - d, 3.2), pow(smoothstep(0., .5, d), 2.), outer); gl_FragColor = vec4(ink * a * power * smoothstep(-.45, .7, day), 1.);${FINISH} }`,
});

/** Nubes de gas del fondo: dos capas de la misma foto a distinta escala, teñidas según la zona. */
function backdrop() {
  const { map } = surface('orbita-fondo', {
    size: 512, height: () => 0,
    color: (u, v) => {
      const bend = fbm(u * 3, v * 3, 4, { period: 3, z: 30 }) * 0.9;
      const gas = fbm(u * 3 + bend, v * 3 + bend, 6, { period: 3, gain: 0.55 });
      const veins = 1 - Math.abs(fbm(u * 4 + bend, v * 4, 6, { period: 4, z: 12, gain: 0.58 }) - 0.5) * 5;
      return [clamp((gas - 0.3) * 2, 0, 1), clamp(veins, 0, 1), clamp((fbm(u * 5, v * 5 + bend, 6, { period: 5, z: 50, gain: 0.6 }) - 0.34) * 2.4, 0, 1)];
    },
  });
  const mesh = new Mesh(new PlaneGeometry(190, 190).rotateX(-Math.PI / 2), new ShaderMaterial({
    depthWrite: false,
    uniforms: { map: { value: map }, deep: { value: new Color() }, one: { value: new Color() }, two: { value: new Color() }, power: { value: 1 } },
    vertexShader: 'varying vec2 at; void main() { vec4 p = modelMatrix * vec4(position, 1.); at = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 deep, one, two; uniform float power; varying vec2 at; void main() {
      vec3 a = texture2D(map, at / 76.).rgb; vec3 b = texture2D(map, at / 31. + .37).rgb;
      float body = a.r * (.45 + b.r * .9);
      vec3 c = deep + (one * body * (.3 + a.g * .75) + two * a.b * (.25 + b.r * .5) * (1. - body * .5)) * .85 * power;
      // Vetas de polvo oscuro por delante del gas.
      c *= 1. - smoothstep(.25, .9, b.b * a.g) * .7;
      gl_FragColor = vec4(c, 1.);${FINISH} }`,
  }));
  mesh.position.y = -34;
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;
  return mesh;
}
/** Campo de estrellas a varias profundidades. Se repite sin que se note al avanzar. */
function starfield() {
  const rng = createRng(12);
  const count = 1500;
  const [spots, tints, sizes] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count)];
  const colors = ['#ffffff', '#cfe0ff', '#fff0d8', '#ffd8b0', '#ffc090'].map((c) => new Color(c));
  for (let i = 0; i < count; i++) {
    spots.set([(rng() - 0.5) * 84, -5 - rng() * 26, rng() * 70], i * 3);
    const bright = rng() ** 14;
    colors[Math.floor(rng() ** 1.6 * 5)]!.clone().multiplyScalar(0.16 + rng() ** 3 * 0.6 + bright * 1.6).toArray(tints, i * 3);
    sizes[i] = 1.5 + rng() * 0.9 + bright * 4.5;
  }
  const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(spots, 3)).setAttribute('tint', new BufferAttribute(tints, 3)).setAttribute('size', new BufferAttribute(sizes, 1));
  const points = new Points(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { tall: { value: 860 }, middle: { value: 0 } },
    vertexShader: 'attribute vec3 tint; attribute float size; uniform float tall, middle; varying vec3 ink; void main() { ink = tint; vec3 p = position; p.z = middle + mod(p.z - middle, 70.) - 38.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = size * max(1., tall / 860.); }',
    fragmentShader: `varying vec3 ink; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(ink * smoothstep(1., .1, d), 1.);${FINISH} }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = -1;
  return points;
}

/** Línea fina alrededor de un planeta: tiempo que queda (`life`) o dónde te atrapa (a trazos). */
class Hoop {
  readonly mesh = new Mesh(new RingGeometry(0.93, 1.07, 160, 1).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { ink: { value: new Color() }, life: { value: 1 }, alpha: { value: 1 }, dashes: { value: 0 }, spin: { value: 0 }, thick: { value: 0.02 } },
    vertexShader: 'varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 ink; uniform float life, alpha, dashes, spin, thick; varying vec2 at; void main() {
      float r = abs(length(at) - 1.), soft = fwidth(r) * 1.2; float turn = fract(atan(at.x, -at.y) / 6.2831853 + 1.);
      float a = 1. - smoothstep(thick - soft, thick + soft, r);
      if (dashes > 0.) a *= smoothstep(.0, .06, abs(fract((turn + spin) * dashes) - .5) - .16);
      else { float faint = (1. - smoothstep(thick * .3, thick * .3 + soft, r)) * .3; a = turn < life ? a : faint; }
      gl_FragColor = vec4(ink, a * alpha);${FINISH} }`,
  }));
  set(x: number, z: number, radius: number, color: string, { life = 1, alpha = 1, dashes = 0, spin = 0, thick = 0.02 }) {
    this.mesh.visible = true;
    this.mesh.position.set(x, -0.05, z);
    this.mesh.scale.setScalar(radius);
    const { uniforms } = this.mesh.material;
    uniforms.ink!.value.set(color);
    Object.entries({ life, alpha, dashes, spin, thick: thick / radius }).forEach(([key, value]) => { uniforms[key]!.value = value; });
  }
}

const TAIL = 46;
/** Cola del cometa: gas y polvo que se abren y se apagan. */
class Tail {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly spots = new BufferAttribute(new Float32Array(TAIL * 6), 3).setUsage(DynamicDrawUsage);
  constructor(a: string, b: string) {
    const [side, index] = [new Float32Array(TAIL * 4), [] as number[]];
    for (let i = 0; i < TAIL; i++) {
      side.set([-1, i / (TAIL - 1), 1, i / (TAIL - 1)], i * 4);
      if (i < TAIL - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const geometry = new BufferGeometry().setAttribute('position', this.spots).setAttribute('side', new BufferAttribute(side, 2)).setIndex(index);
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { near: { value: new Color(a) }, far: { value: new Color(b) }, time: { value: 0 } },
      vertexShader: 'attribute vec2 side; varying vec2 at; void main() { at = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 near, far; uniform float time; varying vec2 at; void main() { float t = at.y, w = abs(at.x);
        float wisps = .75 + .25 * sin(at.x * 9. + sin(t * 14. - time * 9.) * 1.6);
        float a = exp(-w * w * 5.) * pow(t, 1.7) * wisps * .75 * (1. - smoothstep(.8, 1., w)); float core = exp(-w * w * 90.) * pow(t, 2.6) * 1.5;
        gl_FragColor = vec4(mix(far, near, t * t) * a + near * core, 1.);${FINISH} }`,
    }));
    this.mesh.frustumCulled = false;
  }
  draw(trail: readonly { x: number; y: number }[], scale: number, time: number) {
    this.mesh.visible = trail.length > 2;
    this.mesh.material.uniforms.time!.value = time;
    if (!this.mesh.visible) return;
    for (let i = 0; i < TAIL; i++) {
      // Con el rastro a medias, lo que falta se junta en la punta.
      const k = Math.max(0, i - (TAIL - trail.length));
      const [here, before, after] = [trail[k]!, trail[Math.max(0, k - 1)]!, trail[Math.min(trail.length - 1, k + 1)]!];
      const [dx, dy] = [after.x - before.x, after.y - before.y];
      const long = Math.hypot(dx, dy) || 1;
      const wide = 0.2 + (1 - i / TAIL) * 0.3;
      this.spots.setXYZ(i * 2, here.x * scale - (dy / long) * wide, -0.02, here.y * scale + (dx / long) * wide);
      this.spots.setXYZ(i * 2 + 1, here.x * scale + (dy / long) * wide, -0.02, here.y * scale - (dx / long) * wide);
    }
    this.spots.needsUpdate = true;
  }
}

/** Inclinación con la que un plano mira a la cámara, que está arriba y delante. */
export const FACE = -1.03;
const dusty = () => surface('orbita-roca', { size: 256, depth: 7, height: (u, v) => fbm(u * 9, v * 9, 5, { period: 9, gain: 0.6 }), color: (_, __, h) => grey(0.55 + h * 0.6) });
/** Lo que viaja: un núcleo de hielo sucio, o una sonda. */
export class Comet {
  readonly group = new Group();
  readonly tail: Tail;
  constructor(skin: string, a: string, b: string) {
    this.tail = new Tail(a, b);
    const layers: { pieces: Piece[]; material: MeshStandardMaterial }[] = [];
    const metal = (color: string, roughness = 0.35) => new MeshStandardMaterial({ color, metalness: 0.9, roughness, vertexColors: true });
    if (skin === 'robot') layers.push(
      { pieces: [slab(0.3, 0.3, 0.34, 0.02)], material: metal('#c89a4c', 0.42) },
      { pieces: [turned([[0, 0], [0.12, 0.02], [0.22, 0.08], [0.21, 0.09], [0.11, 0.035], [0, 0.015]], { at: [0, 0.16, 0] }), strut([0, 0.16, 0], [0, 0.36, 0], 0.012), ...[-1, 1].map((k) => strut([k * 0.14, 0, 0], [k * 0.3, 0, 0], 0.016))], material: metal('#d4d6d8') },
      { pieces: [-1, 1].map((k) => slab(0.5, 0.02, 0.26, 0.005, { at: [k * 0.54, 0, 0] })), material: new MeshPhysicalMaterial({ color: '#1c2c50', metalness: 0.4, roughness: 0.2, clearcoat: 1, vertexColors: true }) },
    );
    else if (skin === 'perro') layers.push(
      { pieces: [turned([[0, 0.5], [0.05, 0.46], [0.2, 0.06], [0.25, -0.12], [0.25, -0.2], [0, -0.2]], { turn: [0.9, 0, 0.5] })], material: metal('#c8cacc') },
      { pieces: [ring(0.24, 0.014, { at: [0, 0, 0], turn: [0.9 + Math.PI / 2, 0, 0.5] }), ...[0, 1, 2, 3].map((i) => strut([0, 0, 0], [Math.cos(i * 1.571 + 0.6) * 0.62, -0.1, Math.sin(i * 1.571 + 0.6) * 0.62], 0.01))], material: metal('#8c9094') },
    );
    else {
      const rock = dusty();
      const seed = skin.charCodeAt(0) % 9;
      layers.push({ pieces: [stone(0.13, 0.75, seed, 6, { scale: [1.2, 0.9, 1] })], material: new MeshStandardMaterial({ color: new Color(a).lerp(new Color('#8c8880'), 0.45), map: rock.map, normalMap: rock.normalMap, roughness: 0.75, vertexColors: true }) });
    }
    const prop = new Prop(this.group, layers);
    prop.begin();
    prop.put(0, 0, 0);
    prop.flush();
  }
}

const icon = (kind: 'shield' | 'clock') => print(`orbita-${kind}`, 256, 256, (ctx) => {
  const color = kind === 'shield' ? '#7cc8f0' : '#f0b860';
  Object.assign(ctx, { fillStyle: '#0c1016', strokeStyle: color, lineWidth: 12, lineJoin: 'round', lineCap: 'round' });
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeRect(14, 14, 228, 228);
  ctx.beginPath();
  if (kind === 'shield') {
    ctx.moveTo(128, 58);
    ctx.lineTo(188, 80);
    ctx.quadraticCurveTo(190, 164, 128, 200);
    ctx.quadraticCurveTo(66, 164, 68, 80);
    ctx.closePath();
  } else {
    ctx.arc(128, 128, 64, 0, TAU);
    ctx.moveTo(128, 88);
    ctx.lineTo(128, 128);
    ctx.lineTo(156, 146);
  }
  ctx.stroke();
});

export class Space extends StudioWorld {
  readonly bits;
  readonly tail: Mesh;
  private readonly hoops = Array.from({ length: 9 }, () => new Hoop());
  private readonly cloud = backdrop();
  private readonly stars = starfield();
  private readonly gasMap;
  private hoop = 0;

  constructor(comet: Comet) {
    super({ mood: MOODS[0]!, near: 300, far: 400, sun: [-10, 6, 5], shadow: 13, detail: 2048 });
    this.look = LOOK;
    this.surroundings = studio(dome('#0c1018', '#18202a', '#06080c', 1), [[[-60, 40, 40], 30, 30, '#fff2e0', 8], [[60, -10, -30], 70, 20, '#40586c', 0.8]]);
    const s = this.scene;
    this.tail = comet.tail.mesh;
    s.add(this.cloud, this.stars, this.tail, comet.group, ...this.hoops.map(({ mesh }) => mesh));
    // El polo queda en -z: así `rz` es el giro del planeta y `rx` y `ry`, su inclinación.
    const sphere = (r = 1, detail = 64) => piece(new SphereGeometry(r, detail, Math.ceil(detail * 0.7)), { turn: [-Math.PI / 2, 0, 0] }, true);
    const card = () => piece(new PlaneGeometry(2, 2), {}, true);
    const world = (skin: ReturnType<typeof surface>, normal = 1) => {
      const material = new MeshStandardMaterial({ map: skin.map, normalMap: skin.normalMap, roughnessMap: skin.roughnessMap, roughness: 1, metalness: 0, envMapIntensity: 0.6, vertexColors: true });
      material.normalScale.setScalar(normal);
      return material;
    };
    const solid = (material: MeshStandardMaterial | MeshBasicMaterial, max = 12) => new Prop(s, [{ tint: true, pieces: [sphere()], material }], max);
    const [bare, lava, gas, star] = [SKINS.bare(), SKINS.lava(), SKINS.gas(), SKINS.star()];
    this.gasMap = gas.map?.clone() ?? null;
    const giant = world(gas);
    giant.map = this.gasMap;
    const molten = world(lava);
    molten.emissiveMap = SKINS.embers().map;
    molten.emissive.set('#ffffff');
    molten.emissiveIntensity = 3.2;
    const sun = new MeshBasicMaterial({ map: star.map, vertexColors: true });
    sun.color.setScalar(2.1);
    const flat = new RingGeometry(1.28, 1.95, 128, 1);
    const [spots, uv] = [flat.getAttribute('position'), flat.getAttribute('uv')];
    for (let i = 0; i < spots.count; i++) uv.setXY(i, clamp((Math.hypot(spots.getX(i), spots.getY(i)) - 1.28) / 0.67, 0.002, 0.998), 0.5);
    const steel = new MeshStandardMaterial({ color: '#c0c4c8', metalness: 0.9, roughness: 0.35, vertexColors: true });
    const cells = new MeshPhysicalMaterial({ color: '#1c2c50', metalness: 0.4, roughness: 0.2, clearcoat: 1, vertexColors: true });
    const beacon = (kind: 'shield' | 'clock') => new Prop(s, [
      { pieces: [slab(0.42, 0.42, 0.24, 0.02), rod(0.012, 0.012, 0.3, { at: [0.12, 0.34, 0] }), ...[-1, 1].map((k) => strut([k * 0.2, 0, 0], [k * 0.36, 0, 0], 0.02))], material: steel },
      { pieces: [-1, 1].map((k) => slab(0.42, 0.34, 0.02, 0.005, { at: [k * 0.56, 0, 0] })), material: cells },
      { pieces: [piece(new PlaneGeometry(0.34, 0.34), { at: [0, 0, 0.122] }, true)], material: new MeshBasicMaterial({ map: icon(kind), vertexColors: true, color: '#ffffff' }), shadow: false },
    ], 4);
    const stony = dusty();
    const boulders = () => new MeshStandardMaterial({ map: stony.map, normalMap: stony.normalMap, color: '#8c8278', roughness: 1, vertexColors: true });
    this.bits = {
      bare: solid(world(bare)), desert: solid(world(SKINS.desert())), ocean: solid(world(SKINS.ocean())), ice: solid(world(SKINS.ice())), gas: solid(giant), lava: solid(molten), star: solid(sun),
      weather: new Prop(s, [{ pieces: [sphere(1.018)], material: new MeshStandardMaterial({ map: weather(), transparent: true, depthWrite: false, roughness: 1, vertexColors: true }), shadow: false }], 8),
      air: new Prop(s, [{ tint: true, shadow: false, pieces: [sphere(1.13)], material: air(BackSide, 1.1) }, { tint: true, shadow: false, pieces: [sphere(1.022)], material: air(FrontSide, 0.9) }], 12),
      ring: new Prop(s, [{ tint: true, pieces: [piece(flat, {}, true)], material: new MeshStandardMaterial({ map: furrows(), transparent: true, alphaTest: 0.04, side: DoubleSide, roughness: 1, vertexColors: true }) }], 8),
      moon: new Prop(s, [{ pieces: [sphere(0.24, 32)], material: world(bare) }], 6),
      rockA: new Prop(s, [{ tint: true, pieces: [stone(1, 0.7, 3, 7, { scale: [1, 0.8, 0.9] })], material: boulders() }], 40),
      rockB: new Prop(s, [{ tint: true, pieces: [stone(1, 0.8, 8, 7, { scale: [1.1, 0.75, 0.8] })], material: boulders() }], 40),
      shield: beacon('shield'), clock: beacon('clock'),
      glint: new Prop(s, [{ tint: true, shadow: false, pieces: [card()], material: glow(1.3, true) }], 44),
      glow: new Prop(s, [{ tint: true, shadow: false, pieces: [card()], material: glow(1) }], 30),
      dot: new Prop(s, [{ tint: true, shadow: false, pieces: [piece(new SphereGeometry(0.045, 12, 8), {}, true)], material: new MeshBasicMaterial({ vertexColors: true }) }], 24),
      bubble: new Prop(s, [{ shadow: false, tint: true, pieces: [sphere(0.46, 40)], material: air(FrontSide, 1.6) }]),
    };
  }
  /** Colores del fondo, de una zona a la siguiente. */
  tint(from: number, to: number, t: number) {
    const [a, b] = [CLOUDS[from]!, CLOUDS[to]!];
    const { uniforms } = this.cloud.material;
    (['deep', 'one', 'two'] as const).forEach((key, i) => uniforms[key]!.value.set(a[i] as string).lerp(new Color(b[i] as string), t));
    uniforms.power!.value = a[3] + (b[3] - a[3]) * t;
  }
  begin(x: number, z: number, time: number) {
    this.hoop = 0;
    for (const { mesh } of this.hoops) mesh.visible = false;
    for (const prop of Object.values(this.bits)) prop.begin();
    this.cloud.position.set(x, -34, z);
    this.stars.material.uniforms.middle!.value = z;
    if (this.gasMap) this.gasMap.offset.x = (time * 0.012) % 1;
  }
  circle(...at: Parameters<Hoop['set']>) {
    this.hoops[this.hoop++]?.set(...at);
  }
  flush() { for (const prop of Object.values(this.bits)) prop.flush(); }
}
const LOOK: Look = { exposure: 1, bloom: 0.32, threshold: 1, vignette: 0.38, grain: 0.04, contrast: 1.06, saturation: 0.95 };
