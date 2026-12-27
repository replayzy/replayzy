import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Cave } from './cave';

function dive(seed: number, smart: boolean) {
  const cave = new Cave(seed);
  cave.started = true;
  for (let i = 0; i < 240 / STEP && !cave.over; i++) {
    if (i % 8 === 0) {
      const ahead = cave.wall(cave.x + 2.5);
      let goal = (ahead.top + ahead.bottom) / 2;
      const next = cave.things.filter((thing) => !thing.gone && thing.x > cave.x - 0.5 && thing.x < cave.x + 7);
      const good = next.find((thing) => ['air', 'pearl', 'big', 'torpedo', 'shield'].includes(thing.kind));
      if (good) goal = good.y;
      const bad = next.find((thing) => ['jelly', 'mine', 'fish', 'pillar'].includes(thing.kind) && thing.x < cave.x + 5);
      if (bad && Math.abs(cave.swim(bad) - goal) < 1.7 + (bad.kind === 'pillar' ? bad.size : 0)) goal = cave.swim(bad) > (ahead.top + ahead.bottom) / 2 ? ahead.bottom + 1 : ahead.top - 1;
      cave.up = smart ? cave.y + cave.vy * 0.22 < goal : i % 160 < 60;
    }
    cave.step(STEP);
  }
  return cave.metres;
}
const middle = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!;

describe('hondo', () => {
  it('pilotando con cabeza se llega hondo', () => {
    expect(middle([1, 2, 3, 4, 5].map((seed) => dive(seed, true)))).toBeGreaterThan(260);
  });
  it('sin mirar, no', () => {
    expect(middle([1, 2, 3, 4, 5].map((seed) => dive(seed, false)))).toBeLessThan(140);
  });
});
