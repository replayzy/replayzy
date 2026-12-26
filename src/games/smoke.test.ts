import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fakeApi, fakeContext } from '@/game-kit/testing';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import type { Scene, SceneApi } from '@/game-kit/types';

/** Juega solo, al azar, a todos los juegos: nada debe fallar ni dar puntuaciones absurdas. */
type SceneClass = new (api: SceneApi) => Scene;
const scenes = import.meta.glob<Record<string, SceneClass>>('./*/scene.ts', { eager: true });
const levels = import.meta.glob<{ LEVELS?: readonly { id: string }[] }>('./*/levels.ts', { eager: true });
const tracks = import.meta.glob<{ TRACKS?: readonly { id: string }[] }>('./*/tracks.ts', { eager: true });
const variants = import.meta.glob<{ default: { variants?: { id: string }[] } }>('./*/game.ts', { eager: true });
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'fire', 'tap', 'launch', 'brake', 'flip', 'a', 'b', 'c', 'd'];
const SECONDS = 45;

beforeAll(() => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} arc() {} });
});

describe('partidas al azar', () => {
  for (const [file, module] of Object.entries(scenes)) {
    const folder = file.split('/')[1]!;
    const Scene = Object.entries(module).find(([name]) => name.endsWith('Scene'))![1];
    const ids = levels[`./${folder}/levels.ts`]?.LEVELS ?? tracks[`./${folder}/tracks.ts`]?.TRACKS ?? [{ id: '' }];
    it(folder, () => {
      const modes = variants[`./${folder}/game.ts`]!.default.variants ?? [];
      const runs = [{ id: ids[0]!.id, variant: null }, { id: ids.at(-1)!.id, variant: null }, ...modes.map((mode) => ({ id: '', variant: mode.id }))];
      for (const [n, { id, variant }] of runs.entries()) {
        const view = n % 2 ? { width: 500, height: 800, top: 70, bottom: 110 } : { width: 900, height: 600, top: 60, bottom: 0 };
        const { api, held, results } = fakeApi({ level: id, seed: 7 + n, view, best: 5, ...(variant ? { variant } : {}) });
        const scene = new Scene(api);
        const rng = createRng(99 + n);
        const ctx = fakeContext();
        let pressed = false;
        for (let i = 0; i < SECONDS / STEP && results.length === 0; i++) {
          if (i % 14 === 0) {
            const action = ACTIONS[Math.floor(rng() * ACTIONS.length)]!;
            const down = !held.has(action);
            if (down) held.add(action);
            else held.delete(action);
            scene.onAction?.(action, down);
            const type = pressed ? (rng() < 0.5 ? 'move' : 'up') : rng() < 0.6 ? 'down' : 'move';
            if (type === 'down') pressed = true;
            if (type === 'up') pressed = false;
            scene.onPointer?.({ type, x: rng() * view.width, y: rng() * view.height, touch: n % 2 === 1 });
          }
          scene.update(STEP);
          if (i % 60 === 0) {
            scene.render(ctx, view);
            for (const item of scene.hud?.() ?? []) expect(item.value, `${folder}: ${item.label}`).not.toMatch(/NaN|undefined|Infinity/);
          }
        }
        for (const { score, stars } of results) {
          if (score !== undefined) expect(Number.isFinite(score) && score >= 0, `${folder}: ${score}`).toBe(true);
          if (stars !== undefined) expect([0, 1, 2, 3]).toContain(stars);
        }
      }
    });
  }
});
