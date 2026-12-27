import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { isOpen, move, parse, solve, solved } from './rooms';

describe('mudanza', () => {
  it.each(LEVELS)('$id. $name se resuelve en $par pasos', ({ rows, par }) => {
    expect(rows.every((row) => row.length === rows[0]!.length)).toBe(true);
    const room = parse(rows);
    const path = solve(room)!;
    expect(path.length).toBe(par);
    let state = room.start;
    for (const [dx, dy] of path) state = move(room, state, dx, dy)!.state;
    expect(solved(room, state)).toBe(true);
  });
  it('el suelo mojado resbala hasta lo seco', () => {
    const room = parse(['########', '#@$~~ .#', '########']);
    const { state, slid } = move(room, room.start, 1, 0)!;
    expect([slid, state.at[0]]).toEqual([2, 13]);
  });
  it('un sofá se empuja entero y no cabe de lado', () => {
    const room = parse(['######', '#@AA #', '######']);
    expect(move(room, room.start, 1, 0)!.state.at[0]).toBe(9);
    expect(move(room, move(room, room.start, 1, 0)!.state, 1, 0)).toBeNull();
  });
  it('la puerta solo se abre con peso en la placa', () => {
    const room = parse(['######', '#@$PD#', '######']);
    expect(isOpen(room, room.start)).toBe(false);
    expect(isOpen(room, move(room, room.start, 1, 0)!.state)).toBe(true);
  });
});
