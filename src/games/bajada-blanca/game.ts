import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'bajada-blanca',
  slug: 'bajada-blanca',
  title: 'Bajada Blanca',
  tagline: 'Salta, haz piruetas y corre más que el alud.',
  description:
    'Esquí en 3D ladera abajo: encadena puertas, vuela en las rampas y clava las piruetas con el alud pisándote los talones. Cruza el valle, el pueblo, el glaciar y la noche de auroras con ocho esquiadores.',
  category: 'carreras',
  tags: ['esquí', '3d', 'nieve', 'piruetas', 'sin fin'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#a83424',
  world: { paper: '#101820', ink: '#e4ecee', primary: '#c8402c', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Arrastra el dedo para girar.',
    'Toca para saltar. En el aire, otra vez: pirueta.',
    'Cada golpe acerca el alud.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Girar' }, { input: 'Espacio', action: 'Saltar y hacer piruetas' }],
    touch: [{ input: 'Arrastra', action: 'Girar' }, { input: 'Toca', action: 'Saltar y hacer piruetas' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[100, 'Pista verde'], [350, 'Pista roja'], [1000, 'Pista negra']],
    party: 'Oro en el podio', daily: 'Forfait de temporada',
  },
});
