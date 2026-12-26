import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cruza-pato',
  slug: 'cruza-pato',
  title: 'Cruza, Pato',
  tagline: 'Mira a los dos lados. Y al tren. Y al río.',
  description:
    'Un pato con casco intenta llegar a ninguna parte cruzando calles, vías y ríos que no se acaban. Salta de tronco en tronco, recoge migas de pan y respeta las señales.',
  category: 'arcade',
  tags: ['cruzar', 'saltos', 'tráfico', 'animales', 'sin fin'],
  publishedAt: '2026-12-26',
  popularity: 92,
  featured: true,
  accent: '#17181a',
  world: { paper: '#ffcd00', ink: '#17181a', primary: '#17181a', onPrimary: '#ffcd00' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca para dar un paso adelante.',
    'Desliza para ir a los lados o atrás.',
    'En el río, solo sobre los troncos.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Un paso' }, { input: 'Clic o Espacio', action: 'Adelante' }],
    touch: [{ input: 'Toca', action: 'Adelante' }, { input: 'Desliza', action: 'A los lados o atrás' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'asfalto', name: 'Solo asfalto', hint: 'Carreteras y más carreteras.' },
    { id: 'rio', name: 'Río arriba', hint: 'Casi todo es agua: de tronco en tronco.' },
  ],
  awards: {
    score: [[25, 'Paso de cebra'], [70, 'Pato viajero'], [150, 'Pato inmortal']],
    party: 'El primero en cruzar', daily: 'Paseo diario',
  },
});
