import { BoxGeometry, BufferAttribute, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector2 } from 'three';
import { clamp } from '@/game-kit/math';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cliffSkin, dome, fbm, Figure, Heaven, join, noise, orb, piece, print, Prop, Ribbon, ridge, ring, rod, slab, spike, stone, strut, studio, StudioWorld, terrain, tone, turned } from '@/game-kit/studio';
import type { Look, Outfit, Piece, Spot } from '@/game-kit/studio';
import { foliage, pineTree, soil, wood } from '@/game-kit/studio/nature';
import { EDGE, ground, ZONE } from './run';

export const MOODS: readonly Mood[] = [
  { sky: '#b4c8d8', above: '#a8c4e0', below: '#8494a8', sun: '#fff0d8', ambient: 0.8, power: 2.5 },
  { sky: '#c8a898', above: '#a0a8c8', below: '#8c8494', sun: '#ffc494', ambient: 0.85, power: 2.6 },
  { sky: '#a4bccc', above: '#a4c8dc', below: '#7c98ac', sun: '#fff8f0', ambient: 0.85, power: 2.3 },
  { sky: '#16242e', above: '#6c90b0', below: '#24404c', sun: '#b0ccec', ambient: 1.05, power: 1.7 },
];
const SKIES = [['#6c98bc', '#a8c4d8', 0], ['#7c8cac', '#e4b494', 0], ['#7ca4bc', '#b4ccd8', 0], ['#0c1826', '#1c3a48', 1]] as const;
const SNOW = ['#eef2f6', '#eee8e6', '#e4eef4', '#dce6f0'] as const;
const PEAKS = ['#a8bcd0', '#b89c9c', '#98b4c8', '#2c4258'] as const;
const LOOK: Look = { exposure: 0.8, bloom: 0.2, threshold: 1, vignette: 0.34, grain: 0.035, contrast: 1.07, saturation: 0.92 };

/** Relieve que se ve: la pista tal cual y, fuera de ella, ventisqueros. */
export function snowAt(d: number, x: number) {
  const wild = clamp((Math.abs(x) - EDGE) / 5, 0, 1);
  const bumps = fbm(x * 0.35 + 60, d * 0.35 + 60, 4) - 0.45;
  const crest = clamp((Math.abs(x) - EDGE - 14) / 24, 0, 1) ** 1.3 * ridge(x * 0.05 + 30, d * 0.05 + 30, 5) * 16;
  // El borde que deja la máquina al pisar.
  const berm = Math.exp(-(((Math.abs(x) - EDGE - 0.4) / 0.5) ** 2)) * 0.22;
  return ground(d, x) + bumps * wild * 1.3 + berm + crest;
}
const HALF = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9.7, 10.2, 10.7, 11.4, 12.4, 13.6, 15, 17, 19.5, 22.5, 26, 30, 36, 44, 56];
const XS = [...HALF.slice(1).toReversed().map((x) => -x), ...HALF];
function shape(d: number, col: number, out: Spot) {
  const x = XS[col]!;
  const part = Math.max(0, d) / ZONE;
  const zone = Math.floor(part);
  const snow = blendTone(tone(SNOW[zone % 4]!), tone(SNOW[(zone + 1) % 4]!), clamp((part - zone - 0.9) / 0.1, 0, 1));
  const dirt = 1 - clamp(fbm(x * 0.2 + 8, d * 0.2 + 8, 3) - 0.5, 0, 1) * 0.18;
  Object.assign(out, { x, y: snowAt(d, x), r: (snow[0] * dirt) ** 2.2, g: (snow[1] * dirt) ** 2.2, b: snow[2] ** 2.2, m: 1, n: clamp((EDGE - Math.abs(x)) * 1.5, 0, 1) });
}

