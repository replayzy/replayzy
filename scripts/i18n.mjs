/**
 * El juego se escribe en español y se publica en dos idiomas. Aquí está todo el mecanismo:
 * al compilar en inglés, cada texto del código se cambia por su traducción de
 * `src/i18n/en.json` (la web y lo que comparten los juegos) o de `src/games/<slug>/en.json`.
 * La clave es el texto en español; en las plantillas, `{0}`, `{1}`… son los huecos y se pueden mover.
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'rolldown/parseAst';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SHARED = 'src/i18n/en.json';
/** Una palabra suelta en minúsculas suele ser un identificador: solo es texto en estos sitios. */
const WORD = /^[a-z][a-z0-9]*$/;
const WORD_PROPS = new Set(['tags', 'tag', 'name', 'value', 'detail']);
const NO_TEXT = /^(Import|ExportAll|TSTypeAlias|TSInterface|TSTypeAnnotation|TSLiteralType|TSTypeParameterInst)/;
/** Clases de CSS, colores, letras, trazados, sombreadores… */
const CODE = /--|__|\dpx|rgba?\(|gradient\(|#[0-9a-f]{3}|system-ui|sans-serif|\((pointer|max-width|prefers)|gl_|void main|#include <|\bvec[234]\(|;\s*$|;\n|smoothstep\(|precision highp|^\w+\(\w+\)$|\{\d\}px |^[\w-]+\/[\w-]+$|^'.*'$|^[MmLlx\d\s.,-]+$|^(page|party|kit|tag|button|input|row|tiles|icon-button)\b[ -]*[a-z ,-]*(\{\d\})?$/;
const CODE_PROPS = new Set(['className', 'class', 'font', 'd', 'viewBox', 'transform', 'bass', 'lead', 'drum', 'vertexShader', 'fragmentShader', 'type', 'rel', 'href', 'to', 'src', 'rooms', 'rows', 'map', 'board']);

/** Palabras técnicas, ejemplos e identificadores con tilde, que no se traducen. */
const TECHNICAL = /^([A-Z]{2,4}|DELETE|entrada \{0\} salida|velas columnas|[a-z]+[A-Z]\w*|(Key|Arrow)\w+|[ZYX]{3}|Escape|AbortError|WebSite|SearchAction|VideoGame|Game|SinglePlayer|MultiPlayer|Offer|Organization|Replayzy( Games)?|ABC234|K7QM 2XRT|any maskable|vite:.*|required name=.*|<.*>|avatar|meta|link|apagón|plátano|piña|[IVX ]+|[#.@$~\w ]*[#~]{2}[#.@$~\w ]*|#.*#|[.\w]*\.{3}[.\w]*\.[#.\w ]*)$/s;
/** Avisos para quien programa. */
const DEVELOPER = /registry\/(registry|validate)\.ts$/;

const readJson = (file) => (existsSync(join(ROOT, file)) ? JSON.parse(readFileSync(join(ROOT, file), 'utf8')) : {});
export const dictionaryOf = (file) => {
  const slug = /^src\/games\/([^/]+)\//.exec(file)?.[1];
  return slug ? `src/games/${slug}/en.json` : SHARED;
};
export function lookup(file) {
  const own = dictionaryOf(file);
  const table = own === SHARED ? readJson(SHARED) : { ...readJson(SHARED), ...readJson(own) };
  return (text) => (Object.hasOwn(table, text) ? table[text] : undefined);
}

const squash = (text) => text.replace(/\s+/g, ' ').trim();
const keyOf = (node) => node.quasis.map(({ value }, i) => (i ? `{${i - 1}}` : '') + value.cooked).join('');

/** Recorre los textos de un archivo: `{ node, text, prop, thrown }`. `inside` baja a los huecos de una plantilla. */
function* texts(node, prop = '', thrown = false) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) yield* texts(item, prop, thrown);
    return;
  }
  if (!node.type || NO_TEXT.test(node.type)) return;
  switch (node.type) {
    case 'Literal':
      if (typeof node.value === 'string') yield { node, text: node.value, prop, thrown };
      return;
    case 'JSXText':
      if (node.value.trim()) yield { node, text: squash(node.value), prop: 'jsx', thrown };
      return;
    case 'TemplateLiteral':
      yield { node, text: keyOf(node), prop, thrown };
      return;
    case 'Property':
      if (node.computed) yield* texts(node.key, prop, thrown);
      yield* texts(node.value, node.key.name ?? String(node.key.value), thrown);
      return;
    case 'JSXAttribute':
      yield* texts(node.value, node.name.name === 'lead' ? 'jsx' : node.name.name, thrown); // `lead` es una melodía en los juegos y una entradilla en la web
      return;
    case 'BinaryExpression':
      yield* texts([node.left, node.right], /==/.test(node.operator) ? 'compare' : prop, thrown);
      return;
    case 'CallExpression':
    case 'NewExpression':
      yield* texts([node.callee, node.arguments], prop === 'tags' ? prop : 'call', thrown);
      return;
    case 'ThrowStatement':
      yield* texts(node.argument, prop, true);
      return;
    default:
      for (const key in node) if (key !== 'type' && key !== 'parent') yield* texts(node[key], prop, thrown);
  }
}

const allowed = (text, prop) => !WORD.test(text) || WORD_PROPS.has(prop) || prop === 'gap' || prop === 'jsx';
const parse = (file, code) => parseAst(code, { lang: file.endsWith('x') ? 'tsx' : 'ts' }).body;
const escape = (text) => text.replace(/[\\`]|\$\{/g, '\\$&');

/** Código con sus textos en inglés. Lo que no tiene traducción se queda como está. */
export function translate(file, code, find = lookup(file)) {
  const render = (start, end, root, prop) => {
    let out = '';
    let from = start;
    for (const { node, text, prop: where } of texts(root, prop)) {
      const target = allowed(text, where) ? find(text) : undefined;
      let next;
      if (node.type === 'TemplateLiteral') {
        const gaps = node.expressions.map((item) => `\${${render(item.start, item.end, item, 'gap')}}`);
        next = `\`${target === undefined
          ? node.quasis.map(({ value }, i) => value.raw + (gaps[i] ?? '')).join('')
          : target.split(/\{(\d+)\}/).map((part, i) => (i % 2 ? gaps[part] : escape(part))).join('')}\``;
      } else if (target === undefined) continue;
      else if (node.type === 'JSXText') {
        const [, before, after] = /^(\s*)[\s\S]*?(\s*)$/.exec(node.value);
        next = `${before}{${JSON.stringify(target)}}${after}`;
      } else next = code[node.start - 1] === '=' && file.endsWith('x') ? `{${JSON.stringify(target)}}` : JSON.stringify(target);
      out += code.slice(from, node.start) + next;
      from = node.end;
    }
    return out + code.slice(from, end);
  };
  return render(0, code.length, parse(file, code), '');
}

