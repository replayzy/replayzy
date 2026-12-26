import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'autopista-84',
  slug: 'autopista-84',
  title: 'Autopista 84',
  tagline: 'Medianoche, la radio puesta y el depósito lleno.',
  description:
    'Encontrada en una cinta sin etiqueta: una carretera sin fin, curvas que tiran hacia fuera y un reloj que no perdona. Adelanta rozando, llega al siguiente peaje y gana segundos.',
  category: 'carreras',
  tags: ['conducir', 'retro', 'perspectiva', 'contrarreloj', 'adelantar'],
  publishedAt: '2026-12-26',
  popularity: 91,
  featured: true,
  accent: '#f9c632',
  world: { paper: '#17131c', ink: '#f7ead2', primary: '#f9c632', onPrimary: '#17131c' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Acelera solo: tú llevas el volante.',
    'Cada peaje te regala segundos.',
    'Adelantar rozando cuenta doble.',
  ],
  controls: {
    desktop: [{ input: '← →', action: 'Girar' }, { input: '↓', action: 'Frenar' }],
    touch: [{ input: 'Toca a un lado', action: 'Girar hacia ahí' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'libre', name: 'Carretera libre', hint: 'Sin tráfico: solo tú, las curvas y el reloj.' },
    { id: 'hora-punta', name: 'Hora punta', hint: 'El doble de coches y cada adelantamiento vale 100.' },
  ],
  awards: {
    score: [[3000, 'Primer peaje'], [7000, 'Conductor nocturno'], [12000, 'Leyenda de la 84']],
    party: 'Rey de la radio', daily: 'Ruta de siempre',
  },
});
