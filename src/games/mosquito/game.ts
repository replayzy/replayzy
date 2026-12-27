import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'mosquito',
  slug: 'mosquito',
  title: 'Mosquito',
  tagline: 'EXTRA: un zumbido tiene en vela a toda la ciudad.',
  description:
    'Por una vez, el mosquito eres tú. Vuela en 3D sobre camas, cocinas, pícnics y tiendas de campaña, pica donde marca la gota y esquiva palmadas, matamoscas, insecticida y raquetas eléctricas. Cuanto más cerca pase el manotazo, mejor.',
  category: 'accion',
  tags: ['esquivar', 'reflejos', 'humor', 'supervivencia', '3d'],
  publishedAt: '2026-12-26',
  popularity: 90,
  accent: '#b3261e',
  world: { paper: '#ece2c9', ink: '#1f1c17', primary: '#b3261e', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Vuela hasta la gota para picar.',
    'El aro rojo avisa: apártate antes de que se cierre.',
    'Escapar por los pelos da puntos extra.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o flechas', action: 'Volar' }, { input: 'Clic o Espacio', action: 'Acelerón' }],
    touch: [{ input: 'Arrastra', action: 'Volar' }, { input: 'Doble toque', action: 'Acelerón' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[150, 'Zumbido molesto'], [700, 'Insomnio general'], [1800, 'Enemigo público']],
    party: 'Picotazo final', daily: 'Noche tras noche',
  },
});
