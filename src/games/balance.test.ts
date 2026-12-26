import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '@/game-kit/testing';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import type { GameResult, Scene } from '@/game-kit/types';
import { AlunizajeScene } from './alunizaje/scene';
import { LEVELS as MOONS } from './alunizaje/levels';
import { Autopista84Scene } from './autopista-84/scene';
import { BajadaBlancaScene } from './bajada-blanca/scene';
import { CabezaAbajoScene } from './cabeza-abajo/scene';
import { CastilloDeArenaScene } from './castillo-de-arena/scene';
import { LEVELS as BEACHES } from './castillo-de-arena/levels';
import * as caps from './chapas/sim';
import * as moons from './cuatro-lunas/sim';
import * as cats from './gato-blanco-gato-negro/sim';
import { GranPremioCaracolScene } from './gran-premio-caracol/scene';
import { LEVELS as CUPS } from './gran-premio-caracol/levels';
import { GatoDeAzoteaScene } from './gato-de-azotea/scene';
import { LANE, speedAt } from './gato-de-azotea/course';
import type { Course } from './gato-de-azotea/course';
import { HondoScene } from './hondo/scene';
import { LianaScene } from './liana/scene';
import { LEVELS as HOLES } from './minigolf-marciano/levels';
import { MAX_SPEED, moveBall } from './minigolf-marciano/sim';
import { VolcanScene } from './volcan/scene';

/** Jugadores automáticos sencillos: comprueban que los juegos se pueden ganar y que perder también es posible. */
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

/** Mira dentro de una partida (solo en tests). */
const peek = <T>(scene: Scene) => scene as unknown as T;

function run(scene: Scene, results: GameResult[], seconds: number, think: (time: number) => void) {
  for (let i = 0; i < seconds / STEP && results.length === 0; i++) {
    if (i % 6 === 0) think(i * STEP);
    scene.update(STEP);
  }
  return results[0];
}

describe('gran premio caracol', () => {
  it.each(CUPS)('$name se gana con buenos tirones', ({ id }) => {
    const { api, results } = fakeApi({ level: id });
    const scene = new GranPremioCaracolScene(api);
    const rng = createRng(5);
    let goal = 0.8;
    const state = peek<{ charge: number; holding: boolean }>(scene);
    const result = run(scene, results, 90, () => {
      if (!state.holding) {
        scene.onAction('tap', true);
        goal = 0.72 + rng() * 0.12;
      } else if (state.charge >= goal) scene.onAction('tap', false);
    });
    expect(result?.stars).toBeGreaterThanOrEqual(2);
  });
  it('sin acertar no se gana la última copa', () => {
    const { api, results } = fakeApi({ level: '6' });
    const scene = new GranPremioCaracolScene(api);
    const result = run(scene, results, 90, (time) => scene.onAction('tap', Math.floor(time * 4) % 2 === 0));
    expect(result?.outcome).toBe('lost');
  });
});

describe('bajada blanca', () => {
  it('se pasan muchas puertas girando a tiempo', () => {
    const totals = [3, 8, 21].map((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new BajadaBlancaScene(api);
      const state = peek<{ x: number; side: number; distance: number; gates: { x: number; d: number; state: string }[]; passed: number }>(scene);
      run(scene, results, 60, () => {
        const gate = state.gates.find((item) => item.state === 'ahead');
        if (gate && Math.sign(gate.x - state.x) !== state.side && Math.abs(gate.x - state.x) > 14) scene.onAction('tap', true);
      });
      return state.passed;
    });
    expect(Math.min(...totals)).toBeGreaterThan(15);
  });
});

describe('autopista 84', () => {
  const drive = (seed: number, careful: boolean) => {
    const { api, held, results } = fakeApi({ seed });
    const scene = new Autopista84Scene(api);
    const state = peek<{ x: number; z: number; speed: number; stage: number; cars: { x: number; z: number; speed: number }[] }>(scene);
    run(scene, results, 200, () => {
      held.clear();
      if (!careful) return;
      const near = state.cars.filter((car) => car.z > state.z && car.z < state.z + 90);
      const lanes = [-0.62, 0, 0.62].map((x) => ({ x, cost: Math.abs(x - state.x) * 0.5 + near.filter((car) => Math.abs(car.x - x) < 0.4).length }));
      const aim = lanes.reduce((a, b) => (b.cost < a.cost ? b : a)).x;
      if (aim - state.x > 0.06) held.add('right');
      else if (state.x - aim > 0.06) held.add('left');
    });
    return state.stage;
  };
  it('conduciendo bien se pasan varios peajes, y sin tocar nada no', () => {
    expect(Math.min(...[1, 2, 3].map((seed) => drive(seed, true)))).toBeGreaterThanOrEqual(4);
    expect(drive(1, false)).toBeLessThanOrEqual(2);
  });
});

