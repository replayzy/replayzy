import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'ultima-orbita',
  slug: 'ultima-orbita',
  title: 'Última Órbita',
  tagline: 'Un toque y saltas al siguiente planeta.',
  description:
    'Eres un cometa que va de planeta en planeta por un universo en 3D. Suéltate en el momento justo, cae en la siguiente órbita antes de que se apague y encadena saltos rápidos. Con gigantes de gas, mundos de lava, estrellas que te disparan, lunas que se cruzan, asteroides y seis zonas hasta la Última Frontera.',
  category: 'reflejos',
  tags: ['espacio', 'infinito', 'reflejos', '3d'],
  publishedAt: '2026-12-26',
  popularity: 92,
  accent: '#a8743a',
  world: { paper: '#0c0e13', ink: '#eae6dc', primary: '#dfa050', onPrimary: '#0c0e13' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Das vueltas a un planeta. Los puntitos dicen hacia dónde saldrás.',
    'Toca para saltar al siguiente.',
    'No te quedes mucho: si el anillo se cierra, el planeta se apaga.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Saltar' }],
    touch: [{ input: 'Toca la pantalla', action: 'Saltar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[15, 'Despegue'], [80, 'Astronauta'], [250, 'Última frontera']],
    party: 'Bandera en la luna', daily: 'Órbita diaria',
  },
});
