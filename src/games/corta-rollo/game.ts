import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'corta-rollo',
  slug: 'corta-rollo',
  title: 'Corta Rollo',
  tagline: 'Corta el sushi en el aire. El pez globo, ni tocarlo.',
  description:
    'Salmón, tortilla, gambas y aguacate saltan sobre las olas. Desliza para cortarlos antes de que caigan, engancha varios en un solo trazo y deja en paz al pez globo.',
  category: 'reflejos',
  tags: ['cortar', 'sushi', 'deslizar', 'reflejos', 'japón'],
  publishedAt: '2026-12-26',
  popularity: 88,
  featured: true,
  accent: '#c23525',
  world: { paper: '#f1dfba', ink: '#1d3557', primary: '#c23525', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza para cortar lo que salte.',
    'Varios en un solo trazo dan puntos extra.',
    'No toques el pez globo ni dejes caer tres.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar el ratón', action: 'Cortar' }],
    touch: [{ input: 'Desliza el dedo', action: 'Cortar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'banquete', name: 'Banquete de boda', hint: 'Un minuto sin peces globo: corta todo lo que puedas.', limit: 60 },
    { id: 'globos', name: 'Barril de peces globo', hint: 'Casi todo pincha. Elige bien.' },
  ],
  awards: {
    score: [[30, 'Pinche'], [100, 'Itamae'], [250, 'Filo legendario']],
    party: 'Cuchillo de oro', daily: 'Pescado del día',
  },
});