describe('castillo de arena', () => {
  const play = (id: string, building: boolean) => {
    const { api, results } = fakeApi({ level: id });
    const scene = new CastilloDeArenaScene(api);
    interface Inside { shells: number; road: Set<string>; towers: { col: number; row: number; level: number; kind: string }[]; menu: unknown; buy: (item: unknown) => void }
    const state = peek<Inside>(scene);
    // Los mejores sitios son los que tienen más camino cerca.
    const spots = Array.from({ length: 84 }, (_, i) => ({ col: i % 12, row: Math.floor(i / 12) }))
      .filter(({ col, row }) => !state.road.has(`${col},${row}`))
      .map((spot) => ({ ...spot, near: [...state.road].filter((key) => Math.hypot(Number(key.split(',')[0]) - spot.col, Number(key.split(',')[1]) - spot.row) < 2).length }))
      .toSorted((a, b) => b.near - a.near);
    const plan = ['pistol', 'bucket', 'pistol', 'fan', 'bucket', 'pistol', 'bucket', 'pistol'];
    const costs: Record<string, number> = { pistol: 40, bucket: 50, fan: 45 };
    return run(scene, results, 400, () => {
      if (!building) return;
      const next = plan[state.towers.length];
      const old = state.towers.find((tower) => tower.level < 3);
      const [kind, tower, spot] = next ? [next, null, spots[state.towers.length]!] : [old?.kind, old, old];
      if (!kind || !spot) return;
      const cost = costs[kind]! * (tower ? tower.level + 1 : 1);
      if (state.shells < cost) return;
      state.menu = { col: spot.col, row: spot.row };
      state.buy({ cost, kind, tower });
    });
  };
  it.each(BEACHES)('$name se defiende con torres', ({ id }) => {
    expect(play(id, true)?.outcome).toBe('won');
  });
  it('sin torres se pierde', () => {
    expect(play('3', false)?.outcome).toBe('lost');
  });
});

describe('cuatro lunas', () => {
  it('gana cuando puede y tapa cuando debe', () => {
    const attack = moons.emptyBoard();
    for (const col of [0, 1, 2]) attack[5 * moons.COLS + col] = 2;
    expect(moons.choose(attack, 1, 0, () => 0.5)).toBe(3);
    const defend = moons.emptyBoard();
    for (const row of [3, 4, 5]) defend[row * moons.COLS + 6] = 1;
    expect(moons.choose(defend, 2, 0, () => 0.5)).toBe(6);
  });
  it('detecta las cuatro direcciones y nada más', () => {
    const board = moons.emptyBoard();
    for (const i of [0, 1, 2]) board[(5 - i) * moons.COLS + i] = 1;
    expect(moons.winner(board)).toBeNull();
    board[2 * moons.COLS + 3] = 1;
    expect(moons.winner(board)).toHaveLength(4);
  });
});

describe('gato blanco, gato negro', () => {
  it('la apertura tiene cuatro jugadas y cada una voltea un gato', () => {
    const board = cats.startBoard(8);
    const options = cats.moves(board, 8, 1);
    expect(options).toHaveLength(4);
    for (const cell of options) expect(cats.flips(board, 8, cell, 1)).toHaveLength(1);
    expect(cats.count(cats.apply(board, 8, options[0]!, 1), 1)).toBe(4);
  });
  it('un rival mejor gana más a menudo', () => {
    let wins = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const rng = createRng(seed);
      let board = cats.startBoard(6);
      let side: cats.Side = 1;
      for (let passes = 0; passes < 2;) {
        const options = cats.moves(board, 6, side);
        if (options.length > 0) {
          board = cats.apply(board, 6, side === 2 ? cats.choose(board, 6, 3, 0, rng) : options[Math.floor(rng() * options.length)]!, side);
          passes = 0;
        } else passes += 1;
        side = cats.other(side);
      }
      if (cats.count(board, 2) > cats.count(board, 1)) wins += 1;
    }
    expect(wins).toBeGreaterThanOrEqual(7);
  });
});

