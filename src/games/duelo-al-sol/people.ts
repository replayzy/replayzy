import { DoubleSide, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3 } from 'three';
import type { Object3D } from 'three';
import { clamp } from '@/game-kit/math';
import { Drag, egg, join, melt, noise, orb, Person, piece, pulse, rod, sculpt, smooth, Spring, stone, tube, turned, waver } from '@/game-kit/studio';
import type { Piece, Print, Triple, Wear } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
type Line = readonly (readonly [number, number])[];
const fill = (ctx: Pen, color: string) => { ctx.fillStyle = color; ctx.fillRect(-1, 0, 2, 2); };
const area = (ctx: Pen, color: string, points: Line) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
const line = (ctx: Pen, color: string, width: number, points: Line) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
const dot = (ctx: Pen, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const SEAM = 'rgb(0 0 0 / .42)';
const belt = (ctx: Pen, back: boolean, below: string) => {
  ctx.fillStyle = below;
  ctx.fillRect(-0.32, 0.7, 0.64, 0.22);
  area(ctx, '#3c2416', [[-0.3, 0.915], [0.3, 0.915], [0.3, 0.965], [-0.3, 0.965]]);
  for (let x = -0.18; x < 0.2; x += 0.024) if (back || Math.abs(x) > 0.05) dot(ctx, '#a88848', x, 0.94, 0.0055);
  if (!back) { area(ctx, '#b8924c', [[-0.034, 0.912], [0.034, 0.912], [0.034, 0.968], [-0.034, 0.968]]); area(ctx, '#3c2416', [[-0.022, 0.924], [0.022, 0.924], [0.022, 0.956], [-0.022, 0.956]]); }
};
/** Camisa, chaleco abierto y cinto. */
const vest = (shirt: string, cloth: string, { stripes = '', badge = false, chain = false, checks = '' } = {}): Print => (ctx, back) => {
  fill(ctx, shirt);
  if (stripes) for (let x = -0.6; x < 0.6; x += 0.034) line(ctx, stripes, 0.007, [[x, 0.7], [x, 1.5]]);
  if (checks) { for (let x = -0.6; x < 0.6; x += 0.06) line(ctx, checks, 0.022, [[x, 0.7], [x, 1.5]]); for (let y = 0.7; y < 1.5; y += 0.06) line(ctx, checks, 0.022, [[-0.6, y], [0.6, y]]); }
  if (back) area(ctx, cloth, [[-0.17, 0.84], [0.17, 0.84], [0.185, 1.2], [0.15, 1.46], [-0.15, 1.46], [-0.185, 1.2]]);
  else {
    line(ctx, SEAM, 0.003, [[0, 0.8], [0, 1.45]]);
    for (const y of [1.02, 1.12, 1.22, 1.32]) dot(ctx, '#d8d0bc', 0, y, 0.0075);
    for (const k of [-1, 1]) {
      area(ctx, cloth, [[k * 0.045, 0.84], [k * 0.2, 0.86], [k * 0.2, 1.2], [k * 0.155, 1.47], [k * 0.095, 1.46], [k * 0.05, 1.22]]);
      line(ctx, 'rgb(0 0 0 / .45)', 0.005, [[k * 0.045, 0.84], [k * 0.05, 1.22], [k * 0.095, 1.46]]);
      line(ctx, SEAM, 0.006, [[k * 0.09, 1.08], [k * 0.15, 1.085]]);
      for (const y of [0.99, 1.08, 1.17]) dot(ctx, '#a88848', k * 0.06, y, 0.008);
    }
    if (chain) { ctx.strokeStyle = '#d0a850'; ctx.lineWidth = 0.007; ctx.beginPath(); ctx.moveTo(0.055, 1.08); ctx.quadraticCurveTo(0.09, 1.0, 0.125, 1.08); ctx.stroke(); }
    if (badge) { ctx.fillStyle = '#c8a050'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.014 : 0.034; ctx.lineTo(-0.105 + Math.sin(i * 0.628) * r, 1.24 + Math.cos(i * 0.628) * r); } ctx.fill(); }
  }
  belt(ctx, back, cloth);
};
/** Guardapolvo largo con solapas. */
const duster = (base: string, dark: string, shirt: string): Print => (ctx, back) => {
  fill(ctx, base);
  if (back) { line(ctx, SEAM, 0.004, [[0, 0.76], [0, 1.2]]); area(ctx, dark, [[-0.2, 1.24], [0.2, 1.24], [0.2, 1.255], [-0.2, 1.255]]); return; }
  area(ctx, shirt, [[-0.05, 0.78], [0.05, 0.78], [0.075, 1.47], [-0.075, 1.47]]);
  line(ctx, SEAM, 0.003, [[0, 0.8], [0, 1.45]]);
  area(ctx, '#3c2416', [[-0.06, 0.915], [0.06, 0.915], [0.06, 0.965], [-0.06, 0.965]]);
  area(ctx, '#b8924c', [[-0.03, 0.912], [0.03, 0.912], [0.03, 0.968], [-0.03, 0.968]]);
  for (const k of [-1, 1]) { area(ctx, dark, [[k * 0.055, 1.2], [k * 0.145, 1.34], [k * 0.12, 1.47], [k * 0.065, 1.47]]); line(ctx, 'rgb(0 0 0 / .5)', 0.006, [[k * 0.05, 0.76], [k * 0.056, 1.2]]); line(ctx, SEAM, 0.005, [[k * 0.09, 0.98], [k * 0.16, 1.0]]); }
};
/** Poncho de lana a franjas. */
const poncho = (base: string, bands: readonly string[]): Print => (ctx, back) => {
  fill(ctx, base);
  bands.forEach((color, i) => { const y = 0.84 + i * 0.085; area(ctx, color, [[-0.7, y], [0.7, y], [0.7, y + 0.035], [-0.7, y + 0.035]]); });
  for (let x = -0.6; x < 0.6; x += 0.045) area(ctx, bands[0]!, [[x, 1.31], [x + 0.022, 1.345], [x + 0.045, 1.31], [x + 0.022, 1.275]]);
  if (!back) line(ctx, 'rgb(0 0 0 / .4)', 0.007, [[0, 1.3], [0, 1.47]]);
};
/** Casaca blanca de obrador, cruzada y con botones. */
const baker = (base: string, dark: string, button: string, apron: string): Print => (ctx, back) => {
  fill(ctx, base);
  area(ctx, apron, [[-0.3, 0.7], [0.3, 0.7], [0.3, 0.96], [-0.3, 0.96]]);
  line(ctx, dark, 0.018, [[-0.3, 0.965], [0.3, 0.965]]);
  if (back) { line(ctx, dark, 0.014, [[0, 0.96], [0.05, 0.86]]); return; }
  line(ctx, SEAM, 0.004, [[0.075, 0.97], [0.085, 1.4], [0.02, 1.47]]);
  for (const y of [1.04, 1.14, 1.24, 1.34]) for (const k of [-1, 1]) dot(ctx, button, k * 0.055, y, 0.012);
};
const jeans = (base: string, chaps = ''): Print => (ctx) => {
  fill(ctx, base);
  for (const k of [-1, 1]) {
    if (chaps) { area(ctx, chaps, [[k * 0.05, 0.84], [k * 0.3, 0.9], [k * 0.3, 0.06], [k * 0.12, 0.06]]); for (let y = 0.16; y < 0.8; y += 0.1) dot(ctx, '#a88848', k * (0.2 - y * 0.04), y, 0.008); }
    line(ctx, SEAM, 0.004, [[k * 0.055, 0.8], [k * 0.125, 0.1]]);
  }
};
const base = { boots: '#4c2c1a', wellies: true, gloves: '#8c6040', trousers: jeans('#38404c') } as const;
type Cut = { wide: number; tall: number; curl: number; color: string; band: string; pinch?: number };
type Hat = Cut | 'toque' | 'lamp' | 'none';
interface Part { wear: Wear; hat: Hat; left?: boolean; nerve?: number; yawn?: boolean }
const bare = { head: 'bare', cap: '#000', trim: '#000' } as const;
const felt = (color: string, band: string, wide = 0.2, tall = 0.15, curl = 0.05): Cut => ({ wide, tall, curl, color, band });

