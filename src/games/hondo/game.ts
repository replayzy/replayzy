import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'hondo',
  slug: 'hondo',
  title: 'Hondo',
  tagline: 'Aquí abajo, la luz la pones tú.',
  description:
    'Pilota un submarino amarillo por una cueva que brilla en la oscuridad. Mantén para subir, suelta para bajar, recoge perlas y no te quedes sin aire entre medusas y minas dormilonas.',
  category: 'plataformas',
  tags: ['submarino', 'un botón', 'mar', 'distancia', 'esquivar'],
  publishedAt: '2026-12-26',
  popularity: 80,
  featured: false,
  accent: '#2ce0c4',
  world: { paper: '#031a2b', ink: '#d9fff8', primary: '#2ce0c4', onPrimary: '#031a2b' },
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
  variants: [
    { id: 'a-pulmon', name: 'A pulmón', hint: 'El aire dura siete segundos. Busca los tanques.' },
    { id: 'medusas', name: 'Banco de medusas', hint: 'Medusas por todas partes y perlas al triple.' },
  ],
  awards: {
    score: [[80, 'Primera inmersión'], [250, 'Capitán'], [600, 'Donde no llega la luz']],
    party: 'Tesoro compartido', daily: 'Marea diaria',
  },
});
