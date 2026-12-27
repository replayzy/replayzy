import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { flipMirror, isSolved, parse, reflect, solve, trace } from './optics';

describe('prismalia', () => {
  it('refleja en los dos sentidos', () => {
    expect([reflect(1, false), reflect(1, true)]).toEqual([0, 2]);
    for (const flip of [true, false]) for (const dir of [0, 1, 2, 3] as const) expect(reflect(reflect(dir, flip), flip)).toBe(dir);
  });
  it('mezcla colores en un cristal', () => {
    expect(isSolved(parse(['.. .. ..', 'e1 t5 w4', '.. .. ..']))).toBe(true);
  });
  it('el vidrio se queda con lo que no es suyo', () => {
    expect(trace(parse(['e7 f1 t1', '.. .. ..', '.. .. ..'])).received.get(2)).toBe(1);
    expect(trace(parse(['e4 f1 t1', '.. .. ..', '.. .. ..'])).received.size).toBe(0);
  });
  it('el portal conserva la dirección', () => {
    expect(trace(parse(['e1 g0 ..', '.. .. ..', 'g0 t1 ..'])).received.get(7)).toBe(1);
  });
  it.each(LEVELS)('nivel $id: empieza a oscuras y se resuelve en $par', ({ rows, par }) => {
    const board = parse(rows);
    expect(rows.every((row) => row.split(' ').length === rows.length)).toBe(true);
    expect(isSolved(board)).toBe(false);
    const turns = solve(board)!;
    expect(turns.length).toBe(par);
    expect(isSolved(turns.reduce(flipMirror, board))).toBe(true);
  });
});