interface Rider { who: Outfit; skis: string; mark: string }
const RIDERS: Record<string, Rider> = {
  clasico: { skis: '#b3261d', mark: '#e8e4da', who: { coat: '#a82c20', pack: '#24344c', top: '#d09c34', trousers: '#24344c', head: 'beanie', headColor: '#a82c20', goggles: '#c87830', skin: '#d8a484', hair: '#5c3420' } },
  pinguino: { skis: '#24282c', mark: '#d0d4d4', who: { coat: '#5c6c7c', pack: '#2c3034', top: '#1c1e22', trousers: '#24262a', head: 'helmet', headColor: '#1c1e22', goggles: '#3c4c5c', skin: '#c89478' } },
  yeti: { skis: '#3c7c9c', mark: '#e8ecec', who: { coat: '#3c6c8c', pack: '#3c4c58', top: '#c4d4dc', trousers: '#3c6c8c', head: 'beanie', headColor: '#dce4e8', goggles: '#2c5c7c', skin: '#b88468', bulk: 1.08 } },
  oso: { skis: '#c89c2c', mark: '#24282a', who: { coat: '#e4e0d4', pack: '#a83020', top: '#2c6c4c', trousers: '#3c3428', vest: '#c89c2c', head: 'helmet', headColor: '#e4e0d4', goggles: '#4c4438', skin: '#c08c6c', bulk: 1.12 } },
  abuela: { skis: '#6c3c5c', mark: '#e0d4dc', who: { coat: '#d0c4cc', pack: '#4c3450', top: '#7c4c70', trousers: '#34283c', head: 'hair', hair: '#d8dadc', goggles: '#8c7c4c', skin: '#e0b498' } },
  reno: { skis: '#5c7c3c', mark: '#e4dcc0', who: { coat: '#d0b88c', pack: '#4c3c2c', top: '#9c3424', trousers: '#5c4430', head: 'beanie', headColor: '#4c3828', goggles: '#a08430', skin: '#8c5c40' } },
  astronauta: { skis: '#c85c24', mark: '#e8e8e4', who: { coat: '#c85c24', pack: '#34383c', top: '#e4e4e0', trousers: '#d8d8d4', vest: '#c85c24', head: 'helmet', headColor: '#e8e8e4', goggles: '#c87c2c', skin: '#d0a084', bulk: 1.1 } },
  dorado: { skis: '#a87c28', mark: '#f0e4c0', who: { coat: '#24282a', pack: '#24282a', top: '#b88c34', trousers: '#a07828', head: 'helmet', headColor: '#c89c3c', goggles: '#24282a', skin: '#c89070' } },
};
/** Quienes también bajan por la pista. */
const OTHERS: readonly Rider[] = [
  { skis: '#3c5c8c', mark: '#e4e4e0', who: { coat: '#d8dcdc', top: '#2c7058', trousers: '#2c2e34', head: 'helmet', headColor: '#d8dcdc', goggles: '#5c4c34' } },
  { skis: '#8c2c24', mark: '#e4e4e0', who: { coat: '#c8a444', pack: '#34383c', top: '#5c4470', trousers: '#34383c', head: 'beanie', headColor: '#c8a444', goggles: '#34383c', skin: '#8c5c40' } },
  { skis: '#24282a', mark: '#c8a444', who: { coat: '#24282c', top: '#2c5488', trousers: '#1c2430', head: 'helmet', headColor: '#24282c', goggles: '#a87c34' } },
  { skis: '#c8a444', mark: '#24282a', who: { coat: '#e4e4e0', pack: '#5c3c34', top: '#a84c5c', trousers: '#d0d0cc', head: 'beanie', headColor: '#e4e4e0', goggles: '#5c3c34', skin: '#d8ac90' } },
];
/** Esquí con cintura y punta levantada. */
function ski({ skis, mark }: Rider): Piece {
  const geometry = new BoxGeometry(0.1, 0.022, 1.78, 2, 1, 30);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const t = -spots.getZ(i) / 0.89;
    const tip = clamp((t - 0.72) / 0.28, 0, 1);
    const tail = clamp((-t - 0.9) / 0.1, 0, 1);
    spots.setX(i, spots.getX(i) * (0.78 + t * t * 0.4 - tip ** 3 * 0.75));
    spots.setY(i, spots.getY(i) + tip ** 1.7 * 0.17 + tail ** 2 * 0.03);
  }
  geometry.computeVertexNormals();
  return join([piece(geometry, { color: skis }), slab(0.05, 0.004, 0.5, 0.001, { at: [0, 0.0125, -0.42], color: mark }), slab(0.05, 0.004, 0.3, 0.001, { at: [0, 0.0125, 0.55], color: mark }), slab(0.075, 0.04, 0.34, 0.012, { at: [0, 0.03, 0.02], color: '#1c1e20' })]);
}
/** Quien baja, de cara a -z. */
export class Skier {
  readonly group = new Group();
  private readonly spin = new Group();
  private readonly body = new Group();
  private readonly figure: Figure;
  private readonly skis: Mesh[];
  private readonly poles: Mesh[];
  readonly helmet = new Group();
  readonly jet = new Group();

