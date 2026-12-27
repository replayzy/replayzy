import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { deal, pure, room, sealed, solve, solved } from './potions';

describe('alquimia', () => {
  it.each(LEVELS)('$name tiene solución y su marca es alcanzable', ({ colors, seed, seal, par }) => {
    let bench = deal(colors, seed, seal);
    const path = solve(bench, 160);
    expect(path).not.toBeNull();
    for (const { from, to, count } of path!) {
      expect(room(bench, from, to)).toBe(count);
      const drops = bench.flasks[from]!.slice(-count);
      bench = { ...bench, flasks: bench.flasks.map((flask, i) => (i === from ? flask.slice(0, -count) : i === to ? [...flask, ...drops] : flask)) };
    }
    expect(solved(bench)).toBe(true);
    expect(path!.length).toBeLessThanOrEqual(par + 6);
  });
  it('un matraz sellado no acepta nada hasta tener puros suficientes', () => {
    const bench = { flasks: [[0, 0, 0, 0], [1, 1, 2], [2, 2, 2, 1], [], []], seals: [0, 0, 0, 0, 2] };
    expect(sealed(bench, 4)).toBe(true);
    expect(room(bench, 1, 4)).toBe(0);
    expect(room(bench, 1, 3)).toBe(1);
    expect(pure(bench.flasks[0]!)).toBe(true);
  });
});
