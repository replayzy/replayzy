import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Night, REACH } from './night';

function buzz(seed: number, careful: boolean) {
  const night = new Night(seed);
  for (let i = 0; i < 240 / STEP && !night.over; i++) {
    if (i % 10 === 0) {
      let [gx, gz] = [night.drop.x - night.x, night.drop.z - night.z];
      if (careful) for (const threat of night.threats) {
        const far = night.away(threat);
        if (far > REACH[threat.kind] + 0.9) continue;
        const push = 12;
        if (threat.kind === 'racket') {
          if (threat.flip) gx += push * Math.sign(night.x - threat.x || 1);
          else gz += push * Math.sign(night.z - threat.z || 1);
        } else {
          gx += (push * (night.x - threat.x)) / (far + 0.1);
          gz += (push * (night.z - threat.z)) / (far + 0.1);
        }
        if (threat.t < 0.12 && far < REACH[threat.kind]) night.boost();
      }
      night.goal = { x: night.x + gx, z: night.z + gz };
    }
    night.step(STEP);
  }
  return night;
}
const middle = (values: number[]) => values.toSorted((a, b) => a - b)[2]!;

describe('mosquito', () => {
  it('esquivar rinde mucho más que ir a lo loco', () => {
    const seeds = [1, 2, 3, 4, 5];
    const [smart, wild] = [middle(seeds.map((seed) => buzz(seed, true).score)), middle(seeds.map((seed) => buzz(seed, false).score))];
    expect(smart).toBeGreaterThan(500);
    expect(smart).toBeGreaterThan(wild * 1.5);
  });
});
