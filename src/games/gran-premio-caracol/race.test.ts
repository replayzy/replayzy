import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { Race, SWEET, Track } from './race';
import type { Cup } from './race';

/** `skill`: 0 no hace nada, 1 conduce y estira bien casi siempre. */
function run(cup: Cup, seed: number, skill: number) {
  const race = new Race(cup, seed);
  let wait = 0;
  for (let i = 0; i < 60 * 120 && !race.me.finished; i++) {
    race.update(1 / 60);
    race.events.length = 0;
    if (skill === 0) continue;
    race.drive(race.me, 1 / 60);
    if (race.time < 0 || race.me.stun > 0) continue;
    if (!race.holding && (wait -= 1 / 60) <= 0) race.hold(true);
    else if (race.holding && race.charge > SWEET + cup.zone * (0.5 + Math.sin(i) * 0.75 * (1.35 - skill))) {
      race.hold(false);
      wait = 0.12;
    }
  }
  return race.place;
}
const median = (cup: Cup, skill: number) => [1, 2, 3, 4, 5].map((seed) => run(cup, seed, skill)).toSorted((a, b) => a - b)[2]!;

describe('gran premio caracol', () => {
  it.each(LEVELS)('$id. $name: se sube al podio jugando bien', (cup) => {
    expect(median(cup, 1)).toBeLessThanOrEqual(2);
  });
  it('sin hacer nada no se gana', () => {
    for (const cup of [LEVELS[0]!, LEVELS[8]!, LEVELS[23]!]) expect(median(cup, 0)).toBeGreaterThan(3);
  });
  it('el trazado siempre es el mismo y no salta', () => {
    const track = new Track(LEVELS[9]!);
    expect(track.props).toEqual(new Track(LEVELS[9]!).props);
    for (let d = 0; d < 400; d++) expect(Math.hypot(track.at(d + 1).x - track.at(d).x, track.at(d + 1).z - track.at(d).z)).toBeCloseTo(1, 1);
  });
  it('pasarse de estirón marea', () => {
    const race = new Race(LEVELS[0]!, 1);
    while (race.time < 0.1) race.update(1 / 60);
    race.hold(true);
    for (let i = 0; i < 70; i++) race.update(1 / 60);
    expect(race.events.some(({ type }) => type === 'overstretch')).toBe(true);
  });
});
