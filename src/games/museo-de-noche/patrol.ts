/** Quieta, izquierda, derecha, arriba y abajo. */
export const WAYS = [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]] as const;
/** Norte, este, sur y oeste: hacia dónde mira un vigilante. */
export const LOOK = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
export const RANGE = 3;

export interface Guard { cell: number; dir: number }
export interface Room {
  cols: number; rows: number; walls: boolean[]; start: number; exit: number;
  photos: number[]; plants: Set<number>; key: number; doors: Set<number>;
  /** Láser: encendido dos turnos y apagado otros dos; `late` empieza apagado. */
  lasers: { cell: number; late: boolean }[];
  /** Qué hace cada vigilante en cada turno. Se repite en bucle. */
  guards: { spins: boolean; steps: Guard[] }[];
}
export interface State { cell: number; turn: number; seen: number; key: boolean }

/** `#` pared, `@` entrada, `E` salida, `F` cuadro, `C` planta, `K` llave, `D` puerta, `L`/`M` láser, `^>v<` ronda, `nesw` torreta que gira. */
export function parse(rows: readonly string[]): Room {
  const cols = rows[0]!.length;
  const cells = [...rows.join('')];
  const find = (marks: string) => cells.flatMap((c, i) => (marks.includes(c) ? [i] : []));
  const walls = cells.map((c) => c === '#');
  const guards = find('^>v<nesw').map((cell) => {
    const spins = 'nesw'.includes(cells[cell]!);
    const steps: Guard[] = [{ cell, dir: (spins ? 'nesw' : '^>v<').indexOf(cells[cell]!) }];
    for (;;) {
      const now = steps.at(-1)!;
      const [dx, dy] = LOOK[now.dir]!;
      const ahead = now.cell + dx + dy * cols;
      const next = spins ? { cell: now.cell, dir: (now.dir + 1) % 4 } : '#DCE'.includes(cells[ahead]!) ? { cell: now.cell, dir: (now.dir + 2) % 4 } : { cell: ahead, dir: now.dir };
      if (next.cell === steps[0]!.cell && next.dir === steps[0]!.dir) return { spins, steps };
      steps.push(next);
    }
  });
  return { cols, rows: rows.length, walls, start: find('@')[0]!, exit: find('E')[0]!, photos: find('F'), plants: new Set(find('C')), key: find('K')[0] ?? -1, doors: new Set(find('D')), lasers: find('LM').map((cell) => ({ cell, late: cells[cell] === 'M' })), guards };
}

export const guardAt = (room: Room, index: number, turn: number) => room.guards[index]!.steps[turn % room.guards[index]!.steps.length]!;
export const laserOn = (late: boolean, turn: number) => turn % 4 < 2 !== late;
/** Casillas que alumbra un vigilante, incluida la suya. */
export function lit(room: Room, { cell, dir }: Guard): number[] {
  const [dx, dy] = LOOK[dir]!;
  const cells = [cell];
  for (let i = 1; i <= RANGE; i++) {
    const next = cell + (dx + dy * room.cols) * i;
    if (room.walls[next] || room.doors.has(next)) break;
    cells.push(next);
  }
  return cells;
}
/** ¿La pillan al acabar este turno? `before` es de dónde viene. */
export function caught(room: Room, cell: number, turn: number, before = -1): boolean {
  if (room.lasers.some((laser) => laser.cell === cell && laserOn(laser.late, turn))) return true;
  return room.guards.some((_, i) => {
    const now = guardAt(room, i, turn);
    if (now.cell === cell) return true;
    if (now.cell === before && guardAt(room, i, turn - 1 + room.guards[i]!.steps.length).cell === cell) return true;
    return !room.plants.has(cell) && lit(room, now).includes(cell);
  });
}
/** Un turno: moverse o esperar. Null si hay algo en medio. */
export function step(room: Room, state: State, dx: number, dy: number): State | null {
  const cell = state.cell + dx + dy * room.cols;
  if (room.walls[cell] || (room.doors.has(cell) && !state.key)) return null;
  const photo = room.photos.indexOf(cell);
  const seen = photo < 0 ? state.seen : state.seen | (1 << photo);
  if (cell === room.exit && seen !== (1 << room.photos.length) - 1) return null;
  return { cell, turn: state.turn + 1, seen, key: state.key || cell === room.key };
}

/** El camino más corto sin que la pillen. */
export function solve(room: Room, from: State = { cell: room.start, turn: 0, seen: 0, key: false }): [number, number][] | null {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const cycle = [...room.guards.map(({ steps }) => steps.length), ...(room.lasers.length > 0 ? [4] : [])].reduce((a, b) => (a * b) / gcd(a, b), 1);
  if (cycle > 240) return null;
  const key = ({ cell, turn, seen, key: has }: State) => (((turn % cycle) * 100 + cell) * 8 + seen) * 2 + Number(has);
  const queue: { state: State; back: number; way: number }[] = [{ state: from, back: -1, way: 0 }];
  const known = new Set([key(from)]);
  for (let i = 0; i < queue.length; i++) {
    const { state } = queue[i]!;
    for (const [way, [dx, dy]] of WAYS.entries()) {
      const next = step(room, state, dx, dy);
      if (!next || known.has(key(next)) || caught(room, next.cell, next.turn, state.cell)) continue;
      known.add(key(next));
      queue.push({ state: next, back: i, way });
      if (next.cell !== room.exit) continue;
      const path: [number, number][] = [];
      for (let k = queue.length - 1; k > 0; k = queue[k]!.back) path.unshift([...WAYS[queue[k]!.way]!]);
      return path;
    }
  }
  return null;
}
