import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Trail } from './trail';

function swing(seed: number, smart: boolean) {
  const trail = new Trail(seed);
  trail.hold();
  for (let i = 0; i < 150 / STEP && !trail.over; i++) {
    if (i % 6 === 0) {
      if (trail.barrel) {
        if (trail.aim > 0.75 && trail.aim < 0.9) trail.hold();
      } else if (trail.grip) {
        const angle = Math.atan2(trail.x - trail.grip.hook.x, trail.grip.hook.y - trail.y);
        if (smart ? trail.vx > 0 && angle > 0.55 : i % 240 === 0) trail.release();
      } else if (trail.vy < 1.5) trail.hold();
    }
    trail.step(STEP);
  }
  return trail;
}

describe('liana', () => {
  it('soltando a tiempo se llega muy lejos', () => {
    const far = [1, 2, 3, 4, 5].map((seed) => swing(seed, true).far).toSorted((a, b) => a - b);
    expect(far[2]).toBeGreaterThan(130);
  });
  it('soltando al tuntún, no', () => {
    const far = [1, 2, 3, 4, 5].map((seed) => swing(seed, false).far).toSorted((a, b) => a - b);
    expect(far[2]).toBeLessThan(90);
  });
});
