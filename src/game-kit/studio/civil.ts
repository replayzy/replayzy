import { Color, DoubleSide, Group, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { BufferGeometry, Material } from 'three';
import type { Triple } from './model';
import { noise } from './noise';
import { ANKLE, beanie, cloth, ELBOW, HAND, JOINT, KNEE, locks, peaked, ponytail, SHOULDER } from './person';
import type { Print, Tailor } from './person';
import { blendMax, blendMin, brick, egg, melt, sculpt, tube } from './sculpt';
import type { Field } from './sculpt';
import { blendTone, tone } from './surface';
import type { Tone } from './surface';

const side = (p: Triple, k: number): Triple => [p[0] * k, p[1], p[2]];
const mid = (a: Triple, b: Triple, t: number): Triple => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const bell = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2));

const NOISE = `
  float gHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float gSoft(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(gHash(i), gHash(i + vec3(1, 0, 0)), f.x), mix(gHash(i + vec3(0, 1, 0)), gHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gHash(i + vec3(0, 0, 1)), gHash(i + vec3(1, 0, 1)), f.x), mix(gHash(i + vec3(0, 1, 1)), gHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
/** Relieve fino de cada tejido, en metros. Se apaga de lejos para que no centellee. */
const GRAINS = {
  cotton: { h: '(sin(p.x * 2600.) * sin(p.y * 2600.)) * .00012 + gSoft(p * vec3(70., 26., 70.)) * .0022;', dirt: .22 },
  wool: { h: 'gSoft(p * 420.) * .0011 + gSoft(p * vec3(60., 22., 60.)) * .0028;', dirt: .26 },
  leather: { h: 'abs(gSoft(p * 210.) - .5) * .0016 + abs(gSoft(p * 64.) - .5) * .002;', dirt: .34 },
  skin: { h: 'gSoft(p * 900.) * .00028 + abs(gSoft(p * vec3(190., 330., 190.)) - .5) * .0005;', dirt: .1 },
  hair: { h: 'gSoft(p * vec3(620., 34., 620.)) * .0026;', dirt: .5 },
  felt: { h: 'gSoft(p * 640.) * .0006 + gSoft(p * 36.) * .0016;', dirt: .3 },
} as const;
type Grain = keyof typeof GRAINS;
/** Añade a un material poro, trama y suciedad que no se repiten. `dust` es la altura hasta la que sube el polvo. */
export function grained<T extends Material>(material: T, kind: Grain, dust = 0): T {
  const { h, dirt } = GRAINS[kind];
  const [before, key] = [material.onBeforeCompile, material.customProgramCacheKey()];
  const own = material instanceof MeshPhysicalMaterial && Boolean(material.map);
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    if (!own) {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 restAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrestAt = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 restAt;');
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nfloat gHigh(vec3 p) { return ${h} }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float stain = gSoft(restAt * 9.) * .6 + gSoft(restAt * 31.) * .4; diffuseColor.rgb *= 1. + (stain - .55) * ${(dirt * 2).toFixed(2)};
          ${dust > 0 ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .27, .15), smoothstep(${dust.toFixed(2)}, 0., restAt.y + stain * .22) * .7);` : ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 ax = dFdx(restAt), ay = dFdy(restAt); float seen = smoothstep(.0045, .0008, max(length(ax), length(ay)));
          float at = gHigh(restAt); vec2 slope = vec2(gHigh(restAt + ax) - at, gHigh(restAt + ay) - at) * seen;
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), rx = cross(sy, normal), ry = cross(normal, sx); float turn = dot(sx, rx) * faceDirection;
          normal = normalize(abs(turn) * normal - sign(turn) * (slope.x * rx + slope.y * ry)); }`);
  };
  material.customProgramCacheKey = () => `${key}-${kind}-${dust}`;
  return material;
}

/** Pliegues: tiran de la axila y del codo, y se amontonan sobre el cinto, la corva y el bajo. */
function folds(x: number, y: number, z: number): number {
  const out = Math.abs(x);
  const arm = out > 0.215 && y > 0.8;
  if (arm) {
    const run = (out - 0.185) * 0.64 + (1.31 - y) * 0.77;
    const across = (out - 0.185) * 0.77 - (1.31 - y) * 0.64;
    const wave = 1 - Math.abs(noise(run * 17 + across * 9 + z * 6 + (x > 0 ? 9 : 31), z * 11 + 20, 3) - 0.5) * 2;
    return wave ** 3 * (0.3 + bell(run, 0.3, 0.08) * 1.2 + bell(run, 0.53, 0.06) * 0.9);
  }
  if (y > 0.93) {
    const wave = 1 - Math.abs(noise(y * 13 + out * 15 + 3, x * 5 + z * 6 + 50, 8) - 0.5) * 2;
    return wave ** 3 * (0.3 + bell(y, 1.0, 0.07) * 1.1 + bell(out, 0.17, 0.05) * bell(y, 1.24, 0.1) * 0.9);
  }
  const wave = 1 - Math.abs(noise(y * 15 + out * 12 + 7, z * 10 + (x > 0 ? 11 : 44), 6) - 0.5) * 2;
  return wave ** 3 * (0.28 + bell(y, 0.43, 0.09) * 0.5 + bell(y, 0.15, 0.08) * 1.5 + bell(y, 0.83, 0.06) * 0.8);
}
/** La malla recuerda sus pliegues, para que el fondo quede en sombra. */
const creased = (geometry: BufferGeometry) => { geometry.userData.folds = folds; return geometry; };
const near = (d: number) => d < 0.03 && d > -0.03;
const trunk = melt(0.07, egg([0, 1.23, 0.006], [0.156, 0.17, 0.106]), egg([0, 1.07, 0.006], [0.138, 0.2, 0.098]), egg([0, 0.93, 0.006], [0.146, 0.15, 0.108]), tube([-0.135, 1.342, 0.014], [0.135, 1.342, 0.014], 0.052), tube([-0.08, 1.385, 0.022], [0.08, 1.385, 0.022], 0.036));
const sleeves = [-1, 1].map((k) => melt(0.035, egg(side([0.196, 1.3, 0.002], k), [0.062, 0.066, 0.06]), tube(side(SHOULDER, k), side(ELBOW, k), 0.056, 0.045), tube(side(ELBOW, k), side(mid(ELBOW, HAND, 0.85), k), 0.046, 0.034), tube(side(mid(ELBOW, HAND, 0.8), k), side(mid(ELBOW, HAND, 0.9), k), 0.035, 0.036)));
const collar = tube([0, 1.4, 0.016], [0, 1.45, 0.012], 0.068, 0.062);
/** Tronco y brazos sin arrugas; sobre él se cortan las demás prendas. */
const torso: Field = (x, y, z) => blendMin(blendMin(trunk(x, y, z), blendMax(collar(x, y, z), y - 1.448 - z * 0.14, 0.006), 0.04), sleeves[x < 0 ? 0 : 1]!(x, y, z), 0.05);
const shirt = () => sculpt('oeste-camisa', (x, y, z) => { const d = Math.max(torso(x, y, z), 0.9 - y); return near(d) ? d - 0.008 * folds(x, y, z) : d; }, [-0.62, 0.88, -0.17], [0.62, 1.48, 0.18], 0.0088);

const legs = [-1, 1].map((k) => melt(0.045, tube(side(mid(JOINT, KNEE, 0.05), k), side(KNEE, k), 0.09, 0.06), egg(side([KNEE[0], KNEE[1] + 0.02, -0.018], k), [0.058, 0.08, 0.056]), tube(side(KNEE, k), side(mid(KNEE, ANKLE, 0.45), k), 0.058, 0.06), tube(side(mid(KNEE, ANKLE, 0.45), k), side(ANKLE, k), 0.06, 0.071)));
const seat = melt(0.06, egg([0, 0.92, 0.008], [0.152, 0.12, 0.114]), egg([-0.07, 0.865, 0.045], [0.088, 0.095, 0.082]), egg([0.07, 0.865, 0.045], [0.088, 0.095, 0.082]));
const pants: Field = (x, y, z) => blendMax(blendMin(blendMin(legs[0]!(x, y, z), legs[1]!(x, y, z), 0.018), seat(x, y, z), 0.05), y - 0.955, 0.006);
const trousers = () => sculpt('oeste-pantalon', (x, y, z) => { const d = Math.max(pants(x, y, z), 0.085 - y); return near(d) ? d - 0.01 * folds(x, y, z) : d; }, [-0.29, 0.07, -0.17], [0.29, 0.98, 0.18], 0.0088);
const belt = () => sculpt('oeste-cinto', (x, y, z) => blendMax(Math.min(seat(x, y, z), trunk(x, y, z)) - 0.0085, Math.abs(y - 0.945) - 0.021, 0.004), [-0.19, 0.91, -0.15], [0.19, 0.98, 0.16], 0.0058);
const buckle = () => sculpt('oeste-hebilla', (x, y, z) => Math.max(brick([0, 0.945, -0.118], [0.032, 0.026, 0.0065], 0.004)(x, y, z), -brick([0, 0.945, -0.126], [0.021, 0.015, 0.0065], 0.002)(x, y, z)), [-0.045, 0.91, -0.14], [0.045, 0.98, -0.1], 0.0034);

/** Chaleco: capa sobre la camisa, con sisas, escote en V y picos por delante. */
const vest = () => sculpt('oeste-chaleco', (x, y, z) => {
  const out = Math.abs(x);
  let d = trunk(x, y, z) - 0.0125;
  if (near(d)) d -= 0.004 * folds(x * 0.98, y, z);
  const hem = z < 0 ? 0.925 - Math.max(0, 0.04 - Math.abs(out - 0.055)) * 0.8 : 0.93;
  d = blendMax(d, out - 0.144 - Math.max(0, 1.215 - y) * 0.8, 0.008);
  d = blendMax(blendMax(d, hem - y, 0.006), y - 1.405, 0.008);
  const open = 0.008 + Math.max(0, y - 1.12) * 0.36 + Math.max(0, 0.985 - y) * 0.7;
  return z < 0.02 ? blendMax(d, open - out, 0.006) : d;
}, [-0.24, 0.88, -0.17], [0.24, 1.43, 0.18], 0.0066);
/** Guardapolvo: hombros, mangas y faldones abiertos hasta la pantorrilla. */
const duster = () => sculpt('oeste-guardapolvo', (x, y, z) => {
  const out = Math.abs(x);
  const drop = Math.max(0, 1.0 - y);
  const skirt = Math.hypot(x / (0.172 + drop * 0.23), (z - 0.012) / (0.132 + drop * 0.24)) - 1 + Math.sin(Math.atan2(x, z) * 7) * 0.05 * drop;
  let d = blendMin(torso(x, y, z) - 0.013, Math.max(skirt * (0.15 + drop * 0.2), y - 1.03), 0.05);
  if (near(d)) d -= 0.009 * folds(x, Math.max(y, 0.94), z);
  if (y < 1.02) d = Math.max(d, -(skirt * (0.15 + drop * 0.2) + 0.017));
  d = Math.max(d, 0.4 - y);
  const open = 0.045 + Math.max(0, y - 1.18) * 0.24 + drop * 0.09;
  if (z < 0.01) d = blendMax(d, open - out, 0.007);
  else if (y < 0.8) d = Math.max(d, 0.004 + (0.8 - y) * 0.02 - out);
  // Solapas y cuello vuelto.
  const lapel = blendMax(blendMax(torso(x, y, z) - 0.029, Math.abs(out - open - 0.026) - 0.027 * Math.min(1, Math.max(0, (y - 1.12) * 6)), 0.005), Math.max(1.12 - y, y - 1.42, z), 0.005);
  const turn = blendMax(blendMax(collar(x, y, z) - 0.018, Math.abs(y - 1.425 - z * 0.1) - 0.028, 0.006), 0.03 - out + Math.min(0, -z) * 9, 0.006);
  return Math.min(d, lapel, turn);
}, [-0.62, 0.38, -0.3], [0.62, 1.49, 0.32], 0.0095);
/** Poncho: una manta con agujero, que cae desde los hombros. */
const poncho = () => sculpt('oeste-poncho', (x, y, z) => {
  const fall = Math.sqrt(Math.max(0, 1.432 - y));
  const drape = Math.hypot(x / (0.06 + fall * 0.57), (z - 0.01) / (0.07 + fall * 0.2)) - 1;
  const wave = Math.sin(Math.atan2(x, z) * 9 + Math.sin(y * 6)) * 0.045 * Math.max(0, fall - 0.3);
  let d = (drape + wave) * (0.06 + fall * 0.2);
  d = blendMin(d, trunk(x, y, z) - 0.014, 0.05);
  d = blendMin(d, tube([0.17, 1.315, 0.004], [0.262, 1.2, 0.004], 0.076, 0.074)(Math.abs(x), y, z), 0.05);
  d = Math.max(d, y - 1.422, 0.79 + Math.abs(x) * 0.52 - y);
  return near(d) ? d - 0.005 * folds(x * 0.5, y, z) : d;
}, [-0.6, 0.77, -0.3], [0.6, 1.44, 0.32], 0.0098);
/** Mandil de obrador, con peto y atado atrás. */
const apron = () => sculpt('oeste-mandil', (x, y, z) => {
  const front = Math.min(trunk(x, y, z), pants(x, y, z), egg([0, 0.72, -0.02], [0.2, 0.3, 0.115])(x, y, z));
  let d = front - 0.0135;
  if (near(d)) d -= 0.007 * folds(x * 0.6, y * 0.9 + 0.08, z);
  const wide = y > 1.0 ? 0.105 : 0.19;
  const sheet = Math.max(blendMax(d, Math.abs(x) - wide, 0.01), z + 0.012, y - 1.25, 0.5 - y);
  const tie = Math.max(trunk(x, y, z) - 0.013, Math.abs(y - 0.985) - 0.012);
  const strap = Math.max(trunk(x, y, z) - 0.012, Math.abs(Math.abs(x) - 0.088 + Math.max(0, y - 1.25) * 0.2) - 0.012, 1.2 - y);
  return Math.min(sheet, tie, strap);
}, [-0.24, 0.48, -0.19], [0.24, 1.43, 0.16], 0.0078);

/** Chaqueta o sudadera: llega a la cadera, con cinturilla. `open` la deja abierta por delante; `hood` le pone capucha. */
const jacket = (open: boolean, hood: boolean) => {
  const cowl = melt(0.03, tube([-0.07, 1.41, 0.05], [0.07, 1.41, 0.05], 0.034), egg([0, 1.36, 0.115], [0.095, 0.075, 0.034]), tube([-0.075, 1.41, 0.045], [-0.05, 1.4, -0.055], 0.027, 0.018), tube([0.075, 1.41, 0.045], [0.05, 1.4, -0.055], 0.027, 0.018));
  return sculpt(`calle-chaqueta-${open}-${hood}`, (x, y, z) => {
    const out = Math.abs(x);
    let d = blendMin(torso(x, y, z), seat(x, Math.max(y, 0.86), z), 0.05) - 0.0135;
    if (near(d)) d -= 0.0105 * folds(x, Math.max(y, 0.94), z);
    // La cinturilla recoge el vuelo.
    if (y < 0.9) d += bell(y, 0.862, 0.02) * 0.0045;
    d = blendMax(d, 0.835 - y, 0.008);
    if (open && z < 0.01) d = blendMax(d, 0.018 + Math.max(0, y - 1.05) * 0.16 - out, 0.007);
    if (hood) return blendMin(d, blendMax(cowl(x, y, z), -tube([0, 1.38, 0.03], [0, 1.5, 0.03], 0.062)(x, y, z), 0.01), 0.014);
    const turn = blendMax(blendMax(collar(x, y, z) - 0.015, Math.abs(y - 1.428 - z * 0.1) - 0.024, 0.006), 0.016 - out + Math.min(0, -z) * 9, 0.006);
    return Math.min(d, turn);
  }, [-0.62, 0.81, -0.19], [0.62, 1.49, 0.2], 0.009);
};
/** Falda: del talle a media pierna, con vuelo. */
const skirt = () => sculpt('calle-falda', (x, y, z) => {
  const drop = Math.max(0, 0.97 - y);
  const wide = Math.hypot(x / (0.15 + drop * 0.17), (z - 0.01) / (0.118 + drop * 0.2)) - 1 + Math.sin(Math.atan2(x, z) * 11) * 0.035 * Math.min(1, drop * 3);
  const d = blendMin(wide * (0.13 + drop * 0.17), seat(x, y, z) - 0.006, 0.04);
  return Math.max(d, y - 0.965, 0.44 - y, y < 0.8 ? -d - 0.012 : -9);
}, [-0.32, 0.42, -0.28], [0.32, 0.985, 0.3], 0.0095);

interface Bones { jaw: number; nose: number; brow: number; cheek: number; lips: number; neck: number }
export type Build = 'ancha' | 'fina' | 'seca';
const FORMS: Record<Build, Bones> = {
  ancha: { jaw: 1.08, nose: 1.1, brow: 1.1, cheek: 0.9, lips: 0.9, neck: 1.12 },
  fina: { jaw: 0.86, nose: 0.8, brow: 0.5, cheek: 1.15, lips: 1.25, neck: 0.86 },
  seca: { jaw: 0.95, nose: 1.22, brow: 1.25, cheek: 1.35, lips: 0.75, neck: 1 },
};
const face = (build: Build) => {
  const { jaw, nose, brow, cheek, lips, neck } = FORMS[build];
  const skull = melt(0.045, egg([0, 0.03, 0.014], [0.0745, 0.09, 0.095]), egg([0, -0.03, -0.022], [0.0545 * (0.6 + jaw * 0.4), 0.08, 0.063]), tube([0.054 * jaw, -0.044, 0.004], [0.022, -0.094, -0.05], 0.013), tube([-0.054 * jaw, -0.044, 0.004], [-0.022, -0.094, -0.05], 0.013));
  const chin = egg([0, -0.099, -0.061], [0.019 * jaw, 0.0145, 0.0155]);
  const ridge = tube([0.012, 0.0215, -0.0815], [0.05, 0.0225, -0.064], 0.0085 * (0.75 + brow * 0.25), 0.0075);
  const bone = egg([0.045, -0.014, -0.053], [0.018, 0.013, 0.0145]);
  const hollow = egg([0.062, -0.052, -0.05], [0.022, 0.03, 0.02]);
  const plump = egg([0.036, -0.042, -0.05], [0.026, 0.034, 0.024]);
  const socket = egg([0.0315, 0.0055, -0.097], [0.0195, 0.0125, 0.0175]);
  const bridge = melt(0.008, tube([0, 0.016, -0.0815], [0, -0.012, -0.0935 - nose * 0.0035], 0.0066, 0.0072), tube([0, -0.012, -0.0935 - nose * 0.0035], [0, -0.031, -0.0975 - nose * 0.0055], 0.0072, 0.0092));
  const wing = tube([0.0075, -0.0345, -0.0935], [0.0118, -0.0345, -0.0855], 0.0054, 0.0062);
  const nostril = tube([0.0055, -0.046, -0.097], [0.0062, -0.039, -0.095], 0.0022);
  const mound = egg([0, -0.063, -0.0735], [0.026, 0.017, 0.0145]);
  const upper = melt(0.004, tube([-0.0205, -0.0637, -0.0775], [-0.004, -0.0605, -0.0868], 0.0018, 0.003 * lips), tube([0.0205, -0.0637, -0.0775], [0.004, -0.0605, -0.0868], 0.0018, 0.003 * lips));
  const lower = egg([0, -0.0698, -0.083], [0.0165, 0.0045 * lips, 0.0062]);
  const slit = tube([0, -0.0652, -0.0905], [0.0215, -0.0657, -0.0822], 0.0021, 0.0016);
  const smile = tube([0.0205, -0.041, -0.0845], [0.03, -0.062, -0.0775], 0.0018);
  const ear = egg([0.0785, -0.004, 0.014], [0.0085, 0.031, 0.0185]);
  const shell = egg([0.0885, -0.002, 0.011], [0.007, 0.019, 0.0105]);
  const throat = tube([0, -0.07, 0.022], [0, -0.13, 0.026], 0.05 * neck, 0.054 * neck);
  return sculpt(`oeste-cara-${build}`, (px, y, z) => {
    const x = Math.abs(px);
    let d = blendMin(skull(px, y, z), throat(x, y, z), 0.028);
    if (d < 0.05) {
      d = blendMin(d, chin(x, y, z), 0.022);
      if (build !== 'seca') d = blendMin(d, plump(x, y, z), 0.03);
      d = blendMin(d, bone(x, y, z), 0.036);
      d = blendMin(d, ridge(x, y, z), 0.014);
      if (build === 'seca') d = blendMax(d, -hollow(x, y, z) - 0.0085 * (1.7 - cheek) - 0.0095, 0.034);
      d = blendMax(d, -socket(x, y, z), 0.009);
      d = blendMin(d, mound(x, y, z), 0.016);
      // El párpado sale de la propia piel; se deja abierta la rendija del ojo.
      const [ex, open] = [x - 0.0315, 0.0011];
      const slot = Math.max(y - 0.0074 + ex * ex * 14 - open, 0.0012 + ex * ex * 12 - open - y);
      if (z < -0.05) d = blendMin(d, blendMax(Math.hypot(ex, y - 0.005, z + 0.0705) - 0.0139, -slot, 0.002), slot < 0 ? 0.001 : 0.008);
      d = blendMin(d, bridge(x, y, z), 0.017);
      d = blendMin(d, wing(x, y, z), 0.005);
      d = blendMax(d, -nostril(x, y, z), 0.003);
      d = blendMin(d, upper(px, y, z), 0.005);
      d = blendMin(d, lower(x, y, z), 0.005);
      d = blendMax(d, -slit(x, y, z), 0.004);
      if (build !== 'fina') d = blendMax(d, -smile(x, y, z) - 0.0012, 0.009);
      d = blendMin(d, blendMax(ear(x, y, z), -shell(x, y, z), 0.005), 0.007);
      if (build === 'seca' && y > 0.035 && z < -0.05) d += Math.max(0, Math.sin(y * 560 + x * 14)) ** 6 * 0.0009;
    }
    return d;
  }, [-0.1, -0.16, -0.122], [0.1, 0.13, 0.12], 0.0036);
};
const flesh = (skin: string, stubble: number) => {
  const base = tone(skin);
  const [warm, mouth, shade, dark] = [blendTone(base, tone('#c4705a'), 0.5), blendTone(base, tone('#7c3630'), 0.5), blendTone(base, tone('#4c2c20'), 0.5), blendTone(base, tone('#28201c'), 0.55)];
  return (px: number, y: number, z: number): Tone => {
    const x = Math.abs(px);
    let c = blendTone(base, warm, Math.min(1, bell(x, 0.044, 0.02) * bell(y, -0.018, 0.026) * 0.55 + bell(x, 0, 0.016) * bell(y, -0.032, 0.016) * 0.5 + (x > 0.076 ? 0.45 : 0)) * (z < 0.03 ? 1 : 0));
    c = blendTone(c, shade, bell(x, 0.0315, 0.019) * bell(y, 0.004, 0.012) * (z < -0.05 ? 0.75 : 0));
    const beard = stubble * Math.min(1, Math.max(0, (-0.036 - y + Math.max(0, z) * 0.2) * 34)) * (z < 0.02 ? 1 : 0) * (0.6 + noise(px * 400, y * 400, z * 400) * 0.7);
    c = blendTone(c, dark, Math.min(0.62, beard * 0.62));
    if (z < -0.0765 && x < 0.0205 && y < -0.0572 - x * 0.12 && y > -0.0748 + x * 0.22) c = blendTone(mouth, dark, Math.abs(y + 0.0652 + x * x * 1.2) < 0.0011 ? 0.75 : 0);
    const spot = 0.9 + noise(px * 60, y * 60, z * 60) * 0.18;
    return [c[0] * spot, c[1] * spot * 0.99, c[2] * spot * 0.98];
  };
};
const eyes = () => sculpt('oeste-ojos', (x, y, z) => Math.hypot(Math.abs(x) - 0.0315, y - 0.005, z + 0.0705) - 0.0126, [-0.05, -0.012, -0.088], [0.05, 0.022, -0.054], 0.0019);
/** Párpados entornados contra el sol, pestañas y cejas de pelo. */
const lids = () => sculpt('oeste-parpados', (px, y, z) => {
  const x = Math.abs(px) - 0.0315;
  const ball = Math.hypot(x, y - 0.005, z + 0.0705) - 0.0142;
  return Math.min(blendMax(ball, 0.0074 - x * x * 14 - y, 0.0012), blendMax(ball - 0.0002, y - 0.0012 - x * x * 12, 0.0012));
}, [-0.05, -0.014, -0.09], [0.05, 0.024, -0.054], 0.0018);
const brows = () => sculpt('oeste-cejas', (px, y, z) => {
  const x = Math.abs(px);
  return Math.min(tube([0.0135, 0.0212, -0.0885], [0.034, 0.0262, -0.0828], 0.0029, 0.0037)(x, y, z), tube([0.034, 0.0262, -0.0828], [0.0525, 0.0205, -0.0678], 0.0037, 0.0013)(x, y, z)) - (noise(x * 900 + y * 500, y * 260, 3) - 0.5) * 0.0018;
}, [-0.06, 0.008, -0.1], [0.06, 0.038, -0.055], 0.0019);
export type Whiskers = 'barba' | 'bigote' | 'perilla';
const whiskers = (kind: Whiskers) => {
  const lip = melt(0.006, tube([0.003, -0.0525, -0.091], [0.019, -0.0555, -0.0855], 0.0062, 0.0062), tube([0.019, -0.0555, -0.0855], kind === 'bigote' ? [0.04, -0.066, -0.0745] : [0.03, -0.072, -0.0755], 0.006, kind === 'bigote' ? 0.0028 : 0.006));
  const curl = tube([0.04, -0.066, -0.0745], [0.051, -0.0565, -0.071], 0.0028, 0.0015);
  const full = melt(0.022, egg([0, -0.1, -0.05], [0.04, 0.036, 0.035]), tube([0.063, -0.03, 0.0], [0.05, -0.07, -0.02], 0.0095, 0.014), tube([0.05, -0.07, -0.02], [0.018, -0.108, -0.052], 0.016, 0.018));
  const goat = melt(0.012, egg([0, -0.099, -0.064], [0.02, 0.022, 0.018]), tube([0.028, -0.07, -0.072], [0.015, -0.096, -0.066], 0.0045, 0.008));
  const mouth = egg([0, -0.068, -0.098], [0.019, 0.0062, 0.03]);
  return sculpt(`oeste-pelo-${kind}`, (px, y, z) => {
    const x = Math.abs(px);
    let d = lip(x, y, z);
    if (kind === 'bigote') d = Math.min(d, curl(x, y, z));
    else d = blendMax(blendMin(d, (kind === 'barba' ? full : goat)(x, y, z), 0.008), -mouth(x, y, z), 0.004);
    return d - (noise(px * 330 + y * 60, y * 90, z * 330) - 0.4) * 0.0036;
  }, [-0.085, -0.15, -0.105], [0.085, -0.012, 0.025], 0.0036);
};
/** Cuello, y pañuelo doblado con su pico y su nudo. En reposo, el pecho está en y = 0 y la barbilla en 0.17. */
const nape = () => sculpt('oeste-cuello', tube([0, -0.03, 0.012], [0, 0.17, 0.004], 0.052, 0.05), [-0.075, -0.1, -0.07], [0.075, 0.23, 0.075], 0.0072);
const kerchief = () => sculpt('oeste-panuelo', (x, y, z) => {
  const turn = Math.atan2(x, -z);
  const slope = y - 0.066 - z * 0.2;
  const roll = Math.hypot(Math.hypot(x, z * 0.98 - 0.006) - 0.0755 - noise(turn * 2 + 9, y * 40, 3) * 0.006, slope * 0.75) - 0.0135 - Math.sin(slope * 330 + turn * 2) * 0.0016;
  const cloth = blendMax(blendMax(Math.abs(z + 0.088 + (0.045 - y) * 0.34 - x * x * 3.4 + Math.sin(x * 120 + y * 40) * 0.0024) - 0.0058, y - 0.058, 0.004), Math.abs(x) - 0.066 - Math.min(0, y - 0.01) * 0.62, 0.005);
  return blendMin(roll, cloth, 0.012);
}, [-0.11, -0.12, -0.155], [0.11, 0.115, 0.115], 0.0048);

/** Mano con sus cinco dedos. `bend` la cierra: poco para sostener una tarta, más cuando cuelga. */
const hand = (bend: number, glove: boolean) => {
  const fat = glove ? 0.0016 : 0;
  const fingers = ([[-0.0285, 0.066, 0.0072], [-0.0098, 0.078, 0.0078], [0.0098, 0.074, 0.008], [0.0285, 0.064, 0.0078]] as const).map(([x, long, r], i) => {
    const joints: Triple[] = [[x, 0.044 - Math.abs(x + 0.004) * 0.18, -0.001]];
    let angle = bend * (0.45 + (3 - i) * 0.07);
    for (const part of [0.46, 0.3, 0.24]) { const [a, b, c] = joints.at(-1)!; joints.push([a + x * 0.06, b + Math.cos(angle) * long * part, c + Math.sin(angle) * long * part]); angle += bend * 0.75; }
    return melt(0.003, ...[0, 1, 2].map((n) => tube(joints[n]!, joints[n + 1]!, r + fat - n * 0.0006, r + fat - (n + 1) * 0.0007)));
  });
  const palm = melt(0.016, brick([0, 0.012, 0], [0.0405 + fat, 0.035, 0.0135 + fat], 0.013), egg([0.027, -0.004, 0.009], [0.017, 0.028, 0.013]), egg([-0.028, -0.004, 0.006], [0.013, 0.03, 0.012]));
  const thumb = melt(0.006, tube([0.029, -0.012, 0.007], [0.054, 0.018, 0.015 + bend * 0.012], 0.0115 + fat, 0.0098 + fat), tube([0.054, 0.018, 0.015 + bend * 0.012], [0.057 - bend * 0.012, 0.046, 0.019 + bend * 0.02], 0.0094 + fat, 0.0074 + fat));
  const wrist = melt(0.02, tube([-0.009, -0.03, 0], [-0.008, -0.1, 0], 0.0205 + fat), tube([0.009, -0.03, 0], [0.008, -0.1, 0], 0.0205 + fat));
  const cuff = tube([0, -0.05, 0], [0, -0.115, 0], 0.036, 0.047);
  return sculpt(`oeste-mano-${bend}-${glove}`, (x, y, z) => {
    let d = blendMin(blendMin(palm(x, y, z), wrist(x, y, z), 0.026), thumb(x, y, z), 0.01);
    d = blendMin(d, Math.min(...fingers.map((one) => one(x, y, z))), 0.0045);
    if (glove) d = blendMin(d, blendMax(cuff(x, y, z), Math.abs(y + 0.083) - 0.031, 0.004), 0.005);
    return d;
  }, [-0.062, -0.13, -0.055], [0.078, 0.135, 0.085], 0.0036);
};
/** Puño de la camisa, abrochado. */
const wristband = () => sculpt('oeste-puno', (x, y, z) => Math.max(Math.hypot(x, z * 1.12) - 0.0355 - (y + 0.08) * -0.03, Math.abs(y + 0.083) - 0.027, 0.029 - Math.hypot(x, z * 1.12)), [-0.05, -0.12, -0.05], [0.05, -0.045, 0.05], 0.0044);
/** Bota de montar: puntera afilada, caña con pespunte y tacón. */
const boot = () => {
  const foot = melt(0.03, tube([0, 0.018, 0.052], [0, 0.006, -0.06], 0.041, 0.036), tube([0, 0.004, -0.06], [0, -0.006, -0.148], 0.035, 0.0145), egg([0, 0.05, -0.012], [0.036, 0.042, 0.062]));
  const shaft = tube([0, 0.04, 0.032], [0, 0.2, 0.012], 0.043, 0.047);
  return sculpt('oeste-bota', (x, y, z) => {
    const upper = blendMin(foot(x, y, z), blendMax(shaft(x, y, z), y - 0.15 + x * x * 9, 0.006), 0.024);
    const body = blendMax(upper, -0.017 - y, 0.004);
    const sole = blendMax(foot(x, y - 0.004, z) - 0.0045, Math.abs(y + 0.0195) - 0.0045, 0.002);
    const heel = Math.max(brick([0, -0.026, 0.062], [0.031 - (y + 0.01) * -0.2, 0.012, 0.027], 0.006)(x, y, z), -0.0375 - y);
    return Math.min(body, sole, heel);
  }, [-0.075, -0.042, -0.175], [0.075, 0.18, 0.11], 0.0052);
};

/** Zapato de calle o zapatilla de suela gruesa, con el calcetín asomando. */
const shoe = (sport: boolean) => {
  const foot = melt(0.03, tube([0, 0.014, 0.05], [0, 0.006, -0.055], 0.0395, 0.0375), tube([0, 0.004, -0.055], [0, -0.004, -0.13], 0.0365, 0.0265), egg([0, 0.04, 0.0], [0.034, 0.034, 0.056]));
  const sock = tube([0, 0.04, 0.03], [0, 0.17, 0.014], 0.036, 0.04);
  const tongue = brick([0, 0.052, -0.052], [0.02, 0.006, 0.034], 0.005);
  return sculpt(`calle-zapato-${sport}`, (x, y, z) => {
    const upper = blendMax(blendMin(foot(x, y, z), tongue(x, y - (z + 0.05) * 0.5, z), 0.01), -0.014 - y, 0.004);
    const lace = sport ? Math.min(...[-0.028, -0.05, -0.072].map((f) => tube([-0.02, 0.05 + (f + 0.05) * 0.55, f], [0.02, 0.05 + (f + 0.05) * 0.55, f - 0.004], 0.0032)(x, y, z))) : 9;
    const sole = blendMax(foot(x, Math.max(y, 0), z) - (sport ? 0.006 : 0.0035), Math.abs(y + (sport ? 0.02 : 0.024)) - (sport ? 0.016 : 0.0105), 0.004);
    return Math.min(upper, lace, sole, sock(x, y, z));
  }, [-0.065, -0.042, -0.17], [0.065, 0.2, 0.105], 0.0046);
};
/** Melena por encima de los hombros. */
const mop = () => {
  const cap = egg([0, 0.022, 0.018], [0.0925, 0.112, 0.114]);
  const fall = melt(0.03, tube([-0.076, 0.0, 0.03], [-0.07, -0.115, 0.03], 0.03, 0.022), tube([0.076, 0.0, 0.03], [0.07, -0.115, 0.03], 0.03, 0.022), egg([0, -0.05, 0.07], [0.08, 0.09, 0.045]));
  return sculpt('calle-melena', (x, y, z) => blendMin(blendMax(cap(x, y, z), 0.052 - y - (z + 0.05) * 0.8 - Math.abs(x) * 0.3, 0.01), fall(x, y, z), 0.03) + (z < 0.04 && y > 0.05 ? 0.005 * Math.exp(-(((x - 0.02) / 0.004) ** 2)) : 0) - noise(Math.atan2(x, z) * 17, y * 7, 2) * 0.006, [-0.12, -0.16, -0.12], [0.12, 0.145, 0.15], 0.0055);
};
/** Gafas de pasta. */
const specs = () => sculpt('calle-gafas', (px, y, z) => {
  const x = Math.abs(px);
  const rim = Math.max(Math.abs(Math.hypot((x - 0.0325) / 1.18, y - 0.004) - 0.0195) - 0.0021, Math.abs(z + 0.0925 - x * x * 3) - 0.0024);
  return Math.min(rim, tube([0.055, 0.008, -0.083], [0.084, 0.008, 0.012], 0.0021)(x, y, z), tube([0, 0.008, -0.0955], [0.0105, 0.007, -0.0955], 0.0021)(x, y, z));
}, [-0.095, -0.03, -0.105], [0.095, 0.035, 0.03], 0.0026);

export interface Outfit {
  id: string; build: Build; skin: string; hair: string; eyes: string; stubble?: number; whiskers?: Whiskers; gray?: string; tail?: boolean;
  shirt: Print; legs: Print; over?: 'chaleco' | 'guardapolvo' | 'poncho' | 'mandil' | 'chaqueta' | 'sudadera' | 'abierta'; coat?: Print; coatGrain?: Grain;
  belt?: string; cuff?: string; kerchief?: string; gloves?: string; boots: string; left?: boolean;
  /** De calle: calzado, suela, falda, peinado, gafas y gorra (color y visera). */
  shoes?: 'zapato' | 'deportiva'; sole?: string; socks?: string; skirt?: Print; style?: 'melena' | 'mono' | 'calvo'; glasses?: string; cap?: readonly [string, string]; beanie?: string;
}
/** Viste a la persona con prendas de verdad, unas encima de otras. */
export const tailor = (o: Outfit) => ({ person, neck, mane, dress, add }: Tailor) => {
  const flat = (css: string, speck = 0.12) => { const c = tone(css); return (x: number, y: number, z: number): Tone => { const k = 1 - speck / 2 + noise(x * 50, y * 50, z * 50) * speck; return [c[0] * k, c[1] * k, c[2] * k]; }; };
  const leather = () => grained(new MeshPhysicalMaterial({ roughness: 0.56, vertexColors: true }), 'leather');
  const hide = grained(new MeshPhysicalMaterial({ roughness: 0.5, vertexColors: true }), 'skin');
  const fur = grained(new MeshStandardMaterial({ roughness: 0.88, vertexColors: true }), 'hair');
  const soft = (material: MeshPhysicalMaterial) => Object.assign(material, { roughness: 0.93, sheen: 0.18 });
  dress(creased(shirt()), grained(soft(cloth(`${o.id}-camisa`, 0.76, 1.5, false, o.shirt)), 'cotton'));
  dress(creased(trousers()), grained(soft(cloth(`${o.id}-pantalon`, 0.06, 1.1, false, o.legs)), 'cotton', 0.42));
  if (o.skirt) dress(creased(skirt()), grained(Object.assign(soft(cloth(`${o.id}-falda`, 0.4, 1, false, o.skirt)), { side: DoubleSide }), 'wool'), true);
  if (o.belt) dress(belt(), Object.assign(leather(), { color: new Color(o.belt) }));
  if (o.belt && o.over !== 'mandil') dress(buckle(), new MeshStandardMaterial({ color: '#c8a468', metalness: 0.9, roughness: 0.36, vertexColors: true }));
  if (o.over && o.coat) {
    const cut = { chaleco: vest, guardapolvo: duster, poncho, mandil: apron, chaqueta: () => jacket(false, false), sudadera: () => jacket(false, true), abierta: () => jacket(true, false) }[o.over]();
    const low = o.over === 'guardapolvo' ? 0.36 : 0.44;
    const material = Object.assign(soft(cloth(`${o.id}-encima`, low, 1.5, false, o.coat)), { side: DoubleSide });
    if (o.coatGrain === 'leather') material.roughness = 0.66;
    dress(creased(cut), grained(material, o.coatGrain ?? 'wool', o.over === 'guardapolvo' ? 0.72 : 0), o.over === 'guardapolvo');
  }

  add(person.head, face(o.build), flesh(o.skin, o.stubble ?? 0), hide);
  const [iris, skin] = [tone(o.eyes), blendTone(tone(o.skin), tone('#6c3c2c'), 0.07)];
  add(person.head, eyes(), (x, y) => {
    const r = Math.hypot(Math.abs(x) - 0.0312, y - 0.0051);
    return r < 0.0026 ? [0.015, 0.012, 0.012] : r < 0.0058 ? blendTone(iris, [0.05, 0.04, 0.04], r > 0.0049 ? 0.75 : 0.1) : [0.5, 0.46, 0.43];
  }, new MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true }));
  add(person.head, lids(), (px, y) => { const x = Math.abs(px) - 0.0315; return Math.abs(y - 0.0074 + x * x * 14) < 0.0014 ? [0.1, 0.06, 0.05] : skin; }, hide);
  const strand = (css: string) => { const c = tone(css); return (x: number, y: number, z: number): Tone => { const k = 0.62 + noise(Math.atan2(x, z) * 40, y * 9, 4) * 0.62; return [c[0] * k, c[1] * k, c[2] * k]; }; };
  add(person.head, brows(), strand(o.gray ?? o.hair), fur);
  if (o.style === 'melena') add(person.head, mop(), strand(o.hair), fur);
  else if (o.style !== 'calvo') add(person.head, locks(o.style === 'mono', !o.cap && !o.beanie), strand(o.hair), fur);
  if (o.glasses) add(person.head, specs(), flat(o.glasses, 0), new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.6, vertexColors: true }));
  if (o.cap) { const [top, peak] = [tone(o.cap[0]), tone(o.cap[1])]; add(person.hat, peaked(), (_, y, z) => (z < -0.1 || y < 0.064 - z * 0.12 ? peak : top), grained(new MeshStandardMaterial({ roughness: 0.9, vertexColors: true }), 'cotton')); }
  if (o.beanie) { const c = tone(o.beanie); add(person.hat, beanie(), (x, _, z) => { const k = 0.78 + Math.abs(Math.sin(Math.atan2(x, z - 0.016) * 21)) * 0.24; return [c[0] * k, c[1] * k, c[2] * k]; }, grained(new MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), 'wool')); }
  if (o.whiskers) add(person.head, whiskers(o.whiskers), strand(o.gray ?? o.hair), fur);
  if (o.tail) add(mane, ponytail(), strand(o.hair), fur);
  const jowl = flesh(o.skin, o.stubble ?? 0);
  add(neck, nape(), (x, y, z) => jowl(x, y - 0.27, z), hide);
  if (o.kerchief) add(neck, kerchief(), flat(o.kerchief, 0.3), grained(new MeshStandardMaterial({ roughness: 0.9, vertexColors: true }), 'cotton'));

  const [grip, skinOf] = [o.gloves ? flat(o.gloves) : null, flesh(o.skin, 0)];
  const linen = grained(new MeshStandardMaterial({ roughness: 0.93, vertexColors: true }), 'cotton');
  const dressCuff = (at: Group) => { if (!o.gloves) add(at, wristband(), flat(o.cuff ?? '#b0a48c'), linen); };
  const palmOf = (k: number, open: boolean) => { const at = new Group(); add(at, hand(open ? 0.32 : 0.78, Boolean(o.gloves)), grip ?? ((x, y, z) => skinOf(x + 0.5, y + 0.5, z + 0.5)), o.gloves ? leather() : hide); dressCuff(at); at.children.forEach((item) => { item.scale.x = k; }); return at; };
  const footOf = (k: number) => { const at = new Group();
    if (o.shoes) {
      const [c, sole, sock, sport] = [flat(o.boots), tone(o.sole ?? '#1c1a18'), tone(o.socks ?? '#3a3a3c'), o.shoes === 'deportiva'];
      add(at, shoe(sport), (x, y, z) => (y < (sport ? -0.006 : -0.0145) ? sole : y > 0.075 || (y > 0.06 && z > -0.03 && z < 0.05 && Math.abs(x) < 0.036) ? sock : sport && y > 0.036 && z < -0.02 && z > -0.082 && Math.abs(x) < 0.018 ? sole : c(x, y, z)), grained(new MeshPhysicalMaterial({ roughness: sport ? 0.8 : 0.4, clearcoat: sport ? 0 : 0.2, vertexColors: true }), 'leather')).scale.x = k;
      return at;
    }
    const [c, dark] = [flat(o.boots), tone('#1c1411')]; add(at, boot(), (x, y, z) => (y < -0.0145 ? dark : c(x, y, z)), grained(new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.12, clearcoatRoughness: 0.5, vertexColors: true }), 'leather', 0.06)).scale.x = k; return at; };
  return { hands: [palmOf(-1, Boolean(o.left)), palmOf(1, !o.left)], feet: [footOf(-1), footOf(1)] };
};
/** Todas las mallas que hacen falta en una partida, en el orden en que salen los rivales. */
export const wardrobe = () => {
  vest(); face('fina'); ponytail(); hand(0.32, true); hand(0.78, true); face('ancha'); whiskers('bigote'); face('seca'); whiskers('barba'); poncho(); apron(); duster(); whiskers('perilla'); hand(0.32, false); hand(0.78, false); wristband();
};
