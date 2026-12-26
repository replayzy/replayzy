import { isCategoryId } from './categories';
import type { GameDefinition } from './types';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Devuelve los problemas de una definición; lista vacía si está bien. */
export function validateGame(game: GameDefinition, folder: string): string[] {
  const problems: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(`[${folder}] ${message}`);
  };
  check(SLUG.test(game.slug), `slug no válido: "${game.slug}" (minúsculas, números y guiones)`);
  check(game.slug === folder, `el slug "${game.slug}" debe coincidir con la carpeta "${folder}"`);
  check(game.id.trim() !== '', 'falta el id');
  check(game.title.trim() !== '', 'falta el título');
  check(game.description.length >= 60, 'la descripción debe tener al menos 60 caracteres (se usa en Google)');
  check(isCategoryId(game.category), `categoría desconocida: "${game.category}"`);
  check(game.tags.length > 0, 'añade al menos una etiqueta');
  check(DATE.test(game.publishedAt) && !Number.isNaN(Date.parse(game.publishedAt)), 'publishedAt debe ser AAAA-MM-DD');
  check(game.popularity >= 0 && game.popularity <= 100, 'popularity debe estar entre 0 y 100');
  check(/^#[0-9a-f]{6}$/i.test(game.accent), 'accent debe ser un color #rrggbb');
  check(game.howToPlay.length > 0, 'faltan las instrucciones (howToPlay)');
  check(game.controls.desktop.length > 0, 'faltan los controles de ordenador');
  check(!game.mobile.supported || game.controls.touch.length > 0, 'faltan los controles táctiles');
  return problems;
}

export function findDuplicates(games: GameDefinition[]): string[] {
  const problems: string[] = [];
  for (const key of ['id', 'slug'] as const) {
    const seen = new Set<string>();
    for (const game of games) {
      if (seen.has(game[key])) problems.push(`${key} repetido: "${game[key]}"`);
      seen.add(game[key]);
    }
  }
  return problems;
}
