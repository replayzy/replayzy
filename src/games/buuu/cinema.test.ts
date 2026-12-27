import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { Cinema } from './cinema';
import { COLS, distances, key, MAZES, open, ROWS, WAYS, wrap } from './maze';

describe('buuu', () => {
  it('en las tres salas se alcanza todo y no hay callejones sin salida', () => {
    for (const maze of MAZES) {
      expect(maze).toHaveLength(ROWS);
      const map = distances(maze, [8, 13]);
      maze.forEach((row, y) => {
        expect(row).toHaveLength(COLS);
        [...row].forEach((tile, x) => {
          if (tile !== '.' && tile !== 'o') return;
          expect(map.has(key(x, y)), `${x},${y}`).toBe(true);
          expect(Object.values(WAYS).filter(([dx, dy]) => open(maze, x + dx, y + dy)).length, `${x},${y}`).toBeGreaterThan(1);
        });
      });
    }
  });
  it('un jugador prudente termina el primer rollo', () => {
    const reels = [1, 2, 3].map((seed) => {
      const show = new Cinema(seed);
      const cache = new Map<number, Map<number, number>>();
      let last = -1;
      for (let i = 0; i < 150 / STEP && !show.over; i++) {
        show.step(STEP);
        const { dir } = show.hero;
        const [hx, hy] = [wrap(show.hero.x + dir[0]), show.hero.y + dir[1]];
        const spot = key(hx, hy) + show.reel * 1000;
        // Decide una vez por casilla, como quien mira el cruce que viene.
        if (spot === last) continue;
        last = spot;
        const { maze } = show;
        const steps = (x: number, y: number) => {
          const id = key(x, y) + ((show.reel - 1) % 3) * 1000;
          if (!cache.has(id)) cache.set(id, distances(maze, [x, y]));
          return cache.get(id)!;
        };
        const best = Object.values(WAYS).filter(([dx, dy]) => open(maze, hx + dx, hy + dy)).map((way) => {
          const [x, y] = [wrap(hx + way[0]), hy + way[1]];
          const map = steps(x, y);
          const food = Math.min(...[...show.corn, ...show.lamps].map((cell) => map.get(cell) ?? 99));
          const danger = show.ghosts.reduce((sum, ghost) => sum + (ghost.state === 'chase' ? Math.max(0, 7 - (map.get(key(ghost.x, ghost.y)) ?? 99)) ** 2 : 0), 0);
          return { way, cost: food + danger * 3 + (way[0] === -dir[0] && way[1] === -dir[1] ? 2 : 0) };
        }).toSorted((a, b) => a.cost - b.cost)[0];
        if (best) show.want = best.way;
      }
      return show.reel;
    }).toSorted((a, b) => a - b);
    expect(reels[1]).toBeGreaterThanOrEqual(2);
  }, 20_000);
});
