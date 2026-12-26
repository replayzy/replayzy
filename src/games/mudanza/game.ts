import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'mudanza',
  slug: 'mudanza',
  title: 'Mudanza',
  tagline: 'Empujar, sí. Tirar, ni pensarlo.',
  description:
    'El manual dice que son dos minutos. Empuja cada caja hasta su sitio sin dejarla atascada en una esquina: solo se puede empujar, y una mala decisión se paga. Por suerte, se puede deshacer.',
  category: 'puzzles',
  tags: ['empujar cajas', 'lógica', 'niveles', 'sin prisa', 'muebles'],
  publishedAt: '2026-12-26',
  popularity: 74,
  featured: false,
  accent: '#0057a8',
  world: { paper: '#f7f3ea', ink: '#1b1b1b', primary: '#0057a8', onPrimary: '#ffffff' },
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
    stars: [[6, 'Primera caja'], [18, 'Espalda de acero'], [30, 'Casa puesta']],
    party: 'Sofá ganado', daily: 'Furgoneta al día',
  },
});
