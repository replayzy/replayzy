import type { Plan } from './plumbing';

export const ZONES = ['Cuarto de baño', 'Cocina', 'Jardín', 'Barco', 'Balneario'] as const;
const plan = (name: string, cols: number, rows: number, extra: Omit<Plan, 'cols' | 'rows' | 'seed'> = {}): Omit<Plan, 'seed'> & { name: string } => ({ name, cols, rows, ...extra });
const PLANS = [
  plan('Grifo', 3, 3), plan('Lavabo', 4, 3), plan('Espejo', 4, 4), plan('Ducha', 5, 4, { rusty: 2 }), plan('Lavadora', 5, 4, { holes: 2 }), plan('Bañera', 5, 5, { rusty: 3 }),
  plan('Fregadero', 5, 4, { hot: true }), plan('Tetera', 5, 5, { hot: true }), plan('Sopa', 5, 5, { hot: true, rusty: 3 }), plan('Nevera', 6, 5, { rusty: 4 }), plan('Lavavajillas', 6, 5, { hot: true, holes: 3 }), plan('Banquete', 6, 5, { hot: true, rusty: 4 }),
  plan('Regadera', 5, 5, { gears: 2 }), plan('Fuente', 6, 5, { gears: 3 }), plan('Estanque', 6, 5, { gears: 2, holes: 4 }), plan('Invernadero', 6, 5, { hot: true, gears: 2 }), plan('Laberinto', 6, 6, { gears: 3, rusty: 4 }), plan('Piscina', 6, 6, { hot: true, gears: 3 }),
  plan('Camarote', 6, 5, { hot: true, holes: 3, gears: 2 }), plan('Cubierta', 7, 5, { rusty: 5, gears: 3 }), plan('Timón', 6, 6, { hot: true, holes: 5 }), plan('Calderas', 7, 5, { hot: true, gears: 3, rusty: 3 }), plan('Bodega', 7, 6, { holes: 6, gears: 4 }), plan('Capitán', 7, 6, { hot: true, rusty: 5, gears: 3 }),
  plan('Sauna', 6, 6, { hot: true, gears: 4 }), plan('Burbujas', 7, 6, { hot: true, holes: 5, gears: 3 }), plan('Chorro', 7, 6, { hot: true, gears: 5 }), plan('Vapor', 7, 7, { hot: true, rusty: 6, gears: 4 }), plan('Géiser', 7, 7, { hot: true, holes: 6, gears: 5 }), plan('Gran Depósito', 7, 7, { hot: true, rusty: 5, gears: 6 }),
];
/** Cada plano sale de una semilla: se dibuja ya resuelto y luego se giran los tubos. */
export const LEVELS = PLANS.map((item, i) => ({ id: String(i + 1), seed: 41 + i * 17, zone: Math.floor(i / 6), ...item }));
