import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, OctahedronGeometry } from 'three';
import { clamp } from '@/game-kit/math';
import { bright } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendTone, block, cable, cut, dome, egg, fbm, fitted, melt, noise, orb, Person, piece, Prop, ring, rod, sculpt, slab, Spring, stone, studio, StudioWorld, surface, tone, tube, turned, waver } from '@/game-kit/studio';
import type { Look, Print, Surface, Tone, Triple, Wear } from '@/game-kit/studio';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
/** Cereza, arándano, limón, menta, mora y naranja. */
export const GUM = ['#b01820', '#1c64a8', '#e4b020', '#2c8038', '#6c3484', '#dc6014'] as const;
export const MOODS: readonly Mood[] = [
  { sky: '#54483c', above: '#e4e0d4', below: '#6c5040', sun: '#ffe8c8', ambient: 0.8, power: 2.5 },
  { sky: '#44504c', above: '#dce4e0', below: '#50584c', sun: '#f0f0e0', ambient: 0.85, power: 2.4 },
  { sky: '#60503c', above: '#ecdcb8', below: '#74583c', sun: '#ffd8a0', ambient: 0.8, power: 2.6 },
  { sky: '#2c3444', above: '#a4b4cc', below: '#4c4448', sun: '#ffdcb0', ambient: 0.75, power: 2.2 },
];
const look = (exposure: number, extra: Partial<Look> = {}): Look => ({ exposure, bloom: 0.14, threshold: 1.05, vignette: 0.42, grain: 0.03, contrast: 1.06, saturation: 1, ...extra });
export const LOOKS: readonly Look[] = [look(1.14), look(1.14), look(1.14), look(1.24, { bloom: 0.2 })];
export const PLANTS = [
  { name: 'Planta Cereza', brick: '#c08468', tile: '#7c2c28', glass: '#e8d8b8', light: 1 },
  { name: 'Planta Menta', brick: '#c0c0ac', tile: '#2c5448', glass: '#d0e0e0', light: 1 },
  { name: 'Planta Limón', brick: '#c8a474', tile: '#a47c34', glass: '#f8c880', light: 1 },
  { name: 'Planta Mora', brick: '#8c8488', tile: '#3c3854', glass: '#38465a', light: 0.5 },
] as const;

/** Ladrillo visto con su junta. */
const bricks = () => surface('chicles-ladrillo', {
  size: 1024, depth: 5,
  height: (u, v) => { const row = Math.floor(v * 16); const x = (u * 6 + (row % 2) * 0.5) % 1; const y = (v * 16) % 1; return clamp(Math.min(Math.min(x, 1 - x) * 14, Math.min(y, 1 - y) * 6), 0, 0.8) + fbm(u * 50, v * 50, 3, { period: 50 }) * 0.2; },
  color: (u, v, h) => { const id = noise(Math.floor(u * 6 + (Math.floor(v * 16) % 2) * 0.5) % 6, Math.floor(v * 16), 6); return times(blendTone(tone('#8c8480'), blendTone(tone('#b8a8a0'), tone('#fff8f0'), id), clamp(h * 2.4 - 0.6, 0, 1)), 0.8 + (fbm(u * 3, v * 3, 4, { period: 3 }) - 0.5) * 0.6); },
});
/** Azulejo de taller, con alguna pieza de otro lote. */
const ceramic = () => surface('chicles-azulejo', {
  size: 1024, depth: 3,
  height: (u, v) => { const [x, y] = [(u * 8) % 1, (v * 8) % 1]; return clamp(Math.min(x, 1 - x, y, 1 - y) * 16, 0, 1); },
  color: (u, v, h) => times([1, 1, 1], (0.45 + h * 0.4) * (0.86 + noise(Math.floor(u * 8), Math.floor(v * 8), 9) * 0.22) + (fbm(u * 3, v * 3, 4, { period: 3 }) - 0.5) * 0.16),
  rough: (_, __, h) => 0.9 - h * 0.72,
});
/** Esmalte sobre hierro: piel de naranja y roces. */
const enamel = () => surface('chicles-esmalte', {
  size: 512, depth: 0.7, height: (u, v) => fbm(u * 14, v * 14, 3, { period: 14 }),
  color: (u, v) => times([1, 1, 1], 0.94 + (fbm(u * 4, v * 4, 4, { period: 4 }) - 0.5) * 0.12),
  rough: (u, v) => 0.24 + fbm(u * 8, v * 8, 4, { period: 8 }) * 0.3,
});
/** Cáscara de azúcar: casi lisa, con algún poro. */
const shell = () => surface('chicles-cascara', {
  size: 512, depth: 1.1, height: (u, v) => fbm(u * 9, v * 6, 3, { period: 3 }) * 0.8 - Math.max(0, noise(u * 90, v * 60, 3, 90) - 0.84) * 1.8,
  color: (u, v) => times([1, 1, 1], 0.94 + (fbm(u * 6, v * 4, 4, { period: 2 }) - 0.5) * 0.2),
  rough: (u, v) => 0.26 + fbm(u * 12, v * 9, 3, { period: 3 }) * 0.32,
});
const textured = ({ map, normalMap, roughnessMap }: Surface, extra: object = {}) => new MeshPhysicalMaterial({ map, normalMap, roughnessMap, roughness: 1, vertexColors: true, ...extra });
const std = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });

