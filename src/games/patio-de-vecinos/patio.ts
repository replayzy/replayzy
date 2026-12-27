/**
 * El patio. Cada vecino, al despertarse o dormirse, arrastra a otros:
 *  n normal: los de al lado · r cotilla: toda su planta · c tuberías: toda su columna
 *  x gato de tejado: las cuatro diagonales · o sordo: sólo él mismo · s «No molestar»: no se le puede llamar
 *  1-3: ventanas unidas por el mismo tendedero · . pared sin ventana
 */
export interface Plan { id: string; name: string; /** Filas de letras. */ map: readonly string[]; /** Filas de 0 y 1: qué luces empiezan encendidas. */ lit: readonly string[]; par: number }

export class Patio {
  readonly cols: number;
  readonly rows: number;
  readonly kinds: readonly string[];
  readonly lights: boolean[];
  readonly history: number[] = [];
  constructor(plan: Pick<Plan, 'map' | 'lit'>) {
    this.cols = plan.map[0]!.length;
    this.rows = plan.map.length;
    this.kinds = [...plan.map.join('')];
    this.lights = [...plan.lit.join('')].map((bit) => bit === '1');
  }
  get solved() { return !this.lights.includes(true); }
  get left() { return this.lights.filter(Boolean).length; }
  can(i: number) { return i >= 0 && i < this.kinds.length && this.kinds[i] !== '.' && this.kinds[i] !== 's'; }

  /** A quién afecta llamar a una ventana. */
  reach(i: number): number[] {
    const { cols, rows, kinds } = this;
    const kind = kinds[i]!;
    const [x, y] = [i % cols, Math.floor(i / cols)];
    const out: number[] = [];
    for (let j = 0; j < kinds.length; j++) {
      if (kinds[j] === '.') continue;
      const [dx, dy] = [Math.abs((j % cols) - x), Math.abs(Math.floor(j / cols) - y)];
      const cross = dx + dy <= 1;
      if (j === i || (kind === 'r' ? dy === 0 : kind === 'c' ? dx === 0 : kind === 'x' ? dx === 1 && dy === 1 : kind === 'o' ? false : cross || (kind >= '1' && kind <= '3' && kinds[j] === kind))) out.push(j);
    }
    return rows ? out : [];
  }

  ring(i: number) {
    if (!this.can(i)) return false;
    this.history.push(i);
    for (const j of this.reach(i)) this.lights[j] = !this.lights[j];
    return true;
  }

  undo() {
    const last = this.history.pop();
    if (last === undefined) return -1;
    for (const j of this.reach(last)) this.lights[j] = !this.lights[j];
    return last;
  }
}

/** Llamadas mínimas para dormir a todos, o null si no se puede. Es un sistema lineal módulo 2. */
export function solve(patio: Patio): number[] | null {
  const n = patio.kinds.length;
  const presses = patio.kinds.flatMap((_, i) => (patio.can(i) ? [i] : []));
  const m = presses.length;
  const reach = presses.map((i) => new Set(patio.reach(i)));
  const lines = Array.from({ length: n }, (_, j) => [...reach.map((set) => Number(set.has(j))), Number(patio.lights[j])]);
  const pivots: number[] = [];
  let row = 0;
  for (let col = 0; col < m && row < n; col++) {
    const from = lines.findIndex((line, k) => k >= row && line[col] === 1);
    if (from < 0) continue;
    [lines[row], lines[from]] = [lines[from]!, lines[row]!];
    for (const [k, line] of lines.entries()) if (k !== row && line[col] === 1) for (let c = col; c <= m; c++) line[c]! ^= lines[row]![c]!;
    pivots.push(col);
    row += 1;
  }
  if (lines.slice(row).some((line) => line[m] === 1)) return null;
  const free = presses.map((_, c) => c).filter((c) => !pivots.includes(c)).slice(0, 12);
  let best: number[] | null = null;
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const pick = presses.map(() => 0);
    for (const [k, c] of free.entries()) pick[c] = (mask >> k) & 1;
    for (const [k, c] of pivots.entries()) pick[c] = free.reduce((sum, f) => sum ^ (lines[k]![f]! & pick[f]!), lines[k]![m]!);
    const answer = presses.filter((_, c) => pick[c]);
    if (!best || answer.length < best.length) best = answer;
  }
  return best;
}
