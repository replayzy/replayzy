import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'patio-de-vecinos',
  slug: 'patio-de-vecinos',
  title: 'Patio de Vecinos',
  tagline: 'Apaga todas las luces. Los vecinos no ayudan.',
  description:
    'Es tardísimo y el patio sigue encendido. Cada vez que llamas a una ventana cambian su luz y las de al lado, así que habrá que pensar bien a quién se molesta.',
  category: 'puzzles',
  tags: ['luces', 'lógica', 'niveles', 'vecinos', 'noche'],
  publishedAt: '2026-12-26',
  popularity: 66,
  featured: false,
  accent: '#ffd76a',
  world: { paper: '#1e2348', ink: '#f6efe0', primary: '#ffd76a', onPrimary: '#141733' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca una ventana.',
    'Cambian ella y las de al lado.',
    'Déjalas todas apagadas.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Llamar a una ventana' }, { input: 'Flechas y Espacio', action: 'Elegir y llamar' }],
    touch: [{ input: 'Toca una ventana', action: 'Llamar' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Buenas noches'], [22, 'Presidente de escalera'], [36, 'Silencio total']],
    party: 'Junta ganada', daily: 'Ronda del portero',
  },
});
