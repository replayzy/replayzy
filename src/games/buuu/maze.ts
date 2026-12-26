/** `#` pared, `.` palomita, `o` linterna, `=` puerta de los fantasmas, `-` vacío sin palomita, `P` inicio. */
export const MAZE = [
  '#################',
  '#.......#.......#',
  '#o##.##.#.##.##o#',
  '#...............#',
  '#.##.#.###.#.##.#',
  '#....#..#..#....#',
  '####.##.#.##.####',
  '---#.#-----#.#---',
  '####.#-#=#-#.####',
  '----.--#-#--.----',
  '####.#-###-#.####',
  '#.......#.......#',
  '#.##.##.#.##.##.#',
  '#o.#....P....#.o#',
  '##.#.#.###.#.#.##',
  '#....#..#..#....#',
  '#.#####.#.#####.#',
  '#...............#',
  '#################',
] as const;
export const COLS = MAZE[0].length;
export const ROWS = MAZE.length;

export type Cell = readonly [number, number];
export const WAYS = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] } as const;
export const wrap = (x: number) => (x + COLS) % COLS;

export function open(x: number, y: number, ghost = false) {
  const tile = MAZE[y]?.[wrap(x)] ?? '#';
  return tile !== '#' && (ghost || tile !== '=');
}

/** Pasos hasta cada casilla desde un origen. */
export function distances(from: Cell) {
  const map = new Map([[from[1] * COLS + from[0], 0]]);
  const queue: Cell[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [dx, dy] of Object.values(WAYS)) {
      const [nx, ny] = [wrap(x + dx), y + dy];
      if (!open(nx, ny, true) || map.has(ny * COLS + nx)) continue;
      map.set(ny * COLS + nx, map.get(y * COLS + x)! + 1);
      queue.push([nx, ny]);
    }
  }
  return map;
}
