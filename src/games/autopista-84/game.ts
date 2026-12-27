import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'autopista-84',
  slug: 'autopista-84',
  title: 'Autopista 84',
  tagline: 'La radio puesta, el depósito lleno y seis caminos.',
  description:
    'Cinco etapas contra el reloj por una carretera en 3D: adelanta rozando para llenar el nitro, salta por encima de los camiones rampa y elige camino en cada peaje. Seis paisajes, ocho coches y muchos finales de viaje.',
  category: 'carreras',
  tags: ['conducir', '3d', 'retro', 'contrarreloj', 'nitro'],
  publishedAt: '2026-12-26',
  popularity: 97,
  accent: '#f9c632',
  world: { paper: '#17131c', ink: '#f7ead2', primary: '#f9c632', onPrimary: '#17131c' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Acelera solo: tú llevas el volante.',
    'Pasa rozando a los coches: llena el nitro.',
    'En el peaje, elige camino: izquierda o derecha.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Girar' }, { input: 'Espacio', action: 'Nitro' }, { input: '↓', action: 'Frenar' }],
    touch: [{ input: 'Toca a un lado', action: 'Girar hacia ahí' }, { input: 'Botón ↑', action: 'Nitro' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[4000, 'Primer peaje'], [12000, 'Conductor nocturno'], [25000, 'Leyenda de la 84']],
    party: 'Rey de la radio', daily: 'Ruta de siempre',
  },
});
