import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'liana',
  slug: 'liana',
  title: 'Liana',
  tagline: 'Una perezosa con muchísima prisa.',
  description:
    'Agárrate, balancéate y suelta en el punto justo para volar hasta la siguiente liana. Cuanto mejor llevas el ritmo, más lejos llegas sin tocar el río.',
  category: 'fisica',
  tags: ['balanceo', 'selva', 'un botón', 'ritmo', 'distancia'],
  publishedAt: '2026-12-26',
  popularity: 83,
  featured: false,
  accent: '#f7c46c',
  world: { paper: '#123f38', ink: '#fbe9bf', primary: '#f7c46c', onPrimary: '#0c2a27' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mantén para agarrarte a la liana.',
    'Suelta cuando subas hacia delante.',
    'Vuelve a mantener para coger la siguiente.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic (mantener)', action: 'Agarrarse' }, { input: 'Soltar', action: 'Saltar' }],
    touch: [{ input: 'Mantén', action: 'Agarrarse' }, { input: 'Suelta', action: 'Saltar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'lianas-escasas', name: 'Lianas escasas', hint: 'Cada salto, al límite.' },
    { id: 'macedonia', name: 'Macedonia', hint: 'Un minuto y solo cuenta la fruta.', limit: 60 },
  ],
  awards: {
    score: [[50, 'Perezosa despierta'], [150, 'Reina de la selva'], [400, 'Sin tocar el agua']],
    party: 'Mono de feria', daily: 'Siesta aplazada',
  },
});
