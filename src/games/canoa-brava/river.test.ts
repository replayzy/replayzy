import { describe, expect, it } from 'vitest';
import { clamp } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import { River } from './river';

function ride(seed: number, smart: boolean) {
  const river = new River(seed);
  let turn = 0;
  for (let i = 0; i < 200 / STEP && !river.over; i++) {
    if (smart && i % 6 === 0) {
      const spots = Array.from({ length: 15 }, (_, k) => river.center(river.d + 8) + ((k - 7) / 7) * (river.half(river.d + 8) - 1.1));
      const near = river.things.filter((thing) => !thing.gone && thing.d > river.d - 1 && thing.d < river.d + 17);
      const cost = (x: number) => near.reduce((sum, thing) => {
        const off = Math.abs(thing.x + thing.vx * ((thing.d - river.d) / river.speed) - x);
        if (thing.kind === 'gate' || thing.kind === 'fish' || thing.kind === 'turbo' || thing.kind === 'ring') return sum - (off < 1 ? 0.4 : 0);
        return sum + Math.max(0, thing.r + 1.3 - off) * (24 / (4 + thing.d - river.d));
      }, Math.abs(x - river.x) * 0.12);
      const goal = spots.toSorted((a, b) => cost(a) - cost(b))[0]!;
      turn = clamp((goal - river.x) * 0.9 - river.vx * 0.08, -1, 1);
    }
    river.step(STEP, turn);
  }
  return river.metres;
}
const middle = (list: number[]) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)]!;

describe('canoa brava', () => {
  it('leyendo el río se baja muchísimo más', () => {
    const seeds = [1, 2, 3, 4, 5];
    expect(middle(seeds.map((seed) => ride(seed, true)))).toBeGreaterThan(420);
    expect(middle(seeds.map((seed) => ride(seed, false)))).toBeLessThan(170);
  });
});
