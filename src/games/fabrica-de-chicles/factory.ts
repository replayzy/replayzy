import { clamp, createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';
import { around, BEAR, cellAt, clear, COLS, emptyRow, pop, STONE, wide } from './sim';
import type { Hive } from './sim';

export const ROW = 0.87;
/** Fila que, al llenarse, atasca la máquina. */
export const LIMIT = 12;
export const GUN = -12.6;
const SPEED = 21;
/** Munición especial. */
export const BOMB = 20;
export type FactoryEvent = { type: 'shot' | 'bounce' | 'stick' | 'pop' | 'bear' | 'boom' | 'lower' | 'order' | 'gift' | 'swap' | 'over'; x: number; y: number; value?: number; cells?: { x: number; y: number; color: number }[]; loose?: { x: number; y: number; color: number }[] };

/** Un pedido tras otro: libera a los osos antes de que baje el techo. */
export class Factory {
  hive: Hive = [];
  shift = 0;
  angle = 0;
  shot: { x: number; y: number; vx: number; vy: number; color: number } | null = null;
  now = 0;
  next = 0;
  load = 1;
  misses = 0;
  streak = 0;
  order = 1;
  charge = 0;
  score = 0;
  time = 0;
  over = false;
  /** Pausa mientras caen los restos y entra el pedido nuevo. */
  rest = 0;
  readonly events: FactoryEvent[] = [];
  readonly counts = { bears: 0, gums: 0, orders: 0, fall: 0, bombs: 0, streak: 0, clean: 0, coins: 0 };
  readonly margin: number;
  private missed = false;
  private readonly rng: Rng;
  private readonly up: { bomb: number; bear: number; coin: number };

  constructor(seed: number, { jam = 0, bomb = 0, bear = 0, coin = 0 } = {}) {
    this.rng = createRng(seed);
    this.margin = 5 + jam;
    this.up = { bomb, bear, coin };
    this.stock();
  }

  get colors() { return Math.min(6, 4 + Math.floor((this.order - 1) / 2) * 0.5) | 0; }
  get bears() { return this.hive.flat().filter((cell) => cell >= BEAR).length; }
  get needed() { return 7 - this.up.bomb; }

  private emit(type: FactoryEvent['type'], x: number, y: number, more: Partial<FactoryEvent> = {}) {
    this.events.push({ type, x, y, ...more });
  }

  /** Centro de una casilla: x centrada en 0, y hacia abajo desde el techo. */
  spot(row: number, col: number) {
    return { x: col - (COLS - 1) / 2 + ((row + this.shift) % 2) * 0.5, y: -0.55 - row * ROW };
  }

  private fresh(row: number) {
    const line = emptyRow();
    for (let col = 0; col < wide(row, this.shift); col++) line[col] = col > 0 && this.rng() < 0.45 ? line[col - 1]! : Math.floor(this.rng() * this.colors);
    return line;
  }

  /** Cada pedido llega con su dibujo: bloque, arcos, columnas, rombo o cortina. */
  private stock() {
    const { order, rng } = this;
    this.shift = 0;
    this.hive = [];
    const rows = Math.min(8, 4 + Math.ceil(order / 2));
    const shape = (order - 1) % 5;
    for (let row = 0; row < rows; row++) {
      const line = this.fresh(row);
      const n = wide(row, 0);
      for (let col = 0; col < n; col++) {
        const far = Math.abs(col - (n - 1) / 2);
        const gap = row > 1 && ((shape === 1 && far < 1.2) || (shape === 2 && col % 3 === 2) || (shape === 3 && far > rows - row + 0.5) || (shape === 4 && far > 1.6 && far < 2.6));
        if (gap) line[col] = -1;
        else if (order > 2 && row > 0 && row < rows - 1 && rng() < 0.05 + order * 0.004) line[col] = STONE;
      }
      this.hive.push(line);
    }
    // Lo que nace sin apoyo no llega a entrar.
    clear(this.hive, [], 0);
    const homes = this.hive.flatMap((line, row) => line.flatMap((color, col) => (row > 0 && color >= 0 && color < STONE ? [[row, col] as const] : [])));
    for (let i = 0; i < Math.min(8, 2 + order); i++) {
      const [home] = homes.splice(Math.floor(rng() * homes.length), 1);
      if (home) this.hive[home[0]]![home[1]]! += BEAR;
    }
    while (this.hive.length < LIMIT + 3) this.hive.push(emptyRow());
    this.misses = 0;
    this.missed = false;
    this.now = this.pick();
    this.next = this.pick();
  }

  /** Solo sabores que queden en la máquina. */
  private pick() {
    const left = [...new Set(this.hive.flat().filter((cell) => cell >= 0).map((cell) => cell % BEAR))].filter((color) => color !== STONE);
    return left[Math.floor(this.rng() * left.length)] ?? Math.floor(this.rng() * this.colors);
  }

  aimAt(x: number, y: number) {
    this.angle = clamp(Math.atan2(x, y - GUN), -1.36, 1.36);
  }

  turn(by: number) {
    this.angle = clamp(this.angle + by, -1.36, 1.36);
  }

  swap() {
    if (this.shot || this.rest > 0) return;
    [this.now, this.next] = [this.next, this.now];
    this.load = 0.4;
    this.emit('swap', 0, GUN);
  }

  fire() {
    if (this.shot || this.load < 0.6 || this.rest > 0 || this.over) return;
    this.shot = { x: 0, y: GUN, vx: Math.sin(this.angle) * SPEED, vy: Math.cos(this.angle) * SPEED, color: this.now };
    if (this.now === BOMB) this.counts.bombs += 1;
    this.now = this.next;
    this.next = this.pick();
    this.load = 0;
    this.emit('shot', 0, GUN);
  }

  step(dt: number) {
    if (this.over) return;
    this.time += dt;
    this.load = Math.min(1, this.load + dt * 6);
    if (this.rest > 0) {
      this.rest -= dt;
      if (this.rest <= 0) this.stock();
      return;
    }
    for (let i = 0; i < 3 && this.shot; i++) this.fly(this.shot, dt / 3);
  }

  private fly(shot: NonNullable<Factory['shot']>, dt: number) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    const side = COLS / 2 - 0.5;
    if (Math.abs(shot.x) > side) {
      shot.x = clamp(shot.x, -side, side);
      shot.vx *= -1;
      this.emit('bounce', shot.x, shot.y);
    }
    if (shot.y > -0.55 || this.touches(shot.x, shot.y)) this.stick();
  }

  private touches(x: number, y: number) {
    return this.hive.some((line, row) => line.some((color, col) => {
      if (color < 0) return false;
      const p = this.spot(row, col);
      return Math.hypot(p.x - x, p.y - y) < 0.87;
    }));
  }

  /** Puntos por donde pasará el tiro, con sus rebotes. */
  guide(steps: number) {
    const points: { x: number; y: number }[] = [];
    let [x, y, vx] = [0, GUN, Math.sin(this.angle)];
    const vy = Math.cos(this.angle);
    for (let i = 0; i < steps * 4; i++) {
      x += vx * 0.16;
      y += vy * 0.16;
      if (Math.abs(x) > COLS / 2 - 0.5) vx *= -1;
      if (y > -0.55 || this.touches(x, y)) break;
      if (i % 4 === 3) points.push({ x, y });
    }
    return points;
  }

  private stick() {
    const { x, y, color } = this.shot!;
    this.shot = null;
    let best = { row: 0, col: 0, d: Infinity };
    for (let row = 0; row < this.hive.length; row++) for (let col = 0; col < wide(row, this.shift); col++) {
      if (cellAt(this.hive, row, col) >= 0) continue;
      if (row > 0 && !around(row, col, this.shift).some(([r, c]) => cellAt(this.hive, r, c) >= 0)) continue;
      const p = this.spot(row, col);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < best.d) best = { row, col, d };
    }
    const p = this.spot(best.row, best.col);
    if (color === BOMB) {
      const near = this.hive.flatMap((line, row) => line.flatMap((cell, col) => {
        const q = this.spot(row, col);
        return cell >= 0 && Math.hypot(q.x - p.x, q.y - p.y) < 1.9 ? [[row, col] as [number, number]] : [];
      }));
      this.emit('boom', p.x, p.y);
      this.reward(clear(this.hive, near, this.shift), p);
      return;
    }
    this.hive[best.row]![best.col] = color;
    const gone = pop(this.hive, best.row, best.col, this.shift);
    if (gone.group.length > 0) this.reward(gone, p);
    else {
      this.streak = 0;
      this.misses += 1;
      this.missed = true;
      this.emit('stick', p.x, p.y);
      if (this.misses >= this.margin) this.lower();
      this.check();
    }
  }

  private reward({ group, loose }: ReturnType<typeof clear>, at: { x: number; y: number }) {
    const place = (items: typeof group) => items.map(({ row, col, color }) => ({ ...this.spot(row, col), color }));
    const bears = [...group, ...loose].filter((item) => item.color >= BEAR).length;
    this.streak += 1;
    this.counts.streak = Math.max(this.counts.streak, this.streak);
    this.counts.gums += group.length + loose.length;
    this.counts.fall = Math.max(this.counts.fall, loose.length);
    this.counts.bears += bears;
    this.counts.coins += Math.floor((group.length + loose.length) / 5) + bears;
    const value = (group.length * 10 + loose.length * 20) * Math.min(this.streak, 5) + bears * (50 + this.up.bear * 15);
    this.score += value;
    this.emit('pop', at.x, at.y, { value, cells: place(group), loose: place(loose) });
    if (bears > 0) this.emit('bear', at.x, at.y, { value: bears });
    this.charge += 1 + Math.floor(loose.length / 4);
    if (this.charge >= this.needed) {
      this.charge = 0;
      this.next = BOMB;
      this.emit('gift', 0, GUN);
    }
    if (this.bears > 0) {
      if (this.now !== BOMB && !this.hive.some((line) => line.some((cell) => cell >= 0 && cell % BEAR === this.now))) this.now = this.pick();
      this.check();
      return;
    }
    const rest = clear(this.hive, this.hive.flatMap((line, row) => line.flatMap((cell, col) => (cell >= 0 ? [[row, col] as [number, number]] : []))), this.shift);
    const prize = 100 + this.order * 50 + rest.group.length * 10 + (this.missed ? 0 : 150);
    this.score += prize;
    this.counts.orders += 1;
    this.counts.coins += 5 + this.order * 2 + this.up.coin * 2;
    if (!this.missed) this.counts.clean += 1;
    this.order += 1;
    this.rest = 1.9;
    this.emit('order', 0, -5, { value: prize, loose: place(rest.group) });
  }

  private lower() {
    this.misses = 0;
    this.shift = 1 - this.shift;
    this.hive.unshift(this.fresh(0));
    this.hive.pop();
    this.emit('lower', 0, 0);
  }

  private check() {
    if (!this.hive.slice(LIMIT).some((line) => line.some((color) => color >= 0))) return;
    this.over = true;
    this.emit('over', 0, GUN);
  }
}
