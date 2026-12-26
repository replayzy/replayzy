/** `depth`: jugadas que ve por delante. `slip`: probabilidad de despistarse. */
export const LEVELS = [
  { id: '1', name: 'Piscis', depth: 1, slip: 0.4 },
  { id: '2', name: 'Tauro', depth: 2, slip: 0.25 },
  { id: '3', name: 'Géminis', depth: 3, slip: 0.14 },
  { id: '4', name: 'Leo', depth: 4, slip: 0.07 },
  { id: '5', name: 'Escorpio', depth: 5, slip: 0.02 },
  { id: '6', name: 'Capricornio', depth: 7, slip: 0 },
] as const;
