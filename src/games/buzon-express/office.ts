import { clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const STAMPS = ['boat', 'plane', 'tree', 'house', 'moon', 'fish'] as const;
export type Stamp = (typeof STAMPS)[number];
export type Side = 'left' | 'right' | 'up' | 'down';
export type LetterKind = 'normal' | 'urgent' | 'heavy' | 'junk' | 'muddy' | 'gift';
export interface Letter { id: number; stamp: Stamp; kind: LetterKind; tilt: number; tone: number; age: number; push: number }
export type OfficeEvent = { type: 'ok' | 'wrong' | 'push' | 'clean' | 'route' | 'place' | 'help' | 'streak' | 'saved' | 'new' | 'over'; side?: Side; letter?: Letter; value?: number; kind?: LetterKind };
/** Aciertos por ruta: al acabarla cambian los buzones, y cada dos rutas, el pueblo. */
export const ROUTE = 15;
export const FAST = 1.7;
/** Racha con la que el cartero echa una mano. */
export const HELP = 20;
const DEBUT: readonly (readonly [LetterKind, number])[] = [['junk', 10], ['urgent', 20], ['muddy', 36], ['heavy', 52], ['gift', 24]];

/** Oficina de correos: cada carta a su buzón antes de que arranque el camión. */
export class Office {
  boxes: Partial<Record<Side, Stamp>> = {};
  letters: Letter[] = [];
  fuel = 1;
  streak = 0;
  sorted = 0;
  score = 0;
  help = 0;
  time = 0;
  over = false;
  spare: number;
  readonly events: OfficeEvent[] = [];
  readonly counts = { sorted: 0, streak: 0, junk: 0, urgent: 0, clean: 0, help: 0, wrong: 0, coins: 0 };
  private readonly rng: Rng;
  private readonly up: { fuel: number; glass: number; help: number };
  private charge = 0;
  private beat = 0;
  private id = 0;
  private readonly met = new Set<LetterKind>();

  constructor(seed: number, { fuel = 0, glass = 0, help = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { fuel, glass, help };
    this.spare = glass;
    this.deal();
  }

  get place() { return Math.floor(this.sorted / (ROUTE * 2)); }
  get helpAt() { return this.charge / HELP; }

  private emit(type: OfficeEvent['type'], more: Partial<OfficeEvent> = {}) { this.events.push({ type, ...more }); }

  private deal() {
    const pool = [...STAMPS] as Stamp[];
    const take = () => pool.splice(Math.floor(this.rng() * pool.length), 1)[0]!;
    this.boxes = { left: take(), right: take(), ...(this.sorted >= ROUTE * 2 ? { up: take() } : {}) };
    this.letters = [];
    this.fill();
  }

  private fill() {
    while (this.letters.length < 4) this.letters.push(this.write());
  }

  private write(): Letter {
    const { rng } = this;
    const at = this.sorted + this.letters.length;
    // Cada clase se estrena sola y luego sale de vez en cuando.
    const debut = DEBUT.find(([kind, from]) => at >= from && !this.met.has(kind));
    let kind: LetterKind = 'normal';
    if (debut) {
      kind = debut[0];
      this.met.add(kind);
      this.emit('new', { kind });
    } else if (this.met.size > 0 && rng() < 0.3) kind = [...this.met][Math.floor(rng() * this.met.size)]!;
    if (kind === 'gift' && !debut && rng() < 0.6) kind = 'normal';
    const stamps = Object.values(this.boxes);
    this.id += 1;
    return { id: this.id, stamp: stamps[Math.floor(rng() * stamps.length)]!, kind, tilt: (rng() - 0.5) * 0.16, tone: Math.floor(rng() * 4), age: 0, push: 0 };
  }

  /** Buzón que toca; el papeleo sin sello va a la papelera. */
  goal(letter: Letter): Side {
    return letter.kind === 'junk' ? 'down' : (Object.entries(this.boxes).find(([, stamp]) => stamp === letter.stamp)?.[0] as Side);
  }

  clean() {
    const letter = this.letters[0];
    if (this.over || letter?.kind !== 'muddy') return;
    letter.kind = 'normal';
    this.counts.clean += 1;
    this.emit('clean', { letter });
  }

  send(side: Side, helped = false) {
    if (this.over || (side === 'up' && !this.boxes.up)) return;
    const letter = this.letters[0]!;
    const ok = this.goal(letter) === side;
    if (ok && letter.kind === 'heavy' && letter.push === 0 && !helped) {
      letter.push = 1;
      this.emit('push', { side, letter });
      return;
    }
    this.letters.shift();
    if (ok) this.right(letter, side, helped);
    else this.miss(letter, side);
    this.fill();
  }

  private right(letter: Letter, side: Side, helped: boolean) {
    const { counts } = this;
    this.sorted += 1;
    counts.sorted += 1;
    this.streak += 1;
    counts.streak = Math.max(counts.streak, this.streak);
    const bonus = Math.min(5, 1 + Math.floor(this.streak / 8));
    const quick = letter.kind === 'urgent' && letter.age <= FAST;
    const value = bonus * (quick ? 3 : letter.kind === 'gift' ? 4 : letter.kind === 'heavy' ? 2 : 1);
    this.score += value;
    this.fuel = Math.min(1, this.fuel + (letter.kind === 'gift' ? 0.4 : letter.kind === 'heavy' ? 0.13 : 0.085));
    if (letter.kind === 'junk') counts.junk += 1;
    if (quick) {
      counts.urgent += 1;
      counts.coins += 1;
    }
    if (letter.kind === 'gift') counts.coins += 3;
    this.emit('ok', { side, letter, value });
    if (this.streak % 8 === 0 && this.streak <= 32) this.emit('streak', { value: bonus });
    if (!helped && this.help === 0) {
      this.charge += 1;
      if (this.charge >= HELP) {
        this.charge = 0;
        this.help = 6 + this.up.help * 2;
        this.beat = 0.5;
        counts.help += 1;
        this.emit('help');
      }
    }
    if (this.sorted % ROUTE !== 0) return;
    this.spare = this.up.glass;
    this.fuel = Math.min(1, this.fuel + 0.25);
    this.deal();
    this.emit(this.sorted % (ROUTE * 2) === 0 ? 'place' : 'route');
  }

  private miss(letter: Letter, side: Side) {
    if (this.spare > 0) {
      this.spare -= 1;
      this.emit('saved', { side, letter });
      return;
    }
    this.streak = 0;
    this.charge = Math.floor(this.charge / 2);
    this.counts.wrong += 1;
    this.fuel -= 0.2;
    this.emit('wrong', { side, letter });
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.letters[0]!.age += dt;
    if (this.help > 0) {
      this.beat -= dt;
      if (this.beat <= 0) {
        this.beat = 0.17;
        this.help -= 1;
        this.send(this.goal(this.letters[0]!), true);
      }
      return;
    }
    this.fuel = clamp(this.fuel - dt * (0.07 + Math.min(this.sorted, 220) * 0.0008) * (1 - this.up.fuel * 0.06), -1, 1);
    if (this.fuel > 0) return;
    this.over = true;
    this.emit('over');
  }
}
