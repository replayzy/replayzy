import { Color, DataTexture, FloatType, Vector2, Vector3 } from 'three';
import type { Data3DTexture, Texture } from 'three';
import { PERIOD } from '../land';

/** Hora y tiempo de una misión. */
export interface Weather {
  /** Altura del sol sobre el horizonte y rumbo, en grados. De noche es la luna. */
  sun: readonly [height: number, bearing: number];
  power: number;
  /** Bruma: 1 es un día claro. */
  haze: number;
  /** Nubes: cuánto cielo tapan, y entre qué alturas. */
  cover: number;
  base: number;
  top: number;
  dense: number;
  night: number;
  exposure: number;
  shades: string;
  lights: string;
  saturation: number;
}

const RAYLEIGH = [5.802e-3, 13.558e-3, 33.1e-3] as const;
const MIE = 3.996e-3;
const OZONE = [0.65e-3, 1.881e-3, 0.085e-3] as const;
const [GROUND, TOP] = [6371, 6471];

/** Luz del sol que llega hasta una altura (en km) tras cruzar la atmósfera. */
export function sunlight(elevation: number, haze: number, height = 0.6): Color {
  const [sx, sy] = [Math.cos(elevation), Math.sin(elevation)];
  const y = GROUND + height;
  const b = y * sy;
  const length = -b + Math.sqrt(b * b - y * y + TOP * TOP);
  const depth = [0, 0, 0];
  for (let i = 0; i < 40; i++) {
    const t = ((i + 0.5) / 40) ** 2 * length;
    const step = ((2 * (i + 0.5)) / 1600) * length;
    const h = Math.max(0, Math.hypot(sx * t, y + sy * t) - GROUND);
    for (let c = 0; c < 3; c++) depth[c]! += (RAYLEIGH[c]! * Math.exp(-h / 8) + MIE * haze * 1.11 * Math.exp(-h / 1.2) + OZONE[c]! * Math.max(0, 1 - Math.abs(h - 25) / 15)) * step;
  }
  return new Color(Math.exp(-depth[0]!), Math.exp(-depth[1]!), Math.exp(-depth[2]!));
}

const blank = () => {
  const texture = new DataTexture(new Float32Array(4), 1, 1, undefined, FloatType);
  texture.needsUpdate = true;
  return texture;
};

/** Lo que comparten todos los materiales de una escena: aire, sol, nubes y relieve. */
export function createAir() {
  return {
    uSky: { value: blank() as Texture },
    uRelief: { value: blank() as Texture },
    uHeights: { value: blank() as Texture },
    uWeather: { value: blank() as Texture },
    uNoise: { value: null as Data3DTexture | null },
    uSun: { value: new Vector3(0, 1, 0) },
    uSunColor: { value: new Color() },
    uHaze: { value: 1 },
    uNight: { value: 0 },
    uCover: { value: 0.4 },
    uLayer: { value: new Vector2(1400, 2600) },
    uWind: { value: new Vector2() },
    uTime: { value: 0 },
    uEye: { value: new Vector3() },
  };
}
export type Air = ReturnType<typeof createAir>;

/** Cielo y aire en GLSL: dispersión de Rayleigh y Mie, en metros. */
export const AIR = /* glsl */`
  uniform sampler2D uSky, uRelief, uHeights, uWeather;
  uniform vec3 uSun, uSunColor, uEye;
  uniform float uHaze, uNight, uCover, uTime;
  uniform vec2 uLayer, uWind;
  const float PERIOD = ${PERIOD.toFixed(1)};
  vec2 skyUv(vec3 d) {
    float c = dot(normalize(d.xz + 1e-6), normalize(uSun.xz + 1e-6));
    return vec2(acos(clamp(c, -1., 1.)) / 3.14159265, .5 + .5 * sign(d.y) * sqrt(abs(d.y)));
  }
  vec3 skyAt(vec3 d) { return texture2D(uSky, skyUv(d)).rgb; }
  /** Aire entre dos puntos: lo que deja pasar. */
  vec3 airPath(vec3 from, vec3 to, float d) {
    vec2 H = vec2(8000., 1200.);
    vec2 a = exp(-max(from.y, 0.) / H), b = exp(-max(to.y, 0.) / H);
    float dy = (to.y - from.y);
    vec2 od = abs(dy) < 1. ? a * d : H * (a - b) / dy * d;
    return exp(-(vec3(5.8, 13.5, 33.1) * 1.35e-6 * od.x + 2.2e-5 * uHaze * od.y));
  }
  vec3 airGlow(vec3 d) { return skyAt(normalize(vec3(d.x, max(d.y, .012) + .012, d.z))); }
  float cloudMap(vec2 p) {
    vec4 w = texture2D(uWeather, (p + uWind) / 26000.);
    return clamp((w.r - (1. - uCover)) / max(uCover, .05), 0., 1.);
  }
  /** Sol que llega a un punto: lo tapan las montañas y las nubes. */
  float sunAt(vec3 p) {
    float ridge = texture2D(uRelief, p.xz / PERIOD).a;
    float lit = smoothstep(-14., 26., p.y - ridge);
    float up = max(uLayer.x + 250. - p.y, 0.);
    float cloud = smoothstep(.12, .75, cloudMap(p.xz + uSun.xz / max(uSun.y, .12) * up)) * step(1., up);
    return lit * (1. - .8 * cloud);
  }
`;

