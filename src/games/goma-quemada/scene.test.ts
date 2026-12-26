import { beforeAll, expect, it, vi } from 'vitest';
import { angleDelta } from '@/game-kit/math';
import { fakeApi, fakeContext } from '@/game-kit/testing';
import { STEP } from '@/game-kit/types';
import { readGhosts } from './ghost';
import { RaceScene } from './scene';
import { RaceSim } from './sim';
import { getTrack } from './tracks';

beforeAll(() => {
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} });
  const canvas = { getContext: () => null };
  vi.stubGlobal('document', { createElement: () => canvas });
});

it('una carrera completa acaba en resultados y guarda el fantasma', () => {
  const { api, held, results } = fakeApi({ level: 'herradura' });
  const scene = new RaceScene(api);
  // Un coche espejo decide: recibe los mismos mandos y va siempre a la par.
  const mirror = new RaceSim(getTrack('herradura'));
  const { line } = mirror.track;
  for (let i = 0; i < 120 * 60 && results.length === 0; i++) {
    const s = mirror.state;
    if (Number.parseFloat(scene.hud()[0]!.value.split(':')[1]!) > 0 || held.size > 0) {
      const goal = line[(s.index + 9) % line.length]!;
      const delta = angleDelta(s.heading, Math.atan2(goal.y - s.y, goal.x - s.x));
      const steer = Math.abs(delta) < 0.1 ? 0 : Math.sign(delta);
      held.clear();
      if (steer !== 0) held.add(steer > 0 ? 'right' : 'left');
      mirror.update(STEP, steer, false);
    }
    scene.update(STEP);
    if (i % 60 === 0) scene.render(fakeContext(), api.view);
  }
  expect(results[0]).toMatchObject({ outcome: 'finished' });
  expect(results[0]!.score).toBeGreaterThan(20);
  expect(readGhosts(api.readData()).herradura?.time).toBe(results[0]!.score);
});
