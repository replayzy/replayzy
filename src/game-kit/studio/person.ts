import { Bone, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three';
import type { Material, Object3D } from 'three';
import type { Stance } from './figure';
import type { Triple } from './model';
import { noise } from './noise';
import { blendMax, blendMin, brick, egg, melt, sculpt, tinted, tube } from './sculpt';
import type { Field } from './sculpt';
import { blendTone, print, tone } from './surface';
import type { Tone } from './surface';

type Pen = CanvasRenderingContext2D;
/** Pinta una prenda en metros, vista de frente o por detrás. */
export type Print = (ctx: Pen, back: boolean) => void;
export interface Wear {
  /** Con qué nombre se guardan los dibujos de la ropa. */
  id: string;
  /** Mono de carreras pegado al cuerpo, o ropa de montaña con vuelo. */
  race?: boolean;
  jacket: Print; trousers: Print;
  skin: string; hair: string; beard?: string; tail?: boolean; bun?: boolean;
  head: 'helmet' | 'beanie' | 'band' | 'cap' | 'bare'; cap: string; trim: string; bobble?: boolean;
  /** Gafas de ventisca. Sin ellas se le ven los ojos. */
  lens?: string; strap?: string;
  /** Impermeable: la tela brilla como la goma. */
  oilskin?: boolean;
  /** Botas de agua, lisas y altas, en vez de botas de esquí. */
  wellies?: boolean;
  gloves: string; boots: string; buckles?: string; buff: string; pack?: string; bulk?: number;
  /** Cuerpo y ropa propios de un juego, en vez de los de siempre: comparten huesos y posturas. */
  build?: (tools: Tailor) => { hands: Group[]; feet: Group[] };
}
type Paint = (x: number, y: number, z: number) => Tone;
/** Con qué se viste a una persona: `dress` se dobla con el cuerpo; `add` va fijo a una parte. */
export interface Tailor {
  person: Person; neck: Group; mane: Group;
  dress: (geometry: BufferGeometry, material: Material, skirt?: boolean) => void;
  add: (parent: Object3D, geometry: BufferGeometry, tint: Paint, material: Material) => Mesh;
}

// Postura de reposo: brazos y piernas algo abiertos. Todo en metros, con los pies en y = 0.
const HIP = 0.9;
export const [SHOULDER, ELBOW, HAND] = [[0.185, 1.31, 0], [0.377, 1.079, 0], [0.551, 0.847, 0]] as const;
export const [JOINT, KNEE, ANKLE] = [[0.09, 0.86, 0], [0.134, 0.422, 0], [0.178, -0.016, 0]] as const;
const mirror = (p: Triple, k: number): Triple => [p[0] * k, p[1], p[2]];
const along = (a: Triple, b: Triple, t: number): Triple => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const bell = (v: number, at: number, wide: number) => Math.exp(-(((v - at) / wide) ** 2));

/** Arrugas de la tela: se juntan en codos, rodillas y cintura. */
function crease(x: number, y: number, z: number): number {
  const side = Math.abs(x);
  const arm = side > 0.2 && y > 0.8;
  const run = arm ? (side - 0.185) * 0.64 + (1.31 - y) * 0.77 : y;
  const amount = arm ? 0.45 + bell(run, 0.3, 0.09) * 0.9 : y > 0.8 ? 0.22 + bell(y, 1.02, 0.09) * 0.9 : 0.35 + bell(y, 0.42, 0.11) + bell(y, 0.12, 0.07) * 1.3;
  const wave = 1 - Math.abs(noise(run * 19 + z * 5 + (arm ? 0 : side * 7), (arm ? y * 3 : x * 6) + z * 7 + 40, x > 0 ? 3 : 8) - 0.5) * 2;
  const fine = 1 - Math.abs(noise(run * 38 + z * 13 + 9, x * 13 + z * 9 + 20, 5) - 0.5) * 2;
  return (wave ** 2.4 * 0.72 + fine ** 3 * 0.28) * amount;
}
const upperBody = (race: boolean): Field => {
  const r = race ? -0.013 : 0.013;
  const chest = melt(0.09, egg([0, 1.21, 0.004], [0.172 + r, 0.2, 0.125 + r]), egg([0, 1.04, 0.004], [0.147 + r, 0.2, 0.112 + r]), tube([-0.135, 1.335, 0.012], [0.135, 1.335, 0.012], 0.07 + r));
  const collar = tube([0, 1.34, 0.014], [0, 1.47, race ? 0.006 : 0], race ? 0.07 : 0.088, race ? 0.056 : 0.078);
  const hem = egg([0, 0.93, 0.004], [0.194, 0.21, 0.156]);
  const sleeves = [-1, 1].map((k) => melt(0.03, tube(mirror(SHOULDER, k), mirror(ELBOW, k), 0.06 + r, 0.047 + r * 0.9), tube(mirror(ELBOW, k), mirror(along(ELBOW, HAND, 0.86), k), 0.047 + r * 0.9, 0.035 + r * 0.9)));
  return (x, y, z) => {
    let d = blendMin(chest(x, y, z), collar(x, y, z), 0.05);
    d = blendMax(d, y - 1.462 - z * 0.12, 0.012);
    if (!race) d = blendMin(d, blendMax(hem(x, y, z), 0.79 - y, 0.014), 0.06);
    d = blendMin(d, sleeves[x < 0 ? 0 : 1]!(x, y, z), 0.05);
    return d > 0.03 || d < -0.03 ? d : d - (race ? 0.0015 : 0.0075) * crease(x, y, z);
  };
};
const lowerBody = (race: boolean): Field => {
  const r = race ? -0.012 : 0.008;
  const seat = melt(0.06, egg([0, 0.905, 0.006], [0.16 + r, 0.13, 0.118 + r]), egg([-0.07, 0.86, 0.05], [0.09 + r, 0.1, 0.085 + r]), egg([0.07, 0.86, 0.05], [0.09 + r, 0.1, 0.085 + r]));
  const waist = race ? tube([0, 0.95, 0.002], [0, 1.06, 0.002], 0.118, 0.115) : null;
  const legs = [-1, 1].map((k) => melt(0.04, tube(mirror(along(JOINT, KNEE, 0.06), k), mirror(KNEE, k), 0.094 + r, 0.062 + r * 1.4), egg(mirror([KNEE[0], KNEE[1] + 0.01, -0.02], k), [0.058 + r, 0.08, 0.055 + r]), race ? egg(mirror([0.143, 0.3, 0.018], k), [0.05, 0.13, 0.058]) : tube(mirror(KNEE, k), mirror(ANKLE, k), 0.07, 0.076), tube(mirror(KNEE, k), mirror(ANKLE, k), 0.05 + r * 2, race ? 0.046 : 0.078)));
  return (x, y, z) => {
    let d = blendMin(legs[0]!(x, y, z), legs[1]!(x, y, z), 0.02);
    d = blendMin(d, seat(x, y, z), 0.05);
    if (waist) d = blendMin(d, waist(x, y, z), 0.08);
    d = blendMax(d, (race ? 0.17 : 0.1) - y, 0.01);
    // Debajo de la chaqueta va más ceñido, para que no asome.
    if (!race) d += 0.022 * Math.min(1, Math.max(0, (y - 0.77) / 0.07));
    return d > 0.03 || d < -0.03 ? d : d - (race ? 0.0015 : 0.009) * crease(x, y, z);
  };
};

interface Limb { from: Triple; to: Triple; thick: number }
const both = (a: Triple, b: Triple, thick: number): Limb[] => [-1, 1].map((k) => ({ from: mirror(a, k), to: mirror(b, k), thick }));
/** Cadera, pecho, brazos, antebrazos, muslos, pantorrillas y botas. */
const LIMBS: readonly Limb[] = [{ from: [0, 0.86, 0], to: [0, 0.96, 0], thick: 0.14 }, { from: [0, 1.12, 0], to: [0, 1.42, 0], thick: 0.14 }, ...both(SHOULDER, ELBOW, 0.055), ...both(ELBOW, HAND, 0.045), ...both(JOINT, KNEE, 0.08), ...both(KNEE, ANKLE, 0.06), ...both([0.178, -0.016, 0], [0.178, 0.13, 0], 0.078)];
const GRIP = LIMBS.map(({ from, to }) => tube(from, to, 0.0001));
const weighed = new WeakSet<BufferGeometry>();
/** Reparte cada punto entre los huesos que tiene cerca, para que doble como una sola pieza. */
function weigh(geometry: BufferGeometry, skirt: boolean): BufferGeometry {
  if (weighed.has(geometry)) return geometry;
  // Cada juego puede traer sus propias arrugas en `userData.folds`.
  const fold = (geometry.userData.folds as Field | undefined) ?? crease;
  const spots = geometry.getAttribute('position');
  const [who, how, shade] = [new Uint16Array(spots.count * 4), new Float32Array(spots.count * 4), new Float32Array(spots.count * 3)];
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const far = LIMBS.map(({ thick }, n) => (n > 1 && (n % 2 ? x < -0.02 : x > 0.02) ? 9 : GRIP[n]!(x, y, z) - thick - (skirt && (n === 6 || n === 7) ? 0.035 : 0)));
    const near = Math.min(...far);
    const best = far.map((d, n) => [n, Math.exp((near - d) * 34)] as const).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = best.reduce((total, [, w]) => total + w, 0);
    best.forEach(([n, w], j) => { who[i * 4 + j] = n; how[i * 4 + j] = w / sum; });
    // El fondo de cada arruga queda más oscuro.
    shade.fill(0.6 + Math.min(1, fold(x, y, z) * 1.5) * 0.4, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(who, 4)).setAttribute('skinWeight', new BufferAttribute(how, 4)).setAttribute('color', new BufferAttribute(shade, 3));
  weighed.add(geometry);
  return geometry;
}

const WIDE = 1.3;
/** Tela con el dibujo proyectado por delante y por detrás. */
export function cloth(name: string, low: number, high: number, race: boolean, draw: Print, oilskin = false) {
  const [w, h] = [768, Math.round((768 * (high - low)) / WIDE)];
  const map = print(`ropa-${name}`, w * 2, h, (ctx) => {
    for (const back of [false, true]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(back ? w : 0, 0, w, h);
      ctx.clip();
      ctx.translate(back ? w * 1.5 : w / 2, h);
      ctx.scale(w / WIDE, -w / WIDE);
      ctx.translate(0, -low);
      draw(ctx, back);
      ctx.restore();
    }
  });
  const material = new MeshPhysicalMaterial({ map, roughness: race ? 0.42 : oilskin ? 0.5 : 0.74, sheen: race || oilskin ? 0 : 0.35, sheenRoughness: 0.5, clearcoat: race ? 0.25 : oilskin ? 0.45 : 0, clearcoatRoughness: 0.4, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 restAt; varying float restWay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nrestAt = position; restWay = normal.z;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 restAt; varying float restWay;').replace('#include <map_fragment>', `
      float behind = step(0., restWay);
      vec2 clothUv = vec2((clamp((behind > .5 ? restAt.x : -restAt.x) / ${WIDE.toFixed(2)} + .5, .002, .998) + behind) * .5, (restAt.y - ${low.toFixed(3)}) / ${(high - low).toFixed(3)});
      vec2 size = vec2(length(vec2(dFdx(restAt.x), dFdy(restAt.x))) / ${(WIDE * 2).toFixed(2)}, length(vec2(dFdx(restAt.y), dFdy(restAt.y))) / ${(high - low).toFixed(3)});
      diffuseColor *= textureGrad(map, clothUv, vec2(size.x, 0.), vec2(0., size.y));`);
  };
  material.customProgramCacheKey = () => `ropa--${low}-${high}`;
  return material;
}

const flat = (css: string) => { const c = tone(css); return () => c; };
const skull = egg([0, 0.028, 0.014], [0.077, 0.09, 0.096]);
/** Cara: cráneo, mandíbula, pómulos, nariz, labios y orejas. */
const face = (eyes = false) => {
  const bulk = melt(0.05, skull, egg([0, -0.03, -0.022], [0.062, 0.085, 0.066]), tube([-0.034, -0.078, -0.014], [0.034, -0.078, -0.014], 0.026), egg([0, -0.1, -0.058], [0.022, 0.018, 0.02]));
  const cheeks = [-1, 1].map((k) => egg([k * 0.036, -0.03, -0.06], [0.022, 0.018, 0.018]));
  const nose = melt(0.012, tube([0, 0.012, -0.08], [0, -0.032, -0.1], 0.008, 0.0115), egg([-0.011, -0.036, -0.09], [0.008, 0.007, 0.009]), egg([0.011, -0.036, -0.09], [0.008, 0.007, 0.009]));
  const lips = melt(0.004, egg([0, -0.0615, -0.0835], [0.023, 0.0055, 0.009]), egg([0, -0.0725, -0.0815], [0.02, 0.0062, 0.0095]));
  const ears = [-1, 1].map((k) => egg([k * 0.08, -0.008, 0.014], [0.009, 0.03, 0.018]));
  const neck = tube([0, -0.07, 0.022], [0, -0.11, 0.022], 0.05);
  const socket = egg([0.033, 0.006, -0.094], [0.0185, 0.0115, 0.0135]);
  return sculpt(`cara-${eyes}`, (x, y, z) => {
    let d = blendMin(bulk(x, y, z), cheeks[x < 0 ? 0 : 1]!(x, y, z), 0.03);
    d = blendMin(d, neck(x, y, z), 0.03);
    d = blendMin(d, nose(x, y, z), 0.016);
    d = blendMin(d, lips(x, y, z), 0.01);
    if (eyes) d = blendMax(d, -socket(Math.abs(x), y, z), 0.007);
    return blendMin(d, ears[x < 0 ? 0 : 1]!(x, y, z), 0.01);
  }, [-0.1, -0.2, -0.125], [0.1, 0.13, 0.12], 0.005);
};
const faceTone = (skin: string) => {
  const [base, cold, mouth] = [tone(skin), blendTone(tone(skin), tone('#b8503c'), 0.42), blendTone(tone(skin), tone('#983c38'), 0.55)];
  return (x: number, y: number, z: number): Tone => {
    const red = Math.exp(-(((Math.abs(x) - 0.04) / 0.022) ** 2) - ((y + 0.034) / 0.02) ** 2) + Math.exp(-((x / 0.014) ** 2) - ((y + 0.03) / 0.014) ** 2);
    const lip = z < -0.074 && Math.abs(x) < 0.022 && Math.abs(y + 0.067) < 0.01;
    return lip ? (Math.abs(y + 0.067) < 0.0022 ? blendTone(mouth, [0.2, 0.08, 0.07], 0.6) : mouth) : blendTone(base, cold, z < 0 ? Math.min(1, red) : 0);
  };
};
/** Capa que sigue la forma de la cabeza y se corta por un plano inclinado. */
const shell = (name: string, size: Triple, at: Triple, rim: number, slant: number, extra?: (d: number, x: number, y: number, z: number) => number) => {
  const form = egg(at, size);
  return sculpt(name, (x, y, z) => { const d = blendMax(form(x, y, z), rim - z * slant - y, 0.012); return extra ? extra(d, x, y, z) : d; }, [-0.135, -0.13, -0.18], [0.135, 0.2, 0.165], 0.0055);
};
/** Casco de esquí con sus rejillas y orejeras. */
export const helmet = () => shell('casco', [0.1, 0.112, 0.124], [0, 0.036, 0.014], -0.002, 0.42, (d, x, y, z) => {
  const pad = egg([Math.sign(x) * 0.09, -0.032, 0.014], [0.016, 0.045, 0.036])(x, y, z);
  const slots = Math.min(...[0.022, 0.056].flatMap((w) => [-0.045, 0.05].map((f) => egg([Math.sign(x) * w, 0.14 - w * 0.5, f], [0.008, 0.03, 0.032])(x, y, z))));
  const crest = egg([0, 0.128, 0.03], [0.014, 0.026, 0.09])(x, y, z);
  return Math.min(blendMin(blendMax(d, -slots, 0.006), crest, 0.012), pad);
});
export const beanie = () => shell('gorro', [0.091, 0.112, 0.108], [0, 0.036, 0.016], 0.022, 0.3, (d, x, y, z) => {
  const turn = Math.atan2(x, z - 0.016);
  const rim = y - (0.034 - z * 0.3);
  const cuff = blendMax(egg([0, 0.036, 0.016], [0.097, 0.118, 0.114])(x, y, z), Math.abs(rim - 0.016) - 0.021, 0.01);
  return blendMin(d, cuff, 0.006) - Math.abs(Math.sin(turn * 21)) * 0.0024;
});
/** Gorra de visera, algo calada. */
export const peaked = () => {
  const brim = visor();
  return shell('gorra', [0.093, 0.104, 0.111], [0, 0.034, 0.015], 0.036, 0.12, (d, x, y, z) => blendMin(d, brim(x, y, z), 0.008));
};
const visor = (): Field => { const disc = egg([0, 0.05, -0.085], [0.08, 0.04, 0.082]); return (x, y, z) => blendMax(blendMax(disc(x, y, z), Math.abs(y - 0.056 - z * 0.12 + x * x * 3) - 0.004, 0.003), z + 0.07, 0.004); };
/** Ojos, y por encima párpados y cejas. */
const gaze = () => sculpt('ojos', (x, y, z) => egg([Math.sign(x) * 0.033, 0.006, -0.0715], [0.0155, 0.013, 0.0125])(x, y, z), [-0.055, -0.015, -0.09], [0.055, 0.028, -0.055], 0.0022);
const lids = () => sculpt('cejas', (x, y, z) => {
  const k = Math.sign(x) || 1;
  const lid = blendMax(egg([k * 0.033, 0.006, -0.0715], [0.0172, 0.0146, 0.0142])(x, y, z), 0.0098 - y - (z + 0.084) * 0.4, 0.002);
  const brow = Math.min(tube([k * 0.017, 0.0265, -0.0885], [k * 0.036, 0.0305, -0.0835], 0.0036, 0.0042)(x, y, z), tube([k * 0.036, 0.0305, -0.0835], [k * 0.053, 0.026, -0.0705], 0.0042, 0.0026)(x, y, z));
  return Math.min(lid, brow);
}, [-0.065, -0.02, -0.1], [0.065, 0.045, -0.04], 0.0024);
/** Gafas de ventisca: marco, cristal y cinta. */
const goggleForm = (grow: number, tall: number, wide: number): Field => {
  const form = egg([0, 0.012, 0.004], [0.088 + grow, 0.17, 0.112 + grow]);
  const nose = tube([0, -0.05, -0.14], [0, -0.05, -0.05], 0.02 - grow);
  return (x, y, z) => blendMax(blendMax(form(x, y, z), brick([0, 0.014, -0.09], [wide, tall, 0.075], 0.022)(x, y, z), 0.008), -nose(x, y, z), 0.012);
};
const frame = () => sculpt('gafas-marco', goggleForm(0.006, 0.041, 0.082), [-0.1, -0.05, -0.14], [0.1, 0.075, 0], 0.005);
const lens = () => sculpt('gafas-cristal', goggleForm(0.0125, 0.032, 0.074), [-0.1, -0.05, -0.14], [0.1, 0.075, 0], 0.005);
const strap = (wide: number) => sculpt(`gafas-cinta-${wide}`, (x, y, z) => blendMax(blendMax(egg([0, 0.034, 0.014], [wide, wide * 1.12, wide * 1.21])(x, y, z), Math.abs(y - 0.016 - z * 0.12) - 0.0155, 0.004), -0.055 - z, 0.004), [-0.125, -0.03, -0.08], [0.125, 0.07, 0.155], 0.0055);
export const locks = (bun: boolean, full = false) => {
  const cap = full ? egg([0, 0.02, 0.02], [0.089, 0.11, 0.1125]) : egg([0, 0.018, 0.02], [0.084, 0.1, 0.1]);
  const nape = egg([0, -0.06, 0.062], [0.066, 0.05, 0.05]);
  const knot = egg([0, -0.045, 0.125], [0.042, 0.038, 0.034]);
  return sculpt(`pelo-${bun}-${full}`, (x, y, z) => {
    let d = blendMin(blendMax(cap(x, y, z), full ? 0.053 - y - (z + 0.05) * 0.75 - Math.abs(x) * 0.22 - noise(x * 90, z * 40, 5) * 0.006 : 0.05 - y - (z + 0.05) * 1.5, 0.01), nape(x, y, z), 0.03);
    if (bun) d = blendMin(d, knot(x, y, z), 0.01);
    // Raya en medio.
    if (full && z < 0.05) d += 0.005 * Math.exp(-((x / 0.004) ** 2));
    return d - noise(Math.atan2(x, z) * 16, y * 9, 2) * 0.005;
  }, [-0.11, -0.13, -0.11], [0.11, 0.14, 0.18], 0.0058);
};
/** Coleta, colgada de su goma. */
export const ponytail = () => {
  const long = melt(0.03, tube([0, 0, 0], [0, -0.08, 0.036], 0.022, 0.03), tube([0, -0.08, 0.036], [0.01, -0.23, 0.04], 0.03, 0.008));
  return sculpt('coleta', (x, y, z) => long(x, y, z) - noise(Math.atan2(x, z - 0.03) * 5, y * 9, 2) * 0.006, [-0.06, -0.26, -0.05], [0.06, 0.05, 0.1], 0.005);
};
const beard = () => {
  const chin = melt(0.03, egg([0, -0.092, -0.046], [0.052, 0.045, 0.047]), tube([-0.064, -0.055, -0.006], [-0.03, -0.09, -0.04], 0.018, 0.02), tube([0.064, -0.055, -0.006], [0.03, -0.09, -0.04], 0.018, 0.02), tube([-0.024, -0.052, -0.078], [0.024, -0.052, -0.078], 0.008));
  const mouth = egg([0, -0.068, -0.1], [0.019, 0.007, 0.03]);
  return sculpt('barba', (x, y, z) => blendMax(chin(x, y, z), -mouth(x, y, z), 0.006) - noise(x * 90, y * 45, 3) * 0.005, [-0.1, -0.16, -0.11], [0.1, -0.02, 0.03], 0.005);
};
/** Braga de cuello: va del pecho (y = 0) a la barbilla (y = 0.2). */
const buff = () => sculpt('braga', (x, y, z) => blendMax(tube([0, -0.04, 0], [0, 0.2, 0], 0.074, 0.064)(x, y, z), Math.abs(y - 0.08) - 0.115, 0.014) - Math.abs(noise(y * 42 + x * 7, z * 8 + x * 5, 6) - 0.5) * 0.016, [-0.1, -0.06, -0.1], [0.1, 0.22, 0.1], 0.0058);
/** Mano cerrada sobre el bastón. El antebrazo llega por -y; el bastón cruza en x. */
const glove = () => {
  const fingers = [-0.033, -0.011, 0.011, 0.033].map((x) => melt(0.012, tube([x, 0, -0.03], [x, 0.036, -0.022], 0.0165), tube([x, 0.036, -0.022], [x, 0.03, 0.02], 0.0155, 0.014)));
  const palm = brick([0, -0.012, -0.004], [0.047, 0.036, 0.034], 0.022);
  const thumb = tube([0.036, -0.03, 0.022], [0.012, 0.024, 0.036], 0.0165, 0.014);
  const wrist = tube([0, -0.03, 0], [0, -0.075, 0], 0.036, 0.038);
  const cuff = tube([0, -0.07, 0], [0, -0.14, 0], 0.044, 0.056);
  return sculpt('guante', (x, y, z) => {
    const d = blendMin(blendMin(palm(x, y, z), thumb(x, y, z), 0.014), wrist(x, y, z), 0.03);
    return blendMin(blendMin(d, Math.min(...fingers.map((one) => one(x, y, z))), 0.009), blendMax(cuff(x, y, z), -0.125 - y, 0.01), 0.008);
  }, [-0.075, -0.15, -0.075], [0.075, 0.07, 0.075], 0.0052);
};
/** Bota de esquí: carcasa, caña y hebillas. */
const boot = (tall: number, plain = false) => {
  const foot = melt(0.035, tube([0, 0.02, 0.055], [0, 0.012, -0.12], 0.05, 0.042), egg([0, 0.045, -0.03], [0.044, 0.045, 0.085]));
  const cuff = plain ? tube([0, 0.05, 0.03], [0, 0.23, 0.01], 0.05, 0.058) : tube([0, 0.05, 0.03], [0, 0.23, -0.03], 0.055, 0.062);
  return sculpt(`bota-${tall}-${plain}`, (x, y, z) => {
    const upper = blendMax(cuff(x, y, z), y - tall, 0.012);
    const d = blendMax(blendMin(foot(x, y, z), upper, 0.02), -0.022 - y, 0.008);
    const sole = plain ? Math.min(blendMax(foot(x, y, z) - 0.004, y + 0.008, 0.004), brick([0, -0.024, 0.062], [0.04, 0.018, 0.036], 0.012)(x, y, z)) : brick([0, -0.026, -0.03], [0.036, 0.011, 0.158], 0.006)(x, y, z);
    const clips = Math.min(...[[0.045, -0.075], [0.07, -0.048], [0.125, -0.05], [0.175, -0.062]].filter(([h]) => h! < tall - 0.02).map(([h, f], i) => brick([0.012, h!, f!], [0.036, 0.007, i < 2 ? 0.02 : 0.013], 0.004)(x, y, z)));
    if (plain) return Math.max(Math.min(d, sole), -0.036 - y);
    return Math.min(d, sole, clips);
  }, [-0.08, -0.045, -0.2], [0.08, 0.245, 0.14], 0.0062);
};
const backpack = () => {
  const bag = melt(0.02, brick([0, 1.2, 0.205], [0.125, 0.175, 0.066], 0.045), brick([0, 1.13, 0.267], [0.092, 0.1, 0.026], 0.022), egg([0, 1.35, 0.19], [0.12, 0.045, 0.075]));
  const form = upperBody(false);
  return sculpt('mochila', (x, y, z) => {
    const sacks = bag(x, y, z) - Math.abs(noise(x * 14, y * 14, z * 9) - 0.5) * 0.008;
    // Los tirantes siguen la forma de la chaqueta.
    const skin = Math.abs(form(x, y, z) - 0.004) - 0.009;
    const straps = Math.max(blendMax(skin, Math.abs(Math.abs(x) - 0.112 - (1.2 - y) * 0.06 - Math.max(0, 1.16 - y) * 0.7) - 0.022, 0.009), 1.06 - y, z - 0.16);
    const clip = Math.max(skin - 0.002, Math.abs(y - 1.2) - 0.008, z);
    return Math.min(sacks, straps, clip);
  }, [-0.23, 0.95, -0.17], [0.23, 1.43, 0.31], 0.0078);
};

const [A, B, C, D, E, X, Y, Z] = Array.from({ length: 8 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
const FRAME = new Matrix4();
const HALF = new Quaternion();
/** Orientación con `y` a lo largo del hueso y `z` hacia donde dobla. */
const aimed = (target: Quaternion, way: Vector3, pole: Vector3) => {
  Y.copy(way).normalize();
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  return target.setFromRotationMatrix(FRAME.makeBasis(X, Y, Z));
};

type Pair = readonly [number, number];
/** Como la postura de siempre, pero cada rodilla, codo y bota puede ir por su lado. */
type Bearing = Omit<Stance, 'knees' | 'elbows'> & { knees?: number | Pair; elbows?: number | Pair; soles?: readonly [Triple, Triple] };
/** Persona de una pieza: la ropa se dobla con el cuerpo, sin juntas a la vista. Mira a -z y usa las mismas posturas que `Figure`. */
export class Person {
  readonly group = new Group();
  readonly torso = new Group();
  readonly head = new Group();
  /** Gorro, casco o cinta, por si hay que ponerle otra cosa encima. */
  readonly hat = new Group();
  readonly pack = new Group();
  /** Lo que cuelga por detrás: se mueve con el aire. */
  private readonly mane = new Group();
  private readonly neck = new Group();
  private readonly bones = LIMBS.map(() => new Bone());
  private readonly hands: Group[];
  private readonly feet: Group[];

  constructor(wear: Wear) {
    const { bulk = 1 } = wear;
    const rests = LIMBS.map(({ from, to }, n) => {
      const bone = new Bone();
      bone.position.set(...from);
      if (n < 2) bone.position.set(0, HIP, 0);
      else if (n < 10) aimed(bone.quaternion, A.set(...to).sub(B.set(...from)), C.set(0, 0, n < 6 ? 1 : -1));
      bone.updateMatrix();
      return bone.matrix.clone().invert();
    });
    this.group.add(...this.bones);
    const skeleton = new Skeleton(this.bones, rests);
    const dress = (geometry: BufferGeometry, material: Material, skirt = false) => {
      const mesh = new SkinnedMesh(weigh(geometry, skirt), material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      mesh.bind(skeleton, new Matrix4());
    };
    const add = (parent: Object3D, geometry: BufferGeometry, tint: Paint, material: Material) => {
      const mesh = new Mesh(tinted(geometry, tint), material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    this.mane.position.set(0, -0.045, 0.1);
    this.group.add(this.neck);
    this.head.add(this.mane, this.hat);
    this.head.position.set(0, 0.7, -0.012);
    this.torso.add(this.head, this.pack);
    ({ hands: this.hands, feet: this.feet } = wear.build ? wear.build({ person: this, neck: this.neck, mane: this.mane, dress, add }) : this.usual(wear, dress, add));
    this.group.add(...this.hands, ...this.feet);
    this.torso.scale.set(bulk, 1, bulk);
    this.head.scale.set(1.06 / bulk, 1.06, 1.06 / bulk);
    for (const bone of this.bones) bone.scale.set(bulk, 1, bulk);
    this.group.add(this.torso);
  }

  /** Ropa de montaña, de carreras o de faena. */
  private usual(wear: Wear, dress: Tailor['dress'], add: Tailor['add']) {
    const { race = false } = wear;
    dress(sculpt(`cuerpo-${race}`, upperBody(race), [-0.68, 0.76, -0.2], [0.68, 1.5, 0.2], 0.0115), cloth(`${wear.id}-arriba`, 0.76, 1.5, race, wear.jacket, wear.oilskin), !race);
    dress(sculpt(`piernas-${race}`, lowerBody(race), [-0.3, 0.07, -0.2], [0.3, 1.09, 0.2], 0.0115), cloth(`${wear.id}-abajo`, 0.06, 1.1, race, wear.trousers, wear.oilskin));

    const matte = new MeshStandardMaterial({ roughness: 0.85, vertexColors: true });
    const flesh = new MeshPhysicalMaterial({ roughness: 0.52, sheen: 0.08, sheenRoughness: 0.4, vertexColors: true });
    const hard = new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12, vertexColors: true });
    const glass = new MeshPhysicalMaterial({ roughness: 0.06, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.7, iridescenceIOR: 1.6, vertexColors: true });
    const [cap, trim] = [tone(wear.cap), tone(wear.trim)];
    add(this.head, face(!wear.lens), faceTone(wear.skin), flesh);
    if (wear.lens) {
      add(this.head, frame(), flat('#1c1e20'), matte);
      add(this.head, lens(), flat(wear.lens), glass);
      add(this.head, strap(wear.head === 'helmet' ? 0.105 : wear.head === 'beanie' ? 0.104 : 0.092), (_, y) => (Math.abs(y - 0.016) < 0.004 ? tone('#e4e4e0') : tone(wear.strap ?? '#1c1e20')), matte);
    } else {
      add(this.head, gaze(), (x, y) => { const r = Math.hypot(Math.abs(x) - 0.0325, y - 0.0055); return r < 0.003 ? [0.02, 0.02, 0.02] : r < 0.0066 ? [0.16, 0.1, 0.06] : [0.78, 0.76, 0.72]; }, flesh);
      const brow = blendTone(tone(wear.hair), [0.05, 0.04, 0.04], 0.35);
      add(this.head, lids(), (_, y) => (y > 0.0212 ? brow : tone(wear.skin)), flesh);
    }
    if (wear.head === 'cap') add(this.hat, peaked(), (_, y, z) => (z < -0.1 || y < 0.064 - z * 0.12 ? trim : cap), matte);
    if (wear.head === 'helmet') add(this.hat, helmet(), (x, y, z) => {
      if (Math.abs(x) > 0.076 && y < 0.012 && z > -0.03 && z < 0.055) return [0.11, 0.115, 0.12];
      if (egg([0, 0.036, 0.014], [0.0955, 0.107, 0.119])(x, y, z) < 0) return [0.07, 0.07, 0.08];
      return Math.abs(Math.abs(x) - 0.03 - z * 0.12) < 0.009 || y < 0.004 - z * 0.42 ? trim : cap;
    }, hard);
    if (wear.head === 'beanie') add(this.hat, beanie(), (x, y, z) => { const rim = y - (0.034 - z * 0.3); const base = rim < 0.038 || Math.abs(rim - 0.062) < 0.006 ? trim : cap; const k = 0.78 + Math.abs(Math.sin(Math.atan2(x, z - 0.016) * 21)) * 0.24; return [base[0] * k, base[1] * k, base[2] * k]; }, matte);
    if (wear.bobble) add(this.hat, sculpt('borla', (x, y, z) => Math.hypot(x, y - 0.165, z - 0.022) - 0.026 - noise(x * 130, y * 130, z * 130) * 0.012, [-0.05, 0.12, -0.03], [0.05, 0.215, 0.075], 0.005), () => trim, matte);
    if (wear.head === 'band') add(this.hat, sculpt('cinta', (x, y, z) => blendMax(egg([0, 0.03, 0.018], [0.097, 0.114, 0.114])(x, y, z), Math.abs(y - 0.052 + z * 0.25) - 0.026, 0.008), [-0.11, -0.03, -0.12], [0.11, 0.13, 0.15], 0.0055), (_, y, z) => (Math.abs(y - 0.052 + z * 0.25) < 0.008 ? trim : cap), matte);
    const strand = tone(wear.hair);
    const hair = (x: number, y: number, z: number): Tone => { const k = 0.72 + noise(Math.atan2(x, z) * 22, y * 10, 4) * 0.5; return [strand[0] * k, strand[1] * k, strand[2] * k]; };
    add(this.head, locks(Boolean(wear.bun), !wear.lens && (wear.head === 'bare' || wear.head === 'band')), hair, matte);
    if (wear.tail) add(this.mane, ponytail(), hair, matte);
    if (wear.beard) { const c = tone(wear.beard); add(this.head, beard(), (x, y) => { const k = 0.7 + noise(x * 90, y * 45, 3) * 0.55; return [c[0] * k, c[1] * k, c[2] * k]; }, matte); }
    add(this.neck, buff(), flat(wear.buff), matte);
    if (wear.pack) { const [bag, dark] = [tone(wear.pack), tone('#1c1f22')]; const mesh = add(this.pack, backpack(), (_, y, z) => (z < 0.13 || Math.abs(y - 1.262) < 0.007 || (z > 0.27 && Math.abs(y - 1.15) < 0.006) ? dark : bag), matte); mesh.position.y = -HIP; }
    const [grip, cuff, plastic, metal, sole] = [tone(wear.gloves), blendTone(tone(wear.gloves), [0.08, 0.09, 0.1], 0.6), tone(wear.boots), tone(wear.buckles ?? '#b4b8bc'), tone('#1c1e20')];
    const place = (geometry: BufferGeometry, tint: (x: number, y: number, z: number) => Tone, material: Material) => [-1, 1].map((k) => { const at = new Group(); add(at, geometry, tint, material).scale.x = k; return at; });
    const hands = place(glove(), (_, y) => (y < -0.066 ? cuff : grip), matte);
    const feet = place(boot(race ? 0.21 : wear.wellies ? 0.2 : 0.155, wear.wellies), (x, y, z) => (y < -0.014 ? sole : wear.wellies ? plastic : z < -0.02 && x > -0.022 && x < 0.046 && [0.045, 0.07, 0.125, race ? 0.175 : 0.07].some((h) => Math.abs(y - h) < 0.0085) ? metal : Math.abs(y - 0.1) < 0.006 ? sole : plastic), hard);
    return { hands, feet };
  }

  private bend(n: number, from: Vector3, to: Vector3, pole: Vector3, a: number, b: number, end: Vector3) {
    const way = D.copy(to).sub(from);
    const long = Math.min(way.length(), (a + b) * 0.995);
    way.normalize();
    end.copy(from).addScaledVector(way, long);
    const run = (a * a - b * b + long * long) / (2 * long);
    pole.addScaledVector(way, -pole.dot(way)).normalize();
    const middle = E.copy(from).addScaledVector(way, run).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - run * run)));
    const [upper, fore] = [this.bones[n]!, this.bones[n + 2]!];
    upper.position.copy(from);
    fore.position.copy(middle);
    aimed(upper.quaternion, D.copy(middle).sub(from), pole);
    aimed(fore.quaternion, D.copy(end).sub(middle), pole);
  }

  /** Punto de una mano, en el espacio de la persona: `along` hacia los dedos y `up` hacia fuera de la palma. */
  palm(i: 0 | 1, along: number, up: number, out: Vector3) {
    const hand = this.hands[i]!;
    return out.set(0, along, up).applyQuaternion(hand.quaternion).add(hand.position);
  }

  /** `grips` es la dirección del bastón en cada mano; `wind`, cuánto levanta el aire la coleta. */
  pose({ hip, lean, hands, feet, look = [0, 0], knees = 0.25, elbows = 0.5, toes = 0, soles }: Bearing, grips?: readonly [Triple, Triple], wind = 0) {
    this.torso.position.set(...hip);
    this.torso.rotation.set(-lean[0], lean[1], lean[2], 'YXZ');
    this.torso.updateMatrix();
    this.head.rotation.set(lean[0] * 0.75 + look[0], look[1] - lean[1] * 0.7, -lean[2] * 0.6, 'YXZ');
    this.mane.rotation.x = -wind;
    // El cuello une pecho y cabeza aunque miren a sitios distintos.
    this.head.updateMatrix();
    A.set(0, 0.475, 0.004).applyMatrix4(this.torso.matrix);
    B.set(0, -0.085, 0.004).applyMatrix4(this.head.matrix).applyMatrix4(this.torso.matrix).sub(A);
    this.neck.position.copy(A);
    this.neck.scale.set(1, B.length() / 0.17, 1);
    aimed(this.neck.quaternion, B, C.set(0, 0, 1));
    const [pelvis, chest] = [this.bones[0]!, this.bones[1]!];
    pelvis.position.copy(this.torso.position);
    chest.position.copy(this.torso.position);
    chest.quaternion.copy(this.torso.quaternion);
    pelvis.quaternion.slerpQuaternions(HALF.identity(), this.torso.quaternion, 0.5);
    for (const i of [0, 1] as const) {
      const k = i ? 1 : -1;
      A.set(k * 0.185, 0.41, 0).applyMatrix4(this.torso.matrix);
      this.bend(2 + i, A, B.set(...hands[i]), C.set(k * (typeof elbows === 'number' ? elbows : elbows[i]), -0.8, 0.45), 0.3, 0.29, this.hands[i]!.position);
      const fore = this.bones[4 + i]!;
      Y.set(0, 1, 0).applyQuaternion(fore.quaternion);
      X.set(...(grips?.[i] ?? [0, 1, -0.3])).multiplyScalar(k);
      X.addScaledVector(Y, -X.dot(Y)).normalize();
      Z.crossVectors(X, Y);
      this.hands[i]!.quaternion.setFromRotationMatrix(FRAME.makeBasis(X, Y, Z));
      A.set(k * 0.09, -0.04, 0).applyQuaternion(pelvis.quaternion).add(this.torso.position);
      this.bend(6 + i, A, B.set(...feet[i]), C.set(k * (typeof knees === 'number' ? knees : knees[i]), 0.35, -1), 0.44, 0.44, this.feet[i]!.position);
      this.feet[i]!.rotation.set(...(soles?.[i] ?? [toes, 0, 0]));
      this.bones[10 + i]!.position.copy(this.feet[i]!.position);
      this.bones[10 + i]!.quaternion.copy(this.feet[i]!.quaternion);
    }
  }
}
