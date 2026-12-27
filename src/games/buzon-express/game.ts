import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'buzon-express',
  slug: 'buzon-express',
  title: 'Buzón Express',
  tagline: 'Cada carta a su buzón, y el camión no espera.',
  description:
    'Un montón de cartas y un camión con prisa. Mira el sello y lanza cada sobre al buzón que tenga el mismo dibujo; tira los folletos, limpia el barro y empuja los paquetes. En 3D, con cinco pueblos, cartas urgentes y un cartero que te echa una mano.',
  category: 'reflejos',
  tags: ['clasificar', 'rapidez', 'cartas', 'deslizar', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#b8301f',
  world: { paper: '#cfe3ea', ink: '#23304a', primary: '#b8301f', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Mira el dibujo del sello.',
    'Lanza la carta al buzón con el mismo dibujo.',
    'Date prisa: cada acierto entretiene al camión.', 'Los folletos con una cruz van a la papelera.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Elegir buzón' }, { input: '↑ ↓', action: 'Tercer buzón y papelera' }, { input: 'Espacio', action: 'Limpiar el sello' }, { input: 'Arrastrar', action: 'Lanzar la carta' }],
    touch: [{ input: 'Desliza la carta', action: 'Lanzarla a un buzón' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[60, 'Cartero en prácticas'], [250, 'Correo certificado'], [800, 'Leyenda postal']],
    party: 'Sello de oro', daily: 'Reparto diario',
  },
});
