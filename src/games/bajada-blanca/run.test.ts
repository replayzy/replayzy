import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit';
import { Run } from './run';

/** Baja mirando `ahead` metros por delante del camino libre y saltando los troncos. */
function ski(seed: number, seconds: number, { tricks = false, blind = false, up = {} } = {}) {
  const run = new Run(createRng(seed), up);
  let time = 0;
  for (; time < seconds && !run.over; time += 1 / 120) {
    if (!blind) {
      const goal = run.gates.find((gate) => gate.state === 'ahead' && gate.d - run.d < 24)?.x ?? run.along(run.d + run.speed * 0.45);
      run.steer = Math.max(-1, Math.min(1, (goal - run.x) * 0.6));
      const wall = run.items.some((item) => (item.kind === 'log' || item.kind === 'rock') && item.d > run.d && item.d - run.d < run.speed * 0.22 && Math.abs(item.x - run.x) < (item.kind === 'log' ? 3.4 : 1.3));
      if (wall && run.y === 0) run.jump();
      if (tricks && run.y > 2.4 && !run.trick) run.jump();
    }
    run.step(1 / 120);
    run.events = [];
  }
  return { run, time };
}

describe('bajada blanca', () => {
  it('quien esquía bien aguanta un buen rato', () => {
    const times = [3, 8, 21, 34].map((seed) => ski(seed, 200));
    if (process.env.SHOW) for (const { run, time } of times) process.stderr.write(`\n# ${time.toFixed(0)}s ${run.d.toFixed(0)}m ${run.score}p ${run.flakes}c ${JSON.stringify(run.counts)}`);
    for (const { time } of times) expect(time).toBeGreaterThan(60);
  });
  it('sin mirar, el alud llega pronto', () => {
    for (const seed of [3, 8, 21]) expect(ski(seed, 200, { blind: true }).time).toBeLessThan(110);
  });
  it('las piruetas dan más puntos', () => {
    const sum = (tricks: boolean) => [3, 8, 21, 34, 55, 89, 144, 233].reduce((total, seed) => total + ski(seed, 60, { tricks }).run.points, 0);
    expect(sum(true)).toBeGreaterThan(sum(false) * 1.08);
  });
  it('misma semilla, misma montaña', () => {
    expect(ski(5, 20).run.score).toBe(ski(5, 20).run.score);
  });
});
