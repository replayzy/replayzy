import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'minigolf-marciano',
  slug: 'minigolf-marciano',
  title: 'Minigolf Marciano',
  tagline: 'Nueve hoyos, dos lunas y cero aire.',
  description:
    'El futuro según 1958: un campo de golf en Marte. Los cráteres tiran de la bola, los géiseres la escupen y el polvo la frena. Rebota en las paredes y acaba bajo par.',
  category: 'fisica',
  tags: ['golf', 'espacio', 'puntería', 'rebotes', 'niveles'],
  publishedAt: '2026-12-26',
  popularity: 82,
  featured: false,
  accent: '#ee6a5b',
  world: { paper: '#1c2b33', ink: '#f8ecd0', primary: '#ee6a5b', onPrimary: '#1c2b33' },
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
    stars: [[6, 'Bajo par'], [16, 'Swing sin aire'], [27, 'Nueve de nueve']],
    party: 'Chaqueta verde', daily: 'Hoyo diario',
  },
});