describe('minigolf marciano', () => {
  it.each(HOLES)('$name se puede hacer en el par', (hole) => {
    const rng = createRng(3);
    /** Tira desde `from`; devuelve dónde queda la bola, o null si entra. */
    const shoot = (from: { x: number; y: number }, angle: number, force: number) => {
      const ball = { ...from, vx: Math.cos(angle) * force * MAX_SPEED, vy: Math.sin(angle) * force * MAX_SPEED };
      for (let i = 0; i < 12 * 60; i++) {
        const event = moveBall(ball, hole, 1 / 60, i / 60);
        if (event === 'cup') return null;
        if (event === 'pit') return from;
        if (event === 'stop') break;
      }
      return { x: ball.x, y: ball.y };
    };
    let spots = [{ x: hole.start[0], y: hole.start[1] }];
    let strokes = 0;
    while (strokes < hole.par) {
      strokes += 1;
      const next: typeof spots = [];
      let holed = false;
      for (let i = 0; i < 700 && !holed; i++) {
        const end = shoot(spots[i % spots.length]!, rng() * Math.PI * 2, 0.25 + rng() * 0.75);
        if (end) next.push(end);
        else holed = true;
      }
      if (holed) break;
      // Se queda con las posiciones más prometedoras y variadas.
      spots = next.toSorted((a, b) => Math.hypot(a.x - hole.cup[0], a.y - hole.cup[1]) - Math.hypot(b.x - hole.cup[0], b.y - hole.cup[1])).filter((_, i) => i % 6 === 0).slice(0, 24);
      if (strokes === hole.par) strokes += 1;
    }
    expect(strokes).toBeLessThanOrEqual(hole.par);
  });
});

describe('alunizaje', () => {
  const land = (id: string, pilot: boolean) => {
    const { api, held, results } = fakeApi({ level: id });
    const scene = new AlunizajeScene(api);
    const state = peek<{ x: number; y: number; vx: number; vy: number; tilt: number; pad: { x: number; y: number }; height: (x: number) => number }>(scene);
    return run(scene, results, 60, () => {
      held.clear();
      if (!pilot) return;
      const far = state.pad.x - state.x;
      const high = state.pad.y - state.y - 16;
      const want = Math.max(-75, Math.min(75, far * 0.55));
      const tilt = high < 40 && Math.abs(far) < 30 ? 0 : Math.max(-0.5, Math.min(0.5, (want - state.vx) * 0.03));
      if (tilt - state.tilt > 0.04) held.add('right');
      else if (state.tilt - tilt > 0.04) held.add('left');
      const fall = Math.abs(far) > 60 ? Math.min(30, (high - 130) * 0.6) : Math.max(20, Math.min(95, high * 0.55));
      if (state.vy > fall || Math.abs(want - state.vx) > 26) held.add('up');
    });
  };
  it.each(MOONS)('en $name se puede aterrizar', ({ id }) => {
    expect(land(id, true)?.outcome).toBe('won');
  });
  it('sin encender el motor no', () => {
    expect(land('1', false)?.outcome).toBe('lost');
  });
});

describe('chapas', () => {
  it('el rival fuerte gana al flojo', () => {
    const rng = createRng(11);
    const goals = { 1: 0, 2: 0 };
    for (let match = 0; match < 6; match++) {
      let bodies = caps.kickoff();
      let strong = match % 2 === 0;
      for (let shot = 0; shot < 16; shot++) {
        // Para que tire el equipo 1 se refleja el campo.
        const mirror = (list: caps.Body[]) => [...list.slice(3, 6), ...list.slice(0, 3), list[6]!].map((body) => ({ ...body, x: 100 - body.x, vx: -body.vx, team: ([0, 2, 1] as const)[body.team] }));
        let field = strong ? bodies : mirror(bodies);
        const { cap, angle, force } = caps.chooseShot(field, strong ? 60 : 8, strong ? 0.03 : 0.3, rng);
        field = field.map((body) => ({ ...body }));
        Object.assign(field[cap]!, { vx: Math.cos(angle) * force * caps.MAX, vy: Math.sin(angle) * force * caps.MAX });
        let event: ReturnType<typeof caps.stepField> = null;
        for (let i = 0; i < 600 && event !== 1 && event !== 2 && caps.moving(field); i++) event = caps.stepField(field, 1 / 60);
        bodies = strong ? field : mirror(field);
        if (event === 1 || event === 2) {
          goals[(event === 2) === strong ? 2 : 1] += 1;
          bodies = caps.kickoff();
        }
        strong = !strong;
      }
    }
    expect(goals[2]).toBeGreaterThan(goals[1]);
    expect(goals[2]).toBeGreaterThan(3);
  });
});

describe('volcán', () => {
  it('la bola nunca se queda atascada ni se escapa', () => {
    const scores = [1, 2, 3, 4].map((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new VolcanScene(api);
      const state = peek<{ ball: { x: number; y: number; vy: number } | null }>(scene);
      const result = run(scene, results, 600, () => {
        const { ball } = state;
        const ready = ball !== null && ball.y > 520 && ball.vy > 0;
        scene.onAction('left', !ball || (ready && ball.x < 192));
        scene.onAction('right', ready && ball.x > 188);
        if (ball) expect(ball.x > 0 && ball.x < 380 && ball.y > 0, `${ball.x},${ball.y}`).toBe(true);
      });
      expect(result, `semilla ${seed}`).toBeDefined();
      return result!.score!;
    });
    expect(Math.max(...scores)).toBeGreaterThan(400);
  });
});

