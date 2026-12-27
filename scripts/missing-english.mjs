/** `npm run missing-english`: textos del código que aún no tienen traducción, listos para pegar en su `en.json`. */
import { missingEnglish } from './i18n.mjs';

const missing = missingEnglish();
for (const [file, texts] of Object.entries(missing)) console.log(`${file}\n${texts.map((text) => `  ${JSON.stringify(text)}: "",`).join('\n')}\n`);
console.log(Object.keys(missing).length ? 'Escribe el inglés entre las comillas vacías.' : 'Todo está traducido.');
