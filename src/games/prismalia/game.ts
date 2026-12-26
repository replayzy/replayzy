import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'prismalia',
  slug: 'prismalia',
  title: 'Prismalia',
  tagline: 'Gira espejos, mezcla luz, enciende cristales.',
  description:
    'Un puzzle de luz con 36 niveles. Gira los espejos para llevar cada rayo a su cristal, mezcla rojo, verde y azul para crear colores nuevos y busca la solución con los giros justos.',
  category: 'puzzles',
  tags: ['luz', 'espejos', 'lógica', 'niveles', 'relajante'],
  publishedAt: '2026-12-21',
  popularity: 86,
  featured: true,
  accent: '#a06bff',
  world: { paper: '#1c0f33', ink: '#f6e7c4', primary: '#e2b659', onPrimary: '#1c0f33' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un espejo para girarlo y lleva la luz a los cristales.',
    'Los puntos de cada cristal son los colores que pide. Juntando rayos salen colores nuevos.',
    'Los espejos de rayitas parten la luz en dos.',
  ],
  controls: {
    desktop: [
      { input: 'Clic', action: 'Girar un espejo' },
      { input: 'Flechas y Espacio', action: 'Elegir y girar con el teclado' },
    ],
    touch: [{ input: 'Toca un espejo', action: 'Girarlo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'stars' },
  awards: {
    stars: [[6, 'Primer rayo'], [65, 'Maestro vidriero'], [108, 'Luz perfecta']],
    party: 'Foco principal', daily: 'Luz de cada día',
  },
});
