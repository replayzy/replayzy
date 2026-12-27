export interface Clue { n: number; c: string }

/** Grupos seguidos de una línea. En color, dos grupos de distinto color pueden ir pegados. */
export function clues(cells: readonly string[], color = false): Clue[] {
  const groups: Clue[] = [];
  let last = '.';
  for (const cell of cells) {
    const now = cell === '.' ? '.' : color ? cell : '#';
    if (now !== '.' && now === last) groups.at(-1)!.n += 1;
    else if (now !== '.') groups.push({ n: 1, c: now });
    last = now;
  }
  return groups;
}

/**
 * Lo que se sabe seguro de una línea. `known`: '' sin saber, '.' hueco o el color.
 * Devuelve la línea con todo lo que se deduce, o null si es imposible.
 */
export function deduce(known: readonly string[], groups: readonly Clue[]): string[] | null {
  const n = known.length;
  const g = groups.length;
  const fits = (k: number, at: number) => {
    const { n: size, c } = groups[k]!;
    if (at + size > n) return false;
    for (let i = at; i < at + size; i++) if (known[i] !== '' && known[i] !== c) return false;
    return true;
  };
  /** ok[k][i]: los grupos desde el k caben en las casillas desde la i. */
  const ok = Array.from({ length: g + 1 }, () => Array.from({ length: n + 2 }, () => false));
  for (let i = n; i >= 0; i--) ok[g]![i] = i === n || ((known[i] === '' || known[i] === '.') && ok[g]![i + 1]!);
  const after = (k: number, at: number) => at + groups[k]!.n;
  const joins = (k: number, end: number) => (k + 1 < g && groups[k + 1]!.c === groups[k]!.c ? end < n && (known[end] === '' || known[end] === '.') && ok[k + 1]![end + 1]! : ok[k + 1]![end]!);
  for (let k = g - 1; k >= 0; k--) for (let i = n - 1; i >= 0; i--) ok[k]![i] = (fits(k, i) && joins(k, after(k, i))) || ((known[i] === '' || known[i] === '.') && ok[k]![i + 1]!);
  if (!ok[0]![0]) return null;
  const can = Array.from({ length: n }, () => new Set<string>());
  const seen = new Set<number>();
  const walk = (k: number, i: number) => {
    const id = k * (n + 2) + i;
    if (seen.has(id) || i >= n) return;
    seen.add(id);
    if ((known[i] === '' || known[i] === '.') && ok[k]![i + 1]!) {
      can[i]!.add('.');
      walk(k, i + 1);
    }
    if (k >= g || !fits(k, i) || !joins(k, after(k, i))) return;
    const end = after(k, i);
    for (let j = i; j < end; j++) can[j]!.add(groups[k]!.c);
    if (k + 1 < g && groups[k + 1]!.c === groups[k]!.c) {
      can[end]!.add('.');
      walk(k + 1, end + 1);
    } else walk(k + 1, end);
  };
  walk(0, 0);
  return can.map((set) => (set.size === 1 ? [...set][0]! : ''));
}

/** Resuelve un mosaico línea a línea, como lo haría una persona. `known` se modifica. */
export function solve(across: readonly (readonly Clue[])[], down: readonly (readonly Clue[])[], known: string[], once = false) {
  const [cols, rows] = [down.length, across.length];
  const lines = [...across.map((groups, y) => ({ groups, cells: Array.from({ length: cols }, (_, x) => y * cols + x) })), ...down.map((groups, x) => ({ groups, cells: Array.from({ length: rows }, (_, y) => y * cols + x) }))];
  for (let go = true; go;) {
    go = false;
    for (const { groups, cells } of lines) {
      const next = deduce(cells.map((i) => known[i]!), groups);
      if (!next) return known;
      for (const [k, i] of cells.entries()) if (known[i] === '' && next[k] !== '') {
        known[i] = next[k]!;
        go = true;
      }
      if (once && go) return known;
    }
  }
  return known;
}
