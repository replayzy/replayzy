import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'gato-de-azotea',
  slug: 'gato-de-azotea',
  title: 'Gato de Azotea',
  tagline: 'De tejado en tejado hasta que se ponga el sol.',
  description:
    'Una carrera a contraluz sobre los tejados de la ciudad. Salta chimeneas, cruza los huecos, atrapa sardinas y usa el doble salto cuando la distancia se quede corta.',
  category: 'plataformas',
  tags: ['correr', 'saltar', 'gatos', 'un botón', 'distancia'],
  publishedAt: '2026-12-26',
  popularity: 91,
  featured: true,
  accent: '#ff9e5e',
  world: { paper: '#1d1026', ink: '#ffe3a0', primary: '#ff9e5e', onPrimary: '#1d1026' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca para saltar; mantén para llegar más lejos.',
    'Toca en el aire para el doble salto.',
    'Un tropiezo se perdona. Dos seguidos, no.',
  ],
  controls: {
    desktop: [{ input: 'Espacio, ↑ o clic', action: 'Saltar y doble salto' }],
    touch: [{ input: 'Toca o mantén', action: 'Saltar y doble salto' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'gato-viejo', name: 'Gato viejo', hint: 'Sin doble salto.' },
    { id: 'sardinada', name: 'Sardinada', hint: 'Un minuto y solo cuentan las sardinas.', limit: 60 },
  ],
  awards: {
    score: [[100, 'Gato callejero'], [300, 'Gato con botas'], [700, 'Sombra del atardecer']],
    party: 'Jefe del tejado', daily: 'Ronda nocturna',
  },
});
