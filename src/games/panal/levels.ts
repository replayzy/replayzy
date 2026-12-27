import type { HivePlan, Shape } from './hive';

export const ZONES = ['Pradera', 'Naranjal', 'Campo de lavanda', 'Bosque', 'Jardín de la reina'] as const;
const hive = (id: number, name: string, shape: Shape, radius: number, wasps: number, extra: Partial<HivePlan> = {}) => ({ id: String(id), name, shape, radius, wasps, zone: Math.floor((id - 1) / 5), ...extra });
/** `radius`: anillos alrededor de la celda central. */
export const LEVELS = [
  hive(1, 'Romero', 'round', 2, 3), hive(2, 'Margarita', 'flower', 3, 5), hive(3, 'Tomillo', 'round', 3, 7), hive(4, 'Corazón', 'heart', 4, 8), hive(5, 'Trébol', 'round', 4, 11),
  hive(6, 'Azahar', 'round', 3, 7, { lines: 4 }), hive(7, 'Mandarina', 'ring', 4, 11, { lines: 3 }), hive(8, 'Limonero', 'wide', 5, 11, { lines: 4 }), hive(9, 'Pomelo', 'round', 4, 13, { lines: 5 }), hive(10, 'Estrella', 'star', 5, 15, { lines: 4 }),
  hive(11, 'Lavanda', 'round', 3, 6, { pollen: 4 }), hive(12, 'Espliego', 'flower', 4, 11, { pollen: 4 }), hive(13, 'Amapola', 'heart', 5, 13, { pollen: 5 }), hive(14, 'Girasol', 'round', 4, 12, { pollen: 6 }), hive(15, 'Salvia', 'ring', 5, 17, { pollen: 6 }),
  hive(16, 'Eucalipto', 'round', 4, 13, { lines: 5, pollen: 4 }), hive(17, 'Castaño', 'tall', 5, 14, { lines: 4, pollen: 4 }), hive(18, 'Encina', 'star', 5, 17, { lines: 5, pollen: 5 }), hive(19, 'Brezo', 'wide', 5, 14, { lines: 5, pollen: 6 }), hive(20, 'Abeto', 'round', 5, 20, { lines: 4, pollen: 5 }),
  hive(21, 'Jazmín', 'flower', 5, 19, { lines: 6, pollen: 6 }), hive(22, 'Rosal', 'heart', 5, 16, { lines: 5, pollen: 7 }), hive(23, 'Magnolia', 'ring', 5, 20, { lines: 6, pollen: 7 }), hive(24, 'Mil flores', 'round', 5, 22, { lines: 6, pollen: 7 }), hive(25, 'Jalea real', 'round', 5, 24, { lines: 8, pollen: 9 }),
] as const;
