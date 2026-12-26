import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: '__SLUG__', // permanente: es la clave de los récords
  slug: '__SLUG__', // igual que la carpeta
  title: '__TITLE__',
  tagline: 'Una frase que dé ganas de jugar.',
  description:
    'Explica en dos frases qué haces, qué lo hace difícil y por qué engancha. Este texto es el que verá la gente en Google.',
  category: '__CATEGORY__',
  tags: ['nuevo'],
  publishedAt: '__DATE__',
  popularity: 50,
  featured: false,
  accent: '#ffb52e',
  world: { paper: '#ffe2a8', ink: '#2a2110', primary: '#7a3d00', onPrimary: '#ffffff' },
  status: 'draft', // 'published' cuando esté listo
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: ['Toca los círculos antes de que desaparezcan.', 'Si fallas tres, se acabó.'],
  controls: {
    desktop: [{ input: 'Clic', action: 'Tocar un círculo' }],
    touch: [{ input: 'Toca la pantalla', action: 'Tocar un círculo' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
});
