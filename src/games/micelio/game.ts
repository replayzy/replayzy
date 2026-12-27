import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'micelio',
  slug: 'micelio',
  title: 'Micelio',
  tagline: 'Conquista el bosque, espora a espora.',
  description:
    'Estrategia en tiempo real en un bosque 3D. Haz crecer tus setas, lanza oleadas de esporas y conquista el mapa seta a seta: madres que producen el doble, torres que derriban esporas, troncos que cortan el paso y tres poderes para darle la vuelta a la partida. Veinticuatro bosques.',
  category: 'estrategia',
  tags: ['tiempo real', 'conquista', 'setas', 'niveles', '3d'],
  publishedAt: '2026-12-22',
  popularity: 92,
  accent: '#35d69b',
  world: { paper: '#cfe08a', ink: '#1e3b1c', primary: '#b8321f', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Arrastra desde una seta roja tuya hasta otra para enviarle esporas.',
    'Si llegan más de las que tiene, la seta es tuya.',
    'Pasa por varias de tus setas antes de soltar y atacarán juntas.',
  ],
  controls: {
    desktop: [
      { input: 'Arrastrar con el ratón', action: 'Enviar esporas' },
      { input: 'Clic y clic', action: 'Elegir seta y destino' },
    ],
    touch: [
      { input: 'Arrastra el dedo', action: 'Enviar esporas' },
      { input: 'Toca y toca', action: 'Elegir seta y destino' },
    ],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'stars' },
  awards: {
    stars: [[6, 'Primera espora'], [34, 'Corro de brujas'], [66, 'Todo el bosque']],
    party: 'Rey seta', daily: 'Lluvia de otoño',
  },
});
