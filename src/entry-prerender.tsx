/** Entrada de Node: la usa `scripts/prerender.mjs` durante el build. */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { App } from './app/App';
import { games, registryProblems } from './platform/registry/registry';
import { renderHead, seoForPath, SITE_URL, staticRoutes } from './platform/seo/seo';

export { registryProblems, SITE_URL, staticRoutes };

export const renderPage = (path: string) => ({
  head: renderHead(seoForPath(path)),
  body: renderToString(<StaticRouter location={path}><App /></StaticRouter>),
});

/** Carpeta de cada juego: de ahí sale su imagen para redes sociales. */
export const gameFolders = games.map(({ slug, path }) => ({ slug, path }));
