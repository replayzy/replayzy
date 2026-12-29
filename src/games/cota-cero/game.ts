import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cota-cero',
  slug: 'cota-cero',
  title: 'Cota Cero',
  tagline: 'Diez misiones, un escuadrón y el suelo muy cerca.',
  description:
    'Combate aéreo en 3D sobre la sierra, un cañón, un archipiélago y las torres de Puerto Alba. Vuela con el escuadrón Cierzo, fija a los Grajos con misiles, remátalos con el cañón y esquiva con un tonel y bengalas. Diez misiones, del amanecer a la noche, y seis aviones.',
  category: 'accion',
  tags: ['aviones', 'cazas', 'combate aéreo', '3d', 'volar', 'misiones'],
  publishedAt: '2026-12-29',
  popularity: 99,
  accent: '#f2a33a',
  world: { paper: '#12181d', ink: '#f4f1e8', primary: '#f2a33a', onPrimary: '#12181d' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Guía el avión con el ratón, las flechas o el dedo.',
    'Mantén a un enemigo delante hasta que el rombo se ponga rojo y lanza un misil.',
    'Si pita el aviso de misil, suelta bengalas.',
  ],
  controls: {
    desktop: [
      { input: 'Ratón o flechas', action: 'Volar' }, { input: 'Clic o Espacio', action: 'Cañón' }, { input: 'E o Intro', action: 'Misil' },
      { input: 'Q', action: 'Tonel y bengalas' }, { input: 'Mayús', action: 'Turbo' }, { input: 'C', action: 'Frenar y virar más cerrado' },
    ],
    touch: [{ input: 'Arrastra', action: 'Volar' }, { input: 'Apunta', action: 'El cañón dispara solo' }, { input: 'Rayo', action: 'Misil' }, { input: '↑ y ↓', action: 'Turbo y bengalas' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[4, 'Alas nuevas'], [16, 'Cierzo Dos'], [28, 'Leyenda de Faro']],
    party: 'Jefe de escuadrón', daily: 'Patrulla de cada día',
  },
});
