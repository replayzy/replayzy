import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cuatro-lunas',
  slug: 'cuatro-lunas',
  title: 'Cuatro Lunas',
  tagline: 'Tus soles contra las lunas del oráculo.',
  description:
    'Cuatro en línea contra seis signos del zodiaco. Piscis se despista, Leo aprieta y Capricornio ve siete jugadas por delante. Deja caer tus soles y no le regales ninguna diagonal.',
  category: 'estrategia',
  tags: ['cuatro en línea', 'contra la máquina', 'tablero', 'niveles', 'clásico'],
  publishedAt: '2026-12-26',
  popularity: 79,
  featured: false,
  accent: '#e9b949',
  world: { paper: '#241a52', ink: '#f6ecd2', primary: '#e9b949', onPrimary: '#170f3a' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Elige una columna y suelta tu sol.',
    'Cuatro seguidos en cualquier dirección ganan.',
    'Vigila las diagonales del rival.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Soltar en una columna' }, { input: '← → y Espacio', action: 'Elegir y soltar' }],
    touch: [{ input: 'Toca una columna', action: 'Soltar tu sol' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Luna nueva'], [11, 'Media luna'], [18, 'Luna llena']],
    party: 'Eclipse total', daily: 'Horóscopo diario',
  },
});
