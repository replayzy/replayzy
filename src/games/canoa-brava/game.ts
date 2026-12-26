import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'canoa-brava',
  slug: 'canoa-brava',
  title: 'Canoa Brava',
  tagline: 'El río no espera a nadie.',
  description:
    'Baja los rápidos remando entre rocas, troncos y remolinos. El cauce se estrecha, la corriente aprieta y las truchas saltan justo por donde no conviene.',
  category: 'carreras',
  tags: ['río', 'esquivar', 'canoa', 'sin fin', 'naturaleza'],
  publishedAt: '2026-12-26',
  popularity: 75,
  accent: '#9c3320',
  world: { paper: '#ead9b5', ink: '#1d1a16', primary: '#9c3320', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'El río te lleva solo: tú diriges.',
    'Esquiva rocas, troncos y remolinos.',
    'Pesca truchas al vuelo: diez puntos cada una.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Remar a los lados' }, { input: 'Ratón pulsado', action: 'Ir hacia el cursor' }],
    touch: [{ input: 'Mantén y mueve el dedo', action: 'Dirigir la canoa' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[100, 'Remero de domingo'], [300, 'Lobo de río'], [700, 'Señor de los rápidos']],
    party: 'Remo de honor', daily: 'Río de cada día',
  },
});
