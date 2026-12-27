import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'lluvia-de-croquetas',
  slug: 'lluvia-de-croquetas',
  title: 'Lluvia de Croquetas',
  tagline: 'La abuela ha hecho para cuarenta. Sois dos.',
  description:
    'La abuela no para de freír y desde el balcón llueven croquetas. Corre con la fuente, haz una pila bien alta y sírvela en la mesa antes de que un cactus o una zapatilla la tire. Del patio de vecinos a la verbena, la playa y Nochebuena, todo en 3D.',
  category: 'arcade',
  tags: ['atrapar', 'tebeo', 'comida', 'reflejos', '3d'],
  publishedAt: '2026-12-26',
  popularity: 93,
  accent: '#c81a1c',
  world: { paper: '#ffd21f', ink: '#141414', primary: '#c81a1c', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Muévete para atrapar las croquetas.',
    'Lleva la pila a una mesa: cuanto más alta, más vale.',
    'Esquiva zapatillas, cactus y ollas: tiran la pila.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o ← →', action: 'Moverse' }],
    touch: [{ input: 'Arrastra', action: 'Moverse' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[60, 'Buen comer'], [300, 'Nieto favorito'], [900, 'Aquí no se tira nada']],
    party: 'La última croqueta', daily: 'Domingo en casa',
  },
});
