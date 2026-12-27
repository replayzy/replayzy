import { createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

/**
 * Cada estanque tiene su manía:
 *  eco: repetir · reves: repetir al revés · niebla: sólo se ven las notas de color, no quién canta
 *  baile: al acabar la melodía dos ranas se cambian de sitio · eco2: se repite dos veces seguidas
 */
export type Twist = 'eco' | 'reves' | 'niebla' | 'baile' | 'eco2';
export interface Pond { name: string; frogs: number; twist: Twist | 'mezcla'; first: number; beat: number }
export const PONDS: readonly Pond[] = [
  { name: 'La charca', frogs: 4, twist: 'eco', first: 2, beat: 0.62 },
  { name: 'Nenúfares', frogs: 5, twist: 'eco', first: 3, beat: 0.5 },
  { name: 'La niebla', frogs: 5, twist: 'niebla', first: 3, beat: 0.56 },
  { name: 'La corriente', frogs: 5, twist: 'baile', first: 3, beat: 0.54 },
  { name: 'Luna nueva', frogs: 6, twist: 'reves', first: 2, beat: 0.58 },
  { name: 'El gran concierto', frogs: 7, twist: 'mezcla', first: 3, beat: 0.48 },
];
export const ROUNDS = 5;
/** Escala pentatónica: suene lo que suene, suena bien. */
export const PITCH = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25] as const;
const SNACK = 7;
const PATIENCE = 9;

export type ChoirEvent =
  | { type: 'croak'; frog: number; quiet: boolean }
  | { type: 'turn' | 'swap' | 'round' | 'again' | 'pond' | 'snack' | 'bored' | 'over' }
  | { type: 'wrong'; frog: number; right: number }
  | { type: 'fly'; x: number; y: number };
export type Phase = 'listen' | 'swap' | 'sing' | 'cheer' | 'snack' | 'over';
export interface Fly { id: number; x: number; y: number; t: number; eaten: boolean }

export class Choir {
  readonly events: ChoirEvent[] = [];
  song: number[] = [];
  /** Lo que hay que tocar, ya con la manía aplicada. */
  answer: number[] = [];
  round = 0;
  lives: number;
  readonly most: number;
  phase: Phase = 'listen';
  clock = -1.4;
  cursor = 0;
  sung = 0;
  twist: Twist = 'eco';
  /** Qué sitio ocupa cada rana. */
  seats: number[] = [0, 1, 2, 3, 4, 5, 6];
  flies: Fly[] = [];
  eaten = 0;
  notes = 0;
  repeats: number;
  private readonly rng: Rng;
  private readonly slow: number;

  constructor(seed: number, perks = { life: 0, repeat: 0, slow: 0 }) {
    this.rng = createRng(seed);
    this.lives = this.most = 3 + perks.life;
    this.repeats = 1 + perks.repeat;
    this.slow = 1 + perks.slow * 0.08;
    this.compose();
  }

  get stage() { return Math.floor(this.round / ROUNDS); }
  get pond() { return PONDS[this.stage % PONDS.length]!; }
  get lap() { return Math.floor(this.stage / PONDS.length); }
  get frogs() { return Math.min(7, this.pond.frogs + this.lap); }
  get beat() { return Math.max(0.26, (this.pond.beat - this.lap * 0.05 - (this.round % ROUNDS) * 0.012) * this.slow); }

  /** Empieza melodía nueva en cada estanque y la alarga una nota por ronda. */
  private compose() {
    const step = this.round % ROUNDS;
    const want = this.pond.first + this.lap + step;
    if (step === 0) this.song = [];
    while (this.song.length < want) {
      let next = Math.floor(this.rng() * this.frogs);
      // Nunca tres iguales seguidas: se confunden al oído.
      if (next === this.song.at(-1) && next === this.song.at(-2)) next = (next + 1) % this.frogs;
      this.song.push(next);
    }
    const mix = ['eco', 'reves', 'niebla', 'baile', 'eco2'] as const;
    this.twist = this.pond.twist === 'mezcla' ? mix[(step + this.lap) % mix.length]! : this.pond.twist;
    this.answer = this.twist === 'reves' ? this.song.toReversed() : this.twist === 'eco2' ? [...this.song.slice(0, 4), ...this.song.slice(0, 4)] : [...this.song];
    this.listen();
  }

