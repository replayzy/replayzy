import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'volcan',
  slug: 'volcan',
  title: 'Volcán',
  tagline: 'Pinball tropical con la mecha corta.',
  description:
    'Una mesa de pinball de bar tiki. Golpea las máscaras, enciende las tres antorchas y cuela la bola en el cráter: la isla entera entra en erupción y todo vale el doble.',
  category: 'fisica',
  tags: ['pinball', 'tiki', 'puntuación', 'reflejos', 'clásico'],
  publishedAt: '2026-12-26',
  popularity: 85,
  featured: false,
  accent: '#ff5a2a',
  world: { paper: '#0b5f5b', ink: '#fdeccb', primary: '#ff5a2a', onPrimary: '#2a1410' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca a cada lado para mover su pala.',
    'Enciende las tres antorchas.',
    'Mete la bola en el cráter.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Mover las palas' }, { input: 'Espacio', action: 'Lanzar' }],
    touch: [{ input: 'Lado izquierdo o derecho', action: 'Mover esa pala' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'erupcion-eterna', name: 'Erupción eterna', hint: 'Una sola bola y todo vale el doble.' },
    { id: 'lluvia-de-ceniza', name: 'Lluvia de ceniza', hint: 'La bola flota: pesa la mitad.' },
  ],
  awards: {
    score: [[1000, 'Primeras chispas'], [5000, 'Bola de fuego'], [20000, 'Dios del volcán']],
    party: 'Ofrenda aceptada', daily: 'Humo cada día',
  },
});
