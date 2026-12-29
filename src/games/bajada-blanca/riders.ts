import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Material } from 'three';
import { clamp } from '@/game-kit/math';
import { helmet, join, Person, piece, ring, rod, slab, spike, tinted, tone, turned } from '@/game-kit/studio';
import type { Piece, Print, Tone, Triple, Wear } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
type Spots = readonly (readonly [number, number])[];
const area = (ctx: Pen, color: string, points: Spots) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
const line = (ctx: Pen, color: string, width: number, points: Spots) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
const band = (ctx: Pen, color: string, y0: number, y1: number, half = 0.23) => { ctx.fillStyle = color; ctx.fillRect(-half, y0, half * 2, y1 - y0); };
/** Lo mismo a los dos lados del cuerpo. */
const sides = (ctx: Pen, draw: (k: number) => void) => { for (const k of [-1, 1]) { ctx.save(); ctx.scale(k, 1); draw(k); ctx.restore(); } };
/** Dibuja a lo largo de las mangas: x va del hombro (0) al puño (0.55). */
const sleeves = (ctx: Pen, draw: () => void) => sides(ctx, () => { ctx.save(); ctx.translate(0.185, 1.31); ctx.rotate(Math.atan2(-0.463, 0.366)); draw(); ctx.restore(); });
const digits = (ctx: Pen, value: string, x: number, y: number, size: number, color: string) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, -size / 100);
  ctx.fillStyle = color;
  ctx.font = "700 100px 'Barlow Condensed', 'Arial Narrow', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, 0, 6);
  ctx.restore();
};
/** Marca de la casa: dos cumbres. */
const peaks = (ctx: Pen, x: number, y: number, s: number, color: string) => { area(ctx, color, [[x - s, y], [x - s * 0.35, y + s], [x, y + s * 0.45], [x + s * 0.3, y + s * 0.8], [x + s, y]]); };
const SEAM = 'rgb(10 14 18 / .55)';

