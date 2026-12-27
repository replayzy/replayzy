import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { LEVELS } from './levels';
import { choose, COLS, emptyBoard, landing, plan, ROWS, threats, topOf, winner } from './sim';
import type { Side } from './sim';

/** Partida entre dos niveles de la máquina; `a` hace de jugador. */
function duel(a: { depth: number; slip: number }, b: { depth: number; slip: number }, seed: number, blocks: readonly number[] = []) {
  const rng = createRng(seed);
  const board = emptyBoard();
  for (const cell of blocks) board[cell] = 3;
  for (let turn = 0; turn < 42; turn++) {
    const side: Side = turn % 2 ? 2 : 1;
    if (!board.includes(0)) return 0;
    // La máquina siempre se ve como el 2: se le da la vuelta al tablero.
    const seen = side === 2 ? board : board.map((v) => (v === 1 ? 2 : v === 2 ? 1 : v));
    const { depth, slip } = side === 1 ? a : b;
    const col = choose(seen, depth, slip, rng);
    if (landing(board, col) < 0) return 0;
    board[landing(board, col) * COLS + col] = side;
    if (winner(board)) return side;
  }
  return 0;
}

describe('cuatro lunas', () => {
  it('gana cuando puede y tapa cuando debe', () => {
    const attack = emptyBoard();
    for (const col of [0, 1, 2]) attack[5 * COLS + col] = 2;
    expect(choose(attack, 1, 0, () => 0.5)).toBe(3);
    expect(threats(attack, 2)).toEqual([5 * COLS + 3]);
    const defend = emptyBoard();
    for (const row of [3, 4, 5]) defend[row * COLS + 6] = 1;
    expect(choose(defend, 2, 0, () => 0.5)).toBe(6);
  });
  it('detecta las cuatro direcciones y nada más', () => {
    const board = emptyBoard();
    for (const i of [0, 1, 2]) board[(5 - i) * COLS + i] = 1;
    expect(winner(board)).toBeNull();
    board[2 * COLS + 3] = 1;
    expect(winner(board)).toHaveLength(4);
  });
  it('las casillas tapadas sujetan fichas y no forman línea', () => {
    const board = emptyBoard();
    for (const row of [2, 3, 4, 5]) board[row * COLS] = 3;
    expect(winner(board)).toBeNull();
    expect(landing(board, 0)).toBe(1);
    expect(topOf(board, 0)).toBe(-1);
    expect(landing(board, 1)).toBe(ROWS - 1);
  });
  it('con una estrella, la máquina sale de un apuro doble', () => {
    const board = emptyBoard();
    for (const col of [2, 3, 4]) board[5 * COLS + col] = 1;
    for (const i of [2 + 4 * COLS, 3 + 4 * COLS]) board[i] = 2;
    const { power } = plan(board, { depth: 4, slip: 0 }, () => 0.5, 1);
    expect(power).toBe('comet');
  });
  it('los últimos rivales ganan a los primeros', () => {
    const wins = [1, 2, 3, 4, 5, 6].map((seed) => duel(LEVELS[2], LEVELS[11], seed, LEVELS[11].blocks));
    expect(wins.filter((side) => side === 2).length).toBeGreaterThanOrEqual(4);
    const easy = [1, 2, 3, 4, 5, 6].map((seed) => duel({ depth: 3, slip: 0.05 }, LEVELS[0], seed));
    expect(easy.filter((side) => side === 1).length).toBeGreaterThanOrEqual(5);
  });
  it('en cada tablero se puede jugar en todas las columnas', () => {
    for (const { blocks, gems } of LEVELS) {
      const board = emptyBoard();
      for (const cell of blocks) board[cell] = 3;
      for (let col = 0; col < COLS; col++) expect(landing(board, col)).toBeGreaterThanOrEqual(0);
      for (const gem of gems) expect(board[gem]).toBe(0);
      // Una estrella debajo de una casilla tapada sería inalcanzable.
      for (const gem of gems) expect(gem).toBeLessThan(Math.min(99, ...blocks.filter((cell) => cell % COLS === gem % COLS)));
    }
  });
});
