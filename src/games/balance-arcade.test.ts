import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '@/game-kit/testing';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import type { GameResult, Scene } from '@/game-kit/types';
import { COLS as MAZE_COLS, distances, MAZE, open, WAYS, wrap } from './buuu/maze';
import { BuuuScene } from './buuu/scene';
import { CruzaPatoScene } from './cruza-pato/scene';
import { FabricaDeChiclesScene } from './fabrica-de-chicles/scene';
import { emptyRow, pop } from './fabrica-de-chicles/sim';
import { HuertoAsediadoScene } from './huerto-asediado/scene';
import { LaGranPescaScene } from './la-gran-pesca/scene';
import { LluviaDeCroquetasScene } from './lluvia-de-croquetas/scene';
import { MosquitoScene } from './mosquito/scene';
import { NocheDeCalabazasScene } from './noche-de-calabazas/scene';
import { LEVELS as ICE } from './rompehielos/levels';
import { RompehielosScene } from './rompehielos/scene';
import { TrenDeLaTardeScene } from './tren-de-la-tarde/scene';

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

describe('rompehielos', () => {
  it.each(ICE)('$name se puede despejar', ({ id }) => {
    const { api, results } = fakeApi({ level: id });
    const scene = new RompehielosScene(api);
    interface Inside { goal: number; x: number; lives: number; balls: { x: number; y: number; vy: number }[]; bricks: { x: number; kind: string }[] }
    const state = peek<Inside>(scene);
    const rng = createRng(4);
    const { result } = run(scene, results, 400, () => {
      state.lives = Math.max(state.lives, 1);
      const ball = state.balls.toSorted((a, b) => b.y - a.y)[0];
      if (!ball) return;
      if (ball.vy === 0) scene.onAction('launch', true);
      const target = state.bricks.find((brick) => brick.kind !== '#');
      state.goal = ball.x - Math.sign((target?.x ?? 270) - ball.x) * rng() * 34;
    }, 3);
    expect(result?.outcome).toBe('won');
  });
});

describe('buuu', () => {
  const cache = new Map<number, Map<number, number>>();
  const steps = (x: number, y: number) => {
    const key = y * MAZE_COLS + x;
    if (!cache.has(key)) cache.set(key, distances([x, y]));
    return cache.get(key)!;
  };
  it('todas las palomitas se alcanzan y no hay callejones sin salida', () => {
    const map = distances([8, 13]);
    MAZE.forEach((row, y) => {
      expect(row).toHaveLength(MAZE_COLS);
      [...row].forEach((tile, x) => {
        if (tile !== '.' && tile !== 'o') return;
        expect(map.has(y * MAZE_COLS + x), `${x},${y}`).toBe(true);
        expect(Object.values(WAYS).filter(([dx, dy]) => open(x + dx, y + dy)).length, `${x},${y}`).toBeGreaterThan(1);
      });
    });
  });
  it('un jugador prudente termina el primer rollo', () => {
    const reels = middle((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new BuuuScene(api);
      const state = peek<{ reel: number; hero: { x: number; y: number; dir: readonly [number, number] }; want: readonly [number, number]; corn: Set<number>; lamps: Set<number>; ghosts: { x: number; y: number; state: string }[] }>(scene);
      let cell = -1;
      run(scene, results, 150, () => {
        // Decide una vez por casilla, como quien mira el cruce que viene.
        const { dir } = state.hero;
        const hero = { x: wrap(state.hero.x + dir[0]), y: state.hero.y + dir[1] };
        if (hero.y * MAZE_COLS + hero.x === cell) return;
        cell = hero.y * MAZE_COLS + hero.x;
        const danger = (x: number, y: number) => {
          const map = steps(x, y);
          return state.ghosts.reduce((sum, ghost) => sum + (ghost.state === 'chase' ? Math.max(0, 7 - (map.get(ghost.y * MAZE_COLS + ghost.x) ?? 99)) ** 2 : 0), 0);
        };
        const options = Object.values(WAYS).filter(([dx, dy]) => open(hero.x + dx, hero.y + dy)).map((way) => {
          const [x, y] = [wrap(hero.x + way[0]), hero.y + way[1]];
          const map = steps(x, y);
          const food = Math.min(...[...state.corn, ...state.lamps].map((key) => map.get(key) ?? 99));
          return { way, cost: food + danger(x, y) * 3 + (way[0] === -dir[0] && way[1] === -dir[1] ? 2 : 0) };
        }).toSorted((a, b) => a.cost - b.cost);
        if (options[0]) state.want = options[0].way;
      });
      return state.reel;
    });
    expect(reels).toBeGreaterThanOrEqual(2);
  }, 20_000);
});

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

