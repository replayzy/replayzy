import { expect, it } from 'vitest';
import { fakeApi, fakeContext } from '@/game-kit/testing';
import { STEP } from '@/game-kit/types';
import { NocheDeCalabazasScene } from './scene';

interface Inside { x: number; y: number; hp: number; clock: number; level: number; kills: number; foes: { x: number; y: number; dead: boolean }[]; orbs: { x: number; y: number }[]; loot: { x: number; y: number; kind: string }[]; choices: { kind: string }[] }

/** Huye del montón, busca botín y elige siempre la mejor carta. */
function survive(seed: number, upgrades: number, smart: boolean) {
  const { api, held, results } = fakeApi({ seed, upgrade: (id) => (id === 'revive' ? Number(upgrades > 0) : Math.min(upgrades, 5)) });
  const scene = new NocheDeCalabazasScene(api);
  const s = scene as unknown as Inside;
  for (let i = 0; i < 120 * 330 && results.length === 0; i++) {
    if (s.choices.length > 0) {
      const best = ['evolve', 'weapon', 'gift', 'coins'].flatMap((kind) => s.choices.findIndex((choice) => choice.kind === kind)).find((n) => n >= 0)!;
      for (let n = 0; n < best; n++) scene.onAction('right', true);
      scene.onAction('tap', true);
    }
    if (smart && i % 12 === 0) {
      let [fx, fy] = [0, 0];
      for (const foe of [...s.foes, ...s.orbs]) {
        const [dx, dy] = [s.x - foe.x, s.y - foe.y];
        const gap = Math.hypot(dx, dy) || 0.1;
        if (gap < 4.5) [fx, fy] = [fx + dx / gap ** 3, fy + dy / gap ** 3];
      }
      const near = s.loot.toSorted((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
      if (near) {
        const gap = Math.hypot(near.x - s.x, near.y - s.y) || 1;
        [fx, fy] = [fx + ((near.x - s.x) / gap) * 0.22, fy + ((near.y - s.y) / gap) * 0.22];
      }
      held.clear();
      if (Math.abs(fx) > 0.04) held.add(fx > 0 ? 'right' : 'left');
      if (Math.abs(fy) > 0.04) held.add(fy > 0 ? 'down' : 'up');
    }
    scene.update(STEP);
    if (i % 900 === 0) scene.render(fakeContext(), api.view);
  }
  return { clock: Math.round(s.clock), level: s.level, kills: s.kills, coins: results[0]?.coins };
}

it('quieto se pierde pronto; moviéndose bien y con mejoras se llega al amanecer', () => {
  const still = survive(1, 0, false);
  const moving = [1, 2, 3].map((seed) => survive(seed, 0, true));
  const strong = [1, 2, 3].map((seed) => survive(seed, 4, true));
  expect(still.clock).toBeLessThan(120);
  expect(Math.max(...moving.map(({ clock }) => clock))).toBeGreaterThan(60);
  expect(Math.max(...strong.map(({ clock }) => clock))).toBeGreaterThan(180);
});
