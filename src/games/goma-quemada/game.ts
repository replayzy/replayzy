import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'goma-quemada',
  slug: 'goma-quemada',
  title: 'Goma Quemada',
  tagline: 'Derrapa, suelta el turbo y adelanta a tu fantasma.',
  description:
    'Carreras contrarreloj a tres vueltas donde el derrape lo es todo. Mantén la curva para cargar el turbo, suéltalo en la recta y persigue al fantasma de tu mejor carrera en cuatro circuitos.',
  category: 'carreras',
  tags: ['coches', 'derrapes', 'contrarreloj', 'fantasma', 'velocidad'],
  publishedAt: '2026-12-24',
  popularity: 95,
  featured: true,
  accent: '#ff3b5c',
  world: { paper: '#ffd36b', ink: '#1f2430', primary: '#c9281f', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Gira para tomar las curvas. El coche acelera solo.',
    'Aguanta el giro y cargarás el turbo. Suéltalo y ¡a volar!',
    'Tu mejor carrera corre contigo. Son tres vueltas.',
  ],
  controls: {
    desktop: [
      { input: '← → o A D', action: 'Girar y derrapar' },
      { input: '↓, S o Espacio', action: 'Frenar' },
    ],
    touch: [
      { input: 'Flechas', action: 'Girar y derrapar' },
      { input: 'Botón ↓', action: 'Frenar' },
    ],
  },
  score: {
    label: 'Tiempo',
    order: 'asc',
    format: 'time',
    boards: { herradura: 'Herradura', colmillo: 'Colmillo', serpentina: 'Serpentina', medianoche: 'Medianoche' },
  },
  awards: {
    score: [[45, 'Goma caliente'], [35, 'Piloto oficial'], [28, 'Humo negro']],
    party: 'Champán en el podio', daily: 'Rodaje diario',
  },
});
