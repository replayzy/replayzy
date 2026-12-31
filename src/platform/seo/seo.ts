import { CATEGORIES } from '../registry/categories';
import { activeCategories, games, getGameBySlug } from '../registry/registry';
import { BASE, LANG, LOCALE, localPath } from '@/i18n/lang';
import type { Lang } from '@/i18n/lang';

/** Página -> metadatos. Lo usan tanto el prerender (HTML) como el navegador al navegar. */
export interface SeoData {
  path: string;
  title: string;
  description: string;
  image: string;
  index: boolean;
  type: 'website' | 'article';
  jsonLd?: object;
  /** Carpeta con los iconos y el manifiesto. Cada juego tiene la suya y se instala aparte. */
  app: string;
  themeColor: string;
}

export const SITE_URL = __SITE_URL__;
const BRAND = 'Replayzy';
const DEFAULT_IMAGE = '/og/replayzy.jpg';

export const cleanPath = (pathname: string) => pathname.replace(/\/+$/, '') || '/';
const file = (path: string) => `${SITE_URL}${path}`;
/** Dirección completa de una página en este idioma, o en el que se pida. */
export const absolute = (path: string, lang: Lang = LANG) => file(localPath(path, lang));

/** Recorta en un espacio para no partir palabras en los resultados de Google. */
const clip = (text: string, max = 158) =>
  text.length <= max ? text : `${text.slice(0, text.lastIndexOf(' ', max - 1)).replace(/[,.;:]$/, '')}…`;

const page = (path: string, title: string, description: string, extra: Partial<SeoData> = {}): SeoData => ({
  path,
  title,
  description: clip(description),
  image: DEFAULT_IMAGE,
  index: true,
  type: 'website',
  app: '',
  themeColor: '#17182c',
  ...extra,
});

