import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'eco-estanque',
  slug: 'eco-estanque',
  title: 'Eco Estanque',
  tagline: 'Las ranas cantan. Tú repites.',
  description:
    'El maestro Renato levanta la batuta y el coro de ranas empieza a cantar. Escucha la melodía y repítela: cada ronda crece, y cada estanque trae su lío, con niebla, ranas que se cambian de sitio y noches en las que hay que cantar al revés. Seis estanques en 3D y merienda de moscas en los descansos.',
  category: 'puzzles',
  tags: ['memoria', 'música', 'ranas', 'secuencia', '3d'],
  publishedAt: '2026-12-26',
  popularity: 90,
  accent: '#8bc34a',
  world: { paper: '#12343f', ink: '#eaf6e0', primary: '#8bc34a', onPrimary: '#12343f' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Escucha qué ranas cantan y tócalas en el mismo orden.',
    'Cada estanque cambia las normas: niebla, bailes, al revés…',
    'Entre estanque y estanque, ¡merienda! Caza moscas.',
  ],
  controls: {
    desktop: [{ input: 'Clic', action: 'Tocar una rana' }, { input: '1 a 7', action: 'Cantar con el teclado' }, { input: 'Espacio', action: 'Volver a escuchar' }],
    touch: [{ input: 'Toca una rana', action: 'Cantar' }, { input: 'Botón', action: 'Volver a escuchar' }],
  },
  score: { label: 'Rondas', order: 'desc', format: 'points' },
  awards: {
    score: [[5, 'Buen oído'], [12, 'Voz del coro'], [30, 'Director del estanque']],
    party: 'Solista', daily: 'Ensayo diario',
  },
});