interface Shell { base: string; yoke: string; arm: string; zip?: string; low?: string }
/** Chaqueta de montaña: canesú, mangas en dos piezas, cremalleras selladas y capucha recogida. */
const parka = ({ base, yoke, arm, zip = '#16191c', low }: Shell, more?: Print): Print => (ctx, back) => {
  ctx.fillStyle = base;
  ctx.fillRect(-1, 0, 2, 2);
  if (low) area(ctx, low, [[-0.3, 0.7], [0.3, 0.7], [0.3, 0.98], [0.1, 1.02], [-0.1, 1.02], [-0.3, 0.98]]);
  const cut = back ? 1.2 : 1.235;
  area(ctx, yoke, [[-0.3, 1.5], [0.3, 1.5], [0.24, cut + 0.02], [0.09, cut], [0, cut - (back ? 0.05 : 0)], [-0.09, cut], [-0.24, cut + 0.02]]);
  line(ctx, SEAM, 0.004, [[-0.24, cut + 0.02], [-0.09, cut], [0, cut - (back ? 0.05 : 0)], [0.09, cut], [0.24, cut + 0.02]]);
  sleeves(ctx, () => {
    ctx.fillStyle = yoke;
    ctx.fillRect(-0.02, -0.12, 0.13, 0.24);
    ctx.fillStyle = arm;
    ctx.fillRect(0.33, -0.12, 0.3, 0.24);
    ctx.fillStyle = '#d8dcdc';
    ctx.fillRect(0.318, -0.12, 0.007, 0.24);
    for (const at of [0.11, 0.33, 0.455]) line(ctx, SEAM, 0.0035, [[at, -0.12], [at, 0.12]]);
  });
  sides(ctx, () => { line(ctx, SEAM, 0.0035, [[0.185, 1.38], [0.165, 1.3], [0.17, 1.22]]); line(ctx, SEAM, 0.003, [[0.13, 1.2], [0.122, 1.02], [0.13, 0.8]]); });
  band(ctx, zip, 0.788, 0.806, 0.3);
  if (back) {
    line(ctx, SEAM, 0.005, [[-0.09, 1.42], [-0.06, 1.35], [0.06, 1.35], [0.09, 1.42]]);
    peaks(ctx, 0, 1.27, 0.026, '#e8e8e4');
  } else {
    line(ctx, zip, 0.012, [[0, 0.79], [0, 1.47]]);
    line(ctx, '#a4a8ac', 0.003, [[0, 0.79], [0, 1.47]]);
    line(ctx, '#d0d4d8', 0.007, [[0, 1.4], [0.002, 1.375]]);
    sides(ctx, () => { line(ctx, zip, 0.008, [[0.075, 0.99], [0.125, 0.86]]); line(ctx, zip, 0.006, [[0.05, 1.215], [0.05, 1.12]]); });
    peaks(ctx, 0.09, 1.268, 0.017, '#e8e8e4');
  }
  more?.(ctx, back);
};
/** Pantalón de nieve: rodillas reforzadas, cremallera de ventilación y bajo con guardanieves. */
const salopette = (base: string, patch: string, stripe?: string): Print => (ctx, back) => {
  ctx.fillStyle = base;
  ctx.fillRect(-1, 0, 2, 2);
  sides(ctx, () => {
    if (!back) { area(ctx, patch, [[0.072, 0.53], [0.18, 0.55], [0.196, 0.32], [0.09, 0.3]]); line(ctx, SEAM, 0.0035, [[0.072, 0.53], [0.18, 0.55], [0.196, 0.32], [0.09, 0.3], [0.072, 0.53]]); }
    else line(ctx, SEAM, 0.0035, [[0.03, 0.86], [0.11, 0.8], [0.17, 0.84]]);
    area(ctx, patch, [[0.08, 0.17], [0.3, 0.17], [0.3, 0], [0.08, 0]]);
    if (stripe) line(ctx, stripe, 0.022, [[0.178, 0.9], [0.205, 0.45], [0.245, 0.17]]);
    line(ctx, '#16191c', 0.007, [[0.15, 0.88], [0.178, 0.62]]);
    line(ctx, SEAM, 0.003, [[0.055, 0.8], [0.125, 0.2]]);
  });
  line(ctx, SEAM, 0.004, [[0, 0.72], [0, 1]]);
  band(ctx, '#16191c', 0.985, 1.02, 0.3);
};
/** Mono de descenso: paños en flecha que van del hombro a la cadera, y dorsal. */
const speedsuit = (base: string, second: string, accent: string, number: string): { jacket: Print; trousers: Print } => ({
  jacket: (ctx, back) => {
    ctx.fillStyle = base;
    ctx.fillRect(-1, 0, 2, 2);
    sides(ctx, () => {
      area(ctx, second, [[0.3, 1.36], [0.3, 0.7], [0.1, 0.7], [0.13, 1.06], [0.2, 1.2]]);
      line(ctx, accent, 0.012, [[0.27, 1.36], [0.142, 1.14], [0.104, 0.7]]);
    });
    sleeves(ctx, () => {
      ctx.fillStyle = second;
      ctx.fillRect(0.2, -0.12, 0.4, 0.24);
      ctx.fillStyle = accent;
      ctx.fillRect(0.19, -0.12, 0.014, 0.24);
      ctx.fillRect(0.4, -0.12, 0.05, 0.24);
      ctx.fillStyle = base;
      ctx.fillRect(0.415, -0.12, 0.02, 0.24);
    });
    area(ctx, '#e8e8e2', [[-0.118, 1.33], [0.118, 1.33], [0.125, 1.04], [-0.125, 1.04]]);
    band(ctx, accent, 1.285, 1.33, 0.119);
    band(ctx, base, 1.04, 1.06, 0.125);
    digits(ctx, number, 0, 1.17, 0.2, '#16191c');
    if (!back) { line(ctx, '#16191c', 0.008, [[0, 1.33], [0, 1.47]]); line(ctx, '#a4a8ac', 0.003, [[0, 1.33], [0, 1.47]]); }
    else peaks(ctx, 0, 1.37, 0.024, '#e8e8e2');
  },
  trousers: (ctx, back) => {
    ctx.fillStyle = base;
    ctx.fillRect(-1, 0, 2, 2);
    sides(ctx, () => {
      area(ctx, second, [[0.1, 1.1], [0.3, 1.1], [0.3, 0.1], [0.19, 0.1], [0.155, 0.45], [0.13, 0.7]]);
      line(ctx, accent, 0.012, [[0.1, 1.1], [0.13, 0.7], [0.155, 0.45], [0.19, 0.1]]);
      // Protección acolchada en las espinillas.
      if (!back) { area(ctx, '#16191c', [[0.105, 0.47], [0.172, 0.47], [0.182, 0.18], [0.13, 0.18]]); for (let y = 0.22; y < 0.46; y += 0.045) line(ctx, '#3c4248', 0.006, [[0.12, y], [0.172, y]]); }
    });
  },
});
/** Jersey de lana con cenefas nórdicas, punto a punto. */
const jumper = (wool: string, white: string, accent: string): Print => (ctx) => {
  ctx.fillStyle = wool;
  ctx.fillRect(-1, 0, 2, 2);
  const step = 0.011;
  const stitch = (x: number, y: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(x * step, y, step * 1.02, step * 1.02); };
  const yoke = (y0: number, half: number, rows: readonly string[], at = 0) => rows.toReversed().forEach((row, j) => { for (let i = -half; i <= half; i++) { const c = row[(i + half * row.length) % row.length]; if (c !== '.') stitch(i + at, y0 + j * step, c === '#' ? white : accent); } });
  const star = ['###########', '.....#.....', '#...###...#', '.#...#...#.', '..#.###.#..', '...#####...', '.o#######o.', '...#####...', '..#.###.#..', '.#...#...#.', '#...###...#', '.....#.....', '###########'];
  yoke(1.2, 22, star);
  yoke(1.155, 22, ['#...', '.#.#', '..#.']);
  yoke(0.86, 26, ['o.o.', '####', '#.#.', '.#.#']);
  for (let y = 0.92; y < 1.14; y += step * 4) for (let i = -24; i <= 24; i += 4) stitch(i + (Math.round(y / step / 4) % 2) * 2, y, white);
  sleeves(ctx, () => { for (const at of [0.1, 0.36]) yoke(-0.12, 0, ['#'], at / step); for (let i = 0; i < 22; i++) for (const [at, color] of [[0.13, white], [0.165, accent], [0.2, white], [0.4, white], [0.43, accent]] as const) if (i % 2) { ctx.fillStyle = color; ctx.fillRect(at, -0.12 + i * step, step * 2, step); } });
  band(ctx, accent, 0.78, 0.83, 0.3);
  band(ctx, accent, 1.415, 1.5, 0.1);
};
/** Banda reflectante de patrulla y cruz blanca de rescate. */
const patrol: Print = (ctx, back) => {
  for (const y of [0.9, 1.08]) { band(ctx, '#c8a02c', y - 0.012, y + 0.052, 0.21); band(ctx, '#d8dcdc', y + 0.008, y + 0.032, 0.21); }
  sleeves(ctx, () => { ctx.fillStyle = '#c8a02c'; ctx.fillRect(0.2, -0.12, 0.064, 0.24); ctx.fillStyle = '#d8dcdc'; ctx.fillRect(0.22, -0.12, 0.024, 0.24); });
  const [x, y, s] = back ? [0, 1.24, 0.05] : [-0.09, 1.25, 0.02];
  ctx.fillStyle = '#ecece6';
  ctx.fillRect(x - s, y - s * 0.32, s * 2, s * 0.64);
  ctx.fillRect(x - s * 0.32, y - s, s * 0.64, s * 2);
};

