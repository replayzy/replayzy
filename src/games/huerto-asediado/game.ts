import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'huerto-asediado',
  slug: 'huerto-asediado',
  title: 'Huerto Asediado',
  tagline: 'Seis hortalizas y un tirachinas. Es lo que hay.',
  description:
    'Caracoles, cuervos, topos y escarabajos quieren merendarse el huerto. Un espantapájaros con puntería reparte guisantes. Dispara a los sobres de semillas y crece la artillería.',
  category: 'accion',
  tags: ['defensa', 'disparos', 'oleadas', 'huerto', 'mejoras'],
  publishedAt: '2026-12-26',
  popularity: 82,
  featured: false,
  accent: '#3f7022',
  world: { paper: '#f7ecca', ink: '#2e2413', primary: '#3f7022', onPrimary: '#ffffff' },
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Apunta: los guisantes salen solos.',
    'No dejes que lleguen a las hortalizas.',
    'Dispara a los sobres para mejorar.',
  ],
  controls: {
    desktop: [{ input: 'Ratón', action: 'Apuntar' }, { input: '← →', action: 'Girar el tirachinas' }],
    touch: [{ input: 'Arrastra', action: 'Apuntar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  variants: [
    { id: 'semillas', name: 'Semillas mágicas', hint: 'Mejoras a puñados, pero empiezas en la cuarta oleada.' },
    { id: 'topos', name: 'Plaga de topos', hint: 'Solo topos. Espera a que asomen.' },
  ],
  awards: {
    score: [[150, 'Hortelano'], [500, 'Tirador de guisantes'], [1300, 'Guardián del huerto']],
    party: 'Calabaza de concurso', daily: 'Riego diario',
  },
});
