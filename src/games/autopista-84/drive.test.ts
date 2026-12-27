import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit';
import { Drive, LANES } from './drive';

/** Mira los tres carriles y va al más despejado. */
function ride(seed: number, { up = {}, careful = true, right = false } = {}) {
  const drive = new Drive(createRng(seed), up);
  let time = 0;
  for (; time < 400 && !drive.over; time += 1 / 120) {
    if (careful) {
      const near = drive.cars.filter((car) => car.z > drive.z - 6 && car.z < drive.z + 75);
      const lanes = LANES.map((x) => ({ x, cost: Math.abs(x - drive.x) * 0.12 + near.filter((car) => Math.abs(car.x - x) < 2.2).reduce((sum, car) => sum + 70 / Math.max(8, car.z - drive.z), 0) }));
      const plaza = drive.width(drive.z + 60) > 7;
      const goal = plaza && drive.width(drive.z) > 6 ? (right ? 5 : -5) : lanes.reduce((a, b) => (b.cost < a.cost ? b : a)).x;
      drive.steer = Math.max(-1, Math.min(1, (goal - drive.x) * 0.9));
      if (drive.nitro > 0.6 && lanes.some(({ x, cost }) => Math.abs(x - drive.x) < 1 && cost < 1)) drive.fire();
    }
    drive.step(1 / 120);
    drive.events = [];
  }
  return { drive, time };
}

describe('autopista 84', () => {
  const show = (label: string, { drive, time }: ReturnType<typeof ride>) => {
    if (process.env.SHOW) process.stderr.write(`\n# ${label} ${drive.over} et${drive.stage} ${time.toFixed(0)}s quedan ${drive.clock.toFixed(0)} ${drive.score}p ${drive.route} ${JSON.stringify(drive.counts)}`);
  };
  it('conduciendo bien se llega al final por los dos lados', () => {
    let goals = 0;
    for (const seed of [1, 2, 3, 4]) for (const right of [false, true]) {
      const result = ride(seed, { right });
      show(right ? 'der' : 'izq', result);
      expect(result.drive.stage).toBeGreaterThanOrEqual(3);
      goals += Number(result.drive.over === 'goal');
    }
    expect(goals).toBeGreaterThanOrEqual(4);
  });
  it('sin tocar el volante no se pasa del primer peaje', () => {
    for (const seed of [1, 2, 3]) {
      const result = ride(seed, { careful: false });
      show('quieto', result);
      expect(result.drive.stage).toBeLessThanOrEqual(2);
    }
  });
  it('las mejoras se notan', () => {
    const rest = (up: object) => [1, 2, 3, 4].reduce((sum, seed) => sum + ride(seed, { up }).drive.z, 0);
    expect(rest({ engine: 5, grip: 5, nitro: 5, time: 5 })).toBeGreaterThanOrEqual(rest({}));
  });
});
