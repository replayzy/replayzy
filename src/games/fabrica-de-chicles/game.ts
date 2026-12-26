import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'fabrica-de-chicles',
  slug: 'fabrica-de-chicles',
  title: 'Fábrica de Chicles',
  tagline: 'Seis sabores y una máquina a punto de reventar.',
  description:
    'Apunta, rebota en el cristal y junta tres chicles iguales. Busca el que sujeta a los demás: si se queda sin apoyo, cae medio techo y vale el doble.',
  category: 'arcade',
  tags: ['burbujas', 'colores', 'puntería', 'rebotes', 'puntuación'],
  publishedAt: '2026-12-26',
  popularity: 89,
  featured: true,
  accent: '#c9132c',
  world: { paper: '#ffd3e2', ink: '#3b1431', primary: '#c9132c', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Apunta y suelta para disparar.',
    'Tres o más iguales explotan.',
    'A los cinco fallos baja una fila.',
  ],
  controls: {
    desktop: [{ input: 'Ratón y clic', action: 'Apuntar y disparar' }, { input: '← → y Espacio', action: 'Apuntar y disparar' }, { input: '↓', action: 'Cambiar de chicle' }],
    touch: [{ input: 'Arrastra y suelta', action: 'Apuntar y disparar' }, { input: 'Toca el pequeño', action: 'Cambiar de chicle' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'prensa', name: 'La prensa', hint: 'Baja una fila cada pocos segundos, aciertes o no.' },
    { id: 'seis-sabores', name: 'Seis sabores', hint: 'Todos los colores desde el principio.' },
  ],
  awards: {
    score: [[800, 'Turno de prueba'], [3000, 'Encargado'], [8000, 'Magnate del chicle']],
    party: 'Globo más grande', daily: 'Ficha al día',
  },
});
