import { createRng } from '@/game-kit/math';
import type { Rng } from '@/game-kit/math';

export type Cell = readonly [number, number];
export const DIRS: Record<string, Cell> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export interface Extra { kind: 'mail' | 'clock' | 'plow'; cell: Cell; left: number }
export type LineEvent = { type: 'people' | 'mail' | 'clock' | 'plow' | 'open' | 'arrive' | 'crash' | 'smash' | 'tunnel' | 'turn' | 'over'; cell: Cell; value?: number; why?: 'edge' | 'tail' | 'rock' };
export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const START = 4;

/** Cada viajero añade un vagón; con el tren lleno, a la estación. */
export class Line {
  cars: Cell[] = [];
  dir: Cell = [1, 0];
  t = 0;
  line = 1;
  aboard = 0;
  lives: number;
  score = 0;
  over = false;
  started = false;
  slow = 0;
  plow = false;
  /** Pausa tras descarrilar o al estrenar línea. */
  rest = 0;
  stop: Cell = [0, 0];
  station: Cell = [0, 0];
  open = false;
  rocks: Cell[] = [];
  tunnels: [Cell, Cell] | null = null;
  extra: Extra | null = null;
  readonly cols: number;
  readonly rows: number;
  readonly events: LineEvent[] = [];
  readonly counts = { people: 0, lines: 0, mail: 0, tunnels: 0, cars: 0, clean: 0, fares: 0 };
  private queue: Cell[] = [];
  private wait = 6;
  derailed = false;
  private crashed = false;
  private readonly rng: Rng;
  private readonly up: { clock: number; mail: number; plow: number; fare: number };

  constructor(seed: number, tall = false, { whistle = 0, clock = 0, mail = 0, plow = 0, fare = 0 } = {}) {
    this.rng = createRng(seed);
    [this.cols, this.rows] = tall ? [11, 15] : [15, 11];
    this.up = { clock, mail, plow, fare };
    this.lives = 3 + whistle;
    this.lay();
  }

  get need() { return Math.min(18, 5 + this.line * 2); }
  get speed() { return Math.min(8.6, 4.1 + this.line * 0.35 + this.aboard * 0.09) * (this.slow > 0 ? 0.6 : 1); }

  private emit(type: LineEvent['type'], cell: Cell, more: Partial<LineEvent> = {}) {
    this.events.push({ type, cell, ...more });
  }

  /** Plano nuevo: rocas sueltas y, desde la segunda línea, un túnel. */
  private lay() {
    const mid = Math.floor(this.rows / 2);
    this.rocks = [];
    this.tunnels = null;
    const taken: Cell[] = [];
    // Dos casillas de hueco entre obstáculos y ninguno en el borde: nunca se cierra el paso.
    const spot = (): Cell | null => {
      for (let i = 0; i < 60; i++) {
        const cell: Cell = [1 + Math.floor(this.rng() * (this.cols - 2)), 1 + Math.floor(this.rng() * (this.rows - 2))];
        if (cell[1] === mid && cell[0] < 9) continue;
        if (taken.every(([x, y]) => Math.max(Math.abs(x - cell[0]), Math.abs(y - cell[1])) > 1)) {
          taken.push(cell);
          return cell;
        }
      }
      return null;
    };
    if (this.line > 1) {
      const [a, b] = [spot(), spot()];
      if (a && b) this.tunnels = [a, b];
    }
    this.station = spot() ?? [this.cols - 2, 1];
    for (let i = 0; i < Math.min(9, this.line * 2 - 1); i++) {
      const rock = spot();
      if (rock) this.rocks.push(rock);
    }
    this.aboard = 0;
    this.open = false;
    this.extra = null;
    this.crashed = false;
    this.plow = this.up.plow > 0;
    this.depart();
    this.stop = this.free();
  }

  /** Coloca el tren en la salida, siempre por la fila del centro. */
  private depart() {
    const mid = Math.floor(this.rows / 2);
    this.cars = Array.from({ length: START }, (_, i) => [START - i - 1, mid] as Cell);
    this.dir = [1, 0];
    this.queue = [];
    this.t = 0;
    this.started = false;
  }

  private busy(cell: Cell) {
    return this.cars.some((car) => same(car, cell)) || this.rocks.some((rock) => same(rock, cell)) || (this.tunnels?.some((hole) => same(hole, cell)) ?? false) || same(this.station, cell) || same(this.stop, cell) || (this.extra !== null && same(this.extra.cell, cell));
  }

