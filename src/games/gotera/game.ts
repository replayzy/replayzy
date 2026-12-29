import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gotera',
  slug: 'gotera',
  title: 'Gotera',
  tagline: 'Gira los tubos y que no se escape ni una gota.',
  description:
    'Fontanería en 3D. Gira los tubos de cristal para llevar el agua fría al vaso y la caliente a la bañera, sin mezclarlas ni derramar una gota. Treinta planos por el baño, la cocina, el jardín, el barco y el balneario, con tubos oxidados y engranajes que giran a la vez.',
  category: 'puzzles',
  tags: ['tuberías', 'girar', 'lógica', 'tranquilo', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#b8784c',
  world: { paper: '#12191c', ink: '#ece8e0', primary: '#d08c60', onPrimary: '#14100c' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un tubo para girarlo.',
    'Placa azul, agua fría. Placa roja, agua caliente.',
    'Tiene que llegar a todas las salidas sin mezclarse.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Girar un tubo' }, { input: 'Flechas y Espacio', action: 'Elegir y girar' }],
    touch: [{ input: 'Toca un tubo', action: 'Girarlo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Llave de paso'], [45, 'Fontanera de guardia'], [80, 'Ni una gota']],
    party: 'Agua va', daily: 'Revisión diaria',
  },
});
