import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gato-de-azotea',
  slug: 'gato-de-azotea',
  title: 'Gato de Azotea',
  tagline: 'Corre, salta y no mires abajo.',
  description:
    'Carrera sin fin por los tejados de una ciudad en 3D. Cambia de carril, salta chimeneas, agáchate bajo la colada y súbete a las casetas. Junta sardinas para conseguir nueve gatos, mejora tus poderes y cumple misiones del atardecer a la nieve.',
  category: 'plataformas',
  tags: ['correr', '3d', 'gatos', 'sin fin', 'misiones'],
  publishedAt: '2026-12-26',
  popularity: 100,
  accent: '#ff9e5e',
  world: { paper: '#1d1026', ink: '#ffe3a0', primary: '#ff9e5e', onPrimary: '#1d1026' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza a los lados para cambiar de carril.',
    'Desliza arriba para saltar y abajo para agacharte.',
    'Junta sardinas: con ellas compras gatos y mejoras.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Cambiar de carril' }, { input: '↑ o Espacio', action: 'Saltar' }, { input: '↓', action: 'Agacharse' }],
    touch: [{ input: 'Desliza a los lados', action: 'Cambiar de carril' }, { input: 'Desliza arriba o abajo', action: 'Saltar y agacharse' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[500, 'Gato callejero'], [2000, 'Gato con botas'], [6000, 'Leyenda de los tejados']],
    party: 'Jefe del tejado', daily: 'Ronda nocturna',
  },
});
