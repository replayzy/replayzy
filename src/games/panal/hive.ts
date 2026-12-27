import type { Rng } from '@/game-kit/math';

export const AROUND = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as const;
export interface Cell { id: number; q: number; r: number; wasp: boolean; open: boolean; mark: boolean; near: number; pollen: boolean; jar: boolean }
/** Pista de borde: cuántas avispas hay en toda esa fila de celdas. */
export interface Line { q: number; r: number; way: number; cells: number[]; count: number }
export type Shape = 'round' | 'ring' | 'heart' | 'flower' | 'star' | 'wide' | 'tall';
export interface HivePlan { shape: Shape; radius: number; wasps: number; lines?: number; pollen?: number; jars?: number }
export type HiveEvent = { type: 'open'; cells: number[] } | { type: 'sting'; cell: number } | { type: 'jar'; cell: number } | { type: 'won' } | { type: 'lost' };

const inside: Record<Shape, (q: number, r: number, radius: number) => boolean> = {
  round: () => true,
  ring: (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 1,
  heart: (q, r, n) => !(r === -n) && !(r === -n + 1 && Math.abs(q + r / 2) < 1.1) && Math.abs(q + r / 2) <= n - Math.max(0, r) * 0.95 + 0.6,
  flower: (q, r, n) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) < n || ((q !== 0) !== (r !== 0)) || (q === -r && q !== 0) || Math.abs(q - r) < 2,
  star: (q, r, n) => Math.min(Math.abs(q), Math.abs(r), Math.abs(q + r)) < n / 2.6 || Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) < n - 1,
  wide: (_, r, n) => Math.abs(r) < n - 1,
  tall: (q, r, n) => Math.abs(q + r / 2) < n - 0.9,
};

/** Panal con avispas escondidas. Se reparte tras el primer toque y siempre se puede resolver sin adivinar. */
export class Hive {
  readonly cells: Cell[] = [];
  readonly lines: Line[] = [];
  readonly events: HiveEvent[] = [];
  readonly links: number[][];
  stings = 0;
  jars = 0;
  placed = false;
  over = false;
  /** ¿Se puede terminar solo con lógica? */
  fair = false;
  private readonly index = new Map<string, number>();

  constructor(private readonly plan: HivePlan, private readonly rng: Rng, readonly lives = 3) {
    const n = plan.radius;
    for (let r = -n; r <= n; r++) for (let q = Math.max(-n, -r - n); q <= Math.min(n, -r + n); q++) {
      if (!inside[plan.shape](q, r, n)) continue;
      this.index.set(`${q},${r}`, this.cells.length);
      this.cells.push({ id: this.cells.length, q, r, wasp: false, open: false, mark: false, near: 0, pollen: false, jar: false });
    }
    this.links = this.cells.map(({ q, r }) => AROUND.flatMap(([dq, dr]) => this.at(q + dq, r + dr) ?? []));
  }

  at(q: number, r: number) { return this.index.get(`${q},${r}`); }
  get left() { return this.plan.wasps - this.cells.filter((cell) => cell.mark || (cell.open && cell.wasp)).length; }

  private place(first: number) {
    this.placed = true;
    const safe = new Set([first, ...this.links[first]!]);
    const roomy = this.cells.map(({ id }) => id).filter((id) => !safe.has(id));
    let best: { wasps: number[]; pollen: number[]; lines: Line[]; known: number } | null = null;
    for (let attempt = 0; attempt < 60 && (!best || best.known < this.cells.length); attempt++) {
      const free = [...roomy];
      const take = () => free.splice(Math.floor(this.rng() * free.length), 1)[0]!;
      const wasps = Array.from({ length: Math.min(this.plan.wasps, free.length - 2) }, take);
      const pollen = Array.from({ length: Math.min(this.plan.pollen ?? 0, free.length) }, take);
      this.lay(wasps, pollen, this.plan.lines ? this.pickLines(this.plan.lines, wasps) : []);
      const known = this.solve(first);
      if (!best || known > best.known) best = { wasps, pollen, lines: [...this.lines], known };
    }
    this.lay(best!.wasps, best!.pollen, best!.lines);
    this.fair = best!.known === this.cells.length;
    const calm = this.cells.filter((cell) => !cell.wasp && cell.near > 0);
    for (let i = 0; i < (this.plan.jars ?? 2) && calm.length > 0; i++) calm.splice(Math.floor(this.rng() * calm.length), 1)[0]!.jar = true;
  }

  private lay(wasps: readonly number[], pollen: readonly number[], lines: readonly Line[]) {
    for (const cell of this.cells) [cell.wasp, cell.pollen] = [wasps.includes(cell.id), pollen.includes(cell.id)];
    for (const cell of this.cells) cell.near = this.links[cell.id]!.filter((id) => this.cells[id]!.wasp).length;
    this.lines.splice(0, 99, ...lines);
  }

  private pickLines(count: number, wasps: readonly number[]) {
    const all: Line[] = [];
    for (const { q, r } of this.cells) for (const way of [0, 1, 2]) {
      const [dq, dr] = AROUND[way]!;
      if (this.at(q - dq, r - dr) !== undefined) continue;
      const cells: number[] = [];
      for (let k = 0; k < 20; k++) {
        const id = this.at(q + dq * k, r + dr * k);
        if (id === undefined) break;
        cells.push(id);
      }
      if (cells.length >= 4) all.push({ q: q - dq, r: r - dr, way, cells, count: cells.filter((id) => wasps.includes(id)).length });
    }
    const chosen: Line[] = [];
    for (let i = 0; i < count && all.length > 0; i++) {
      const line = all.splice(Math.floor(this.rng() * all.length), 1)[0]!;
      if (chosen.some(({ q, r }) => q === line.q && r === line.r)) i -= 1;
      else chosen.push(line);
    }
    return chosen;
  }

