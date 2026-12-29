import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'rompehielos',
  slug: 'rompehielos',
  title: 'Rompehielos',
  tagline: 'Un barco pequeño contra un océano congelado.',
  description:
    'Dieciséis mares helados en 3D por abrir. Rompe el hielo por capas, haz estallar los bidones rojos, esquiva los cañones de nieve y parte los dos grandes icebergs. Con cañones, redes, boyas incendiarias y ocho barcos.',
  category: 'arcade',
  tags: ['bloques', 'rebotes', 'hielo', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#a8502a',
  world: { paper: '#0e181d', ink: '#e4ecee', primary: '#e07a3c', onPrimary: '#0e181d' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mueve el barco para devolver la boya.',
    'Pega con la punta para dar más ángulo.',
    'Las cajas naranjas sueltan mejoras.',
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
