import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'alquimia',
  slug: 'alquimia',
  title: 'Alquimia',
  tagline: 'Trasvasa hasta que cada color tenga su matraz.',
  description:
    'Los líquidos del maestro se han mezclado en capas. Vierte de un matraz a otro, siempre color sobre color, y separa cada esencia para conseguir la piedra filosofal.',
  category: 'puzzles',
  tags: ['ordenar', 'colores', 'relajante', 'lógica', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 87,
  featured: true,
  accent: '#a3271f',
  world: { paper: '#efe0bb', ink: '#3b1f14', primary: '#a3271f', onPrimary: '#ffffff' },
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
    stars: [[6, 'Aprendiz de brujo'], [22, 'Oro puro'], [36, 'Piedra filosofal']],
    party: 'El brebaje ganador', daily: 'Laboratorio abierto',
  },
});
