import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gotera',
  slug: 'gotera',
  title: 'Gotera',
  tagline: 'Gira los tubos y que no se escape ni una gota.',
  description:
    'Fontanería en 3D. Gira los tubos para que el pato tenga su agua fría y el oso su baño caliente, sin mezclarlas ni derramar una gota. Treinta planos por el baño, la cocina, el jardín, el barco y el balneario, con tubos oxidados, engranajes que giran a la vez y una gota fontanera.',
  category: 'puzzles',
  tags: ['tuberías', 'girar', 'lógica', 'tranquilo', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#ffd84a',
  world: { paper: '#1b4f9c', ink: '#e8f1ff', primary: '#ffd84a', onPrimary: '#16305c' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un tubo para girarlo.',
    'Base azul, agua fría. Base roja, agua caliente.',
    'Tiene que llegar a todos sin mezclarse.',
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
