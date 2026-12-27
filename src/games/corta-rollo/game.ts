import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'corta-rollo',
  slug: 'corta-rollo',
  title: 'Corta Rollo',
  tagline: 'Corta el sushi en el aire. El pez globo, ni tocarlo.',
  description:
    'Salmón, tortilla, gambas y aguacate saltan sobre las olas. Desliza para cortarlos al vuelo, completa lo que pide cada comanda, engancha varios en un solo trazo y deja en paz al pez globo. En 3D, con koi dorado, wasabi, atunes gigantes y cuatro paisajes de estampa.',
  category: 'reflejos',
  tags: ['cortar', 'sushi', 'deslizar', 'reflejos', '3d'],
  publishedAt: '2026-12-26',
  popularity: 95,
  accent: '#c23525',
  world: { paper: '#f1dfba', ink: '#1d3557', primary: '#c23525', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Desliza para cortar lo que salte.',
    'Completa las comandas de la tabla; varios en un trazo dan más puntos.',
    'No toques el pez globo ni dejes caer tres.',
  ],
  controls: {
    desktop: [{ input: 'Arrastrar el ratón', action: 'Cortar' }],
    touch: [{ input: 'Desliza el dedo', action: 'Cortar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[80, 'Pinche'], [350, 'Itamae'], [1200, 'Filo legendario']],
    party: 'Cuchillo de oro', daily: 'Pescado del día',
  },
});