/** La gominola deja pasar la luz: se enciende por los bordes, donde es más fina. */
function jelly() {
  const material = new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.25, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float thin = 1. - abs(dot(normal, normalize(vViewPosition)));
      totalEmissiveRadiance += diffuseColor.rgb * (.45 + .6 * thin * thin);`);
  };
  material.customProgramCacheKey = () => 'gominola';
  return material;
}
/** Vidrio: de frente casi no se ve; en los bordes, sí. */
function clear(color: string, edge: number) {
  const material = new MeshPhysicalMaterial({ color, roughness: 0.04, transparent: true, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `float rim = 1. - abs(dot(normal, normalize(vViewPosition)));
      diffuseColor.a = .03 + ${edge.toFixed(2)} * rim * rim * rim + min(.6, max(0., dot(outgoingLight, vec3(.333)) - .75));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `vidrio-${edge}`;
  return material;
}
/** Osito de molde: orejas, hocico, barriga y las cuatro patas pegadas al cuerpo. */
const bear = () => {
  const [body, head] = [egg([0, -0.12, 0], [0.165, 0.2, 0.12]), egg([0, 0.14, 0.015], [0.142, 0.13, 0.115])];
  const parts = melt(0.05, body, head, egg([0, 0.105, 0.105], [0.062, 0.048, 0.05]));
  const ear = melt(0.02, egg([0.112, 0.245, 0], [0.056, 0.056, 0.042]));
  const arm = tube([0.13, 0, 0.05], [0.075, -0.06, 0.13], 0.052, 0.046);
  const leg = tube([0.105, -0.26, 0.04], [0.09, -0.27, 0.15], 0.07, 0.062);
  return sculpt('osito', (x, y, z) => {
    const s = Math.abs(x);
    let d = Math.min(parts(x, y, z), 9);
    for (const [part, soft] of [[ear, 0.03], [arm, 0.025], [leg, 0.03]] as const) { const p = part(s, y, z); const h = Math.max(soft - Math.abs(d - p), 0) / soft; d = Math.min(d, p) - h * h * soft * 0.25; }
    const eye = egg([0.05, 0.165, 0.128], [0.015, 0.018, 0.02])(s, y, z);
    const nose = egg([0, 0.122, 0.158], [0.022, 0.015, 0.014])(x, y, z);
    const dimple = egg([0.112, 0.25, 0.045], [0.026, 0.026, 0.02])(s, y, z);
    return Math.min(Math.max(d, -eye, -dimple), nose);
  }, [-0.24, -0.38, -0.16], [0.24, 0.33, 0.24], 0.011);
};
const gearTeeth = (r: number, n: number) => {
  const points: [number, number][] = [];
  for (let i = 0; i < n; i++) for (const [k, at] of [[0.9, 0.02], [1.08, 0.2], [1.08, 0.42], [0.9, 0.6]] as const) { const a = ((i + at) / n) * Math.PI * 2; points.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); }
  return cut(points, 0.3, 0.02);
};
const gear = (r: number, n: number) => [
  gearTeeth(r, n), ring(r * 0.72, 0.05, { at: [0, 0, 0.15] }), rod(r * 0.26, r * 0.26, 0.5, { turn: [Math.PI / 2, 0, 0] }), rod(r * 0.1, r * 0.1, 0.6, { turn: [Math.PI / 2, 0, 0], color: '#5c5c5c' }),
  ...Array.from({ length: 5 }, (_, i) => rod(r * 0.13, r * 0.13, 0.34, { at: [Math.cos(i * 1.2566) * r * 0.5, Math.sin(i * 1.2566) * r * 0.5, 0], turn: [Math.PI / 2, 0, 0], color: '#2c2824' })),
];