  private get tune() { return this.twist === 'eco2' ? this.song.slice(0, 4) : this.song; }

  private listen() {
    this.phase = 'listen';
    this.clock = -0.9;
    this.sung = 0;
    this.cursor = 0;
  }

  /** Volver a escuchar sin perder vida. */
  repeat() {
    if (this.phase !== 'sing' || this.repeats <= 0) return false;
    this.repeats -= 1;
    this.events.push({ type: 'again' });
    this.listen();
    return true;
  }

  sing(frog: number) {
    if (this.phase !== 'sing' || frog < 0 || frog >= this.frogs) return;
    this.clock = 0;
    const right = this.answer[this.cursor]!;
    if (frog !== right) {
      this.events.push({ type: 'wrong', frog, right });
      this.fail();
      return;
    }
    this.events.push({ type: 'croak', frog, quiet: false });
    this.cursor += 1;
    this.notes += 1;
    if (this.cursor < this.answer.length) return;
    this.round += 1;
    this.phase = 'cheer';
    this.clock = 0;
    this.events.push({ type: 'round' });
  }

  private fail() {
    this.lives -= 1;
    if (this.lives > 0) this.listen();
    else {
      this.phase = 'over';
      this.events.push({ type: 'over' });
    }
  }

  /** Merienda: una lengua por mosca. */
  snap(id: number) {
    const fly = this.flies.find((item) => item.id === id && !item.eaten);
    if (this.phase !== 'snack' || !fly) return;
    fly.eaten = true;
    this.eaten += 1;
    this.events.push({ type: 'fly', x: fly.x, y: fly.y });
  }

  update(dt: number) {
    this.clock += dt;
    const { phase, clock } = this;
    if (phase === 'listen') {
      if (clock < this.sung * this.beat) return;
      const { tune } = this;
      if (this.sung < tune.length) this.events.push({ type: 'croak', frog: tune[this.sung]!, quiet: this.twist === 'niebla' });
      else if (this.twist === 'baile') this.swap();
      else this.turn();
      this.sung += 1;
    } else if (phase === 'swap' && clock > 1) this.turn();
    else if (phase === 'sing' && clock > PATIENCE) {
      this.events.push({ type: 'bored' });
      this.fail();
    } else if (phase === 'cheer' && clock > 1.3) {
      if (this.round % ROUNDS === 0) this.snack();
      else this.compose();
    } else if (phase === 'snack') {
      for (const fly of this.flies) {
        fly.t += dt;
        fly.x += Math.sin(fly.t * 1.7 + fly.id * 2) * dt * 0.34;
        fly.y += Math.cos(fly.t * 1.3 + fly.id * 3) * dt * 0.3;
      }
      if (clock < SNACK && this.flies.some(({ eaten }) => !eaten)) return;
      this.flies = [];
      this.lives = Math.min(this.most, this.lives + 1);
      this.events.push({ type: 'pond' });
      this.compose();
      this.clock = -2.2;
    }
  }

  private turn() {
    this.phase = 'sing';
    this.clock = 0;
    this.events.push({ type: 'turn' });
  }

  private swap() {
    const a = Math.floor(this.rng() * this.frogs);
    const b = (a + 1 + Math.floor(this.rng() * (this.frogs - 1))) % this.frogs;
    [this.seats[a], this.seats[b]] = [this.seats[b]!, this.seats[a]!];
    this.phase = 'swap';
    this.clock = 0;
    this.events.push({ type: 'swap' });
  }

  /** Posiciones de -1 a 1 dentro del estanque. */
  private snack() {
    this.phase = 'snack';
    this.clock = 0;
    this.flies = Array.from({ length: 10 }, (_, id) => ({ id, x: this.rng() * 1.6 - 0.8, y: this.rng() * 1.5 - 0.75, t: this.rng() * 9, eaten: false }));
    this.events.push({ type: 'snack' });
  }
}
