import { beforeAll, expect, it, vi } from 'vitest';
import { fakeApi, fakeContext } from '@/game-kit/testing';
import { STEP } from '@/game-kit/types';
import { LEVELS } from './levels';
import { PasoDobleScene } from './scene';
import { parseLevel } from './sim';
import { HOLD, solve } from './solver';

beforeAll(() => void vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) }));

it('seguir la solución da tres estrellas', () => {
  const { api, held, results } = fakeApi({ level: '1' });
  const scene = new PasoDobleScene(api);
  for (const input of solve(parseLevel(LEVELS[0]!), true)!.inputs) {
    held.clear();
    if (input.move !== 0) held.add(input.move > 0 ? 'right' : 'left');
    if (input.jump) held.add('jump');
    for (let i = 0; i < HOLD; i++) scene.update(STEP);
    scene.render(fakeContext(), api.view);
  }
  for (let i = 0; i < 120; i++) scene.update(STEP);
  expect(results[0]).toMatchObject({ outcome: 'won', stars: 3 });
});
