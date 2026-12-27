import type { Prop } from './sim';

export interface Rival { id: string; name: string; tries: number; aim: number; goals: number; line: string; caps: readonly (readonly [number, number])[]; props: readonly Prop[] }
const OPEN = [[88, 30], [68, 16], [68, 44]] as const;
const WALL = [[91, 30], [80, 21], [80, 39]] as const;
const RUSH = [[90, 30], [64, 22], [64, 38]] as const;
const PAIR = [[91, 24], [91, 36], [66, 30]] as const;
const STEP = [[90, 32], [76, 18], [62, 44]] as const;
/** Cada objeto se pone una vez y otra reflejada, para que el campo sea justo. */
const both = (kind: Prop['kind'], x: number, y: number, r: number): Prop[] => [{ kind, x, y, r }, { kind, x: 100 - x, y: 60 - y, r }];

/** `tries`: tiros que imagina el rival antes de elegir. `aim`: error al tirar. */
const rival = (id: number, name: string, tries: number, aim: number, goals: number, line: string, caps: Rival['caps'], ...props: Prop[]): Rival => ({ id: String(id), name, tries, aim, goals, line, caps, props });
export const LEVELS: readonly Rival[] = [
  rival(1, 'Limonada', 10, 0.32, 2, '¡Te voy a exprimir!', OPEN),
  rival(2, 'Naranjada', 16, 0.26, 2, 'Naranja de la China para ti', RUSH),
  rival(3, 'Gaseosa', 22, 0.22, 2, 'Yo soy puro gas', OPEN, ...both('glass', 42, 9, 4)),
  rival(4, 'Zarzaparrilla', 28, 0.19, 2, 'Receta de mi abuela', WALL, ...both('cork', 50, 8, 3.4)),
  rival(5, 'Tónica', 34, 0.17, 2, 'Amarga victoria la mía', OPEN, ...both('spill', 30, 30, 9)),
  rival(6, 'Horchata', 40, 0.15, 3, 'De Valencia y a mucha honra', STEP, ...both('cork', 26, 10, 3.2), ...both('spill', 60, 46, 8)),
  rival(7, 'Granizado', 46, 0.14, 3, '¡Te vas a quedar helado!', PAIR, ...both('spill', 38, 15, 9), ...both('spill', 24, 44, 8)),
  rival(8, 'Mosto', 52, 0.125, 3, 'Los tapones me tienen miedo', RUSH, ...both('cork', 38, 30, 3), ...both('cork', 50, 7, 3)),
  rival(9, 'Cola Loca', 60, 0.11, 3, '¡Tengo la chapa que no para!', RUSH, ...both('glass', 50, 14, 4), ...both('napkin', 24, 30, 9)),
  rival(10, 'Batido', 66, 0.1, 3, 'Me tomo los partidos con calma', WALL, ...both('napkin', 40, 16, 8), ...both('napkin', 40, 44, 8)),
  rival(11, 'Té Helado', 74, 0.09, 3, 'Respira… y pierde', PAIR, ...both('spill', 50, 10, 9), ...both('glass', 22, 14, 3.6)),
  rival(12, 'Jengibre', 82, 0.08, 3, 'Pico un poco, ¿eh?', STEP, ...both('cork', 32, 7, 3), ...both('cork', 32, 53, 3), ...both('spill', 50, 16, 7)),
  rival(13, 'Sifón', 92, 0.065, 3, '¡Pssssst! Gol', OPEN, ...both('cork', 42, 18, 3), ...both('cork', 42, 42, 3)),
  rival(14, 'Sangría sin', 104, 0.05, 3, 'Soy la reina de la fiesta', RUSH, ...both('glass', 30, 30, 3.4), ...both('spill', 50, 9, 8), ...both('cork', 14, 6, 3)),
  rival(15, 'Agua con gas', 116, 0.04, 3, 'Transparente y letal', WALL, ...both('spill', 36, 14, 8), ...both('spill', 36, 46, 8), ...both('glass', 50, 10, 3.4)),
  rival(16, 'Chapa de Oro', 130, 0.03, 3, 'Nadie me ha quitado el tapón', PAIR, ...both('cork', 43, 10, 3), ...both('cork', 43, 50, 3), ...both('napkin', 22, 30, 7)),
];
