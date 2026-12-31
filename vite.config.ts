import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { englishPlugin } from './scripts/i18n.mjs';

// Render y Cloudflare dan su dirección durante el build; con dominio propio, define SITE_URL.
// La de Cloudflare es la de cada despliegue (https://a1b2c3.proyecto.pages.dev): se le quita el prefijo.
const pagesUrl = process.env.CF_PAGES_URL?.replace(/^https:\/\/[^.]+\.(?=[^.]+\.pages\.dev)/, 'https://');
const siteUrl = (process.env.SITE_URL || pagesUrl || process.env.RENDER_EXTERNAL_URL || 'https://replayzy.pages.dev').replace(/\/+$/, '');

// La web se compila dos veces: en inglés y, con `--mode es`, en español. Los tests usan los textos sin traducir.
export default defineConfig(({ mode, command }) => {
  // `--mode es` no lee `.env.production`: sin esto, la web en español saldría sin cuentas ni correo de contacto.
  if (mode === 'es' && command === 'build') Object.assign(process.env, loadEnv('production', import.meta.dirname, 'VITE_'));
  return {
    plugins: [mode !== 'es' && mode !== 'test' && englishPlugin(), react(), { name: 'replayzy:lang', transformIndexHtml: (html: string) => html.replace(/<html lang="\w+">/, `<html lang="${mode === 'es' ? 'es' : 'en'}">`) }],
    define: { __SITE_URL__: JSON.stringify(siteUrl), __LANG__: JSON.stringify(mode === 'es' ? 'es' : 'en') },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: { assetsInlineLimit: 0 },
    // En local, la API se arranca aparte con `npm run dev:api`.
    server: { proxy: { '/api': { target: 'http://localhost:8787', ws: true } } },
    test: { environment: 'node', include: ['src/**/*.test.ts', 'server/**/*.test.ts'], testTimeout: 60_000 },
  };
});