  /** Lo que se puede deducir ahora: celdas seguras y avispas seguras. */
  deduce(open: ReadonlySet<number>, wasps: ReadonlySet<number>) {
    const rules: { cells: number[]; count: number }[] = [];
    const add = (cells: readonly number[], count: number) => {
      const unknown = cells.filter((id) => !open.has(id) && !wasps.has(id));
      if (unknown.length > 0) rules.push({ cells: unknown.toSorted((a, b) => a - b), count: count - cells.filter((id) => wasps.has(id)).length });
    };
    for (const id of open) if (!this.cells[id]!.pollen && !this.cells[id]!.wasp) add(this.links[id]!, this.cells[id]!.near);
    for (const line of this.lines) add(line.cells, line.count);
    add(this.cells.map(({ id }) => id), this.cells.filter(({ wasp }) => wasp).length);
    const safe = new Set<number>();
    const bad = new Set<number>();
    const read = ({ cells, count }: { cells: number[]; count: number }) => {
      if (count === 0) for (const id of cells) safe.add(id);
      else if (count === cells.length) for (const id of cells) bad.add(id);
    };
    for (const rule of rules) read(rule);
    if (safe.size + bad.size > 0) return { safe, bad };
    for (const a of rules) for (const b of rules) {
      if (a === b || a.cells.length > 8 || (b.cells.length > 12 && b !== rules.at(-1))) continue;
      const rest = b.cells.filter((id) => !a.cells.includes(id));
      const shared = b.cells.length - rest.length;
      if (shared === 0) continue;
      const only = a.cells.length - shared;
      if (only === 0) read({ cells: rest, count: b.count - a.count });
      // Aunque no esté dentro, si a `b` le sobran tantas como celdas propias tiene, todas las suyas son avispas.
      else if (b.count - a.count === rest.length && rest.length > 0) {
        for (const id of rest) bad.add(id);
        for (const id of a.cells) if (!b.cells.includes(id)) safe.add(id);
      }
    }
    return { safe, bad };
  }

  private solve(first: number) {
    const open = new Set<number>();
    const wasps = new Set<number>();
    const flood = (id: number) => {
      const queue = [id];
      open.add(id);
      for (const item of queue) if (this.cells[item]!.near === 0 && !this.cells[item]!.pollen) for (const other of this.links[item]!) if (!open.has(other)) {
        open.add(other);
        queue.push(other);
      }
    };
    flood(first);
    for (;;) {
      const { safe, bad } = this.deduce(open, wasps);
      if (safe.size + bad.size === 0) return open.size + wasps.size;
      for (const id of bad) wasps.add(id);
      for (const id of safe) if (!open.has(id)) flood(id);
    }
  }

  /** Una celda que ya se puede saber: para la abeja exploradora. */
  hint() {
    if (!this.placed) return this.at(0, 0) ?? Math.floor(this.cells.length / 2);
    const open = new Set(this.cells.filter((cell) => cell.open).map(({ id }) => id));
    const wasps = new Set(this.cells.filter((cell) => cell.wasp && cell.open).map(({ id }) => id));
    for (const id of wasps) open.delete(id);
    for (let i = 0; i < 40; i++) {
      const { safe, bad } = this.deduce(open, wasps);
      const [id] = safe;
      if (id !== undefined) return id;
      if (bad.size === 0) break;
      for (const item of bad) wasps.add(item);
    }
    return this.cells.find((cell) => !cell.open && !cell.wasp)?.id ?? -1;
  }

  toggle(id: number) {
    const cell = this.cells[id]!;
    if (this.over || cell.open) return false;
    cell.mark = !cell.mark;
    return true;
  }

  /** Destapa una celda. Sobre un número con todas sus avispas marcadas, destapa el resto. */
  open(id: number) {
    const cell = this.cells[id]!;
    if (this.over || cell.mark) return false;
    if (cell.open) {
      if (cell.wasp || cell.pollen || cell.near === 0) return false;
      const near = this.links[id]!.map((other) => this.cells[other]!);
      const known = near.filter((other) => other.mark || (other.open && other.wasp)).length;
      const rest = near.filter((other) => !other.open && !other.mark);
      if (known !== cell.near || rest.length === 0) return false;
      for (const other of rest) this.reveal(other.id);
      return true;
    }
    if (!this.placed) this.place(id);
    this.reveal(id);
    return true;
  }

  private reveal(id: number) {
    const cell = this.cells[id]!;
    if (cell.open || this.over) return;
    cell.open = true;
    if (cell.wasp) {
      this.stings += 1;
      this.events.push({ type: 'sting', cell: id });
      if (this.stings < this.lives) return;
      this.over = true;
      this.events.push({ type: 'lost' });
      return;
    }
    const queue = [id];
    for (const item of queue) {
      if (this.cells[item]!.jar) {
        this.jars += 1;
        this.events.push({ type: 'jar', cell: item });
      }
      if (this.cells[item]!.near > 0 || this.cells[item]!.pollen) continue;
      for (const other of this.links[item]!) if (!this.cells[other]!.open && !this.cells[other]!.mark) {
        this.cells[other]!.open = true;
        queue.push(other);
      }
    }
    this.events.push({ type: 'open', cells: queue });
    if (this.cells.some((item) => !item.wasp && !item.open)) return;
    this.over = true;
    this.events.push({ type: 'won' });
  }
}