type Pen = CanvasRenderingContext2D;
const fill = (ctx: Pen, color: string) => { ctx.fillStyle = color; ctx.fillRect(-1, 0, 2, 2); };
const area = (ctx: Pen, color: string, points: readonly (readonly [number, number])[]) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
const line = (ctx: Pen, color: string, width: number, points: readonly (readonly [number, number])[]) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
const dot = (ctx: Pen, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
/** Peto con tirantes sobre camisa. */
const bib = (shirt: string, cloth: string, button = '#b89454', stripes = ''): Print => (ctx, back) => {
  fill(ctx, shirt);
  if (stripes) for (let x = -0.6; x < 0.6; x += 0.05) line(ctx, stripes, 0.016, [[x, 0.7], [x, 1.5]]);
  if (!back) line(ctx, 'rgb(0 0 0 / .35)', 0.004, [[0, 1.2], [0, 1.46]]);
  area(ctx, cloth, [[-0.3, 0.7], [0.3, 0.7], [0.3, 1], [back ? 0.1 : 0.115, back ? 1.08 : 1.26], [back ? -0.1 : -0.115, back ? 1.08 : 1.26], [-0.3, 1]]);
  for (const k of [-1, 1]) { line(ctx, cloth, 0.04, [[k * 0.095, 1.06], [k * 0.115, 1.5]]); if (!back) dot(ctx, button, k * 0.095, 1.235, 0.013); }
  if (!back) { line(ctx, 'rgb(0 0 0 / .4)', 0.004, [[-0.06, 1.18], [0.06, 1.18], [0.06, 1.08], [-0.06, 1.08], [-0.06, 1.18]]); line(ctx, '#d8d4c8', 0.007, [[0.03, 1.13], [0.03, 1.2]]); }
};
/** Bata cruzada o chaleco, con solapas. */
const smock = (base: string, dark: string, inside: string, button: string, arms = base): Print => (ctx, back) => {
  fill(ctx, arms);
  area(ctx, base, [[-0.2, 0.7], [0.2, 0.7], [0.21, 1.2], [0.17, 1.5], [-0.17, 1.5], [-0.21, 1.2]]);
  if (back) { line(ctx, dark, 0.03, [[-0.13, 1.02], [0.13, 1.02]]); return; }
  area(ctx, inside, [[-0.055, 1.5], [0.055, 1.5], [0, 1.2]]);
  for (const k of [-1, 1]) { area(ctx, dark, [[k * 0.05, 1.49], [k * 0.11, 1.42], [k * 0.09, 1.31], [k * 0.004, 1.18]]); line(ctx, 'rgb(0 0 0 / .4)', 0.004, [[k * 0.06, 0.96], [k * 0.15, 0.96]]); }
  line(ctx, 'rgb(0 0 0 / .45)', 0.004, [[0.015, 0.7], [0.015, 1.19]]);
  for (const y of [0.84, 0.95, 1.06, 1.15]) dot(ctx, button, -0.01, y, 0.011);
};
const plain = (color: string): Print => (ctx) => { fill(ctx, color); for (const k of [-1, 1]) line(ctx, 'rgb(0 0 0 / .4)', 0.004, [[k * 0.055, 0.8], [k * 0.125, 0.1]]); };
const base = { gloves: '#54443a', boots: '#241c18' };
const CREW: Record<string, Wear> = {
  goma: { ...base, id: 'chicles-goma', jacket: bib('#c4b8a0', '#284460'), trousers: plain('#284460'), skin: '#c08c6c', hair: '#4c2c1c', tail: true, head: 'cap', cap: '#8c2420', trim: '#5c1814', buff: '#8c2420' },
  menta: { ...base, id: 'chicles-menta', jacket: smock('#d0d0c8', '#b0b4b0', '#2c5c50', '#6c7470'), trousers: plain('#2c4c44'), skin: '#8c5c40', hair: '#14100e', bun: true, head: 'bare', cap: '#000', trim: '#000', buff: '#2c5c50', gloves: '#8cb0a4' },
  oso: { ...base, id: 'chicles-oso', jacket: bib('#54504c', '#8c5024', '#a08448'), trousers: plain('#4c3420'), skin: '#c08868', hair: '#7c3c1c', beard: '#8c4824', head: 'band', cap: '#5c3018', trim: '#3c2010', buff: '#54504c', bulk: 1.14 },
  payaso: { ...base, id: 'chicles-payaso', jacket: bib('#d0c8b8', '#243c5c', '#b4b8b8', '#8c2c28'), trousers: plain('#243c5c'), skin: '#cca080', hair: '#28201c', beard: '#28201c', head: 'cap', cap: '#d0c8b8', trim: '#243c5c', buff: '#8c2c28' },
  robot: { ...base, id: 'chicles-robot', jacket: smock('#6c7478', '#50585c', '#a8a8a0', '#30383c'), trousers: plain('#50585c'), skin: '#6c442c', hair: '#14100e', head: 'beanie', cap: '#c07c24', trim: '#94601c', buff: '#50585c', gloves: '#2c3034' },
  hada: { ...base, id: 'chicles-hada', jacket: bib('#e0d8cc', '#94525c', '#d8d0c0'), trousers: plain('#5c3c40'), skin: '#d0a084', hair: '#b88848', bun: true, head: 'band', cap: '#e0d8cc', trim: '#94525c', buff: '#e0d8cc', gloves: '#d0c4b4' },
  mago: { ...base, id: 'chicles-mago', jacket: smock('#201c24', '#141218', '#5c3c70', '#8c7ca0'), trousers: plain('#1c1a20'), skin: '#a87854', hair: '#8c8884', beard: '#a09c98', head: 'bare', cap: '#000', trim: '#000', buff: '#5c3c70' },
  magnate: { ...base, id: 'chicles-magnate', jacket: smock('#54182c', '#3c1020', '#d8d0c0', '#c8a04c', '#d8d0c0'), trousers: plain('#28242c'), skin: '#c49474', hair: '#c8c4bc', beard: '#d0ccc4', head: 'cap', cap: '#54182c', trim: '#3c1020', buff: '#c8a04c', bulk: 1.12 },
};

const BENCH: Triple = [0.02, 0.98, -0.36];
/** Quien maneja la máquina: gira la palanca, acusa cada disparo y celebra o se lamenta. */
export class Operator {
  readonly person: Person;
  private readonly twist = new Spring(7, 0.6);
  private readonly crouch = new Spring(8, 0.45);
  private readonly nod = new Spring(6, 0.6);
  private readonly cheer = new Spring(9, 0.5);
  private readonly dread = new Spring(7, 0.7);
  constructor(id: string) { this.person = new Person(CREW[id] ?? CREW.goma!); }
  /** `aim` es el ángulo del cañón; `kick`, el golpe del último disparo. Devuelve dónde agarra la palanca. */
  pose(time: number, dt: number, aim: number, kick: number, joy: number, fear: number): Triple {
    const happy = this.cheer.to(joy > 0 ? 1 : 0, dt);
    const worry = this.dread.to(joy > 0 ? 0 : fear > 0 ? 1 : 0, dt);
    const turn = this.twist.to(aim, dt);
    const dip = this.crouch.to(kick * 0.09 + happy * 0.05 * Math.max(0, Math.sin(time * 7.5)) + worry * 0.05, dt);
    const nod = this.nod.to(-0.34 + worry * 0.5 - happy * 0.1 + kick * 0.2 + waver(time * 0.3, 2) * 0.12, dt);
    const breath = Math.sin(time * 1.5) * 0.004;
    const shift = waver(time * 0.22, 7);
    const lever: Triple = [BENCH[0] + turn * 0.2, BENCH[1] - Math.abs(turn) * 0.03, BENCH[2] + kick * 0.05];
    const mix = (a: Triple, b: Triple, t: number): Triple => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    // Con una mano lleva la palanca; con la otra se apoya, levanta el puño o se la lleva a la cabeza.
    const rest: Triple = [0.27 + shift * 0.02, 0.93 + breath, -0.2];
    const free = mix(mix(rest, [0.3, 1.66 + Math.sin(time * 7.5) * 0.07, -0.18], clamp(happy, 0, 1.1)), [0.11, 1.62, -0.06], clamp(worry, 0, 1));
    this.person.pose({
      hip: [shift * 0.025 - turn * 0.02, 0.9 - dip + breath, 0.02], lean: [0.12 + kick * 0.12 - happy * 0.1 + worry * 0.08, -turn * 0.18, shift * 0.03],
      hands: [lever, free], feet: [[-0.12, 0.036, -0.08], [0.13, 0.036, 0.1]], look: [nod, turn * 0.35 + waver(time * 0.25, 4) * 0.12 * (1 - worry)], elbows: [0.6, 0.6 + happy * 0.3 + worry * 0.5],
    }, [[1, 0, 0], [1, 0.2, -0.2]], 0.05);
    return lever;
  }
}

export class Plant extends StudioWorld {
  readonly bits;
  /** Cristales de las ventanas: cada nave tiene su hora del día. */
  private readonly panes = bright(1);
  constructor() {
    super({ mood: MOODS[0]!, near: 50, far: 130, sun: [-9, 11, 17], shadow: 13, detail: 2048 });
    this.look = LOOKS[0]!;
    this.surroundings = studio(dome('#6c6860', '#90887c', '#302820', 0.7), [[[-24, 18, 26], 12, 26, '#fff0d8', 6], [[26, 22, 20], 9, 22, '#dce8f0', 3], [[0, 40, 6], 44, 5, '#ffffff', 2.4], [[0, -20, 30], 40, 6, '#c89868', 0.8]]);
    const s = this.scene;
    const [brick, tile, paint, sugar] = [bricks(), ceramic(), enamel(), shell()];
    const steel = () => std('#a4a8a8', 0.34, 0.92);
    const brass = () => std('#b88c44', 0.3, 0.95);
    const iron = () => std('#2c2c2c', 0.6, 0.5);
    const lacquer = (color: string) => textured(paint, { color, clearcoat: 0.8, clearcoatRoughness: 0.16 });
    const box = [block(1, 1, 1)];
    const [cherry, half] = ['#8c1418', Math.PI / 2];
    const crystal = Array.from({ length: 17 }, (_, i) => { const y = 1 - ((i + 0.5) / 17) * 2; const a = i * 2.4; const r = Math.sqrt(1 - y * y); const n = 0.15 + ((i * 7) % 5) * 0.016; return piece(new OctahedronGeometry(n), { at: [Math.cos(a) * r * 0.29, y * 0.29, Math.sin(a) * r * 0.29], turn: [i * 1.3, i * 2.1, i], scale: [1, 1.35, 1], color: ['#ffffff', '#d8d0c8', '#ece4dc'][i % 3]! }); });
    this.bits = {
      gum: new Prop(s, [{ tint: true, pieces: [orb(0.485, {}, 32)].map((g) => piece(g, {}, true)), material: textured(sugar, { clearcoat: 1, clearcoatRoughness: 0.09 }) }], 240),
      // Cápsula con el oso dentro: media bola de color y tapa transparente.
      cup: new Prop(s, [{ tint: true, pieces: [turned([[0, -0.47], [0.16, -0.445], [0.31, -0.36], [0.42, -0.23], [0.47, -0.08], [0.475, 0], [0.455, 0], [0.44, -0.08], [0.39, -0.21], [0.29, -0.33], [0.15, -0.41], [0, -0.44]], {}, 36), ring(0.468, 0.02, { turn: [half, 0, 0] })], material: new MeshPhysicalMaterial({ color: '#c4c4c4', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, side: DoubleSide, vertexColors: true }) }], 70),
      lid: new Prop(s, [{ shadow: false, pieces: [turned([[0.462, 0], [0.45, 0.13], [0.38, 0.28], [0.25, 0.4], [0.12, 0.45], [0, 0.465]], {}, 36)], material: clear('#ffffff', 0.8) }], 70),
      bear: new Prop(s, [{ tint: true, pieces: [piece(bear().clone())], material: jelly() }], 70),
      stone: new Prop(s, [{ pieces: [stone(0.36, 0.2, 3, 3), ...crystal], material: new MeshPhysicalMaterial({ color: '#78706c', roughness: 0.12, metalness: 0.15, clearcoat: 1, vertexColors: true }) }], 40),
      bomb: new Prop(s, [
        { pieces: [orb(0.45, {}, 32)], material: new MeshPhysicalMaterial({ color: '#141014', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2, vertexColors: true }) },
        { pieces: [rod(0.13, 0.15, 0.12, { at: [0, 0.46, 0] }), ring(0.455, 0.022, { turn: [half, 0, 0] })], material: brass() },
        { pieces: [cable([[0, 0.5, 0], [0.02, 0.6, 0.02], [0.12, 0.68, 0.03], [0.19, 0.66, 0.05]], 0.025)], material: std('#b8a888', 0.95) },
        { shadow: false, pieces: [orb(0.045, { at: [0.2, 0.66, 0.05], color: '#ffc070' }, 10)], material: bright(1) },
      ], 5),
      dot: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(0.055, 0.055, 0.02, { turn: [half, 0, 0] }, 14)], material: bright(0.9) }], 60),
      // Armario de la máquina
      enamel: new Prop(s, [{ tint: true, pieces: [slab(1, 1, 1, 0.02)], material: fitted(lacquer('#ffffff'), 0.35) }], 40),
      rail: new Prop(s, [{ pieces: box, material: brass() }], 20),
      column: new Prop(s, [
        { pieces: [slab(0.78, 13.7, 1.5, 0.14), ...[-0.2, 0, 0.2].map((x) => slab(0.09, 12.3, 0.1, 0.04, { at: [x, 0.1, 0.76] }))], material: lacquer(cherry) },
        { pieces: [-6.55, 6.5].flatMap((y) => [slab(0.92, 0.2, 1.64, 0.05, { at: [0, y, 0] })]), material: brass() },
      ], 2),
      rivet: new Prop(s, [{ pieces: [orb(0.075, { scale: [1, 1, 0.55] }, 14)], material: brass() }], 40),
      dome: new Prop(s, [
        { pieces: [turned([[0, 1.5], [0.7, 1.46], [1.2, 1.3], [1.5, 1.05], [2.4, 0.95], [3.4, 0.7], [4.3, 0.36], [4.85, 0], [5.1, -0.2], [5.1, -0.62], [0, -0.62]], { scale: [1.04, 1, 0.42] }, 64)], material: lacquer(cherry) },
        { pieces: [turned([[5.14, -0.3], [5.2, -0.3], [5.2, -0.5], [5.14, -0.5]], { scale: [1.04, 1, 0.42] }, 64), turned([[0, 2.1], [0.16, 2.06], [0.24, 1.92], [0.16, 1.76], [0.3, 1.68], [0.42, 1.56], [0.5, 1.44], [0, 1.44]])], material: brass() },
      ]),
      base: new Prop(s, [
        { pieces: [slab(11.5, 2.3, 2.3, 0.16), slab(12, 0.4, 2.7, 0.12, { at: [0, -1.15, 0] })], material: lacquer(cherry) },
        { pieces: [slab(11.7, 0.16, 2.46, 0.05, { at: [0, 1.08, 0] }), slab(3.5, 1, 0.1, 0.05, { at: [0, -0.22, 1.14] })], material: brass() },
        { pieces: [slab(3.24, 0.78, 0.1, 0.03, { at: [0, -0.22, 1.17] })], material: std('#1c1614', 0.5) },
        // Mecanismo de la moneda y trampilla de salida.
        { pieces: [rod(0.58, 0.62, 0.12, { at: [-3.9, -0.1, 1.18], turn: [half, 0, 0] }, 40), slab(0.18, 0.84, 0.16, 0.06, { at: [-3.9, -0.1, 1.32], turn: [0, 0, 0.6] }), rod(0.16, 0.16, 0.22, { at: [-3.9, -0.1, 1.28], turn: [half, 0, 0] }), slab(1.7, 1.2, 0.1, 0.05, { at: [3.9, -0.16, 1.16] }), rod(0.05, 0.05, 1.4, { at: [3.9, 0.36, 1.24], turn: [0, 0, half] })], material: steel() },
        { pieces: [slab(0.05, 0.3, 0.05, 0.005, { at: [-3.9, 0.66, 1.17] }), slab(1.4, 0.8, 0.06, 0.03, { at: [3.9, -0.12, 1.21], color: '#c0c0c0' })], material: std('#3c3c3c', 0.3, 0.8) },
      ]),
      barrel: new Prop(s, [
        { pieces: [turned([[0.52, 0.3], [0.6, 0.3], [0.62, 1.1], [0.58, 1.42], [0.5, 1.42], [0.5, 0.4]], {}, 40)], material: steel() },
        { pieces: [turned([[0.6, 1.3], [0.72, 1.32], [0.74, 1.46], [0.68, 1.52], [0.53, 1.52], [0.5, 1.4]], {}, 40), ...[0.42, 0.7].map((y) => ring(0.625, 0.035, { at: [0, y, 0], turn: [half, 0, 0] }))], material: brass() },
        { pieces: [turned([[0, 0.36], [0.5, 0.34], [0.78, 0.18], [0.86, -0.1], [0.8, -0.42], [0.5, -0.76], [0, -0.86]], {}, 44)], material: lacquer(cherry) },
        { pieces: [rod(0.3, 0.3, 0.2, { at: [0, -0.1, 0.8], turn: [half, 0, 0] }, 28), ...Array.from({ length: 6 }, (_, i) => rod(0.04, 0.04, 0.24, { at: [Math.cos(i * 1.047) * 0.2, -0.1 + Math.sin(i * 1.047) * 0.2, 0.8], turn: [half, 0, 0], color: '#6c6c6c' }, 8))], material: steel() },
      ]),
      lever: new Prop(s, [{ pieces: [rod(0.045, 0.05, 1, { at: [0, 0.5, 0] }, 14), orb(0.13, {}, 16)], material: steel() }, { pieces: [orb(0.12, { at: [0, 1.02, 0] }, 20)], material: new MeshPhysicalMaterial({ color: '#141210', roughness: 0.25, clearcoat: 1, vertexColors: true }) }]),
      tray: new Prop(s, [{ pieces: [turned([[0, -0.72], [0.3, -0.7], [0.12, -0.6], [0.1, -0.5], [0.4, -0.42], [0.58, -0.24], [0.6, -0.2], [0.55, -0.2], [0.38, -0.36], [0, -0.44]], {}, 36)], material: brass() }]),
      bezel: new Prop(s, [{ pieces: [turned([[0.19, 0], [0.24, 0], [0.24, 0.06], [0.17, 0.09], [0.17, 0]], { turn: [half, 0, 0] })], material: brass() }], 14),
      light: new Prop(s, [{ tint: true, shadow: false, pieces: [orb(0.165, { scale: [1, 1, 0.6] }, 18)], material: bright(1) }], 14),
      // La nave
      brick: new Prop(s, [{ tint: true, pieces: box, material: fitted(textured(brick), 0.22) }], 30),
      tile: new Prop(s, [{ tint: true, pieces: box, material: fitted(textured(tile, { clearcoat: 0.4 }), 0.2) }], 6),
      pane: new Prop(s, [{ tint: true, shadow: false, pieces: [block(4.4, 9.6, 0.05)], material: this.panes }], 10),
      window: new Prop(s, [
        { pieces: [...[-1, 1].map((k) => slab(0.2, 10, 0.3, 0.03, { at: [k * 2.25, 0, 0.1] })), ...[-1, 1].map((k) => slab(4.7, 0.2, 0.3, 0.03, { at: [0, k * 4.9, 0.1] })), ...[-1.1, 0, 1.1].map((x) => slab(0.09, 9.8, 0.14, 0.02, { at: [x, 0, 0.1] })), ...[-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((y) => slab(4.5, y === 0 ? 0.16 : 0.08, 0.14, 0.02, { at: [0, y, 0.1] }))], material: iron() },
        { pieces: [slab(5.2, 0.3, 0.8, 0.05, { at: [0, -5.2, 0.3] })], material: std('#a49c90', 0.9) },
      ], 10),
      pipe: new Prop(s, [{ pieces: [rod(0.3, 0.3, 1, {}, 24)], material: std('#a4603c', 0.36, 0.9) }], 20),
      flange: new Prop(s, [{ pieces: [rod(0.44, 0.44, 0.12, { at: [0, 0.07, 0] }, 28), rod(0.44, 0.44, 0.12, { at: [0, -0.07, 0] }, 28), ...Array.from({ length: 8 }, (_, i) => rod(0.04, 0.04, 0.36, { at: [Math.cos(i * 0.785) * 0.37, 0, Math.sin(i * 0.785) * 0.37] }, 6))], material: std('#5c5450', 0.45, 0.85) }], 24),
      gear: new Prop(s, [{ pieces: gear(1.5, 22), material: std('#8c8478', 0.42, 0.85) }], 4),
      cog: new Prop(s, [{ pieces: gear(0.9, 13), material: std('#b08c4c', 0.36, 0.9) }], 4),
      glass: new Prop(s, [{ shadow: false, pieces: [rod(0.64, 0.64, 1, {}, 32)], material: clear('#dce8e8', 0.6) }], 2),
      collar: new Prop(s, [{ pieces: [turned([[0.64, -0.2], [0.82, -0.2], [0.82, 0.2], [0.64, 0.2]], {}, 36)], material: brass() }], 10),
      // Olla de cobre con su agitador
      kettle: new Prop(s, [
        { pieces: [turned([[0, -1.7], [0.9, -1.6], [1.6, -1.1], [1.95, -0.3], [2, 0.5], [2.14, 0.56], [2.14, 0.7], [1.94, 0.7], [1.9, 0], [1.4, -0.9], [0, -1.3]], {}, 48)], material: std('#b4683c', 0.26, 0.95) },
        { pieces: [...[0, 1, 2].map((i) => rod(0.1, 0.1, 2.4, { at: [Math.cos(i * 2.09 + 0.5) * 1.5, -2.3, Math.sin(i * 2.09 + 0.5) * 1.5] }, 12)), slab(5, 0.28, 0.4, 0.05, { at: [0, 2.5, 0] }), ...[-1, 1].map((k) => slab(0.26, 6.2, 0.36, 0.05, { at: [k * 2.4, -0.55, 0] })), slab(1, 0.8, 0.9, 0.1, { at: [0, 2.9, 0] })], material: std('#3c4444', 0.5, 0.6) },
      ], 2),
      paddle: new Prop(s, [{ pieces: [rod(0.07, 0.07, 2.6, { at: [0, 1.3, 0] }, 12), slab(2.6, 0.5, 0.08, 0.03, { at: [0, 0.1, 0] })], material: steel() }], 2),
      syrup: new Prop(s, [{ tint: true, shadow: false, pieces: [rod(1.88, 1.88, 0.05, {}, 40)], material: new MeshPhysicalMaterial({ roughness: 0.14, clearcoat: 1, vertexColors: true }) }], 2),
      belt: new Prop(s, [{ pieces: [slab(1.1, 0.16, 2, 0.03)], material: std('#28241f', 0.8) }, { pieces: [rod(0.12, 0.12, 2.2, { at: [0, -0.2, 0], turn: [half, 0, 0] }, 14)], material: steel() }], 60),
      pack: new Prop(s, [
        { pieces: [rod(0.62, 0.62, 1.1, { at: [0, 0.6, 0] }, 40)], material: std('#c8bca0', 0.4, 0.3) }, { tint: true, pieces: [rod(0.632, 0.632, 0.62, { at: [0, 0.6, 0] }, 40)], material: std('#ffffff', 0.4) },
        { pieces: [rod(0.66, 0.66, 0.14, { at: [0, 1.18, 0] }, 40), rod(0.65, 0.65, 0.06, { at: [0, 0.06, 0] }, 40)], material: steel() },
      ], 14),
      floor: new Prop(s, [{ pieces: [block(90, 1, 40)], material: std('#4c4640', 0.55) }]),
      lamp: new Prop(s, [{ pieces: [turned([[0.12, 0.7], [0.2, 0.6], [0.3, 0.4], [0.95, 0], [1, -0.06], [0.94, -0.06], [0.28, 0.34], [0, 0.4]], {}, 36), rod(0.03, 0.03, 9, { at: [0, 5.1, 0] }, 8)], material: std('#2c3c38', 0.4, 0.3) }, { shadow: false, pieces: [orb(0.2, { at: [0, 0.1, 0], color: '#ffe4b0' }, 14)], material: bright(1) }], 4),
    };
  }
  begin() { for (const b of Object.values(this.bits)) b.begin(); }
  flush() { for (const b of Object.values(this.bits)) b.flush(); }
}
