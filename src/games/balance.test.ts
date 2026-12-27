import { describe, expect, it, vi } from 'vitest';
import { fakeApi } from '@/game-kit/testing';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import type { GameResult, Scene } from '@/game-kit/types';
import { GranPremioCaracolScene } from './gran-premio-caracol/scene';
import { LEVELS as CUPS } from './gran-premio-caracol/levels';
import { GatoDeAzoteaScene } from './gato-de-azotea/scene';
import { LANE, speedAt } from './gato-de-azotea/course';
import type { Course } from './gato-de-azotea/course';
import { LEVELS as HOLES } from './minigolf-marciano/levels';
import { MAX_SPEED, moveBall } from './minigolf-marciano/sim';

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
});
