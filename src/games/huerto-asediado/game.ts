import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'huerto-asediado',
  slug: 'huerto-asediado',
  title: 'Huerto Asediado',
  tagline: 'Seis hortalizas y un tirachinas. Es lo que hay.',
  description:
    'Caracoles, conejos, cuervos y topos quieren merendarse el huerto. Un espantapájaros con puntería reparte guisantes en 3D: aguanta oleadas, elige una mejora entre cada una, echa a rodar a Pinchos y planta cara al Topo Rey.',
  category: 'accion',
  tags: ['defensa', 'disparos', 'oleadas', 'huerto', '3d'],
  publishedAt: '2026-12-26',
  popularity: 93,
  accent: '#3f7022',
  world: { paper: '#f7ecca', ink: '#2e2413', primary: '#3f7022', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Apunta: los guisantes salen solos.',
    'No dejes que lleguen a las hortalizas.',
    'Tras cada oleada, elige una carta de mejora.',
  ],
  controls: {
    desktop: [{ input: 'Ratón', action: 'Apuntar' }, { input: '← →', action: 'Girar el tirachinas' }, { input: 'Espacio', action: 'Elegir carta' }],
    touch: [{ input: 'Arrastra', action: 'Apuntar' }],
  },
  score: { label: 'Puntos', order: 'desc', format: 'points' },
  awards: {
    score: [[200, 'Hortelano'], [900, 'Tirador de guisantes'], [2500, 'Guardián del huerto']],
    party: 'Calabaza de concurso', daily: 'Riego diario',
  },
});
