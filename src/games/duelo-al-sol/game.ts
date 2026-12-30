import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'duelo-al-sol',
  slug: 'duelo-al-sol',
  title: 'Duelo al Sol',
  tagline: 'A tartazo limpio, gana quien tenga mejores reflejos.',
  description:
    'En este pueblo los duelos se resuelven a tartazos. Mira el cartel: si sale la tarta, lanza antes que tu rival; si sale una flecha, esquiva; y si es un señuelo, ni pestañees. Diez forajidos con muy malas pulgas, jefes con gorro de pastelero, tartas de oro y cuatro pueblos del Oeste.',
  category: 'reflejos',
  tags: ['reflejos', 'oeste', 'un botón', 'tartas', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#a83c24',
  world: { paper: '#1c130e', ink: '#f0e4cc', primary: '#d08c3c', onPrimary: '#1c130e' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mira el cartel. ¿Sale la tarta? Toca ya.',
    'Si sale una flecha, esquiva hacia ese lado.',
    'Si sale cualquier otra cosa, ni te muevas: es un señuelo.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Lanzar la tarta' }, { input: 'Flechas', action: 'Esquivar' }],
    touch: [{ input: 'Toca la pantalla', action: 'Lanzar la tarta' }, { input: 'Toca a un lado', action: 'Esquivar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[200, 'Forastero'], [1500, 'Mano rápida'], [4000, 'La tarta más rápida del Oeste']],
    party: 'Estrella de sheriff', daily: 'Cita al mediodía',
  },
});
