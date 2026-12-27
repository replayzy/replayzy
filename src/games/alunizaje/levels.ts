/** `crew`: a cuántos hay que recoger. `wind`: viento lateral. `rough`: relieve. `rocks`: segundos entre meteoritos. `vents`: géiseres. */
const level = (id: string, name: string, moon: number, crew: number, gravity: number, more: Partial<{ wind: number; rough: number; rocks: number; vents: number; pad: number; night: boolean }> = {}) =>
  ({ id, name, moon, crew, gravity, wind: 0, rough: 0.6, rocks: 0, vents: 0, pad: 9, night: false, ...more });
export type Level = ReturnType<typeof level>;
export const MOONS = ['La Luna', 'Marte', 'Europa', 'Titán'] as const;
export const LEVELS = [
  level('1', 'Mar de la Calma', 0, 1, 3.4, { rough: 0.35, pad: 11 }),
  level('2', 'Bahía del Arcoíris', 0, 1, 3.6, { pad: 10.5 }),
  level('3', 'Lago del Sueño', 0, 2, 3.7, { pad: 10 }),
  level('4', 'Cráter Tycho', 0, 2, 3.8, { rough: 1, rocks: 4.6 }),
  level('5', 'Las Dunas Rojas', 1, 2, 4.4, { wind: 0.4 }),
  level('6', 'Monte Olimpo', 1, 2, 4.6, { rough: 1.25 }),
  level('7', 'Tormenta de polvo', 1, 3, 4.6, { wind: -0.8 }),
  level('8', 'Lluvia de piedras', 1, 3, 4.7, { rough: 0.9, rocks: 3.2 }),
  level('9', 'Géiseres de Europa', 2, 2, 4, { vents: 2 }),
  level('10', 'La grieta azul', 2, 3, 4.2, { rough: 1.2, vents: 2, pad: 8.5 }),
  level('11', 'Granizo', 2, 3, 4.3, { vents: 2, rocks: 3, pad: 8.5 }),
  level('12', 'Noche helada', 2, 4, 4.3, { vents: 3, wind: 0.6, pad: 8.5 }),
  level('13', 'Orillas de Titán', 3, 3, 5, { wind: -0.7, pad: 8.5 }),
  level('14', 'Colinas de Xanadú', 3, 3, 5.1, { rough: 1.35, vents: 2, pad: 8 }),
  level('15', 'Cielo naranja', 3, 4, 5.2, { rocks: 2.7, wind: 0.8, pad: 8 }),
  level('16', 'El último rescate', 3, 5, 5.3, { rough: 1.1, rocks: 3.4, vents: 3, wind: -0.6, pad: 8 }),
];
