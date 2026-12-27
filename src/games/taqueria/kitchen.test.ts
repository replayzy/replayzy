import { describe, expect, it } from 'vitest';
import { createRng } from '@/game-kit';
import { DAYS } from './days';
import { Kitchen } from './kitchen';

/** Hace lo que aconseja la cocina, con una mano que tarda `delay` segundos en cada toque. */
function work(level: string, seed: number, delay: number, up = {}) {
  const kitchen = new Kitchen(level, createRng(seed), up);
  let hand = 1;
  for (let i = 0; i < 120 * 400 && !kitchen.over; i++) {
    hand -= 1 / 120;
    if (hand <= 0) {
      const at = kitchen.advice();
      if (at) kitchen.tap(at);
      hand = delay;
    }
    kitchen.step(1 / 120);
    kitchen.events = [];
  }
  return kitchen;
}

describe('taquería', () => {
  it('todos los días se superan, y con buenas manos caen las tres estrellas', () => {
    for (const { id } of DAYS) {
      const [slow, quick] = [1.15, 0.6].map((delay) => [1, 2, 3].map((seed) => work(id, seed, delay)));
      if (process.env.SHOW) process.stderr.write(`\n# ${id} ${quick![0]!.goals} lento ${slow!.map((k) => `${k.money}/${k.counts.angry}`)} rápido ${quick!.map((k) => `${(k.money / k.goals[2] * 1.35).toFixed(2)}/${k.counts.angry}`)} ${quick![0]!.time.toFixed(0)}s`);
      expect(slow!.filter((k) => k.stars >= 1).length, `día ${id}`).toBeGreaterThanOrEqual(2);
      expect(quick!.filter((k) => k.stars === 3).length, `día ${id}`).toBeGreaterThanOrEqual(2);
    }
  });
  it('sin hacer nada se van todos enfadados', () => {
    const kitchen = work('1', 1, 999);
    expect(kitchen).toMatchObject({ money: 0, over: true, stars: 0 });
    expect(kitchen.counts.angry).toBe(6);
  });
  it('la carne se quema si se olvida, y se tira tocándola', () => {
    const kitchen = new Kitchen('1', createRng(1));
    kitchen.tap('carne');
    for (let i = 0; i < 120 * 14; i++) kitchen.step(1 / 120);
    expect(kitchen.counts.burnt).toBe(1);
    kitchen.tap('g0');
    expect(kitchen.grill[0]).toBeNull();
  });
  it('un taco que nadie pide avisa antes de tirarse', () => {
    const kitchen = new Kitchen('1', createRng(1));
    kitchen.tap('tortilla');
    kitchen.tap('b0');
    expect(kitchen.boards[0]).toEqual([]);
    kitchen.tap('b0');
    expect(kitchen.boards[0]).toBeNull();
  });
  it('las mejoras se notan', () => {
    const sum = (up: object) => [1, 2, 3].reduce((total, seed) => total + work('12', seed, 1, up).money, 0);
    expect(sum({ grill: 5, pan: 5, radio: 5, tips: 5, drinks: 5 })).toBeGreaterThan(sum({}) * 1.1);
  });
});
