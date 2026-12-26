/** `tries`: tiros que imagina el rival antes de elegir. `aim`: error al tirar. */
export const LEVELS = [
  { id: '1', name: 'Limonada', tries: 14, aim: 0.26, goals: 2 },
  { id: '2', name: 'Naranjada', tries: 26, aim: 0.18, goals: 2 },
  { id: '3', name: 'Gaseosa', tries: 44, aim: 0.12, goals: 3 },
  { id: '4', name: 'Zarzaparrilla', tries: 70, aim: 0.07, goals: 3 },
  { id: '5', name: 'Tónica', tries: 110, aim: 0.03, goals: 3 },
] as const;