/** Los diez del pueblo. La Zurda lanza con la izquierda; a Bruno se le escapa un bostezo. */
export const OUTLAWS: readonly Part[] = [
  { wear: { ...base, ...bare, id: 'duelo-paco', jacket: vest('#b8a888', '#5c4028'), trousers: jeans('#54483c'), skin: '#c88c70', hair: '#6c4428', buff: '#8c2c24', bulk: 1.12 }, hat: felt('#6c4830', '#2c1c14', 0.18, 0.13, 0.03) },
  { wear: { ...base, ...bare, id: 'duelo-zurda', jacket: vest('#7c3038', '#1c1a20', { chain: true }), trousers: jeans('#242428'), skin: '#a87450', hair: '#14100e', tail: true, buff: '#1c1a20', gloves: '#28201c' }, hat: felt('#201c1e', '#8c7848'), left: true, nerve: 1.3 },
  { wear: { ...base, ...bare, id: 'duelo-bigotes', jacket: vest('#d0c8b8', '#54382c', { stripes: '#8c3428', chain: true }), trousers: jeans('#4c4038'), skin: '#c08c70', hair: '#4c3020', beard: '#5c3824', buff: '#2c4454', bulk: 1.15 }, hat: felt('#a88454', '#4c3020', 0.2, 0.16) },
  { wear: { ...base, ...bare, id: 'duelo-cactus', jacket: poncho('#54603c', ['#c0a868', '#8c4028', '#2c3824']), trousers: jeans('#5c5040'), skin: '#8c5c40', hair: '#a09c94', beard: '#b0aca4', buff: '#c0a868' }, hat: { ...felt('#b89c6c', '#54603c', 0.26, 0.14, 0.02) } },
  { wear: { ...base, ...bare, id: 'duelo-merengue', jacket: baker('#dcd4c4', '#a03830', '#a03830', '#e4dccc'), trousers: jeans('#4c4448'), skin: '#cc9878', hair: '#3c2820', beard: '#3c2820', buff: '#a03830', bulk: 1.3, gloves: '#c89878' }, hat: 'toque', nerve: 0.7 },
  { wear: { ...base, ...bare, id: 'duelo-rita', jacket: vest('#c0843c', '#6c4428'), trousers: jeans('#3c4c60', '#7c5434'), skin: '#d0a084', hair: '#a0481c', tail: true, buff: '#2c5c54' }, hat: felt('#c8b48c', '#6c4428', 0.19, 0.14, 0.07), nerve: 2.2 },
  { wear: { ...base, ...bare, id: 'duelo-bruno', jacket: vest('#8c3428', '#4c4434', { checks: 'rgb(20 16 14 / .5)' }), trousers: jeans('#484c40'), skin: '#b88464', hair: '#38281c', beard: '#38281c', buff: '#4c4434', bulk: 1.22 }, hat: felt('#4c5040', '#28241c', 0.19, 0.12, 0.02), nerve: 0.45, yawn: true },
  { wear: { ...base, ...bare, id: 'duelo-coyota', jacket: duster('#a87848', '#7c5430', '#d8ccb4'), trousers: jeans('#3c3430'), skin: '#94603c', hair: '#201814', tail: true, buff: '#a03c24' }, hat: felt('#8c5c34', '#d0b478', 0.21, 0.16, 0.06), nerve: 1.2 },
  { wear: { ...base, ...bare, id: 'duelo-pepe', jacket: duster('#5c544c', '#403a34', '#8c2c24'), trousers: jeans('#3c3834'), skin: '#a06c4c', hair: '#28201c', beard: '#34281e', buff: '#b03024', bulk: 1.12 }, hat: felt('#38302c', '#b03024', 0.22, 0.15, 0.04) },
  { wear: { ...base, ...bare, id: 'duelo-gran', jacket: baker('#201c20', '#c8a050', '#c8a050', '#d8d0c0'), trousers: jeans('#201c20'), skin: '#c08c70', hair: '#b0aca4', beard: '#c0bcb4', buff: '#c8a050', bulk: 1.36, gloves: '#e0d8c8' }, hat: 'toque', nerve: 0.8 },
];
/** Tito, con la ropa que lleve puesta. */
const HEROES: Record<string, Part> = {
  sheriff: { wear: { ...base, ...bare, id: 'duelo-sheriff', jacket: vest('#c0b498', '#5c3820', { badge: true }), skin: '#c89474', hair: '#5c3820', buff: '#a03424' }, hat: felt('#9c7044', '#4c2c1a') },
  bandido: { wear: { ...base, ...bare, id: 'duelo-bandido', jacket: duster('#28262c', '#18161a', '#54505c'), trousers: jeans('#201e24'), skin: '#b88464', hair: '#18120e', beard: '#201814', buff: '#8c241c', gloves: '#201c1a' }, hat: felt('#1c1a1e', '#54505c') },
  charro: { wear: { ...base, ...bare, id: 'duelo-charro', jacket: vest('#d8d0c0', '#6c1c20', { chain: true }), trousers: jeans('#28181a', '#6c1c20'), skin: '#a87048', hair: '#18120e', beard: '#201612', buff: '#c89c48' }, hat: { wide: 0.32, tall: 0.24, curl: 0.075, color: '#74241f', band: '#d0a850' } },
  pastelero: { wear: { ...base, ...bare, id: 'duelo-pastelero', jacket: baker('#dcd8cc', '#34608c', '#34608c', '#e4e0d4'), trousers: jeans('#54606c'), skin: '#d0a084', hair: '#8c5c30', buff: '#34608c', gloves: '#d0a084' }, hat: 'toque' },
  minero: { wear: { ...base, ...bare, id: 'duelo-minero', jacket: vest('#8c4030', '#3c4450', { checks: 'rgb(24 16 14 / .4)' }), trousers: jeans('#3c4450'), skin: '#8c5c40', hair: '#1c1410', tail: true, buff: '#c09040' }, hat: 'lamp' },
  vikingo: { wear: { ...base, id: 'duelo-trampero', jacket: poncho('#7c6448', ['#3c2c20', '#a88c64', '#3c2c20']), trousers: jeans('#4c3c2c', '#6c5034'), skin: '#c89478', hair: '#a86c34', beard: '#b0743c', head: 'beanie', cap: '#6c4c34', trim: '#a88c6c', buff: '#a88c6c', bulk: 1.12 }, hat: 'none' },
  fantasma: { wear: { ...base, ...bare, id: 'duelo-fantasma', jacket: duster('#8c9898', '#6c7878', '#2c3438'), trousers: jeans('#4c5458'), skin: '#b0a498', hair: '#d0d0c8', beard: '#d0d0c8', buff: '#2c3438', gloves: '#54605f' }, hat: felt('#a4b0ae', '#2c3438', 0.22, 0.16, 0.03) },
  oro: { wear: { ...base, ...bare, id: 'duelo-oro', jacket: vest('#1c1a1c', '#a07c34', { chain: true, badge: true }), trousers: jeans('#1c1a1c', '#2c2824'), skin: '#9c6844', hair: '#28201c', buff: '#e0d8c8', gloves: '#201c1a', boots: '#1c1612' }, hat: felt('#dcd4c4', '#c09840', 0.21, 0.16, 0.06) },
};

