import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Flight } from './flight';

function shoot(seed: number, smart: boolean, up = {}) {
  const flight = new Flight(seed, up);
  for (let i = 0; i < 200 / STEP && !flight.over; i++) {
    if (flight.phase === 'angle') {
      if (!smart || Math.abs(flight.angle - 0.8) < 0.03) flight.tap();
    } else if (flight.phase === 'power') {
      if (!smart || flight.power > 0.95) flight.tap();
    } else if (smart && flight.vy < -9 && flight.y < 4) flight.tap();
    flight.step(STEP);
  }
  return flight.metres;
}
const mean = (list: number[]) => list.reduce((a, b) => a + b) / list.length;

describe('gallina bala', () => {
  const seeds = [1, 2, 3, 4, 5, 6];
  it('apuntar bien y guardar los aleteos llega mucho más lejos', () => {
    const [good, bad] = [mean(seeds.map((seed) => shoot(seed, true))), mean(seeds.map((seed) => shoot(seed, false)))];
    expect(good).toBeGreaterThan(110);
    expect(good).toBeGreaterThan(bad * 1.8);
  });
  it('las mejoras se notan', () => {
    const best = mean(seeds.map((seed) => shoot(seed, true, { cannon: 7, wings: 5, belly: 5, air: 4, luck: 4 })));
    expect(best).toBeGreaterThan(mean(seeds.map((seed) => shoot(seed, true))) * 1.6);
  });
});
