import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'carrito-loco',
  slug: 'carrito-loco',
  title: 'Carrito Loco',
  tagline: 'La lista de la compra, a toda velocidad.',
  description:
    'Has cogido el único carrito sin frenos del supermercado. Cambia de pasillo, salta charcos y cajas, esquiva a la abuela y llena la lista en 3D. De la frutería al jardín, con refrescos cohete, imanes, cupones y ocho clientes con prisa.',
  category: 'carreras',
  tags: ['tres carriles', 'supermercado', 'esquivar', 'sin fin', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#e4002b',
  world: { paper: '#ffe100', ink: '#201a3d', primary: '#e4002b', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza a los lados para cambiar de pasillo y hacia arriba para saltar.',
    'Coge solo lo que sale en la lista.',
    'Cajas, charcos y latas quitan paciencia.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Cambiar de pasillo' }, { input: '↑ o Espacio', action: 'Saltar' }],
    touch: [{ input: 'Desliza o toca un lado', action: 'Cambiar de pasillo' }, { input: 'Desliza arriba', action: 'Saltar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[150, 'Lista hecha'], [700, 'Cliente del mes'], [2000, 'Rey del pasillo tres']],
    party: 'Primero en la caja', daily: 'Compra diaria',
  },
});