export interface Rider { wear: Wear; skis: string; mark: string }
const RIDERS: Record<string, Rider> = {
  clasico: { skis: '#a82c20', mark: '#e8e4da', wear: { id: 'lola', jacket: parka({ base: '#cc9430', yoke: '#a02c20', arm: '#24344c' }), trousers: salopette('#24344c', '#182438'), skin: '#d8a484', hair: '#5c3420', tail: true, head: 'beanie', cap: '#a02c20', trim: '#e4dccc', bobble: true, lens: '#c87830', strap: '#24344c', gloves: '#2c3034', boots: '#d4d4cc', buff: '#24344c', pack: '#24344c' } },
  pinguino: { skis: '#24282c', mark: '#6c9cb4', wear: { id: 'marc', race: true, ...speedsuit('#1c2024', '#3c4c5c', '#6c9cb4', '27'), skin: '#c89478', hair: '#241c18', head: 'helmet', cap: '#1c2024', trim: '#6c9cb4', lens: '#3c5c74', strap: '#3c4c5c', gloves: '#1c2024', buff: '#3c4c5c', boots: '#c4c8c8' } },
  yeti: { skis: '#34688c', mark: '#e8ecec', wear: { id: 'aitor', jacket: parka({ base: '#a8bcc4', yoke: '#2c5470', arm: '#2c5470', low: '#2c5470' }), trousers: salopette('#28343c', '#1c2428'), skin: '#b88468', hair: '#4c3020', beard: '#5c3824', head: 'beanie', cap: '#d0d4d0', trim: '#2c5470', lens: '#4c94a8', strap: '#1c2428', gloves: '#6c4c30', buff: '#2c5470', boots: '#2c3034', buckles: '#c88c3c', bulk: 1.07 } },
  oso: { skis: '#c89c2c', mark: '#24282a', wear: { id: 'tomas', jacket: parka({ base: '#245c40', yoke: '#1c3c2c', arm: '#1c3c2c' }, patrol), trousers: salopette('#24282a', '#16191c', '#c8a02c'), skin: '#c08c6c', hair: '#2c2420', head: 'helmet', cap: '#e4e0d4', trim: '#245c40', lens: '#a87c30', strap: '#1c3c2c', gloves: '#24282a', boots: '#24282a', buckles: '#c8a02c', buff: '#1c3c2c', pack: '#a02c20', bulk: 1.08 } },
  abuela: { skis: '#6c3c5c', mark: '#e0d4dc', wear: { id: 'nieves', jacket: jumper('#643450', '#e4dcd0', '#b8985c'), trousers: salopette('#2c2834', '#201c28'), skin: '#e0b498', hair: '#d8dadc', bun: true, head: 'band', cap: '#643450', trim: '#e4dcd0', lens: '#8c7c4c', strap: '#e4dcd0', gloves: '#e4dcd0', buff: '#643450', boots: '#6c4430', buckles: '#c8a45c' } },
  reno: { skis: '#5c7c3c', mark: '#e4dcc0', wear: { id: 'iker', jacket: parka({ base: '#983420', yoke: '#983420', arm: '#4c3828', low: '#4c3828' }), trousers: salopette('#8c7450', '#4c3828'), skin: '#8c5c40', hair: '#1c1614', beard: '#241c18', head: 'beanie', cap: '#5c6c3c', trim: '#3c4428', lens: '#a08430', strap: '#3c4428', gloves: '#4c3828', boots: '#3c4428', buff: '#c89c4c', pack: '#4c4434' } },
  astronauta: { skis: '#c85c24', mark: '#e8e8e4', wear: { id: 'sofia', jacket: parka({ base: '#d8d8d4', yoke: '#8c949c', arm: '#8c949c', zip: '#c85c24' }, (ctx, back) => { sides(ctx, () => area(ctx, '#c85c24', [[0.135, 1.2], [0.3, 1.2], [0.3, 1.11], [0.128, 1.11]])); if (back) digits(ctx, '03', 0, 1.13, 0.07, '#3c4248'); }), trousers: salopette('#d0d0cc', '#8c949c', '#c85c24'), skin: '#d0a084', hair: '#3c2418', tail: true, head: 'helmet', cap: '#e4e4e0', trim: '#c85c24', lens: '#c87c2c', strap: '#3c4248', gloves: '#c85c24', boots: '#e4e4e0', buckles: '#c85c24', buff: '#3c4248', pack: '#8c949c' } },
  dorado: { skis: '#a87c28', mark: '#f0e4c0', wear: { id: 'campeon', race: true, ...speedsuit('#ac7c24', '#1c1e20', '#ecdcac', '1'), skin: '#c89070', hair: '#1c1614', head: 'helmet', cap: '#c08c2c', trim: '#1c1e20', lens: '#d0a040', strap: '#1c1e20', gloves: '#1c1e20', buff: '#1c1e20', boots: '#c08c2c' } },
};
/** Quienes también bajan por la pista. */
export const OTHERS: readonly Rider[] = [
  { skis: '#3c5c8c', mark: '#e4e4e0', wear: { id: 'pista-1', jacket: parka({ base: '#2c6454', yoke: '#d0d4d0', arm: '#24282c' }), trousers: salopette('#2c2e34', '#1c1e22'), skin: '#c89478', hair: '#2c2018', head: 'helmet', cap: '#d0d4d0', trim: '#2c6454', lens: '#5c4c34', strap: '#24282c', gloves: '#24282c', buff: '#24282c', boots: '#24282c' } },
  { skis: '#8c2c24', mark: '#e4e4e0', wear: { id: 'pista-2', jacket: parka({ base: '#54606c', yoke: '#c09c44', arm: '#34383c' }), trousers: salopette('#34383c', '#24282c'), skin: '#8c5c40', hair: '#1c1614', head: 'beanie', cap: '#c09c44', trim: '#34383c', lens: '#34383c', strap: '#24282c', gloves: '#34383c', buff: '#c09c44', boots: '#c4c8c8', pack: '#34383c' } },
  { skis: '#24282a', mark: '#c8a444', wear: { id: 'pista-3', jacket: parka({ base: '#2c5484', yoke: '#1c2c44', arm: '#1c2c44' }), trousers: salopette('#1c2430', '#141a22'), skin: '#d0a084', hair: '#6c4828', tail: true, head: 'helmet', cap: '#1c2c44', trim: '#c8a444', lens: '#a87c34', strap: '#24282c', gloves: '#24282c', buff: '#1c2c44', boots: '#d4d4cc' } },
  { skis: '#c8a444', mark: '#24282a', wear: { id: 'pista-4', jacket: parka({ base: '#a04c50', yoke: '#d8d4cc', arm: '#5c3034' }), trousers: salopette('#c0bcb4', '#8c8880'), skin: '#d8ac90', hair: '#8c5c34', tail: true, head: 'beanie', cap: '#d8d4cc', trim: '#a04c50', lens: '#5c3c34', strap: '#5c3034', gloves: '#5c3034', boots: '#e4e4e0', buff: '#d8d4cc' } },
];

