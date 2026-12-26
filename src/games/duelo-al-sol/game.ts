import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'duelo-al-sol',
  slug: 'duelo-al-sol',
  title: 'Duelo al Sol',
  tagline: 'A tartazo limpio, gana quien tenga mejores reflejos.',
  description:
    'En este pueblo los duelos se resuelven a tartazos. Espera a que el cartel enseñe la tarta y lanza antes que tu rival. Cada forastero es más rápido que el anterior, y algunos carteles mienten.',
  category: 'reflejos',
  tags: ['reflejos', 'oeste', 'un botón', 'tartas', 'tiempo de reacción'],
  publishedAt: '2026-12-26',
  popularity: 80,
  featured: false,
  accent: '#8f2f18',
  world: { paper: '#f4a259', ink: '#3a2114', primary: '#8f2f18', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mira el cartel. No hagas nada todavía.',
    '¿Sale la tarta? ¡Toca ya!',
    'Si te adelantas o llegas tarde, pierdes una tarta.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Lanzar la tarta' }],
    touch: [{ input: 'Toca la pantalla', action: 'Lanzar la tarta' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'un-tiro', name: 'Una sola tarta', hint: 'Un fallo y se acabó. Rivales rápidos desde el principio.' },
    { id: 'farsantes', name: 'Carteles falsos', hint: 'Hasta cuatro engaños antes de la tarta.' },
  ],
  awards: {
    score: [[200, 'Forastero'], [600, 'Mano rápida'], [1200, 'La tarta más rápida del Oeste']],
    party: 'Estrella de sheriff', daily: 'Cita al mediodía',
  },
});