describe('huerto asediado', () => {
  const play = (smart: boolean) => (seed: number) => {
    const { api, results } = fakeApi({ seed });
    const scene = new HuertoAsediadoScene(api);
    const state = peek<{ wave: number; aim: { x: number; y: number }; pests: { x: number; y: number; hidden: number }[]; seeds: { x: number; y: number }[]; gun: { x: number; y: number } }>(scene);
    run(scene, results, 240, () => {
      if (!smart) return;
      const near = state.pests.filter((pest) => pest.hidden <= 0).toSorted((a, b) => b.y - a.y)[0];
      const goal = near && near.y > 330 ? near : (state.seeds[0] ?? near);
      if (goal) state.aim = { x: goal.x, y: goal.y + 16 };
    });
    return state.wave;
  };
  it('apuntando se aguantan varias oleadas; sin tocar nada, no', () => {
    expect(middle(play(true))).toBeGreaterThanOrEqual(5);
    expect(middle(play(true))).toBeGreaterThan(middle(play(false)));
  });
});

describe('noche de calabazas', () => {
  const play = (smart: boolean) => (seed: number) => {
    const { api, held, results } = fakeApi({ seed });
    const scene = new NocheDeCalabazasScene(api);
    const state = peek<{ x: number; y: number; clock: number; choices: string[]; foes: { x: number; y: number }[]; gems: { x: number; y: number }[] }>(scene);
    run(scene, results, 260, (time) => {
      if (state.choices.length > 0) {
        scene.onAction('tap', true);
        return;
      }
      if (!smart) return;
      let best = { a: 0, cost: Infinity };
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const [x, y] = [state.x + Math.cos(a) * 60, state.y + Math.sin(a) * 60];
        const cost = state.foes.reduce((sum, foe) => sum + 2600 / (Math.hypot(foe.x - x, foe.y - y) ** 2 + 60), 0) - state.gems.reduce((sum, gem) => sum + 26 / (Math.hypot(gem.x - x, gem.y - y) + 30), 0) + Math.cos(a - time * 0.3) * 0.2;
        if (cost < best.cost) best = { a, cost };
      }
      held.clear();
      if (Math.cos(best.a) > 0.4) held.add('right');
      if (Math.cos(best.a) < -0.4) held.add('left');
      if (Math.sin(best.a) > 0.4) held.add('down');
      if (Math.sin(best.a) < -0.4) held.add('up');
    });
    return state.clock;
  };
  it('moviéndose bien se llega lejos; quieto, no', () => {
    const [good, idle] = [middle(play(true)), middle(play(false))];
    expect(good).toBeGreaterThan(100);
    expect(idle).toBeLessThan(good * 0.75);
  }, 20_000);
});

