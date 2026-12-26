/** Reglas de `render.yaml`, aplicadas como lo hace Render. Las usan el servidor local y los tests. */
import { readFile } from 'node:fs/promises';

const RULE = /- type: rewrite\s+source: (\S+)\s+destination: (\S+)/g;

export async function readRewrites() {
  const yaml = await readFile(new URL('../render.yaml', import.meta.url), 'utf8');
  return [...yaml.matchAll(RULE)].map(([, source, destination]) => ({ source, destination }));
}

/** Destino de una ruta sin archivo propio, o `null` si no encaja en ninguna regla. */
export function rewrite(rules, pathname) {
  const parts = pathname.split('/');
  for (const { source, destination } of rules) {
    const pattern = source.split('/');
    if (pattern.length !== parts.length) continue;
    if (!pattern.every((part, i) => (part.startsWith(':') ? parts[i] !== '' : part === parts[i]))) continue;
    return destination.replace(/:(\w+)/g, (_, name) => parts[pattern.indexOf(`:${name}`)]);
  }
  return null;
}
