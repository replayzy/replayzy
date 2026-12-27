export const COLS = 7;
export const ROWS = 6;
export type Side = 1 | 2;
/** 0 vacío, 1 jugador, 2 máquina, 3 casilla tapada. Fila 0 arriba. */
export type Board = (0 | 3 | Side)[];
/** Cometa: quita la ficha de arriba de una columna. Eclipse: la cambia de bando. */
export type Power = 'comet' | 'eclipse';
export const COST: Record<Power, number> = { comet: 1, eclipse: 2 };

export const emptyBoard = (): Board => Array.from({ length: COLS * ROWS }, () => 0 as const);

/** Fila en la que caería una ficha, o -1 si la columna está llena. */
export function landing(board: Board, col: number) {
  // Una casilla tapada también sujeta: se cae hasta el primer hueco libre por debajo del cielo.
  let free = -1;
  for (let row = 0; row < ROWS && board[row * COLS + col] === 0; row++) free = row;
  return free;
}

/** Casilla de la ficha de arriba de una columna, o -1 si no hay ficha que tocar. */
export function topOf(board: Board, col: number) {
  const row = landing(board, col) + 1;
  const cell = row * COLS + col;
  return row < ROWS && (board[cell] === 1 || board[cell] === 2) ? cell : -1;
}

const LINES: number[][] = [];
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
  const [ex, ey] = [x + dx * 3, y + dy * 3];
  if (ex < COLS && ey < ROWS && ey >= 0) LINES.push([0, 1, 2, 3].map((i) => (y + dy * i) * COLS + x + dx * i));
}

/** Las cuatro casillas ganadoras, si las hay. */
export const winner = (board: Board) => LINES.find(([a, b, c, d]) => board[a!] !== 0 && board[a!] !== 3 && board[a!] === board[b!] && board[a!] === board[c!] && board[a!] === board[d!]) ?? null;

const WORTH = [0, 1, 6, 30, 10_000];
function evaluate(board: Board) {
  let total = 0;
  for (const cells of LINES) {
    let [mine, yours, dead] = [0, 0, false];
    for (let i = 0; i < 4; i++) {
      const value = board[cells[i]!]!;
      if (value === 2) mine += 1;
      else if (value === 1) yours += 1;
      else if (value === 3) dead = true;
    }
    if (dead || (mine > 0 && yours > 0)) continue;
    total += WORTH[mine]! - WORTH[yours]!;
  }
  return total;
}

/** Líneas que pasan por cada casilla: basta mirar esas tras una jugada. */
const THROUGH = Array.from({ length: COLS * ROWS }, (_, cell) => LINES.filter((line) => line.includes(cell)));
const wins = (board: Board, cell: number, side: Side) => THROUGH[cell]!.some(([a, b, c, d]) => board[a!] === side && board[b!] === side && board[c!] === side && board[d!] === side);

const ORDER = [3, 2, 4, 1, 5, 0, 6];

/** `last`: casilla recién jugada, para saber si la partida ya ha terminado. */
function search(board: Board, side: Side, depth: number, alpha: number, beta: number, last = -1): number {
  const before = side === 2 ? 1 : 2;
  if (last >= 0 ? wins(board, last, before) : winner(board)) {
    const by = last >= 0 ? before : board[winner(board)![0]!]!;
    return (by === 2 ? 1 : -1) * (10_000 + depth * 100);
  }
  if (depth === 0) return evaluate(board);
  let best = side === 2 ? -Infinity : Infinity;
  let moved = false;
  for (const col of ORDER) {
    const row = landing(board, col);
    if (row < 0) continue;
    moved = true;
    const cell = row * COLS + col;
    board[cell] = side;
    const value = search(board, before, depth - 1, alpha, beta, cell);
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
    const value = search(copy, 1, depth - 1, -Infinity, Infinity, cell) + rng() * 0.5;
    copy[cell] = 0;
    if (value > best.value) best = { col, value };
  }
  return best.col;
}

/** Casillas donde este bando ganaría si soltara ahora. */
export function threats(board: Board, side: Side) {
  const copy = [...board];
  return Array.from({ length: COLS }, (_, col) => col).flatMap((col) => {
    const row = landing(copy, col);
    if (row < 0) return [];
    const cell = row * COLS + col;
    copy[cell] = side;
    const wins = winner(copy) !== null;
    copy[cell] = 0;
    return wins ? [cell] : [];
  });
}

/** Lo que hace la máquina con sus estrellas: gasta un poder solo si le saca de un apuro o le da la partida. */
export function plan(board: Board, { depth, slip }: { depth: number; slip: number }, rng: () => number, charges: number): { col: number; power: Power | null } {
  const col = choose(board, depth, slip, rng);
  if (charges < 1 || rng() < slip) return { col, power: null };
  const look = Math.min(depth, 5);
  const copy = [...board];
  copy[landing(copy, col) * COLS + col] = 2;
  let best = { col, power: null as Power | null, value: search(copy, 1, look - 1, -Infinity, Infinity) + 14 };
  for (const power of ['comet', 'eclipse'] as const) if (charges >= COST[power]) for (let c = 0; c < COLS; c++) {
    const cell = topOf(board, c);
    if (cell < 0 || board[cell] !== 1) continue;
    const next = [...board];
    next[cell] = power === 'comet' ? 0 : 2;
    const value = search(next, 1, look - 1, -Infinity, Infinity);
    if (value > best.value) best = { col: c, power, value };
  }
  return best;
}
