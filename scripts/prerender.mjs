/**
 * Último paso del build. Convierte la SPA en un sitio estático indexable:
 * un HTML por página, sitemap.xml, robots.txt, imágenes Open Graph y la
 * página de respaldo `app.html` para las rutas que no tienen regla propia en `render.yaml`.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const { gameFolders, gameManifest, registryProblems, renderPage, SITE_URL, staticRoutes } = await import(
  pathToFileURL(join(root, '.prerender/entry-prerender.js')).href
);

if (registryProblems.length > 0) {
  console.error('El registro de juegos tiene errores: se cancela el build.');
  process.exit(1);
}

// Cloudflare Pages sirve `games.html` en `/games`; con `games/index.html` añadiría una barra al final.
const cloudflare = process.env.CF_PAGES === '1';

const write = async (file, content) => {
  const target = join(dist, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
};

const template = await readFile(join(dist, 'index.html'), 'utf8');
const HEAD = /<!--head-->[\s\S]*<!--\/head-->/;
const ROOT = '<div id="root"></div>';
if (!HEAD.test(template) || !template.includes(ROOT)) throw new Error('index.html ha perdido sus marcas de prerender');

// Respaldo sin contenido: el navegador pinta la ruta y decide si existe.
const fallback = template.replace(HEAD, () => '<title>Replayzy</title>');
await write(cloudflare ? '404.html' : 'app.html', fallback);

const routes = staticRoutes();
for (const { path } of routes) {
  const { head, body } = renderPage(path);
  const html = template
    .replace(HEAD, () => head)
    .replace(ROOT, () => `<div id="root" data-route="${path}">${body}</div>`);
  await write(path === '/' ? 'index.html' : `${path.slice(1)}${cloudflare ? '.html' : '/index.html'}`, html);
}

const urls = routes
  .filter((route) => route.sitemap)
  .map(({ path, lastmod }) => `  <url><loc>${SITE_URL}${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`);
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

if (cloudflare) {
  await write('_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`);
}

const OG = { width: 1200, height: 630 };
/** Recorte cuadrado de la portada, donde está el personaje. */
const ICON = { left: 640, top: 0, size: 720 };
await Promise.all(gameFolders.map(async ({ slug, path }) => {
  const folder = join(root, path);
  const cover = (await readdir(folder)).find((file) => /^cover\.(svg|webp|png|jpe?g|avif)$/.test(file));
  const image = await sharp(join(folder, cover), { density: 144 }).resize({ ...OG, fit: 'cover' }).jpeg({ quality: 84 }).toBuffer();
  await write(`og/${slug}.jpg`, image);
  const square = await sharp(join(folder, cover), { density: 144 }).resize({ width: 1280, height: 720, fit: 'cover' })
    .extract({ left: Math.min(ICON.left, 1280 - ICON.size), top: ICON.top, width: ICON.size, height: ICON.size }).png().toBuffer();
  for (const size of [180, 192, 512]) await write(`apps/${slug}/icon-${size}.png`, await sharp(square).resize(size).png({ palette: true }).toBuffer());
  await write(`apps/${slug}/manifest.webmanifest`, JSON.stringify(gameManifest(slug)));
}));

await rm(join(root, '.prerender'), { recursive: true, force: true });
console.log(`Prerender: ${routes.length} páginas, ${gameFolders.length} imágenes sociales, sitio ${SITE_URL}`);
