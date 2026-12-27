import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'chapas',
  slug: 'chapas',
  title: 'Chapas',
  tagline: 'La final del barrio se juega en la mesa del bar.',
  description:
    'Fútbol de chapas en 3D sobre la mesa del bar. Un garbanzo de balón, porterías de cajas de cerillas y dieciséis refrescos rivales, del bar de siempre a la gran final. Rebota en los corchos, resbala en los charcos y llena la botella para soltar un tiro con gas.',
  category: 'fisica',
  tags: ['fútbol', 'puntería', 'por turnos', 'contra la máquina', '3d'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#b3261b',
  world: { paper: '#1c1511', ink: '#f1e6d2', primary: '#b3261b', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Arrastra una de tus chapas hacia atrás.',
    'Suelta para lanzarla contra el garbanzo.',
    'Un tiro cada uno. Toca el garbanzo para cargar el tiro con gas.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar y soltar', action: 'Tirar una chapa' }],
    touch: [{ input: 'Arrastra y suelta', action: 'Tirar una chapa' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[5, 'Chapa suelta'], [24, 'Titular del barrio'], [44, 'Balón de oro']],
    party: 'Campeón del bar', daily: 'Partido de cada tarde',
  },
});
