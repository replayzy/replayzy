import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'mosquito',
  slug: 'mosquito',
  title: 'Mosquito',
  tagline: 'EXTRA: un zumbido tiene en vela a toda la ciudad.',
  description:
    'Por una vez, el mosquito eres tú. Pica donde marca la gota y esquiva palmadas, matamoscas e insecticida sobre la portada del periódico. Cuanto más cerca pase el manotazo, mejor.',
  category: 'accion',
  tags: ['esquivar', 'reflejos', 'humor', 'supervivencia', 'ratón'],
  publishedAt: '2026-12-26',
  popularity: 78,
  featured: false,
  accent: '#b3261e',
  world: { paper: '#ece2c9', ink: '#1f1c17', primary: '#b3261e', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Vuela hasta la gota para picar.',
    'La sombra avisa: apártate antes del golpe.',
    'Escapar por los pelos da puntos extra.',
  ],
  controls: {
    desktop: [{ input: 'Ratón o flechas', action: 'Volar' }],
    touch: [{ input: 'Arrastra', action: 'Volar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'hambre', name: 'Mucha hambre', hint: 'Las gotas duran la mitad y valen el doble.' },
    { id: 'fumigacion', name: 'Fumigación', hint: 'Todo es insecticida, y de dos en dos.' },
  ],
  awards: {
    score: [[80, 'Zumbido molesto'], [250, 'Insomnio general'], [600, 'Enemigo público']],
    party: 'Picotazo final', daily: 'Noche tras noche',
  },
});
