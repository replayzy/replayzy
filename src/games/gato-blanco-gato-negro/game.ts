import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gato-blanco-gato-negro',
  slug: 'gato-blanco-gato-negro',
  title: 'Gato Blanco, Gato Negro',
  tagline: 'De noche todos los gatos cambian de bando.',
  description:
    'Encierra a los gatos blancos entre dos de los tuyos y se volverán negros. Seis rivales, tableros que crecen y una regla de oro: quien manda en las esquinas manda en el tejado.',
  category: 'estrategia',
  tags: ['tablero', 'contra la máquina', 'gatos', 'niveles', 'clásico'],
  publishedAt: '2026-12-26',
  popularity: 74,
  featured: false,
  accent: '#0c0c0c',
  world: { paper: '#fafafa', ink: '#0c0c0c', primary: '#0c0c0c', onPrimary: '#fafafa' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Coloca un gato junto a otro blanco.',
    'Los blancos que queden encerrados se vuelven negros.',
    'Gana quien tenga más al llenar el tablero.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Colocar un gato' }, { input: 'Flechas y Espacio', action: 'Elegir y colocar' }],
    touch: [{ input: 'Toca una huella', action: 'Colocar un gato' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Bigotes'], [11, 'Siete vidas'], [18, 'Todos los gatos']],
    party: 'La noche es tuya', daily: 'Ronda de tejados',
  },
});
