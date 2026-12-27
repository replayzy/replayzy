import { describe, expect, it } from 'vitest';
import { LEVELS as FLOORS } from './mudanza/levels';

/** Todos los puzles dibujados a mano o sacados de una semilla tienen que poder resolverse. */
describe('mudanza', () => {
  it.each(FLOORS)('$name se resuelve en $par pasos', ({ rows, par }) => {
    const width = rows[0]!.length;
    const cells = [...rows.join('')];
    const find = (mark: string) => cells.flatMap((c, i) => (c === mark ? [i] : []));
    const goals = new Set(find('.'));
    const boxes = find('$');
    expect(boxes.length).toBe(goals.size);
    const start: [number, number[], number] = [find('@')[0]!, boxes, 0];
    const seen = new Set([`${start[0]}|${boxes.join()}`]);
    const queue = [start];
    let best = -1;
    for (const [hero, now, steps] of queue) {
      if (now.every((box) => goals.has(box))) {
        best = steps;
        break;
      }
      for (const move of [1, -1, width, -width]) {
        const to = hero + move;
        if (cells[to] === '#') continue;
        let next = now;
        if (now.includes(to)) {
          if (cells[to + move] === '#' || now.includes(to + move)) continue;
          next = now.map((box) => (box === to ? to + move : box)).toSorted((a, b) => a - b);
        }
        const key = `${to}|${next.join()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push([to, next, steps + 1]);
      }
    }
    expect(best).toBe(par);
  });
});
