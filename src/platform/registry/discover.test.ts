import { describe, expect, it } from 'vitest';
import { dayNumber, gameOfDay } from './daily';
import { activeCategories, games, gamesInCategory } from './registry';

describe('categorías', () => {
  it('cada juego sale en una y solo en una', () => {
    const listed = activeCategories().flatMap(({ id }) => gamesInCategory(id).map((game) => game.id));
    expect(listed.toSorted()).toEqual(games.map((game) => game.id).toSorted());
  });
});

describe('juego del día', () => {
  it('no se repite hasta pasar por todos', () => {
    const seen = games.map((_, day) => gameOfDay(games, 20_000 + day)?.id);
    expect(new Set(seen).size).toBe(games.length);
  });
  it('no depende del orden de la lista', () => {
    expect(gameOfDay([...games].reverse(), 20_450)).toBe(gameOfDay(games, 20_450));
  });
  it('avanza un día cada medianoche local', () => {
    expect(dayNumber(new Date(2026, 5, 11, 0, 1)) - dayNumber(new Date(2026, 5, 10, 23, 59))).toBe(1);
  });
});
