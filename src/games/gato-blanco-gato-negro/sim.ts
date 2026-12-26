export type Side = 1 | 2;
export type Board = (0 | Side)[];
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
export const other = (side: Side): Side => (side === 1 ? 2 : 1);

export function startBoard(size: number): Board {
  const board: Board = Array.from({ length: size * size }, () => 0 as const);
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
    if (run.length > 0 && cx >= 0 && cy >= 0 && cx < size && cy < size && board[cy * size + cx] === side) turned.push(...run);
  }
  return turned;
}

export const moves = (board: Board, size: number, side: Side) => board.flatMap((_, i) => (flips(board, size, i, side).length > 0 ? [i] : []));
export const count = (board: Board, side: Side) => board.filter((cell) => cell === side).length;

/** Las esquinas valen oro; las casillas pegadas a ellas, veneno. */
function worth(size: number, cell: number) {
  const edge = (v: number) => Math.min(v, size - 1 - v);
  const [a, b] = [edge(cell % size), edge(Math.floor(cell / size))];
  if (a + b === 0) return 60;
  if (a <= 1 && b <= 1) return -18;
  return a === 0 || b === 0 ? 7 : 1;
}

function evaluate(board: Board, size: number) {
  const left = count(board, 1) + count(board, 2);
  if (left > board.length - 6) return (count(board, 2) - count(board, 1)) * 20;
  let total = (moves(board, size, 2).length - moves(board, size, 1).length) * 4;
  board.forEach((side, i) => {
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
  if (options.length === 0) return evaluate(board, size);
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
