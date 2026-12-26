import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'micelio',
  slug: 'micelio',
  title: 'Micelio',
  tagline: 'Conquista el bosque, espora a espora.',
  description:
    'Estrategia en tiempo real en partidas de dos minutos. Haz crecer tus setas, lanza oleadas de esporas para conquistar el mapa y decide cuándo atacar, cuándo resistir y a qué rival frenar primero.',
  category: 'estrategia',
  tags: ['tiempo real', 'conquista', 'setas', 'niveles', 'táctica'],
  publishedAt: '2026-12-22',
  popularity: 84,
  featured: true,
  accent: '#35d69b',
  world: { paper: '#cfe08a', ink: '#1e3b1c', primary: '#b8321f', onPrimary: '#ffffff' },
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
    stars: [[6, 'Primera espora'], [22, 'Corro de brujas'], [36, 'Todo el bosque']],
    party: 'Rey seta', daily: 'Lluvia de otoño',
  },
});
