import type { Rng } from '@/game-kit';
import { DAYS, DRINKS, RAW, TOPPINGS, UNLOCK } from './days';
import type { Drink, Food, GuestKind, Raw } from './days';

export type Item = { kind: 'taco'; fill: Food[] } | { kind: 'elote' } | { kind: 'drink'; drink: Drink };
export interface Guest {
  kind: GuestKind; look: number; seat: number; order: { item: Item; done: boolean }[];
  patience: number; full: number; enter: number; mood: 'wait' | 'happy' | 'angry'; leave: number; paid: number; bounce: number;
}
export interface Slot { raw: Raw; heat: number }
export type Station = 'tortilla' | Food | `b${number}` | `g${number}` | `d${number}`;
export type KitchenEvent =
  | { type: 'place' | 'cook' | 'ready' | 'burn' | 'toss' | 'ask' | 'pour'; at: Station }
  | { type: 'no'; at: Station; why: string }
  | { type: 'serve'; at: Station; seat: number; item: Item; pay: number; combo: number }
  | { type: 'happy'; seat: number; tip: number; kind: GuestKind } | { type: 'angry'; seat: number } | { type: 'arrive'; seat: number; kind: GuestKind }
  | { type: 'close' };

function shuffled<T>(rng: Rng, items: readonly T[]) {
  const pool = [...items];
  return items.map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
}
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
const price = (item: Item) => (item.kind === 'taco' ? 8 + (item.fill.length - 1) * 3 : item.kind === 'elote' ? 8 : 5);
const PATIENCE: Record<GuestKind, number> = { n: 1, a: 1.5, p: 0.68, l: 1.25, m: 1.05, c: 1 };
const PAYS: Record<GuestKind, number> = { n: 1, a: 1, p: 1.5, l: 1.1, m: 1, c: 2.5 };
export const SEATS = 3;
export const BOARDS = 3;

/** Un día en el puesto: plancha, tablas, bebidas y clientes. No dibuja nada. */
export class Kitchen {
  readonly number: number;
  readonly day: (typeof DAYS)[number];
  readonly menu: ReadonlySet<Food | Drink>;
  readonly guests: (Guest | null)[] = Array.from({ length: SEATS }, () => null);
  readonly boards: (Food[] | null)[] = Array.from({ length: BOARDS }, () => null);
  readonly grill: (Slot | null)[];
  /** De 0 a 1: cuánto se ha llenado cada vaso. */
  readonly glasses: number[] = DRINKS.map(() => 1);
  money = 0;
  combo = 0;
  time = 0;
  arrived = 0;
  over = false;
  events: KitchenEvent[] = [];
  readonly counts = { tacos: 0, drinks: 0, elotes: 0, happy: 0, angry: 0, burnt: 0, best: 0, mariachis: 0, critic: 0 };
  readonly cook: number;
  readonly burn: number;
  /** Dinero para una, dos y tres estrellas, según lo que van a pedir hoy. */
  readonly goals: readonly [number, number, number];
  private readonly orders: Item[][];
  private next = 0.6;
  private last = -9;
  private asked: { board: number; time: number } | null = null;
  private readonly rng: Rng;
  private readonly up: Record<'grill' | 'pan' | 'radio' | 'tips' | 'drinks', number>;

  constructor(level: string, rng: Rng, up: Partial<Kitchen['up']> = {}) {
    this.number = Math.max(1, DAYS.findIndex(({ id }) => id === level) + 1);
    this.day = DAYS[this.number - 1]!;
    this.rng = rng;
    this.up = { grill: 0, pan: 0, radio: 0, tips: 0, drinks: 0, ...up };
    this.menu = new Set((Object.keys(UNLOCK) as (Food | Drink)[]).filter((food) => UNLOCK[food] <= this.number));
    this.grill = Array.from({ length: this.up.pan >= 3 ? 4 : 3 }, () => null);
    this.cook = 5 * (1 - this.up.grill * 0.09);
    this.burn = 8 + this.up.pan * 2;
    this.orders = Array.from(this.day.line, (kind) => this.invent(kind as GuestKind));
    const worth = this.orders.reduce((sum, order, i) => sum + order.reduce((all, item) => all + price(item), 0) * PAYS[this.day.line[i] as GuestKind], 0);
    this.goals = [0.7, 1.1, 1.45].map((k) => Math.round((worth * k) / 5) * 5) as unknown as [number, number, number];
  }

