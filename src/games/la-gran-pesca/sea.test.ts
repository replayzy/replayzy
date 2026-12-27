import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Fishing, WIDE } from './sea';

function trip(seed: number, smart: boolean) {
  const sea = new Fishing(seed);
  for (let i = 0; i < 300 / STEP && !sea.over; i++) {
    if (i % 6 === 0) {
      sea.cast();
      const ahead = sea.fish.filter((fish) => !fish.hooked && (sea.phase === 'up' ? sea.depth - fish.y : fish.y - sea.depth) > -0.5);
      if (smart && sea.phase === 'down') {
        const near = ahead.filter((fish) => fish.y < sea.depth + 5);
        const spots = Array.from({ length: 11 }, (_, k) => 0.5 + (k * (WIDE - 1)) / 10);
        const risk = (x: number) => near.reduce((sum, fish) => sum + Math.max(0, 1.9 - Math.abs(fish.x + fish.dir * 0.5 - x)) / (1 + fish.y - sea.depth), 0) + Math.abs(x - sea.x) * 0.02;
        sea.steer(spots.toSorted((a, b) => risk(a) - risk(b))[0]!);
      } else if (smart && sea.phase === 'up') {
        const next = ahead.toSorted((a, b) => b.y - a.y)[0];
        if (next) sea.steer(next.x);
      }
    }
    sea.step(STEP);
  }
  return sea;
}

describe('la gran pesca', () => {
  it('esquivar y apuntar da mucho más botín que quedarse quieto', () => {
    const total = (smart: boolean) => [1, 2, 3, 4].reduce((sum, seed) => sum + trip(seed, smart).score, 0);
    expect(total(true)).toBeGreaterThan(total(false) * 3);
    expect(total(true) / 4).toBeGreaterThan(300);
  });
  it('siempre se acaba tras tres lances', () => {
    const sea = trip(9, false);
    expect(sea.over).toBe(true);
    expect(sea.casts).toBe(0);
  });
});