/** Carreras de una sola tecla: un jugador atento llega mucho más lejos que uno que no hace nada. */
describe('un solo toque', () => {
  const best = (play: (seed: number) => number) => [1, 2, 3].map(play).toSorted((a, b) => a - b)[1]!;

  it('gato de azotea', () => {
    const play = (smart: boolean) => (seed: number) => {
      const { api, results } = fakeApi({ seed });
      const scene = new GatoDeAzoteaScene(api);
      const state = peek<{ d: number; lane: number; course: Course; grounded: boolean; slide: number }>(scene);
      run(scene, results, 150, () => {
        if (!smart || !state.grounded) return;
        const { course, d } = state;
        const speed = speedAt(d);
        const reach = speed * 0.95;
        const inLane = (lane: number) => course.blocks.filter((block) => block.lane === lane && block.d + block.len > d - 0.4 && block.d < d + reach);
        const cost = (lane: number) => inLane(lane).reduce((sum, block) => sum + (block.kind === 'tank' || block.kind === 'robot' ? 9 : block.kind === 'shed' ? (block.ramp && block.d > d + 2 ? 0 : 9) : 1), 0);
        const lanes = [state.lane - 1, state.lane, state.lane + 1].filter((lane) => Math.abs(lane) <= 1).toSorted((a, b) => cost(a) + Math.abs(a - state.lane) * 0.5 - cost(b) - Math.abs(b - state.lane) * 0.5);
        const high = course.floor(state.lane * LANE, d)! > 1;
        if (!high && lanes[0] !== state.lane && cost(state.lane) >= 9) scene.onAction(lanes[0]! < state.lane ? 'left' : 'right', true);
        const next = high ? undefined : inLane(state.lane).find((block) => block.d > d);
        if (next?.kind === 'chimney' && next.d - d < speed * 0.3) scene.onAction('up', true);
        if (next?.kind === 'washing' && next.d - d < speed * 0.25 && state.slide <= 0) scene.onAction('down', true);
        if (course.floor(state.lane * LANE, d + speed * 0.1) === null) scene.onAction('up', true);
      });
      return state.d;
    };
    expect(best(play(true))).toBeGreaterThan(400);
    expect(best(play(false))).toBeLessThan(80);
  });

  it('hondo', () => {
    const scoreOf = best((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new HondoScene(api);
      const state = peek<{ x: number; y: number; vy: number; wall: (x: number) => { top: number; bottom: number }; things: { x: number; y: number; kind: string; gone: boolean }[] }>(scene);
      run(scene, results, 120, () => {
        const { top, bottom } = state.wall(state.x + 110);
        let goal = (top + bottom) / 2;
        const thing = state.things.find((item) => !item.gone && item.x > state.x - 20 && item.x < state.x + 230);
        if (thing) goal = thing.kind === 'air' || thing.kind === 'pearl' ? thing.y : goal + (thing.y > goal ? -50 : 50);
        scene.onAction('up', state.y + state.vy * 0.16 > goal);
      });
      return (state.x - 200) / 34;
    });
    expect(scoreOf).toBeGreaterThan(150);
  });

  it('cabeza abajo', () => {
    const play = (smart: boolean) => (seed: number) => {
      const { api, results } = fakeApi({ seed });
      const scene = new CabezaAbajoScene(api);
      const state = peek<{ x: number; roof: boolean; y: number; speed: number; traps: { x: number; w: number; roof: boolean }[] }>(scene);
      run(scene, results, 120, () => {
        if (!smart) return;
        const next = state.traps.find((trap) => trap.x + trap.w > state.x - 14);
        const settled = state.roof ? state.y > 325 : state.y < 5;
        if (next && settled && next.roof === state.roof && next.x - state.x < state.speed * 0.42 + 30) scene.onAction('flip', true);
      });
      return state.x / 36;
    };
    expect(best(play(true))).toBeGreaterThan(best(play(false)) * 2.5);
  });

  it('liana', () => {
    const metres = best((seed) => {
      const { api, results } = fakeApi({ seed });
      const scene = new LianaScene(api);
      const state = peek<{ x: number; vx: number; vy: number; grip: { hook: { x: number } } | null; started: boolean }>(scene);
      scene.onAction('jump', true);
      run(scene, results, 60, () => {
        if (state.grip) {
          if (state.vx > 0 && state.x > state.grip.hook.x + 90) scene.onAction('jump', false);
        } else if (state.vy > -60) scene.onAction('jump', true);
      });
      return state.x / 40;
    });
    expect(metres).toBeGreaterThan(60);
  });
});
