import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cruza-pato',
  slug: 'cruza-pato',
  title: 'Cruza, Pato',
  tagline: 'Mira a los dos lados. Y al tren. Y al río.',
  description:
    'Cruza calles, vías y ríos en 3D sin que te pille el tráfico ni la gaviota. Atraviesa la ciudad, la granja, la nieve y la playa, usa cascos, alas y semáforos, y junta galletas para llevarte a diez animales.',
  category: 'arcade',
  tags: ['cruzar', '3d', 'tráfico', 'animales', 'sin fin'],
  publishedAt: '2026-12-26',
  popularity: 97,
  accent: '#17181a',
  world: { paper: '#ffcd00', ink: '#17181a', primary: '#17181a', onPrimary: '#ffcd00' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca para dar un paso adelante.',
    'Desliza para ir a los lados o atrás.',
    'En el río, solo sobre troncos y nenúfares.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Un paso' }, { input: 'Clic o Espacio', action: 'Adelante' }],
    touch: [{ input: 'Toca', action: 'Adelante' }, { input: 'Desliza', action: 'A los lados o atrás' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[25, 'Paso de cebra'], [70, 'Pato viajero'], [150, 'Pato inmortal']],
    party: 'El primero en cruzar', daily: 'Paseo diario',
  },
});
