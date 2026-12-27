import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'paso-doble',
  slug: 'paso-doble',
  title: 'Paso Doble',
  tagline: 'Cada salto le da la vuelta al mundo.',
  description:
    'Camila la camaleona vive en dos mundos a la vez: cada salto apaga los bloques azules y enciende los rojos, o al revés. Piensa con los pies, coge el cristal y llega a la puerta. Con muelles, cintas, aros mágicos y espinas de color en veinticuatro niveles y cuatro actos en 3D.',
  category: 'plataformas',
  tags: ['dos mundos', 'niveles', 'saltos', 'precisión', '3d'],
  publishedAt: '2026-12-23',
  popularity: 92,
  accent: '#1ad4f5',
  world: { paper: '#c3f1f8', ink: '#16204a', primary: '#16204a', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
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
  awards: {
    stars: [[6, 'Primer salto'], [38, 'Dos caras'], [72, 'Los dos mundos']],
    party: 'El último baile', daily: 'Paso diario',
  },
});
