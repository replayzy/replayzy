import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Material } from 'three';
import { clamp } from '@/game-kit/math';
import { helmet, join, Person, piece, ring, rod, slab, spike, tinted, tone, turned } from '@/game-kit/studio';
import type { Piece, Print, Tone, Triple, Wear } from '@/game-kit/studio';
import { Drag, pulse, smooth, Spring, waver, whirl } from './motion';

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

/** Lo que le pasa a quien baja en este momento. */
export interface Ride {
  /** Cuánto se inclina a los lados. */
  lean: number;
  /** De erguido (0) a encogido por la velocidad (1). */
  tuck: number;
  time: number;
  slope?: number;
  /** Metros bajados: los baches salen de aquí. */
  travel?: number;
  speed?: number;
  /** Altura sobre la nieve y velocidad con la que sube. */
  y?: number;
  vy?: number;
  /** De 0 a 1 durante la pirueta. */
  trick?: number;
  kind?: number;
  /** De 1 a 0 desde el golpe hasta estar de pie. */
  fallen?: number;
  /** De 0 a 1, lo cerca que viene el alud. */
  chased?: number;
  /** Baja paseando, sin remar ni mirar atrás. */
  idle?: boolean;
}

/** El peso de cada parte del cuerpo. Quien es más grande se mueve más despacio. */
const weights = (quick: number) => ({
  edge: new Spring(20 * quick, 0.85), hips: new Spring(13 * quick, 0.62), chest: new Spring(8.5 * quick, 0.55), look: new Spring(15, 0.8), glance: new Spring(9, 0.8),
  load: new Spring(11.5 * quick, 0.45), nod: new Spring(12 * quick, 0.4), crouch: new Spring(15 * quick, 0.7), pitch: new Spring(12 * quick, 0.6), twist: new Spring(12 * quick, 0.55),
  air: new Spring(20, 0.9), down: new Spring(17, 0.6), across: new Spring(11, 0.75), row: new Spring(9, 1), hair: new Spring(9, 0.3),
  feet: [new Drag(30, 0.8), new Drag(27, 0.8)] as const, soles: [new Drag(22, 0.6), new Drag(19, 0.6)] as const,
  hands: [new Drag(17 * quick, 0.62), new Drag(15 * quick, 0.58)] as const, poles: [new Drag(12, 0.42), new Drag(10.5, 0.4)] as const,
});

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
  private readonly move: ReturnType<typeof weights>;
  private readonly seed: number;
  private readonly race: boolean;
  /** De 0 a 1: esquía a la antigua, más erguida. */
  private readonly old: number;
  private was = { up: false, vy: 0, fallen: 0 };
  private stunt = { kind: -1, t: 0 };
  private last = -Infinity;
  private settling = false;
  private slope = 0;
  /** Hacia qué lado carga el giro, y hacia cuál se cae. */
  private edge = 0;
  private side = 1;
  /** Segundos desde el último cambio de canto, y bajando en recto. */
  private plant = 9;
  private calm = 0;
  /** Lo que queda del último aterrizaje, y por dónde va el remo. */
  private brace = 0;
  private stroke = 0;

  constructor(look: string | Rider) {
    const rider = typeof look === 'string' ? (RIDERS[look] ?? RIDERS.clasico!) : look;
    this.person = new Person(rider.wear);
    this.race = rider.wear.race ?? false;
    this.old = rider.wear.id === 'nieves' ? 1 : 0;
    this.seed = [...rider.wear.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 97;
    this.move = weights((this.race ? 1.12 : 1) / (rider.wear.bulk ?? 1) ** 2);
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

  /** Coloca el cuerpo según lo que pasa en la bajada. Cada parte llega a su tiempo: mira la cabeza, giran las piernas, y tronco y brazos van detrás. */
  pose({ lean, tuck, time, slope = 0, travel = 0, speed = 16, y = 0, vy = 0, trick = 0, kind = -1, fallen = 0, chased = 0, idle = false }: Ride) {
    // El casco del potenciador sustituye al gorro, y el cohete a la mochila.
    this.person.hat.visible = !this.helmet.visible;
    this.person.pack.visible = !this.jet.visible;
    const gap = time - this.last;
    const fresh = gap < 0 || gap > 0.5;
    const dt = fresh ? 0 : Math.min(gap, 0.05);
    this.last = time;
    const { seed, race, old, move } = this;
    const flying = this.jet.visible;
    const up = y > 0.02;

    // Lo que acaba de pasar: despegar, aterrizar, caerse o cambiar de canto.
    if (!fresh) {
      if (up && !this.was.up) move.load.speed += 1.5;
      if (!up && this.was.up && fallen === 0) {
        const hit = clamp(-this.was.vy / 11, 0.25, 1);
        move.load.speed -= 1.4 + hit * 4.4;
        move.nod.speed += 1.5 + hit * 3;
        this.brace = 0.25 + hit * 0.75;
      }
      if (fallen > 0 && this.was.fallen === 0) this.side = lean === 0 ? -this.side : -Math.sign(lean);
      if (!up && fallen === 0 && Math.abs(lean) > 0.14 && Math.sign(lean) !== this.edge) {
        this.edge = Math.sign(lean);
        this.plant = 0;
      }
    }
    this.was = { up, vy: up ? vy : 0, fallen };
    this.plant += dt;
    this.brace = Math.max(0, this.brace - dt * 2.2);
    this.calm = Math.abs(lean) < 0.12 && !up && fallen === 0 ? this.calm + dt : 0;

    // Una pirueta que toca suelo casi hecha se termina, no se corta.
    if (trick > 0) this.stunt = { kind, t: trick };
    else if (this.stunt.t > 0) this.stunt.t = this.stunt.t + dt * 4.5 >= 1 ? 0 : this.stunt.t + dt * 4.5;
    const stunt = this.stunt.t;
    const doing = (which: number) => stunt > 0 && this.stunt.kind === which;
    const swell = pulse(stunt, 0.04, 0.45, 0.96);
    const [flip, full, cork, hero] = [doing(0) ? swell : 0, doing(1) ? swell : 0, doing(2) ? swell : 0, doing(3) ? swell : 0];
    const turn = stunt > 0 ? whirl(stunt) * Math.PI * 2 : 0;
    // Los hombros empiezan la vuelta y tiran del resto.
    const wind = full || cork || doing(1) || doing(2) ? pulse(stunt, 0.05, 0.24, 0.6) * 0.55 - pulse(stunt, 0, 0.07, 0.16) * 0.35 - pulse(stunt, 0.6, 0.84, 1) * 0.3 : 0;

    // Aire: recoge las piernas arriba y las estira para buscar la nieve.
    const air = move.air.to(up ? clamp(y / 0.7, 0.35, 1) : 0, dt);
    const land = up && !flying && vy < 0 ? 1 - smooth((vy + Math.sqrt(vy * vy + 34 * y)) / 17 / 0.26) : 0;
    const float = up && !flying ? clamp(1 - Math.abs(vy) / 7, 0, 1) * (1 - land) : 0;
    const ride = clamp(1 - air, 0, 1);

    // Giro: cantos, cadera, tronco y cabeza van cada uno a su ritmo.
    const edge = move.edge.to(lean, dt);
    const hips = move.hips.to(lean, dt);
    const chest = move.chest.to(lean, dt);
    const press = Math.min(1, Math.abs(hips));
    // Entre giro y giro se estira y se aligera; dentro del arco se hunde.
    const change = clamp(Math.abs(move.hips.speed) * 0.26 * (1 - press * 0.8), 0, 1) * ride;
    // Cuanto más aguanta la curva, más se mete en ella y más se vuelve el pecho hacia el valle.
    const deep = press * smooth(this.plant / 0.8) * ride;
    // Ni en recto se queda quieto: reparte el peso, sube, baja y corrige.
    const sway = waver(time * 0.75, seed + 70) * ride * (1 - press * 0.5);
    const settle = waver(time * 0.55, seed + 71) * ride;

    // La cabeza mira antes a donde va. Bajando recto, a veces mira atrás por si viene el alud.
    const glance = this.calm > 1.1 && !idle ? pulse((time * 0.17 + seed * 0.37) % 1, 0, 0.055, 0.15) * (0.35 + chased * 0.65) : 0;
    const back = move.glance.to(glance * (seed % 2 ? -1 : 1), dt);
    const look = move.look.to(clamp(lean * 1.15 - hips * 0.55, -0.7, 0.7) + waver(time * 0.6, seed + 3) * 0.1 * ride, dt);

    // Caída: se va de lado, resbala con los esquís cruzados, se empuja y se levanta.
    const gone = fallen > 0 ? 1 - fallen : 1;
    const drop = fallen > 0 && gone < 0.58 ? 1 : 0;
    const down = move.down.to(drop, dt);
    const across = move.across.to(fallen > 0 && gone < 0.74 ? 1 : 0, dt);
    const flung = fallen > 0 ? pulse(gone, 0, 0.16, 0.6) : 0;
    const push = fallen > 0 ? pulse(gone, 0.42, 0.66, 1) : 0;
    const lying = clamp(down, 0, 1);

    // Baches: cada pie va por su lado y las rodillas se lo tragan.
    const rough = (0.4 + clamp(speed / 24, 0, 1) * 0.6) * ride * (1 - lying);
    const bumps = both((k) => waver(travel * 0.42 + k * 0.18, seed + k) * 0.6 + waver(travel * 1.1, seed + 20 + k * 3) * 0.4);
    const climb = dt > 0 ? clamp((slope - this.slope) / dt, -2, 2) : 0;
    this.slope = slope;
    const load = move.load.to((-climb * 0.09 + (bumps[0] + bumps[1]) * 0.03 * rough) * ride, dt);
    const nod = move.nod.to(climb * 0.05 * ride, dt);

    // Despacio y en recto, rema con los dos bastones para coger velocidad.
    const rowing = move.row.to(!idle && speed < 12.6 && ride > 0.95 && fallen === 0 && Math.abs(lean) < 0.25 ? 1 : 0, dt);
    this.stroke = rowing > 0.04 ? (this.stroke + dt * 1.25) % 1 : 0;
    const reach = rowing * (1 - smooth(this.stroke / 0.52) + smooth((this.stroke - 0.56) / 0.44));
    const shove = rowing * pulse(this.stroke, 0.04, 0.32, 0.72);

    const low = clamp(tuck + (race ? 0.16 : 0) - old * 0.3, 0, 1);
    const crouch = move.crouch.to(clamp((0.32 + low * 0.5 + deep * 0.26 - change * 0.62 + settle * 0.13) * (1 - air * 0.45) + float * 0.3 - land * 0.3 + (flip + full * 0.8) * 0.75 + cork * 0.35 - hero * 0.5 + shove * 0.22 + lying * 0.25 + push * 0.35, 0, 1.15), dt);
    const hipY = clamp(0.885 - crouch * 0.31 - deep * 0.05 + hero * 0.06 + load + waver(time * 0.45, seed) * 0.006, 0.42, 0.955);
    const hipZ = 0.12 + crouch * 0.17 - hero * 0.1 - load * 0.25;

    this.spin.position.y = 0.95 + flip * 0.3 - lying * 0.6 + Math.max(0, down - 1) * 0.5;
    this.spin.rotation.set(
      (doing(0) ? turn : 0) - hero * 1.3 + (up && !flying ? clamp(vy * 0.018, -0.16, 0.14) : 0) * (stunt > 0 ? 0 : 1) - flung * 0.55 - (flying ? 0.42 + waver(time * 1.1, seed + 80) * 0.12 : 0) * air,
      (doing(1) || doing(2) ? turn : 0) + this.side * across * 1.3,
      cork * 1.05 + hero * waver(time * 3, seed) * 0.12 + (edge * (0.54 + deep * 0.12) + sway * 0.035) * ride * (1 - lying) + this.side * lying * 1.22 + waver(time * 1.7, seed + 5) * (flying ? 0.16 : 0.05) * air, 'YXZ');

    // Al girar, el pie de dentro se adelanta y se recoge; el de fuera empuja casi estirado.
    const inner = (k: number) => Math.max(0, k * -edge);
    const kick = (k: number) => waver(time * 2.1, seed + 30 + k * 2);
    const feet = both((k): Triple => move.feet[k < 0 ? 0 : 1].to([
      k * (0.122 + change * 0.02 + air * 0.025 + hero * 0.13 + lying * 0.05) + flung * k * 0.08,
      0.05 + inner(k) * 0.17 * ride + bumps[k < 0 ? 0 : 1] * 0.02 * rough + air * 0.05 + float * (0.14 + k * 0.012) + full * 0.12 + air * kick(k) * 0.03 + lying * (k === this.side ? 0 : 0.16) + flung * (0.1 + kick(k) * 0.16),
      k * edge * 0.14 + k * sway * 0.045 - air * 0.03 + hero * (0.12 + k * 0.05) + air * kick(-k) * (flying ? 0.13 : 0.05) + (flying ? air * 0.12 : 0) + flung * k * 0.2 - shove * 0.03 + cork * k * 0.12], dt));
    const soles = both((k): Triple => move.soles[k < 0 ? 0 : 1].to([
      up && !flying ? clamp(vy * 0.045, -0.24, 0.26) * (1 - swell) * (1 - land * 0.6) + air * 0.05 + flip * 0.25 + kick(k) * 0.06 : flying ? 0.12 + kick(k) * 0.05 : bumps[k < 0 ? 0 : 1] * 0.022 * rough + flung * kick(k) * 0.5,
      -k * (air * 0.04 + hero * 0.14 + rowing * 0.05) + kick(-k) * 0.05 * air + flung * kick(k + 4) * 0.45,
      k * cork * 0.12 + kick(k) * 0.05 * air], dt));

    // Se abre en el aire para no perder el equilibrio; a mucha velocidad junta las manos delante de la cara.
    const wide = clamp(air * 0.45 + this.brace * 0.7 + land * 0.35 + cork * 0.6 + hero * 0.5 - full * 0.45, 0, 1.1);
    const egg = clamp(low * 1.5 - 0.6 - press - wide - change - Math.abs(back) - rowing, 0, 1);
    const hands = both((k): Triple => {
      const i = k < 0 ? 0 : 1;
      // El bastón de dentro se clava al empezar el giro.
      const stab = k === -this.edge ? pulse(this.plant, 0, 0.13, 0.42) * ride * (1 - lying) * (race ? 0.4 : 1) : 0;
      const wave = air * waver(time * 1.5, seed + 40 + k * 2);
      const goal: Triple = [
        k * (0.27 + press * 0.05 + wide * 0.26 - egg * 0.19 + change * 0.1) + hips * 0.05 + waver(time * 0.7, seed + 50 + k) * 0.014,
        hipY + 0.1 + crouch * 0.03 + egg * 0.13 + wide * 0.24 + hero * 0.4 + inner(-k) * 0.07 - inner(k) * 0.03 + stab * 0.08 + wave * 0.12 + reach * 0.16 - shove * 0.24 + k * cork * 0.3 - flip * 0.12 + waver(time * 0.9, seed + 60 + k) * 0.012,
        hipZ - 0.5 - crouch * 0.12 - egg * 0.06 + wide * 0.26 - hero * 0.45 - stab * 0.14 - reach * 0.08 + shove * 0.8 + wave * 0.1 + k * cork * 0.16 - inner(-k) * 0.05];
      // En el 360, una mano agarra el esquí y la otra equilibra.
      const grab = k === 1 ? full : 0;
      const free = k === -1 ? full : 0;
      const foot = feet[i];
      const mix = (from: number, to: number, t: number) => from + (to - from) * t;
      const arm: Triple = [mix(goal[0], foot[0] + 0.1, grab) - free * 0.22, mix(goal[1], foot[1] + 0.16, grab) + free * 0.3, mix(goal[2], foot[2] - 0.12, grab) + free * 0.22];
      // En la caída un brazo busca la nieve y el otro sale volando; luego los dos empujan.
      const under = k === this.side ? -1 : 1;
      const spill: Triple = [k * (0.46 + flung * 0.1), hipY + 0.28 + under * 0.1 + flung * (0.2 + kick(k) * 0.25), hipZ - 0.28 - flung * 0.2 + kick(k + 8) * 0.14 * flung];
      const shoveUp: Triple = [k * 0.34, hipY - 0.12, hipZ - 0.34];
      const loose = Math.max(lying, flung);
      return move.hands[i].to([0, 1, 2].map((j) => mix(mix(arm[j]!, spill[j]!, loose), shoveUp[j]!, push * 0.7)) as unknown as Triple, dt);
    });
    // Los bastones cuelgan: la punta llega siempre después que la mano.
    const swing = both((k): Triple => {
      const i = k < 0 ? 0 : 1;
      const stab = k === -this.edge ? pulse(this.plant, 0, 0.12, 0.34) * ride * (1 - lying) * (race ? 0.35 : 1) : 0;
      return move.poles[i].to([-0.72 - crouch * 0.42 - egg * 0.12 + wide * 0.25 + inner(k) * 0.3 + stab * 0.95 + reach * 0.75 - shove * 0.45 - hero * 0.3 - (k === 1 ? full * 0.5 : 0) + air * kick(k) * 0.2 + flung * kick(k + 6) * 0.9 + this.brace * 0.2, 0,
        k * (0.1 + wide * 0.32 - egg * 0.06 + lying * 0.5) + (hips - chest) * 0.25 + flung * kick(k + 9) * 0.5], dt);
    });
    this.poles.forEach((pole, i) => { pole.position.set(...hands[i]!); pole.rotation.set(...swing[i]!, 'YXZ'); });
    const grips = both((k): Triple => { const [x, , z] = swing[k < 0 ? 0 : 1]!; return [-Math.sin(z), Math.cos(z) * Math.cos(x), Math.cos(z) * Math.sin(x)]; });

    const pitch = move.pitch.to(0.44 + crouch * 0.6 - old * 0.1 - change * 0.2 - air * 0.14 - hero * 0.3 + shove * 0.42 - reach * 0.12 + land * 0.1 - flung * 0.3 + push * 0.25, dt) + nod * 0.5;
    const twist = move.twist.to(chest * (0.42 - deep * 0.7) + wind + back * 0.4 + waver(time * 0.8, seed + 12) * 0.03, dt);
    this.person.pose({
      hip: [hips * -0.14 * ride - sway * 0.035, hipY, hipZ],
      lean: [pitch, twist, -chest * (0.34 + deep * 0.16) * ride - sway * 0.05 - this.side * lying * 0.45 + air * waver(time * 1.3, seed + 16) * 0.08 * (1 - swell)],
      hands, feet, soles,
      look: [crouch * 0.08 - air * 0.06 - land * 0.28 + nod * 0.6 + (doing(0) ? pulse(stunt, 0, 0.16, 0.4) * 0.5 : 0) + lying * 0.3 + waver(time * 0.5, seed + 18) * 0.04, look + back * 0.95 + (wind > 0 ? wind * 0.7 : 0)],
      knees: both((k) => 0.05 + inner(k) * 0.16 - inner(-k) * 0.05 + this.brace * 0.1 + air * 0.06 + lying * 0.2),
      elbows: both((k) => 0.62 + wide * 0.12 + k * waver(time * 0.6, seed + 24) * 0.06 + reach * 0.1 - shove * 0.4),
    }, grips, move.hair.to(0.4 + low * 0.6 + waver(time * 2.3, seed + 26) * 0.14 + waver(time * 5.1, seed + 27) * 0.07 + (up ? clamp(-vy * 0.05, -0.25, 0.25) : 0), dt) - load * 1.2);
    this.skis.forEach((one, i) => {
      one.rotation.set(...soles[i]!);
      one.position.set(0, -0.05, 0.02).applyEuler(one.rotation);
      one.position.x += feet[i]![0];
      one.position.y += feet[i]![1];
      one.position.z += feet[i]![2];
    });
    if (!fresh || this.settling) return;
    // La primera vez, directamente en su sitio y sin vaivén.
    this.settling = true;
    for (let i = 1; i <= 50; i++) this.pose({ lean, tuck, slope, travel, speed: 16, idle, time: time - (50 - i) * 0.03 });
    this.settling = false;
  }
}