/** Sombrero de fieltro: ala con vuelo y copa hundida por el centro. */
function brimmed({ wide, tall, curl, pinch = 0.03 }: Cut): Piece {
  const rim = Array.from({ length: 9 }, (_, i) => new Vector2(wide + (0.104 - wide) * (i / 8), 0));
  const geometry = new LatheGeometry([...rim, ...[[0.102, 0.012], [0.101, tall * 0.4], [0.096, tall * 0.7], [0.086, tall * 0.9], [0.066, tall], [0.04, tall], [0.02, tall], [0, tall]].map(([x, y]) => new Vector2(x, y))], 48);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    let [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const r = Math.hypot(x, z);
    if (r > 0.103) { const t = (r - 0.103) / (wide - 0.103); y += t ** 1.6 * (curl * 1.6 * (x / r) ** 2 - curl * 0.5 * (z / r) ** 2) + (noise(x * 14 + 5, z * 14 + 5, 3) - 0.5) * 0.012 * t; }
    const h = clamp((y - tall * 0.45) / (tall * 0.55), 0, 1);
    if (r < 0.1 && h > 0) { y -= pinch * h * Math.exp(-((x / 0.03) ** 2)); if (z < 0) x *= 1 - 0.3 * h * Math.min(1, -z / 0.08); z *= 1 - h * 0.06; }
    spots.setXYZ(i, x, y, z * 1.13);
  }
  geometry.computeVertexNormals();
  return piece(geometry, { at: [0, 0.058, 0.014], turn: [0.06, 0, 0] }, true);
}
function dress(hat: Hat, on: Object3D) {
  const add = (pieces: Piece[], color: string, roughness: number, metalness = 0) => { const mesh = new Mesh(join(pieces), new MeshStandardMaterial({ color, roughness, metalness, side: DoubleSide, vertexColors: true })); mesh.castShadow = mesh.receiveShadow = true; on.add(mesh); };
  if (hat === 'none') return;
  if (hat === 'toque') {
    add([turned([[0.099, 0.03], [0.102, 0.03], [0.1, 0.13], [0.097, 0.13]], { scale: [1, 1, 1.13], at: [0, 0, 0.014] }), ...Array.from({ length: 9 }, (_, i) => stone(0.07, 0.16, i, 3, { at: [Math.sin(i * 0.698) * 0.066, 0.165 + (i % 3) * 0.008, 0.014 + Math.cos(i * 0.698) * 0.074] })), stone(0.088, 0.14, 12, 3, { at: [0.012, 0.2, 0.014], scale: [1, 0.6, 1.1] })], '#d8d4c8', 0.92);
    return;
  }
  if (hat === 'lamp') {
    add([turned([[0.13, 0.05], [0.106, 0.058], [0.104, 0.09], [0.09, 0.132], [0.05, 0.162], [0, 0.17]], { scale: [1, 1, 1.13], at: [0, 0, 0.014] }), tube3([0, 0.17, -0.02], [0, 0.17, 0.05], 0.012)], '#a87c34', 0.42, 0.3);
    add([rod(0.032, 0.036, 0.04, { at: [0, 0.115, -0.115], turn: [Math.PI / 2 - 0.15, 0, 0] })], '#8c8478', 0.3, 0.9);
    const glow = new Mesh(orb(0.026, { at: [0, 0.117, -0.136], scale: [1, 1, 0.5] }), new MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffd890', emissiveIntensity: 2.4 }));
    on.add(glow);
    return;
  }
  add([brimmed(hat)], hat.color, 0.9);
  add([turned([[0.1035, 0], [0.1075, 0], [0.1065, 0.026], [0.1025, 0.026]], { at: [0, 0.063, 0.014], scale: [1, 1, 1.13], turn: [0.06, 0, 0] })], hat.band, 0.6);
}
const tube3 = (a: Triple, b: Triple, r: number): Piece => rod(r, r, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], turn: [Math.PI / 2, 0, 0] });

