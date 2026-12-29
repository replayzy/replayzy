import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'torre-pastelera',
  slug: 'torre-pastelera',
  title: 'Torre Pastelera',
  tagline: 'La tarta que atraviesa las nubes.',
  description:
    'Levanta en 3D la tarta más alta del mundo. Suelta cada piso justo encima, encadena clavados y entrega pedidos mientras subes del pueblo a las nubes y al espacio. Nueve dirigibles de reparto y pisos de pan de oro, gelatina y helado.',
  category: 'reflejos',
  tags: ['apilar', 'un botón', 'infinito', 'tarta', '3d'],
  publishedAt: '2026-12-26',
  popularity: 95,
  accent: '#a85c34',
  world: { paper: '#191310', ink: '#efe8dc', primary: '#cf9460', onPrimary: '#191310' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'El piso va y viene. Toca para soltarlo.',
    'Lo que sobresale se corta.',
    'Clava dos seguidos y la tarta engorda.',
    'Cada doce pisos entregas un pedido y empieza otra tarta encima.',
  ],
  controls: {
    desktop: [{ input: 'Espacio o clic', action: 'Soltar el piso' }],
    touch: [{ input: 'Toca la pantalla', action: 'Soltar el piso' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[12, 'Tres pisos'], [60, 'Tarta de boda'], [180, 'Techo de nata']],
    party: 'Guinda del pastel', daily: 'Horneado diario',
  },
});
