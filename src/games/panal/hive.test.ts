import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { Hive } from './hive';
import { LEVELS } from './levels';

describe('panal', () => {
  it.each(LEVELS)('$id. $name se termina siempre sin adivinar', (level) => {
    let fair = 0;
    for (const seed of [1, 2, 3]) {
      const hive = new Hive(level, createRng(seed));
      const middle = hive.hint();
      hive.open(middle);
      expect(hive.cells[middle]!.near).toBe(0);
      expect(hive.cells.filter(({ wasp }) => wasp)).toHaveLength(level.wasps);
      if (!hive.fair) continue;
      fair += 1;
      for (let i = 0; i < 200 && !hive.over; i++) hive.open(hive.hint());
      expect(hive.stings).toBe(0);
      expect(hive.events.at(-1)?.type).toBe('won');
    }
    expect(fair).toBe(3);
  });
  it('tres picotazos y se acaba', () => {
    const hive = new Hive(LEVELS[4], createRng(3));
    hive.open(hive.hint());
    for (const cell of hive.cells.filter(({ wasp }) => wasp).slice(0, 3)) hive.open(cell.id);
    expect(hive.over).toBe(true);
    expect(hive.events.at(-1)?.type).toBe('lost');
  });
  it('un número con sus avispas marcadas destapa el resto', () => {
    const hive = new Hive(LEVELS[4], createRng(5));
    hive.open(hive.hint());
    for (const cell of hive.cells) if (cell.wasp) hive.toggle(cell.id);
    for (let i = 0; i < 90 && !hive.over; i++) for (const cell of hive.cells) if (cell.open) hive.open(cell.id);
    expect(hive.stings).toBe(0);
    expect(hive.cells.filter(({ open }) => open).length).toBeGreaterThan(hive.cells.length * 0.6);
  });
});
