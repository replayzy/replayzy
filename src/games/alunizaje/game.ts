import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'alunizaje',
  slug: 'alunizaje',
  title: 'Alunizaje',
  tagline: 'Rescata a la tripulación y no gastes de más.',
  description:
    'Hay astronautas tirados por medio sistema solar y solo queda una nave. Frena con el motor, pósate como una pluma en cada plataforma, recógelos y vuelve a la base. Dieciséis rescates en 3D por la Luna, Marte, Europa y Titán, con viento, géiseres y lluvia de meteoritos.',
  category: 'fisica',
  tags: ['espacio', 'precisión', 'retro', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#5dff8f',
  world: { paper: '#04140a', ink: '#5dff8f', primary: '#5dff8f', onPrimary: '#04140a' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Enciende el motor para frenar la caída.',
    'Inclina la nave para moverte de lado.',
    'Pósate despacio, recoge a la tripulación y vuelve a la base.',
  ],
  controls: {
    desktop: [{ input: '↑', action: 'Motor' }, { input: '← →', action: 'Inclinar' }],
    touch: [{ input: 'Mantén', action: 'Motor; la nave se inclina hacia el dedo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primer paso'], [22, 'Piloto de pruebas'], [42, 'Mar de la Tranquilidad']],
    party: 'Gran salto para la Party', daily: 'Control de misión',
  },
});
