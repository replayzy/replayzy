import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'buzon-express',
  slug: 'buzon-express',
  title: 'Buzón Express',
  tagline: 'Cada carta a su buzón, y el camión no espera.',
  description:
    'Un montón de cartas, dos buzones y un camión con prisa. Mira el sello y lanza cada sobre hacia el buzón que tenga el mismo dibujo. Las rutas cambian y luego llega un tercer buzón.',
  category: 'reflejos',
  tags: ['clasificar', 'rapidez', 'cartas', 'deslizar', 'partidas cortas'],
  publishedAt: '2026-12-26',
  popularity: 76,
  featured: false,
  accent: '#b8301f',
  world: { paper: '#cfe3ea', ink: '#23304a', primary: '#b8301f', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mira el dibujo del sello.',
    'Lanza la carta al buzón con el mismo dibujo.',
    'Date prisa: cada acierto entretiene al camión.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Elegir buzón' }, { input: '↑', action: 'Tercer buzón' }, { input: 'Arrastrar', action: 'Lanzar la carta' }],
    touch: [{ input: 'Desliza la carta', action: 'Lanzarla a un buzón' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'tres-buzones', name: 'Tres buzones', hint: 'Tres destinos desde la primera carta y ruta nueva cada diez.' },
    { id: 'reparto-urgente', name: 'Reparto urgente', hint: 'El camión se va el doble de rápido.' },
  ],
  awards: {
    score: [[40, 'Cartero en prácticas'], [150, 'Correo certificado'], [400, 'Leyenda postal']],
    party: 'Sello de oro', daily: 'Reparto diario',
  },
});
