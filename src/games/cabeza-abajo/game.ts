import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cabeza-abajo',
  slug: 'cabeza-abajo',
  title: 'Cabeza Abajo',
  tagline: 'Un murciélago que corre, porque volar le da vértigo.',
  description:
    'La mansión está al revés, o a lo mejor eres tú. Cada toque cambia el suelo por el techo: esquiva relojes, lámparas y agujeros, y llena la bolsa de caramelos.',
  category: 'plataformas',
  tags: ['gravedad', 'un botón', 'murciélago', 'distancia', 'misterio'],
  publishedAt: '2026-12-26',
  popularity: 78,
  featured: false,
  accent: '#b6e34a',
  world: { paper: '#160c22', ink: '#f3e6c8', primary: '#b6e34a', onPrimary: '#160c22' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca para cambiar el suelo por el techo.',
    'Cruza antes de llegar al obstáculo.',
    'Los caramelos están en el lado seguro.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Dar la vuelta' }],
    touch: [{ input: 'Toca', action: 'Dar la vuelta' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'golosinas', name: 'Truco o trato', hint: 'Un minuto: solo cuentan las golosinas.', limit: 60 },
    { id: 'funambulo', name: 'A una vida', hint: 'Sin red y con trampas alternas.' },
  ],
  awards: {
    score: [[60, 'Primeras volteretas'], [200, 'Dueño de la mansión'], [500, 'Conde del techo']],
    party: 'Terror de la fiesta', daily: 'Tres noches en vela',
  },
});
