export const WAYS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
export interface Piece { long: boolean; dx: number; dy: number }
/** Plano de un piso: lo que no se mueve. */
export interface Room {
  cols: number; rows: number; walls: boolean[]; wet: boolean[]; plates: number[]; doors: number[];
  /** Huecos de caja y huecos de sofá (los dos extremos juntos). */
  goals: Set<number>; sofas: Set<number>;
  pieces: Piece[]; start: State;
}
/** Dónde está la persona y la esquina de cada mueble. */
export interface State { hero: number; at: number[] }
export interface Move { state: State; piece: number; slid: number; open: boolean }

/** `#` pared, `@` tú, `$` caja, `.` su sitio, `AA` sofá, `aa` su sitio, `~` mojado, `P` placa, `D` puerta. */
export function parse(rows: readonly string[]): Room {
  const cols = rows[0]!.length;
  const cells = [...rows.join('')];
  const find = (mark: string) => cells.flatMap((c, i) => (c === mark ? [i] : []));
  const pieces: Piece[] = find('$').map(() => ({ long: false, dx: 0, dy: 0 }));
  const at = find('$');
  const used = new Set<number>();
  for (const i of find('A')) {
    if (used.has(i)) continue;
    const step = cells[i + 1] === 'A' ? 1 : cols;
    used.add(i).add(i + step);
    pieces.push({ long: true, dx: step === 1 ? 1 : 0, dy: step === 1 ? 0 : 1 });
    at.push(i);
  }
  const mark = (c: string) => cells.map((cell) => cell === c);
  return { cols, rows: rows.length, walls: mark('#'), wet: mark('~'), plates: find('P'), doors: find('D'), goals: new Set(find('.')), sofas: new Set(find('a')), pieces, start: { hero: find('@')[0]!, at } };
}

export const cellsOf = (room: Room, piece: number, at: number) => (room.pieces[piece]!.long ? [at, at + room.pieces[piece]!.dx + room.pieces[piece]!.dy * room.cols] : [at]);
const covered = (room: Room, state: State, cell: number) => state.hero === cell || state.at.some((at, i) => cellsOf(room, i, at).includes(cell));
/** Las puertas se abren mientras haya algo encima de todas las placas. */
export const isOpen = (room: Room, state: State) => room.plates.length > 0 && room.plates.every((plate) => covered(room, state, plate));
export const pieceAt = (room: Room, state: State, cell: number) => state.at.findIndex((at, i) => at === cell || (room.pieces[i]!.long && cellsOf(room, i, at)[1] === cell));
export const placed = (room: Room, piece: number, at: number) => cellsOf(room, piece, at).every((cell) => (room.pieces[piece]!.long ? room.sofas : room.goals).has(cell));
export const solved = (room: Room, state: State) => state.at.every((at, i) => placed(room, i, at));

/** Un paso. Null si no se puede. */
export function move(room: Room, state: State, dx: number, dy: number): Move | null {
  const step = dx + dy * room.cols;
  const next = state.hero + step;
  const open = isOpen(room, state);
  const solid = (cell: number) => room.walls[cell]! || (!open && room.doors.includes(cell));
  if (solid(next)) return null;
  const piece = pieceAt(room, state, next);
  if (piece < 0) return { state: { hero: next, at: state.at }, piece: -1, slid: 0, open };
  const free = (at: number) => cellsOf(room, piece, at).every((cell) => {
    if (solid(cell)) return false;
    const other = pieceAt(room, state, cell);
    return other < 0 || other === piece;
  });
  let to = state.at[piece]! + step;
  if (!free(to)) return null;
  let slid = 0;
  while (cellsOf(room, piece, to).every((cell) => room.wet[cell]) && free(to + step)) {
    to += step;
    slid += 1;
  }
  return { state: { hero: next, at: state.at.map((value, i) => (i === piece ? to : value)) }, piece, slid, open };
}

/** La solución más corta, en pasos. Null si no hay o si es demasiado grande. */
export function solve(room: Room, from: State = room.start, limit = 400000): [number, number][] | null {
  const boxes = room.pieces.filter(({ long }) => !long).length;
  const key = (state: State) => {
    let id = state.hero;
    for (const at of [...state.at.slice(0, boxes).sort((a, b) => a - b), ...state.at.slice(boxes)]) id = id * 100 + at;
    return id;
  };
  const queue: { state: State; back: number; way: number }[] = [{ state: from, back: -1, way: 0 }];
  const seen = new Set([key(from)]);
  for (let i = 0; i < queue.length && queue.length < limit; i++) {
    const { state } = queue[i]!;
    for (const [way, [dx, dy]] of WAYS.entries()) {
      const result = move(room, state, dx, dy);
      if (!result) continue;
      const id = key(result.state);
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push({ state: result.state, back: i, way });
      if (!solved(room, result.state)) continue;
      const path: [number, number][] = [];
      for (let k = queue.length - 1; k > 0; k = queue[k]!.back) path.unshift([...WAYS[queue[k]!.way]!]);
      return path;
    }
  }
  return null;
}
