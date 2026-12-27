import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { FEET, Flight } from './flight';
import { LEVELS } from './levels';
import { fly } from './pilot';

describe('alunizaje', () => {
  it.each(LEVELS)('en $name se puede rescatar a todos', (level) => {
    const ship = new Flight(level);
    while (ship.state === 'fly' && ship.time < 240) {
      fly(ship);
      ship.step(STEP);
    }
    expect([ship.state, ship.aboard]).toEqual(['won', level.crew]);
  });
  it('sin encender el motor no', () => {
    const ship = new Flight(LEVELS[0]!);
    while (ship.state === 'fly' && ship.time < 60) ship.step(STEP);
    expect(ship.state).toBe('lost');
  });
  it('las plataformas son llanas y los cristales flotan', () => {
    for (const level of LEVELS) {
      const ship = new Flight(level);
      for (const pad of ship.pads) for (const k of [-0.5, 0, 0.5]) expect(ship.ground(pad.x + k * pad.w * 0.98)).toBeCloseTo(pad.y, 5);
      for (const gem of ship.gems) expect(gem.y).toBeGreaterThan(ship.ground(gem.x) + FEET);
    }
  });
});
