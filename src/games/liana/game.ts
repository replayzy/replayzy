import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'liana',
  slug: 'liana',
  title: 'Liana',
  tagline: 'Una perezosa con muchísima prisa.',
  description:
    'Balancéate en 3D de liana en liana y suelta en el punto justo para volar sobre el río. Cruza la selva, las ruinas, las cascadas y la noche, sal disparado de barriles, rebota en hipopótamos y junta mangos para ocho trepadores.',
  category: 'fisica',
  tags: ['balanceo', 'selva', 'un botón', '3d', 'distancia'],
  publishedAt: '2026-12-26',
  popularity: 93,
  accent: '#f7c46c',
  world: { paper: '#123f38', ink: '#fbe9bf', primary: '#f7c46c', onPrimary: '#0c2a27' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mantén para agarrarte a la liana.',
    'Suelta cuando subas hacia delante.',
    'Vuelve a mantener para coger la siguiente.',
    'En un barril, toca para salir disparado.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic (mantener)', action: 'Agarrarse' }, { input: 'Soltar', action: 'Saltar' }],
    touch: [{ input: 'Mantén', action: 'Agarrarse' }, { input: 'Suelta', action: 'Saltar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[80, 'Perezosa despierta'], [300, 'Reina de la selva'], [800, 'Sin tocar el agua']],
    party: 'Mono de feria', daily: 'Siesta aplazada',
  },
});
