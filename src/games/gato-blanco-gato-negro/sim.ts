export type Side = 1 | 2;
/** 0 vacía, 1 negro, 2 blanco, 3 chimenea, 4 negro en caja, 5 blanco en caja: los de caja no cambian de bando. */
export type Board = (0 | 1 | 2 | 3 | 4 | 5)[];
export type Power = 'mouse' | 'box';
/** De quién es una casilla. */
export const owner = (value: number): 0 | Side => (value === 1 || value === 4 ? 1 : value === 2 || value === 5 ? 2 : 0);
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
export const other = (side: Side): Side => (side === 1 ? 2 : 1);

export function startBoard(size: number, blocks: readonly number[] = []): Board {
  const board: Board = Array.from({ length: size * size }, (_, i) => (blocks.includes(i) ? 3 : 0));
  const m = size / 2;
  board[(m - 1) * size + m - 1] = board[m * size + m] = 2;
  board[(m - 1) * size + m] = board[m * size + m - 1] = 1;
  return board;
}

/** Fichas que se voltearían. Vacío si la jugada no vale. */
export function flips(board: Board, size: number, cell: number, side: Side) {
  if (board[cell] !== 0) return [];
  const [x, y] = [cell % size, Math.floor(cell / size)];
  const turned: number[] = [];
  for (const [dx, dy] of AROUND) {
    const run: number[] = [];
    let [cx, cy] = [x + dx, y + dy];
    while (cx >= 0 && cy >= 0 && cx < size && cy < size && board[cy * size + cx] === other(side)) {
      run.push(cy * size + cx);
      cx += dx;
      cy += dy;
    }
    if (run.length > 0 && cx >= 0 && cy >= 0 && cx < size && cy < size && owner(board[cy * size + cx]!) === side) turned.push(...run);
  }
  return turned;
}

/** Lo mismo que `flips`, pero solo dice si hay alguna: es lo que más se pregunta. */
function open(board: Board, size: number, cell: number, side: Side) {
  if (board[cell] !== 0) return false;
  const [x, y, foe] = [cell % size, Math.floor(cell / size), other(side)];
  for (const [dx, dy] of AROUND) {
    let [cx, cy, run] = [x + dx, y + dy, 0];
    while (cx >= 0 && cy >= 0 && cx < size && cy < size && board[cy * size + cx] === foe) {
      run += 1;
      cx += dx;
      cy += dy;
    }
    if (run > 0 && cx >= 0 && cy >= 0 && cx < size && cy < size && owner(board[cy * size + cx]!) === side) return true;
  }
  return false;
}

export function moves(board: Board, size: number, side: Side) {
  const list: number[] = [];
  for (let i = 0; i < board.length; i++) if (open(board, size, i, side)) list.push(i);
  return list;
}
export const count = (board: Board, side: Side) => board.reduce<number>((sum, cell) => sum + Number(owner(cell) === side), 0);

/** Las esquinas valen oro; las casillas pegadas a ellas, veneno. */
function worth(size: number, cell: number) {
  const edge = (v: number) => Math.min(v, size - 1 - v);
  const [a, b] = [edge(cell % size), edge(Math.floor(cell / size))];
  if (a + b === 0) return 60;
  if (a <= 1 && b <= 1) return -18;
  return a === 0 || b === 0 ? 7 : 1;
}

function evaluate(board: Board, size: number) {
  const free = board.reduce<number>((sum, cell) => sum + Number(cell === 0), 0);
  if (free < 6) return (count(board, 2) - count(board, 1)) * 20;
  let total = (moves(board, size, 2).length - moves(board, size, 1).length) * 4;
  board.forEach((cell, i) => {
    const side = owner(cell);
    if (side) total += (side === 2 ? 1 : -1) * worth(size, i);
  });
  return total;
}

export function apply(board: Board, size: number, cell: number, side: Side): Board {
  const next = [...board];
  for (const i of [cell, ...flips(board, size, cell, side)]) next[i] = side;
  return next;
}

function search(board: Board, size: number, side: Side, depth: number, alpha: number, beta: number): number {
  if (depth === 0) return evaluate(board, size);
  const options = moves(board, size, side);
  if (options.length === 0) {
    // Quien no puede mover pasa; si nadie puede, solo cuenta el recuento.
    if (moves(board, size, other(side)).length === 0) return (count(board, 2) - count(board, 1)) * 40;
    return search(board, size, other(side), depth - 1, alpha, beta);
  }
  let best = side === 2 ? -Infinity : Infinity;
  for (const cell of options) {
    const value = search(apply(board, size, cell, side), size, other(side), depth - 1, alpha, beta);
    if (side === 2) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export function choose(board: Board, size: number, depth: number, slip: number, rng: () => number) {
  const options = moves(board, size, 2);
  if (rng() < slip) return options[Math.floor(rng() * options.length)]!;
  let best = { cell: options[0]!, value: -Infinity };
  for (const cell of options) {
    const value = search(apply(board, size, cell, 2), size, 1, depth - 1, -Infinity, Infinity) + rng();
    if (value > best.value) best = { cell, value };
  }
  return best.cell;
}

/** Casillas en las que se puede gastar una sardina. */
export const targets = (board: Board, power: Power, side: Side) => board.flatMap((cell, i) => (cell === (power === 'mouse' ? other(side) : side) ? [i] : []));

/** Ratón: un gato rival se viene contigo. Caja: uno tuyo ya no cambia de bando. */
export function trick(board: Board, power: Power, cell: number, side: Side): Board {
  const next = [...board];
  next[cell] = power === 'mouse' ? side : side === 1 ? 4 : 5;
  return next;
}

/** Si a la máquina le sobra una sardina, la gasta cuando le sale a cuenta. Usar un poder no gasta turno. */
export function spend(board: Board, size: number): { power: Power; cell: number } | null {
  const now = evaluate(board, size);
  let best: { power: Power; cell: number; gain: number } | null = null;
  for (const cell of targets(board, 'mouse', 2)) {
    const gain = evaluate(trick(board, 'mouse', cell, 2), size) - now;
    if (gain > 26 && gain > (best?.gain ?? 0)) best = { power: 'mouse', cell, gain };
  }
  return best;
}
