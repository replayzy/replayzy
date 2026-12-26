import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'ultima-orbita',
  slug: 'ultima-orbita',
  title: 'Última Órbita',
  tagline: 'Un toque y saltas al siguiente planeta.',
  description:
    'Eres un cometa que va de planeta en planeta. Suéltate en el momento justo, entra en la siguiente órbita antes de que el planeta colapse y encadena saltos rápidos para multiplicar los puntos.',
  category: 'reflejos',
  tags: ['un botón', 'espacio', 'infinito', 'reflejos', 'partidas cortas'],
  publishedAt: '2026-12-26',
  popularity: 92,
  featured: true,
  accent: '#4d7cff',
  world: { paper: '#28133a', ink: '#ffefcf', primary: '#f79a3e', onPrimary: '#28133a' },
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
  variants: [
    { id: 'errantes', name: 'Planetas errantes', hint: 'Ningún planeta se está quieto.' },
    { id: 'fugaz', name: 'Órbita fugaz', hint: 'Todo gira un tercio más deprisa.', speed: 1.33 },
  ],
  awards: {
    score: [[15, 'Despegue'], [50, 'Astronauta'], [120, 'Última frontera']],
    party: 'Bandera en la luna', daily: 'Órbita diaria',
  },
});
