import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { caught, guardAt, laserOn, lit, parse, solve, step } from './patrol';
import type { State } from './patrol';

const start = (cell: number): State => ({ cell, turn: 0, seen: 0, key: false });
describe('museo de noche', () => {
  it.each(LEVELS)('$id. $name se cruza en $par turnos sin que la vean', ({ rows, par }) => {
    expect(rows.every((row) => row.length === rows[0]!.length)).toBe(true);
    const room = parse(rows);
    // Cada cuadro cuelga de una pared.
    for (const cell of [...room.photos, room.exit]) expect(room.walls[cell - room.cols]).toBe(true);
    const path = solve(room)!;
    expect(path.length).toBe(par);
    let state = start(room.start);
    for (const [dx, dy] of path) {
      const next = step(room, state, dx, dy)!;
      expect(caught(room, next.cell, next.turn, state.cell)).toBe(false);
      state = next;
    }
    expect(state.cell).toBe(room.exit);
  });
  it('el vigilante va, da la vuelta y vuelve', () => {
    const room = parse(['#######', '#>..@E#', '#######']);
    expect([0, 1, 2, 3, 4].map((turn) => guardAt(room, 0, turn).cell)).toEqual([8, 9, 10, 11, 11]);
    expect(guardAt(room, 0, 4).dir).toBe(3);
  });
  it('la linterna llega a tres casillas y las paredes la cortan', () => {
    expect(lit(parse(['#######', '#e...@#', '#######']), { cell: 8, dir: 1 })).toEqual([8, 9, 10, 11]);
    expect(lit(parse(['#######', '#e.#.@#', '#######']), { cell: 8, dir: 1 })).toEqual([8, 9]);
  });
  it('detrás de la planta no la ven, y el láser parpadea', () => {
    const room = parse(['#######', '#e.C.@#', '#######']);
    expect([caught(room, 9, 0), caught(room, 10, 0), caught(room, 11, 0)]).toEqual([true, false, true]);
    expect([0, 1, 2, 3].map((turn) => laserOn(false, turn))).toEqual([true, true, false, false]);
  });
  it('no se sale sin las fotos ni se abre sin llave', () => {
    const room = parse(['######', '#@DEF#', '######']);
    expect(step(room, start(7), 1, 0)).toBeNull();
    expect(step(room, { ...start(8), key: true }, 1, 0)).toBeNull();
    expect(step(room, { ...start(8), seen: 1 }, 1, 0)?.cell).toBe(9);
  });
});
