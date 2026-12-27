import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'alquimia',
  slug: 'alquimia',
  title: 'Alquimia',
  tagline: 'Trasvasa hasta que cada color tenga su matraz.',
  description:
    'Los líquidos de la botica se han mezclado en capas. Vierte de un matraz a otro, siempre color sobre color, destapa los que vienen ocultos y abre los sellados. Cuarenta recetas en 3D y un ayudante que se bebe cada poción, le salga lo que le salga.',
  category: 'puzzles',
  tags: ['ordenar', 'colores', 'relajante', 'lógica', '3d'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#a3271f',
  world: { paper: '#efe0bb', ink: '#3b1f14', primary: '#a3271f', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un matraz y luego otro para verter.',
    'Solo sobre el mismo color o en uno vacío.',
    'Cuatro iguales y el matraz queda listo.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Elegir y verter' }, { input: 'Z', action: 'Deshacer' }],
    touch: [{ input: 'Toca dos matraces', action: 'Verter de uno a otro' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[15, 'Aprendiz de brujo'], [55, 'Oro puro'], [110, 'Piedra filosofal']],
    party: 'El brebaje ganador', daily: 'Laboratorio abierto',
  },
});
