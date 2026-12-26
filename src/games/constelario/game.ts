import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'constelario',
  slug: 'constelario',
  title: 'Constelario',
  tagline: 'Une las estrellas de un solo trazo.',
  description:
    'Doce láminas de un viejo atlas del cielo. Recorre todas las líneas de cada constelación sin levantar el dedo ni pasar dos veces por la misma. Siempre se puede; saber por dónde empezar es el secreto.',
  category: 'puzzles',
  tags: ['un trazo', 'estrellas', 'relajante', 'lógica', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 71,
  featured: false,
  accent: '#e6c67a',
  world: { paper: '#0f2438', ink: '#f4ead2', primary: '#e6c67a', onPrimary: '#0f2438' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Empieza en una estrella y arrastra.',
    'Pasa por todas las líneas una sola vez.',
    'Las estrellas con halo son buen comienzo.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar', action: 'Dibujar' }, { input: 'Clic en otra estrella', action: 'Seguir el trazo' }],
    touch: [{ input: 'Arrastra el dedo', action: 'Dibujar' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primera estrella'], [22, 'Astrónomo'], [36, 'El cielo entero']],
    party: 'Estrella fugaz', daily: 'Tres noches claras',
  },
});
