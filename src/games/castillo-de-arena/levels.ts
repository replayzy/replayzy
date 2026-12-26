export interface Beach {
  id: string;
  name: string;
  /** Esquinas del camino en una cuadrícula de 12×7. Se entra por la primera y el castillo está en la última. */
  path: readonly (readonly [number, number])[];
  shells: number;
  /** Cada oleada: cuántos de cada bicho. `c` cangrejo, `r` rápido, `e` ermitaño. */
  waves: readonly string[];
}

export const LEVELS: readonly Beach[] = [
  { id: '1', name: 'Cala Chica', path: [[0, 3], [4, 3], [4, 1], [8, 1], [8, 4], [11, 4]], shells: 120, waves: ['ccc', 'ccccc', 'ccrccr', 'cccecc', 'ccrrcceec'] },
  { id: '2', name: 'Playa Larga', path: [[0, 1], [10, 1], [10, 3], [1, 3], [1, 5], [11, 5]], shells: 130, waves: ['cccc', 'crcrcr', 'ccccccc', 'eecc', 'rrrrrrr', 'eeccrrcce'] },
  { id: '3', name: 'La Bahía', path: [[0, 5], [3, 5], [3, 1], [6, 1], [6, 5], [9, 5], [9, 2], [11, 2]], shells: 140, waves: ['ccccc', 'rrrrr', 'cceccec', 'rrccrrcc', 'eeee', 'crcrcrcrcr', 'eecceecce'] },
  { id: '4', name: 'Dos Rocas', path: [[0, 2], [2, 2], [2, 5], [5, 5], [5, 2], [8, 2], [8, 5], [11, 5]], shells: 150, waves: ['cccccc', 'rrcrrc', 'ecece', 'rrrrrrrr', 'cccceeccc', 'rererer', 'eeeeccccrr', 'eeerrreee'] },
  { id: '5', name: 'Marea Alta', path: [[0, 6], [2, 6], [2, 0], [5, 0], [5, 4], [8, 4], [8, 1], [11, 1]], shells: 160, waves: ['ccrccr', 'rrrrrr', 'eccecc', 'rrrrccccrrrr', 'eeeee', 'crecrecre', 'rrrrrrrrrrrr', 'eeeeeecc', 'eererererecc'] },
];
