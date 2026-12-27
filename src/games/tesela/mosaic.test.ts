import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { clues, deduce, solve } from './mosaic';

describe('tesela', () => {
  it.each(LEVELS)('$id. $name se deduce sin adivinar', ({ rows, color }) => {
    const cols = rows[0]!.length;
    expect(rows.every((row) => row.length === cols)).toBe(true);
    const across = rows.map((row) => clues([...row], color));
    const down = Array.from({ length: cols }, (_, x) => clues(rows.map((row) => row[x]!), color));
    const known = solve(across, down, Array.from({ length: cols * rows.length }, () => ''));
    expect(known.join('')).toBe(color ? rows.join('') : rows.join('').replace(/[^.]/g, '#'));
  });
  it('cuenta los grupos, también por colores', () => {
    expect(clues([...'rr.r'])).toEqual([{ n: 2, c: '#' }, { n: 1, c: '#' }]);
    expect(clues([...'rry.r'], true)).toEqual([{ n: 2, c: 'r' }, { n: 1, c: 'y' }, { n: 1, c: 'r' }]);
    expect(clues([...'...'])).toEqual([]);
  });
  it('una línea imposible se detecta', () => {
    expect(deduce(['.', '', ''], [{ n: 3, c: '#' }])).toBeNull();
    expect(deduce(['', '', '', '', ''], [{ n: 3, c: '#' }])).toEqual(['', '', '#', '', '']);
  });
});
