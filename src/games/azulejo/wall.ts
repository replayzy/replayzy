import { createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export const SIZE = 8;
/** Ladrillo viejo: ocupa sitio hasta que se limpia su fila. */
export const BRICK = 5;
/** Un dibujo suma 10, 20 o 30 al tono: sol, pez o gallo. */
export const EMBLEMS = ['sol', 'pez', 'gallo'] as const;
export const TOOLS = ['hammer', 'turn', 'swap'] as const;
export type Tool = (typeof TOOLS)[number];
/** Piezas posibles; las más grandes salen menos. */
export const SHAPES = [
  ['#'], ['##'], ['#', '#'], ['###'], ['#', '#', '#'], ['####'], ['#', '#', '#', '#'],
  ['##', '##'], ['##', '##'], ['#.', '##'], ['.#', '##'], ['##', '#.'], ['##', '.#'],
  ['#.', '#.', '##'], ['.#', '.#', '##'], ['###', '#..'], ['###', '..#'], ['.#.', '###'], ['###', '.#.'],
  ['##.', '.##'], ['.##', '##.'], ['###', '###'], ['###', '###', '###'], ['#####'],
] as const;
export interface Piece { cells: readonly (readonly [number, number])[]; cols: number; rows: number; tone: number; /** Qué casilla lleva dibujo y cuál. */ mark: number; emblem: number }
export interface Goal { emblem: number; need: number; have: number }
export type WallEvent =
  | { type: 'place'; col: number; row: number }
  | { type: 'clear'; cells: { at: number; tone: number }[]; lines: number; value: number; streak: number }
  | { type: 'smash'; cells: { at: number; tone: number }[] }
  | { type: 'order'; value: number; gift: Tool }
  | { type: 'bricks'; cells: number[] }
  | { type: 'deal' | 'stuck' | 'over' };

const FULL_LINES = Array.from({ length: SIZE }, (_, i) => [Array.from({ length: SIZE }, (_x, x) => i * SIZE + x), Array.from({ length: SIZE }, (_y, y) => y * SIZE + i)]).flat();

/** Encargos de fachada: completa líneas, recoge los dibujos y no te quedes sin sitio. */
export class Wall {
  readonly grid: number[] = Array.from({ length: SIZE * SIZE }, () => 0);
  tray: (Piece | null)[];
  order = 1;
  goals: Goal[] = [];
  streak = 0;
  score = 0;
  over = false;
  readonly tools: Record<Tool, number>;
  readonly events: WallEvent[] = [];
  readonly counts = { placed: 0, lines: 0, orders: 0, multi: 0, emblems: 0, streak: 0, tools: 0, coins: 0 };
  private readonly rng: Rng;
  private readonly up: { emblem: number; coin: number };

  constructor(seed: number, { hammer = 0, turn = 0, swap = 0, emblem = 0, coin = 0 } = {}) {
    this.rng = createRng(seed);
    this.up = { emblem, coin };
    this.tools = { hammer: 1 + hammer, turn: 1 + turn, swap: 1 + swap };
    this.ask();
    this.tray = this.deal();
  }

  private ask() {
    const { order, rng } = this;
    const kinds = Math.min(3, 1 + Math.floor((order - 1) / 2));
    const first = Math.floor(rng() * 3);
    this.goals = Array.from({ length: kinds }, (_, i) => ({ emblem: (first + i) % 3, need: Math.min(9, Math.round((4 + order) / kinds) + 1), have: 0 }));
  }

  private deal() {
    const pieces: (Piece | null)[] = [];
    for (let i = 0; i < 3; i++) pieces.push(this.make(SHAPES[Math.floor(this.rng() * SHAPES.length)]!));
    // Al menos una tiene que caber: si no, se cambia por una pequeña que quepa.
    if (!pieces.some((piece) => this.room(piece!))) {
      const small = SHAPES.slice(0, 7).map((shape) => this.make(shape)).filter((piece) => this.room(piece));
      const chosen = small[Math.floor(this.rng() * small.length)];
      if (chosen) pieces[1] = chosen;
    }
    return pieces;
  }

  private make(shape: readonly string[]): Piece {
    const cells = shape.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y] as const] : [])));
    const wanted = this.goals.filter((goal) => goal.have < goal.need);
    const goal = this.rng() < 0.5 + this.up.emblem * 0.07 ? wanted[Math.floor(this.rng() * wanted.length)] : undefined;
    return { cells, cols: shape[0]!.length, rows: shape.length, tone: 1 + Math.floor(this.rng() * 4), mark: goal ? Math.floor(this.rng() * cells.length) : -1, emblem: goal ? goal.emblem : -1 };
  }

  fits(piece: Piece, col: number, row: number) {
    return piece.cells.every(([x, y]) => col + x >= 0 && row + y >= 0 && col + x < SIZE && row + y < SIZE && this.grid[(row + y) * SIZE + col + x] === 0);
  }

  room(piece: Piece) {
    return this.grid.some((_, i) => this.fits(piece, i % SIZE, Math.floor(i / SIZE)));
  }

  /** Casillas que se cobrarían al soltar aquí la pieza. */
  preview(piece: Piece, col: number, row: number) {
    const mine = new Set(piece.cells.map(([x, y]) => (row + y) * SIZE + col + x));
    return new Set(FULL_LINES.filter((cells) => cells.every((c) => this.grid[c] !== 0 || mine.has(c))).flat());
  }

  place(slot: number, col: number, row: number) {
    const piece = this.tray[slot];
    if (!piece || this.over || !this.fits(piece, col, row)) return false;
    piece.cells.forEach(([x, y], i) => { this.grid[(row + y) * SIZE + col + x] = piece.tone + (i === piece.mark ? (piece.emblem + 1) * 10 : 0); });
    this.score += piece.cells.length;
    this.counts.placed += 1;
    this.tray[slot] = null;
    this.events.push({ type: 'place', col: col + piece.cols / 2, row: row + piece.rows / 2 });
    this.collect();
    this.refill();
    return true;
  }

  private refill() {
    if (this.tray.every((item) => item === null)) {
      this.tray = this.deal();
      this.events.push({ type: 'deal' });
    }
    this.check();
  }

  private check() {
    if (this.tray.some((item) => item && this.room(item))) return;
    if (TOOLS.some((tool) => this.tools[tool] > 0)) this.events.push({ type: 'stuck' });
    else {
      this.over = true;
      this.events.push({ type: 'over' });
    }
  }

  private gather(cells: Iterable<number>) {
    const out: { at: number; tone: number }[] = [];
    for (const at of cells) {
      const tone = this.grid[at]!;
      if (tone === 0) continue;
      out.push({ at, tone });
      this.grid[at] = 0;
      const goal = tone >= 10 ? this.goals.find((item) => item.emblem === Math.floor(tone / 10) - 1) : undefined;
      if (tone >= 10) this.counts.emblems += 1;
      if (goal) goal.have = Math.min(goal.need, goal.have + 1);
    }
    return out;
  }

  private collect() {
    const full = FULL_LINES.filter((cells) => cells.every((c) => this.grid[c] !== 0));
    if (full.length === 0) {
      this.streak = 0;
      return;
    }
    this.streak += 1;
    this.counts.lines += full.length;
    this.counts.multi = Math.max(this.counts.multi, full.length);
    this.counts.streak = Math.max(this.counts.streak, this.streak);
    this.counts.coins += full.length;
    const value = full.length ** 2 * 10 * this.streak;
    this.score += value;
    this.events.push({ type: 'clear', cells: this.gather(new Set(full.flat())), lines: full.length, value, streak: this.streak });
    this.deliver();
  }

  private deliver() {
    if (this.goals.some((goal) => goal.have < goal.need)) return;
    const value = 50 + this.order * 50;
    this.score += value;
    this.counts.orders += 1;
    this.counts.coins += 6 + this.order * 2 + this.up.coin * 2;
    const gift = TOOLS[this.counts.orders % 3]!;
    this.tools[gift] += 1;
    this.order += 1;
    this.ask();
    this.events.push({ type: 'order', value, gift });
    // La fachada nueva trae desconchones.
    const free = this.grid.flatMap((tone, i) => (tone === 0 ? [i] : []));
    const cells = Array.from({ length: this.order > 2 && free.length > 34 ? Math.min(5, this.order - 1) : 0 }, () => free.splice(Math.floor(this.rng() * free.length), 1)[0]!);
    for (const at of cells) this.grid[at] = BRICK;
    if (cells.length > 0) this.events.push({ type: 'bricks', cells });
  }

  use(tool: Tool, at = -1) {
    if (this.over || this.tools[tool] < 1) return false;
    if (tool === 'hammer') {
      const [x, y] = [at % SIZE, Math.floor(at / SIZE)];
      const near = this.grid.flatMap((tone, i) => (tone > 0 && Math.abs((i % SIZE) - x) < 2 && Math.abs(Math.floor(i / SIZE) - y) < 2 ? [i] : []));
      if (at < 0 || near.length === 0) return false;
      this.events.push({ type: 'smash', cells: this.gather(near) });
    } else if (tool === 'swap') {
      this.tray = this.deal();
      this.events.push({ type: 'deal' });
    } else {
      this.tray = this.tray.map((piece) => piece && { ...piece, cols: piece.rows, rows: piece.cols, cells: piece.cells.map(([x, y]) => [piece.rows - 1 - y, x] as const) });
    }
    this.tools[tool] -= 1;
    this.counts.tools += 1;
    this.deliver();
    this.check();
    return true;
  }
}