/** Nata en la cara, con churretes. Deja ver los ojos. */
const splash = () => {
  const mass = melt(0.03, egg([0, 0.004, -0.076], [0.078, 0.088, 0.044]), egg([0.05, -0.05, -0.07], [0.04, 0.05, 0.03]), egg([-0.045, 0.05, -0.07], [0.045, 0.04, 0.03]), tube([-0.03, -0.06, -0.09], [-0.032, -0.13, -0.075], 0.017, 0.009), tube([0.022, -0.07, -0.095], [0.024, -0.105, -0.085], 0.014, 0.009));
  return sculpt('nata-cara', (x, y, z) => Math.max(mass(x, y, z) - (noise(x * 46 + 9, y * 46 + 9, z * 46 + 9) - 0.5) * 0.026, -egg([0.034, 0.008, -0.11], [0.019, 0.014, 0.05])(Math.abs(x), y, z)), [-0.115, -0.15, -0.14], [0.115, 0.115, -0.03], 0.0045);
};
const mix = (a: Triple, b: Triple, t: number): Triple => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const LATE = 99;

/** Un duelista. Los tiempos se cuentan en segundos desde que pasó cada cosa. */
export class Duelist {
  readonly person: Person;
  readonly group;
  private readonly cream: Mesh;
  private readonly part: Part;
  private readonly k: number;
  thrown = LATE;
  struck = LATE;
  fallen = LATE;
  /** Desde que ganó, y cuánta nata lleva en la cara. */
  won = LATE;
  mess = 0;
  private walked = 0;
  private readonly hands = [new Drag(24, 0.7), new Drag(24, 0.7)] as const;
  private readonly body = { crouch: new Spring(11, 0.55), lean: new Spring(12, 0.5), twist: new Spring(15, 0.55), tilt: new Spring(11, 0.5), back: new Spring(10, 0.6), nod: new Spring(12, 0.42), gaze: new Spring(6, 0.8), tense: new Spring(5, 0.8), face: new Spring(8, 0.8) };
  private readonly feet = [new Drag(16, 0.8), new Drag(16, 0.8)] as const;
  private hatFlight: { v: Vector3; spin: Vector3 } | null = null;
  private readonly hatHome: Object3D;

