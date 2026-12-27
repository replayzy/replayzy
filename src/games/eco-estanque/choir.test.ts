import { describe, expect, it } from 'vitest';
import { Choir, PONDS, ROUNDS } from './choir';

const until = (choir: Choir, phase: Choir['phase'], limit = 60) => {
  for (let t = 0; t < limit && choir.phase !== phase && choir.phase !== 'over'; t += 1 / 60) choir.update(1 / 60);
};
const play = (choir: Choir) => {
  until(choir, 'sing');
  for (const frog of choir.answer) choir.sing(frog);
};

describe('eco estanque', () => {
  it('con buena memoria se pasan todos los estanques y se vuelve a empezar más difícil', () => {
    const choir = new Choir(3);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      seen.add(choir.twist);
      play(choir);
      expect(choir.round).toBe(i + 1);
    }
    expect(seen.size).toBe(5);
    expect(choir.lap).toBe(1);
  });
  it('la melodía crece una nota por ronda y empieza de nuevo en cada estanque', () => {
    const choir = new Choir(5);
    const long: number[] = [];
    for (let i = 0; i < 10; i++) {
      until(choir, 'sing');
      long.push(choir.song.length);
      play(choir);
    }
    expect(long).toEqual([2, 3, 4, 5, 6, 3, 4, 5, 6, 7]);
  });
  it('en luna nueva se canta al revés y en la corriente se cambian de sitio', () => {
    const choir = new Choir(1);
    choir.round = 4 * ROUNDS - 1;
    until(choir, 'sing');
    while (choir.stage < 4) play(choir);
    until(choir, 'sing');
    expect(PONDS[4]!.twist).toBe('reves');
    expect(choir.answer).toEqual(choir.song.toReversed());
  });
  it('tres fallos y se duerme el estanque; aburrirlas también cuenta', () => {
    const choir = new Choir(2);
    until(choir, 'sing');
    choir.sing((choir.answer[0]! + 1) % 4);
    expect(choir.lives).toBe(2);
    expect(choir.phase).toBe('listen');
    for (let t = 0; t < 60; t += 1 / 60) choir.update(1 / 60);
    expect(choir.phase).toBe('over');
  });
  it('repetir no quita vidas, pero se gasta', () => {
    const choir = new Choir(2);
    until(choir, 'sing');
    expect(choir.repeat()).toBe(true);
    until(choir, 'sing');
    expect(choir.repeat()).toBe(false);
    expect(choir.lives).toBe(3);
  });
  it('en la merienda se cazan moscas', () => {
    const choir = new Choir(7);
    for (let i = 0; i < ROUNDS; i++) play(choir);
    until(choir, 'snack');
    for (const fly of choir.flies) choir.snap(fly.id);
    expect(choir.eaten).toBe(10);
    choir.update(1 / 60);
    expect(choir.phase).toBe('listen');
  });
});
