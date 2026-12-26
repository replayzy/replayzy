import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'noche-de-calabazas',
  slug: 'noche-de-calabazas',
  title: 'Noche de Calabazas',
  tagline: 'Tres minutos para el amanecer. Corre.',
  description:
    'El pueblo entero ha salido a por tus caramelos. Tú solo te mueves: los caramelos vuelan solos. Sube de nivel, elige mejoras y combina escobas, faroles y chuches hasta que salga el sol.',
  category: 'accion',
  tags: ['supervivencia', 'mejoras', 'halloween', 'oleadas', 'estrategia'],
  publishedAt: '2026-12-26',
  popularity: 93,
  featured: true,
  accent: '#ff8a1e',
  world: { paper: '#33204a', ink: '#fff0d6', primary: '#ff8a1e', onPrimary: '#1a0f1f' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Muévete: los ataques son automáticos.',
    'Recoge los caramelos que sueltan para subir de nivel.',
    'Elige bien las mejoras y aguanta tres minutos.',
  ],
  controls: {
    desktop: [{ input: 'Flechas o WASD', action: 'Moverse' }, { input: 'Clic o Espacio', action: 'Elegir mejora' }],
    touch: [{ input: 'Arrastra', action: 'Moverse' }, { input: 'Toca', action: 'Elegir mejora' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'madrugada', name: 'De madrugada', hint: 'Empiezas a mitad de noche, con tres mejoras.' },
    { id: 'escobas', name: 'Noche de escobas', hint: 'Sin caramelos: dos escobas y mucho baile.' },
  ],
  awards: {
    score: [[60, 'Truco'], [200, 'Trato'], [450, 'Hasta el amanecer']],
    party: 'Disfraz ganador', daily: 'Tres noches de octubre',
  },
});
