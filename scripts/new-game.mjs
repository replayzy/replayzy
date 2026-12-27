/** Crea un juego nuevo que ya funciona: `npm run new-game -- "Nombre del juego" [categoria]`. */
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const [title, category = 'arcade'] = process.argv.slice(2);
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const slug = (title ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) fail('Uso: npm run new-game -- "Nombre del juego" [categoria]');

const source = await readFile(join(root, 'src/platform/registry/categories.ts'), 'utf8');
const categories = [...source.matchAll(/^ {2}(\w+): \{ name/gm)].map((match) => match[1]);
if (!categories.includes(category)) fail(`Categoría desconocida: "${category}". Opciones: ${categories.join(', ')}`);

const target = join(root, 'src/games', slug);
if (await access(target).then(() => true, () => false)) fail(`Ya existe src/games/${slug}`);

await mkdir(target, { recursive: true });
const templates = join(root, 'scripts/templates/game');
const today = new Date().toISOString().slice(0, 10);
const quoted = title.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
for (const file of await readdir(templates)) {
  const text = await readFile(join(templates, file), 'utf8');
  const output = text.replaceAll('__SLUG__', slug).replaceAll('__TITLE__', () => (file.startsWith('en.json') ? JSON.stringify(title.trim()).slice(1, -1) : quoted)).replaceAll('__CATEGORY__', category).replaceAll('__DATE__', today);
  await writeFile(join(target, file.replace(/\.tpl$/, '')), output);
}
console.log(`Creado src/games/${slug}\n\n  1. npm run dev\n  2. Abre http://localhost:5173/games/${slug}\n  3. Sigue HOW_TO_ADD_GAMES.md\n`);
