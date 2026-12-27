/** Reglas de `render.yaml`. Las usan el servidor local, `add-page` y los tests. */
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../render.yaml', import.meta.url);
const RULE = /- type: rewrite\s+source: (\S+)\s+destination: (\S+)/g;
const LAST = '      # Siempre las últimas.';

export async function readRewrites() {
  const yaml = await readFile(FILE, 'utf8');
  return [...yaml.matchAll(RULE)].map(([, source, destination]) => ({ source, destination }));
}

/** Primera regla que encaja, como en Render. */
export const rewrite = (rules, pathname) =>
  rules.find(({ source }) => source === pathname || (source.endsWith('/*') && pathname.startsWith(source.slice(0, -1))))?.destination ?? null;

export async function addPageRule(path) {
  const yaml = await readFile(FILE, 'utf8');
  if (!yaml.includes(LAST)) throw new Error('render.yaml ha perdido la marca de la última regla');
  const rule = `      - type: rewrite\n        source: ${path}\n        destination: ${path}/index.html\n`;
  await writeFile(FILE, yaml.replace(LAST, () => rule + LAST));
}
