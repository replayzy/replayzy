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
  /** Flechas [x, y, ancho, alto, dx, dy]: aceleran hacia donde apuntan. */
  boosts?: readonly (readonly [number, number, number, number, number, number])[];
  /** Molinos [x, y, medio largo, vueltas por segundo]. */
  mills?: readonly (readonly [number, number, number, number])[];
  /** Muros que se mueven [x, y, ancho, alto, dx, dy, segundos por vaivén]. */
  movers?: readonly (readonly [number, number, number, number, number, number, number])[];
  /** Portales [x, y, x, y]: se entra por uno y se sale por el otro. */
  portals?: readonly (readonly [number, number, number, number])[];
  /** Vacío [x, y, ancho, alto]: la bola vuelve a donde estaba y cuesta un golpe. */
  pits?: readonly (readonly [number, number, number, number])[];
}

/** Seis hoyos por planeta. En el hielo la bola resbala. */
export const PLANETS = ['Marte', 'Europa', 'Venus'] as const;
export const planetOf = (hole: Hole) => Math.min(2, Math.floor((Number(hole.id) - 1) / 6));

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
  { id: '10', name: 'El molino', par: 3, start: [10, 30], cup: [90, 30], mills: [[50, 30, 15, 0.22]], walls: [[48, 0, 4, 12], [48, 48, 4, 12]] },
  { id: '11', name: 'Grietas', par: 3, start: [10, 10], cup: [88, 50], pits: [[28, 0, 9, 34], [62, 26, 9, 34]] },
  { id: '12', name: 'Compuertas', par: 3, start: [10, 30], cup: [90, 30], walls: [[34, 0, 5, 20], [34, 40, 5, 20], [64, 0, 5, 20], [64, 40, 5, 20]], movers: [[34, 24, 5, 12, 0, 9, 3.2], [64, 24, 5, 12, 0, -9, 2.6]] },
  { id: '13', name: 'Cinta rápida', par: 2, start: [10, 50], cup: [90, 12], boosts: [[26, 44, 16, 12, 1, 0], [76, 26, 12, 16, 0, -1]], walls: [[20, 34, 50, 5]] },
  { id: '14', name: 'Dos puertas', par: 2, start: [12, 14], cup: [88, 46], walls: [[47, 0, 6, 60]], portals: [[34, 44, 66, 14]] },
  { id: '15', name: 'Tesera', par: 3, start: [8, 30], cup: [92, 30], mills: [[34, 18, 10, 0.3], [34, 44, 10, -0.3]], geysers: [[62, 30, 8]], dust: [[80, 12, 9], [80, 48, 9]] },
  { id: '16', name: 'La isla', par: 3, start: [10, 30], cup: [80, 30], pits: [[60, 8, 6, 14], [60, 38, 6, 14], [60, 6, 38, 6], [60, 48, 38, 6]], craters: [[40, 14, 7], [40, 46, 7]] },
  { id: '17', name: 'Laboratorio', par: 4, start: [8, 8], cup: [50, 52], walls: [[24, 0, 5, 38], [71, 0, 5, 38], [36, 40, 5, 20], [60, 40, 5, 20]], portals: [[16, 52, 88, 10]], movers: [[45, 34, 11, 4, 14, 0, 3.6]], boosts: [[80, 44, 12, 10, -1, 0]] },
  { id: '18', name: 'Gran final', par: 4, start: [8, 52], cup: [92, 8], walls: [[22, 20, 5, 40], [72, 0, 5, 40]], mills: [[48, 30, 13, 0.25]], pits: [[36, 0, 24, 7], [36, 53, 24, 7]], craters: [[88, 40, 7]], boosts: [[8, 8, 14, 9, 1, 0]] },
];

/** Tres cristales por hoyo, siempre en el mismo sitio y donde se pueda llegar. */
export function gemsOf(hole: Hole): { x: number; y: number }[] {
  const inside = (list: readonly (readonly number[])[] | undefined, x: number, y: number, pad: number) => (list ?? []).some(([a, b, w, h]) => x > a! - pad && x < a! + w! + pad && y > b! - pad && y < b! + h! + pad);
  const near = (list: readonly (readonly number[])[] | undefined, x: number, y: number, pad: number) => (list ?? []).some(([a, b, r]) => Math.hypot(x - a!, y - b!) < r! + pad);
  const gems: { x: number; y: number }[] = [];
  for (let i = 1; gems.length < 3 && i < 400; i++) {
    const [x, y] = [8 + ((i * 61.8 * Number(hole.id)) % 84), 7 + ((i * 38.2 + Number(hole.id) * 17) % 46)];
    if (inside(hole.walls, x, y, 3) || inside(hole.pits, x, y, 4) || inside(hole.movers, x, y, 10) || near(hole.craters, x, y, 2) || near(hole.geysers, x, y, 2) || near(hole.mills, x, y, 2)) continue;
    if ([...gems, { x: hole.start[0], y: hole.start[1] }, { x: hole.cup[0], y: hole.cup[1] }].some((other) => Math.hypot(other.x - x, other.y - y) < 14)) continue;
    gems.push({ x, y });
  }
  return gems;
}