  constructor(look: string | Rider) {
    const rider = typeof look === 'string' ? (RIDERS[look] ?? RIDERS.clasico!) : look;
    this.figure = new Figure(rider.who);
    const gloss = new MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15, vertexColors: true });
    const steel = new MeshStandardMaterial({ color: '#c0c4c8', roughness: 0.35, metalness: 0.8, vertexColors: true });
    const add = (parent: Group, pieces: Piece[], material: MeshStandardMaterial | MeshBasicMaterial) => { const mesh = new Mesh(join(pieces), material); mesh.castShadow = true; parent.add(mesh); return mesh; };
    this.skis = [0, 1].map(() => add(this.body, [ski(rider)], gloss));
    this.poles = [0, 1].map(() => add(this.body, [rod(0.009, 0.007, 1.12, { at: [0, -0.48, 0] }), rod(0.017, 0.017, 0.13, { color: '#1c1e20' }), ring(0.045, 0.007, { at: [0, -0.98, 0], turn: [Math.PI / 2, 0, 0], color: '#1c1e20' })], steel));
    add(this.helmet, [turned([[0.124, -0.06], [0.138, -0.045], [0.142, 0.03], [0.128, 0.09], [0.085, 0.143], [0, 0.163]], { at: [0, 0.018, 0.014], scale: [0.95, 1, 1.12], color: '#d09a24' }, 28), slab(0.03, 0.012, 0.26, 0.005, { at: [0, 0.174, 0.02], color: '#1c1e20' })], gloss);
    this.figure.head.add(this.helmet);
    add(this.jet, [-1, 1].flatMap((k) => [rod(0.07, 0.07, 0.42, { at: [k * 0.09, 0.26, 0.21] }), turned([[0.07, 0], [0.05, 0.07], [0, 0.1]], { at: [k * 0.09, 0.47, 0.21] }), turned([[0.066, -0.09], [0.04, 0]], { at: [k * 0.09, 0.05, 0.21] })]), steel);
    const flame = add(this.jet, [-1, 1].map((k) => spike(0.05, 0.5, { at: [k * 0.09, -0.28, 0.21], turn: [Math.PI, 0, 0] })), new MeshBasicMaterial({ color: new Color('#ff9a40').multiplyScalar(4) }));
    flame.castShadow = false;
    this.figure.torso.add(this.jet);
    this.body.add(this.figure.group);
    this.body.position.y = -0.95;
    this.spin.add(this.body);
    this.group.add(this.spin);
    this.group.scale.setScalar(1.18);
    this.helmet.visible = this.jet.visible = false;
  }

  /** `lean` a los lados, `air` de 0 a 1 en el aire, `trick` de 0 a 1 durante la pirueta. */
  pose({ lean, air, tuck, trick, kind, time, fallen }: { lean: number; air: number; tuck: number; trick: number; kind: number; time: number; fallen: number }) {
    const turn = trick * Math.PI * 2;
    const swell = Math.sin(trick * Math.PI);
    this.spin.position.y = 0.95 + (kind === 0 ? swell * 0.3 : 0);
    this.spin.rotation.set(kind === 0 ? turn : kind === 3 ? -swell * 1.3 : 0, (kind === 1 || kind === 2 ? turn : 0) + fallen * 7, (kind === 2 ? swell * 1.1 : 0) + lean * 0.5, 'YXZ');
    if (fallen > 0) this.spin.rotation.x = -Math.sin(fallen * Math.PI) * 1.3;
    const grab = kind === 0 ? swell : 0;
    const flat = kind === 3 ? swell : 0;
    const crouch = clamp((0.3 + tuck * 0.6) * (1 - air * 0.8) + grab, 0, 1);
    const jolt = Math.sin(time * 15) * 0.008 * (1 - air);
    const hipY = 0.88 - crouch * 0.27 - Math.abs(lean) * 0.1 + flat * 0.06 + jolt;
    const hipZ = 0.12 + crouch * 0.13 - flat * 0.1;
    // Al girar, el pie de dentro se adelanta y se levanta un poco.
    const step = lean * 0.16;
    const feet = [-1, 1].map((k) => [k * (0.13 + air * 0.05 + flat * 0.12), 0.05 + Math.max(0, k * -lean) * 0.12 + jolt * 0.4, k * step] as const) as [readonly [number, number, number], readonly [number, number, number]];
    const wide = clamp(air * 0.8 + (kind > 0 ? swell * 0.6 : 0) + fallen, 0, 1);
    const hands = [-1, 1].map((k) => [k * (0.3 - crouch * 0.1 + wide * 0.32), hipY + 0.26 - crouch * 0.03 + wide * 0.22 + flat * 0.4 + Math.max(0, k * lean) * 0.1, hipZ - 0.52 - crouch * 0.08 + wide * 0.3 - flat * 0.4] as const) as [readonly [number, number, number], readonly [number, number, number]];
    const pitch = 0.42 + crouch * 0.68 - air * 0.12 - flat * 0.3;
    this.figure.pose({ hip: [-lean * 0.1, hipY, hipZ], lean: [pitch, lean * 0.3, -lean * 0.25], hands, feet, look: [crouch * 0.1, lean * 0.25], knees: 0.08, elbows: 0.75 });
    this.skis.forEach((one, i) => {
      one.position.set(feet[i]![0], feet[i]![1] - 0.035, feet[i]![2] + 0.02);
      one.rotation.set(air * 0.14 + grab * 0.2, (i ? -1 : 1) * (air * 0.06 + flat * 0.3), 0);
    });
    this.poles.forEach((pole, i) => {
      pole.position.set(...hands[i]!);
      pole.rotation.set(-0.95 - crouch * 0.5 + wide * 0.35, 0, (i ? 1 : -1) * (0.12 + wide * 0.3), 'YXZ');
    });
  }
}

