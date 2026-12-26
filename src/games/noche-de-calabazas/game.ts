import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'noche-de-calabazas',
  slug: 'noche-de-calabazas',
  title: 'Noche de Calabazas',
  tagline: 'Aguanta hasta el amanecer. Si puedes.',
  description:
    'Supervivencia en 3D: tú te mueves y las armas trabajan solas. Sube de nivel, combina siete armas con siete dones hasta transformarlas y vence al Rey Calabaza, a la Gran Bruja y al Conde antes de que salga el sol.',
  category: 'accion',
  tags: ['supervivencia', '3d', 'mejoras', 'jefes', 'halloween'],
  publishedAt: '2026-12-26',
  popularity: 98,
  accent: '#ff8a1e',
  world: { paper: '#33204a', ink: '#fff0d6', primary: '#ff8a1e', onPrimary: '#1a0f1f' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Muévete: los ataques son automáticos.',
    'Recoge los caramelos que sueltan para subir de nivel.',
    'Lleva un arma al máximo junto a su don y se transformará.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Moverse' }, { input: 'Clic o Espacio', action: 'Elegir mejora' }],
    touch: [{ input: 'Arrastra', action: 'Moverse' }, { input: 'Toca', action: 'Elegir mejora' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[200, 'Truco'], [800, 'Trato'], [2500, 'Hasta el amanecer']],
    party: 'Disfraz ganador', daily: 'Tres noches de octubre',
  },
});