/** Esquí con cintura, espátula levantada, cantos de acero y fijación. */
function ski({ skis, mark, wear }: Rider): { board: Piece; metal: Piece } {
  const geometry = new BoxGeometry(0.1, 0.02, 1.78, 2, 1, 40);
  const spots = geometry.getAttribute('position');
  for (let i = 0; i < spots.count; i++) {
    const t = -spots.getZ(i) / 0.89;
    const tip = clamp((t - 0.72) / 0.28, 0, 1);
    const tail = clamp((-t - 0.9) / 0.1, 0, 1);
    spots.setX(i, spots.getX(i) * (0.72 + t * t * 0.42) * Math.sqrt(1 - 0.94 * clamp((t - 0.9) / 0.1, 0, 1) ** 2) * (1 - tail ** 3 * 0.25));
    spots.setY(i, spots.getY(i) + tip ** 1.8 * 0.125 + tail ** 2 * 0.03);
  }
  geometry.computeVertexNormals();
  const dark = '#16191c';
  return {
    board: join([piece(geometry, { color: skis }), ...[[-0.6, 0.2, 0.03], [-0.42, 0.06, 0.05], [0.56, 0.3, 0.03], [0.36, 0.05, 0.05]].map(([z, long, wide]) => slab(wide!, 0.003, long!, 0.001, { at: [0, 0.0112, z!], color: mark })),
      slab(0.066, 0.018, 0.42, 0.006, { at: [0, 0.018, -0.02], color: dark }), slab(0.07, 0.045, 0.075, 0.012, { at: [0, 0.042, -0.225], color: dark }), slab(0.062, 0.022, 0.05, 0.008, { at: [0, 0.066, -0.2], color: wear.trim }), slab(0.066, 0.05, 0.085, 0.012, { at: [0, 0.046, 0.175], color: dark }), slab(0.04, 0.05, 0.05, 0.01, { at: [0, 0.085, 0.185], turn: [-0.5, 0, 0], color: wear.trim })]),
    metal: join([...[-1, 1].map((k) => slab(0.004, 0.006, 1.2, 0.001, { at: [k * 0.038, -0.008, 0] })), ...[-1, 1].map((k) => rod(0.004, 0.004, 0.1, { at: [k * 0.045, 0.03, 0.12], turn: [Math.PI / 2, 0, 0] }, 6))]),
  };
}
const both = <T>(make: (k: -1 | 1) => T): [T, T] => [make(-1), make(1)];

