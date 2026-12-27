import { createRng } from '@/game-kit/math';

/** 1 fría, 2 caliente, 3 mezclada. */
export type Water = 0 | 1 | 2 | 3;
export interface Pipe { open: boolean[]; goal: string; water: 1 | 2; turns: number; rusty: boolean; link: number; wet: Water; far: number }
export interface Plan { cols: number; rows: number; seed: number; hot?: boolean; rusty?: number; gears?: number; holes?: number }
/** Lados en orden: arriba, derecha, abajo, izquierda. */
export const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const rotate = (open: readonly boolean[]) => [open[3]!, open[0]!, open[1]!, open[2]!];

/** Instalación que se dibuja ya resuelta y luego se desordena: siempre tiene solución. */
export class Plumbing {
  readonly cols: number;
  readonly rows: number;
  readonly pipes: (Pipe | null)[];
  readonly sources: number[] = [];
  readonly par: number;
  moves = 0;

  constructor(plan: Plan) {
    const { cols, rows } = plan;
    [this.cols, this.rows] = [cols, rows];
    const total = cols * rows;
    for (let attempt = 0; ; attempt++) {
      const rng = createRng(plan.seed + attempt * 1009);
      const pipes = this.grow(plan, rng);
      if (!pipes) continue;
      this.pipes = pipes;
      const live = pipes.flatMap((pipe, i) => (pipe && !this.sources.includes(i) ? [i] : []));
      const draw = () => live.splice(Math.floor(rng() * live.length), 1)[0]!;
      // Primero los engranajes (van por parejas), luego el óxido, y se desordena el resto.
      for (let i = 0; i < (plan.gears ?? 0) && live.length > 8; i++) {
        const [a, b] = [draw(), draw()];
        [pipes[a]!.link, pipes[b]!.link] = [b, a];
        this.scramble([a, b], 1 + Math.floor(rng() * 3));
      }
      for (let i = 0; i < (plan.rusty ?? 0) && live.length > 5; i++) pipes[draw()]!.rusty = true;
      for (const i of [...live, ...this.sources]) this.scramble([i], Math.floor(rng() * 4));
      this.pour();
      this.par = this.left();
      if (this.par >= total * 0.55 && !this.solved) return;
    }
  }

  private grow({ cols, rows, hot, holes = 0 }: Plan, rng: () => number) {
    const total = cols * rows;
    const middle = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    this.sources.splice(0, 9, ...(hot ? [Math.floor(rows / 2) * cols + 1, Math.floor((rows - 1) / 2) * cols + cols - 2] : [middle]));
    const pipes: (Pipe | null)[] = Array.from({ length: total }, () => ({ open: [false, false, false, false], goal: '', water: 1, turns: 0, rusty: false, link: -1, wet: 0, far: 0 }));
    for (let i = 0; i < holes; i++) {
      const cell = Math.floor(rng() * total);
      if (!this.sources.includes(cell)) pipes[cell] = null;
    }
    const count = pipes.filter(Boolean).length;
    const seen = new Set(this.sources);
    const inside = this.sources.map((source) => [source]);
    this.sources.forEach((source, i) => { pipes[source]!.water = i === 0 ? 1 : 2; });
    for (let guard = 0; seen.size < count; guard++) {
      if (guard > 6000) return null;
      const side = inside.length > 1 && inside[0]!.length > inside[1]!.length ? 1 : 0;
      const list = inside[rng() < 0.85 ? side : inside.length - 1]!;
      const from = list[Math.floor(rng() ** 0.6 * list.length)]!;
      const way = Math.floor(rng() * 4);
      const to = this.neighbour(from, way);
      if (to === null || !pipes[to] || seen.has(to) || pipes[from]!.open.filter(Boolean).length > 2) continue;
      pipes[from]!.open[way] = true;
      pipes[to].open[(way + 2) % 4] = true;
      pipes[to].water = pipes[from]!.water;
      seen.add(to);
      list.push(to);
    }
    if (inside.some((list) => list.length < count * 0.3 * (inside.length > 1 ? 1 : 0))) return null;
    for (const pipe of pipes) if (pipe) pipe.goal = pipe.open.join();
    return pipes;
  }

