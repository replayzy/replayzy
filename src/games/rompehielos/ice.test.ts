import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import { Ice } from './ice';
import { LEVELS } from './levels';

describe('rompehielos', () => {
  it.each(LEVELS.map(({ id, name, map }) => ({ id, name, map })))('$name se puede despejar', ({ id, map }) => {
    expect(map.every((row) => row.length === 9)).toBe(true);
    const ice = new Ice(id, 7);
    const rng = createRng(4);
    for (let i = 0; i < 420 / STEP && !ice.over; i++) {
      ice.lives = Math.max(ice.lives, 2);
      if (i % 3 === 0) {
        ice.launch();
        const ball = ice.balls.toSorted((a, b) => b.y - a.y)[0]!;
        const target = ice.bricks.find((brick) => brick.kind !== '#');
        ice.goal = ball.x - Math.sign((target?.x ?? 270) - ball.x) * rng() * 34;
      }
      ice.step(STEP);
    }
    expect(ice.events.some((event) => event.type === 'won')).toBe(true);
  });

  it('sin mover el barco se acaban las bolas', () => {
    const ice = new Ice('9', 3);
    ice.goal = 60;
    for (let i = 0; i < 200 / STEP && !ice.over; i++) {
      ice.launch();
      ice.step(STEP);
    }
    expect(ice.lives).toBe(0);
  });
});
