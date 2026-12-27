import { expect, it } from 'vitest';
import { readRewrites, rewrite } from '../../../scripts/render-routes.mjs';
import { staticRoutes } from './seo';

it('render.yaml sirve el HTML propio de cada página', async () => {
  const rules = await readRewrites();
  for (const { path } of staticRoutes()) {
    if (path !== '/') expect(rewrite(rules, path), path).toBe(`${path}/index.html`);
  }
  expect(rewrite(rules, '/no/existe')).toBe('/app.html');
  expect(rewrite(rules, '/es/games/volcan')).toBe('/es/app.html');
  // Una regla sin página detrás se vería en blanco.
  const pages = new Set(staticRoutes().map(({ path }) => path));
  for (const { source, destination } of rules) if (destination.startsWith('/') && !destination.endsWith('/app.html')) expect(pages, source).toContain(source);
});
