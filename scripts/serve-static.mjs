/** Sirve `dist/` como Render: archivo exacto y, si no existe, las reglas de `render.yaml`. */
import { createServer, request as httpRequest } from 'node:http';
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

/** En Render, una regla envía `/api/*` a la API. Aquí, a la que arranca `npm run dev:api`. */
function proxy(request, response) {
  const target = httpRequest({ port: 8787, path: request.url, method: request.method, headers: request.headers }, (answer) => {
    response.writeHead(answer.statusCode ?? 502, answer.headers);
    answer.pipe(response);
  });
  target.on('error', () => response.writeHead(502).end());
  request.pipe(target);
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    if (pathname.startsWith('/api/')) return proxy(request, response);
    const file = await resolveFile(decodeURIComponent(pathname));
    if (!file) {
      response.writeHead(200).end(); // Render responde vacío si el destino de la regla no existe
      return;
    }
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    response.end(await readFile(file));
  } catch {
    response.writeHead(400).end();
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
