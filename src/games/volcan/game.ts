import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'volcan',
  slug: 'volcan',
  title: 'Volcán',
  tagline: 'Un pinball de los de antes, con un volcán dentro.',
  description:
    'Una mesa de pinball de los setenta en 3D, con su madera, sus gomas y sus luces. Golpea las máscaras, tumba los tótems, enciende las tres antorchas y cuela la bola en el cráter: el volcán entra en erupción, suelta más bolas y todo vale el doble. Ocho bolas por conseguir.',
  category: 'fisica',
  tags: ['pinball', 'tiki', 'puntuación', '3d', 'multibola'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#c8542c',
  world: { paper: '#14100f', ink: '#f0e8dc', primary: '#e08444', onPrimary: '#14100f' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca a cada lado para mover su pala.',
    'Enciende las tres antorchas.',
    'Mete la bola en el cráter para la multibola.',
    'Tumba los cuatro tótems para multiplicar.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Mover las palas' }, { input: 'Espacio', action: 'Lanzar' }],
    touch: [{ input: 'Lado izquierdo o derecho', action: 'Mover esa pala' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[1000, 'Primeras chispas'], [5000, 'Bola de fuego'], [20000, 'Dios del volcán']],
    party: 'Ofrenda aceptada', daily: 'Humo cada día',
  },
});
