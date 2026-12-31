/**
 * Textos largos (guías de los juegos, categorías y páginas de información). Van en JSON, uno por idioma, y no
 * en el código: así cada página descarga solo el suyo y `scripts/i18n.mjs` no tiene que traducirlos.
 */
import { use } from 'react';

export interface Guide {
  intro: string[];
  tips: string[];
  /** Pregunta y respuesta. */
  faq: [string, string][];
}

export interface TextPage {
  title: string;
  lead: string;
  /** En los párrafos, `[texto](/ruta)` es un enlace y `{email}` el correo de contacto. */
  sections: { title: string; text: string[]; list?: string[] }[];
}

const files = __LANG__ === 'es'
  ? import.meta.glob(['/src/games/*/guide.es.json', '/src/content/*.es.json'], { import: 'default' })
  : import.meta.glob(['/src/games/*/guide.en.json', '/src/content/*.en.json'], { import: 'default' });

const ready = new Map<string, unknown>();
const waiting = new Map<string, Promise<unknown>>();

function request(name: string) {
  let promise = waiting.get(name);
  if (!promise) {
    // Si no se puede descargar, la página se ve igual, solo que sin ese texto.
    promise = files[name]!().catch(() => null).then((value) => {
      ready.set(name, value);
      return value;
    });
    waiting.set(name, promise);
  }
  return promise;
}

/** Al generar el HTML se cargan todos antes, para que salgan escritos en cada página. */
export const loadAllContent = () => Promise.all(Object.keys(files).map(request));

/** Suspende hasta tener el texto; `null` si no existe. Va dentro de un `<Suspense>`. */
function useContent<T>(name: string): T | null {
  const file = `${name}.${__LANG__}.json`;
  if (!files[file]) return null;
  return (ready.has(file) ? ready.get(file) : use(request(file))) as T | null;
}

export const useGameGuide = (path: string) => useContent<Guide>(`${path}/guide`);
export const useCategoryGuide = (id: string) => useContent<Guide>(`/src/content/category-${id}`);
export const useTextPage = (id: string) => useContent<TextPage>(`/src/content/${id}`);
