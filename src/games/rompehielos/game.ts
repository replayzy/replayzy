import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'rompehielos',
  slug: 'rompehielos',
  title: 'Rompehielos',
  tagline: 'Un barco pequeño contra un océano congelado.',
  description:
    'Dieciséis mares helados en 3D que abrir a bolazos. Rompe el hielo por capas, haz estallar los cubos rojos, esquiva las bolas de nieve y despierta (con cuidado) al Yeti. Con cañones, redes, bolas de fuego y ocho barcos.',
  category: 'arcade',
  tags: ['bloques', 'rebotes', 'hielo', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#ffc72c',
  world: { paper: '#0c2d4f', ink: '#eafaff', primary: '#ffc72c', onPrimary: '#0c2d4f' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mueve el barco para devolver la bola.',
    'Pega con la punta para dar más ángulo.',
    'Los peces congelados sueltan mejoras.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o ← →', action: 'Mover el barco' }, { input: 'Clic o Espacio', action: 'Lanzar' }],
    touch: [{ input: 'Arrastra', action: 'Mover el barco' }, { input: 'Suelta', action: 'Lanzar' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primera grieta'], [14, 'Capitán polar'], [40, 'Paso del Noroeste']],
    party: 'Oso con medalla', daily: 'Parte del tiempo',
  },
});
