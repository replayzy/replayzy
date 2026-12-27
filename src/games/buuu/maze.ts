/** Media planta de cada sala: la otra mitad es su espejo. `#` pared, `.` palomita, `o` linterna, `=` puerta, `-` vacío, `P` inicio. */
const HOUSE = ['####.##.#', '---#.#---', '####.#-#=', '----.--#-', '####.#-##'];
const HALVES = [
  ['#########', '#.......#', '#o##.##.#', '#........', '#.##.#.##', '#....#..#', ...HOUSE, '#.......#', '#.##.##.#', '#o.#....P', '##.#.#.##', '#....#..#', '#.#####.#', '#........', '#########'],
  ['#########', '#........', '#.#.###.#', '#o#.#....', '#.#.#.##.', '#........', ...HOUSE, '#........', '#.##.#.##', '#o#..#..P', '#.#.##.##', '#........', '#.##.###.', '#........', '#########'],
  ['#########', '#...#....', '#.#.#.##.', '#.#......', '#o####.##', '#........', ...HOUSE, '#......##', '#.##.#.##', '#....#..P', '#.####.#.', '#o..#....', '###.#.###', '###......', '#########'],
] as const;
export const MAZES: readonly (readonly string[])[] = HALVES.map((rows) => rows.map((half) => half + half.slice(0, 8).split('').toReversed().join('')));
export const COLS = 17;
export const ROWS = 19;

export type Cell = readonly [number, number];
export const WAYS = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] } as const;
export const wrap = (x: number) => (x + COLS) % COLS;
export const key = (x: number, y: number) => y * COLS + x;

export function open(maze: readonly string[], x: number, y: number, ghost = false) {
  const tile = maze[y]?.[wrap(x)] ?? '#';
  return tile !== '#' && (ghost || tile !== '=');
}

/** Pasos hasta cada casilla desde un origen. */
export function distances(maze: readonly string[], from: Cell) {
  const map = new Map([[key(from[0], from[1]), 0]]);
  const queue: Cell[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [dx, dy] of Object.values(WAYS)) {
      const [nx, ny] = [wrap(x + dx), y + dy];
      if (!open(maze, nx, ny, true) || map.has(key(nx, ny))) continue;
      map.set(key(nx, ny), map.get(key(x, y))! + 1);
      queue.push([nx, ny]);
    }
  }
  return map;
}
