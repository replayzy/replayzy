import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit/math';
import { STEP } from '@/game-kit/types';
import { Office } from './office';
import type { Side } from './office';

/** Reparte una carta cada `pace` segundos y se equivoca de vez en cuando. */
function shift(seed: number, pace: number, slips: number) {
  const office = new Office(seed);
  const rng = createRng(seed + 99);
  let wait = pace;
  for (let i = 0; i < 400 / STEP && !office.over; i++) {
    office.step(STEP);
    wait -= STEP;
    if (wait > 0 || office.help > 0) continue;
    wait = pace;
    const sides = Object.keys(office.boxes) as Side[];
    office.send(rng() < slips ? sides[Math.floor(rng() * sides.length)]! : office.goal(office.letters[0]!));
  }
  return office;
}

describe('buzón express', () => {
  it('quien mira y va ágil dura más que quien va lento o a lo loco', () => {
    const [good, slow, wild] = [[0.62, 0.03], [1.1, 0.03], [0.45, 0.8]].map(([pace, slips]) => [1, 2, 3, 4, 5].map((seed) => shift(seed, pace!, slips!).score).toSorted((a, b) => a - b)[2]!);
    expect(good!).toBeGreaterThan(slow! * 2);
    expect(good!).toBeGreaterThan(wild! * 3);
    expect(shift(1, 0.62, 0.03).time).toBeLessThan(400);
  });
  it('sin tocar nada el camión se va enseguida', () => expect(shift(3, 99, 0).time).toBeLessThan(16));
  it('el folleto va a la papelera y el paquete necesita dos empujones', () => {
    const office = new Office(2);
    office.letters[0]!.kind = 'junk';
    office.send('down');
    expect(office.counts.junk).toBe(1);
    office.letters[0]!.kind = 'heavy';
    const side = office.goal(office.letters[0]!);
    office.send(side);
    expect(office.sorted).toBe(1);
    office.send(side);
    expect(office.sorted).toBe(2);
  });
});
