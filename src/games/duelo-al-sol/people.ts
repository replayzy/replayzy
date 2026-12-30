import { DoubleSide, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3 } from 'three';
import type { Object3D } from 'three';
import { clamp } from '@/game-kit/math';
import { blendMin, Drag, egg, join, melt, noise, orb, Person, piece, pulse, rod, sculpt, smooth, Spring, stone, tinted, tube, turned, waver } from '@/game-kit/studio';
import type { Piece, Print, Triple } from '@/game-kit/studio';
import { grained, tailor } from './figure';
import type { Outfit } from './figure';

type Pen = CanvasRenderingContext2D;
type Line = readonly (readonly [number, number])[];
const fill = (ctx: Pen, color: string) => { ctx.fillStyle = color; ctx.fillRect(-1, 0, 2, 2); };
const area = (ctx: Pen, color: string, points: Line) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
const line = (ctx: Pen, color: string, width: number, points: Line) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
const dot = (ctx: Pen, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const SEAM = 'rgb(0 0 0 / .4)';
/** Camisa de botones, lisa, a rayas o a cuadros. */
const shirt = (color: string, { stripes = '', checks = '', button = '#cfc6b0' } = {}): Print => (ctx, back) => {
  fill(ctx, color);
  if (stripes) for (let x = -0.62; x < 0.62; x += 0.026) line(ctx, stripes, 0.0045, [[x, 0.7], [x, 1.5]]);
  if (checks) { for (let x = -0.62; x < 0.62; x += 0.05) line(ctx, checks, 0.02, [[x, 0.7], [x, 1.5]]); for (let y = 0.7; y < 1.5; y += 0.05) line(ctx, checks, 0.02, [[-0.62, y], [0.62, y]]); }
  if (back) { line(ctx, SEAM, 0.0025, [[-0.18, 1.33], [0.18, 1.33]]); return; }
  for (const x of [-0.013, 0.013]) line(ctx, SEAM, 0.002, [[x, 0.8], [x, 1.45]]);
  for (const y of [1.0, 1.08, 1.16, 1.24, 1.32, 1.39]) { dot(ctx, 'rgb(0 0 0 / .4)', 0.0006, y - 0.0012, 0.0062); dot(ctx, button, 0, y, 0.0054); }
};
const cloth = (color: string, { chain = false, badge = false, dark = 'rgb(0 0 0 / .45)', trim = '' } = {}): Print => (ctx, back) => {
  fill(ctx, color);
  if (back) { line(ctx, dark, 0.003, [[0, 0.8], [0, 1.45]]); if (trim) line(ctx, trim, 0.012, [[-0.2, 0.95], [0.2, 0.95]]); area(ctx, dark, [[-0.055, 1.02], [0.055, 1.02], [0.055, 1.028], [-0.055, 1.028]]); return; }
  for (const k of [-1, 1]) {
    line(ctx, dark, 0.0026, [[k * 0.05, 1.0], [k * 0.045, 1.45]]);
    for (const y of [1.03, 1.2]) { line(ctx, dark, 0.007, [[k * 0.066, y], [k * 0.12, y + 0.006]]); line(ctx, 'rgb(255 240 210 / .14)', 0.002, [[k * 0.066, y + 0.006], [k * 0.12, y + 0.012]]); }
    if (trim) line(ctx, trim, 0.008, [[k * 0.022, 0.94], [k * 0.022, 1.12], [k * 0.11, 1.4]]);
  }
  for (const y of [0.97, 1.02, 1.07, 1.12]) { dot(ctx, 'rgb(0 0 0 / .5)', -0.021, y - 0.0015, 0.0074); dot(ctx, '#b0904c', -0.02, y, 0.0064); }
  if (chain) { ctx.strokeStyle = '#d0a850'; ctx.lineWidth = 0.0046; ctx.setLineDash([0.006, 0.0024]); ctx.beginPath(); ctx.moveTo(-0.02, 1.07); ctx.quadraticCurveTo(0.05, 0.99, 0.095, 1.035); ctx.stroke(); ctx.setLineDash([]); }
  if (badge) { ctx.fillStyle = '#d0b070'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.012 : 0.029; ctx.lineTo(-0.094 + Math.sin(i * 0.628) * r, 1.275 + Math.cos(i * 0.628) * r); } ctx.fill(); dot(ctx, '#8c6c34', -0.094, 1.275, 0.006); }
};
/** Mandil: pespunte, bolsillo y manchas de harina y mermelada. */
const apron = (color: string, dark: string): Print => (ctx, back) => {
  fill(ctx, color);
  if (back) return;
  line(ctx, dark, 0.003, [[-0.097, 1.02], [-0.097, 1.238], [0.097, 1.238], [0.097, 1.02]]);
  line(ctx, dark, 0.004, [[-0.1, 0.86], [-0.1, 0.72], [0.1, 0.72], [0.1, 0.86], [-0.1, 0.86]]); line(ctx, dark, 0.003, [[0, 0.72], [0, 0.86]]);
  for (let i = 0; i < 40; i++) { const [x, y] = [(noise(i * 2.3, 1, 4) - 0.5) * 0.5, 0.52 + noise(i * 1.7, 5, 4) * 0.7]; const r = 0.012 + (i % 5) * 0.009; const smudge = ctx.createRadialGradient(x, y, 0, x, y, r); smudge.addColorStop(0, 'rgb(104 70 40 / .2)'); smudge.addColorStop(1, 'rgb(104 70 40 / 0)'); ctx.fillStyle = smudge; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
};
const duster = (color: string, dark: string): Print => (ctx, back) => {
  fill(ctx, color);
  line(ctx, dark, 0.004, back ? [[0, 0.4], [0, 1.2]] : [[-0.09, 0.4], [-0.07, 1.1]]);
  if (back) { area(ctx, dark, [[-0.2, 1.2], [0.2, 1.2], [0.2, 1.207], [-0.2, 1.207]]); return; }
  for (const k of [-1, 1]) { area(ctx, 'rgb(0 0 0 / .16)', [[k * 0.1, 0.8], [k * 0.2, 0.82], [k * 0.2, 0.86], [k * 0.1, 0.84]]); line(ctx, dark, 0.004, [[k * 0.1, 0.8], [k * 0.2, 0.82]]); }
};
/** Manta de telar: franjas y rombos. */
const blanket = (base: string, bands: readonly string[]): Print => (ctx) => {
  fill(ctx, base);
  for (const [y, tall, i] of [[0.84, 0.03, 0], [0.885, 0.012, 1], [0.915, 0.022, 2], [1.0, 0.012, 1], [1.03, 0.03, 0], [1.24, 0.012, 1], [1.27, 0.026, 0]] as const) area(ctx, bands[i]!, [[-0.7, y], [0.7, y], [0.7, y + tall], [-0.7, y + tall]]);
  for (let x = -0.65; x < 0.65; x += 0.06) { area(ctx, bands[0]!, [[x, 1.165], [x + 0.03, 1.2], [x + 0.06, 1.165], [x + 0.03, 1.13]]); area(ctx, bands[1]!, [[x + 0.015, 1.165], [x + 0.03, 1.183], [x + 0.045, 1.165], [x + 0.03, 1.147]]); }
};
const jeans = (color: string, seam = 'rgb(210 160 90 / .4)'): Print => (ctx, back) => {
  fill(ctx, color);
  // Rodillas y muslos gastados.
  for (const k of [-1, 1]) for (const [x, y, r, a] of [[0.134, 0.44, 0.07, 0.17], [0.11, 0.66, 0.08, 0.12]] as const) { const glow = ctx.createRadialGradient(k * x, y, 0, k * x, y, r); glow.addColorStop(0, `rgb(225 210 185 / ${back ? a / 2 : a})`); glow.addColorStop(1, 'rgb(225 210 185 / 0)'); ctx.fillStyle = glow; ctx.fillRect(k * x - r, y - r, r * 2, r * 2); }
  for (const k of [-1, 1]) { line(ctx, seam, 0.0022, [[k * 0.18, 0.92], [k * 0.215, 0.5], [k * 0.245, 0.08]]); if (back) line(ctx, seam, 0.0022, [[k * 0.03, 0.87], [k * 0.03, 0.77], [k * 0.075, 0.745], [k * 0.12, 0.77], [k * 0.12, 0.87], [k * 0.03, 0.87]]); else line(ctx, seam, 0.0022, [[k * 0.06, 0.925], [k * 0.1, 0.87], [k * 0.16, 0.86]]); }
  if (!back) line(ctx, SEAM, 0.003, [[0, 0.93], [0.004, 0.8]]);
};
type Cut = { wide: number; tall: number; curl: number; color: string; band: string; pinch?: number };
type Hat = Cut | 'toque' | 'lamp' | 'gorro';
interface Part extends Outfit { hat: Hat; bulk?: number; nerve?: number; yawn?: boolean }
const felt = (color: string, band: string, wide = 0.2, tall = 0.15, curl = 0.05): Cut => ({ wide, tall, curl, color, band });
const plain = { boots: '#4c3020', belt: '#3c2416' } as const;

/** Los diez del pueblo. La Zurda lanza con la izquierda; a Bruno se le escapa un bostezo. */
export const OUTLAWS: readonly Part[] = [
  { ...plain, id: 'duelo-paco', build: 'ancha', stubble: 1, bulk: 1.1, cuff: '#a89c84', shirt: shirt('#a89c84'), over: 'chaleco', coat: cloth('#54402c'), coatGrain: 'leather', legs: jeans('#54483a'), skin: '#b88464', hair: '#5c3c24', eyes: '#54402c', kerchief: '#80301f', gloves: '#80603c', hat: felt('#5c432e', '#241812', 0.18, 0.13, 0.035) },
  { ...plain, id: 'duelo-zurda', build: 'fina', cuff: '#6c2c30', shirt: shirt('#6c2c30'), over: 'chaleco', coat: cloth('#242022', { chain: true }), legs: jeans('#403d42'), skin: '#a07050', hair: '#1c1512', eyes: '#3c2818', tail: true, kerchief: '#28242a', gloves: '#2c221c', boots: '#241a16', bulk: 0.92, hat: felt('#28231f', '#80704c'), left: true, nerve: 1.3 },
  { ...plain, id: 'duelo-bigotes', build: 'ancha', stubble: 0.7, whiskers: 'bigote', bulk: 1.16, cuff: '#bcb09c', shirt: shirt('#bcb09c', { stripes: '#80443a' }), over: 'chaleco', coat: cloth('#4c382c', { chain: true }), legs: jeans('#4c4238'), skin: '#b48468', hair: '#442c1e', eyes: '#5c6858', kerchief: '#2c4048', hat: felt('#98784f', '#442e20', 0.2, 0.16) },
  { ...plain, id: 'duelo-cactus', build: 'seca', whiskers: 'barba', stubble: 1, cuff: '#a09078', shirt: shirt('#a09078'), over: 'poncho', coat: blanket('#54583c', ['#b09c68', '#803c28', '#2c3424']), legs: jeans('#5c5242'), skin: '#8c6046', hair: '#6c685f', gray: '#7c776c', eyes: '#54646c', kerchief: '#a08c5c', hat: felt('#a88e64', '#4c4c34', 0.25, 0.14, 0.025) },
  { ...plain, id: 'duelo-merengue', build: 'ancha', whiskers: 'bigote', bulk: 1.28, cuff: '#c0b8a8', shirt: shirt('#c0b8a8'), over: 'mandil', coat: apron('#cdc5b4', 'rgb(0 0 0 / .12)'), coatGrain: 'cotton', legs: jeans('#4c464a'), skin: '#c09074', hair: '#38281e', eyes: '#44301e', kerchief: '#8c342c', hat: 'toque', nerve: 0.7 },
  { ...plain, id: 'duelo-rita', build: 'fina', cuff: '#b0a48c', shirt: shirt('#b0a48c'), over: 'chaleco', coat: cloth('#80542c'), coatGrain: 'leather', legs: jeans('#424c5c'), skin: '#c49a80', hair: '#603820', eyes: '#4c6450', tail: true, kerchief: '#2c5450', gloves: '#6c4c30', bulk: 0.92, hat: felt('#b8a47e', '#5c3c26', 0.19, 0.14, 0.07), nerve: 2.2 },
  { ...plain, id: 'duelo-bruno', build: 'ancha', stubble: 1, whiskers: 'barba', bulk: 1.2, cuff: '#7c3228', shirt: shirt('#7c3228', { checks: 'rgb(20 16 14 / .42)' }), over: 'chaleco', coat: cloth('#4c4636'), legs: jeans('#464a40'), skin: '#ac7e60', hair: '#30231a', eyes: '#4c3420', kerchief: '#4c4434', hat: felt('#4c4e3e', '#28241c', 0.19, 0.12, 0.025), nerve: 0.45, yawn: true },
  { ...plain, id: 'duelo-coyota', build: 'fina', cuff: '#c0b498', shirt: shirt('#c0b498'), over: 'guardapolvo', coat: duster('#93714c', '#5c4228'), legs: jeans('#3c3632'), skin: '#8c5e40', hair: '#241a15', eyes: '#6c4c24', tail: true, kerchief: '#8c3824', gloves: '#54392a', bulk: 0.94, hat: felt('#7c5636', '#b89c68', 0.21, 0.16, 0.06), nerve: 1.2 },
  { ...plain, id: 'duelo-pepe', build: 'seca', stubble: 1, whiskers: 'perilla', bulk: 1.06, cuff: '#74302a', shirt: shirt('#74302a'), over: 'guardapolvo', coat: duster('#58504a', '#2c2824'), legs: jeans('#3c3936'), skin: '#987050', hair: '#241d19', eyes: '#54606c', kerchief: '#98301f', gloves: '#2c241e', hat: felt('#3a332e', '#8c2c20', 0.22, 0.15, 0.045) },
  { ...plain, id: 'duelo-gran', build: 'seca', whiskers: 'barba', bulk: 1.3, cuff: '#28242a', shirt: shirt('#28242a', { button: '#c8a050' }), over: 'mandil', coat: apron('#c4bcac', 'rgb(0 0 0 / .12)'), coatGrain: 'cotton', legs: jeans('#403a40'), skin: '#b48468', hair: '#7c776e', gray: '#8c877c', eyes: '#54646c', kerchief: '#b08c48', boots: '#1c1614', hat: 'toque', nerve: 0.8 },
];
/** Tito, con la ropa que lleve puesta. */
const HEROES: Record<string, Part> = {
  sheriff: { ...plain, id: 'duelo-sheriff', build: 'ancha', stubble: 1, cuff: '#b0a48c', shirt: shirt('#b0a48c'), over: 'chaleco', coat: cloth('#5c3d26', { badge: true }), coatGrain: 'leather', legs: jeans('#3c4450'), skin: '#bc8a6c', hair: '#4c301e', eyes: '#54646c', kerchief: '#8c2f22', hat: felt('#8c6844', '#442818') },
  bandido: { ...plain, id: 'duelo-bandido', build: 'seca', stubble: 1, whiskers: 'perilla', cuff: '#54505a', shirt: shirt('#54505a'), over: 'guardapolvo', coat: duster('#2c2a2d', '#141214'), legs: jeans('#403c42'), skin: '#ac7c5e', hair: '#1c1512', eyes: '#4c3420', kerchief: '#80241c', gloves: '#241e1b', boots: '#1c1614', hat: felt('#232022', '#54505a') },
  charro: { ...plain, id: 'duelo-charro', build: 'ancha', whiskers: 'bigote', stubble: 0.6, cuff: '#ccc4b4', shirt: shirt('#ccc4b4'), over: 'chaleco', coat: cloth('#5c1e20', { chain: true, trim: '#b8944c' }), legs: jeans('#50343a', 'rgb(200 160 80 / .8)'), skin: '#9c6a48', hair: '#1c1512', eyes: '#38241a', kerchief: '#b08c44', hat: { wide: 0.31, tall: 0.24, curl: 0.075, color: '#662722', band: '#b8944c' } },
  pastelero: { ...plain, id: 'duelo-pastelero', build: 'fina', cuff: '#ccc8bc', shirt: shirt('#ccc8bc', { button: '#34506c' }), over: 'mandil', coat: apron('#54687c', 'rgb(0 0 0 / .2)'), coatGrain: 'cotton', legs: jeans('#545c66'), skin: '#c49a80', hair: '#805430', eyes: '#54705c', kerchief: '#34506c', hat: 'toque' },
  minero: { ...plain, id: 'duelo-minero', build: 'fina', cuff: '#80402f', shirt: shirt('#80402f', { checks: 'rgb(24 16 14 / .4)' }), over: 'chaleco', coat: cloth('#3c4248'), legs: jeans('#3c424c'), skin: '#80563c', hair: '#201712', eyes: '#38241a', tail: true, kerchief: '#a8803c', gloves: '#6c5034', bulk: 0.95, hat: 'lamp' },
  vikingo: { ...plain, id: 'duelo-trampero', build: 'ancha', whiskers: 'barba', stubble: 1, bulk: 1.12, cuff: '#6c5c48', shirt: shirt('#6c5c48'), over: 'poncho', coat: blanket('#6c5840', ['#38281e', '#98805c', '#38281e']), legs: jeans('#54422f'), skin: '#bc8a70', hair: '#80502c', eyes: '#54646c', kerchief: '#98805c', gloves: '#54402c', hat: 'gorro' },
  fantasma: { ...plain, id: 'duelo-fantasma', build: 'seca', whiskers: 'barba', cuff: '#343c40', shirt: shirt('#343c40'), over: 'guardapolvo', coat: duster('#8c9694', '#54605f'), legs: jeans('#4c5256'), skin: '#a8988a', hair: '#94948c', gray: '#9c9c94', eyes: '#80949c', kerchief: '#2c3438', gloves: '#545c5a', hat: felt('#9ca6a4', '#2c3438', 0.22, 0.16, 0.035) },
  oro: { ...plain, id: 'duelo-oro', build: 'ancha', stubble: 0.8, cuff: '#262325', shirt: shirt('#262325'), over: 'chaleco', coat: cloth('#8c6c34', { chain: true, badge: true }), legs: jeans('#403c3e'), skin: '#90623f', hair: '#28201c', eyes: '#38241a', kerchief: '#c8c0b0', gloves: '#241e1b', boots: '#1c1614', hat: felt('#c8c0b0', '#a07c38', 0.21, 0.16, 0.06) },
};

/** Sombrero de fieltro: ala con vuelo y copa hundida por el centro. */
function brimmed({ wide, tall, curl, pinch = 0.03 }: Cut): Piece {
  const under = Array.from({ length: 9 }, (_, i) => new Vector2(0.1 + (wide - 0.1) * (i / 8), -0.0045));
  const rim = Array.from({ length: 9 }, (_, i) => new Vector2(wide + (0.104 - wide) * (i / 8), i ? 0 : -0.0015));
  const geometry = new LatheGeometry([...under, ...rim, new Vector2(0.102, 0.012), new Vector2(0.101, tall * 0.4), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 13) * 1.5708; return new Vector2(0.101 * Math.max(0, Math.cos(a)) ** 0.55, tall * (0.4 + 0.6 * Math.sin(a) ** 0.8)); })], 64);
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
  const add = (pieces: Piece[], color: string, roughness: number, metalness = 0) => { const material = new MeshStandardMaterial({ color, roughness, metalness, side: DoubleSide, vertexColors: true });
    const mesh = new Mesh(join(pieces), metalness ? material : grained(material, 'felt')); mesh.castShadow = mesh.receiveShadow = true; on.add(mesh); };
  if (hat === 'gorro') {
    // Gorro de piel de trampero, con la cola colgando.
    const pelt = egg([0, 0.045, 0.016], [0.103, 0.092, 0.118]);
    const tail = tube([0.05, 0.03, 0.11], [0.075, -0.16, 0.13], 0.026, 0.018);
    const fur = sculpt('gorro-trampero', (x, y, z) => blendMin(Math.max(pelt(x, y, z), 0.034 - z * 0.3 - y), tail(x, y, z), 0.02) - noise(x * 210, y * 120, z * 210) * 0.011, [-0.125, -0.2, -0.125], [0.125, 0.165, 0.17], 0.0056);
    const mesh = new Mesh(tinted(fur, (x, y, z) => { const k = 0.5 + noise(x * 210, y * 120, z * 210) * 0.7; const c: Triple = y < 0.01 && Math.sin(y * 105) > 0.2 ? [0.16, 0.11, 0.08] : [0.46, 0.34, 0.24]; return [c[0] * k, c[1] * k, c[2] * k]; }), grained(new MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), 'hair'));
    mesh.castShadow = mesh.receiveShadow = true;
    on.add(mesh);
    return;
  }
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
    const { part } = this;
    this.person = new Person({ id: part.id, jacket: part.shirt, trousers: part.legs, skin: part.skin, hair: part.hair, head: 'bare', cap: '#000', trim: '#000', gloves: '#000', boots: '#000', buff: '#000', bulk: part.bulk ?? 1, build: tailor(part) });
    this.group = this.person.group;
    this.hatHome = this.person.hat.parent!;
    dress(part.hat, this.person.hat);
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
    }, k > 0 ? [[0.25, 0, -1], this.wrist(throwing)] : [this.wrist(throwing), [-0.25, 0, -1]], walk * 0.4 + reel * 0.4 + 0.05);
    this.group.rotation.y = body.face.to(heading, dt) + home;
    const mess = smooth(Math.min(1, this.mess * 2.6));
    this.cream.visible = mess > 0.02;
    this.cream.scale.set(0.5 + mess * 0.5, 0.45 + mess * 0.55, mess);
    if (fallen < LATE) this.toss(dt);
    this.group.updateMatrix();
    return person.palm(k > 0 ? 1 : 0, 0.03, 0.022, out).applyMatrix4(this.group.matrix);
  }
  /** La palma mira arriba con la tarta, y hacia delante al soltarla. */
  private wrist(throwing: number): Triple { return [this.k, 0, throwing * 0.2]; }
}
