import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'carrito-loco',
  slug: 'carrito-loco',
  title: 'Carrito Loco',
  tagline: 'La lista de la compra, a toda velocidad.',
  description:
    'Has cogido el único carrito sin frenos del supermercado. Cambia de pasillo, llena la lista y esquiva cajas, charcos y pirámides de latas. Cada lista completa vale más que la anterior.',
  category: 'carreras',
  tags: ['tres carriles', 'supermercado', 'esquivar', 'sin fin', 'deslizar'],
  publishedAt: '2026-12-26',
  popularity: 85,
  featured: false,
  accent: '#e4002b',
  world: { paper: '#ffe100', ink: '#201a3d', primary: '#e4002b', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza para cambiar de pasillo.',
    'Coge solo lo que sale en la lista.',
    'Cajas, charcos y latas quitan paciencia.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Cambiar de pasillo' }],
    touch: [{ input: 'Desliza o toca un lado', action: 'Cambiar de pasillo' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'compra-del-mes', name: 'Compra del mes', hint: 'Listas de seis productos que se pagan al triple.' },
    { id: 'rebajas', name: 'Primer día de rebajas', hint: 'Pasillos llenos y puntos dobles.' },
  ],
  awards: {
    score: [[100, 'Lista hecha'], [400, 'Cliente del mes'], [1000, 'Rey del pasillo tres']],
    party: 'Primero en la caja', daily: 'Compra diaria',
  },
});
