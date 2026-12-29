import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'prismalia',
  slug: 'prismalia',
  title: 'Prismalia',
  tagline: 'Gira espejos, mezcla luz, enciende cristales.',
  description:
    'Una mesa de óptica en 3D, un farol y una luciérnaga llamada Lumi. Gira los espejos para llevar cada rayo a su cristal, mezcla rojo, verde y azul, parte la luz en dos, fíltrala con vidrios de colores y mándala por portales. Cuarenta y ocho vidrieras en seis salas, todas con solución comprobada.',
  category: 'puzzles',
  tags: ['luz', 'espejos', 'lógica', 'niveles', '3d'],
  publishedAt: '2026-12-21',
  popularity: 93,
  accent: '#a8834a',
  world: { paper: '#16151a', ink: '#efe6d2', primary: '#cda35a', onPrimary: '#16151a' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Toca un espejo para girarlo y lleva la luz a los cristales.',
    'Los puntos de cada cristal son los colores que pide. Juntando rayos salen colores nuevos.',
    'Los espejos de rayitas parten la luz en dos.',
  ],
  controls: {
    desktop: [
      { input: 'Clic', action: 'Girar un espejo' },
      { input: 'Flechas y Espacio', action: 'Elegir y girar con el teclado' },
    ],
    touch: [{ input: 'Toca un espejo', action: 'Girarlo' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'stars' },
  awards: {
    stars: [[6, 'Primer rayo'], [65, 'Maestro vidriero'], [132, 'Luz perfecta']],
    party: 'Foco principal', daily: 'Luz de cada día',
  },
});
