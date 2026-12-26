import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gotera',
  slug: 'gotera',
  title: 'Gotera',
  tagline: 'Gira los tubos y que no se escape ni una gota.',
  description:
    'Los planos están bien, pero alguien ha montado las tuberías al revés. Gira cada tramo para que el agua salga de la llave y llegue a todos los grifos de la casa.',
  category: 'puzzles',
  tags: ['tuberías', 'girar', 'lógica', 'tranquilo', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 78,
  featured: false,
  accent: '#ffd84a',
  world: { paper: '#1b4f9c', ink: '#e8f1ff', primary: '#ffd84a', onPrimary: '#16305c' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un tubo para girarlo.',
    'El agua sale de la llave roja.',
    'Tiene que llegar a todos los grifos.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Girar un tubo' }, { input: 'Flechas y Espacio', action: 'Elegir y girar' }],
    touch: [{ input: 'Toca un tubo', action: 'Girarlo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Llave de paso'], [22, 'Fontanera de guardia'], [36, 'Ni una gota']],
    party: 'Agua va', daily: 'Revisión diaria',
  },
});
