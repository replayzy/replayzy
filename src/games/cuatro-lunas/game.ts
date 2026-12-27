import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cuatro-lunas',
  slug: 'cuatro-lunas',
  title: 'Cuatro Lunas',
  tagline: 'Tus soles contra las lunas del oráculo.',
  description:
    'Cuatro en línea en 3D contra doce signos del zodiaco y las cuatro lunas. Suelta tus soles, atrapa las estrellas del tablero y gástalas en cometas que rompen fichas o eclipses que las cambian de bando. Dieciséis rivales, cada uno con su manera de jugar.',
  category: 'estrategia',
  tags: ['cuatro en línea', 'contra la máquina', 'tablero', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#e9b949',
  world: { paper: '#241a52', ink: '#f6ecd2', primary: '#e9b949', onPrimary: '#170f3a' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Elige una columna y suelta tu sol.',
    'Cuatro seguidos en cualquier dirección ganan.',
    'Cae en una estrella y podrás lanzar un cometa.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Soltar en una columna' }, { input: '← → y Espacio', action: 'Elegir y soltar' }],
    touch: [{ input: 'Toca una columna', action: 'Soltar tu sol' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Luna nueva'], [24, 'Media luna'], [44, 'Luna llena']],
    party: 'Eclipse total', daily: 'Horóscopo diario',
  },
});
