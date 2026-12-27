import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Kitchen } from './kitchen';

/** Un trazo cada poco a lo que está más alto; el atento rodea los peces globo. */
function cook(seed: number, careful: boolean) {
  const bar = new Kitchen(seed, 9.8, 7);
  for (let i = 0; i < 180 / STEP && !bar.over; i++) {
    bar.step(STEP);
    if (i % 30) continue;
    const goal = bar.tuna ? { x: bar.tuna.x, y: bar.tuna.y } : bar.items.filter((item) => item.y > -4 && (!careful || (item.kind !== 'puffer' && !bar.items.some((other) => other.kind === 'puffer' && Math.hypot(other.x - item.x, other.y - item.y) < 2.4)))).toSorted((a, b) => a.y - b.y)[0];
    if (!goal) continue;
    bar.begin();
    bar.slice(goal.x - 0.7, goal.y - 0.7, goal.x + 0.7, goal.y + 0.7);
    bar.finish(goal.x, goal.y);
  }
  return bar;
}

describe('corta rollo', () => {
  it('con cuidado se sirven comandas; a lo loco se acaba pronto', () => {
    const [good, wild] = [true, false].map((careful) => [1, 2, 3, 4, 5].map((seed) => cook(seed, careful).score).toSorted((a, b) => a - b)[2]!);
    expect(good!).toBeGreaterThan(wild! * 1.5);
    expect(cook(1, true).counts.orders).toBeGreaterThan(2);
  });
  it('sin cortar nada se cierra la cocina', () => {
    const bar = new Kitchen(4, 9.8, 7);
    for (let i = 0; i < 40 / STEP && !bar.over; i++) bar.step(STEP);
    expect(bar.over).toBe(true);
  });
  it('un trazo puede cortar varios y el pez globo quita una vida', () => {
    const bar = new Kitchen(5, 9.8, 7);
    const item = { vx: 0, vy: 0, angle: 0, spin: 0, roll: 0, y: 0 };
    bar.items = [-3, 0, 3].map((x) => ({ ...item, kind: 'roll' as const, x }));
    bar.begin();
    bar.slice(-5, 0, 5, 0);
    expect(bar.stroke).toBe(3);
    bar.items = [{ ...item, kind: 'puffer', x: 0 }];
    bar.slice(-1, 0, 1, 0);
    expect(bar.lives).toBe(2);
  });
});
