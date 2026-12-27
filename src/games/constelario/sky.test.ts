import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { panes, solve, Trace } from './sky';

describe('constelario', () => {
  it.each(LEVELS)('$name se dibuja de un trazo', (drawing) => {
    const { stars, links } = drawing;
    expect(new Set(links.map((pair) => pair.toSorted().join())).size).toBe(links.length);
    const route = solve(drawing);
    expect(route).not.toBeNull();
    expect(new Trace(drawing, route!).done).toBe(true);
    expect(panes(drawing).length).toBeGreaterThan(1);
    // Ninguna línea pasa por encima de una estrella que no es suya.
    for (const [a, b] of links) for (const [i, [x, y]] of stars.entries()) {
      if (i === a || i === b) continue;
      const [[ax, ay], [bx, by]] = [stars[a]!, stars[b]!];
      const t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2);
      if (t > 0 && t < 1) expect(Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y), `${a}-${b} y ${i}`).toBeGreaterThan(5);
    }
  });
  it('una flecha solo se recorre en su sentido, una doble dos veces y borrar lo deshace', () => {
    const trace = new Trace({ ...LEVELS[0]!, links: [[0, 1], [1, 2]], twice: [1], arrows: [0] });
    expect(trace.way(1, 0)).toBe(-1);
    for (const star of [0, 1, 2]) expect(trace.visit(star)).toBe(true);
    expect(trace.done).toBe(false);
    expect(trace.visit(1)).toBe(true);
    expect(trace.done).toBe(true);
    trace.undo();
    expect(trace.done).toBe(false);
  });
});
