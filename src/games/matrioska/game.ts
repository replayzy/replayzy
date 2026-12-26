import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'matrioska',
  slug: 'matrioska',
  title: 'Matrioska',
  tagline: 'Dentro de cada muñeca cabe otra. ¿Cuál es la última?',
  description:
    'Desliza y junta dos muñecas iguales: una se guarda dentro de la otra y aparece la siguiente de la familia. Hay doce, y casi nadie ha visto las últimas.',
  category: 'puzzles',
  tags: ['fusionar', 'deslizar', 'muñecas', 'sin fin', 'números'],
  publishedAt: '2026-12-26',
  popularity: 89,
  featured: true,
  accent: '#f6c445',
  world: { paper: '#a81f33', ink: '#fff3d6', primary: '#f6c445', onPrimary: '#2b1a2e' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza para mover todas las muñecas.',
    'Dos iguales se convierten en la siguiente.',
    'No dejes que se llene el tablero.',
  ],
  controls: {
    desktop: [{ input: 'Flechas', action: 'Mover' }, { input: 'Arrastrar', action: 'Mover' }],
    touch: [{ input: 'Desliza el dedo', action: 'Mover todas' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'vitrina', name: 'La vitrina', hint: 'Un tablero de cinco por cinco para llegar más lejos.' },
    { id: 'estante', name: 'El estante', hint: 'Tres por tres. No cabe casi nada.' },
  ],
  awards: {
    score: [[500, 'Muñeca nueva'], [2500, 'Coleccionista'], [8000, 'Alma de madera']],
    party: 'Pieza de museo', daily: 'Barniz diario',
  },
});