  constructor(who: number | string, private readonly seed: number) {
    this.part = typeof who === 'number' ? OUTLAWS[who]! : (HEROES[who] ?? HEROES.sheriff!);
    this.k = this.part.left ? -1 : 1;
    this.person = new Person(this.part.wear);
    this.group = this.person.group;
    this.hatHome = this.person.hat.parent!;
    dress(this.part.hat, this.person.hat);
    this.cream = new Mesh(splash(), new MeshPhysicalMaterial({ color: '#ece6da', roughness: 0.42, sheen: 0.3 }));
    this.cream.castShadow = true;
    this.person.head.add(this.cream);
    this.reset();
  }
  reset() {
    this.thrown = this.struck = this.fallen = this.won = LATE;
    this.mess = 0;
    this.hatFlight = null;
    this.hatHome.add(this.person.hat);
    this.person.hat.position.set(0, 0, 0);
    this.person.hat.rotation.set(0, 0, 0);
    this.person.hat.scale.setScalar(1);
    this.hands[0].set([-0.3, 0.92, -0.08]);
    this.hands[1].set([0.27, 1.02, -0.3]);
    this.feet[0].set([-0.13, 0.036, 0]);
    this.feet[1].set([0.13, 0.036, 0]);
    this.body.face.set(0);
  }

