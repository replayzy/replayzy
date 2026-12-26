/**
 * Solo en Cloudflare Pages: pasa `/api/*` al servidor de cuentas, como hace la
 * primera regla de `render.yaml` en Render. Así las cookies son de este dominio.
 */
const API = 'https://replayzy-api-itex.onrender.com';

export function onRequest({ request }) {
  const { pathname, search } = new URL(request.url);
  // `manual`: la entrada con Google responde con redirecciones que debe seguir el navegador.
  return fetch(new Request(API + pathname + search, request), { redirect: 'manual' });
}