/** Cordillera del fondo. No se pierde en la niebla: se tiñe sola del color del aire. */
function range() {
  const geometry = new PlaneGeometry(330, 70, 260, 60).rotateX(-Math.PI / 2);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const [x, z] = [spots.getX(i), spots.getZ(i)];
    const rise = clamp((35 - z) / 70, 0, 1);
    spots.setY(i, rise ** 1.2 * (18 + ridge(x * 0.022 + 20, z * 0.022 + 20, 6) ** 1.6 * 78 * (1 - clamp((Math.abs(x) - 42) / 40, 0, 1) * 0.6)));
  }
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal');
  const colors = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    const bare = clamp((0.66 - normals.getY(i)) * 5 + (fbm(spots.getX(i) * 0.12 + 50, spots.getZ(i) * 0.12 + 50, 4) - 0.5) * 2, 0, 1);
    colors.set(blendTone([0.92, 0.94, 0.97], [0.3, 0.31, 0.34], bare).map((n) => n ** 2.2), i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  const air = { value: new Color() };
  const material = new MeshStandardMaterial({ roughness: 1, vertexColors: true, fog: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.air = air;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float tall;').replace('#include <project_vertex>', '#include <project_vertex>\ntall = position.y;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float tall; uniform vec3 air;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, air, mix(.96, .5, smoothstep(12., 70., tall)));\n#include <opaque_fragment>');
  };
  const mesh = new Mesh(geometry, material);
  mesh.position.set(0, -52, -150);
  mesh.frustumCulled = false;
  return { mesh, air };
}
/** Salto de nieve: rampa en curva con las paredes cortadas a pala. */
function kicker(): Piece {
  const geometry = new BoxGeometry(4, 1, 3.8, 20, 6, 20);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i) + 0.5, spots.getZ(i)];
    const t = clamp((1.9 - z) / 3.8, 0, 1);
    spots.setXYZ(i, x * (1 + (1 - y) * 0.16), -0.3 + y * (0.32 + t ** 1.7 * 1.05) + (y > 0.9 ? (noise(x * 2, z * 2) - 0.5) * 0.05 : 0), z);
  }
  geometry.computeVertexNormals();
  return piece(geometry);
}
const crystal = (): Piece[] => Array.from({ length: 6 }, (_, i) => i * (Math.PI / 3)).flatMap((a) => [
  slab(0.045, 0.36, 0.04, 0.01, { at: [Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0], turn: [0, 0, -a] }),
  ...[-1, 1].flatMap((k) => [0.19, 0.27].map((r, j) => slab(0.03, 0.13 - j * 0.04, 0.03, 0.008, { at: [Math.sin(a) * r + Math.sin(a + k * 0.9) * 0.05, Math.cos(a) * r + Math.cos(a + k * 0.9) * 0.05, 0], turn: [0, 0, -a - k * 0.9] }))),
]);
const twice = () => print('medalla-doble', 128, 128, (ctx) => {
  ctx.fillStyle = '#c89a34';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#4c3410';
  ctx.font = '700 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('×2', 64, 66);
});

