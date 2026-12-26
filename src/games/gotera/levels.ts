const NAMES = ['Grifo', 'Lavabo', 'Cocina', 'Ducha', 'Lavadora', 'Bañera', 'Jardín', 'Calderas', 'Sótano', 'Fuente', 'Piscina', 'Depósito'] as const;
const SIZES = [[3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 5], [6, 5], [7, 5], [7, 6], [8, 6], [8, 6], [9, 6]] as const;

/** Cada plano sale de una semilla: siempre se puede resolver porque se dibuja ya resuelto y luego se gira. */
export const LEVELS = SIZES.map(([cols, rows], i) => ({ id: String(i + 1), name: NAMES[i]!, cols, rows, seed: 41 + i * 17 }));
