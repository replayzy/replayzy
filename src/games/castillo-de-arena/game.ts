import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'castillo-de-arena',
  slug: 'castillo-de-arena',
  title: 'Castillo de Arena',
  tagline: 'La marea trae cangrejos, y vienen a por tu bandera.',
  description:
    'Defensa de torres en 3D: doce playas, seis juguetes que se mejoran y siete bichos con sus manías, del cangrejo corredor al rey. Usa la ola y el helado en el momento justo y estrena castillo.',
  category: 'estrategia',
  tags: ['defensa', 'torres', 'playa', 'oleadas', '3d'],
  publishedAt: '2026-12-26',
  popularity: 95,
  accent: '#c62f1b',
  world: { paper: '#f5d28e', ink: '#4a2b1a', primary: '#c62f1b', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca la arena y elige una torre.',
    'Los cangrejos caídos dan conchas para más.',
    'Toca una torre para mejorarla.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Construir y mejorar' }, { input: 'Q y E', action: 'Ola y helado' }, { input: 'Espacio', action: 'Empezar la oleada' }, { input: 'F', action: 'Ir más rápido' }],
    touch: [{ input: 'Toca la arena', action: 'Construir y mejorar' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[5, 'Cubo y pala'], [18, 'Arquitecto de playa'], [36, 'Contra viento y marea']],
    party: 'Bandera más alta', daily: 'Sombrilla fija',
  },
});