export function seoForPath(pathname: string): SeoData {
  const path = cleanPath(pathname);
  const [, section, slug, ...rest] = path.split('/');

  if (path === '/') {
    return page('/', `${BRAND} — Juegos gratis online para jugar al instante`,
      'Minijuegos originales y gratis para jugar en el navegador, en móvil u ordenador. Sin descargas ni registros: juega, bate tu récord y reta a tus amigos.', {
        jsonLd: {
          '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, url: absolute('/'), inLanguage: LANG,
          potentialAction: { '@type': 'SearchAction', target: `${absolute('/games')}?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
        },
      });
  }
  if (path === '/games') {
    return page(path, `Todos los juegos gratis | ${BRAND}`,
      `Explora los ${games.length} juegos de Replayzy: reflejos, puzzles, carreras, estrategia y más. Filtra por categoría y empieza a jugar gratis en segundos.`);
  }
  if (section === 'games' && slug && rest.length === 0) {
    const game = getGameBySlug(slug);
    if (game) {
      const category = CATEGORIES[game.category].name;
      return page(path, `${game.title} — Juega gratis, solo o con amigos | ${BRAND}`, `${game.tagline} ${game.description}`, {
        image: `/og/${game.slug}.jpg`,
        type: 'article',
        app: `/apps/${game.slug}`,
        themeColor: game.world.paper,
        jsonLd: {
          '@context': 'https://schema.org', '@type': 'VideoGame', name: game.title, description: game.description,
          url: absolute(path), image: file(`/og/${game.slug}.jpg`), genre: category, inLanguage: LANG,
          datePublished: game.publishedAt, applicationCategory: 'Game', operatingSystem: 'Navegador web',
          gamePlatform: ['Navegador web', ...(game.mobile.supported ? ['Móvil'] : [])], playMode: ['SinglePlayer', 'MultiPlayer'],
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          publisher: { '@type': 'Organization', name: BRAND, url: absolute('/') },
        },
      });
    }
  }
  if (section === 'categories' && slug && rest.length === 0) {
    const category = activeCategories().find((item) => item.id === slug);
    if (category) {
      return page(path, `Juegos de ${category.name.toLowerCase()} gratis | ${BRAND}`,
        `${category.blurb} Juega gratis a los juegos de ${category.name.toLowerCase()} de Replayzy en móvil y ordenador, sin descargas.`);
    }
  }
  if (path === '/friends') {
    return page(path, `Replayzy Friends — Juega y compite con amigos | ${BRAND}`,
      'Reta a tus amigos con un enlace: elige un juego, comparte tu marca y descubre quién aguanta el pique. Gratis y sin registro.');
  }
  if (path === '/favorites') return page(path, `Tus favoritos | ${BRAND}`, 'Los juegos que has guardado en Replayzy.', { index: false });
  if (path === '/profile') return page(path, `Tu perfil | ${BRAND}`, 'Tu nombre, tu avatar y tus récords en Replayzy.', { index: false });
  if (path === '/privacy') return page(path, `Privacidad | ${BRAND}`, 'Qué datos guarda Replayzy, para qué y cómo borrarlos.');
  if (path === '/about') return page(path, `Quiénes somos | ${BRAND}`, 'Qué es Replayzy, cómo hacemos los juegos y cómo se mantiene gratis.');
  if (path === '/contact') return page(path, `Contacto | ${BRAND}`, 'Escribe a Replayzy para avisar de un fallo, proponer un juego o preguntar por tus datos.');
  if (path === '/terms') return page(path, `Condiciones de uso | ${BRAND}`, 'Las normas para jugar en Replayzy, tener una cuenta y compartir partidas.');
  return page(path, `Página no encontrada | ${BRAND}`, 'Esta página no existe en Replayzy.', { index: false });
}

type Tag = { tag: 'meta' | 'link'; attrs: Record<string, string> };

function tagsFor(seo: SeoData): Tag[] {
  const meta = (key: 'name' | 'property', name: string, content: string): Tag => ({ tag: 'meta', attrs: { [key]: name, content } });
  const link = (rel: string, href: string, extra: Record<string, string> = {}): Tag => ({ tag: 'link', attrs: { rel, href, ...extra } });
  return [
    meta('name', 'theme-color', seo.themeColor),
    seo.app ? link('icon', `${seo.app}/icon-192.png`, { type: 'image/png' }) : link('icon', '/favicon.svg', { type: 'image/svg+xml' }),
    link('apple-touch-icon', `${seo.app}/icon-180.png`),
    link('manifest', `${BASE}${seo.app}/manifest.webmanifest`),
    meta('name', 'description', seo.description),
    meta('name', 'robots', seo.index ? 'index,follow,max-image-preview:large' : 'noindex,follow'),
    link('canonical', absolute(seo.path)),
    ...(seo.index ? [
      link('alternate', absolute(seo.path, 'en'), { hreflang: 'en' }),
      link('alternate', absolute(seo.path, 'es'), { hreflang: 'es' }),
      link('alternate', absolute(seo.path, 'en'), { hreflang: 'x-default' }),
    ] : []),
    meta('property', 'og:site_name', BRAND),
    meta('property', 'og:locale', LOCALE.replace('-', '_')),
    meta('property', 'og:type', seo.type),
    meta('property', 'og:title', seo.title),
    meta('property', 'og:description', seo.description),
    meta('property', 'og:url', absolute(seo.path)),
    meta('property', 'og:image', file(seo.image)),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('name', 'twitter:card', 'summary_large_image'),
  ];
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const jsonLdText = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

export function renderHead(seo: SeoData): string {
  const tags = tagsFor(seo).map(({ tag, attrs }) => {
    const text = Object.entries(attrs).map(([key, value]) => `${key}="${escapeHtml(value)}"`).join(' ');
    return `<${tag} ${text} data-seo>`;
  });
  if (seo.jsonLd) tags.push(`<script type="application/ld+json" data-seo>${jsonLdText(seo.jsonLd)}</script>`);
  return [`<title>${escapeHtml(seo.title)}</title>`, ...tags].join('\n    ');
}

/** Actualiza el <head> al cambiar de página sin recargar. */
export function applyHead(seo: SeoData) {
  document.title = seo.title;
  document.head.querySelectorAll('[data-seo]').forEach((node) => node.remove());
  for (const { tag, attrs } of tagsFor(seo)) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    node.setAttribute('data-seo', '');
    document.head.append(node);
  }
  if (seo.jsonLd) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = jsonLdText(seo.jsonLd);
    script.setAttribute('data-seo', '');
    document.head.append(script);
  }
}

/** Páginas que se escriben como HTML estático. `sitemap: false` = se genera pero no se anuncia. */
export function staticRoutes() {
  const newest = games[0]?.publishedAt;
  return [
    { path: '/', lastmod: newest, sitemap: true },
    { path: '/games', lastmod: newest, sitemap: true },
    { path: '/friends', lastmod: undefined, sitemap: true },
    ...activeCategories().map(({ id }) => ({ path: `/categories/${id}`, lastmod: undefined, sitemap: true })),
    ...games.map((game) => ({ path: `/games/${game.slug}`, lastmod: game.publishedAt, sitemap: true })),
    ...['/about', '/contact', '/terms', '/privacy'].map((path) => ({ path, lastmod: undefined, sitemap: true })),
    { path: '/favorites', lastmod: undefined, sitemap: false },
    { path: '/profile', lastmod: undefined, sitemap: false },
  ];
}
