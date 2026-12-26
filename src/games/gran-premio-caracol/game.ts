import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gran-premio-caracol',
  slug: 'gran-premio-caracol',
  title: 'Gran Premio Caracol',
  tagline: 'La carrera más lenta del mundo, y la más reñida.',
  description:
    'Mantén pulsado para estirarte y suelta justo en el punto dulce: ese es el tirón perfecto. Los charcos ayudan, pasarse castiga, y Rayo no se llama así por casualidad.',
  category: 'carreras',
  tags: ['ritmo', 'un botón', 'caracoles', 'niveles', 'huerto'],
  publishedAt: '2026-12-26',
  popularity: 77,
  featured: false,
  accent: '#d23b2a',
  world: { paper: '#fbe3a6', ink: '#40230f', primary: '#d23b2a', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mantén pulsado para estirarte.',
    'Suelta cuando la aguja pise lo verde.',
    'En un charco, el tirón llega más lejos.',
  ],
  controls: {
    desktop: [{ input: 'Mantener Espacio o clic', action: 'Estirarse' }, { input: 'Soltar', action: 'Dar el tirón' }],
    touch: [{ input: 'Mantén el dedo', action: 'Estirarse' }, { input: 'Suelta', action: 'Dar el tirón' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Baba veloz'], [11, 'Concha de plata'], [18, 'Gran premio']],
    party: 'Foto finish', daily: 'Entrenamiento lento',
  },
});
