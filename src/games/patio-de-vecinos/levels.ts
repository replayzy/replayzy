const HOUSES = ['Portal 1', 'Portal 2', 'La esquina', 'Ático', 'La corrala', 'Patio interior', 'Escalera B', 'Los altos', 'Torre norte', 'Torre sur', 'El bloque', 'La manzana'] as const;
const PLANS = [[3, 2, 1], [3, 3, 2], [3, 3, 3], [4, 3, 3], [4, 3, 4], [4, 4, 4], [4, 4, 5], [5, 4, 5], [5, 4, 6], [5, 5, 6], [5, 5, 7], [6, 5, 8]] as const;

/** `par`: timbres que se pulsaron para desordenar la fachada; deshacerlo cuesta como mucho lo mismo. */
export const LEVELS = PLANS.map(([cols, rows, par], i) => ({ id: String(i + 1), name: HOUSES[i]!, cols, rows, par, seed: 11 + i * 31 }));