  private scramble(cells: readonly number[], times: number) {
    for (const cell of cells) for (let k = 0; k < times; k++) this.pipes[cell]!.open = rotate(this.pipes[cell]!.open);
  }

  neighbour(index: number, side: number) {
    const [dx, dy] = SIDES[side]!;
    const [x, y] = [(index % this.cols) + dx, Math.floor(index / this.cols) + dy];
    return x < 0 || y < 0 || x >= this.cols || y >= this.rows ? null : y * this.cols + x;
  }

  /** Giros que faltan para dejar una casilla (y su pareja) como en el plano. */
  turnsFor(index: number) {
    const pair = [this.pipes[index]!, ...(this.pipes[index]!.link >= 0 ? [this.pipes[this.pipes[index]!.link]!] : [])];
    let opens = pair.map(({ open }) => [...open]);
    for (let k = 0; k < 4; k++) {
      if (opens.every((open, i) => open.join() === pair[i]!.goal)) return k;
      opens = opens.map(rotate);
    }
    return 0;
  }

  private left() { return this.pipes.reduce((sum, pipe, i) => sum + (pipe && (pipe.link < 0 || pipe.link > i) ? this.turnsFor(i) : 0), 0); }

  isEnd(index: number) { return !this.sources.includes(index) && this.pipes[index]!.open.filter(Boolean).length === 1; }

  turn(index: number, free = false) {
    const pipe = this.pipes[index];
    if (!pipe || pipe.rusty) return false;
    for (const item of [pipe, ...(pipe.link >= 0 ? [this.pipes[pipe.link]!] : [])]) {
      item.open = rotate(item.open);
      item.turns += 1;
    }
    if (!free) this.moves += 1;
    this.pour();
    return true;
  }

  /** Coloca bien un tubo equivocado y lo deja fijo. Devuelve cuál. */
  fix(rng: () => number) {
    const wrong = this.pipes.flatMap((pipe, i) => (pipe && !pipe.rusty && this.turnsFor(i) > 0 ? [i] : []));
    const index = wrong[Math.floor(rng() * wrong.length)];
    if (index === undefined) return -1;
    for (let k = this.turnsFor(index); k > 0; k--) this.turn(index, true);
    return index;
  }

  private pour() {
    for (const pipe of this.pipes) if (pipe) [pipe.wet, pipe.far] = [0, 0];
    this.sources.forEach((source, i) => {
      const bit = i === 0 ? 1 : 2;
      const queue = [source];
      const seen = new Set(queue);
      this.pipes[source]!.wet = (this.pipes[source]!.wet | bit) as Water;
      for (const index of queue) this.pipes[index]!.open.forEach((open, side) => {
        const next = this.neighbour(index, side);
        const pipe = next === null ? null : this.pipes[next];
        if (!open || next === null || !pipe || seen.has(next) || !pipe.open[(side + 2) % 4]) return;
        pipe.wet = (pipe.wet | bit) as Water;
        pipe.far = this.pipes[index]!.far + 1;
        seen.add(next);
        queue.push(next);
      });
    });
  }

  /** Bocas con agua que no dan a ningún tubo: por ahí gotea. */
  leaks() {
    return this.pipes.flatMap((pipe, index) => (pipe?.wet ? pipe.open.flatMap((open, side) => {
      const next = this.neighbour(index, side);
      return open && !(next !== null && this.pipes[next]?.open[(side + 2) % 4]) ? [{ index, side, water: pipe.wet }] : [];
    }) : []));
  }

  /** Bien servida: con agua, sin mezclar y de la temperatura que toca. */
  served(index: number) { return this.pipes[index]!.wet === this.pipes[index]!.water; }
  get wet() { return this.pipes.filter((_, i) => this.pipes[i] && this.served(i)).length; }
  get total() { return this.pipes.filter(Boolean).length; }
  get solved() { return this.wet === this.total; }
}
