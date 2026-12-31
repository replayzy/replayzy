import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@/platform/registry/categories';
import { games } from '@/platform/registry/registry';
import { seoForPath, staticRoutes } from '@/platform/seo/seo';
import type { Guide, TextPage } from './content';

const all = import.meta.glob<Guide & TextPage>(['/src/games/*/guide.*.json', '/src/content/*.json'], { eager: true, import: 'default' });
const guides = (['es', 'en'] as const).flatMap((lang) => [
  ...games.filter(({ status }) => status !== 'draft').map(({ path }) => `${path}/guide.${lang}.json`),
  ...Object.keys(CATEGORIES).map((id) => `/src/content/category-${id}.${lang}.json`),
]);
const words = (guide: Guide) => [guide.intro, guide.tips, guide.faq].flat(3).join(' ').split(/\s+/).length;

describe('textos largos', () => {
  it('cada juego y cada categoría tienen su guía en los dos idiomas (`guide.es.json` y `guide.en.json`)', () => {
    expect(guides.filter((file) => !all[file])).toEqual([]);
    for (const file of guides) expect(words(all[file]!), file).toBeGreaterThanOrEqual(140);
  });

  it('ningún texto se repite entre guías', () => {
    const seen = new Map<string, string>();
    for (const file of guides) {
      for (const text of [...all[file]!.intro, ...all[file]!.tips, ...all[file]!.faq.map(([, answer]) => answer)]) {
        expect(seen.get(text), `${file}: ${text}`).toBeUndefined();
        seen.set(text, file);
      }
    }
  });

  it('las páginas existen en los dos idiomas y sus enlaces llevan a páginas publicadas', () => {
    for (const id of ['about', 'contact', 'terms']) {
      expect(all[`/src/content/${id}.es.json`]?.sections.length, id).toBe(all[`/src/content/${id}.en.json`]?.sections.length);
      expect(seoForPath(`/${id}`).index, id).toBe(true);
    }
    const paths = new Set(staticRoutes().map(({ path }) => path));
    for (const [file, content] of Object.entries(all)) {
      for (const [, to] of JSON.stringify(content).matchAll(/\]\(([^)]+)\)/g)) expect(paths.has(to!), `${file}: ${to}`).toBe(true);
    }
  });
});
