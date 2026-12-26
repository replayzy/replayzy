import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'la-gran-pesca',
  slug: 'la-gran-pesca',
  title: 'La Gran Pesca',
  tagline: 'Tres lances, un anzuelo y todo el océano.',
  description:
    'Baja el anzuelo esquivando peces hasta donde te atrevas. En cuanto toques uno, recoge el sedal y atrapa todo lo que puedas a la subida. Lo raro vive muy abajo.',
  category: 'arcade',
  tags: ['pesca', 'mar', 'esquivar', 'puntuación', 'barco'],
  publishedAt: '2026-12-26',
  popularity: 80,
  featured: false,
  accent: '#b02e20',
  world: { paper: '#f1e3c2', ink: '#17303c', primary: '#b02e20', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Al bajar, esquiva todos los peces.',
    'Al tocar uno empieza la subida.',
    'Subiendo, engancha todos los que puedas.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o ← →', action: 'Mover el anzuelo' }, { input: 'Clic o Espacio', action: 'Lanzar' }],
    touch: [{ input: 'Arrastra', action: 'Mover el anzuelo' }],
  },
  score: { label: 'Botín', order: 'desc', format: 'points' },
  variants: [
    { id: 'un-lance', name: 'Un solo lance', hint: 'Todo a una: la pesca vale el triple.' },
    { id: 'aguas-bravas', name: 'Aguas bravas', hint: 'Los peces van como locos y valen el doble.' },
  ],
  awards: {
    score: [[150, 'Buena mano'], [500, 'Lobo de mar'], [1200, 'El viejo y el mar']],
    party: 'La captura del día', daily: 'A pescar cada mañana',
  },
});
