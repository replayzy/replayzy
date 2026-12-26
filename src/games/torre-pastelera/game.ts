import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'torre-pastelera',
  slug: 'torre-pastelera',
  title: 'Torre Pastelera',
  tagline: 'Apila pisos hasta tocar el techo.',
  description:
    'La tarta más alta del barrio se hace piso a piso. Deja caer cada bizcocho justo encima del anterior: lo que sobresale se corta, y tres clavados seguidos te devuelven un trozo.',
  category: 'reflejos',
  tags: ['apilar', 'un botón', 'infinito', 'tarta', 'partidas cortas'],
  publishedAt: '2026-12-26',
  popularity: 90,
  featured: true,
  accent: '#c2375a',
  world: { paper: '#ffe3e6', ink: '#4a2430', primary: '#c2375a', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'El piso va y viene. Toca para soltarlo.',
    'Lo que sobresale se corta.',
    'Clávalo tres veces seguidas y la tarta engorda.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Soltar el piso' }],
    touch: [{ input: 'Toca la pantalla', action: 'Soltar el piso' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
});
