import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'botarin',
  slug: 'botarin',
  title: 'Botarín',
  tagline: 'Dibuja camas elásticas y sube sin parar.',
  description:
    'Botarín no sabe volar, pero tú sabes dibujar. Traza camas elásticas en un cuaderno en relieve para lanzarlo cada vez más alto, esquiva los erizos, coge cohetes y gomas de borrar y pasa página antes de que te alcance la tinta.',
  category: 'fisica',
  tags: ['dibujar', 'rebotes', 'infinito', 'altura', '3d'],
  publishedAt: '2026-12-25',
  popularity: 93,
  accent: '#ff7ac6',
  world: { paper: '#fdf9ec', ink: '#27336b', primary: '#27336b', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Dibuja una raya debajo de Botarín para que rebote.',
    'Las rayas cortas rebotan más. Si la inclinas, sale hacia ese lado.',
    'Con 8 estrellas tendrás una burbuja. Cuidado con los erizos y la tinta.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar con el ratón', action: 'Dibujar una cama elástica' }],
    touch: [{ input: 'Arrastra el dedo', action: 'Dibujar una cama elástica' }],
  },
  score: { label: 'Altura', order: 'desc', format: 'meters' },
  awards: {
    score: [[150, 'Primer brinco'], [600, 'Fuera del margen'], [1500, 'Se acabó el cuaderno']],
    party: 'Matrícula de honor', daily: 'Deberes al día',
  },
});
