import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'hondo',
  slug: 'hondo',
  title: 'Hondo',
  tagline: 'Aquí abajo, la luz la pones tú.',
  description:
    'Pilota un submarino en 3D por una cueva sin fin. Mantén para subir, suelta para bajar, sigue las ristras de perlas y no te quedes sin aire entre medusas, minas y peces gruñones. Del arrecife a la ciudad hundida, con torpedos, cofres y ocho submarinos.',
  category: 'plataformas',
  tags: ['submarino', 'un botón', 'mar', 'distancia', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#2ce0c4',
  world: { paper: '#031a2b', ink: '#d9fff8', primary: '#2ce0c4', onPrimary: '#031a2b' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mantén para subir y suelta para bajar.',
    'Las burbujas grandes te dan aire.',
    'Aguantas tres golpes.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic (mantener)', action: 'Subir' }],
    touch: [{ input: 'Mantén', action: 'Subir' }, { input: 'Suelta', action: 'Bajar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[120, 'Primera inmersión'], [400, 'Capitán'], [1200, 'Donde no llega la luz']],
    party: 'Tesoro compartido', daily: 'Marea diaria',
  },
});
