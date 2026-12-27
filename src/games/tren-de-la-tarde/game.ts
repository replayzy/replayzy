import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'tren-de-la-tarde',
  slug: 'tren-de-la-tarde',
  title: 'Tren de la Tarde',
  tagline: 'Con cada pasajero, un vagón más.',
  description:
    'Un expreso que crece vagón a vagón por una maqueta en 3D. Recoge viajeros, no te cruces con tu cola y llega a la estación con el tren lleno. Trigales, costa, montaña nevada y la gran ciudad, con túneles, vacas en la vía y sacas de correo.',
  category: 'arcade',
  tags: ['trenes', 'clásico', 'crecer', 'reflejos', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#e5a93b',
  world: { paper: '#13233a', ink: '#f6e7c6', primary: '#e5a93b', onPrimary: '#13233a' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Gira hacia los pasajeros para recogerlos.',
    'Cada uno añade un vagón al tren.',
    'Con el tren lleno, llévalo a la estación.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Girar' }],
    touch: [{ input: 'Desliza', action: 'Girar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[150, 'Jefe de vagón'], [700, 'Puntualidad inglesa'], [1800, 'Gran expreso']],
    party: 'Vía libre', daily: 'Abono de tres días',
  },
});
