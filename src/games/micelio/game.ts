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
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  multiplayer: { mode: 'challenge', maxPlayers: 1 },
  howToPlay: [
    'Arrastra desde una seta cian hasta otra para enviarle la mitad de sus esporas.',
    'Pasa por varias setas tuyas antes de soltar para atacar con todas a la vez.',
    'Conquistas una seta cuando llegan más esporas de las que tiene. Las madres (puntos amarillos) crecen el doble y los escudos resisten el doble.',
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
});
