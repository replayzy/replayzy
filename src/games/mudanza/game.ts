import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'mudanza',
  slug: 'mudanza',
  title: 'Mudanza',
  tagline: 'Empujar, sí. Tirar, ni pensarlo.',
  description:
    'Berta la elefanta hace mudanzas en 3D. Empuja neveras, lavadoras y sofás de dos plazas hasta su sitio: solo se puede empujar y un mal paso se paga. Treinta y seis pisos con suelos mojados que resbalan y puertas que se abren con peso, y siempre se puede deshacer.',
  category: 'puzzles',
  tags: ['empujar cajas', 'lógica', 'niveles', 'sin prisa', '3d'],
  publishedAt: '2026-12-26',
  popularity: 90,
  accent: '#0057a8',
  world: { paper: '#f7f3ea', ink: '#1b1b1b', primary: '#0057a8', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Muévete y empuja las cajas.',
    'Cada una va en un hueco azul.',
    '¿Atascado? Deshaz los pasos que quieras.',
  ],
  controls: {
    desktop: [{ input: 'Flechas', action: 'Moverse y empujar' }, { input: 'Z', action: 'Deshacer' }],
    touch: [{ input: 'Desliza el dedo', action: 'Moverse' }, { input: 'Toca una casilla', action: 'Ir hasta allí' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Primera caja'], [48, 'Espalda de acero'], [100, 'Casa puesta']],
    party: 'Sofá ganado', daily: 'Furgoneta al día',
  },
});
