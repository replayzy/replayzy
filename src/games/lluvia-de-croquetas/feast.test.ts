import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Feast, isBad } from './feast';

function eat(seed: number, smart: boolean) {
  const feast = new Feast(seed);
  for (let i = 0; i < 240 / STEP && !feast.over; i++) {
    if (smart && i % 10 === 0) {
      const next = feast.drops.filter((drop) => !isBad(drop.kind) && drop.y > 1.5).toSorted((a, b) => a.y - b.y)[0];
      const table = Math.sign(feast.x || 1) * feast.wide;
      const busy = next && next.y < 5.6;
      let goal = busy ? next.x : feast.pile.length > 5 ? table : (next?.x ?? feast.granny);
      const bad = feast.drops.find((drop) => isBad(drop.kind) && drop.y < feast.plateY + 2.6 && Math.abs(drop.x - goal) < 1);
      if (bad) goal = bad.x + (goal >= bad.x ? 1.1 : -1.1);
      feast.goal = goal;
    }
    feast.step(STEP);
  }
  return feast;
}
const middle = (values: number[]) => values.toSorted((a, b) => a - b)[2]!;

describe('lluvia de croquetas', () => {
  it('correr y servir rinde; quedarse quieto, no', () => {
    const seeds = [1, 2, 3, 4, 5];
    expect(middle(seeds.map((seed) => eat(seed, true).score))).toBeGreaterThan(80);
    expect(middle(seeds.map((seed) => eat(seed, false).score))).toBeLessThan(10);
  });
  it('una pila alta vale más que dos bajas', () => {
    const feast = new Feast(1);
    feast.pile = Array.from({ length: 10 }, () => 'croqueta' as const);
    const tall = feast.worth;
    feast.pile.length = 5;
    expect(tall).toBeGreaterThan(feast.worth * 2);
  });
});
