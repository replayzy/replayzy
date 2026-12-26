import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'rompehielos',
  slug: 'rompehielos',
  title: 'Rompehielos',
  tagline: 'Un barco pequeño contra un océano congelado.',
  description:
    'Ocho mares helados que abrir a golpe de bola. Rompe el hielo por capas, haz estallar los cubos rojos y pesca mejoras para el barco sin perder la bola.',
  category: 'arcade',
  tags: ['bloques', 'rebotes', 'hielo', 'niveles', 'clásico'],
  publishedAt: '2026-12-26',
  popularity: 83,
  featured: false,
  accent: '#ffc72c',
  world: { paper: '#0c2d4f', ink: '#eafaff', primary: '#ffc72c', onPrimary: '#0c2d4f' },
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
    stars: [[6, 'Primera grieta'], [14, 'Capitán polar'], [24, 'Paso del Noroeste']],
    party: 'Oso con medalla', daily: 'Parte del tiempo',
  },
});
