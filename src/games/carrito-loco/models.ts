import { DoubleSide, Group, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { MeshBasicMaterial } from 'three';
import { clamp } from '@/game-kit/math';
import { bright, model } from '@/game-kit/three';
import type { Mood } from '@/game-kit/three';
import { blendMin, blendTone, block, cable, dome, egg, fbm, fitted, join, Mirror, noise, orb, piece, print, Prop, ring, rod, sculpt, slab, strut, studio, StudioWorld, surface, tinted, tone, tube, turned } from '@/game-kit/studio';
import type { Look, Piece, Surface, Tone, Triple } from '@/game-kit/studio';
import { FOOD, sheetLeaf, steel } from './goods';
import { cartColor } from './people';
import { bottle, crateBox, goods, heap, labels, LEVELS, tickets, tin } from './shelves';
import type { Zone } from './shelves';
import type { Good } from './shop';

const times = (c: Tone, k: number): Tone => [c[0] * k, c[1] * k, c[2] * k];
export const MOODS: readonly Mood[] = [
  { sky: '#a89c88', above: '#f4ece0', below: '#8c7c68', sun: '#fff0d8', ambient: 0.85, power: 2 },
  { sky: '#8ca0ac', above: '#e4f0f8', below: '#74848c', sun: '#e8f4ff', ambient: 0.9, power: 1.8 },
  { sky: '#a8988c', above: '#f4ece8', below: '#8c7870', sun: '#fff0e0', ambient: 0.85, power: 2 },
  { sky: '#a0a88c', above: '#f0f4e4', below: '#7c7c5c', sun: '#fff4d0', ambient: 0.8, power: 2.3 },
];
export const LOOK: Look = { exposure: 0.82, bloom: 0.2, threshold: 1, vignette: 0.36, grain: 0.03, contrast: 1.12, saturation: 0.98 };
export const SHOP = [
  { name: 'Frutería', floor: '#b8ac98', band: '#5c7434', shelf: '#e4ded0' },
  { name: 'Congelados', floor: '#a8b2b6', band: '#2c5c80', shelf: '#dce0e0' },
  { name: 'Juguetería', floor: '#b4a698', band: '#a83c2c', shelf: '#e4dcd0' },
  { name: 'Jardín', floor: '#a8a48e', band: '#3c6440', shelf: '#8c8c80' },
] as const;

/** Losa de vinilo jaspeada, con sus juntas y las rozaduras de los carros. */
const vinyl = () => surface('super-suelo', {
  size: 1024, depth: 0.8,
  height: (u, v) => { const [x, y] = [(u * 4) % 1, (v * 4) % 1]; return clamp(Math.min(x, 1 - x, y, 1 - y) * 90, 0, 1) * 0.7 + fbm(u * 30, v * 30, 2, { period: 30 }) * 0.1; },
  color: (u, v, h) => { const fleck = noise(u * 260, v * 260, 1, 260); const id = noise(Math.floor(u * 4) * 3.7, Math.floor(v * 4) * 2.3, 5); return times([1, 1, 1], (0.86 + (fleck > 0.7 ? -0.1 : fleck < 0.24 ? 0.06 : 0) + id * 0.07) * (0.62 + h * 0.5) - Math.max(0, fbm(u * 3, v * 9, 4, { period: 3 }) - 0.6) * 0.5); },
  rough: (u, v, h) => 0.2 + (1 - h) * 0.6 + Math.max(0, fbm(u * 5, v * 5, 4, { period: 5 }) - 0.45) * 0.7,
});
const cardboard = () => surface('super-carton', {
  size: 512, depth: 1.2, height: (u, v) => 0.5 + Math.sin(u * 402) * 0.12 + noise(u * 90, v * 90, 2, 90) * 0.3,
  color: (u, v, h) => times(tone('#b08c60'), 0.86 + h * 0.2 + (fbm(u * 3, v * 3, 3, { period: 3 }) - 0.5) * 0.2),
});
const plank = () => surface('super-tabla', {
  size: 512, depth: 2.4, height: (u, v) => fbm(u * 3, v * 40, 4, { period: 0 }) * 0.8 + noise(u * 10, v * 160, 2) * 0.2,
  color: (_, __, h) => blendTone(tone('#7c5c3c'), tone('#d0ac7c'), clamp(h * 1.5 - 0.2, 0, 1)),
});
const plush = () => surface('super-peluche', { size: 256, depth: 5, height: (u, v) => fbm(u * 40, v * 40, 3, { period: 40 }), color: (_, __, h) => times([1, 1, 1], 0.7 + h * 0.45) });
const textured = ({ map, normalMap, roughnessMap }: Surface, extra: object = {}) => new MeshPhysicalMaterial({ map, normalMap, roughnessMap, roughness: roughnessMap ? 1 : 0.85, vertexColors: true, ...extra });
const std = (color: string, roughness: number, metalness = 0, extra: object = {}) => new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, ...extra });
const printed = (map: ReturnType<typeof print>, extra: object = {}) => new MeshPhysicalMaterial({ map, roughness: 0.5, vertexColors: true, ...extra });
const HALF = Math.PI / 2;
/** Cara impresa: un rectángulo con la textura entera. */
const poster = (w: number, h: number, at: Triple, turn: Triple = [0, 0, 0]): Piece => { const g = block(w, h, 0.012); const [uv, spot] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) / w + 0.5, spot.getY(i) / h + 0.5); return piece(g, { at, turn }, true); };

