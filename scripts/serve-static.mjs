/** Sirve `dist/` como Render: archivo exacto, reglas de `render.yaml` y, si no hay nada, `404.html`. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readRewrites, rewrite } from './render-routes.mjs';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const port = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

const rules = await readRewrites();

/** Solo busca `index.html` si la ruta acaba en barra, igual que Render. */
async function findFile(pathname) {
  const target = join(dist, normalize(pathname.endsWith('/') ? `${pathname}index.html` : pathname));
  if (!target.startsWith(dist)) return null;
  const info = await stat(target).catch(() => null);
  return info?.isFile() ? target : null;
}

async function resolveFile(pathname) {
  const direct = await findFile(pathname);
  const target = direct ? null : rewrite(rules, pathname);
  return direct ?? (target && (await findFile(target)));
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const found = await resolveFile(decodeURIComponent(pathname));
    const file = found ?? join(dist, '404.html');
    response.writeHead(found ? 200 : 404, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    response.end(await readFile(file));
  } catch {
    response.writeHead(400).end();
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
