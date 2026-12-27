import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'buuu',
  slug: 'buuu',
  title: '¡Buuu!',
  tagline: 'Una película muda. El público, no tanto.',
  description:
    'El cine Ideal está encantado y te toca recoger todas las palomitas antes de la próxima sesión. Recorre en 3D el vestíbulo, el patio de butacas y el sótano, esquiva a cuatro fantasmas con manías, coge la linterna y dales un susto tú a ellos.',
  category: 'arcade',
  tags: ['laberinto', 'fantasmas', 'cine', 'clásico', '3d'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#e33b2e',
  world: { paper: '#0e0d0b', ink: '#e9e3d2', primary: '#e33b2e', onPrimary: '#0e0d0b' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Recoge todas las palomitas del pasillo.',
    'Con la linterna, tú asustas a los fantasmas.',
    'Los túneles de los lados se conectan.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Moverse' }],
    touch: [{ input: 'Desliza', action: 'Cambiar de dirección' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[250, 'Acomodador novato'], [900, 'Cazafantasmas'], [2500, 'Clásico del cine']],
    party: 'Óscar al mejor susto', daily: 'Abonado al cine',
  },
});