  private free(): Cell {
    const cells: Cell[] = [];
    const head = this.cars[0]!;
    for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++) if (!this.busy([x, y]) && Math.abs(head[0] - x) + Math.abs(head[1] - y) > 2) cells.push([x, y]);
    return cells[Math.floor(this.rng() * cells.length)] ?? [0, 0];
  }

  steer(name: string) {
    const next = DIRS[name];
    if (!next || this.over || this.rest > 0) return;
    this.started = true;
    const last = this.queue.at(-1) ?? this.dir;
    if (this.queue.length < 2 && next[0] !== -last[0] && next[1] !== -last[1] && !same(next, last)) {
      this.queue.push(next);
      this.emit('turn', this.cars[0]!);
    }
  }

  /** Casilla a la que irá la locomotora si nadie toca nada. */
  ahead(dir = this.queue[0] ?? this.dir): Cell {
    const head = this.cars[0]!;
    if (this.tunnels) {
      const [a, b] = this.tunnels;
      if (same(head, a) && !same(this.cars[1]!, b)) return b;
      if (same(head, b) && !same(this.cars[1]!, a)) return a;
    }
    return [head[0] + dir[0], head[1] + dir[1]];
  }

  step(dt: number) {
    if (this.over) return;
    this.rest = Math.max(0, this.rest - dt);
    if (this.rest > 0) return;
    if (this.derailed) {
      // Tras el susto, el tren vuelve a la salida con lo recogido.
      this.derailed = false;
      this.depart();
      if (this.cars.some((car) => same(car, this.stop))) this.stop = this.free();
    }
    if (!this.started) return;
    this.slow = Math.max(0, this.slow - dt);
    if (this.extra) {
      this.extra.left -= dt;
      if (this.extra.left <= 0) this.extra = null;
    } else {
      this.wait -= dt;
      if (this.wait <= 0) {
        const roll = this.rng();
        this.extra = { kind: roll < 0.6 ? 'mail' : roll < 0.82 || this.plow ? 'clock' : 'plow', cell: this.free(), left: 8 + this.up.mail };
        this.wait = 7 + this.rng() * 5;
      }
    }
    this.t += dt * this.speed;
    while (this.t >= 1 && !this.over && this.rest === 0) {
      this.t -= 1;
      this.advance();
    }
  }

  private advance() {
    const jump = this.tunnels?.some((hole) => same(hole, this.cars[0]!)) && this.ahead()[0] - this.cars[0]![0] !== (this.queue[0] ?? this.dir)[0];
    // Dentro del túnel no se gira: el giro espera a la salida.
    if (!jump) this.dir = this.queue.shift() ?? this.dir;
    const next = this.ahead(this.dir);
    if (this.tunnels?.some((hole) => same(hole, next)) && Math.abs(next[0] - this.cars[0]![0]) + Math.abs(next[1] - this.cars[0]![1]) > 1) {
      this.counts.tunnels += 1;
      this.emit('tunnel', next);
    }
    const out = next[0] < 0 || next[1] < 0 || next[0] >= this.cols || next[1] >= this.rows;
    const rock = this.rocks.findIndex((one) => same(one, next));
    if (rock >= 0 && this.plow) {
      this.rocks.splice(rock, 1);
      this.plow = false;
      this.score += 15;
      this.emit('smash', next, { value: 15 });
    } else if (out || rock >= 0 || (same(next, this.station) && !this.open) || this.cars.slice(0, -1).some((car) => same(car, next))) {
      this.crash(out ? 'edge' : rock >= 0 || same(next, this.station) ? 'rock' : 'tail');
      return;
    }
    this.cars.unshift(next);
    if (same(next, this.station)) {
      this.arrive();
      return;
    }
    if (this.extra && same(this.extra.cell, next)) {
      const { kind, left } = this.extra;
      this.extra = null;
      let value = 0;
      if (kind === 'mail') {
        value = 15 + Math.ceil(left) * 3 + this.up.mail * 4;
        this.counts.mail += 1;
        this.counts.fares += 2;
        this.score += value;
      } else if (kind === 'clock') this.slow = 6 + this.up.clock * 1.2;
      else this.plow = true;
      this.emit(kind, next, { value });
    }
    if (!same(this.stop, next)) {
      this.cars.pop();
      return;
    }
    this.aboard += 1;
    this.counts.people += 1;
    this.counts.fares += this.rng() < 0.6 + this.up.fare * 0.25 ? 1 : 0;
    this.score += 10;
    this.stop = this.free();
    this.emit('people', next, { value: 10 });
    if (this.aboard !== this.need) return;
    this.open = true;
    this.emit('open', this.station);
  }

  private arrive() {
    const many = this.cars.length - 2;
    const value = 30 + many * 5 + this.line * 10;
    this.score += value;
    this.counts.lines += 1;
    this.counts.cars = Math.max(this.counts.cars, many);
    this.counts.fares += 5 + this.line;
    if (!this.crashed) this.counts.clean += 1;
    this.line += 1;
    this.emit('arrive', this.station, { value });
    this.lay();
    this.rest = 1.4;
  }

  private crash(why: 'edge' | 'tail' | 'rock') {
    this.lives -= 1;
    this.crashed = true;
    this.t = 0;
    this.emit('crash', this.cars[0]!, { why });
    if (this.lives <= 0) {
      this.over = true;
      this.emit('over', this.cars[0]!, { why });
      return;
    }
    this.derailed = true;
    this.rest = 1.3;
  }
}
