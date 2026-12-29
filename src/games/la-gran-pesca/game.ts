import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'la-gran-pesca',
  slug: 'la-gran-pesca',
  title: 'La Gran Pesca',
  tagline: 'Tres lances, un anzuelo y todo el océano.',
  description:
    'Baja el anzuelo en 3D esquivando peces hasta donde te atrevas y, a la subida, engancha todo lo que puedas. Doce especies, cofres, peces de oro y un Leviatán que vive muy, muy abajo. Vende el botín en la lonja y mejora el equipo.',
  category: 'arcade',
  tags: ['pesca', 'mar', 'esquivar', 'puntuación', '3d'],
  publishedAt: '2026-12-26',
  popularity: 91,
  accent: '#2f7f8c',
  world: { paper: '#0c1e26', ink: '#e6f0f0', primary: '#d8a04c', onPrimary: '#14181a' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Al bajar, esquiva todos los peces.',
    'Al tocar uno empieza la subida.',
    'Subiendo, engancha todos los que puedas.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o ← →', action: 'Mover el anzuelo' }, { input: 'Clic o Espacio', action: 'Lanzar' }],
    touch: [{ input: 'Arrastra', action: 'Mover el anzuelo' }],
  },
  score: { label: 'Botín', order: 'desc', format: 'points' },
  awards: {
    score: [[250, 'Buena mano'], [800, 'Lobo de mar'], [2500, 'El viejo y el mar']],
    party: 'La captura del día', daily: 'A pescar cada mañana',
  },
});
