export interface Recipe {
  id: string;
  name: string;
  colors: number;
  /** Semilla del reparto: comprobada con un resolutor. */
  seed: number;
  /** Trasvases de una buena solución. */
  par: number;
}

export const LEVELS: readonly Recipe[] = [
  { id: '1', name: 'Plomo', colors: 2, seed: 3, par: 4 },
  { id: '2', name: 'Estaño', colors: 3, seed: 4, par: 5 },
  { id: '3', name: 'Cobre', colors: 4, seed: 5, par: 8 },
  { id: '4', name: 'Azufre', colors: 3, seed: 9, par: 9 },
  { id: '5', name: 'Mercurio', colors: 4, seed: 12, par: 11 },
  { id: '6', name: 'Ámbar', colors: 5, seed: 8, par: 13 },
  { id: '7', name: 'Plata', colors: 5, seed: 3, par: 15 },
  { id: '8', name: 'Cinabrio', colors: 6, seed: 2, par: 15 },
  { id: '9', name: 'Antimonio', colors: 6, seed: 7, par: 16 },
  { id: '10', name: 'Fósforo', colors: 7, seed: 4, par: 21 },
  { id: '11', name: 'Oro', colors: 7, seed: 11, par: 22 },
  { id: '12', name: 'Piedra filosofal', colors: 8, seed: 5, par: 25 },
];
