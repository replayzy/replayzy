import type { BagConfig } from '@/game-kit';

/** Cada colección cambia los colores de todo el taller: base, dibujo, claro y acento. */
export const PALETTES: Record<string, readonly [string, string, string, string]> = {
  lisboa: ['#f4f8ff', '#1f55b0', '#8fb6e8', '#f0b52b'],
  sevilla: ['#fff6e0', '#1f8a5a', '#9ad8a8', '#f08a2a'],
  talavera: ['#fffaf0', '#d8622a', '#ffc88a', '#2a5ab8'],
  marrakech: ['#f8fff8', '#0f8a96', '#8adce0', '#e84a5a'],
  modernista: ['#fff4f8', '#8a4ab8', '#dcb4f0', '#5ac8a0'],
  mercado: ['#fffbe8', '#d83a48', '#ffb0a8', '#3a9ae0'],
  noche: ['#3a4488', '#f4e8c0', '#7a88d8', '#ff8a5a'],
  palacio: ['#fff8dc', '#b8860e', '#ffe08a', '#a81e40'],
};
const skin = (id: string, name: string, hint: string, price: number) => ({ id, name, hint, price, colors: [PALETTES[id]![1], PALETTES[id]![3]] as [string, string] });

export const BAG: BagConfig = {
  title: 'Taller',
  coin: { name: 'escudos', color: '#f0b52b' },
  skinNoun: 'Colecciones',
  skins: [
    skin('lisboa', 'Lisboa', 'El azul de toda la vida', 0),
    skin('sevilla', 'Patio', 'Verde de macetas y naranjos', 120),
    skin('talavera', 'Cocina', 'Como la de la abuela', 280),
    skin('marrakech', 'Zoco', 'Agua fresca en la fuente', 480),
    skin('modernista', 'Terraza', 'Trocitos con mucha curva', 800),
    skin('mercado', 'Mercado', 'Fresas, sardinas y toldos', 1200),
    skin('noche', 'Verbena', 'Se ve mejor con farolillos', 1800),
    skin('palacio', 'Palacio', 'Pan de oro en cada esquina', 2800),
  ],
  upgrades: [
    { id: 'hammer', name: 'Martillo extra', hint: 'Empiezas con uno más', prices: [150, 450] },
    { id: 'turn', name: 'Giro extra', hint: 'Empiezas con uno más', prices: [150, 450] },
    { id: 'swap', name: 'Cambio extra', hint: 'Empiezas con uno más', prices: [200, 600] },
    { id: 'emblem', name: 'Pincel fino', hint: 'Salen más dibujos de encargo', prices: [120, 280, 560, 950] },
    { id: 'coin', name: 'Buena fama', hint: 'Más escudos por encargo', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Coloca 20 piezas', stat: 'placed', goal: 20, reward: 30 },
    { id: 'm2', text: 'Completa 10 líneas', stat: 'lines', goal: 10, reward: 40 },
    { id: 'm3', text: 'Termina un encargo', stat: 'orders', goal: 1, reward: 60 },
    { id: 'm4', text: 'Dos líneas de una vez', stat: 'multi', goal: 2, reward: 60, once: true },
    { id: 'm5', text: 'Recoge 25 dibujos', stat: 'emblems', goal: 25, reward: 80 },
    { id: 'm6', text: 'Racha de 4', stat: 'streak', goal: 4, reward: 110, once: true },
    { id: 'm7', text: 'Llega al encargo 5', stat: 'order', goal: 5, reward: 150, once: true },
    { id: 'm8', text: 'Tres líneas de una vez', stat: 'multi', goal: 3, reward: 200, once: true },
    { id: 'm9', text: 'Usa 10 herramientas', stat: 'tools', goal: 10, reward: 120 },
    { id: 'm10', text: 'Llega al encargo 10', stat: 'order', goal: 10, reward: 400, once: true },
    { id: 'm11', text: 'Completa 800 líneas', stat: 'lines', goal: 800, reward: 500 },
    { id: 'm12', text: 'Consigue 8000 puntos', stat: 'best', goal: 8000, reward: 600, once: true },
  ],
};
