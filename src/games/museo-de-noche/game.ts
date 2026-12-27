import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'museo-de-noche',
  slug: 'museo-de-noche',
  title: 'Museo de Noche',
  tagline: 'Una mapache, una cámara de fotos y muchos vigilantes.',
  description:
    'Sigilo por turnos en un museo 3D. Mapi la mapache quiere fotografiar todos los cuadros sin que la vean: los vigilantes solo se mueven cuando se mueve ella. Estudia sus rondas, escóndete tras las plantas, esquiva láseres y busca las llaves en treinta y seis salas de seis exposiciones.',
  category: 'puzzles',
  tags: ['sigilo', 'por turnos', 'lógica', 'arte', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#c9a04e',
  world: { paper: '#10131f', ink: '#f4ead5', primary: '#c9a04e', onPrimary: '#10131f' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Muévete casilla a casilla: los vigilantes solo se mueven cuando te mueves tú.',
    'Fotografía todos los cuadros y vuelve a la salida.',
    'No pises lo amarillo. Detrás de una planta no te ven.',
  ],
  controls: {
    desktop: [{ input: 'Flechas', action: 'Moverte' }, { input: 'Espacio', action: 'Esperar un turno' }],
    touch: [{ input: 'Toca una casilla', action: 'Ir hasta allí' }, { input: 'Botón Espera', action: 'Pasar un turno' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Vigilante novato'], [45, 'Ojo de experto'], [100, 'Toda la colección']],
    party: 'Obra maestra', daily: 'Tres guardias',
  },
});
