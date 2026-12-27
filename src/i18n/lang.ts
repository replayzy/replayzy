/**
 * Idioma de esta versión de la web. Hay dos, cada una con su dirección: inglés en `/` y español en `/es`.
 * Los textos se escriben en español; al compilar en inglés los traduce `scripts/i18n.mjs`, que no toca esta carpeta.
 */
export type Lang = 'en' | 'es';
export const LANG: Lang = __LANG__;
export const LOCALE = LANG === 'es' ? 'es-ES' : 'en-US';
export const baseOf = (lang: Lang) => (lang === 'es' ? '/es' : '');
export const BASE = baseOf(LANG);

/** `/games` -> `/es/games` en español. El router ya lo hace solo: es para lo que sale de él. */
export const localPath = (path: string, lang: Lang = LANG) => (path === '/' ? baseOf(lang) || '/' : baseOf(lang) + path);

export const OTHER: { lang: Lang; name: string; label: string } = LANG === 'es'
  ? { lang: 'en', name: 'English', label: 'View this page in English' }
  : { lang: 'es', name: 'Español', label: 'Ver esta página en español' };

/** Nombre de quien aún no ha elegido uno: se guarda y cambia con el idioma. */
const DEFAULT_NAMES: Record<Lang, string> = { en: 'Player', es: 'Jugador' };
export const DEFAULT_NAME = DEFAULT_NAMES[LANG];
export const isDefaultName = (name: string) => Object.values(DEFAULT_NAMES).includes(name);

const KEY = 'replayzy:idioma';
export function rememberLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Sin almacenamiento, el idioma dura lo que dure la visita.
  }
}

/** Dirección en el idioma que se eligió otro día, o `null` si ya es esta. */
export function preferredUrl({ pathname, search, hash }: Pick<Location, 'pathname' | 'search' | 'hash'>): string | null {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    return null;
  }
  if ((saved !== 'en' && saved !== 'es') || saved === LANG) return null;
  const path = LANG === 'es' ? pathname.replace(/^\/es(?=\/|$)/, '') || '/' : pathname;
  return localPath(path, saved) + search + hash;
}
