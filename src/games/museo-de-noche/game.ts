import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'museo-de-noche',
  slug: 'museo-de-noche',
  title: 'Museo de Noche',
  tagline: 'Una linterna, una sala a oscuras y cuadros que se repiten.',
  description:
    'Eres el nuevo vigilante y alguien ha cubierto los cuadros con sábanas. Levántalas de dos en dos, recuerda qué hay debajo y encuentra todas las parejas antes de que amanezca.',
  category: 'puzzles',
  tags: ['memoria', 'parejas', 'arte', 'tranquilo', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 70,
  featured: false,
  accent: '#c9a04e',
  world: { paper: '#10131f', ink: '#f4ead5', primary: '#c9a04e', onPrimary: '#10131f' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un cuadro para levantar la sábana.',
    'Busca su pareja.',
    'Cuantos menos intentos, más estrellas.',
  ],
  controls: {
    desktop: [{ input: 'Ratón', action: 'Mover la linterna' }, { input: 'Clic', action: 'Destapar un cuadro' }],
    touch: [{ input: 'Toca un cuadro', action: 'Destaparlo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Vigilante novato'], [13, 'Ojo de experto'], [21, 'Toda la colección']],
    party: 'Obra maestra', daily: 'Tres guardias',
  },
});
