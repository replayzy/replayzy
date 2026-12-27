/**
 * Registro central de juegos.
 *
 * Cada carpeta de `src/games/<slug>/` con un `game.ts` se registra sola. No hay
 * ninguna lista que mantener, así que dos personas pueden añadir juegos a la vez
 * sin conflictos. El código del juego (`index.tsx`) solo se descarga al jugar.
 */
import type { GameDefinition, GameEntry, GameModule } from './types';
import type { CategoryId } from './categories';
import { CATEGORIES } from './categories';
import { findDuplicates, validateGame } from './validate';
import { LANG } from '@/i18n/lang';

const definitions = import.meta.glob<GameDefinition>('/src/games/*/game.ts', { eager: true, import: 'default' });
const modules = import.meta.glob<GameModule>('/src/games/*/index.tsx');
const covers = import.meta.glob<string>('/src/games/*/cover.{svg,webp,png,jpg,avif}', {
  eager: true,
  import: 'default',
  query: '?url',
});

/** `logo.svg` lleva el título en español; `logo.en.svg`, en inglés si cambia. */
const logos = import.meta.glob<string>('/src/games/*/logo{,.en}.svg', { eager: true, import: 'default', query: '?url' });

const problems: string[] = [];

function buildEntry(file: string, definition: GameDefinition): GameEntry | null {
  const path = file.slice(0, file.lastIndexOf('/'));
  const folder = path.slice(path.lastIndexOf('/') + 1);
  const issues = validateGame(definition, folder);
  const load = modules[`${path}/index.tsx`];
  const coverUrl = Object.entries(covers).find(([key]) => key.startsWith(`${path}/cover.`))?.[1];
  if (!load) issues.push(`[${folder}] falta index.tsx`);
  if (!coverUrl) issues.push(`[${folder}] falta la portada (cover.svg, .webp, .png, .jpg o .avif)`);
  problems.push(...issues);
  // Un juego mal definido se descarta sin tumbar el resto de la web.
  if (issues.length > 0 || !load || !coverUrl) return null;
  return { ...definition, path, coverUrl, logoUrl: (LANG === 'en' ? logos[`${path}/logo.en.svg`] : undefined) ?? logos[`${path}/logo.svg`], load };
}

const entries = Object.entries(definitions)
  .map(([file, definition]) => buildEntry(file, definition))
  .filter((entry): entry is GameEntry => entry !== null);
problems.push(...findDuplicates(entries));

if (problems.length > 0) console.error(`Problemas en el registro de juegos:\n${problems.join('\n')}`);

export const registryProblems: readonly string[] = problems;

const byDate = (a: GameEntry, b: GameEntry) =>
  b.publishedAt.localeCompare(a.publishedAt) || b.popularity - a.popularity;
const byPopularity = (a: GameEntry, b: GameEntry) => b.popularity - a.popularity;

/** Juegos visibles, del más nuevo al más antiguo. Los borradores solo salen en desarrollo. */
export const games: readonly GameEntry[] = entries
  .filter((game) => game.status !== 'draft' || import.meta.env.DEV)
  .sort(byDate);

const bySlug = new Map(games.map((game) => [game.slug, game]));
const byId = new Map(games.map((game) => [game.id, game]));

export const getGameBySlug = (slug: string | undefined) => (slug ? bySlug.get(slug) : undefined);
export const getGameById = (id: string) => byId.get(id);
export const getGamesByIds = (ids: readonly string[]) =>
  ids.map((id) => byId.get(id)).filter((game): game is GameEntry => game !== undefined);

export const popularGames = () => [...games].sort(byPopularity);
export const gamesInCategory = (id: CategoryId) => popularGames().filter((game) => game.category === id);
export const socialGames = () => popularGames();

/** Categorías con al menos un juego visible. */
export const activeCategories = () =>
  (Object.keys(CATEGORIES) as CategoryId[])
    .map((id) => ({ id, ...CATEGORIES[id], count: games.filter((game) => game.category === id).length }))
    .filter((category) => category.count > 0);
