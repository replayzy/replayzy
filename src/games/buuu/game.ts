import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'buuu',
  slug: 'buuu',
  title: '¡Buuu!',
  tagline: 'Una película muda. El público, no tanto.',
  description:
    'El cine Ideal tiene fantasmas y tú tienes que recoger todas las palomitas antes de la próxima sesión. Coge una linterna, dales un susto tú a ellos y cambia de rollo.',
  category: 'arcade',
  tags: ['laberinto', 'fantasmas', 'cine', 'clásico', 'persecución'],
  publishedAt: '2026-12-26',
  popularity: 87,
  featured: false,
  accent: '#e33b2e',
  world: { paper: '#0e0d0b', ink: '#e9e3d2', primary: '#e33b2e', onPrimary: '#0e0d0b' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Recoge todas las palomitas del pasillo.',
    'Con la linterna, tú asustas a los fantasmas.',
    'Los túneles de los lados se conectan.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Moverse' }],
    touch: [{ input: 'Desliza', action: 'Cambiar de dirección' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'apagon', name: 'Apagón en la sala', hint: 'Solo ves lo que alumbra la linterna.' },
    { id: 'golfa', name: 'Sesión golfa', hint: 'Los cuatro fantasmas desde el primer rollo; las lámparas duran más.' },
  ],
  awards: {
    score: [[150, 'Acomodador novato'], [500, 'Cazafantasmas'], [1500, 'Clásico del cine']],
    party: 'Óscar al mejor susto', daily: 'Abonado al cine',
  },
});
