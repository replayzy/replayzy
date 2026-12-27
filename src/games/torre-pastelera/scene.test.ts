import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { fakeApi } from '@/game-kit/testing';
import { STEP } from '@/game-kit/types';
import { TorrePasteleraScene } from './scene';

/** Suelta cada piso con un error de puntería de hasta `slip`. */
function bake(seed: number, slip: number) {
  const { api, results } = fakeApi({ seed });
  const scene = new TorrePasteleraScene(api);
  const state = scene as unknown as { moving: { x: number; z: number }; stack: { x: number; z: number }[]; axis: 'x' | 'z'; floors: number };
  const rng = createRng(seed);
  let aim = 0;
  let wait = 0;
  for (let i = 0; i < 240 / STEP && results.length === 0; i++) {
    scene.update(STEP);
    wait -= STEP;
    if (wait <= 0 && Math.abs(state.moving[state.axis] - state.stack.at(-1)![state.axis] - aim) < 0.05) {
      scene.onAction('tap', true);
      aim = (rng() * 2 - 1) * slip;
      wait = 0.4;
    }
  }
  return { result: results[0], floors: state.floors };
}

describe('torre pastelera', () => {
  it('con buena mano se entregan pedidos y la tarta llega lejos', () => {
    for (const seed of [1, 2, 3]) expect(bake(seed, 0.28).floors).toBeGreaterThan(24);
  });
  it('sin puntería se acaba pronto', () => {
    const { result, floors } = bake(4, 2);
    expect(result?.outcome).toBe('finished');
    expect(floors).toBeLessThan(20);
  });
});
