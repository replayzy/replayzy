import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '@/game-kit/testing';
import { STEP } from '@/game-kit/types';
import type { GameResult, Scene } from '@/game-kit/types';
import { CruzaPatoScene } from './cruza-pato/scene';
import { FabricaDeChiclesScene } from './fabrica-de-chicles/scene';
import { emptyRow, pop } from './fabrica-de-chicles/sim';

/** Jugadores automáticos para los juegos de acción y arcade. */
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const peek = <T>(scene: Scene) => scene as unknown as T;

function run(scene: Scene, results: GameResult[], seconds: number, think: (time: number) => void, every = 6) {
  let time = 0;
  for (let i = 0; i < seconds / STEP && results.length === 0; i++) {
    if (i % every === 0) think(time);
    scene.update(STEP);
    time += STEP;
  }
  return { result: results[0], time };
}
const middle = (play: (seed: number) => number) => [1, 2, 3].map(play).toSorted((a, b) => a - b)[1]!;

describe('fábrica de chicles', () => {
  it('quita grupos de tres y lo que cuelga de ellos', () => {
    const hive = Array.from({ length: 4 }, emptyRow);
    hive[0]!.splice(0, 3, 1, 1, 1);
    hive[1]!.splice(0, 2, 2, 3);
    const { group, loose } = pop(hive, 0, 0, 0);
    expect([group.length, loose.length]).toEqual([3, 2]);
    expect(hive.flat().every((cell) => cell === -1)).toBe(true);
  });
  it('dos iguales no bastan', () => {
    const hive = Array.from({ length: 2 }, emptyRow);
    hive[0]!.splice(0, 2, 1, 1);
    expect(pop(hive, 0, 0, 0).group).toHaveLength(0);
  });
  it('disparar sin mirar acaba llenando la máquina', () => {
    const { api, results } = fakeApi();
    const scene = new FabricaDeChiclesScene(api);
    const { result } = run(scene, results, 600, () => scene.onAction('fire', true));
    expect(result).toBeDefined();
  });
});

describe('un jugador atento gana a uno despistado', () => {
  it('cruza, pato', () => {
    const steps = middle((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new CruzaPatoScene(api);
      interface Lane { kind: string; speed: number; items: { x: number; w: number }[]; trees: number[] }
      const state = peek<{ row: number; col: number; best: number; clock: number; lanes: Lane[]; place: (lane: Lane, x: number) => number; train: (lane: Lane) => { warn: boolean; x: number | null } }>(scene);
      const safe = (row: number, col: number, wait: number) => {
        const lane = state.lanes[row]!;
        const on = lane.items.some((item) => {
          const x = state.place(lane, item.x) + lane.speed * wait;
          return lane.kind === 'river' ? col + 0.5 > x + 0.3 && col + 0.5 < x + item.w - 0.3 : col + 0.95 > x && col + 0.05 < x + item.w;
        });
        if (lane.kind === 'grass' || lane.kind === 'pads') return !lane.trees.includes(Math.round(col));
        if (lane.kind === 'rail') return !state.train(lane).warn && state.train(lane).x === null;
        return lane.kind === 'river' ? on : !on;
      };
      run(scene, results, 90, () => {
        const { row, col } = state;
        const good = (r: number, c: number) => [0, 0.15, 0.3, 0.45].every((wait) => safe(r, c, r === row + 1 && state.lanes[r]!.kind === 'river' ? 0.12 : wait));
        if (good(row + 1, col)) scene.onAction('up', true);
        else if (state.lanes[row]!.kind !== 'river' && ['grass', 'pads'].includes(state.lanes[row + 1]!.kind)) {
          const free = [...Array(9).keys()].filter((c) => safe(row + 1, c, 0)).toSorted((a, b) => Math.abs(a - col) - Math.abs(b - col))[0]!;
          if (good(row, col + Math.sign(free - col))) scene.onAction(free < col ? 'left' : 'right', true);
        }
        else if (state.lanes[row]!.kind === 'river' && col > 7) scene.onAction('left', true);
        else if (state.lanes[row]!.kind === 'river' && col < 1) scene.onAction('right', true);
        else if (!good(row, col) && row > 0 && good(row - 1, col)) scene.onAction('down', true);
      }, 9);
      return state.best;
    });
    expect(steps).toBeGreaterThan(20);
  });
});
