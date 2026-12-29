import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'canoa-brava',
  slug: 'canoa-brava',
  title: 'Canoa Brava',
  tagline: 'El río no espera a nadie.',
  description:
    'Baja un río en 3D que no para de retorcerse. Esquiva rocas, troncos, remolinos y cocodrilos, encadena puertas, pesca truchas y salta cascadas del valle al glaciar. Con turbos, flotadores y ocho remeros.',
  category: 'carreras',
  tags: ['río', 'esquivar', 'canoa', 'sin fin', '3d'],
  publishedAt: '2026-12-26',
  popularity: 90,
  accent: '#4c6c54',
  world: { paper: '#141a18', ink: '#ece8dc', primary: '#d8943c', onPrimary: '#141a18' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'El río te lleva solo: tú diriges.',
    'Esquiva rocas, troncos y remolinos.',
    'Pesca truchas al vuelo: tres puntos cada una.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Remar a los lados' }, { input: 'Ratón pulsado', action: 'Ir hacia el cursor' }],
    touch: [{ input: 'Mantén y mueve el dedo', action: 'Dirigir la canoa' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[200, 'Remero de domingo'], [700, 'Lobo de río'], [2000, 'Señor de los rápidos']],
    party: 'Remo de honor', daily: 'Río de cada día',
  },
});
