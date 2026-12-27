import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { LANE, LOW, Shop } from './shop';

function buy(seed: number, smart: boolean) {
  const shop = new Shop(seed);
  for (let i = 0; i < 180 / STEP && !shop.over; i++) {
    if (smart && i % 8 === 0) {
      const near = shop.items.filter((item) => !item.done && item.d > shop.d - 0.5 && item.d < shop.d + shop.speed * 1.1);
      const cost = (lane: number) => near.reduce((sum, item) => {
        if (Math.abs(item.x + item.vx * 0.5 - (lane - 1) * LANE) > 1.5) return sum;
        if (item.kind === 'block') return sum + 12;
        return sum - (item.kind === 'good' && shop.list.some((one) => one.good === item.good && !one.got) ? 4 : item.kind === 'coupon' ? 0.3 : 0);
      }, Math.abs(lane - shop.lane) * 0.4);
      const goal = [0, 1, 2].toSorted((a, b) => cost(a) - cost(b))[0]!;
      if (goal !== shop.lane) shop.move(Math.sign(goal - shop.lane));
      const low = near.find((item) => item.kind === 'block' && Math.abs(item.x - shop.x) < 1.4 && (LOW as readonly string[]).includes(item.block!));
      if (low && low.d - shop.d < shop.speed * 0.28 && shop.y === 0) shop.jump();
    }
    shop.step(STEP);
  }
  return shop;
}

describe('carrito loco', () => {
  const middle = (smart: boolean) => [1, 2, 3, 4, 5].map((seed) => buy(seed, smart).score).toSorted((a, b) => a - b)[2]!;
  it('mirar la lista y esquivar da muchos más puntos', () => {
    expect(middle(true)).toBeGreaterThan(400);
    expect(middle(false)).toBeLessThan(120);
  });
  it('siempre se puede completar una lista', () => {
    expect(buy(3, true).counts.lists).toBeGreaterThan(1);
  });
});
