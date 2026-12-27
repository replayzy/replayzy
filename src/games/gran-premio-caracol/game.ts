import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gran-premio-caracol',
  slug: 'gran-premio-caracol',
  title: 'Gran Premio Caracol',
  tagline: 'La carrera más lenta del mundo, y la más reñida.',
  description:
    'La carrera de karts más lenta del mundo, en 3D. Esquiva piedras, resbala por los charcos y estírate justo hasta el punto dulce para salir disparado. Cajas con picante, burbujas y truenos, cinco rivales con muy mala baba y veinticuatro carreras por seis jardines gigantes.',
  category: 'carreras',
  tags: ['caracoles', 'karts', 'ayudas', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#d23b2a',
  world: { paper: '#fbe3a6', ink: '#40230f', primary: '#d23b2a', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Arrastra para llevar al caracol por el circuito.',
    'Mantén pulsado para estirarte y suelta en lo verde: ese es el tirón perfecto.',
    'Recoge cajas y usa las ayudas para adelantar.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o arrastrar', action: 'Girar' }, { input: 'Mantener Espacio o clic', action: 'Estirarse y soltar' }, { input: 'Intro', action: 'Usar la ayuda' }],
    touch: [{ input: 'Arrastra', action: 'Girar' }, { input: 'Mantén y suelta', action: 'Dar el tirón' }, { input: 'Botón', action: 'Usar la ayuda' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Baba veloz'], [32, 'Concha de plata'], [66, 'Gran premio']],
    party: 'Foto finish', daily: 'Entrenamiento lento',
  },
});
