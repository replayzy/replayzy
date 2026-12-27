import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { LEVELS } from './levels';
import { apply, choose, count, flips, moves, other, startBoard, trick } from './sim';
import type { Side } from './sim';

/** Partida completa: el blanco es la máquina y el negro, lo que diga `black`. */
function play(size: number, blocks: readonly number[], depth: number, slip: number, seed: number, black: 'random' | number) {
  const rng = createRng(seed);
  let board = startBoard(size, blocks);
  let side: Side = 1;
  for (let passes = 0; passes < 2;) {
    const options = moves(board, size, side);
    if (options.length > 0) {
      const seen = side === 2 ? board : board.map((v) => (v === 1 ? 2 : v === 2 ? 1 : v));
      const cell = side === 1 && black === 'random' ? options[Math.floor(rng() * options.length)]! : choose(seen, size, side === 2 ? depth : (black as number), side === 2 ? slip : 0, rng);
      board = apply(board, size, cell, side);
      passes = 0;
    } else passes += 1;
    side = other(side);
  }
  return count(board, 1) - count(board, 2);
}

describe('gato blanco, gato negro', () => {
  it('la apertura tiene cuatro jugadas y cada una voltea un gato', () => {
    const board = startBoard(8);
    const options = moves(board, 8, 1);
    expect(options).toHaveLength(4);
    for (const cell of options) expect(flips(board, 8, cell, 1)).toHaveLength(1);
    expect(count(apply(board, 8, options[0]!, 1), 1)).toBe(4);
  });
  it.each(LEVELS)('el tejado de $name es justo y se puede jugar', ({ size, blocks, fish }) => {
    const board = startBoard(size, blocks);
    expect(board).toHaveLength(size * size);
    expect(moves(board, size, 1).length).toBeGreaterThanOrEqual(4);
    expect(count(board, 1)).toBe(2);
    for (const cell of fish) expect(board[cell]).toBe(0);
  });
  it('un rival mejor gana más a menudo', () => {
    const wins = [1, 2, 3, 4, 5, 6, 7, 8].filter((seed) => play(6, [], 3, 0, seed, 'random') < 0);
    expect(wins.length).toBeGreaterThanOrEqual(7);
  });
  it('al primer rival se le gana jugando con cabeza', () => {
    const [first] = LEVELS;
    const wins = [1, 2, 3, 4, 5, 6].filter((seed) => play(first.size, first.blocks, first.depth, first.slip, seed, 3) > 0);
    expect(wins.length).toBeGreaterThanOrEqual(5);
  });
  it('el gato metido en una caja no cambia de bando y sirve para encerrar', () => {
    const board = startBoard(6);
    board.fill(0);
    board[0] = 2;
    board[1] = 1;
    expect(flips(board, 6, 2, 2)).toEqual([1]);
    const safe = trick(board, 'box', 1, 1);
    expect(flips(safe, 6, 2, 2)).toEqual([]);
    safe[2] = 2;
    expect(flips(safe, 6, 3, 1)).toEqual([2]);
    expect(count(safe, 1)).toBe(1);
  });
});
