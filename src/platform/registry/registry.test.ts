import { describe, expect, it } from 'vitest';
import { activeCategories, games, registryProblems } from './registry';
import { recommendGames, relatedGames } from './recommend';
import { searchGames } from './search';
import { contrast, findDuplicates, validateGame } from './validate';

const titles = (query: string) => searchGames(games, query).map((game) => game.slug);

describe('registro', () => {
  it('todos los juegos del repositorio son válidos', () => {
    expect(registryProblems).toEqual([]);
    expect(games.length).toBeGreaterThanOrEqual(6);
  });

  it('detecta definiciones incorrectas y duplicados', () => {
    const game = games[0]!;
    expect(validateGame(game, game.slug)).toEqual([]);
    expect(validateGame({ ...game, slug: 'Mal Slug' }, 'otra').length).toBeGreaterThanOrEqual(2);
    expect(findDuplicates([game, game])).toHaveLength(2);
  });

  it('solo muestra categorías con juegos', () => {
    expect(activeCategories().every((category) => category.count > 0)).toBe(true);
  });

  it.each(games.map((game) => game.slug))('%s carga su componente', async (slug) => {
    const module = await games.find((game) => game.slug === slug)!.load();
    expect(module.default).toBeTypeOf('function');
  });
});

describe('buscador', () => {
  it('busca por nombre sin tildes, categoría, etiqueta y descripción', () => {
    expect(titles('ultima orbita')[0]).toBe('ultima-orbita');
    expect(titles('FÍSICA')).toContain('botarin');
    expect(titles('coches')).toContain('goma-quemada');
    expect(titles('erizos')).toEqual(['botarin']);
  });

  it('tolera una errata y prefijos', () => {
    expect(titles('prismlaia')[0]).toBe('prismalia');
    expect(titles('mice')[0]).toBe('micelio');
  });

  it('exige todos los términos y devuelve vacío si no hay nada', () => {
    expect(titles('coches croquetas')).toEqual([]);
    expect(titles('???')).toEqual([]);
    expect(titles('  ')).toHaveLength(games.length);
  });
});

describe('recomendaciones', () => {
  it('no recomienda el propio juego y prioriza lo no jugado', () => {
    const game = games[0]!;
    expect(relatedGames(games, game).map((item) => item.id)).not.toContain(game.id);
    const plays = Object.fromEntries(games.slice(1).map((item) => [item.id, 3]));
    expect(recommendGames(games, { favorites: [], plays }, 1)[0]?.id).toBe(game.id);
  });
});

describe('mundo de cada juego', () => {
  it('todos tienen logotipo y colores que se leen', () => {
    for (const game of games) {
      expect(game.logoUrl, game.slug).toBeTruthy();
      expect(contrast(game.world.ink, game.world.paper), game.slug).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('avisa si el texto no se lee sobre el fondo', () => {
    const game = { ...games[0]!, world: { ...games[0]!.world, ink: '#eeeeee', paper: '#ffffff' } };
    expect(validateGame(game, game.slug).join()).toContain('world.ink');
  });
});