/** Cielo entero visto desde el suelo, sin el disco del sol. Se calcula una vez por misión. */
export const SKY_FRAGMENT = /* glsl */`
  #define PI 3.14159265
  varying vec2 at;
  uniform float height, haze, power, night;
  const float G = 6371., T = 6471.;
  vec2 hit(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r, q = b * b - c; return q < 0. ? vec2(-1.) : vec2(-b - sqrt(q), -b + sqrt(q)); }
  vec3 dens(float h) { return vec3(exp(-h / 8.), exp(-h / 1.2) * haze, max(0., 1. - abs(h - 25.) / 15.)); }
  vec3 fade(vec3 od) { return exp(-(vec3(5.802, 13.558, 33.1) * 1e-3 * od.x + 4.44e-3 * od.y + vec3(.65, 1.881, .085) * 1e-3 * od.z)); }
  void main() {
    float az = at.x * PI, s = at.y * 2. - 1., y = sign(s) * s * s;
    vec3 d = vec3(sin(az) * sqrt(1. - y * y), y, cos(az) * sqrt(1. - y * y));
    vec3 sun = vec3(0., sin(height), cos(height));
    vec3 o = vec3(0., G + .9, 0.);
    vec2 up = hit(o, d, T), low = hit(o, d, G);
    float far = low.x > 0. ? low.x : up.y;
    float mu = dot(d, sun), g = .78;
    float pr = 3. / (16. * PI) * (1. + mu * mu);
    float pm = 3. / (8. * PI) * (1. - g * g) * (1. + mu * mu) / ((2. + g * g) * pow(1. + g * g - 2. * g * mu, 1.5));
    vec3 od = vec3(0.), sum = vec3(0.);
    for (int i = 0; i < 40; i++) {
      float a = float(i) / 40., b = float(i + 1) / 40.;
      a *= a; b *= b;
      float ds = (b - a) * far;
      vec3 p = o + d * (a + b) * .5 * far;
      float r = length(p);
      vec3 rho = dens(max(0., r - G));
      od += rho * ds * .5;
      vec3 light = vec3(0.);
      float reach = hit(p, sun, T).y;
      for (int j = 0; j < 10; j++) {
        float e = (float(j) + .5) / 10.;
        light += dens(max(0., length(p + sun * e * e * reach) - G)) * reach * 2. * e / 10.;
      }
      float dusk = smoothstep(-.12, .02, dot(p / r, sun) + sqrt(max(0., 1. - (G / r) * (G / r))));
      vec3 lit = fade(od + light) * dusk;
      // La luz que rebota más de una vez llega de todas partes y con menos color.
      vec3 again = fade(od) * sqrt(fade(light)) * dusk * .055;
      sum += (lit * (rho.x * vec3(5.802, 13.558, 33.1) * 1e-3 * pr + rho.y * 3.996e-3 * pm) + again * (rho.x * vec3(5.802, 13.558, 33.1) * 1e-3 + rho.y * 3.996e-3) * .9) * ds;
      od += rho * ds * .5;
    }
    vec3 c = sum * power;
    // Resplandor de la noche: nunca es negra del todo.
    c += night * mix(vec3(.018, .026, .05), vec3(.05, .046, .06), exp(-abs(y) * 7.));
    gl_FragColor = vec4(c, 1.);
  }
`;
export const QUAD_VERTEX = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }';
