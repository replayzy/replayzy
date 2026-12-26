import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'paso-doble',
  slug: 'paso-doble',
  title: 'Paso Doble',
  tagline: 'Cada salto le da la vuelta al mundo.',
  description:
    'Plataformas entre dos mundos: cada vez que saltas, los bloques cian desaparecen y aparecen los coral, o al revés. Piensa con los pies, coge el cristal y llega a la meta en diez niveles.',
  category: 'plataformas',
  tags: ['dos mundos', 'niveles', 'saltos', 'precisión', 'estrellas'],
  publishedAt: '2026-12-23',
  popularity: 90,
  featured: true,
  accent: '#1ad4f5',
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Llega al portal. Al saltar cambias de mundo: solo pisas los bloques del color activo.',
    'Puedes atravesar los bloques del otro color. A veces conviene saltar en el sitio.',
    'Tres estrellas por nivel: llegar, coger el cristal y bajar del tiempo.',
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
