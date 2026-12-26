/** Añade a `render.yaml` la regla de una página publicada: `npm run add-page -- /games/mi-juego`. */
import { addPageRule, readRewrites } from './render-routes.mjs';

const path = process.argv[2] ?? '';
if (!/^(\/[a-z0-9-]+)+$/.test(path)) {
  console.error('Uso: npm run add-page -- /games/mi-juego');
  process.exit(1);
}
if ((await readRewrites()).some(({ source }) => source === path)) console.log(`${path} ya tenía regla`);
else {
  await addPageRule(path);
  console.log(`Regla añadida para ${path}`);
}
