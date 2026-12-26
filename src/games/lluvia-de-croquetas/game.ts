import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'lluvia-de-croquetas',
  slug: 'lluvia-de-croquetas',
  title: 'Lluvia de Croquetas',
  tagline: 'La abuela ha hecho para cuarenta. Sois dos.',
  description:
    'Desde el balcón no paran de caer croquetas recién fritas. Corre con la fuente, encadena bocados y esquiva zapatillas y cactus. A la de oro, ni caso no: ¡a por ella!',
  category: 'arcade',
  tags: ['atrapar', 'tebeo', 'comida', 'reflejos', 'humor'],
  publishedAt: '2026-12-26',
  popularity: 84,
  featured: false,
  accent: '#c81a1c',
  world: { paper: '#ffd21f', ink: '#141414', primary: '#c81a1c', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Muévete para atrapar las croquetas.',
    'Diez seguidas multiplican los puntos.',
    'Esquiva zapatillas y cactus.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o ← →', action: 'Moverse' }],
    touch: [{ input: 'Arrastra', action: 'Moverse' }],
  },
  score: { label: 'Croquetas', order: 'desc', format: 'points' },
  variants: [
    { id: 'dia-de-fiesta', name: 'Día de fiesta', hint: 'Croquetas de oro a montones y mucha prisa.' },
    { id: 'abuela-enfadada', name: 'La abuela se enfada', hint: 'Zapatos y cactus por todas partes.' },
  ],
  awards: {
    score: [[30, 'Buen comer'], [100, 'Nieto favorito'], [300, 'Aquí no se tira nada']],
    party: 'La última croqueta', daily: 'Domingo en casa',
  },
});
