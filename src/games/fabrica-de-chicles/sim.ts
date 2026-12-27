/** Panal de chicles. Las filas impares van medio chicle a la derecha. */
export const COLS = 9;
export const COLORS = 6;
/** Caramelo duro: no se junta con nadie, solo cae si pierde el apoyo. */
export const STONE = 6;
/** Un oso atrapado suma 10 al color de su chicle. */
export const BEAR = 10;
/** -1 vacío; 0..5 color; 6 duro; +10 con oso dentro. */
export type Hive = number[][];

export const emptyRow = (): number[] => Array.from({ length: COLS }, () => -1);
/** Las filas desplazadas tienen un hueco menos. */
export const wide = (row: number, shift: number) => ((row + shift) % 2 ? COLS - 1 : COLS);

export function around(row: number, col: number, shift: number) {
  const odd = (row + shift) % 2;
  return [[row, col - 1], [row, col + 1], [row - 1, col - 1 + odd], [row - 1, col + odd], [row + 1, col - 1 + odd], [row + 1, col + odd]] as [number, number][];
}

export const cellAt = (hive: Hive, row: number, col: number) => hive[row]?.[col] ?? -1;

/** Vecinos conectados desde un punto que cumplen la condición. */
function flood(hive: Hive, start: [number, number][], shift: number, ok: (color: number) => boolean) {
  const seen = new Map<string, [number, number]>();
  const queue = [...start];
  while (queue.length > 0) {
    const [row, col] = queue.pop()!;
    const key = `${row},${col}`;
    const color = cellAt(hive, row, col);
    if (seen.has(key) || color < 0 || !ok(color)) continue;
    seen.set(key, [row, col]);
    queue.push(...around(row, col, shift));
  }
  return seen;
}

/** Quita el grupo si son tres o más y lo que se quede colgando. */
export function pop(hive: Hive, row: number, col: number, shift: number) {
  const color = cellAt(hive, row, col) % BEAR;
  const group = color === STONE ? [] : [...flood(hive, [[row, col]], shift, (other) => other % BEAR === color).values()];
  return group.length < 3 ? { group: [], loose: [] } : clear(hive, group, shift);
}

/** Vacía unas casillas y suelta lo que se quede colgando. */
export function clear(hive: Hive, group: [number, number][], shift: number) {
  const take = (cells: [number, number][]) => cells.map(([r, c]) => {
    const was = cellAt(hive, r, c);
    hive[r]![c] = -1;
    return { row: r, col: c, color: was };
  });
  const popped = take(group);
  const held = flood(hive, (hive[0] ?? []).map((_, c) => [0, c] as [number, number]), shift, () => true);
  const loose: [number, number][] = [];
  hive.forEach((line, r) => line.forEach((value, c) => {
    if (value >= 0 && !held.has(`${r},${c}`)) loose.push([r, c]);
  }));
  return { group: popped, loose: take(loose) };
}
