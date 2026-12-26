import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'eco-estanque',
  slug: 'eco-estanque',
  title: 'Eco Estanque',
  tagline: 'Las ranas cantan. Tú repites.',
  description:
    'Cinco ranas, cinco notas y una melodía que crece. Escucha el orden, repítelo sin equivocarte y descubre hasta dónde llega tu memoria.',
  category: 'puzzles',
  tags: ['memoria', 'música', 'ranas', 'secuencia', 'tranquilo'],
  publishedAt: '2026-12-26',
  popularity: 72,
  featured: false,
  accent: '#8bc34a',
  world: { paper: '#12343f', ink: '#eaf6e0', primary: '#8bc34a', onPrimary: '#12343f' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Escucha qué ranas cantan y en qué orden.',
    'Tócalas en el mismo orden.',
    'Cada ronda suma una nota.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Tocar una rana' }, { input: '1 a 5', action: 'Cantar con el teclado' }],
    touch: [{ input: 'Toca una rana', action: 'Cantar' }],
  },
  score: { label: 'Rondas', order: 'desc', format: 'points' },
  variants: [
    { id: 'al-reves', name: 'Al revés', hint: 'Repite la canción empezando por el final.' },
    { id: 'de-oido', name: 'Solo de oído', hint: 'Las ranas cantan sin moverse.' },
  ],
  awards: {
    score: [[5, 'Buen oído'], [10, 'Voz del coro'], [18, 'Director del estanque']],
    party: 'Solista', daily: 'Ensayo diario',
  },
});
