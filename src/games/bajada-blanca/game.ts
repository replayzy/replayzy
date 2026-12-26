import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'bajada-blanca',
  slug: 'bajada-blanca',
  title: 'Bajada Blanca',
  tagline: 'Un toque, un giro. Y que no se escape ninguna puerta.',
  description:
    'Los esquís no frenan: solo cambian de canto. Toca para girar al otro lado, pasa entre las banderas y búscales el centro si quieres puntos dobles.',
  category: 'carreras',
  tags: ['esquí', 'un botón', 'nieve', 'eslalon', 'sin fin'],
  publishedAt: '2026-12-26',
  popularity: 83,
  featured: false,
  accent: '#d5372c',
  world: { paper: '#fbf6ea', ink: '#17375e', primary: '#d5372c', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Toca para cambiar de dirección.',
    'Pasa entre las dos banderas.',
    'Por el centro, el doble de puntos.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Cambiar de canto' }, { input: '← →', action: 'Girar a un lado' }],
    touch: [{ input: 'Toca la pantalla', action: 'Cambiar de dirección' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
});
