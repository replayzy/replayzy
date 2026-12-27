import type { Rng } from '@/game-kit/math';

export const SIZE = 4;
export const DOLLS = 12;
export interface Doll { id: number; level: number; x: number; y: number }
export interface Crate { x: number; y: number; hits: number }
export type ShopEvent =
  | { type: 'merge'; x: number; y: number; level: number; from: Doll }
  | { type: 'crate'; x: number; y: number; broken: boolean }
  | { type: 'nail'; x: number; y: number }
  | { type: 'new'; level: number }
  | { type: 'deliver'; x: number; y: number; level: number; gain: number }
  | { type: 'gift'; tool: Tool }
  | { type: 'stuck' };
export type Tool = 'saw' | 'undo';
export interface ShopOptions { saw?: number; undo?: number; pine?: number; tip?: number }
interface Memory { dolls: Doll[]; crates: Crate[]; score: number; order: number }

/** La tienda: junta muñecas iguales y sirve la que pide cada cliente. */
export class Shop {
  dolls: Doll[] = [];
  crates: Crate[] = [];
  score = 0;
  moves = 0;
  served = 0;
  biggest = 1;
  /** Muñeca que pide el cliente. */
  order = 3;
  over = false;
  readonly tools: Record<Tool, number>;
  readonly events: ShopEvent[] = [];
  readonly counts = { merges: 0, served: 0, crates: 0, saw: 0 };
  private ids = 0;
  private memory: Memory | null = null;

  constructor(readonly rng: Rng, private readonly options: ShopOptions = {}) {
    this.tools = { saw: 1 + (options.saw ?? 0), undo: 1 + (options.undo ?? 0) };
    this.spawn();
    this.spawn();
  }

