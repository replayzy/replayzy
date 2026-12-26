import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'botarin',
  slug: 'botarin',
  title: 'Botarín',
  tagline: 'Dibuja el rebote. La tinta no espera.',
  description:
    'Botarín no sabe volar, pero tú sabes dibujar. Traza camas elásticas en el aire para lanzarlo cada vez más alto, esquiva los erizos y escapa de la tinta que sube sin parar.',
  category: 'fisica',
  tags: ['dibujar', 'rebotes', 'infinito', 'altura', 'física'],
  publishedAt: '2026-12-25',
  popularity: 88,
  featured: true,
  accent: '#ff7ac6',
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Arrastra para dibujar una cama elástica debajo de Botarín. Mientras dibujas, el tiempo va más lento.',
    'Las líneas cortas (amarillas) rebotan más fuerte. Inclínalas para dirigir el salto.',
    'Cada 8 estrellas, una burbuja te sube y te protege. Huye de los erizos y de la tinta.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar con el ratón', action: 'Dibujar una cama elástica' }],
    touch: [{ input: 'Arrastra el dedo', action: 'Dibujar una cama elástica' }],
  },
  score: { label: 'Altura', order: 'desc', format: 'meters' },
});
