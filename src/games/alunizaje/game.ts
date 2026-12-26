import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'alunizaje',
  slug: 'alunizaje',
  title: 'Alunizaje',
  tagline: 'Queda poco combustible. Tú, tranquilo.',
  description:
    'Un módulo lunar en un monitor de fósforo verde. Siete zonas de aterrizaje, cada una con menos sitio y más gravedad que la anterior. Suave, recto y en la plataforma.',
  category: 'fisica',
  tags: ['espacio', 'precisión', 'retro', 'niveles', 'vectorial'],
  publishedAt: '2026-12-26',
  popularity: 77,
  featured: false,
  accent: '#5dff8f',
  world: { paper: '#04140a', ink: '#5dff8f', primary: '#5dff8f', onPrimary: '#04140a' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Enciende el motor para frenar la caída.',
    'Inclina la nave para moverte de lado.',
    'Pósate despacio en la plataforma.',
  ],
  controls: {
    desktop: [{ input: '↑', action: 'Motor' }, { input: '← →', action: 'Inclinar' }],
    touch: [{ input: 'Mantén', action: 'Motor; la nave se inclina hacia el dedo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primer paso'], [13, 'Piloto de pruebas'], [21, 'Mar de la Tranquilidad']],
    party: 'Gran salto para la Party', daily: 'Control de misión',
  },
});
