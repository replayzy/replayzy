import { describe, expect, it } from 'vitest';
import { fakeApi, fakeContext } from '@/game-kit/testing';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import type { Scene, SceneApi, Side } from '@/game-kit/types';
import { games } from '@/platform/registry/registry';

/** Duelos de verdad: dos pantallas de distinto tamaño que solo se mandan jugadas. */
type SceneClass = new (api: SceneApi) => Scene;
const scenes = import.meta.glob<Record<string, SceneClass>>('./*/scene.ts', { eager: true });
const levels = import.meta.glob<{ LEVELS?: readonly { id: string }[] }>('./*/levels.ts', { eager: true });
const VIEWS = [{ width: 900, height: 600, top: 60, bottom: 0 }, { width: 460, height: 800, top: 70, bottom: 0 }];

describe('duelos entre dos personas', () => {
  for (const { slug } of games.filter((game) => game.versus)) {
    const Scene = Object.entries(scenes[`./${slug}/scene.ts`]!).find(([name]) => name.endsWith('Scene'))![1];
    const level = levels[`./${slug}/levels.ts`]!.LEVELS![0]!.id;

    it(`${slug}: las dos pantallas acaban igual`, () => {
      for (const seed of [1, 2, 3]) {
        const queue: unknown[] = [];
        const sides = VIEWS.map((view, i) => {
          const versus = { names: { 1: 'Ana', 2: 'Leo' }, controls: (side: Side) => side === i + 1, send: (move: unknown) => void queue.push(structuredClone(move)) };
          const { api, results } = fakeApi({ level, seed, view, versus });
          return { view, results, scene: new Scene(api) };
        });
        const rng = createRng(seed);
        const ctx = fakeContext();
        for (let i = 0; i < 3000 / STEP && sides.some(({ results }) => results.length === 0); i++) {
          if (i % 30 === 0) for (const { scene, view } of sides) {
            const at = () => ({ x: rng() * view.width, y: rng() * view.height, touch: true });
            scene.onPointer?.({ type: 'down', ...at() });
            scene.onPointer?.({ type: 'move', ...at() });
            scene.onPointer?.({ type: 'up', ...at() });
          }
          // El segundo jugador lo recibe un poco más tarde.
          for (const move of queue.splice(0)) for (const { scene } of sides) scene.onMove!(move);
          sides[0]!.scene.update(STEP);
          sides[1]!.scene.update(STEP);
          if (i % 600 === 0) sides.forEach(({ scene, view }) => scene.render(ctx, view));
        }
        const [a, b] = sides.map(({ results }) => results[0]?.winner);
        expect(a, `${slug} con semilla ${seed}`).toBeDefined();
        expect(b).toBe(a);
      }
    });
  }
});
