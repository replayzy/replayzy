import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'tren-de-la-tarde',
  slug: 'tren-de-la-tarde',
  title: 'Tren de la Tarde',
  tagline: 'Con cada pasajero, un vagón más.',
  description:
    'Un expreso que no para de crecer recorre los campos recogiendo viajeros. Coge la saca del correo antes de que se vaya y no te cruces con tu propia cola.',
  category: 'arcade',
  tags: ['trenes', 'clásico', 'crecer', 'reflejos', 'puntuación'],
  publishedAt: '2026-12-26',
  popularity: 81,
  featured: false,
  accent: '#e5a93b',
  world: { paper: '#13233a', ink: '#f6e7c6', primary: '#e5a93b', onPrimary: '#13233a' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Gira hacia los pasajeros para recogerlos.',
    'Cada uno añade un vagón al tren.',
    'No te salgas ni choques con tu cola.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Girar' }],
    touch: [{ input: 'Desliza', action: 'Girar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'mercancias', name: 'Tren de mercancías', hint: 'Tres vagones por parada y el doble de puntos.' },
    { id: 'expreso', name: 'Expreso de lujo', hint: 'Un pasajero dorado en cada parada.' },
  ],
  awards: {
    score: [[100, 'Jefe de vagón'], [300, 'Puntualidad inglesa'], [700, 'Gran expreso']],
    party: 'Vía libre', daily: 'Abono de tres días',
  },
});
