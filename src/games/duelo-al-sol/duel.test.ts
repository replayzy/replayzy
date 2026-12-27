import { describe, expect, it } from 'vitest';
import { Duel, rivalFor } from './duel';

/** Reacciona siempre en `reflex` segundos. */
function play(seed: number, reflex: number, limit = 400) {
  const duel = new Duel(seed);
  for (let t = 0; t < limit && duel.phase !== 'over'; t += 1 / 60) {
    duel.update(1 / 60);
    if (duel.phase !== 'show' || duel.clock < reflex) continue;
    if (duel.sign === 'pie') duel.act('throw');
    else if (duel.sign === 'left' || duel.sign === 'right') duel.act(duel.sign);
  }
  return duel;
}

describe('duelo al sol', () => {
  it('con buenos reflejos se llega lejos', () => {
    for (const seed of [1, 2, 3]) expect(play(seed, 0.33).round).toBeGreaterThan(11);
  });
  it('un reflejo normal gana unos cuantos y acaba perdiendo', () => {
    const rounds = [1, 2, 3, 4, 5].map((seed) => play(seed, 0.62).round);
    expect(Math.min(...rounds)).toBeGreaterThan(6);
    expect(Math.max(...rounds)).toBeLessThan(25);
  });
  it('sin tocar nada se pierde enseguida', () => {
    expect(play(1, 9, 30).phase).toBe('over');
  });
  it('adelantarse cuesta una vida y los carteles falsos se dejan pasar', () => {
    const duel = new Duel(2);
    while (duel.phase !== 'wait' || duel.clock < 0.3) duel.update(1 / 60);
    duel.act('throw');
    expect(duel.lives).toBe(2);
    expect(duel.events.at(-1)).toEqual({ type: 'hurt', why: 'early' });
    expect(play(4, 0.33).resisted).toBeGreaterThan(5);
  });
  it('los rivales aprietan cada vez más', () => {
    expect(rivalFor(0).limit).toBeGreaterThan(rivalFor(8).limit);
    expect(rivalFor(4).hp).toBe(4);
    expect(rivalFor(60).limit).toBe(0.36);
    expect(rivalFor(10).name).toBe('Paco Polvorón II');
  });
});