/** Textos de un archivo que ve quien juega, para saber qué falta por traducir. */
export function visibleTexts(file, code) {
  const found = new Set();
  if (DEVELOPER.test(file)) return [];
  const visit = (root, prop) => {
    for (const { node, text, prop: where, thrown } of texts(root, prop)) {
      if (node.type === 'TemplateLiteral') node.expressions.forEach((item) => visit(item, 'gap'));
      if (thrown || !/[a-záéíóúñ]{2}/i.test(text) || CODE_PROPS.has(where) || CODE.test(text) || TECHNICAL.test(text)) continue;
      if (WORD.test(text) ? where === 'tags' || where === 'tag' || where === 'name' || where === 'jsx' : /\s|[áéíóúñ¡¿]|\{\d\}|^[A-ZÁÉÍÓÚÑ]/i.test(text) && /[A-ZÁÉÍÓÚÑáéíóúñ¡¿\s]/.test(text)) found.add(text);
    }
  };
  visit(parse(file, code), '');
  return [...found];
}

const sources = () => globSync('src/**/*.{ts,tsx}', { cwd: ROOT }).map((file) => file.replaceAll('\\', '/')).filter((file) => !/\.test\.|\.d\.ts$|^src\/i18n\//.test(file));
const group = (pairs) => pairs.reduce((all, [key, text]) => ({ ...all, [key]: [...new Set([...(all[key] ?? []), text])] }), {});

/** Textos sin traducir, por diccionario. */
export function missingEnglish() {
  return group(sources().flatMap((file) => {
    const find = lookup(file);
    return visibleTexts(file, readFileSync(join(ROOT, file), 'utf8')).filter((text) => find(text) === undefined).map((text) => [dictionaryOf(file), text]);
  }));
}

/** Traducciones cuyo texto ya no está en el código, por diccionario. */
export function unusedEnglish() {
  const used = {};
  for (const file of sources()) {
    const walk = (root, prop) => {
      for (const { node, text, prop: where } of texts(root, prop)) {
        (used[dictionaryOf(file)] ??= new Set()).add(text);
        if (node.type === 'TemplateLiteral') node.expressions.forEach((item) => walk(item, where));
      }
    };
    walk(parse(file, readFileSync(join(ROOT, file), 'utf8')), '');
  }
  const everywhere = new Set(Object.values(used).flatMap((set) => [...set]));
  return group(globSync(['src/i18n/en.json', 'src/games/*/en.json'], { cwd: ROOT }).map((file) => file.replaceAll('\\', '/')).flatMap((file) =>
    Object.keys(readJson(file)).filter((text) => !(file === SHARED ? everywhere : used[file] ?? new Set()).has(text)).map((text) => [file, text])));
}

/** Vite: traduce mientras compila. Solo se usa en la versión inglesa. */
export const englishPlugin = () => ({
  name: 'replayzy:english',
  enforce: 'pre',
  transform(code, id) {
    const file = relative(ROOT, id).replaceAll('\\', '/');
    if (!/^src\/(?!i18n\/).*\.tsx?$/.test(file) || file.includes('.test.')) return null;
    const own = dictionaryOf(file);
    for (const table of new Set([SHARED, own])) if (existsSync(join(ROOT, table))) this.addWatchFile(join(ROOT, table));
    return { code: translate(file, code), map: null };
  },
});
