import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'tesela',
  slug: 'tesela',
  title: 'Tesela',
  tagline: 'Los números esconden un mosaico romano.',
  description:
    'Mosaicos romanos en 3D. Cada número cuenta teselas seguidas en su fila o su columna: crúzalos, coloca las piedrecitas con Lina la lagartija y descubre el dibujo. Treinta y seis mosaicos por toda una villa, los últimos con números de colores, y ninguno necesita adivinar.',
  category: 'puzzles',
  tags: ['nonograma', 'lógica', 'mosaico', 'roma', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#a5482a',
  world: { paper: '#e9dcc3', ink: '#4b2e1e', primary: '#a5482a', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'El número dice cuántas teselas van seguidas.',
    'Dos números: dos grupos con un hueco en medio.',
    'Marca con una equis lo que seguro que está vacío.',
  ],
  controls: {
    desktop: [{ input: 'Clic o arrastrar', action: 'Colocar teselas' }, { input: 'X', action: 'Cambiar de color o a la equis' }],
    touch: [{ input: 'Toca o arrastra', action: 'Colocar teselas' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primer mosaico'], [45, 'Artesano romano'], [95, 'Villa completa']],
    party: 'Ave, César', daily: 'Tesela diaria',
  },
});
