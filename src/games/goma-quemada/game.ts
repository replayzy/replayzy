import { defineGame } from '@/platform/registry/types';

export default defineGame({
  id: 'goma-quemada',
  slug: 'goma-quemada',
  title: 'Goma Quemada',
  tagline: 'Cinco rivales, ocho circuitos y un garaje por llenar.',
  description:
    'Carreras en 3D contra cinco rivales. Derrapa para cargar el turbo, coge cajas con nitros, cohetes y aceite, y gana tuercas para comprar nueve coches y mejorarlos. Ocho circuitos, de la playa al cráter de un volcán.',
  category: 'carreras',
  tags: ['coches', '3d', 'derrapes', 'rivales', 'mejoras'],
  publishedAt: '2026-12-24',
  popularity: 99,
  accent: '#c8402a',
  world: { paper: '#14161a', ink: '#f0ece2', primary: '#c8402a', onPrimary: '#ffffff' },
  flagship: true,
  status: 'published',
  fullscreen: true,
  mobile: { supported: true, orientation: 'any' },
  howToPlay: [
    'Gira para tomar las curvas. El coche acelera solo.',
    'Aguanta el derrape y cargarás el turbo. Suéltalo a la salida de la curva.',
    'Las cajas dan nitro, aceite o cohetes. Úsalos cuando quieras.',
    'Con las tuercas mejoras el coche en el garaje.',
  ],
  controls: {
    desktop: [{ input: '← → o A D', action: 'Girar y derrapar' }, { input: 'Espacio', action: 'Usar el objeto' }, { input: '↓ o S', action: 'Frenar' }],
    touch: [{ input: 'Flechas', action: 'Girar y derrapar' }, { input: 'Rayo', action: 'Usar el objeto' }, { input: 'Botón ↓', action: 'Frenar' }],
  },
  score: {
    label: 'Tiempo',
    order: 'asc',
    format: 'time',
    boards: {
      herradura: 'Herradura', bahia: 'Bahía', colmillo: 'Colmillo', otono: 'Hojarasca',
      serpentina: 'Serpentina', centro: 'Centro', medianoche: 'Medianoche', crater: 'Cráter',
    },
  },
  awards: {
    score: [[45, 'Goma caliente'], [35, 'Piloto oficial'], [28, 'Humo negro']],
    party: 'Champán en el podio', daily: 'Rodaje diario',
  },
});