export class Mountain extends StudioWorld {
  readonly bits;
  readonly heaven = new Heaven(150);
  private readonly far = range();
  private readonly land = new Ribbon(terrain(soil(), cliffSkin(), { scale: 0.3, steep: [0.3, 0.6], roughness: 0.82 }), { rows: 140, cols: XS.length, step: 1 }, shape);
  private readonly others = OTHERS.map((one) => new Skier(one));
  private busy = 0;

  constructor() {
    super({ mood: MOODS[0]!, near: 45, far: 124, sun: [-17, 14, -3], shadow: 24, detail: 2048 });
    const s = this.scene;
    this.camera.far = 320;
    this.look = LOOK;
    this.surroundings = studio(dome('#4c80b4', '#c4d4e0', '#dce4ec', 1), [[[-60, 50, -10], 24, 24, '#fff0d8', 5]]);
    this.land.mesh.castShadow = true;
    s.add(this.heaven, this.far.mesh, this.land.mesh, ...this.others.map((one) => one.group));

    const [grain, cliff] = [soil(), cliffSkin()];
    const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const white = () => new MeshStandardMaterial({ color: '#eef2f6', normalMap: grain.normalMap, normalScale: new Vector2(0.35, 0.35), roughness: 0.85, vertexColors: true });
    const steel = std('#9ca4a8', 0.4, 0.85);
    const glow = (color: string, power: number) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), vertexColors: true });
    const frozen = new MeshPhysicalMaterial({ color: '#a4d0e4', roughness: 0.16, clearcoat: 1, normalMap: cliff.normalMap, normalScale: new Vector2(0.5, 0.5), emissive: '#0c3c54', emissiveIntensity: 0.35, vertexColors: true });
    const [pine, snowy, bark] = [pineTree(false), pineTree(true), wood()];
    const cloth = (color = '#ffffff') => new MeshStandardMaterial({ color, roughness: 0.7, side: DoubleSide, vertexColors: true });
    this.bits = {
      pine: new Prop(s, [{ pieces: pine.trunk, material: bark }, { pieces: pine.leaves, material: foliage('pine'), tint: true }], 220),
      fir: new Prop(s, [{ pieces: snowy.trunk, material: bark }, { pieces: snowy.leaves, material: foliage('frost') }], 200),
      rock: new Prop(s, [{ pieces: [stone(1, 0.45, 4, 7, { at: [0, 0.3, 0], scale: [1.05, 0.75, 0.9], color: '#8c8c90' }), stone(0.5, 0.45, 9, 5, { at: [0.6, 0.12, 0.4], color: '#8c8c90' })], material: new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, roughness: 0.85, vertexColors: true }) }, { pieces: [stone(0.72, 0.25, 6, 5, { at: [-0.05, 0.86, -0.05], scale: [1, 0.24, 0.85] })], material: white() }], 60),
      log: new Prop(s, [
        { pieces: [cable([[-3.2, 0.36, 0], [-1, 0.4, 0.06], [1, 0.37, -0.05], [3.2, 0.42, 0]], 0.36), ...[-1.9, 0.4, 1.7].map((x, i) => cable([[x, 0.6, 0], [x + 0.2, 0.95, 0.12 * (i - 1)]], 0.06))], material: bark },
        { pieces: [-1, 1].map((k) => rod(0.33, 0.33, 0.05, { at: [k * 3.21, k < 0 ? 0.36 : 0.42, 0], turn: [0, 0, Math.PI / 2], color: '#c8a070' })), material: std('#ffffff', 0.9) },
        { pieces: [stone(1, 0.12, 3, 6, { at: [-1.1, 0.72, 0], scale: [1.6, 0.11, 0.3] }), stone(1, 0.12, 8, 6, { at: [1.7, 0.74, 0], scale: [1.2, 0.1, 0.28] })], material: white() },
      ], 12),
      snowman: new Prop(s, [
        { pieces: [stone(0.62, 0.1, 2, 6, { at: [0, 0.5, 0] }), stone(0.44, 0.1, 5, 6, { at: [0, 1.24, 0] }), stone(0.3, 0.1, 7, 6, { at: [0, 1.8, 0] })], material: white() },
        { pieces: [...[-1, 1].flatMap((k) => [cable([[k * 0.36, 1.32, 0], [k * 0.72, 1.55, 0.06], [k * 1, 1.52, 0.1]], 0.022, { color: '#4c3828' }), strut([k * 0.8, 1.55, 0.07], [k * 0.94, 1.74, 0.02], 0.012, '#4c3828'), stone(0.036, 0.4, 3, 2, { at: [k * 0.1, 1.87, 0.27], color: '#1c1c1e' })]), spike(0.045, 0.3, { at: [0, 1.79, 0.42], turn: [Math.PI / 2, 0, 0], color: '#c8702c' }), ...[1.1, 1.3].map((y) => stone(0.036, 0.4, 5, 2, { at: [0, y, 0.43], color: '#1c1c1e' })), ring(0.27, 0.06, { at: [0, 1.57, 0], turn: [Math.PI / 2, 0, 0], color: '#8c3428' })], material: std('#ffffff', 0.9) },
      ], 18),
      chunk: new Prop(s, [{ pieces: [stone(1, 0.95, 4, 8)], material: white() }], 90),
      ramp: new Prop(s, [
        { pieces: [kicker()], material: white() },
        // Tinte azul de verdad: así se marca un salto en las pistas.
        { shadow: false, pieces: [-1.85, 1.85].map((x) => cable([[x, 0.045, 1.8], [x, 0.14, 0.8], [x, 0.4, -0.3], [x, 0.76, -1.1], [x, 1.09, -1.86]], 0.035)).concat(cable([[-1.9, 1.09, -1.87], [1.9, 1.09, -1.87]], 0.045)), material: std('#2c6ca4', 0.8) },
        { pieces: [-2.3, 2.3].map((x) => rod(0.025, 0.025, 2.2, { at: [x, 0.9, -1.8] })), material: steel },
        { pieces: [-2.3, 2.3].map((x) => slab(0.02, 0.62, 0.5, 0.005, { at: [x, 1.65, -1.54], color: '#b3261d' })), material: cloth() },
      ], 8),
      flake: new Prop(s, [{ pieces: crystal(), material: new MeshPhysicalMaterial({ color: '#c0e4f4', roughness: 0.1, clearcoat: 1, metalness: 0.2, emissive: '#3c90b8', emissiveIntensity: 0.55, vertexColors: true }) }], 220),
      magnet: new Prop(s, [{ pieces: [ring(0.24, 0.085, { color: '#a8281c' }, Math.PI), ...[-1, 1].flatMap((k) => [rod(0.085, 0.085, 0.24, { at: [k * 0.24, -0.12, 0], color: '#a8281c' }), rod(0.087, 0.087, 0.12, { at: [k * 0.24, -0.3, 0], color: '#c8ccd0' })])], material: std('#ffffff', 0.35, 0.4) }], 6),
      rocket: new Prop(s, [{ pieces: [-1, 1].flatMap((k) => [rod(0.12, 0.12, 0.62, { at: [k * 0.15, 0.05, 0] }, 20), turned([[0.12, 0], [0.09, 0.12], [0, 0.18]], { at: [k * 0.15, 0.36, 0] }), turned([[0.12, -0.16], [0.07, 0]], { at: [k * 0.15, -0.26, 0] })]), material: std('#c4c8cc', 0.3, 0.8) }, { pieces: [slab(0.42, 0.1, 0.27, 0.02, { at: [0, 0.1, 0], color: '#c85c24' })], material: std('#ffffff', 0.5) }], 6),
      helmet: new Prop(s, [{ pieces: [turned([[0.33, -0.18], [0.37, -0.13], [0.38, 0.06], [0.34, 0.2], [0.22, 0.34], [0, 0.39]], { scale: [0.95, 1, 1.15], color: '#d09a24' }, 32), slab(0.52, 0.16, 0.14, 0.05, { at: [0, 0.02, 0.37], color: '#24303c' })], material: new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, side: DoubleSide, vertexColors: true }) }], 6),
      double: new Prop(s, [{ pieces: [rod(0.42, 0.42, 0.07, { turn: [Math.PI / 2, 0, 0] }, 40), ring(0.42, 0.035)], material: std('#c89a34', 0.25, 0.9) }, { pieces: [-1, 1].map((k) => piece(new PlaneGeometry(0.58, 0.58), { at: [0, 0, k * 0.038], turn: [0, k < 0 ? Math.PI : 0, 0] }, true)), material: new MeshStandardMaterial({ map: twice(), roughness: 0.3, metalness: 0.7 }) }], 6),
      halo: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.85, 0.022, { turn: [Math.PI / 2, 0, 0] })], material: glow('#ffffff', 1.1) }], 10),
      pole: new Prop(s, [{ tint: true, pieces: [rod(0.028, 0.032, 2, { at: [0, 0.95, 0] }), rod(0.028, 0.032, 1.9, { at: [0.78, 0.9, 0] })], material: std('#ffffff', 0.45) }], 60),
      flag: new Prop(s, [{ tint: true, pieces: [piece(new PlaneGeometry(0.76, 0.55, 10, 1), { at: [0.39, -0.32, 0] })], material: cloth() }], 60),
      house: new Prop(s, [
        { pieces: [slab(4.6, 4.2, 4.2, 0.05, { at: [0, -1.25, 0], color: '#8c8880' })], material: new MeshStandardMaterial({ map: cliff.map, normalMap: cliff.normalMap, roughness: 0.95, vertexColors: true }) },
        { pieces: [...Array.from({ length: 9 }, (_, i) => slab(4.55, 0.25, 4.1, 0.09, { at: [0, 0.98 + i * 0.25, 0] })), ...[-1, 1].flatMap((k) => [slab(3.45, 0.1, 5.6, 0.03, { at: [k * 1.3, 3.72, 0], turn: [0, 0, -k * 0.6] })]), slab(4.4, 0.09, 1, 0.02, { at: [0, 1.95, 2.45] }), slab(4.4, 0.08, 0.06, 0.02, { at: [0, 2.62, 2.92] }), ...Array.from({ length: 15 }, (_, i) => slab(0.05, 0.62, 0.04, 0.01, { at: [-2.1 + i * 0.3, 2.3, 2.92] })), turned([[0, 0], [2.24, 0], [0, 1.52]], { at: [0, 3.05, 1.95], scale: [1, 1, 0.02] }, 4)], material: bark },
        { pieces: [-1, 1].map((k) => slab(3.5, 0.3, 5.75, 0.13, { at: [k * 1.34, 3.93, 0], turn: [0, 0, -k * 0.6] })).concat(slab(0.7, 0.16, 0.7, 0.07, { at: [1.1, 4.95, -0.9] })), material: white() },
        { pieces: [slab(0.6, 1.5, 0.6, 0.03, { at: [1.1, 4.2, -0.9], color: '#8c8880' })], material: std('#ffffff', 0.95) },
        { shadow: false, pieces: [...[-1.5, 0, 1.5].map((x) => slab(0.72, 0.78, 0.06, 0.01, { at: [x, 1.45, 2.07] })), ...[-1.1, 1.1].map((x) => slab(0.7, 0.78, 0.06, 0.01, { at: [x, 2.62, 2.07] })), ...[-1, 1].flatMap((k) => [-1, 1].map((z) => slab(0.06, 0.7, 0.72, 0.01, { at: [k * 2.29, 1.7, z] })))], material: glow('#ffb868', 1.5) },
      ], 14),
      ice: new Prop(s, [{ pieces: [stone(1, 0.6, 3, 9, { at: [0, 1.3, 0], scale: [0.85, 1.9, 0.8] }), stone(0.7, 0.6, 8, 8, { at: [0.75, 0.7, 0.3], scale: [0.9, 1.4, 0.9] }), stone(0.55, 0.6, 5, 7, { at: [-0.75, 0.5, 0.2], scale: [1, 1.2, 1] })], material: frozen }], 60),
      pylon: new Prop(s, [{ pieces: [rod(0.16, 0.24, 8, { at: [0, 3.2, 0] }, 20), slab(3.6, 0.16, 0.22, 0.03, { at: [0, 7.15, 0] }), ...[-1, 1].flatMap((k) => [slab(0.09, 0.22, 1.7, 0.03, { at: [k * 1.6, 7, 0] }), ...[-0.6, -0.2, 0.2, 0.6].map((z) => rod(0.13, 0.13, 0.05, { at: [k * 1.6, 6.92, z], turn: [0, 0, Math.PI / 2], color: '#4c5054' }))]), ...Array.from({ length: 14 }, (_, i) => strut([-0.14, 1 + i * 0.4, 0.28], [0.14, 1 + i * 0.4, 0.28], 0.012))], material: steel }], 6),
      cable: new Prop(s, [{ shadow: false, pieces: [-1.6, 1.6].map((x) => block(0.035, 0.035, 1, { at: [x, 0, 0.5] })), material: std('#24282a', 0.6, 0.5) }], 8),
      chair: new Prop(s, [
        { pieces: [cable([[0, 0, 0], [0.14, -0.6, 0.12], [0.1, -1.5, 0.16], [0, -1.9, 0.2]], 0.032), strut([-0.95, -1.9, 0.2], [0.95, -1.9, 0.2], 0.026), ...[-0.95, 0.95].flatMap((x) => [strut([x, -1.9, 0.2], [x, -2.5, 0.2], 0.022), strut([x, -2.5, 0.2], [x, -2.5, -0.36], 0.022)]), strut([-0.85, -2.86, -0.5], [0.85, -2.86, -0.5], 0.022)], material: steel },
        { pieces: [-0.68, -0.23, 0.23, 0.68].flatMap((x) => [slab(0.42, 0.06, 0.46, 0.025, { at: [x, -2.48, -0.08] }), slab(0.42, 0.52, 0.06, 0.025, { at: [x, -2.2, 0.17] })]), material: std('#2c3034', 0.7) },
      ], 12),
      print: new Prop(s, [{ shadow: false, pieces: [block(0.085, 0.004, 1.05)], material: new MeshStandardMaterial({ color: '#8ca4bc', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false, vertexColors: true }) }], 240),
      tent: new Prop(s, [
        { pieces: [piece(new SphereGeometry(1.35, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), { scale: [1, 0.82, 1.15], color: '#c8641c' })], material: new MeshStandardMaterial({ roughness: 0.6, emissive: '#ff8c3c', emissiveIntensity: 0.35, side: DoubleSide, vertexColors: true }) },
        { pieces: [0.785, 2.356].map((a) => ring(1.36, 0.018, { turn: [0, a, 0], scale: [1, 0.83, 1] }, Math.PI)), material: steel },
        { pieces: [stone(1.6, 0.1, 4, 6, { scale: [1, 0.07, 1.15] })], material: white() },
      ], 10),
      orb: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(0.06)], material: glow('#ffffff', 3) }], 60),
    };
  }

  /** Coloca el mundo en `d`: todo se dibuja relativo a quien baja. Devuelve la altura de referencia. */
  shape(d: number, zone: number, mix: number, time: number) {
    const base = ground(d, 0);
    this.land.update(d - 16);
    this.land.mesh.position.set(0, -base, d);
    this.heaven.blend(SKIES[zone % 4]!, SKIES[(zone + 1) % 4]!, mix, this.sky);
    this.heaven.update(time);
    this.far.air.value.set(PEAKS[zone % 4]!).lerp(new Color(PEAKS[(zone + 1) % 4]!), mix);
    return base;
  }
  /** Otra persona bajando por la pista. */
  person(x: number, y: number, z: number, look: number, swing: number, slope: number, time: number) {
    const one = this.others[(look + this.busy) % this.others.length]!;
    if (this.busy >= this.others.length) return;
    this.busy += 1;
    one.group.visible = true;
    one.group.position.set(x, y, z);
    one.group.rotation.set(slope, swing * 0.5, 0, 'YXZ');
    one.pose({ lean: swing, air: 0, tuck: 0.3, trick: 0, kind: -1, time, fallen: 0 });
  }
  begin() {
    this.busy = 0;
    for (const one of this.others) one.group.visible = false;
    for (const prop of Object.values(this.bits)) prop.begin();
  }
  flush() { for (const prop of Object.values(this.bits)) prop.flush(); }
}
