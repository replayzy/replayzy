export const COLS = 7;
export const ROWS = 6;
export type Side = 1 | 2;
/** 0 vacío, 1 jugador, 2 máquina. Fila 0 arriba. */
export type Board = (0 | Side)[];

export const emptyBoard = (): Board => Array.from({ length: COLS * ROWS }, () => 0 as const);

/** Fila en la que caería una ficha, o -1 si la columna está llena. */
export function landing(board: Board, col: number) {
  for (let row = ROWS - 1; row >= 0; row--) if (board[row * COLS + col] === 0) return row;
  return -1;
}

const LINES: number[][] = [];
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
  const [ex, ey] = [x + dx * 3, y + dy * 3];
  if (ex < COLS && ey < ROWS && ey >= 0) LINES.push([0, 1, 2, 3].map((i) => (y + dy * i) * COLS + x + dx * i));
}

/** Las cuatro casillas ganadoras, si las hay. */
export const winner = (board: Board) => LINES.find(([a, b, c, d]) => board[a!] !== 0 && board[a!] === board[b!] && board[a!] === board[c!] && board[a!] === board[d!]) ?? null;

function evaluate(board: Board) {
  let total = 0;
  for (const cells of LINES) {
    let [mine, yours] = [0, 0];
    for (const cell of cells) {
      if (board[cell] === 2) mine += 1;
      else if (board[cell] === 1) yours += 1;
    }
    if (yours === 0) total += [0, 1, 6, 30, 10_000][mine]!;
    else if (mine === 0) total -= [0, 1, 6, 30, 10_000][yours]!;
  }
  return total;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6];

function search(board: Board, side: Side, depth: number, alpha: number, beta: number): number {
  const score = evaluate(board);
  if (Math.abs(score) > 5000) return score + Math.sign(score) * depth * 100;
  if (depth === 0) return score;
  let best = side === 2 ? -Infinity : Infinity;
  let moved = false;
  for (const col of ORDER) {
    const row = landing(board, col);
    if (row < 0) continue;
    moved = true;
    const cell = row * COLS + col;
    board[cell] = side;
    const value = search(board, side === 2 ? 1 : 2, depth - 1, alpha, beta);
    board[cell] = 0;
    if (side === 2) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (beta <= alpha) break;
  }
  return moved ? best : 0;
}

/** Columna que elige la máquina. */
export function choose(board: Board, depth: number, slip: number, rng: () => number) {
  const open = ORDER.filter((col) => landing(board, col) >= 0);
  if (rng() < slip) return open[Math.floor(rng() * open.length)]!;
  const copy = [...board];
  let best = { col: open[0]!, value: -Infinity };
  for (const col of open) {
    const cell = landing(copy, col) * COLS + col;
    copy[cell] = 2;
    const value = search(copy, 1, depth - 1, -Infinity, Infinity) + rng() * 0.5;
    copy[cell] = 0;
    if (value > best.value) best = { col, value };
  }
  return best.col;
}