  /** Deja el tartazo listo y sale disparado el sombrero. */
  private toss(dt: number) {
    const { hat } = this.person;
    if (!this.hatFlight) {
      this.group.parent?.attach(hat);
      const way = new Vector3(0.5, 0, 1).applyQuaternion(this.group.quaternion);
      this.hatFlight = { v: new Vector3(way.x * 1.6, 4, way.z * 1.6), spin: new Vector3(-3.4, 1.2, 1.4) };
    }
    const { v, spin } = this.hatFlight;
    const rest = -0.05 * hat.scale.y;
    v.y -= 13 * dt;
    hat.position.addScaledVector(v, dt);
    hat.rotation.x += spin.x * dt;
    hat.rotation.y += spin.y * dt;
    hat.rotation.z += spin.z * dt;
    if (hat.position.y > rest) return;
    hat.position.y = rest;
    v.set(v.x * 0.4, Math.abs(v.y) > 1 ? -v.y * 0.24 : 0, v.z * 0.4);
    spin.multiplyScalar(0.3);
    hat.rotation.x *= 0.5;
    hat.rotation.z *= 0.5;
  }

  /** `walk` es lo rápido que anda (0 a 1), `tense` cuánto falta para lanzar y `side` hacia dónde esquiva. Devuelve la mano de la tarta, en el mundo. */
  pose(time: number, dt: number, { walk = 0, tense = 0, side = 0, greet = LATE, heading = 0, home = 0 }: { walk?: number; tense?: number; side?: number; greet?: number; heading?: number; home?: number }, out: Vector3): Vector3 {
    const { k, body, seed, part, person } = this;
    const { nerve = 1, yawn = false } = part;
    for (const key of ['thrown', 'struck', 'fallen', 'won'] as const) this[key] = Math.min(LATE, this[key] + dt);
    const { thrown, struck, fallen, won } = this;
    this.walked += walk * dt * 8.6;
    const step = Math.sin(this.walked) * walk;
    const still = 1 - walk;
    const down = fallen < LATE ? clamp(fallen / 0.62, 0, 1) ** 1.8 : 0;
    const up = 1 - down;
    const alert = body.tense.to(tense, dt) * up;
    const wind = pulse(thrown, 0, 0.09, 0.17);
    const throwing = thrown < 0.7 ? smooth((thrown - 0.07) / 0.1) * (1 - smooth((thrown - 0.42) / 0.28)) : 0;
    const reel = pulse(struck, 0, 0.09, 0.75);
    const wipe = pulse(struck, 0.3, 0.55, 1.45) * up;
    const hello = pulse(greet, 0, 0.4, 1.15) * still;
    const cheer = pulse(won, 0.35, 0.7, 1.9);
    const breath = Math.sin(time * 1.5 * nerve + seed) * 0.005;
    const sway = waver(time * 0.24 * nerve, seed) * still;
    const twitch = waver(time * 2.6 * nerve, seed + 2) * alert;
    const bounce = pulse(fallen, 0.6, 0.72, 0.9) * 0.07;

    const crouch = body.crouch.to(alert * 0.04 + Math.abs(side) * 0.16 + wind * 0.05 + reel * 0.07, dt);
    const lean = body.lean.to(0.06 + alert * 0.1 + walk * 0.05 - wind * 0.16 + throwing * 0.34 - reel * 0.42 - hello * (yawn ? 0.16 : -0.05) - cheer * 0.06, dt);
    const twist = body.twist.to(k * (-wind * 0.6 + throwing * 0.62 - alert * 0.12) + step * 0.12, dt);
    const tilt = body.tilt.to(-side * 0.42 + sway * 0.03, dt);
    const back = body.back.to(reel * 0.16, dt);
    const nod = body.nod.to(reel * 0.75 - wipe * 0.3 + (yawn ? hello * 0.5 : -hello * 0.16) - alert * 0.03 + waver(time * 0.33 * nerve, seed + 5) * 0.05 * still, dt);
    const gaze = body.gaze.to(waver(time * 0.27 * nerve, seed + 6) * 0.22 * (1 - alert) * still + side * 0.2, dt);

    // Mano de lanzar: lleva la tarta en la palma, arma atrás, suelta delante y el brazo sigue.
    const ready: Triple = [k * (0.27 + alert * 0.05) + sway * 0.015, 1.03 + alert * 0.05 + breath + twitch * 0.012, -0.3 + alert * 0.1 - step * 0.05];
    const loose: Triple = thrown < 0.24 ? [k * 0.06, 1.52, -0.62] : [-k * 0.1, 1.08, -0.5];
    let main = mix(mix(ready, [k * 0.42, 1.5, 0.22], wind), loose, throwing);
    // Mano libre: cerca del cinto; saluda, se limpia o hace de contrapeso.
    let free: Triple = [-k * (0.3 + alert * 0.05), 0.93 + alert * 0.03 + breath, -0.08 + step * 0.26 * k];
    free = mix(free, [-k * 0.44, 1.2, -0.14 + wind * -0.3], Math.max(wind, throwing * 0.7));
    free = mix(free, yawn ? [-k * 0.03, 1.56, -0.17] : [-k * 0.13, 1.72, -0.15], Math.max(hello, cheer * (won < 1.1 ? 1 : 0.9)));
    free = mix(free, [-k * 0.5, 1.12, -0.06], Math.abs(side));
    main = mix(main, [k * 0.5, 1.22, -0.12], Math.abs(side) * (1 - throwing));
    const rub = Math.sin(struck * 13) * 0.05;
    free = mix(free, [-k * 0.05 + rub, 1.55 + rub * 0.4, -0.17], wipe);
    main = mix(main, [k * 0.4, 1.32, -0.3], pulse(struck, 0, 0.1, 0.5) * up);
    const flail = pulse(fallen, 0, 0.26, 0.66);
    const lie = (s: number): Triple => mix([s * 0.52, 1.5 + s * 0.1, 0.02], [s * 0.6, 0.1 + bounce, 0.62 + s * 0.05], smooth((fallen - 0.24) / 0.4));
    const falling = fallen < LATE ? Math.max(smooth(fallen / 0.14), flail) : 0;
    main = mix(main, lie(k), falling);
    free = mix(free, lie(-k), falling);
    const spots = k > 0 ? [free, main] : [main, free];
    const held = [this.hands[0].to(spots[0]!, dt), this.hands[1].to(spots[1]!, dt)] as const;

    const foot = (s: number): Triple => {
      const lift = Math.max(0, Math.cos(this.walked) * s) * 0.1 * walk;
      const lunge = s === -k ? Math.max(wind * 0.4, throwing) * 0.3 : 0;
      const wide = 0.12 + alert * 0.05 + Math.abs(side) * 0.08;
      const at: Triple = [s * wide + side * (s === Math.sign(side) ? 0.16 : -0.05), 0.036 + lift + (s === Math.sign(side) ? pulse(Math.abs(side), 0.1, 0.5, 1) * 0.08 : 0), s * step * 0.3 - lunge + (s === k ? 0.06 * still + reel * 0.2 : 0)];
      return mix(at, [s * 0.17, 0.06 + pulse(fallen, 0.12, 0.42, 0.78) * 0.42, -0.34], down);
    };
    const feet = [this.feet[0].to(foot(-1), dt), this.feet[1].to(foot(1), dt)] as const;
    person.pose({
      hip: [sway * 0.03 + side * 0.1, (0.9 - crouch - Math.abs(Math.cos(this.walked)) * 0.03 * walk + breath) * up + (0.16 + bounce) * down, back + down * 0.4],
      lean: [lean * up - down * 1.28, twist * up, tilt * up], hands: held, feet, look: [nod * up + down * (0.2 + Math.sin(fallen * 1.3) * 0.05), gaze * up],
      elbows: [0.55 + Math.max(wipe, hello) * 0.4, 0.55 + Math.max(wipe, hello) * 0.4], knees: [0.14 + down * 0.5, 0.14 + down * 0.5], toes: down * 0.95,
    }, [[1, 0, -0.1], [1, 0, -0.1]], walk * 0.4 + reel * 0.4 + 0.05);
    this.group.rotation.y = body.face.to(heading, dt) + home;
    const mess = smooth(Math.min(1, this.mess * 2.6));
    this.cream.visible = mess > 0.02;
    this.cream.scale.set(0.5 + mess * 0.5, 0.45 + mess * 0.55, mess);
    if (part.hat !== 'none' && fallen < LATE) this.toss(dt);
    this.group.updateMatrix();
    return out.set(...held[k > 0 ? 1 : 0]).applyMatrix4(this.group.matrix);
  }
}
