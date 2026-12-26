import { describe, expect, it } from 'vitest';
import { STEP } from '@/game-kit/types';
import { angleDelta, distance } from '@/game-kit/math';
import { LAPS, RaceSim } from './sim';
import { TRACKS } from './tracks';
import type { Track } from './tracks';

/** Piloto sencillo: apunta a un punto por delante y gira a tope hacia él. */
function drive(track: Track, lookahead = 9) {
  const sim = new RaceSim(track);
  const s = sim.state;
  let resets = 0;
  let offroad = 0;
  while (!s.done && s.time < 200) {
    const goal = track.line[(s.index + lookahead) % track.line.length]!;
    const delta = angleDelta(s.heading, Math.atan2(goal.y - s.y, goal.x - s.x));
    sim.update(STEP, Math.abs(delta) < 0.1 ? 0 : Math.sign(delta), Math.abs(delta) > 1);
    if (s.offroad) offroad += STEP;
    resets += sim.events.splice(0).filter((event) => event.type === 'reset').length;
  }
  return { time: s.time, laps: s.laps.length, resets, offroad };
}

describe('Goma Quemada', () => {
  it.each(TRACKS)('$name: el piloto automático termina las vueltas sin salirse', (track) => {
    const run = drive(track);
    expect(run).toMatchObject({ laps: LAPS, resets: 0 });
    expect(run.offroad).toBeLessThan(run.time * 0.25);
  });

  it.each(TRACKS)('$name: ningún tramo se solapa con otro', (track) => {
    const { line, width } = track;
    const near = Math.ceil((width * 2.2) / 24);
    let closest = Infinity;
    line.forEach((a, i) => line.forEach((b, j) => {
      const gap = Math.min(Math.abs(i - j), line.length - Math.abs(i - j));
      if (gap > near) closest = Math.min(closest, distance(a.x, a.y, b.x, b.y));
    }));
    expect(closest).toBeGreaterThan(width * 1.1);
  });
});