  get left() {
    return this.day.line.length - this.arrived;
  }
  get stars() {
    return this.goals.filter((goal) => this.money >= goal).length;
  }
  get fresh() {
    return (Object.keys(UNLOCK) as (Food | Drink)[]).filter((food) => UNLOCK[food] === this.number);
  }

  private invent(kind: GuestKind): Item[] {
    const { rng, number } = this;
    const toppings = TOPPINGS.filter((food) => this.menu.has(food));
    const taco = (): Item => {
      const most = Math.min(3, toppings.length, 1 + Math.floor(number / 3));
      const n = kind === 'c' ? Math.min(3, toppings.length) : Math.min(most, Math.floor(rng() * (most + 1)) + (number > 1 && rng() < 0.4 ? 1 : 0));
      const meat: Raw = this.menu.has('pollo') && rng() < 0.45 ? 'pollo' : 'carne';
      return { kind: 'taco', fill: [meat, ...shuffled(rng, toppings).slice(0, n)] };
    };
    const drinks = DRINKS.filter((drink) => this.menu.has(drink));
    const extra = (): Item => {
      const roll = rng();
      if (this.menu.has('elote') && roll < 0.38) return { kind: 'elote' };
      return drinks.length > 0 && roll < 0.8 ? { kind: 'drink', drink: drinks[Math.floor(rng() * drinks.length)]! } : taco();
    };
    if (kind === 'l') return [taco(), taco(), extra()];
    if (kind === 'c') return [taco(), extra()];
    if (kind === 'p') return [rng() < 0.6 || drinks.length === 0 ? taco() : extra()];
    return rng() < Math.min(0.6, 0.12 + number * 0.07) ? [taco(), extra()] : [taco()];
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.next -= dt;
    const seat = this.guests.indexOf(null);
    if (this.next <= 0 && seat >= 0 && this.left > 0) this.sit(seat);
    this.grill.forEach((slot, i) => {
      if (!slot) return;
      const before = slot.heat;
      slot.heat += dt;
      if (before < this.cook && slot.heat >= this.cook) this.events.push({ type: 'ready', at: `g${i}` });
      if (before < this.cook + this.burn && slot.heat >= this.cook + this.burn) {
        this.counts.burnt += 1;
        this.events.push({ type: 'burn', at: `g${i}` });
      }
    });
    DRINKS.forEach((_, i) => {
      this.glasses[i] = Math.min(1, this.glasses[i]! + dt / (3.6 - this.up.drinks * 0.45));
    });
    this.guests.forEach((guest, i) => {
      if (!guest) return;
      guest.enter = Math.min(1, guest.enter + dt * 1.8);
      guest.bounce = Math.max(0, guest.bounce - dt * 2.5);
      if (guest.mood !== 'wait') {
        guest.leave -= dt;
        if (guest.leave <= 0) this.guests[i] = null;
        return;
      }
      if (guest.enter < 1) return;
      guest.patience -= dt;
      if (guest.patience > 0) return;
      guest.mood = 'angry';
      guest.leave = 1.1;
      this.combo = 0;
      this.counts.angry += 1;
      this.events.push({ type: 'angry', seat: i });
    });
    if (this.left > 0 || this.guests.some(Boolean)) return;
    this.over = true;
    this.events.push({ type: 'close' });
  }

  private sit(seat: number) {
    const kind = this.day.line[this.arrived]! as GuestKind;
    const order = this.orders[this.arrived]!.map((item) => ({ item, done: false }));
    this.arrived += 1;
    const full = (this.day.patience + (order.length - 1) * 5) * PATIENCE[kind] * (1 + this.up.radio * 0.07);
    this.guests[seat] = { kind, look: this.arrived + Math.floor(this.rng() * 50) * 6, seat, order, patience: full, full, enter: 0, mood: 'wait', leave: 0, paid: 0, bounce: 0 };
    this.next = this.day.gap * (0.8 + this.rng() * 0.4);
    this.events.push({ type: 'arrive', seat, kind });
  }

