import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { BOMB, Factory } from './factory';
import { BEAR, cellAt, emptyRow, pop, STONE } from './sim';

/** Prueba ángulos y se queda con el que más chicles iguales toca. */
function shoot(seed: number, smart: boolean) {
  const plant = new Factory(seed);
  for (let i = 0; i < 90 && !plant.over; i++) {
    if (smart) {
      const ways = Array.from({ length: 41 }, (_, k) => {
        plant.angle = (k - 20) * 0.064;
        const end = plant.guide(60).at(-1) ?? { x: 0, y: -9 };
        const near = plant.hive.flatMap((line, row) => line.flatMap((_cell, col) => {
          const cell = cellAt(plant.hive, row, col);
          const p = plant.spot(row, col);
          return cell >= 0 && Math.hypot(p.x - end.x, p.y - end.y) < 1.75 ? [cell] : [];
        }));
        const same = near.filter((cell) => cell % BEAR === plant.now || plant.now === BOMB);
        return { angle: plant.angle, value: same.length + same.filter((cell) => cell >= BEAR).length + end.y * 0.02 };
      });
      plant.angle = ways.toSorted((a, b) => b.value - a.value)[0]!.angle;
    }
    plant.fire();
    for (let k = 0; k < 3 / STEP && (plant.shot || plant.rest > 0 || plant.load < 1); k++) plant.step(STEP);
  }
  return plant;
}

describe('fábrica de chicles', () => {
  it('quita grupos de tres y lo que cuelga de ellos', () => {
    const hive = Array.from({ length: 3 }, emptyRow);
    hive[0]!.splice(0, 3, 1, 1, 1);
    hive[1]!.splice(0, 2, 2, STONE);
    const { group, loose } = pop(hive, 0, 0, 0);
    expect([group.length, loose.length]).toEqual([3, 2]);
    expect(hive.flat().every((cell) => cell === -1)).toBe(true);
  });
  it('dos iguales no bastan y el oso cuenta como su color', () => {
    const hive = Array.from({ length: 2 }, emptyRow);
    hive[0]!.splice(0, 2, 1, 1);
    expect(pop(hive, 0, 0, 0).group).toHaveLength(0);
    hive[0]![2] = 1 + BEAR;
    expect(pop(hive, 0, 0, 0).group).toHaveLength(3);
  });
  it('apuntando se completan pedidos; disparando sin mirar se atasca', () => {
    expect([1, 2, 3].map((seed) => shoot(seed, true).order).toSorted((a, b) => a - b)[1]).toBeGreaterThan(2);
    expect(shoot(1, false).over).toBe(true);
  });
});
