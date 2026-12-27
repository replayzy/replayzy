import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { DIRS, Line, same } from './line';
import type { Cell } from './line';

/** Primer giro del camino más corto hasta la meta. */
function route(line: Line, goal: Cell) {
  const from = line.cars[0]!;
  const key = ([x, y]: Cell) => x + y * 99;
  const wall = new Set([...line.cars.slice(0, -1), ...line.rocks, ...(line.tunnels ?? []), ...(line.open ? [] : [line.station])].map(key));
  const seen = new Set([key(from)]);
  let edge: { cell: Cell; first: string }[] = [{ cell: from, first: '' }];
  let any = '';
  while (edge.length > 0) {
    const next: typeof edge = [];
    for (const { cell, first } of edge) {
      if (same(cell, goal)) return first;
      for (const [name, [dx, dy]] of Object.entries(DIRS)) {
        const to: Cell = [cell[0] + dx, cell[1] + dy];
        if (to[0] < 0 || to[1] < 0 || to[0] >= line.cols || to[1] >= line.rows || wall.has(key(to)) || seen.has(key(to))) continue;
        seen.add(key(to));
        any ||= first || name;
        next.push({ cell: to, first: first || name });
      }
    }
    edge = next;
  }
  return any;
}

function drive(seed: number, smart: boolean) {
  const line = new Line(seed);
  let last = -1;
  for (let i = 0; i < 240 / STEP && !line.over; i++) {
    const at = line.cars[0]![0] + line.cars[0]![1] * 99 + line.score * 1e4;
    if (smart ? at !== last : !line.started) line.steer(smart ? route(line, line.open ? line.station : line.stop) || 'up' : 'up');
    last = at;
    line.step(STEP);
  }
  return line;
}

describe('tren de la tarde', () => {
  it('un maquinista atento enlaza varias líneas; uno despistado descarrila', () => {
    const scores = [1, 2, 3, 4, 5].map((seed) => drive(seed, true)).toSorted((a, b) => a.score - b.score);
    expect(scores[2]!.line).toBeGreaterThan(1);
    expect(drive(1, false).score).toBeLessThan(60);
  });
  it('las rocas y los túneles nunca tapan la salida', () => {
    const line = new Line(9);
    for (let n = 0; n < 12; n++) {
      expect(line.rocks.concat(line.tunnels ?? []).every(([x, y]) => x > 0 && y > 0 && !(y === Math.floor(line.rows / 2) && x < 9))).toBe(true);
      line.open = true;
      (line as unknown as { arrive: () => void }).arrive();
    }
  });
});
