import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { Patio, solve } from './patio';

describe('patio de vecinos', () => {
  it.each(LEVELS)('$id. $name: se duerme a todos con $par llamadas', (plan) => {
    const patio = new Patio(plan);
    expect(patio.lights).toHaveLength(patio.kinds.length);
    expect(patio.left).toBeGreaterThan(1);
    const answer = solve(patio)!;
    expect(answer).toHaveLength(plan.par);
    for (const i of answer) expect(patio.ring(i)).toBe(true);
    expect(patio.solved).toBe(true);
  });
  it('cada vecino molesta a quien le toca', () => {
    const patio = new Patio({ map: ['nrn', 'c1x', 's.1'], lit: ['000', '000', '000'] });
    expect(patio.reach(0)).toEqual([0, 1, 3]);
    expect(patio.reach(1)).toEqual([0, 1, 2]);
    expect(patio.reach(3)).toEqual([0, 3, 6]);
    expect(patio.reach(4)).toEqual([1, 3, 4, 5, 8]);
    expect(patio.reach(5)).toEqual([1, 5]);
    expect(patio.ring(6)).toBe(false);
    expect(patio.ring(7)).toBe(false);
  });
  it('deshacer deja todo como estaba', () => {
    const patio = new Patio(LEVELS[20]!);
    const before = [...patio.lights];
    const first = patio.kinds.findIndex((_, i) => patio.can(i));
    patio.ring(first);
    expect(patio.undo()).toBe(first);
    expect(patio.lights).toEqual(before);
  });
});