/** Peluche sentado, con hocico, orejas y costuras. */
const teddy = () => sculpt('super-osito', (x, y, z) => {
  const s = Math.abs(x);
  let d = blendMin(egg([0, 0.3, 0], [0.25, 0.3, 0.22])(x, y, z), egg([0, 0.73, 0.02], [0.24, 0.22, 0.21])(x, y, z), 0.06);
  d = blendMin(d, egg([0, 0.68, 0.2], [0.11, 0.085, 0.1])(x, y, z), 0.03);
  d = blendMin(d, egg([0.19, 0.91, 0], [0.09, 0.09, 0.045])(s, y, z), 0.03);
  d = blendMin(d, tube([0.21, 0.47, 0.03], [0.32, 0.22, 0.16], 0.085, 0.08)(s, y, z), 0.03);
  d = blendMin(d, tube([0.16, 0.1, 0.08], [0.25, 0.1, 0.36], 0.11, 0.1)(s, y, z), 0.03);
  return Math.min(d, Math.hypot(s - 0.085, y - 0.77, z - 0.21) - 0.022, egg([0, 0.71, 0.3], [0.035, 0.024, 0.02])(x, y, z));
}, [-0.45, -0.04, -0.26], [0.45, 1.03, 0.5], 0.024);
/** Tejido de alambre del carro: varillas finas entre dos marcos que se abren hacia arriba. */
function wires(): Piece[] {
  const all: Piece[] = [];
  const wall = (t: number, k: number): Triple => [k * (0.55 + t * 0.12), 0.62 + t * 0.76, 0];
  const [front, rear] = [(t: number) => -1.42 - t * 0.16, () => -0.24];
  for (const k of [-1, 1]) {
    for (let i = 0; i <= 13; i++) { const f = i / 13; all.push(strut([wall(0, k)[0], 0.62, front(0) + (rear() - front(0)) * f], [wall(1, k)[0], 1.38, front(1) + (rear() - front(1)) * f], 0.0085)); }
    for (const t of [0.16, 0.34, 0.52, 0.7, 0.86]) all.push(strut([wall(t, k)[0], wall(t, k)[1], front(t)], [wall(t, k)[0], wall(t, k)[1], rear()], 0.0085));
  }
  for (const [z, open] of [[front, 1], [rear, 0]] as const) {
    for (let i = 0; i <= 11; i++) { const f = (i / 11) * 2 - 1; all.push(strut([f * 0.55, 0.62, z(0)], [f * 0.67, 1.38, z(1)], 0.0085)); }
    for (const t of [0.2, 0.44, 0.68, 0.88]) all.push(strut([-wall(t, 1)[0], wall(t, 1)[1], z(t)], [wall(t, 1)[0], wall(t, 1)[1], z(t)], open ? 0.0085 : 0.0075));
  }
  for (let i = 0; i <= 11; i++) all.push(strut([-0.55 + i * 0.1, 0.62, -1.42], [-0.55 + i * 0.1, 0.62, -0.24], 0.0085));
  for (let i = 0; i <= 6; i++) all.push(strut([-0.55, 0.62, -1.42 + i * 0.196], [0.55, 0.62, -1.42 + i * 0.196], 0.0085));
  return all;
}
/** El carro, con sus ruedas aparte para que giren. */
export class Cart {
  readonly group = new Group();
  private readonly casters: Group[] = [];
  private readonly wheels: Group[] = [];
  constructor(id: string) {
    const color = cartColor(id);
    const frame = [
      ...[[0.62, 0.55, -1.42, 0.016], [1.38, 0.67, -1.58, 0.022]].flatMap(([y, x, z, r]) => [strut([-x!, y!, z!], [x!, y!, z!], r!), strut([-x!, y!, -0.24], [x!, y!, -0.24], r!), ...[-1, 1].map((k) => strut([k * x!, y!, z!], [k * x!, y!, -0.24], r!))]),
      // Chasis: baja por detrás, recorre el suelo y vuelve a subir por delante.
      ...[-1, 1].map((k) => cable([[k * 0.6, 1.42, 0.02], [k * 0.6, 1.2, -0.16], [k * 0.58, 0.62, -0.2], [k * 0.56, 0.38, -0.14], [k * 0.55, 0.31, -0.3], [k * 0.46, 0.31, -1.3], [k * 0.45, 0.44, -1.4], [k * 0.46, 0.62, -1.4]], 0.024)),
      strut([-0.55, 0.33, -0.34], [0.55, 0.33, -0.34], 0.02), strut([-0.46, 0.31, -1.28], [0.46, 0.31, -1.28], 0.02), ...[-0.3, -0.1, 0.1, 0.3].map((x) => strut([x, 0.32, -0.34], [x * 0.9, 0.31, -1.28], 0.009)),
    ];
    this.group.add(model(join([...wires(), ...frame]), steel()));
    const plastic = [rod(0.036, 0.036, 1.16, { at: [0, 1.43, 0.06], turn: [0, 0, HALF] }), ...[-1, 1].flatMap((k) => [slab(0.075, 0.13, 0.17, 0.03, { at: [k * 0.605, 1.42, 0.03] }), slab(0.075, 0.1, 0.1, 0.025, { at: [k * 0.665, 1.38, -1.57] })]), slab(1.0, 0.2, 0.025, 0.01, { at: [0, 1.24, -0.215], turn: [0.1, 0, 0] })];
    this.group.add(model(join(plastic), new MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.3, vertexColors: true })));
    for (const [x, z] of [[-0.46, -1.24], [0.46, -1.24], [-0.53, -0.36], [0.53, -0.36]] as const) {
      const [fork, wheel] = [new Group(), new Group()];
      fork.position.set(x, 0.3, z);
      fork.add(model(join([-1, 1].map((k) => slab(0.012, 0.2, 0.06, 0.004, { at: [k * 0.04, -0.07, 0.03], turn: [-0.25, 0, 0] })).concat([rod(0.03, 0.03, 0.07, { at: [0, 0.03, 0] }, 12)])), steel()));
      wheel.position.set(0, -0.185, 0.05);
      wheel.add(model(join([turned([[0.075, -0.03], [0.108, -0.03], [0.115, -0.02], [0.115, 0.02], [0.108, 0.03], [0.075, 0.03]], { turn: [0, 0, HALF], color: '#28282a' }, 24), rod(0.076, 0.076, 0.05, { turn: [0, 0, HALF], color: '#90908c' }, 16), ...[0, 1, 2].map((i) => slab(0.054, 0.03, 0.13, 0.005, { turn: [i * 1.047, 0, 0], color: '#54544f' }))]), std('#ffffff', 0.6)));
      fork.add(wheel);
      this.group.add(fork);
      this.casters.push(fork);
      this.wheels.push(wheel);
    }
  }
  /** Las ruedas giran, y la delantera izquierda baila, como la de todos los carros. */
  roll(d: number, time: number, side: number, speed: number) {
    for (const wheel of this.wheels) wheel.rotation.x = -d / 0.115;
    this.casters.forEach((fork, i) => { fork.rotation.y = i < 2 ? -side * 0.7 + (i === 0 ? Math.sin(time * 27) * 0.32 * clamp(speed / 14, 0, 1) : 0) : 0; });
  }
}

