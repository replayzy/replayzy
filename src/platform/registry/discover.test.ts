import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from './collections';
import { dayNumber, gameOfDay } from './daily';
import { games, getGameBySlug } from './registry';

describe('estanterías de la portada', () => {
  it.each(COLLECTIONS)('$title solo tiene juegos publicados y sin repetir', ({ slugs }) => {
    expect(slugs.filter((slug) => !getGameBySlug(slug))).toEqual([]);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.length).toBeGreaterThanOrEqual(6);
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
