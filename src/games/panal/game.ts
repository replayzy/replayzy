import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'panal',
  slug: 'panal',
  title: 'Panal',
  tagline: 'La miel está ahí. Las avispas, también.',
  description:
    'Deducción en un panal 3D. Cada número dice cuántas avispas hay alrededor y todos los panales se resuelven pensando, sin adivinar nunca. Veinticinco colmenas con forma de flor, corazón o estrella, carteles que cuentan filas enteras, polen que tapa números y la abeja Zumbi a tu lado.',
  category: 'puzzles',
  tags: ['deducción', 'abejas', 'lógica', 'hexágonos', '3d'],
  publishedAt: '2026-12-26',
  popularity: 93,
  accent: '#7a3f00',
  world: { paper: '#ffb81c', ink: '#3d2205', primary: '#7a3f00', onPrimary: '#ffffff' },
  flagship: true,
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
    stars: [[6, 'Primera miel'], [36, 'Apicultora'], [68, 'Reina del enjambre']],
    party: 'Zángano no', daily: 'Flor de cada día',
  },
});
