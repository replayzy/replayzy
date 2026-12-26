import { isCategoryId } from './categories';
import type { GameDefinition } from './types';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores, de 1 a 21. */
export function contrast(a: string, b: string) {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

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
  check(Object.values(game.world).every((color) => /^#[0-9a-f]{6}$/i.test(color)), 'los colores de world deben ser #rrggbb');
  check(contrast(game.world.ink, game.world.paper) >= 4.5, 'world.ink no se lee bien sobre world.paper');
  check(contrast(game.world.onPrimary, game.world.primary) >= 4.5, 'world.onPrimary no se lee bien sobre world.primary');
  check(game.howToPlay.length > 0, 'faltan las instrucciones (howToPlay)');
  check(game.controls.desktop.length > 0, 'faltan los controles de ordenador');
  check(!game.mobile.supported || game.controls.touch.length > 0, 'faltan los controles táctiles');
  const { variants = [], awards } = game;
  check(variants.every(({ id }) => SLUG.test(id)), 'los id de las variantes solo llevan minúsculas, números y guiones');
  check(new Set(variants.map(({ id }) => id)).size === variants.length, 'hay variantes con el mismo id');
  for (const tier of [awards?.score, awards?.stars]) {
    const rising = (tier ?? []).every(([goal], i, all) => i === 0 || (tier === awards?.score && game.score.order === 'asc' ? goal < all[i - 1]![0] : goal > all[i - 1]![0]));
    check(rising, 'los logros van de fácil a difícil');
  }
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