  find(x: number, y: number) { return this.dolls.find((doll) => doll.x === x && doll.y === y); }
  crate(x: number, y: number) { return this.crates.find((crate) => crate.x === x && crate.y === y); }
  private free() {
    const list: [number, number][] = [];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!this.find(x, y) && !this.crate(x, y)) list.push([x, y]);
    return list;
  }

  private spawn() {
    const free = this.free();
    const cell = free[Math.floor(this.rng() * free.length)];
    if (cell) this.dolls.push({ id: ++this.ids, level: this.rng() < 0.12 + (this.options.pine ?? 0) * 0.08 ? 2 : 1, x: cell[0], y: cell[1] });
  }

  private remember() { this.memory = { dolls: this.dolls.map((doll) => ({ ...doll })), crates: this.crates.map((crate) => ({ ...crate })), score: this.score, order: this.order }; }

  slide(dx: number, dy: number) {
    if (this.over) return false;
    const before: Memory = { dolls: this.dolls.map((doll) => ({ ...doll })), crates: this.crates.map((crate) => ({ ...crate })), score: this.score, order: this.order };
    let moved = false;
    const merged = new Set<number>();
    const gone = new Set<number>();
    const order = this.dolls.toSorted((a, b) => (b.x - a.x) * dx + (b.y - a.y) * dy);
    for (const doll of order) for (;;) {
      const [x, y] = [doll.x + dx, doll.y + dy];
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE || this.crate(x, y)) break;
      const other = this.dolls.find((item) => !gone.has(item.id) && item !== doll && item.x === x && item.y === y);
      if (!other) {
        [doll.x, doll.y, moved] = [x, y, true];
        continue;
      }
      if (other.level === doll.level && other.level < DOLLS && !merged.has(other.id)) {
        gone.add(doll.id);
        other.level += 1;
        merged.add(other.id);
        moved = true;
        this.score += 2 ** other.level;
        this.counts.merges += 1;
        this.events.push({ type: 'merge', x, y, level: other.level, from: { ...doll } });
        if (other.level > this.biggest) {
          this.biggest = other.level;
          if (other.level > 3) this.events.push({ type: 'new', level: other.level });
        }
      }
      break;
    }
    if (!moved) return false;
    this.dolls = this.dolls.filter((doll) => !gone.has(doll.id));
    this.memory = before;
    this.moves += 1;
    // Juntar muñecas al lado de una caja le suelta un clavo.
    for (const doll of this.dolls) if (merged.has(doll.id)) for (const crate of this.crates.filter(({ x, y }) => Math.abs(x - doll.x) + Math.abs(y - doll.y) === 1)) {
      crate.hits -= 1;
      this.events.push({ type: 'crate', x: crate.x, y: crate.y, broken: crate.hits <= 0 });
      if (crate.hits > 0) continue;
      this.crates = this.crates.filter((item) => item !== crate);
      this.counts.crates += 1;
      this.score += 20;
    }
    this.spawn();
    this.check();
    return true;
  }

  private check() {
    if (this.canMove() || this.tools.saw > 0 || this.dolls.some((doll) => doll.level === this.order)) return;
    this.over = true;
    this.events.push({ type: 'stuck' });
  }

  canMove() {
    if (this.free().length > 0) return true;
    return this.dolls.some((doll) => doll.level < DOLLS && [[1, 0], [0, 1]].some(([dx, dy]) => this.find(doll.x + dx!, doll.y + dy!)?.level === doll.level));
  }

  /** Entrega la muñeca que hay en la casilla, si es la que piden. */
  deliver(x: number, y: number) {
    const doll = this.find(x, y);
    if (this.over || !doll || doll.level !== this.order) return false;
    const gain = Math.round(2 ** doll.level * 3 * (1 + (this.options.tip ?? 0) * 0.15));
    this.dolls = this.dolls.filter((item) => item !== doll);
    this.score += gain;
    this.served += 1;
    this.counts.served += 1;
    this.memory = null;
    this.events.push({ type: 'deliver', x, y, level: doll.level, gain });
    // Los encargos van subiendo; de vez en cuando cae uno fácil.
    const base = 3 + Math.min(5, this.served * 0.24);
    this.order = Math.min(9, Math.floor(this.served % 4 === 3 ? base * 0.75 + this.rng() : base + this.rng() * 1.6));
    if (this.served % 3 === 0) {
      const tool: Tool = this.rng() < 0.5 ? 'saw' : 'undo';
      this.tools[tool] += 1;
      this.events.push({ type: 'gift', tool });
    }
    if ((this.served % 2 === 0 || this.served > 12) && this.crates.length < Math.min(6, 1 + Math.floor(this.served / 5))) this.nail();
    if (this.dolls.length === 0) this.spawn();
    this.check();
    return true;
  }

  private nail() {
    const free = this.free();
    const cell = free[Math.floor(this.rng() * free.length)];
    if (!cell || free.length < 2) return;
    this.crates.push({ x: cell[0], y: cell[1], hits: this.served > 10 ? 3 : 2 });
    this.events.push({ type: 'nail', x: cell[0], y: cell[1] });
  }

  /** La sierra quita una muñeca o una caja que estorbe. */
  saw(x: number, y: number) {
    const [doll, crate] = [this.find(x, y), this.crate(x, y)];
    if (this.over || this.tools.saw < 1 || (!doll && !crate)) return false;
    this.remember();
    this.tools.saw -= 1;
    this.counts.saw += 1;
    this.dolls = this.dolls.filter((item) => item !== doll);
    this.crates = this.crates.filter((item) => item !== crate);
    if (this.dolls.length === 0) this.spawn();
    this.events.push({ type: 'crate', x, y, broken: true });
    this.check();
    return true;
  }

  undo() {
    if (this.over || this.tools.undo < 1 || !this.memory) return false;
    this.tools.undo -= 1;
    ({ dolls: this.dolls, crates: this.crates, score: this.score, order: this.order } = this.memory);
    this.memory = null;
    return true;
  }
}

const WAYS = [[-1, 0], [0, 1], [1, 0], [0, -1]] as const;
/** Movimiento sensato: junta, deja sitio y guarda las grandes en un rincón. Lo usan el escaparate y las pruebas. */
export function advise(shop: Shop): readonly [number, number] | null {
  let best: { way: readonly [number, number]; value: number } | null = null;
  for (const way of WAYS) {
    const copy = Object.assign(Object.create(Shop.prototype) as Shop, shop, { dolls: shop.dolls.map((doll) => ({ ...doll })), crates: shop.crates.map((crate) => ({ ...crate })), events: [], tools: { ...shop.tools }, counts: { ...shop.counts }, rng: () => 0.5 });
    const { score } = copy;
    if (!copy.slide(way[0], way[1])) continue;
    let value = (copy.score - score) * 0.6 + (16 - copy.dolls.length - copy.crates.length) * 6 + (way[1] === -1 ? -8 : 0);
    for (const doll of copy.dolls) {
      value += doll.level * doll.level * (doll.y + (SIZE - 1 - doll.x) * 0.5) * 0.12;
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        const other = copy.find(doll.x + dx, doll.y + dy);
        if (other) value -= Math.abs(other.level - doll.level) * 1.4;
      }
    }
    if (!best || value > best.value) best = { way, value };
  }
  return best?.way ?? null;
}
