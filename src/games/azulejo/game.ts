import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'azulejo',
  slug: 'azulejo',
  title: 'Azulejo',
  tagline: 'Encaja, completa la fila y deja sitio.',
  description:
    'Reviste las fachadas del barrio con piezas de azulejo en 3D. Completa filas y columnas para cobrarlas, recoge los soles, peces y gallos que pide cada encargo y saca el martillo cuando falte sitio. No hay prisa, pero sí consecuencias, y un gato que lo ve todo.',
  category: 'puzzles',
  tags: ['bloques', 'encajar', 'relajante', 'sin fin', '3d'],
  publishedAt: '2026-12-26',
  popularity: 95,
  accent: '#1a4a9c',
  world: { paper: '#f7efdf', ink: '#15315f', primary: '#1a4a9c', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Arrastra una pieza al paño.',
    'Filas y columnas completas desaparecen; recoge los dibujos del cartel.',
    'Martillo, giro y cambio te salvan cuando no cabe ninguna.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar', action: 'Colocar una pieza' }],
    touch: [{ input: 'Arrastra con el dedo', action: 'Colocar una pieza' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[400, 'Aprendiz'], [1800, 'Oficial'], [6000, 'Maestro azulejero']],
    party: 'Pared ganada', daily: 'Obra diaria',
  },
});
