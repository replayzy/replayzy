import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'panal',
  slug: 'panal',
  title: 'Panal',
  tagline: 'La miel está ahí. Las avispas, también.',
  description:
    'Destapa el panal celda a celda. Cada número dice cuántas avispas hay alrededor; con un poco de lógica se llega a toda la miel. Y si te pican, tienes tres vidas.',
  category: 'puzzles',
  tags: ['deducción', 'abejas', 'lógica', 'hexágonos', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 73,
  featured: false,
  accent: '#7a3f00',
  world: { paper: '#ffb81c', ink: '#3d2205', primary: '#7a3f00', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca una celda para destaparla.',
    'El número cuenta las avispas de alrededor.',
    'Deja el dedo quieto para marcar una sospechosa.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Destapar' }, { input: 'Clic largo', action: 'Marcar con una hoja' }],
    touch: [{ input: 'Toca', action: 'Destapar' }, { input: 'Mantén pulsado', action: 'Marcar con una hoja' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primera miel'], [13, 'Apicultora'], [21, 'Reina del enjambre']],
    party: 'Zángano no', daily: 'Flor de cada día',
  },
});
