export interface Hole {
  id: string;
  name: string;
  par: number;
  start: readonly [number, number];
  cup: readonly [number, number];
  /** Muros [x, y, ancho, alto] en un campo de 100×60. */
  walls?: readonly (readonly [number, number, number, number])[];
  /** Cráteres [x, y, radio]: atraen la bola. */
  craters?: readonly (readonly [number, number, number])[];
  /** Géiseres [x, y, radio]: la empujan hacia fuera. */
  geysers?: readonly (readonly [number, number, number])[];
  /** Polvo [x, y, radio]: la frena. */
  dust?: readonly (readonly [number, number, number])[];
}

export const LEVELS: readonly Hole[] = [
  { id: '1', name: 'Primer contacto', par: 2, start: [14, 30], cup: [84, 30], dust: [[50, 14, 9], [50, 46, 9]] },
  { id: '2', name: 'El muro rojo', par: 2, start: [14, 46], cup: [86, 46], walls: [[46, 20, 8, 40]] },
  { id: '3', name: 'Cráter Gusev', par: 2, start: [12, 12], cup: [86, 48], craters: [[50, 30, 9]] },
  { id: '4', name: 'Los canales', par: 3, start: [10, 10], cup: [90, 50], walls: [[28, 0, 6, 40], [62, 20, 6, 40]] },
  { id: '5', name: 'Géiser', par: 2, start: [12, 30], cup: [88, 30], geysers: [[50, 30, 9]], walls: [[74, 0, 4, 20], [74, 40, 4, 20]] },
  { id: '6', name: 'Zigurat', par: 3, start: [50, 54], cup: [50, 8], walls: [[28, 38, 44, 5], [0, 22, 34, 5], [66, 22, 34, 5]] },
  { id: '7', name: 'Dos lunas', par: 3, start: [10, 50], cup: [90, 10], craters: [[36, 26, 8], [66, 36, 8]], walls: [[48, 0, 5, 16], [48, 46, 5, 14]] },
  { id: '8', name: 'Tormenta', par: 3, start: [10, 30], cup: [90, 30], dust: [[34, 30, 10], [66, 30, 10]], walls: [[48, 14, 5, 32]], geysers: [[50, 6, 5], [50, 54, 5]] },
  { id: '9', name: 'Olympus', par: 4, start: [8, 52], cup: [50, 30], walls: [[36, 14, 28, 4], [36, 14, 4, 32], [36, 42, 18, 4], [60, 14, 4, 14]], craters: [[80, 36, 8], [20, 20, 7]] },
];
