import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'ultima-orbita',
  slug: 'ultima-orbita',
  title: 'Última Órbita',
  tagline: 'Un toque, un salto. Que no te trague el vacío.',
  description:
    'Eres un cometa que va de planeta en planeta. Suéltate en el momento justo, entra en la siguiente órbita antes de que el planeta colapse y encadena saltos rápidos para multiplicar los puntos.',
  category: 'reflejos',
  tags: ['un botón', 'espacio', 'infinito', 'reflejos', 'partidas cortas'],
  publishedAt: '2026-12-26',
  popularity: 92,
  featured: true,
  accent: '#4d7cff',
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Giras alrededor de un planeta. Los puntos blancos marcan hacia dónde saldrás.',
    'Toca para soltarte y entra en el anillo del planeta siguiente.',
    'Sal antes de dar una vuelta entera para mantener la racha. Si el anillo se cierra, el planeta colapsa.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Saltar' }],
    touch: [{ input: 'Toca la pantalla', action: 'Saltar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
});
