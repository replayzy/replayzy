import type { Cup } from './race';

const NAMES = [
  ['Copa Lechuga', 'Copa Fresa', 'Copa Guisante', 'Copa Tomate'], ['Copa Alcachofa', 'Copa Calabaza', 'La rotonda del pozo', 'Recta de las fresas'], ['Playa de la regadera', 'El castillo de arena', 'Marea baja', 'Palmeras y sal'],
  ['Hojas secas', 'El espantapájaros', 'Castañas al suelo', 'Vuelta a la calabaza'], ['Primera helada', 'El muñeco de nieve', 'Lago congelado', 'Ventisca lenta'], ['Farolillos', 'Luciérnagas', 'La luna llena', 'Gran Premio Caracol'],
];
export const GARDENS = ['Huerto', 'Fresal', 'Playa', 'Otoño', 'Nevada', 'Noche'] as const;

/** Las carreras se alargan, el punto dulce se estrecha y los rivales aprietan. */
export const LEVELS: readonly Cup[] = NAMES.flat().map((name, i) => ({ id: String(i + 1), name, length: 494 + i * 17, zone: 0.27 - i * 0.0052, pace: 14 + i * 0.105, turns: 0.012 + Math.min(i, 18) * 0.0009, seed: i === 22 ? 41 : i + 3 }));
