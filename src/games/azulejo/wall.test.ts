import { describe, expect, it } from 'vitest';
import { SIZE, TOOLS, Wall } from './wall';

/** Cobra lo que puede y, si no, deja los menos huecos raros posibles. */
function play(seed: number, smart: boolean) {
  const wall = new Wall(seed);
  for (let i = 0; i < 700 && !wall.over; i++) {
    const moves = wall.tray.flatMap((piece, slot) => (piece ? wall.grid.flatMap((_, at) => {
      const [col, row] = [at % SIZE, Math.floor(at / SIZE)];
      if (!wall.fits(piece, col, row)) return [];
      const touch = piece.cells.reduce((sum, [x, y]) => sum + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => {
        const [nx, ny] = [col + x + dx!, row + y + dy!];
        return nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || wall.grid[ny * SIZE + nx] !== 0;
      }).length, 0);
      return [{ slot, col, row, value: smart ? wall.preview(piece, col, row).size * 3 + touch : -at }];
    }) : []));
    const best = moves.toSorted((a, b) => b.value - a.value)[0];
    if (best) wall.place(best.slot, best.col, best.row);
    else {
      const tool = TOOLS.find((item) => wall.tools[item] > 0)!;
      wall.use(tool, tool === 'hammer' ? wall.grid.findIndex((tone, at) => tone > 0 && at > 26) : -1);
    }
  }
  return wall;
}

describe('azulejo', () => {
  it('pensar un poco da bastante más que colocar al tuntún', () => {
    const [smart, dumb] = [true, false].map((mode) => [1, 2, 3, 4, 5].map((seed) => play(seed, mode).score).toSorted((a, b) => a - b)[2]!);
    expect(smart!).toBeGreaterThan(dumb! * 2);
    expect(play(2, true).counts.orders).toBeGreaterThan(0);
  });
  it('una fila completa se limpia y cuenta sus dibujos', () => {
    const wall = new Wall(3);
    for (let x = 0; x < SIZE - 1; x++) wall.grid[x] = 1 + (wall.goals[0]!.emblem + 1) * 10 * Number(x < 2);
    wall.tray[0] = { cells: [[0, 0]], cols: 1, rows: 1, tone: 2, mark: -1, emblem: -1 };
    expect(wall.place(0, 7, 0)).toBe(true);
    expect(wall.goals[0]!.have).toBe(2);
    expect(wall.grid.every((tone) => tone === 0)).toBe(true);
  });
});
