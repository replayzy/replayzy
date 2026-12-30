import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'matrioska',
  slug: 'matrioska',
  title: 'Matrioska',
  tagline: 'Dentro de cada muñeca cabe otra. ¿Cuál es la última?',
  description:
    'Tienda de matrioskas en 3D. Desliza y junta dos muñecas iguales: una se guarda dentro de la otra y aparece la siguiente. Sirve a cada cliente la muñeca que pide, abre las cajas clavadas y lleva tu puesto del mercado de nieve al palacio. Hay doce muñecas, y casi nadie ha visto la última.',
  category: 'puzzles',
  tags: ['fusionar', 'deslizar', 'muñecas', 'sin fin', '3d'],
  publishedAt: '2026-12-26',
  popularity: 95,
  accent: '#a03426',
  world: { paper: '#18100d', ink: '#f0e6d4', primary: '#d49c54', onPrimary: '#18100d' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza para mover todas las muñecas.',
    'Dos iguales se convierten en la siguiente.',
    'Toca la muñeca que pide el cliente para vendérsela.',
  ],
  controls: {
    desktop: [{ input: 'Flechas', action: 'Mover' }, { input: 'Clic o Espacio', action: 'Servir el encargo' }],
    touch: [{ input: 'Desliza el dedo', action: 'Mover todas' }, { input: 'Toca una muñeca', action: 'Servir el encargo' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[2000, 'Muñeca nueva'], [12000, 'Coleccionista'], [40000, 'Alma de madera']],
    party: 'Pieza de museo', daily: 'Barniz diario',
  },
});