const drink = (ctx: CanvasRenderingContext2D) => { ctx.fillStyle = '#1c4c8c'; ctx.fillRect(0, 0, 512, 256); ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.moveTo(0, 190); ctx.quadraticCurveTo(128, 120, 256, 180); ctx.quadraticCurveTo(384, 240, 512, 170); ctx.lineTo(512, 214); ctx.quadraticCurveTo(384, 270, 256, 214); ctx.quadraticCurveTo(128, 160, 0, 226); ctx.fill(); ctx.font = 'italic 800 104px Georgia, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('FIZZ', 130, 116); ctx.fillText('FIZZ', 386, 116); };
/** Lona de pared, con una foto grande de lo que se vende. */
const banner = (zone: number) => print(`super-lona-${zone}`, 1024, 384, (ctx) => {
  const { band, name } = SHOP[zone]!;
  ctx.fillStyle = band; ctx.fillRect(0, 0, 1024, 384);
  const wash = ctx.createLinearGradient(0, 0, 1024, 0); wash.addColorStop(0, 'rgb(0 0 0 / .35)'); wash.addColorStop(1, 'rgb(255 255 255 / .1)'); ctx.fillStyle = wash; ctx.fillRect(0, 0, 1024, 384);
  ctx.fillStyle = '#f4efe4'; ctx.font = "600 150px 'Barlow Condensed', sans-serif"; ctx.textBaseline = 'middle'; ctx.fillText(name, 60, 180);
  ctx.fillRect(64, 276, 220, 7);
}, "600 150px 'Barlow Condensed'");
/** Rótulo colgado del techo: número de pasillo y sección. */
const hanging = (zone: number) => print(`super-rotulo-${zone}`, 1024, 256, (ctx) => {
  const { band, name } = SHOP[zone]!;
  ctx.fillStyle = '#f0ece2'; ctx.fillRect(0, 0, 1024, 256);
  ctx.fillStyle = band; ctx.fillRect(0, 0, 256, 256); ctx.fillRect(0, 236, 1024, 20);
  ctx.fillStyle = '#f0ece2'; ctx.font = "700 200px 'Barlow Condensed', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(zone + 3), 128, 126);
  ctx.fillStyle = '#28241f'; ctx.textAlign = 'left'; ctx.font = "600 128px 'Barlow Condensed', sans-serif"; ctx.fillText(name, 300, 122);
}, "600 128px 'Barlow Condensed'");
const wetSign = () => print('super-mojado', 256, 384, (ctx) => {
  ctx.fillStyle = '#e8b81c'; ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = ctx.fillStyle = '#1c1a16'; ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(128, 34); ctx.lineTo(226, 206); ctx.lineTo(30, 206); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(142, 88, 11, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(134, 112); ctx.lineTo(120, 146); ctx.lineTo(148, 166); ctx.moveTo(120, 146); ctx.lineTo(94, 176); ctx.moveTo(130, 118); ctx.lineTo(104, 128); ctx.moveTo(132, 116); ctx.lineTo(160, 128); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(84, 190); ctx.lineTo(176, 190); ctx.stroke();
  for (const y of [252, 290, 328]) ctx.fillRect(y === 252 ? 40 : 62, y, y === 252 ? 176 : 132, y === 252 ? 20 : 11);
});
const ticket = () => print('super-cupon', 384, 256, (ctx) => {
  ctx.fillStyle = '#e8b830'; ctx.fillRect(0, 0, 384, 256); ctx.fillStyle = '#f4efe2'; ctx.fillRect(16, 16, 352, 224);
  ctx.setLineDash([12, 9]); ctx.lineWidth = 5; ctx.strokeStyle = '#3c342c'; ctx.strokeRect(26, 26, 332, 204); ctx.setLineDash([]);
  ctx.fillStyle = '#b02018'; ctx.fillRect(38, 38, 200, 180); ctx.fillStyle = '#f4efe2'; ctx.font = "700 118px 'Barlow Condensed', Helvetica, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('-20%', 138, 132, 186);
  ctx.fillStyle = '#28241f'; for (let i = 0; i < 17; i++) ctx.fillRect(258 + i * 5, 52, i % 3 === 0 ? 3.4 : 1.6, 110); ctx.fillRect(258, 180, 84, 7); ctx.fillRect(258, 196, 56, 7);
}, "700 118px 'Barlow Condensed'");
const seal = () => print('super-garantia', 256, 256, (ctx) => { ctx.fillStyle = '#2c6c44'; ctx.fillRect(0, 0, 256, 256); ctx.strokeStyle = '#f0ece0'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(128, 128, 104, 0, 7); ctx.stroke(); ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(78, 130); ctx.lineTo(114, 168); ctx.lineTo(182, 90); ctx.stroke(); });

type Layer = ConstructorParameters<typeof Prop>[1][number];
export class Market extends StudioWorld {
  override readonly mirror = new Mirror();
  readonly bits;
  readonly shelves: Prop[][];
  readonly banners: Prop[];
  readonly signs: Prop[];
  readonly food;
  readonly blocks;
  private readonly tubes: MeshBasicMaterial;
  constructor() {
    super({ mood: MOODS[0]!, near: 34, far: 84, sun: [-5, 21, 9], shadow: 15, detail: 2048 });
    this.look = LOOK;
    this.contact = { reach: 0.55, power: 0.75 };
    this.surroundings = studio(dome('#b8b4ac', '#a49c90', '#6c6458', 0.75), [-24, -8, 8, 24].map((x) => [[x, 24, 0], 3, 90, '#fff8ec', 5] as const));
    this.mirror.uniforms.wetness.value = 1;
    const s = this.scene;
    this.tubes = bright(1);
    this.tubes.color.set('#ffffff').multiplyScalar(1.5);
    const [carton, wood, fuzz, tile] = [cardboard(), plank(), plush(), vinyl()];
    // El suelo lleva su propia medida de losa: 80 centímetros.
    const [map, roughnessMap] = [tile.map!.clone(), tile.roughnessMap!.clone()];
    for (const texture of [map, roughnessMap]) { texture.repeat.set(1 / 3.25, 1 / 3.25); texture.needsUpdate = true; }
    const paint = (color: string) => std(color, 0.5, 0.1);
    const chrome = steel();
    // Estantería metálica: zócalo, baldas, trasera perforada y pies.
    const rack = (levels: readonly number[], color = '#ffffff'): Piece[] => [
      slab(1.36, 0.24, 5.9, 0.02, { at: [0, 0.12, 0], color: '#8c8880' }), slab(0.06, 4.05, 5.9, 0.01, { at: [0.1, 2.05, 0], color }),
      ...levels.flatMap((y) => [slab(0.82, 0.035, 5.86, 0.01, { at: [-0.32, y - 0.022, 0], color }), slab(0.02, 0.14, 5.86, 0.005, { at: [-0.715, y - 0.125, 0], turn: [0, 0, -0.2], color })]),
      ...[-2.95, 2.95].map((z) => slab(1.1, 4.1, 0.055, 0.01, { at: [-0.16, 2.06, z], color })), slab(1.0, 0.36, 5.96, 0.02, { at: [-0.24, 4.2, 0], color }),
    ];
    const paper = (zone: Zone, extra: object = {}) => new MeshPhysicalMaterial({ ...extra, map: labels(zone), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, vertexColors: true });
    const shelf = (zone: Zone, variant: number): Layer[] => [{ tint: true, pieces: rack(LEVELS), material: paint('#ffffff') }, { pieces: [...goods(zone, variant), ...tickets()], material: paper(zone) }];
    const fruit = () => new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35, vertexColors: true });
    // Mostrador de fruta: dos gradas de cajas inclinadas y conservas encima.
    const stall = (variant: number): Layer[] => {
      const spots = [0, 1].flatMap((row) => [-2.3, -0.77, 0.77, 2.3].map((z, i) => ({ at: [-0.42 + row * 0.62, 0.72 + row * 0.72, z] as Triple, kind: variant * 3 + row * 5 + i * 3, seed: row * 4 + i + variant })));
      const place = (g: Piece, at: Triple) => g.rotateZ(0.42).translate(...at);
      return [
        { pieces: [...spots.flatMap(({ at }) => crateBox(0.98, 0.26, 1.42, '#ffffff').map((g) => place(g, at))), ...[-3, -1.54, 0, 1.54, 3].flatMap((z) => [slab(0.09, 1.5, 0.09, 0.01, { at: [0.55, 0.75, z] }), slab(0.09, 0.7, 0.09, 0.01, { at: [-0.8, 0.34, z] }), slab(1.5, 0.08, 0.08, 0.01, { at: [-0.1, 0.42, z], turn: [0, 0, 0.42] })]), slab(0.04, 0.34, 6, 0.01, { at: [-0.95, 0.52, 0], turn: [0, 0, -0.1] })], material: textured(wood, { roughness: 0.8 }) },
        { pieces: spots.flatMap(({ at, kind, seed }) => heap(kind, seed).map((g) => place(g.rotateY(HALF).scale(1, 1, 1.24), at))), material: fruit() },
        { tint: true, pieces: [slab(0.06, 4.05, 5.9, 0.01, { at: [0.62, 2.05, 0] }), ...[2.5, 3.24].flatMap((y) => [slab(0.7, 0.035, 5.86, 0.01, { at: [0.26, y - 0.02, 0] })]), slab(0.86, 0.36, 5.96, 0.02, { at: [0.2, 4.2, 0] }), ...[-2.95, 2.95].map((z) => slab(0.8, 2, 0.055, 0.01, { at: [0.25, 3.1, z] }))], material: paint('#ffffff') },
        { pieces: [...goods(0, variant + 5, [2.5, 3.24], 0.14), ...tickets([2.5, 3.24]).map((g) => g.translate(0.6, 0.06, 0)), ...spots.map(({ at }) => tickets([0.2])[0]!.translate(0.72, -0.075, 2.34).scale(1, 1.6, 0.5).rotateZ(0.2).translate(at[0] - 0.52, at[1] + 0.02, at[2]))], material: paper(0) },
      ];
    };
    // Armario de congelados con puertas de cristal y luz dentro.
    const freezer = (variant: number): Layer[] => [
      { pieces: [slab(1.3, 0.44, 5.96, 0.03, { at: [0, 0.22, 0] }), slab(1.3, 0.62, 5.96, 0.03, { at: [0, 4.02, 0] }), ...[-3, -1.5, 0, 1.5, 3].map((z) => slab(0.09, 3.3, 0.1, 0.01, { at: [-0.62, 2.07, z * 0.985] })), ...[-2.95, 2.95].map((z) => slab(1.26, 3.4, 0.07, 0.01, { at: [0, 2.07, z] }))], material: std('#2c3034', 0.35, 0.5) },
      { pieces: [slab(0.05, 3.3, 5.8, 0.01, { at: [0.3, 2.07, 0] }), ...[0.5, 1.3, 2.05, 2.78].map((y) => slab(0.8, 0.025, 5.8, 0.005, { at: [-0.14, y - 0.02, 0] }))], material: std('#dce4e8', 0.5, 0, { emissive: '#a8c4d4', emissiveIntensity: 0.4 }) },
      { shadow: false, pieces: [-3, -1.5, 0, 1.5, 3].map((z) => slab(0.03, 3.1, 0.035, 0.01, { at: [-0.54, 2.07, z * 0.955] })), material: this.tubes },
      { pieces: [...goods(1, variant, [0.5, 1.3, 2.05, 2.78], -0.34), ...tickets([0.5, 1.3, 2.05, 2.78]).map((g) => g.translate(0.2, 0.06, 0))], material: paper(1, { emissive: '#e8f4ff', emissiveMap: labels(1), emissiveIntensity: 0.22 }) },
      { pieces: [-2.62, -1.16, 0.34, 1.8].map((z) => rod(0.022, 0.022, 1.1, { at: [-0.72, 1.95, z] }, 10)), material: chrome },
      { shadow: false, pieces: [-2.22, -0.74, 0.74, 2.22].map((z) => slab(0.02, 3.2, 1.36, 0.004, { at: [-0.65, 2.07, z] })), material: new MeshPhysicalMaterial({ color: '#c8dce4', roughness: 0.05, transparent: true, opacity: 0.13, clearcoat: 1, depthWrite: false, vertexColors: true }) },
    ];
    const zone = (make: (variant: number) => Layer[]) => [0, 1].map((variant) => new Prop(s, make(variant), 16));
    this.shelves = [[...zone(stall), new Prop(s, shelf(0, 0), 16)], [...zone(freezer), new Prop(s, shelf(1, 3), 12)], [0, 1, 2].map((v) => new Prop(s, shelf(2, v), 14)), [0, 1, 2].map((v) => new Prop(s, shelf(3, v), 14))];
    this.banners = [0, 1, 2, 3].map((z) => new Prop(s, [{ shadow: false, pieces: [poster(8, 3, [0, 0, 0])], material: printed(banner(z), { roughness: 0.8 }) }], 8));
    this.signs = [0, 1, 2, 3].map((z) => new Prop(s, [{ pieces: [poster(5.2, 1.3, [0, 0, 0.05])], material: printed(hanging(z)) }, { pieces: [slab(5.32, 1.42, 0.07, 0.02), ...[-2.2, 2.2].map((x) => rod(0.012, 0.012, 4, { at: [x, 2.7, 0] }, 6))], material: std('#54524c', 0.4, 0.6) }], 4));
    this.food = Object.fromEntries((Object.keys(FOOD) as Good[]).map((id) => [id, new Prop(s, FOOD[id](), 26)])) as Record<Good, Prop>;

    const spilled = () => sculpt('super-charco', (x, y, z) => { const a = Math.atan2(x, z); const r = Math.hypot(x / 1.05, z / 0.82); return Math.max((r - 0.86 - Math.sin(a * 3 + 1) * 0.09 - Math.sin(a * 5) * 0.06) * 0.8, Math.abs(y) - 0.014 * Math.min(1, Math.max(0, 1.05 - r) * 6)); }, [-1.2, -0.04, -1], [1.2, 0.04, 1], 0.035);
    const boxes = (parts: readonly (readonly [number, number, number, number, number, number, number])[]): Piece[] => parts.map(([w, h, d, x, y, z, ry]) => slab(w, h, d, 0.015, { at: [x, y, z], turn: [0, ry, 0] }));
    const tape = (parts: readonly (readonly [number, number, number, number, number, number, number])[]): Piece[] => parts.flatMap(([w, h, d, x, y, z, ry]) => [slab(0.1, h + 0.012, d + 0.012, 0.004).rotateY(ry).translate(x, y, z)].concat(slab(w * 0.34, h * 0.3, 0.01, 0.002).translate(-w * 0.24, -h * 0.14, d / 2 + 0.006).rotateY(ry).translate(x, y, z)));
    const load = [[0.86, 0.72, 0.98, -0.46, 0.55, 0, 0.02], [0.84, 0.72, 0.98, 0.45, 0.55, 0.01, -0.03], [0.86, 0.6, 0.96, -0.42, 1.22, -0.01, -0.05], [0.8, 0.5, 0.9, 0.44, 1.17, 0.02, 0.1], [0.92, 0.48, 0.84, 0.03, 1.72, 0, 0.24]] as const;
    this.blocks = {
      spill: new Prop(s, [
        { shadow: false, pieces: [piece(spilled().clone(), { at: [0, 0.022, 0] })], material: new MeshPhysicalMaterial({ color: '#dce4e4', roughness: 0.03, transparent: true, opacity: 0.55, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7, vertexColors: true }) },
        { pieces: bottle(6, 0.17, 0.74, [0, 0, 0], '#c4d8dc', '#2c5c80').map((g) => g.rotateZ(HALF).rotateY(0.6).translate(0.22, 0.19, -0.28)), material: paper(0) },
        { pieces: [turned([[0, 0], [0.06, 0], [0.06, 0.04], [0, 0.04]], { at: [-0.72, 0.03, 0.36], color: '#2c5c80' }, 14)], material: paint('#ffffff') },
      ], 16),
      crate: new Prop(s, [
        { pieces: [...crateBox(1.72, 0.62, 1.04, '#ffffff')], material: paint('#2c6440') },
        { pieces: heap(0, 3).concat(heap(0, 8).map((g) => g.translate(0.03, 0, 0.02))).map((g, i) => g.scale(1.5, 1.35, 1.12).translate(0, i < 34 ? 0.12 : 0.25, 0.02)), material: fruit() },
      ], 16),
      sign: new Prop(s, [
        { pieces: [slab(0.66, 1.02, 0.035, 0.012, { at: [0, 0.49, 0.19], turn: [-0.32, 0, 0] }), slab(0.66, 1.02, 0.035, 0.012, { at: [0, 0.49, -0.19], turn: [0.32, 0, 0] }), slab(0.22, 0.07, 0.09, 0.02, { at: [0, 1.0, 0] })], material: std('#dca818', 0.42) },
        { pieces: [poster(0.6, 0.9, [0, 0.49, 0.212], [-0.32, 0, 0])], material: printed(wetSign(), { roughness: 0.42 }) },
      ], 16),
      cans: new Prop(s, [
        { pieces: [0, 1, 2, 3].flatMap((r) => Array.from({ length: 4 - r }, (_, i) => tin((r + i) % 2 ? 0 : 3, 0.262, 0.56, [0, 0, 0], HALF + (i - r) * 0.13).map((g) => g.rotateY(HALF).translate((i - (3 - r) / 2) * 0.54, 0.03 + r * 0.575, 0)))).flat(), material: paper(0) },
        { pieces: [0, 1, 2].map((r) => slab(2.1 - r * 0.53, 0.014, 0.52, 0.002, { at: [0, 0.6 + r * 0.575, 0], color: '#c8b48c' })).concat(slab(2.24, 0.03, 0.62, 0.004, { at: [0, 0.016, 0], color: '#a83428' })), material: paint('#ffffff') },
      ], 16),
      pallet: new Prop(s, [
        { pieces: [...[-0.52, -0.26, 0, 0.26, 0.52].map((z) => slab(1.94, 0.03, 0.15, 0.004, { at: [0, 0.175, z] })), ...[-0.85, 0, 0.85].flatMap((x) => [-0.5, 0, 0.5].map((z) => slab(0.18, 0.12, 0.15, 0.004, { at: [x, 0.1, z] }))), ...[-0.5, 0, 0.5].map((z) => slab(1.94, 0.025, 0.12, 0.004, { at: [0, 0.03, z] }))], material: textured(wood, { roughness: 0.9 }) },
        { pieces: boxes(load), material: textured(carton) }, { pieces: tape(load), material: std('#cdbb92', 0.28) },
      ], 16),
    };
    const pot = (r: number, h: number): Piece => turned([[0, 0.02], [r * 0.72, 0.02], [r * 0.94, h * 0.8], [r * 1.06, h * 0.8], [r * 1.06, h], [r * 0.94, h], [r * 0.9, h * 0.86], [0, h * 0.86]], {}, 24);
    const lamp = [slab(0.2, 0.09, 4.6, 0.02), ...[-1.8, 1.8].map((z) => rod(0.008, 0.008, 3, { at: [0, 1.5, z] }, 5))];
    this.bits = {
      floor: new Prop(s, [{ tint: true, pieces: [block(13, 0.3, 3)], material: this.mirror.polish(new MeshPhysicalMaterial({ map, roughnessMap, roughness: 1, vertexColors: true }), 0.42) }], 40),
      // Tiras de color entre pasillos.
      inlay: new Prop(s, [{ tint: true, shadow: false, pieces: [block(1, 0.004, 1)], material: std('#ffffff', 0.35) }], 90),
      lamp: new Prop(s, [{ shadow: false, pieces: lamp, material: std('#c8c4bc', 0.5) }, { shadow: false, pieces: [slab(0.15, 0.03, 4.5, 0.01, { at: [0, -0.05, 0] })], material: this.tubes }], 40),
      ceiling: new Prop(s, [{ shadow: false, pieces: [block(60, 0.2, 6), ...[-20, -14, -8, 8, 14, 20].map((x) => block(0.5, 0.34, 6, { at: [x, -0.24, 0] }))], material: std('#4c4a46', 0.95) }, { shadow: false, pieces: [...[-1, 1].flatMap((k) => [strut([-26, -1.1, k * 0.35], [26, -1.1, k * 0.35], 0.05), strut([-26, -0.3, k * 0.35], [26, -0.3, k * 0.35], 0.05)]), ...Array.from({ length: 34 }, (_, i) => strut([-26 + i * 1.53, i % 2 ? -0.3 : -1.1, 0], [-24.47 + i * 1.53, i % 2 ? -1.1 : -0.3, 0], 0.03)), rod(0.55, 0.55, 6, { at: [5.4, -1.2, 0], turn: [HALF, 0, 0] }, 20), rod(0.09, 0.09, 6, { at: [-4.6, -1.35, 0], turn: [HALF, 0, 0], color: '#a02c24' }, 10)], material: std('#8c8c88', 0.5, 0.5) }], 18),
      wall: new Prop(s, [{ tint: true, shadow: false, pieces: [block(0.3, 11, 6)], material: std('#ffffff', 0.95) }], 36),
      top: new Prop(s, [{ pieces: [slab(1, 1, 1, 0.02)], material: fitted(textured(carton), 0.7) }], 60),
      coupon: new Prop(s, [{ pieces: [poster(0.68, 0.45, [0, 0, 0])], material: printed(ticket(), { emissive: '#ffffff', emissiveMap: ticket(), emissiveIntensity: 0.3 }) }], 90),
      ring: new Prop(s, [{ tint: true, shadow: false, pieces: [ring(0.86, 0.022, { turn: [HALF, 0, 0] })], material: bright(0.95) }], 20),
      magnet: new Prop(s, [
        { pieces: [turned([[0.24, -0.11], [0.46, -0.11], [0.46, 0.11], [0.24, 0.11], [0.24, -0.11]], { turn: [HALF, 0, 0] }, 36)].map((g) => { const spot = g.getAttribute('position'); for (let i = 0; i < spot.count; i++) if (spot.getY(i) > 0) { const [x, y] = [spot.getX(i), spot.getY(i)]; const r = Math.hypot(x, y); spot.setXY(i, Math.sign(x || 1) * r, y * 0.7); } g.computeVertexNormals(); return g; }), material: new MeshPhysicalMaterial({ color: '#a81c18', roughness: 0.32, clearcoat: 0.6, side: DoubleSide, vertexColors: true }) },
        { pieces: [-1, 1].map((k) => slab(0.23, 0.2, 0.23, 0.015, { at: [k * 0.35, 0.36, 0] })), material: chrome },
      ], 5),
      soda: new Prop(s, [
        { pieces: [turned([[0, -0.46], [0.2, -0.46], [0.24, -0.42], [0.22, -0.2], [0.245, 0], [0.245, 0.14], [0.1, 0.38], [0.085, 0.5], [0, 0.5]])], material: new MeshPhysicalMaterial({ color: '#4c2014', roughness: 0.08, clearcoat: 1, vertexColors: true }) },
        { pieces: [piece(turned([[0.25, -0.19], [0.252, 0.13]], {}, 36), {}, true)].map((g) => { const [uv, spot] = [g.getAttribute('uv'), g.getAttribute('position')]; for (let i = 0; i < uv.count; i += 3) { const a = [0, 1, 2].map((k) => Math.atan2(spot.getX(i + k), spot.getZ(i + k)) / (Math.PI * 2) + 0.5); const top = Math.max(...a); for (let k = 0; k < 3; k++) uv.setXY(i + k, (top - a[k]! > 0.5 ? a[k]! + 1 : a[k]!), (spot.getY(i + k) + 0.19) / 0.32); } return g; }), material: printed(print('super-refresco', 512, 256, drink), { side: DoubleSide }) },
        { pieces: [rod(0.1, 0.1, 0.09, { at: [0, 0.53, 0] }, 20)], material: std('#c8c4b8', 0.4) },
      ], 5),
      shield: new Prop(s, [{ pieces: [rod(0.5, 0.5, 0.07, { turn: [HALF, 0, 0] }, 40), ...Array.from({ length: 20 }, (_, i) => rod(0.07, 0.07, 0.07, { at: [Math.cos(i * 0.314) * 0.49, Math.sin(i * 0.314) * 0.49, 0], turn: [HALF, 0, 0] }, 12)), ...[-1, 1].map((k) => slab(0.22, 0.6, 0.03, 0.005, { at: [k * 0.17, -0.55, -0.03], turn: [0, 0, k * 0.24], color: '#a8b0a0' }))], material: std('#2c6c44', 0.5) }, { pieces: [poster(0.68, 0.68, [0, 0, 0.042])], material: printed(seal()) }], 5),
      // Burlete de espuma: lo que se ve cuando el carro va protegido.
      bumper: new Prop(s, [{ pieces: [...[0.86, 1.18].flatMap((y) => [-1, 1].map((k) => rod(0.085, 0.085, 1.4, { at: [k * 0.74, y, -0.92], turn: [HALF, 0, 0] }, 16))), ...[0.86, 1.18].map((y) => rod(0.085, 0.085, 1.56, { at: [0, y, -1.68], turn: [0, 0, HALF] }, 16))], material: std('#2c7450', 0.85) }], 1),
      cane: new Prop(s, [{ pieces: [rod(0.018, 0.014, 1, { at: [0, 0.5, 0] }, 10), cable([[0, 0.99, 0], [0, 1.03, 0.01], [0, 1.045, 0.05], [0, 1.03, 0.1], [0, 0.985, 0.11]], 0.019)], material: std('#54301c', 0.4) }], 4),
      bear: new Prop(s, [{ tint: true, pieces: [piece(tinted(teddy(), () => [1, 1, 1]).clone())], material: textured(fuzz, { sheen: 0.5, roughness: 0.95 }) }, { pieces: [-1, 1].map((k) => orb(0.026, { at: [k * 0.085, 0.77, 0.212] }, 10)).concat(orb(0.036, { at: [0, 0.71, 0.302], scale: [1, 0.7, 0.6] }, 10)), material: std('#141210', 0.15) }], 20),
      ball: new Prop(s, [{ tint: true, pieces: [orb(0.3, {}, 24)], material: new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.5, vertexColors: true }) }, { pieces: [0, 1, 2].map((i) => ring(0.302, 0.006, { turn: [0, i * 1.047, 0], color: '#28282c' })), material: paint('#ffffff') }], 40),
      cage: new Prop(s, [{ pieces: [...Array.from({ length: 11 }, (_, i) => [-1, 1].flatMap((k) => [strut([-0.6 + i * 0.12, 0.1, k * 0.6], [-0.6 + i * 0.12, 1.02, k * 0.6], 0.008), strut([k * 0.6, 0.1, -0.6 + i * 0.12], [k * 0.6, 1.02, -0.6 + i * 0.12], 0.008)])).flat(), ...[0.1, 0.42, 0.74, 1.02].flatMap((y) => [-1, 1].flatMap((k) => [strut([-0.6, y, k * 0.6], [0.6, y, k * 0.6], 0.012), strut([k * 0.6, y, -0.6], [k * 0.6, y, 0.6], 0.012)]))], material: chrome }], 6),
      plant: new Prop(s, [{ pieces: [pot(0.36, 0.52)], material: std('#a4583a', 0.85) }, { pieces: [rod(0.32, 0.32, 0.02, { at: [0, 0.44, 0] })], material: std('#2c2018', 1) }, { tint: true, pieces: Array.from({ length: 26 }, (_, i) => { const lift = i / 26; return sheetLeaf(0.62 + noise(i, 1, 2) * 0.4, 0.085, '#ffffff', 0.9).rotateX(0.95 - lift * 0.8).translate(0, 0.44, 0.03).rotateY(i * 2.4); }), material: std('#ffffff', 0.6, 0, { side: DoubleSide }) }], 30),
      bloom: new Prop(s, [{ tint: true, pieces: Array.from({ length: 9 }, (_, i) => { const a = i * 2.4; const r = 0.1 + (i % 3) * 0.12; return Array.from({ length: 6 }, (__, k) => orb(0.05, { at: [Math.cos(a) * r + Math.cos(k * 1.047) * 0.05, 1.08 + noise(i, 4, 2) * 0.26, Math.sin(a) * r + Math.sin(k * 1.047) * 0.05], scale: [1, 0.4, 1] }, 8)); }).flat(), material: std('#ffffff', 0.7) }], 30),
    };
    this.mirror.hidden.push(...this.bits.floor.meshes);
  }
  private get all(): Prop[] { return [...Object.values(this.bits), ...Object.values(this.food), ...Object.values(this.blocks), ...this.shelves.flat(), ...this.banners, ...this.signs]; }
  begin() { for (const b of this.all) b.begin(); }
  flush() { for (const b of this.all) b.flush(); }
}
