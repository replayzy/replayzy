import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'constelario',
  slug: 'constelario',
  title: 'Constelario',
  tagline: 'Une las estrellas de un solo trazo.',
  description:
    'Un atlas del cielo con cuarenta constelaciones. Recorre todas las líneas sin levantar el dedo ni repetir ninguna, y cada hueco que cierres se vuelve cristal hasta que la figura cobra vida. Con líneas dobles, líneas de un solo sentido, niebla y cuatro cielos en 3D.',
  category: 'puzzles',
  tags: ['un trazo', 'estrellas', 'relajante', 'lógica', '3d'],
  publishedAt: '2026-12-26',
  popularity: 90,
  accent: '#e6c67a',
  world: { paper: '#0f2438', ink: '#f4ead2', primary: '#e6c67a', onPrimary: '#0f2438' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Empieza en una estrella y arrastra.',
    'Pasa por todas las líneas una sola vez.',
    'Las estrellas con aro son buen comienzo.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar', action: 'Dibujar' }, { input: 'Clic en otra estrella', action: 'Seguir el trazo' }],
    touch: [{ input: 'Arrastra el dedo', action: 'Dibujar' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[15, 'Primera estrella'], [55, 'Astrónomo'], [110, 'El cielo entero']],
    party: 'Estrella fugaz', daily: 'Tres noches claras',
  },
});
