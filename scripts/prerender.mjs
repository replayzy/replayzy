/**
 * Último paso del build. Convierte la SPA en un sitio estático indexable:
 * un HTML por página, sitemap.xml, robots.txt, imágenes Open Graph y la
 * página de respaldo `app.html` para las rutas que no tienen regla propia en `render.yaml`.
 */
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const load = (lang) => import(pathToFileURL(join(root, '.prerender', lang, 'entry-prerender.js')).href);
/** Cada idioma se compila por separado; todo acaba junto en `dist/`, el español dentro de `/es`. */
const languages = await Promise.all([['en', dist], ['es', join(root, '.prerender/dist-es')]].map(async ([lang, folder]) => ({ ...(await load(lang)), folder })));
const [{ gameFolders, SITE_URL }] = languages;

if (languages.some(({ registryProblems }) => registryProblems.length > 0)) {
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

const HEAD = /<!--head-->[\s\S]*<!--\/head-->/;
const ROOT = '<div id="root"></div>';
let pages = 0;
for (const { BASE, folder, gameManifest, localPath, renderPage, staticRoutes } of languages) {
  const template = await readFile(join(folder, 'index.html'), 'utf8');
  if (!HEAD.test(template) || !template.includes(ROOT)) throw new Error('index.html ha perdido sus marcas de prerender');
  if (folder !== dist) await cp(join(folder, 'assets'), join(dist, 'assets'), { recursive: true });

  // Respaldo sin contenido: el navegador pinta la ruta y decide si existe.
  const fallback = template.replace(HEAD, () => '<title>Replayzy</title>');
  await write(`${BASE}/${cloudflare ? '404.html' : 'app.html'}`, fallback);

  for (const { path } of staticRoutes()) {
    const { head, body } = renderPage(path);
    const route = localPath(path);
    const html = template
      .replace(HEAD, () => head)
      .replace(ROOT, () => `<div id="root" data-route="${route}">${body}</div>`);
    await write(route === '/' ? 'index.html' : `${route.slice(1)}${cloudflare ? '.html' : '/index.html'}`, html);
    pages++;
  }
  for (const { slug } of gameFolders) await write(`${BASE}/apps/${slug}/manifest.webmanifest`, JSON.stringify(gameManifest(slug)));
}
const { BASE: ES } = languages[1];
const manifest = JSON.parse(await readFile(join(dist, 'manifest.webmanifest'), 'utf8'));
await write(`${ES}/manifest.webmanifest`, JSON.stringify({ ...manifest, description: 'Juegos originales y gratis para jugar al instante en el navegador.', lang: 'es', start_url: ES }));

const urls = languages.flatMap(({ absolute, staticRoutes }) => staticRoutes()
  .filter((route) => route.sitemap)
  .map(({ path, lastmod }) => `  <url><loc>${absolute(path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}${
    ['en', 'es'].map((lang) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${absolute(path, lang)}"/>`).join('')}</url>`));
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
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
}));

await rm(join(root, '.prerender'), { recursive: true, force: true });
console.log(`Prerender: ${pages} páginas, ${gameFolders.length} imágenes sociales, sitio ${SITE_URL}`);