/** Quien baja, de cara a -z. */
export class Skier {
  readonly group = new Group();
  private readonly spin = new Group();
  private readonly body = new Group();
  private readonly person: Person;
  private readonly skis: Group[];
  private readonly poles: Group[];
  readonly helmet = new Group();
  readonly jet = new Group();

  constructor(look: string | Rider) {
    const rider = typeof look === 'string' ? (RIDERS[look] ?? RIDERS.clasico!) : look;
    this.person = new Person(rider.wear);
    const gloss = new MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15, vertexColors: true });
    const steel = new MeshStandardMaterial({ color: '#c0c4c8', roughness: 0.35, metalness: 0.8, vertexColors: true });
    const add = (parent: Group, geometry: Piece, material: Material) => { const mesh = new Mesh(geometry, material); mesh.castShadow = true; parent.add(mesh); return mesh; };
    const hang = () => { const one = new Group(); this.body.add(one); return one; };
    const { board, metal } = ski(rider);
    this.skis = both(() => { const one = hang(); add(one, board, gloss); add(one, metal, steel); return one; });
    const shaft = join([rod(0.0085, 0.0065, 1.1, { at: [0, -0.47, 0] }, 10), rod(0.004, 0.001, 0.04, { at: [0, -1.04, 0], turn: [Math.PI, 0, 0] }, 8)]);
    const grip = join([rod(0.0155, 0.0135, 0.13, { at: [0, 0.01, 0], color: '#16191c' }, 12), rod(0.021, 0.018, 0.022, { at: [0, 0.082, 0], color: rider.skis }, 14), turned([[0.008, -0.955], [0.03, -0.965], [0.042, -0.975], [0.03, -0.97], [0.008, -0.985]], { color: '#16191c' }, 14), ring(0.03, 0.004, { at: [0, 0.035, 0.035], scale: [0.4, 1.3, 1], turn: [0, Math.PI / 2, 0], color: '#16191c' })]);
    this.poles = both(() => { const one = hang(); add(one, shaft, steel); add(one, grip, gloss); return one; });
    // Casco del potenciador, por encima de lo que lleve puesto.
