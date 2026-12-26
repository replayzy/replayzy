import { between, clamp, pick } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const LANE = 2.3;
export type Lane = -1 | 0 | 1;
export const LANES = [-1, 0, 1] as const;
export type BlockKind = 'chimney' | 'washing' | 'tank' | 'shed' | 'robot';
export type PowerKind = 'magnet' | 'wings' | 'double' | 'spring';

/** Algo con lo que se puede chocar. `d` es donde empieza y `len` lo que ocupa a lo largo. */
export interface Block { kind: BlockKind; lane: Lane; d: number; len: number; ramp: number; hit?: boolean }
export interface Roof { d: number; len: number; tone: number }
export interface Fish { lane: number; y: number; d: number; taken: boolean }
export interface Power { kind: PowerKind; lane: Lane; d: number; taken: boolean }

export const HEIGHT: Record<BlockKind, number> = { chimney: 1, washing: 2.7, tank: 3.3, shed: 2.3, robot: 2.6 };
const RAMP = 4.5;

export const speedAt = (d: number) => 12 + 14 * (1 - Math.exp(-d / 1500));

/** El recorrido: tejados separados por huecos y, encima, filas de obstáculos que siempre dejan un paso. */
export class Course {
  roofs: Roof[] = [];
  blocks: Block[] = [];
  fish: Fish[] = [];
  powers: Power[] = [];
  private readonly rng: Rng;
  private cursor = 0;
  private powerAt = 130;

  constructor(rng: Rng) {
    this.rng = rng;
    this.roofs.push({ d: -40, len: 110, tone: 0 });
    // Los primeros metros enseñan los tres gestos, de uno en uno.
    this.block('tank', 0, 30);
    this.row('chimney', LANES, 46);
    this.row('washing', LANES, 61);
    this.line(0, 10, 7);
    this.line(1, 24, 6);
    this.arc(1, 46.5, 5, 12);
    this.cursor = 70;
  }