describe('un jugador atento gana a uno despistado', () => {
  it('lluvia de croquetas', () => {
    const play = (smart: boolean) => (seed: number) => {
      const { api, results } = fakeApi({ seed });
      const scene = new LluviaDeCroquetasScene(api);
      const state = peek<{ x: number; goal: number; caught: number; drops: { x: number; y: number; kind: string }[] }>(scene);
      run(scene, results, 120, () => {
        if (!smart) return;
        const good = state.drops.filter((drop) => drop.kind !== 'shoe' && drop.kind !== 'cactus').toSorted((a, b) => b.y - a.y)[0];
        const bad = state.drops.find((drop) => (drop.kind === 'shoe' || drop.kind === 'cactus') && drop.y > 330 && Math.abs(drop.x - state.x) < 62);
        if (bad) state.goal = bad.x + (state.x > bad.x ? 66 : -66);
        else if (good) state.goal = good.x;
      });
      return state.caught;
    };
    expect(middle(play(true))).toBeGreaterThan(30);
    expect(middle(play(false))).toBeLessThan(10);
  });

  it('mosquito', () => {
    const play = (smart: boolean) => (seed: number) => {
      const { api, results } = fakeApi({ seed });
      const scene = new MosquitoScene(api);
      const state = peek<{ x: number; y: number; goal: { x: number; y: number }; drop: { x: number; y: number }; threats: { x: number; y: number }[] }>(scene);
      return run(scene, results, 120, () => {
        if (!smart) return;
        const near = state.threats.find((threat) => Math.hypot(threat.x - state.x, threat.y - state.y) < 130);
        const a = near ? Math.atan2(state.y - near.y, state.x - near.x) : 0;
        state.goal = near ? { x: state.x + Math.cos(a) * 160, y: state.y + Math.sin(a) * 160 } : state.drop;
      }).time;
    };
    expect(middle(play(true))).toBeGreaterThan(30);
    expect(middle(play(false))).toBeLessThan(15);
  });

  it('la gran pesca', () => {
    const play = (smart: boolean) => (seed: number) => {
      const { api, results } = fakeApi({ seed });
      const scene = new LaGranPescaScene(api);
      const state = peek<{ phase: string; x: number; goal: number; depth: number; fish: { x: number; y: number; hooked: boolean }[] }>(scene);
      const { result } = run(scene, results, 200, () => {
        if (state.phase === 'ready') scene.onAction('jump', true);
        if (!smart) return;
        if (state.phase === 'down') {
          const ahead = state.fish.filter((fish) => fish.y > state.depth && fish.y < state.depth + 230);
          state.goal = [...Array(13).keys()].map((i) => 20 + i * 31).toSorted((a, b) => {
            const cost = (x: number) => ahead.reduce((sum, fish) => sum + 900 / (Math.abs(fish.x - x) ** 2 + 40), 0) + Math.abs(x - state.x) * 0.02;
            return cost(a) - cost(b);
          })[0]!;
        } else if (state.phase === 'up') {
          const next = state.fish.filter((fish) => !fish.hooked && fish.y < state.depth - 20).toSorted((a, b) => b.y - a.y)[0];
          if (next) state.goal = next.x;
        }
      });
      return result?.score ?? 0;
    };
    expect(middle(play(true))).toBeGreaterThan(middle(play(false)) * 1.8);
  });

  it('tren de la tarde', () => {
    const people = middle((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new TrenDeLaTardeScene(api);
      const state = peek<{ people: number; cars: [number, number][]; dir: [number, number]; stop: [number, number]; cols: number; rows: number; queue: unknown[] }>(scene);
      run(scene, results, 200, () => {
        if (state.queue.length > 0) return;
        const [hx, hy] = state.cars[0]!;
        const way = Object.entries(WAYS).filter(([, [dx, dy]]) => (dx !== -state.dir[0] || dy !== -state.dir[1])).map(([name, [dx, dy]]) => {
          const [x, y] = [hx + dx, hy + dy];
          const bad = x < 0 || y < 0 || x >= state.cols || y >= state.rows || state.cars.some(([cx, cy]) => cx === x && cy === y);
          return { name, cost: (bad ? 999 : 0) + Math.abs(x - state.stop[0]) + Math.abs(y - state.stop[1]) };
        }).toSorted((a, b) => a.cost - b.cost)[0]!;
        scene.onAction(way.name, true);
      }, 3);
      return state.people;
    });
    expect(people).toBeGreaterThan(12);
  });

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
        if (lane.kind === 'grass') return !lane.trees.includes(Math.round(col));
        if (lane.kind === 'rail') return !state.train(lane).warn && state.train(lane).x === null;
        return lane.kind === 'river' ? on : !on;
      };
      run(scene, results, 90, () => {
        const { row, col } = state;
        const good = (r: number, c: number) => [0, 0.15, 0.3, 0.45].every((wait) => safe(r, c, r === row + 1 && state.lanes[r]!.kind === 'river' ? 0.12 : wait));
        if (good(row + 1, col)) scene.onAction('up', true);
        else if (state.lanes[row]!.kind !== 'river' && state.lanes[row + 1]!.trees.length > 0 && state.lanes[row + 1]!.kind === 'grass') scene.onAction(col > 4 ? 'left' : 'right', true);
        else if (state.lanes[row]!.kind === 'river' && col > 7) scene.onAction('left', true);
        else if (state.lanes[row]!.kind === 'river' && col < 1) scene.onAction('right', true);
        else if (!good(row, col) && row > 0 && good(row - 1, col)) scene.onAction('down', true);
      }, 9);
      return state.best;
    });
    expect(steps).toBeGreaterThan(20);
  });
});
