import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'fabrica-de-chicles',
  slug: 'fabrica-de-chicles',
  title: 'Fábrica de Chicles',
  tagline: 'Seis sabores y una máquina a punto de reventar.',
  description:
    'Unos osos de gominola se han quedado atrapados en la máquina. Apunta, rebota en el cristal, junta tres chicles iguales y busca el que sujeta a los demás para soltar una avalancha. Pedidos cada vez más enrevesados, bombas de regaliz y azúcar cande.',
  category: 'arcade',
  tags: ['burbujas', 'colores', 'puntería', 'rebotes', '3d'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#8c1418',
  world: { paper: '#1c1210', ink: '#f2e8d4', primary: '#dcaa4c', onPrimary: '#1c1210' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Apunta y suelta para disparar.',
    'Tres o más iguales explotan.',
    'Libera a todos los osos para completar el pedido.',
  ],
  controls: {
    desktop: [{ input: 'Ratón y clic', action: 'Apuntar y disparar' }, { input: '← → y Espacio', action: 'Apuntar y disparar' }, { input: '↓', action: 'Cambiar de chicle' }],
    touch: [{ input: 'Arrastra y suelta', action: 'Apuntar y disparar' }, { input: 'Toca el pequeño', action: 'Cambiar de chicle' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[1200, 'Turno de prueba'], [5000, 'Encargado'], [14000, 'Magnate del chicle']],
    party: 'Globo más grande', daily: 'Ficha al día',
  },
});
