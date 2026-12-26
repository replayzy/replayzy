import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Render define RENDER_EXTERNAL_URL durante el build; con dominio propio, define SITE_URL.
const siteUrl = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'https://replayzy-itex.onrender.com').replace(/\/+$/, '');

export default defineConfig({
  plugins: [react()],
  define: { __SITE_URL__: JSON.stringify(siteUrl) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { assetsInlineLimit: 0 },
  // En local, la API se arranca aparte con `npm run dev:api`.
  server: { proxy: { '/api': 'http://localhost:8787' } },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'server/**/*.test.ts'], testTimeout: 60_000 },
});
