import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Garden, GUN, PESTS } from './garden';

function defend(seed: number, smart: boolean, minutes = 6) {
  const garden = new Garden(seed);
  for (let i = 0; i < (minutes * 60) / STEP && !garden.over; i++) {
    if (smart && i % 12 === 0) {
      if (garden.choices) garden.choose(Math.max(0, garden.choices.findIndex((card) => ['water', 'triple', 'big', 'fast'].includes(card))));
      const near = garden.pests.filter((pest) => !pest.hidden).toSorted((a, b) => b.z / PESTS[b.kind].speed - a.z / PESTS[a.kind].speed)[0];
      if (near) garden.aimAt(near.x, near.z + (PESTS[near.kind].speed * Math.hypot(near.x, GUN.z - near.z)) / 27);
    }
    garden.step(STEP);
  }
  return garden;
}
const middle = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]!;

describe('huerto asediado', () => {
  it('apuntando se aguantan muchas oleadas; sin apuntar, casi ninguna', () => {
    const smart = middle([1, 2, 3, 4, 5].map((seed) => defend(seed, true).wave));
    expect(smart).toBeGreaterThan(5);
    expect(middle([1, 2, 3, 4, 5].map((seed) => defend(seed, false).wave))).toBeLessThan(4);
  });
  it('la regadera devuelve las hortalizas y la valla para un mordisco', () => {
    const garden = new Garden(1);
    garden.plots[0]!.alive = false;
    garden.choices = ['water', 'fence', 'big'];
    garden.choose(0);
    expect(garden.alive).toBe(6);
    garden.choices = ['fence'];
    garden.choose(0);
    expect(garden.plots.every((plot) => plot.fence)).toBe(true);
  });
});
