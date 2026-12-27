import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Table, WALLS } from './table';

/** Sube la pala cuando una bola pasa por encima. */
function play(seed: number, skill: boolean) {
  const table = new Table(seed);
  let seconds = 0;
  for (; seconds < 900 && !table.over; seconds += STEP) {
    table.launch();
    if (skill) for (const side of [1, -1]) {
      const near = table.balls.some((b) => b.y > 530 && b.y < 596 && b.vy > -40 && (side === 1 ? b.x > 124 && b.x < 190 : b.x > 190 && b.x < 256));
      table.press[side === 1 ? 'left' : 'right'] = near;
    }
    table.step(STEP);
    for (const b of table.balls) if (!Number.isFinite(b.x) || b.x < 0 || b.x > 380 || b.y < 0) throw new Error(`Bola fuera de la mesa: ${b.x}, ${b.y}`);
  }
  return { table, seconds };
}

describe('volcán', () => {
  it('jugando con cabeza hay erupciones, y siempre se acaba', () => {
    const games = [1, 2, 3, 4, 5].map((seed) => play(seed, true));
    expect(games.every(({ table }) => table.over)).toBe(true);
    expect(Math.max(...games.map(({ table }) => table.counts.eruptions))).toBeGreaterThan(0);
  });
  it('mover las palas da más puntos que no tocarlas', () => {
    const total = (skill: boolean) => [1, 2, 3, 4, 5, 6].reduce((sum, seed) => sum + play(seed, skill).table.score, 0);
    expect(total(true)).toBeGreaterThan(total(false) * 1.5);
  });
  it('la mesa es simétrica', () => {
    for (const { a, b } of WALLS) expect(WALLS.some((w) => [w.a, w.b].every(([x, y]) => [a, b].some((p) => p[0] === 380 - x && p[1] === y)))).toBe(true);
  });
});
