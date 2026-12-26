import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'paso-doble',
  slug: 'paso-doble',
  title: 'Paso Doble',
  tagline: 'Cada salto le da la vuelta al mundo.',
  description:
    'Plataformas entre dos mundos: cada vez que saltas, los bloques azules desaparecen y aparecen los rojos, o al revés. Piensa con los pies, coge el cristal y llega a la meta en diez niveles.',
  category: 'plataformas',
  tags: ['dos mundos', 'niveles', 'saltos', 'precisión', 'estrellas'],
  publishedAt: '2026-12-23',
  popularity: 90,
  featured: true,
  accent: '#1ad4f5',
  world: { paper: '#c3f1f8', ink: '#16204a', primary: '#16204a', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Cada salto cambia el mundo: ahora azul, ahora rojo.',
    'Solo puedes pisar los bloques del color que toca.',
    'Llega al portal, coge el cristal y ve rápido: una estrella por cada cosa.',
  ],
  controls: {
    desktop: [
      { input: '← → o A D', action: 'Moverse' },
      { input: 'Espacio, ↑ o W', action: 'Saltar y cambiar de mundo' },
    ],
    touch: [
      { input: 'Flechas', action: 'Moverse' },
      { input: 'Botón ↑', action: 'Saltar y cambiar de mundo' },
    ],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'stars' },
});
