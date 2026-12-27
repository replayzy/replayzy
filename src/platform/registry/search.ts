import { CATEGORIES } from './categories';
import type { GameDefinition } from './types';

/** Minúsculas, sin tildes ni signos: "Física!" y "fisica" son lo mismo. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** ¿Se puede pasar de `a` a `b` con una sola errata? */
function withinOneTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
    return swapped || a.slice(i + 1) === b.slice(i + 1);
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function scoreField(field: string, term: string, weight: number): number {
  const words = field.split(' ');
  if (words.includes(term)) return weight;
  if (words.some((word) => word.startsWith(term))) return weight * 0.8;
  if (term.length >= 3 && field.includes(term)) return weight * 0.5;
  if (term.length >= 4 && words.some((word) => withinOneTypo(word, term))) return weight * 0.35;
  return 0;
}

function scoreGame(game: GameDefinition, terms: string[]): number {
  const fields: [string, number][] = [
    [normalize(game.title), 100],
    [normalize(game.slug), 60], // el nombre original, también en inglés
    [normalize(CATEGORIES[game.category].name), 50],
    [normalize(game.tags.join(' ')), 45],
    [normalize(game.tagline), 20],
    [normalize(game.description), 12],
  ];
  let total = 0;
  for (const term of terms) {
    const best = Math.max(...fields.map(([field, weight]) => scoreField(field, term, weight)));
    if (best === 0) return 0; // todos los términos tienen que aparecer
    total += best;
  }
  return total + game.popularity / 100;
}

/** Busca por nombre, descripción, categoría y etiquetas. Una consulta vacía lo devuelve todo. */
export function searchGames<T extends GameDefinition>(games: readonly T[], query: string): T[] {
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return normalize(query) === '' && query.trim() !== '' ? [] : [...games];
  return games
    .map((game) => ({ game, score: scoreGame(game, terms) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.game);
}
