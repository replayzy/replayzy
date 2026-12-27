import { describe, expect, it } from 'vitest';
import { missingEnglish, translate, unusedEnglish } from '../../scripts/i18n.mjs';
import { games } from '@/platform/registry/registry';
import { absolute, renderHead, seoForPath } from '@/platform/seo/seo';
import { localPath } from './lang';

const words: Record<string, string> = {
  Jugar: 'Play "now"', 'Hoy: {0}': 'Today: {0}', 'Gana {0} de {1}': '{1}, {0} wins', oso: 'bear', luz: 'light', 'Hola a': 'Hello',
};
const english = (code: string, file = 'src/a.tsx') => translate(file, code, (text) => words[text]);

describe('traducción al compilar', () => {
  it('cambia cadenas, plantillas y texto de JSX', () => {
    expect(english("const a = 'Jugar';")).toBe('const a = "Play \\"now\\"";');
    expect(english('const a = `Hoy: ${x + 1}`;')).toBe('const a = `Today: ${x + 1}`;');
    expect(english('const a = <b title="Jugar">Hola a {name}</b>;')).toBe('const a = <b title={"Play \\"now\\""}>{"Hello"} {name}</b>;');
  });

  it('mueve los huecos y traduce lo que llevan dentro', () => {
    expect(english("const a = `Gana ${n === 1 ? 'oso' : 'x'} de ${y}`;")).toBe('const a = `${y}, ${n === 1 ? "bear" : \'x\'} wins`;');
  });

  it('no toca identificadores, claves, tipos ni importaciones', () => {
    const code = "import a from 'Jugar'; type T = 'Jugar'; const b = { oso: 1, id: 'oso', 'Jugar': 2 }; play('oso');";
    expect(english(code, 'src/a.ts')).toBe(code);
    expect(english("const g = { id: 'luz', tags: ['luz'] };", 'src/a.ts')).toBe("const g = { id: 'luz', tags: [\"light\"] };");
  });
});

it('todos los textos tienen inglés (`npm run missing-english` da la lista)', () => {
  expect(missingEnglish()).toEqual({});
  expect(unusedEnglish()).toEqual({});
});

it('cada página anuncia sus dos idiomas', () => {
  const head = renderHead(seoForPath(`/games/${games[0]!.slug}`));
  for (const lang of ['en', 'es'] as const) expect(head).toContain(`hreflang="${lang}"`);
  expect(localPath('/', 'es')).toBe('/es');
  expect(localPath('/games', 'es')).toBe('/es/games');
  expect(absolute('/games', 'es')).toMatch(/\/es\/games$/);
});