  /** Quien menos paciencia tiene, primero. */
  private waiting() {
    return this.guests.filter((guest) => guest !== null && guest.mood === 'wait' && guest.enter > 0.6).toSorted((a, b) => a!.patience - b!.patience) as Guest[];
  }
  private wanted() {
    return this.waiting().flatMap((guest) => guest.order.flatMap(({ item, done }) => (item.kind === 'taco' && !done ? [item.fill] : [])));
  }

  /** Todo se hace tocando: un sitio, una cosa. */
  tap(at: Station) {
    if (this.over) return;
    if (at === 'tortilla') this.tortilla();
    else if (/^b\d$/.test(at)) this.board(Number(at[1]));
    else if (/^g\d$/.test(at)) this.plate(Number(at[1]));
    else if (/^d\d$/.test(at)) this.pour(Number(at[1]));
    else if (!this.menu.has(at as Food)) return;
    else if ((RAW as readonly string[]).includes(at)) {
      const free = this.grill.indexOf(null);
      if (free < 0) this.no(at, 'Plancha llena');
      else {
        this.grill[free] = { raw: at as Raw, heat: 0 };
        this.events.push({ type: 'cook', at: `g${free}` });
      }
    } else if (!this.fill(at as Food)) this.no(at, this.boards.some(Boolean) ? 'Ese taco ya lleva' : 'Pon una tortilla');
  }

  private no(at: Station, why: string) {
    this.events.push({ type: 'no', at, why });
  }
  private tortilla() {
    const free = this.boards.indexOf(null);
    if (free < 0) {
      this.no('tortilla', 'No caben más');
      return;
    }
    this.boards[free] = [];
    this.events.push({ type: 'place', at: `b${free}` });
  }

  /** Pone el ingrediente donde hace falta; si no hace falta, en el primer taco que no lo lleve. */
  private fill(food: Food) {
    const meat = food === 'carne' || food === 'pollo';
    const fits = this.boards.flatMap((board, i) => (board && !board.includes(food) && !(meat && board.some((x) => x === 'carne' || x === 'pollo')) ? [i] : []));
    if (fits.length === 0) return false;
    const orders = this.wanted();
    const useful = fits.filter((i) => orders.some((order) => order.includes(food) && this.boards[i]!.every((x) => order.includes(x))));
    const best = useful.toSorted((a, b) => this.boards[b]!.length - this.boards[a]!.length)[0] ?? fits[0]!;
    this.boards[best]!.push(food);
    this.events.push({ type: 'place', at: `b${best}` });
    return true;
  }

  private plate(i: number) {
    const slot = this.grill[i];
    if (!slot) return;
    const at: Station = `g${i}`;
    if (slot.heat < this.cook) this.no(at, 'Aún está cruda');
    else if (slot.heat >= this.cook + this.burn) {
      this.grill[i] = null;
      this.events.push({ type: 'toss', at });
    } else if (slot.raw === 'elote') {
      if (this.hand(at, ({ kind }) => kind === 'elote')) this.grill[i] = null;
      else this.no(at, 'Nadie quiere elote ahora');
    } else if (this.fill(slot.raw)) this.grill[i] = null;
    else this.no(at, 'Pon una tortilla');
  }

  private pour(i: number) {
    const at: Station = `d${i}`;
    if (!this.menu.has(DRINKS[i]!)) return;
    if (this.glasses[i]! < 1) this.no(at, 'Se está llenando');
    else if (this.hand(at, (item) => item.kind === 'drink' && item.drink === DRINKS[i])) {
      this.glasses[i] = 0;
      this.events.push({ type: 'pour', at });
    } else this.no(at, 'Nadie la ha pedido');
  }

  private board(i: number) {
    const board = this.boards[i];
    if (!board) {
      this.boards[i] = [];
      this.events.push({ type: 'place', at: `b${i}` });
      return;
    }
    if (this.hand(`b${i}`, (item) => item.kind === 'taco' && same(item.fill, board))) this.boards[i] = null;
    else if (this.asked && this.asked.board === i && this.time - this.asked.time < 2) {
      this.boards[i] = null;
      this.asked = null;
      this.events.push({ type: 'toss', at: `b${i}` });
    } else {
      this.asked = { board: i, time: this.time };
      this.events.push({ type: 'ask', at: `b${i}` });
    }
  }

