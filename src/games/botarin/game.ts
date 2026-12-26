import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'botarin',
  slug: 'botarin',
  title: 'Botarín',
  tagline: 'Dibuja camas elásticas y sube sin parar.',
  description:
    'Botarín no sabe volar, pero tú sabes dibujar. Traza camas elásticas en el aire para lanzarlo cada vez más alto, esquiva los erizos y escapa de la tinta que sube sin parar.',
  category: 'fisica',
  tags: ['dibujar', 'rebotes', 'infinito', 'altura', 'física'],
  publishedAt: '2026-12-25',
  popularity: 88,
  featured: true,
  accent: '#ff7ac6',
  world: { paper: '#fdf9ec', ink: '#27336b', primary: '#27336b', onPrimary: '#ffffff' },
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
  variants: [
    { id: 'erizos', name: 'Nido de erizos', hint: 'Erizos por todas partes, desde el principio.' },
    { id: 'marea-viva', name: 'Marea viva', hint: 'Todo va un tercio más deprisa.', speed: 1.33 },
  ],
  awards: {
    score: [[100, 'Primer brinco'], [300, 'Fuera del margen'], [800, 'Se acabó el cuaderno']],
    party: 'Matrícula de honor', daily: 'Deberes al día',
  },
});
