/** Entrada de Node: la usa `scripts/prerender.mjs` durante el build. */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { App } from './app/App';
import { loadAllContent } from './platform/content/content';
import { BASE, LANG, localPath } from './i18n/lang';
import { games, registryProblems } from './platform/registry/registry';
import { absolute, renderHead, seoForPath, SITE_URL, staticRoutes } from './platform/seo/seo';

export { absolute, BASE, LANG, localPath, registryProblems, SITE_URL, staticRoutes };

await loadAllContent();

export const renderPage = (path: string) => ({
  head: renderHead(seoForPath(path)),
  body: renderToString(<StaticRouter basename={BASE || '/'} location={localPath(path)}><App /></StaticRouter>),
});

/** Carpeta de cada juego: de ahí salen su imagen para redes y sus iconos. */
export const gameFolders = games.map(({ slug, path }) => ({ slug, path }));

/** Manifiesto propio: al instalar un juego se instala solo ese juego. */
export const gameManifest = (slug: string) => {
  const game = games.find((item) => item.slug === slug)!;
  const { orientation } = game.mobile;
  return {
    id: localPath(`/games/${slug}`), name: game.title, short_name: game.title, description: game.tagline, lang: LANG,
    start_url: localPath(`/games/${slug}`), scope: localPath(`/games/${slug}`), display: 'fullscreen', display_override: ['fullscreen', 'standalone'],
    ...(orientation === 'any' ? {} : { orientation }),
    categories: ['games'], background_color: game.world.paper, theme_color: game.world.paper,
    icons: [192, 512].map((size) => ({ src: `/apps/${slug}/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose: 'any maskable' })),
  };
};
