/** Categorías disponibles. Las que no tienen juegos publicados no se muestran. */
export const CATEGORIES = {
  reflejos: { name: 'Reflejos', color: '#ffb52e', blurb: 'Una décima de segundo separa el récord del desastre.' },
  puzzles: { name: 'Puzzles', color: '#a06bff', blurb: 'Párate, piensa y haz que todo encaje.' },
  carreras: { name: 'Carreras', color: '#ff3b5c', blurb: 'Apura la curva y persigue a tu propio fantasma.' },
  estrategia: { name: 'Estrategia', color: '#35d69b', blurb: 'Decide rápido y conquista el mapa.' },
  fisica: { name: 'Física', color: '#ff7ac6', blurb: 'Rebotes, gravedad y alguna que otra sorpresa.' },
  plataformas: { name: 'Plataformas', color: '#1ad4f5', blurb: 'Salta, cae y vuelve a intentarlo.' },
  arcade: { name: 'Arcade', color: '#4d7cff', blurb: 'Partidas rápidas con sabor a recreativa.' },
  accion: { name: 'Acción', color: '#ff6b3d', blurb: 'Sin tiempo para respirar.' },
} as const;

export type CategoryId = keyof typeof CATEGORIES;

export const isCategoryId = (value: unknown): value is CategoryId =>
  typeof value === 'string' && Object.hasOwn(CATEGORIES, value);
