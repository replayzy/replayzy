import { describe, expect, it } from 'vitest';
import { dayNumber } from './daily';
import { activeCategories, games, gamesInCategory } from './registry';

describe('categorías', () => {
  it('cada juego sale en una y solo en una', () => {
    const listed = activeCategories().flatMap(({ id }) => gamesInCategory(id).map((game) => game.id));
    expect(listed.toSorted()).toEqual(games.map((game) => game.id).toSorted());
  });
});

describe('reto del día', () => {
  it('avanza un día cada medianoche local', () => {
    expect(dayNumber(new Date(2026, 5, 11, 0, 1)) - dayNumber(new Date(2026, 5, 10, 23, 59))).toBe(1);
  });
});
