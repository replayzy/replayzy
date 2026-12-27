import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gallina-bala',
  slug: 'gallina-bala',
  title: 'Gallina Bala',
  tagline: '¡Pasen y vean! La única gallina que vuela de verdad.',
  description:
    'Clava el ángulo, clava la potencia y sal disparada del cañón. En el aire quedan los aleteos para enlazar globos, aros de fuego, vacas, camas elásticas y algún platillo volante. Del circo a la luna, con ocho artistas y mejoras que se notan.',
  category: 'fisica',
  tags: ['lanzamiento', 'circo', 'distancia', 'un botón', '3d'],
  publishedAt: '2026-12-26',
  popularity: 93,
  accent: '#c62b2b',
  world: { paper: '#fbe8c4', ink: '#2b1512', primary: '#c62b2b', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca para fijar el ángulo.',
    'Toca otra vez para la potencia.',
    'En el aire, cada toque es un aleteo.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Apuntar, disparar y aletear' }],
    touch: [{ input: 'Toca', action: 'Apuntar, disparar y aletear' }],
  },
  score: { label: 'Metros', order: 'desc', format: 'points' },
  awards: {
    score: [[100, 'Debutante'], [400, 'Estrella del circo'], [1200, 'Gallina espacial']],
    party: 'Ovación del público', daily: 'Función diaria',
  },
});
