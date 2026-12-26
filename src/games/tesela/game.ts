import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'tesela',
  slug: 'tesela',
  title: 'Tesela',
  tagline: 'Los números esconden un mosaico romano.',
  description:
    'Cada número cuenta teselas seguidas en su fila o su columna. Crúzalos, coloca las piezas y descubre qué dibujó el artesano hace dos mil años. Ningún mosaico necesita adivinar.',
  category: 'puzzles',
  tags: ['nonograma', 'lógica', 'mosaico', 'roma', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 68,
  featured: false,
  accent: '#a5482a',
  world: { paper: '#e9dcc3', ink: '#4b2e1e', primary: '#a5482a', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'El número dice cuántas teselas van seguidas.',
    'Dos números: dos grupos con un hueco en medio.',
    'Marca con una equis lo que seguro que está vacío.',
  ],
  controls: {
    desktop: [{ input: 'Clic o arrastrar', action: 'Colocar teselas' }, { input: 'Espacio', action: 'Cambiar a la equis' }],
    touch: [{ input: 'Toca o arrastra', action: 'Colocar teselas' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primer mosaico'], [22, 'Artesano romano'], [36, 'Villa completa']],
    party: 'Ave, César', daily: 'Tesela diaria',
  },
});
