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
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Toca un espejo para girarlo y lleva la luz hasta los cristales.',
    'Los puntos de cada cristal indican los colores que necesita, ni uno más: rojo + verde = amarillo, rojo + azul = magenta, verde + azul = cian.',
    'Los espejos discontinuos dividen el rayo. Resuelve en el mínimo de giros para ganar tres estrellas.',
  ],
  controls: {
    desktop: [
      { input: 'Clic', action: 'Girar un espejo' },
      { input: 'Flechas y Espacio', action: 'Elegir y girar con el teclado' },
    ],
    touch: [{ input: 'Toca un espejo', action: 'Girarlo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'stars' },
});
