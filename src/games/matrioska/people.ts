import { clamp } from '@/game-kit/math';
import { Drag, Person, pulse, smooth, Spring, waver } from '@/game-kit/studio';
import type { Print, Triple, Wear } from '@/game-kit/studio';

type Pen = CanvasRenderingContext2D;
type Line = readonly (readonly [number, number])[];
const SEAM = 'rgb(12 10 8 / .5)';
const fill = (ctx: Pen, color: string) => { ctx.fillStyle = color; ctx.fillRect(-1, 0, 2, 2); };
const area = (ctx: Pen, color: string, points: Line) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.fill(); };
const line = (ctx: Pen, color: string, width: number, points: Line) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
const sides = (ctx: Pen, draw: () => void) => { for (const k of [-1, 1]) { ctx.save(); ctx.scale(k, 1); draw(); ctx.restore(); } };
const sleeves = (ctx: Pen, draw: () => void) => sides(ctx, () => { ctx.save(); ctx.translate(0.185, 1.31); ctx.rotate(Math.atan2(-0.463, 0.366)); draw(); ctx.restore(); });
const dot = (ctx: Pen, color: string, x: number, y: number, r: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

/** Abrigo de paño: solapas, botones, bolsillos y puños. */
const coat = (base: string, dark: string, button: string, inside = '#c8c0b0'): Print => (ctx, back) => {
  fill(ctx, base);
  sleeves(ctx, () => { line(ctx, SEAM, 0.004, [[0.45, -0.12], [0.45, 0.12]]); dot(ctx, button, 0.48, -0.02, 0.007); });
  if (back) { line(ctx, SEAM, 0.004, [[0, 0.78], [0, 1.44]]); area(ctx, dark, [[-0.11, 1.03], [0.11, 1.03], [0.11, 1.065], [-0.11, 1.065]]); return; }
  area(ctx, inside, [[-0.05, 1.5], [0.05, 1.5], [0, 1.26]]);
  sides(ctx, () => { area(ctx, dark, [[0.045, 1.49], [0.115, 1.43], [0.1, 1.33], [0.006, 1.23]]); area(ctx, dark, [[0.07, 0.95], [0.155, 0.96], [0.155, 0.985], [0.07, 0.975]]); });
  line(ctx, SEAM, 0.004, [[0.02, 0.78], [0.02, 1.24]]);
  for (const y of [0.86, 0.98, 1.1, 1.2]) dot(ctx, button, -0.008, y, 0.011);
};
/** Jersey de ochos con cenefa. */
const knit = (base: string, band: string, spot: string): Print => (ctx) => {
  fill(ctx, base);
  for (let y = 0.78; y < 1.48; y += 0.013) line(ctx, 'rgb(0 0 0 / .13)', 0.004, [[-0.3, y], [0.3, y]]);
  const frieze = (x0: number, x1: number, y: number) => { ctx.fillStyle = band; ctx.fillRect(x0, y, x1 - x0, 0.075); for (let x = x0 + 0.02; x < x1; x += 0.036) { area(ctx, spot, [[x - 0.013, y + 0.037], [x, y + 0.06], [x + 0.013, y + 0.037], [x, y + 0.014]]); dot(ctx, spot, x + 0.018, y + 0.037, 0.004); } };
  frieze(-0.3, 0.3, 1.18);
  frieze(-0.3, 0.3, 0.86);
  sleeves(ctx, () => { ctx.fillStyle = band; ctx.fillRect(0.16, -0.12, 0.06, 0.24); ctx.fillStyle = spot; for (let v = -0.1; v < 0.1; v += 0.03) ctx.fillRect(0.182, v, 0.014, 0.014); ctx.fillStyle = 'rgb(0 0 0 / .2)'; ctx.fillRect(0.48, -0.12, 0.012, 0.24); });
};
/** Anorak acolchado con cremallera. */
const parka = (base: string, dark: string, zip: string): Print => (ctx, back) => {
  fill(ctx, base);
  for (let y = 0.84; y < 1.42; y += 0.082) { line(ctx, 'rgb(0 0 0 / .32)', 0.006, [[-0.3, y], [0.3, y]]); line(ctx, 'rgb(255 255 255 / .1)', 0.008, [[-0.3, y - 0.013], [0.3, y - 0.013]]); }
  sleeves(ctx, () => { for (let x = 0.06; x < 0.5; x += 0.075) line(ctx, 'rgb(0 0 0 / .32)', 0.006, [[x, -0.12], [x, 0.12]]); });
  if (back) return;
  ctx.fillStyle = dark; ctx.fillRect(-0.016, 0.76, 0.032, 0.74);
  line(ctx, zip, 0.006, [[0, 0.78], [0, 1.47]]);
  sides(ctx, () => line(ctx, dark, 0.008, [[0.085, 0.96], [0.15, 0.88]]));
};
const trousers = (base: string): Print => (ctx) => { fill(ctx, base); sides(ctx, () => line(ctx, SEAM, 0.0035, [[0.055, 0.8], [0.125, 0.1]])); };

const base = { gloves: '#3c3028', boots: '#241c18', trousers: trousers('#2c2c30') };
/** Gente que se para en el puesto. */
export const PEOPLE: readonly Wear[] = [
  { ...base, id: 'dunia', jacket: coat('#742824', '#4c1a18', '#c0a468'), skin: '#cc9c7c', hair: '#c0bab0', bun: true, head: 'bare', cap: '#000', trim: '#000', buff: '#d0c4ac', gloves: '#742824', bulk: 1.08 },
  { ...base, id: 'ivan', jacket: parka('#a05c28', '#5c3418', '#c8c0b0'), skin: '#c89474', hair: '#7c3c1c', beard: '#8c4824', head: 'beanie', cap: '#2c4454', trim: '#243844', buff: '#2c4454' },
  { ...base, id: 'pavel', jacket: knit('#d0c8b4', '#2c4838', '#a03c2c'), skin: '#bc8868', hair: '#3c2c20', beard: '#40302a', head: 'cap', cap: '#54503c', trim: '#3c3828', buff: '#d0c8b4', bulk: 1.05 },
  { ...base, id: 'boris', jacket: coat('#6c685c', '#484438', '#2c2820', '#8c2c24'), skin: '#c0907c', hair: '#a8a49c', beard: '#b4b0a8', head: 'cap', cap: '#6c685c', trim: '#484438', buff: '#8c2c24', bulk: 1.12 },
  { ...base, id: 'niva', jacket: coat('#c8bca4', '#a09480', '#5c4838', '#7c3438'), skin: '#a87050', hair: '#1c1412', tail: true, head: 'beanie', cap: '#7c3438', trim: '#64282c', bobble: true, buff: '#7c3438' },
  { ...base, id: 'sasha', jacket: parka('#34444c', '#1c282c', '#a8b0b0'), skin: '#d0a084', hair: '#b08c54', tail: true, head: 'band', cap: '#c8c0b0', trim: '#8c3830', buff: '#c8c0b0' },
  { ...base, id: 'vera', jacket: knit('#284450', '#d0c4a8', '#8c3428'), skin: '#7c5038', hair: '#14100e', bun: true, head: 'bare', cap: '#000', trim: '#000', buff: '#284450', gloves: '#b08850' },
  { ...base, id: 'misha', jacket: coat('#3c5040', '#28382c', '#b09458'), skin: '#c89878', hair: '#5c4028', head: 'beanie', cap: '#b08c44', trim: '#8c6c30', buff: '#b08c44' },
];
export type Cast = Map<number, Person[]>;

/** Un cliente: llega andando, se apoya en el mostrador, elige y se lleva su muñeca. */
export class Guest {
  readonly person: Person;
  x: number;
  /** Muñeca que se lleva, y cuándo la cogió. */
  prize = 0;
  gone = -1;
  private last: number;
  private walk = 0;
  private readonly turn = new Spring(7, 0.8, Math.PI / 2);
  private readonly lean = new Spring(6, 0.6);
  private readonly sink = new Spring(9, 0.5);
  private readonly eager = new Spring(5, 0.7);
  private readonly look = [new Spring(6, 0.8), new Spring(6, 0.8)] as const;
  private readonly hands = [new Drag(11, 0.7), new Drag(9, 0.65)] as const;

  constructor(private readonly cast: Cast, readonly kind: number, x: number, private readonly seed: number) {
    const idle = cast.get(kind);
    this.person = idle?.pop() ?? new Person(PEOPLE[kind]!);
    this.x = this.last = x;
    this.hands[0].set([-0.24, 0.86, 0]);
    this.hands[1].set([0.24, 0.86, 0]);
  }

  /** `ready`: ya está hecha la que pide. Devuelve dónde lleva la muñeca, si la lleva. */
  pose(time: number, dt: number, ready: boolean): Triple {
    const { seed } = this;
    const speed = dt > 0 ? (this.x - this.last) / dt : 0;
    this.last = this.x;
    const pace = clamp(Math.abs(speed) / 3.2, 0, 1);
    this.walk += Math.abs(speed) * dt * 2.1;
    const carrying = this.gone >= 0;
    const taking = carrying ? smooth(this.gone / 0.3) : 0;
    const still = 1 - pace;
    const facing = this.turn.to(pace > 0.25 ? Math.PI / 2 : Math.PI + waver(time * 0.2, seed) * 0.16, dt);
    const swing = Math.sin(this.walk) * pace;
    const eager = this.eager.to(ready && !carrying ? 1 : 0, dt);
    const lean = this.lean.to(still * (0.16 + eager * 0.12 + waver(time * 0.3, seed + 3) * 0.04) + pace * 0.1 + (carrying ? pulse(this.gone, 0, 0.2, 0.6) * 0.12 : 0), dt);
    const sink = this.sink.to(-Math.abs(Math.cos(this.walk)) * 0.035 * pace - eager * 0.02 * Math.max(0, waver(time * 1.4, seed + 9)), dt);
    const breath = Math.sin(time * 1.4 + seed) * 0.004;
    const shift = waver(time * 0.24, seed + 1) * still;
    // Una mano en el mostrador; con la otra señala, se toca la barbilla o se frota los guantes.
    const think = still * (1 - eager) * pulse((time * 0.12 + seed * 0.37) % 1, 0.1, 0.25, 0.6);
    const point = still * eager * (0.7 + 0.3 * waver(time * 0.8, seed + 4));
    const rest = (k: number): Triple => [k * (0.26 - pace * 0.02), 0.98 * still + 0.84 * pace, -0.34 * still - k * swing * 0.24];
    const [l, r] = [rest(-1), rest(1)];
    const goal: Triple = [r[0] + (0.05 - r[0]) * think + (0.12 - r[0]) * point, r[1] + (1.4 - r[1]) * think + (1.16 - r[1]) * point, r[2] + (-0.17 - r[2]) * think + (-0.52 - r[2]) * point];
    const hold = (k: number): Triple => [k * 0.12, 1.1 + breath, -0.33];
    const blend = (a: Triple, b: Triple): Triple => [a[0] + (b[0] - a[0]) * taking, a[1] + (b[1] - a[1]) * taking, a[2] + (b[2] - a[2]) * taking];
    const hands = [this.hands[0].to(blend(l, hold(-1)), dt), this.hands[1].to(blend(goal, hold(1)), dt)] as const;
    const nod = this.look[0].to(-0.12 - eager * 0.12 - taking * still * 0.2 + waver(time * 0.35, seed + 5) * 0.1 - think * 0.08, dt);
    const glance = this.look[1].to(still * (waver(time * 0.27, seed + 6) * 0.45 - eager * 0.25), dt);
    const step = (k: number): Triple => [k * 0.1, 0.036 + Math.max(0, Math.cos(this.walk) * k) * 0.09 * pace, k * swing * 0.26 + still * k * 0.03];
    this.person.pose({
      hip: [shift * 0.05, 0.9 + sink + breath, 0], lean: [lean, swing * 0.12 + shift * 0.08, -shift * 0.05],
      hands, feet: [step(-1), step(1)], look: [nod, glance], elbows: [0.5, 0.6 + think * 0.3],
    }, [[1, 0, -0.2], [1, 0.1 + think, -0.2]], pace * 0.5 + 0.06);
    this.person.group.rotation.y = facing;
    return [0, 1.02 + breath + sink, -0.4];
  }
  /** Guarda el cuerpo para el siguiente que se le parezca. */
  leave() {
    this.person.group.removeFromParent();
    this.cast.set(this.kind, [...(this.cast.get(this.kind) ?? []), this.person]);
  }
}
