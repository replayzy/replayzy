import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gato-blanco-gato-negro',
  slug: 'gato-blanco-gato-negro',
  title: 'Gato Blanco, Gato Negro',
  tagline: 'De noche todos los gatos cambian de bando.',
  description:
    'Reversi de tejado en 3D. Encierra a los gatos blancos entre dos de los tuyos y se volverán negros de una voltereta. Dieciséis rivales, tejados con chimeneas, sardinas que se cambian por ratones y cajas, y una regla de oro: quien manda en las esquinas manda en la noche.',
  category: 'estrategia',
  tags: ['tablero', 'contra la máquina', 'gatos', 'niveles', '3d'],
  publishedAt: '2026-12-26',
  popularity: 90,
  accent: '#0c0c0c',
  world: { paper: '#fafafa', ink: '#0c0c0c', primary: '#0c0c0c', onPrimary: '#fafafa' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Coloca un gato junto a otro blanco.',
    'Los blancos que queden encerrados se vuelven negros.',
    'Gana quien tenga más al llenar el tejado.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Colocar un gato' }, { input: 'Flechas y Espacio', action: 'Elegir y colocar' }],
    touch: [{ input: 'Toca una huella', action: 'Colocar un gato' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Bigotes'], [24, 'Siete vidas'], [44, 'Todos los gatos']],
    party: 'La noche es tuya', daily: 'Ronda de tejados',
  },
});
