import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'azulejo',
  slug: 'azulejo',
  title: 'Azulejo',
  tagline: 'Encaja, completa la fila y deja sitio.',
  description:
    'Arrastra las piezas al paño de la fachada. Cada fila o columna completa se cobra y libera espacio; varias a la vez, o varias seguidas, disparan los puntos. No hay prisa, pero sí consecuencias.',
  category: 'puzzles',
  tags: ['bloques', 'encajar', 'relajante', 'sin fin', 'portugal'],
  publishedAt: '2026-12-26',
  popularity: 92,
  featured: true,
  accent: '#1a4a9c',
  world: { paper: '#f7efdf', ink: '#15315f', primary: '#1a4a9c', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Arrastra una pieza al paño.',
    'Filas y columnas completas desaparecen.',
    'La partida acaba cuando no cabe ninguna.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar', action: 'Colocar una pieza' }],
    touch: [{ input: 'Arrastra con el dedo', action: 'Colocar una pieza' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'obra-a-medias', name: 'Obra a medias', hint: 'Alguien dejó la pared empezada. Termínala tú.' },
    { id: 'piezas-grandes', name: 'Piezas grandes', hint: 'Ni una pieza pequeña para salvarte.' },
  ],
  awards: {
    score: [[200, 'Aprendiz'], [800, 'Oficial'], [2500, 'Maestro azulejero']],
    party: 'Pared ganada', daily: 'Obra diaria',
  },
});
