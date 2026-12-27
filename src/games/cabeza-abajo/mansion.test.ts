import { describe, expect, it } from 'vitest';
import { Mansion } from './mansion';
import { build, LEVELS, ROOMS } from './rooms';
import type { RoomName } from './rooms';

const TICK = 1 / 120;
/** Explora de quince en quince centésimas hasta encontrar un camino a la puerta sin caer. */
function solve(start: Mansion, need: number) {
  const seen = new Set<string>();
  let open = [{ sim: start, path: [] as number[] }];
  // Primero la llave y los gigantes, luego la puerta.
  const rank = ({ sim }: { sim: Mansion }) => {
    const next = sim.prizes.find(({ kind, got }) => !got && (kind === 'key' || (kind === 'giant' && need > 0)));
    return (sim.giants + sim.keys) * 1000 - Math.abs((next?.x ?? sim.door) - sim.hero.x);
  };
  for (let n = 0; n < 9000 && open.length > 0; n++) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (rank(open[i]!) > rank(open[best]!)) best = i;
    const { sim, path } = open[best]!;
    open[best] = open.at(-1)!;
    open.pop();
    for (const move of [1, 0, -1]) for (const flip of [false, true]) {
      if (flip && !sim.hero.ground) continue;
      const next = sim.clone();
      if (flip) next.flip();
      for (let i = 0; i < 12 && !next.over && next.dead <= 0; i++) next.step(TICK, move);
      if (next.falls > 0 || next.shields < sim.shields) continue;
      if (next.over === 'home' && next.giants >= need) return [...path, move + (flip ? 10 : 0)];
      if (next.over) continue;
      const { x, y, down, vx } = next.hero;
      const key = [Math.round(x * 2), Math.round(y), down, Math.sign(Math.round(vx / 3)), next.giants, next.keys, next.shapes.length + next.cracks.size > 0 ? Math.floor(next.time * 2.5) % 12 : 0].join();
      if (seen.has(key)) continue;
      seen.add(key);
      open.push({ sim: next, path: [...path, move + (flip ? 10 : 0)] });
    }
    if (open.length > 3000) open = open.toSorted((a, b) => rank(b) - rank(a)).slice(0, 1500);
  }
  return null;
}

describe('cabeza abajo', () => {
  it('las salas encajan entre sí', () => {
    for (const [name, rows] of Object.entries(ROOMS)) {
      expect(rows, name).toHaveLength(10);
      expect(new Set(rows.map((row) => row.length)).size, `${name}: ${rows.map((row) => row.length)}`).toBe(1);
      for (const row of [rows[0]!, rows[9]!]) expect(row.startsWith('##') && row.endsWith('##'), name).toBe(true);
    }
    for (const { rooms } of LEVELS) expect(new Set(build(rooms).map((row) => row.length)).size).toBe(1);
  });
  it.each((Object.keys(ROOMS) as RoomName[]).filter((name) => !['entrada', 'salida', 'farol'].includes(name)))('%s se cruza con todos sus caramelos gigantes, del derecho y del revés', (name) => {
    for (const rooms of [name, `-${name}`]) {
      const sim = new Mansion(rooms);
      expect(solve(sim, sim.prizes.filter(({ kind }) => kind === 'giant').length), rooms).not.toBeNull();
    }
  });
  it('cada noche guarda caramelos gigantes y faroles', () => {
    for (const { id, rooms } of LEVELS) {
      const sim = new Mansion(rooms);
      expect(sim.prizes.filter(({ kind }) => kind === 'giant').length, id).toBeGreaterThan(0);
      expect(sim.lamps.length, id).toBeGreaterThan(0);
    }
  });
  it('quien persigue es más lento que tú, y alcanza a quien se para', () => {
    const sim = new Mansion('farol farol', { chase: 4 });
    for (let i = 0; i < 120 * 6; i++) sim.step(TICK, i === 0 ? 1 : 0);
    expect(sim.falls).toBeGreaterThan(0);
    const quick = new Mansion('farol farol farol', { chase: 4 });
    for (let i = 0; i < 120 * 20 && !quick.over; i++) quick.step(TICK, 1);
    expect(quick).toMatchObject({ over: 'home', falls: 0 });
  });
});
