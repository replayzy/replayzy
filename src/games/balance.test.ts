import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '@/game-kit/testing';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import type { GameResult, Scene } from '@/game-kit/types';
import { Autopista84Scene } from './autopista-84/scene';
import { BajadaBlancaScene } from './bajada-blanca/scene';
import { CastilloDeArenaScene } from './castillo-de-arena/scene';
import { LEVELS as BEACHES } from './castillo-de-arena/levels';
import * as moons from './cuatro-lunas/sim';
import * as cats from './gato-blanco-gato-negro/sim';
import { GranPremioCaracolScene } from './gran-premio-caracol/scene';
import { LEVELS as CUPS } from './gran-premio-caracol/levels';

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