  private hand(at: Station, matches: (item: Item) => boolean) {
    for (const guest of this.waiting()) {
      const line = guest.order.find(({ item, done }) => !done && matches(item));
      if (!line) continue;
      line.done = true;
      guest.bounce = 1;
      guest.patience = Math.min(guest.full, guest.patience + 4);
      this.combo = this.time - this.last < 5 ? this.combo + 1 : 1;
      this.last = this.time;
      this.counts.best = Math.max(this.counts.best, this.combo);
      const { item } = line;
      const pay = Math.round(price(item) * PAYS[guest.kind]) + Math.min(5, this.combo - 1) * 2;
      this.counts[item.kind === 'taco' ? 'tacos' : item.kind === 'elote' ? 'elotes' : 'drinks'] += 1;
      this.money += pay;
      guest.paid += pay;
      this.events.push({ type: 'serve', at, seat: guest.seat, item, pay, combo: this.combo });
      if (guest.order.every(({ done }) => done)) this.happy(guest);
      return true;
    }
    return false;
  }

  private happy(guest: Guest) {
    guest.mood = 'happy';
    guest.leave = 1.3;
    const tip = Math.ceil(guest.paid * 0.5 * (guest.patience / guest.full) * (1 + this.up.tips * 0.15));
    this.money += tip;
    this.counts.happy += 1;
    if (guest.kind === 'c') this.counts.critic += 1;
    if (guest.kind === 'm') {
      this.counts.mariachis += 1;
      for (const other of this.guests) if (other?.mood === 'wait') other.patience = Math.min(other.full, other.patience + other.full * 0.4);
    }
    this.events.push({ type: 'happy', seat: guest.seat, tip, kind: guest.kind });
  }

  /** Lo que haría un buen taquero ahora: guía el primer día y juega en las pruebas. */
  advice(): Station | null {
    const used = new Set<number>();
    const cooking: Record<Raw, number> = { carne: 0, pollo: 0, elote: 0 };
    const ready = (raw: Raw) => this.grill.findIndex((slot) => slot?.raw === raw && slot.heat >= this.cook && slot.heat < this.cook + this.burn);
    for (const slot of this.grill) if (slot && slot.heat < this.cook + this.burn) cooking[slot.raw] += 1;
    const free = this.grill.includes(null);
    let later: Station | null = null;
    const start = (raw: Raw) => {
      if (cooking[raw] > 0) cooking[raw] -= 1;
      else if (free) later ??= raw;
    };
    for (const guest of this.waiting()) for (const { item, done } of guest.order) {
      if (done) continue;
      if (item.kind === 'drink') {
        const i = DRINKS.indexOf(item.drink);
        if (this.glasses[i]! >= 1) return `d${i}`;
      } else if (item.kind === 'elote') {
        const i = ready('elote');
        if (i >= 0) return `g${i}`;
        start('elote');
      } else {
        const meat = item.fill[0] as Raw;
        const i = this.boards.map((board, k) => ({ board, k })).filter(({ board, k }) => board && !used.has(k) && board.every((x) => item.fill.includes(x))).toSorted((a, b) => b.board!.length - a.board!.length)[0]?.k;
        if (i === undefined) {
          if (this.boards.includes(null)) return 'tortilla';
          if (!this.boards[0]!.includes(meat)) start(meat);
          continue;
        }
        used.add(i);
        const board = this.boards[i]!;
        const missing = item.fill.find((food) => !board.includes(food) && food !== meat);
        if (missing) return missing;
        if (board.includes(meat)) return `b${i}`;
        const hot = ready(meat);
        if (hot >= 0) return `g${hot}`;
        start(meat);
      }
    }
    const burnt = this.grill.findIndex((slot) => slot && slot.heat >= this.cook + this.burn);
    if (burnt >= 0) return `g${burnt}`;
    if (later) return later;
    // Un taco que ya no quiere nadie estorba.
    const lost = this.boards.every(Boolean) ? this.boards.findIndex((_, i) => !used.has(i)) : -1;
    return lost >= 0 && this.wanted().length > used.size ? `b${lost}` : null;
  }
}
