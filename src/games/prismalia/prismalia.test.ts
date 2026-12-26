import { describe, expect, it } from 'vitest';
import { BLUE, flipMirror, isSolved, RED, reflect, trace } from './optics';
import type { Board, Cell } from './optics';
import { getPuzzle, LEVEL_COUNT, minimumMoves, recipeFor, starsFor } from './generator';

const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);

describe('Prismalia', () => {
  it('refleja en los dos sentidos', () => {
    expect(reflect(1, false)).toBe(0);
    expect(reflect(1, true)).toBe(2);
    for (const flip of [true, false]) for (const dir of [0, 1, 2, 3] as const) expect(reflect(reflect(dir, flip), flip)).toBe(dir);
  });

  it('mezcla colores en un cristal', () => {
    const empty: Cell = { kind: 'empty' };
    const board: Board = {
      size: 3,
      cells: [
        empty, empty, empty,
        { kind: 'source', dir: 1, light: RED }, { kind: 'target', need: RED | BLUE }, { kind: 'source', dir: 3, light: BLUE },
        empty, empty, empty,
      ],
    };
    expect(isSolved(board)).toBe(true);
  });

  it.each(levels)('nivel %i: empieza sin resolver y se puede resolver en el par', (level) => {
    const { board, par } = getPuzzle(level);
    expect(isSolved(board)).toBe(false);
    expect(minimumMoves(board)).toBe(par);
    expect(par).toBeGreaterThanOrEqual(recipeFor(level).minPar);
    expect(trace(board).beams.length).toBeGreaterThan(0);
  });

  it('girar dos veces un espejo lo deja igual', () => {
    const { board } = getPuzzle(5);
    const index = board.cells.findIndex((cell) => cell.kind === 'mirror');
    expect(flipMirror(flipMirror(board, index), index)).toEqual(board);
  });

  it('las estrellas premian acercarse al mínimo', () => {
    expect([starsFor(4, 4), starsFor(6, 4), starsFor(12, 4)]).toEqual([3, 2, 1]);
  });
});