const [gold, dark]: [Tone, Tone] = [tone('#c89024'), tone('#1c1e20')];
    add(this.helmet, tinted(helmet(), (x, y, z) => ((Math.abs(x) > 0.076 && y < 0.012 && z > -0.03 && z < 0.055) || Math.abs(x) < 0.012 ? dark : gold)), gloss);
    this.helmet.scale.setScalar(1.02);
    this.person.head.add(this.helmet);
    add(this.jet, join([-1, 1].flatMap((k) => [rod(0.07, 0.07, 0.42, { at: [k * 0.09, 0.26, 0.25] }), turned([[0.07, 0], [0.05, 0.07], [0, 0.1]], { at: [k * 0.09, 0.47, 0.25] }), turned([[0.066, -0.09], [0.04, 0]], { at: [k * 0.09, 0.05, 0.25] })])), steel);
    add(this.jet, join([-1, 1].map((k) => spike(0.05, 0.5, { at: [k * 0.09, -0.28, 0.25], turn: [Math.PI, 0, 0] }))), new MeshBasicMaterial({ color: new Color('#ff9a40').multiplyScalar(4) })).castShadow = false;
    this.person.torso.add(this.jet);
    this.body.add(this.person.group);
    this.body.position.y = -0.95;
    this.spin.add(this.body);
    this.group.add(this.spin);
    this.group.scale.setScalar(1.18);
    this.helmet.visible = this.jet.visible = false;
  }

  /** `lean` a los lados, `air` de 0 a 1 en el aire, `trick` de 0 a 1 durante la pirueta. */
  pose({ lean, air, tuck, trick, kind, time, fallen }: { lean: number; air: number; tuck: number; trick: number; kind: number; time: number; fallen: number }) {
    // El casco del potenciador sustituye al gorro, y el cohete a la mochila.
    this.person.hat.visible = !this.helmet.visible;
    this.person.pack.visible = !this.jet.visible;
    const turn = trick * Math.PI * 2;
    const swell = Math.sin(trick * Math.PI);
    const ride = 1 - air;
    this.spin.position.y = 0.95 + (kind === 0 ? swell * 0.3 : 0);
    this.spin.rotation.set(kind === 0 ? turn : kind === 3 ? -swell * 1.3 : 0, (kind === 1 || kind === 2 ? turn : 0) + fallen * 7, (kind === 2 ? swell * 1.1 : 0) + lean * 0.62 * ride, 'YXZ');
    if (fallen > 0) this.spin.rotation.x = -Math.sin(fallen * Math.PI) * 1.3;
    const grab = kind === 0 ? swell : 0;
    const flat = kind === 3 ? swell : 0;
    const hard = Math.min(1, Math.abs(lean));
    const crouch = clamp((0.34 + tuck * 0.5 - hard * 0.12) * (1 - air * 0.55) + grab * 0.8, 0, 1);
    const jolt = (Math.sin(time * 15) * 0.006 + Math.sin(time * 23) * 0.004) * ride;
    const hipY = 0.87 - crouch * 0.3 - hard * 0.07 * ride + flat * 0.06 + jolt;
    const hipZ = 0.13 + crouch * 0.16 - flat * 0.1;
    // Al girar, el pie de dentro se adelanta y se recoge; el de fuera empuja casi estirado.
    const inner = (k: number) => Math.max(0, k * -lean);
    const feet = both((k): Triple => [k * (0.125 + air * 0.03 + flat * 0.12), 0.05 + inner(k) * 0.17 * ride + air * 0.07 + jolt * 0.4, k * lean * 0.14 - air * 0.03]);
    // Se abre en el aire y al caer; a mucha velocidad junta las manos delante de la cara.
    const wide = clamp(air * 0.6 + (kind > 0 ? swell * 0.6 : 0) + fallen, 0, 1);
    const egg = clamp(tuck * 1.5 - 0.6 - hard - wide, 0, 1);
    const hands = both((k): Triple => [k * (0.27 + hard * 0.05 + wide * 0.26 - egg * 0.19) + lean * 0.03, hipY + 0.1 + crouch * 0.03 + egg * 0.13 + wide * 0.24 + flat * 0.4 + inner(-k) * 0.05 - inner(k) * 0.02, hipZ - 0.5 - crouch * 0.12 - egg * 0.06 + wide * 0.26 - flat * 0.4]);
    const pitch = 0.46 + crouch * 0.62 - air * 0.16 - flat * 0.3;
    const swing = both((k): Triple => [-0.72 - crouch * 0.42 - egg * 0.12 + wide * 0.25 + inner(k) * 0.5, 0, k * (0.1 + wide * 0.32 - egg * 0.06)]);
    this.poles.forEach((pole, i) => { pole.position.set(...hands[i]!); pole.rotation.set(...swing[i]!, 'YXZ'); });
    const grips = both((k): Triple => { const [x, , z] = swing[k < 0 ? 0 : 1]!; return [-Math.sin(z), Math.cos(z) * Math.cos(x), Math.cos(z) * Math.sin(x)]; });
    // El tronco se queda más derecho que las piernas y mira a la bajada.
    this.person.pose({ hip: [lean * -0.13 * ride, hipY, hipZ], lean: [pitch, lean * 0.34, -lean * 0.4 * ride], hands, feet, look: [crouch * 0.08 - air * 0.1, lean * 0.2], knees: 0.05 - lean * 0.02, elbows: 0.62 }, grips, 0.5 + tuck * 0.7 + Math.sin(time * 11) * 0.09 + air * 0.4);
    this.skis.forEach((one, i) => {
      const [x, y, z] = feet[i]!;
      one.position.set(x, y - 0.05, z + 0.02);
      one.rotation.set(air * 0.14 + grab * 0.2, (i ? -1 : 1) * (air * 0.05 + flat * 0.3), 0);
    });
  }
}
