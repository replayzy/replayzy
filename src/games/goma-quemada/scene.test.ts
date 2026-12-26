import { expect, it } from 'vitest';
import { angleDelta } from '@/game-kit/math';
import { fakeApi, fakeContext } from '@/game-kit/testing';
import { STEP } from '@/game-kit/types';
import { RaceScene } from './scene';
import type { RaceSim } from './sim';
import { TRACKS } from './tracks';

/** Corre como una persona normal: gira hacia donde va la pista y usa los objetos. */
function race(level: string, upgrades: number, seed: number) {
  const { api, held, results } = fakeApi({ level, seed, upgrade: () => upgrades });
  const scene = new RaceScene(api);
  const { state: s, track } = (scene as unknown as { sim: RaceSim }).sim;
  for (let i = 0; i < 120 * 150 && results.length === 0; i++) {
    if (i % 5 === 0) {
      const goal = track.line[(s.index + 9) % track.line.length]!;
      const delta = angleDelta(s.heading, Math.atan2(goal.y - s.y, goal.x - s.x));
      held.clear();
      if (Math.abs(delta) > 0.09) held.add(delta > 0 ? 'right' : 'left');
      if (Math.abs(delta) > 1) held.add('brake');
      if (i % 240 === 0) scene.onAction('fire', true);
    }
    scene.update(STEP);
    if (i % 600 === 0) scene.render(fakeContext(), api.view);
  }
  return { score: results[0]?.score ?? 0, place: results[0]?.counts?.wins ? 1 : Number(results[0]?.headline.charAt(0)) };
}

it.each(TRACKS)('$name: se termina, y con mejoras se gana o casi', ({ id }) => {
  const stock = [1, 2].map((seed) => race(id, 0, seed));
  const tuned = [1, 2].map((seed) => race(id, 5, seed));
  expect(stock[0]!.score).toBeGreaterThan(20);
  expect(Math.min(...tuned.map(({ place }) => place))).toBeLessThanOrEqual(2);
});
