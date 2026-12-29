import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'minigolf-marciano',
  slug: 'minigolf-marciano',
  title: 'Minigolf Marciano',
  tagline: 'Dieciocho hoyos, tres planetas y cero aire.',
  description:
    'Minigolf en 3D por tres planetas: el polvo rojo de Marte, el hielo de Europa y la roca volcánica de Venus. Dieciocho hoyos con cráteres que tiran de la bola, géiseres, molinos, portales y vacío. Junta cristales y consigue bolas nuevas.',
  category: 'fisica',
  tags: ['golf', '3d', 'espacio', 'puntería', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 96,
  accent: '#b5532e',
  world: { paper: '#1a1512', ink: '#efe6da', primary: '#dc7a3c', onPrimary: '#1a1512' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  versus: true,
  howToPlay: [
    'Arrastra hacia atrás y suelta para golpear.',
    'Cuanto más tires, más fuerte sale.',
    'Llega al hoyo en el par o menos.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar y soltar', action: 'Golpear' }],
    touch: [{ input: 'Arrastra y suelta', action: 'Golpear' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[6, 'Bajo par'], [16, 'Swing sin aire'], [50, 'Dieciocho de dieciocho']],
    party: 'Chaqueta verde', daily: 'Hoyo diario',
  },
});