  private block(kind: BlockKind, lane: Lane, d: number, len = kind === 'chimney' ? 1 : kind === 'washing' ? 0.4 : 2, ramp = 0) {
    this.blocks.push({ kind, lane, d, len, ramp });
  }
  private row(kind: BlockKind, lanes: readonly Lane[], d: number) {
    for (const lane of lanes) this.block(kind, lane, d);
  }
  private line(lane: number, d: number, count: number, y = 0.75) {
    for (let i = 0; i < count; i++) this.fish.push({ lane, y, d: d + i * 1.9, taken: false });
  }
  /** Arco de sardinas que enseña el salto. */
  private arc(lane: number, middle: number, count: number, speed: number) {
    const width = speed * 0.62;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      this.fish.push({ lane, d: middle - width / 2 + t * width, y: 0.8 + Math.sin(t * Math.PI) * 1.35, taken: false });
    }
  }

  grow(until: number) {
    while (this.cursor < until) this.addRoof();
  }

  private addRoof() {
    const { rng } = this;
    const start = this.cursor;
    const hard = clamp(start / 2600, 0, 1);
    const speed = speedAt(start);
    const gap = speed * between(rng, 0.24, 0.32 + hard * 0.06);
    const from = start + gap;
    const len = between(rng, 70, 150);
    this.roofs.push({ d: from, len, tone: Math.floor(rng() * 5) });
    if (rng() < 0.7) this.arc(pick(rng, LANES), start + gap / 2, 5, speed);
    const step = speed * between(rng, 0.98, 1.12) - hard * 1.5;
    let d = from + speed * 0.75;
    while (d < from + len - speed * 0.6) d += this.addRow(d, speed, hard, from + len - speed * 0.6 - d) + step;
    this.cursor = from + len;
  }

  /** Coloca una fila y devuelve lo que ocupa a lo largo. */
  private addRow(d: number, speed: number, hard: number, room: number): number {
    const { rng } = this;
    const free = pick(rng, LANES);
    const others = LANES.filter((lane) => lane !== free);
    if (d > this.powerAt) {
      this.powerAt = d + between(rng, 190, 280);
      this.powers.push({ kind: pick(rng, ['magnet', 'wings', 'double', 'spring'] as const), lane: free, d: d - speed * 0.3, taken: false });
    }
    const roll = rng();
    if (roll < 0.17) {
      this.row('chimney', LANES, d);
      this.arc(free, d + 0.5, 5, speed);
      return 1;
    }
    if (roll < 0.32) {
      this.row('washing', LANES, d);
      this.line(free, d - 3.5, 4, 0.5);
      return 1;
    }
    if (roll < 0.52) {
      // Un paso libre y dos carriles con lo que toque.
      for (const lane of others) this.block(pick(rng, rng() < 0.4 + hard * 0.3 ? ['tank'] as const : ['chimney', 'washing', 'tank'] as const), lane, d);
      this.line(free, d - 5, 6);
      return 2;
    }
    if (roll < 0.64 && hard > 0.1) {
      // Dos tapados y el libre pide saltar o agacharse.
      this.row('tank', others, d);
      const low = rng() < 0.5;
      this.block(low ? 'chimney' : 'washing', free, d + 0.5);
      if (low) this.arc(free, d + 1, 5, speed);
      else this.line(free, d - 3, 4, 0.5);
      return 2;
    }
    if (roll < 0.76 && hard > 0.05) {
      this.block('robot', others[0]!, d + 4, 1.8);
      if (rng() < hard) this.block('robot', others[1]!, d + 10, 1.8);
      this.line(free, d - 2, 7);
      return 8;
    }
    // Casetas: se rodean o se sube a ellas por la rampa.
    const len = Math.min(room - RAMP, between(rng, 11, 24));
    if (len < 7) {
      this.block('tank', free, d);
      return 2;
    }
    const [climb, side] = rng() < 0.5 ? others : others.toReversed();
    this.block('shed', climb!, d, len + RAMP, RAMP);
    for (let i = 0; i < Math.floor(len / 1.9) - 1; i++) this.fish.push({ lane: climb!, y: HEIGHT.shed + 0.75, d: d + RAMP + 1 + i * 1.9, taken: false });
    if (rng() < 0.35 + hard * 0.5) this.block('shed', side!, d + RAMP, len, 0);
    if (len > 14 && rng() < 0.6) this.block(rng() < 0.5 ? 'chimney' : 'washing', free, d + RAMP + len / 2);
    return len + RAMP;
  }

  /** Altura del suelo bajo un punto, o `null` si no hay nada. `lane` puede ir entre dos carriles. */
  floor(x: number, d: number): number | null {
    let height: number | null = this.roofs.some((roof) => d >= roof.d - 0.15 && d <= roof.d + roof.len + 0.15) ? 0 : null;
    for (const block of this.blocks) {
      if (block.kind !== 'shed' || block.d > d || block.d + block.len < d || Math.abs(block.lane * LANE - x) > LANE * 0.55) continue;
      height = Math.max(height ?? 0, Math.min(1, block.ramp ? (d - block.d) / block.ramp : 1) * HEIGHT.shed);
    }
    return height;
  }

  /** Sardinas en el cielo mientras se vuela. */
  sky(d: number, len: number) {
    for (let at = d + 14, lane: Lane = 0; at < d + len; at += 13) {
      this.line(lane, at, 6, 7.2);
      lane = lane === 0 ? pick(this.rng, [-1, 1] as const) : 0;
    }
  }

  forget(d: number) {
    this.roofs = this.roofs.filter((item) => item.d + item.len > d);
    this.blocks = this.blocks.filter((item) => item.d + item.len > d);
    this.fish = this.fish.filter((item) => item.d > d && !item.taken);
    this.powers = this.powers.filter((item) => item.d > d && !item.taken);
  }
}
