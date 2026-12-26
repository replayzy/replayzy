import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'chapas',
  slug: 'chapas',
  title: 'Chapas',
  tagline: 'La final del barrio se juega en la mesa del bar.',
  description:
    'Tres chapas por equipo, un garbanzo de balón y porterías de cajas de cerillas. Cinco refrescos te esperan, y la Tónica no falla ni una.',
  category: 'fisica',
  tags: ['fútbol', 'puntería', 'por turnos', 'contra la máquina', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 86,
  featured: false,
  accent: '#a82318',
  world: { paper: '#d08c50', ink: '#2a1a10', primary: '#a82318', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Arrastra una de tus chapas hacia atrás.',
    'Suelta para lanzarla contra el garbanzo.',
    'Un tiro cada uno: marca antes que el rival.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar y soltar', action: 'Tirar una chapa' }],
    touch: [{ input: 'Arrastra y suelta', action: 'Tirar una chapa' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[5, 'Chapa suelta'], [9, 'Titular del barrio'], [15, 'Balón de oro']],
    party: 'Campeón del bar', daily: 'Partido de cada tarde',
  },
});
