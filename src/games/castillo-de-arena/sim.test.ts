import { describe, expect, it } from 'vitest';
import { LEVELS, UNLOCK } from './levels';
import type { TowerKind } from './levels';
import { COLS, ROWS, Siege, TOWERS } from './sim';

const STEP = 1 / 60;

/** Defiende con un plan sencillo: primero las casillas con más camino cerca. */
function defend(id: string, plan: readonly TowerKind[], extras = {}, powers = true) {
  const siege = new Siege(id, extras);
  const cells = [...siege.road].map((key) => key.split(',').map(Number) as [number, number]);
  // Y el último tramo de cielo, que es por donde entran las gaviotas.
  const [hx, hy] = siege.home;
  for (const { points: [start] } of siege.routes) for (const t of [0.5, 0.65, 0.8]) cells.push([start![0] + (hx - start![0]) * t, start![1] + (hy - start![1]) * t]);
  const spots = Array.from({ length: COLS * ROWS }, (_, i) => ({ col: i % COLS, row: Math.floor(i / COLS) }))
    .filter(({ col, row }) => siege.free(col, row))
    .map((spot) => ({ ...spot, near: cells.filter(([x, y]) => Math.hypot(x - spot.col, y - spot.row) < 2.1).length }))
    .toSorted((a, b) => b.near - a.near);
  const known = plan.filter((kind) => UNLOCK[kind] <= siege.number);
  for (let i = 0; i < 1000 / STEP && !siege.over; i++) {
    siege.step(STEP);
    siege.events = [];
    if (i % 20 || known.length === 0) continue;
    const kind = known[siege.towers.length % known.length]!;
    const weak = siege.towers.find((tower) => tower.level < 3 && tower.kind !== 'fan');
    // Mejora cuando ya hay unas cuantas.
    if (weak && siege.towers.length >= 5 + siege.towers.filter((tower) => tower.level > 1).length) siege.upgrade(weak);
    else {
      const spot = spots.find(({ col, row }) => !siege.towerAt(col, row));
      if (spot && siege.shells >= TOWERS[kind].cost) siege.build(kind, spot.col, spot.row);
    }
    if (powers && siege.bugs.some((bug) => bug.way > siege.routes[bug.route]!.length * 0.75)) if (!siege.useIce()) siege.useTide();
  }
  return siege;
}
const MIX: readonly TowerKind[] = ['pistol', 'bucket', 'fan', 'pistol', 'jelly', 'catapult', 'bucket', 'pistol', 'parasol', 'jelly', 'catapult'];

describe('castillo de arena', () => {
  it.each(LEVELS)('$name se defiende combinando torres', ({ id }) => {
    const siege = defend(id, MIX);
    if (process.env.SHOW) process.stderr.write(['\n#', id, siege.over, siege.lives, siege.wave, siege.towers.length].join(' '));
    expect(siege.over).toBe('won');
  });
  it('sin torres se pierde hasta en la primera', () => {
    expect(defend('1', []).over).toBe('lost');
  });
  it.each(['6', '9', '12'])('solo con cubos se cuelan las gaviotas en la %s', (id) => {
    expect(defend(id, ['bucket'], {}, false).over).toBe('lost');
  });
  it('nadie construye encima del camino ni de las rocas', () => {
    const siege = new Siege('1');
    expect([siege.build('pistol', 4, 2), siege.build('pistol', 1, 1), siege.build('pistol', 5, 3), siege.build('pistol', 5, 3)]).toEqual([false, false, true, false]);
  });
  it('los caminos caben en la playa y terminan en el mismo castillo', () => {
    for (const { paths, rocks } of LEVELS) {
      expect(new Set(paths.map((path) => String(path.at(-1)))).size).toBe(1);
      for (const [x, y] of [...paths.flat(), ...rocks]) expect(x >= 0 && y >= 0 && x < COLS && y < ROWS).toBe(true);
    }
  });
});
