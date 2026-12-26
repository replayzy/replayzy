import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gallina-bala',
  slug: 'gallina-bala',
  title: 'Gallina Bala',
  tagline: '¡Pasen y vean! La única gallina que vuela de verdad.',
  description:
    'Clava el ángulo, clava la potencia y dispara. Luego quedan cinco aleteos para estirar el vuelo entre globos, camas elásticas y petardos de circo.',
  category: 'fisica',
  tags: ['lanzamiento', 'circo', 'distancia', 'un botón', 'animales'],
  publishedAt: '2026-12-26',
  popularity: 90,
  featured: true,
  accent: '#c62b2b',
  world: { paper: '#fbe8c4', ink: '#2b1512', primary: '#c62b2b', onPrimary: '#ffffff' },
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
  variants: [
    { id: 'luna', name: 'Función lunar', hint: 'Con la mitad de gravedad se vuela el doble.' },
    { id: 'sin-alas', name: 'Alas atadas', hint: 'Sin aleteos, pero con la pista llena de trastos.' },
  ],
  awards: {
    score: [[70, 'Debutante'], [150, 'Estrella del circo'], [300, 'Gallina espacial']],
    party: 'Ovación del público', daily: 'Función diaria',
  },
});
