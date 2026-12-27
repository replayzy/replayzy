import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'cabeza-abajo',
  slug: 'cabeza-abajo',
  title: 'Cabeza Abajo',
  tagline: 'Un murciélago que corre, porque volar le da vértigo.',
  description:
    'Plataformas en 3D donde no se salta: se cambia el suelo por el techo. Quince noches en una mansión torcida con fantasmas, engranajes, espejos que te lanzan, llaves escondidas y Morado, que te persigue cuando menos te conviene.',
  category: 'plataformas',
  tags: ['gravedad', 'niveles', '3d', 'murciélago', 'misterio'],
  publishedAt: '2026-12-26',
  popularity: 94,
  accent: '#b6e34a',
  world: { paper: '#160c22', ink: '#f3e6c8', primary: '#b6e34a', onPrimary: '#160c22' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Corre con las flechas y dale la vuelta al mundo.',
    'Busca los caramelos gigantes de cada noche.',
    'Los faroles guardan por dónde vas.',
  ],
  controls: {
    desktop: [{ input: '← → o A D', action: 'Correr' }, { input: 'Espacio, ↑ o W', action: 'Dar la vuelta' }],
    touch: [{ input: 'Flechas', action: 'Correr' }, { input: 'Botón ↑', action: 'Dar la vuelta' }],
  },
  score: { label: 'Estrellas', order: 'desc', format: 'points' },
  awards: {
    stars: [[5, 'Primeras volteretas'], [22, 'Dueño de la mansión'], [45, 'Conde del techo']],
    party: 'Terror de la fiesta', daily: 'Tres noches en vela',
  },
});
