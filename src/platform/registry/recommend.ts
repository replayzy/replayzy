import type { GameDefinition } from './types';

function similarity(a: GameDefinition, b: GameDefinition): number {
  const shared = a.tags.filter((tag) => b.tags.includes(tag)).length;
  return (a.category === b.category ? 3 : 0) + shared * 2;
}

export function relatedGames<T extends GameDefinition>(games: readonly T[], game: T, limit = 4): T[] {
  return games
    .filter((other) => other.id !== game.id)
    .map((other) => ({ other, score: similarity(game, other) + other.popularity / 100 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ other }) => other);
}

interface Taste {
  favorites: readonly string[];
  plays: Readonly<Record<string, number>>;
}

/** Prioriza lo que se parece a lo que te gusta y lo que aún no has probado. */
export function recommendGames<T extends GameDefinition>(games: readonly T[], taste: Taste, limit = 4): T[] {
  const liked = games.filter((game) => taste.favorites.includes(game.id) || (taste.plays[game.id] ?? 0) > 0);
  const weight = (id: string) => (taste.favorites.includes(id) ? 3 : 0) + Math.min(taste.plays[id] ?? 0, 5);
  const total = liked.reduce((sum, game) => sum + weight(game.id), 0) || 1;
  return games
    .map((game) => {
      const affinity = liked
        .filter((other) => other.id !== game.id)
        .reduce((sum, other) => sum + similarity(game, other) * weight(other.id), 0) / total;
      const novelty = (taste.plays[game.id] ?? 0) === 0 ? 12 : 0;
      return { game, score: affinity + novelty + game.popularity / 100 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ game }) => game);
}
