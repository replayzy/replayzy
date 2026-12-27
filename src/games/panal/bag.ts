import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Colmena de Zumbi',
  coin: { name: 'gotas de miel', color: '#e8900a' },
  skinNoun: 'Abejas',
  skins: [
    { id: 'clasica', name: 'Zumbi', hint: 'Rayas de toda la vida', price: 0, colors: ['#ffc62a', '#3d2205'] },
    { id: 'flor', name: 'Florista', hint: 'Siempre lleva una margarita', price: 120, colors: ['#ff9ac4', '#7a2a54'] },
    { id: 'aviadora', name: 'Aviadora', hint: 'Gafas, bufanda y despegue', price: 280, colors: ['#e8a85a', '#6a3a1c'] },
    { id: 'menta', name: 'Mentolada', hint: 'Zumba más fresco', price: 480, colors: ['#8ae8c0', '#1c5a4a'] },
    { id: 'detective', name: 'Detective', hint: 'Deduce antes de picar', price: 800, colors: ['#d8b078', '#3a2a20'] },
    { id: 'abejorro', name: 'Abejorro', hint: 'Más grande, más blandito', price: 1200, colors: ['#ff9a2a', '#1c1420'] },
    { id: 'noche', name: 'Luciérnaga', hint: 'Prima lejana con luz propia', price: 1800, colors: ['#b8ff5a', '#2a2a5a'] },
    { id: 'reina', name: 'La Reina', hint: 'Toda la colmena la obedece', price: 2800, colors: ['#ffd23f', '#8a1f4a'] },
  ],
  upgrades: [
    { id: 'scout', name: 'Exploradora', hint: 'Una pista más en cada panal', prices: [150, 380, 800] },
    { id: 'suit', name: 'Traje de apicultora', hint: 'Aguantas un picotazo más', prices: [350, 950] },
    { id: 'jar', name: 'Más tarros', hint: 'Hay más miel escondida en las celdas', prices: [120, 300, 650] },
    { id: 'coin', name: 'Flor doble', hint: 'Más gotas por panal', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Termina 2 panales', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Encuentra 5 tarros de miel', stat: 'jars', goal: 5, reward: 40 },
    { id: 'm3', text: 'Destapa 100 celdas', stat: 'cells', goal: 100, reward: 50 },
    { id: 'm4', text: 'Termina un panal sin picotazos', stat: 'clean', goal: 1, reward: 60 },
    { id: 'm5', text: 'Termina la pradera', stat: 'hive', goal: 5, reward: 100, once: true },
    { id: 'm6', text: 'Termina 3 panales sin la exploradora', stat: 'alone', goal: 3, reward: 100 },
    { id: 'm7', text: 'Termina el naranjal', stat: 'hive', goal: 10, reward: 160, once: true },
    { id: 'm8', text: 'Termina 8 panales sin picotazos', stat: 'clean', goal: 8, reward: 200 },
    { id: 'm9', text: 'Termina el campo de lavanda', stat: 'hive', goal: 15, reward: 220, once: true },
    { id: 'm10', text: 'Destapa 1500 celdas', stat: 'cells', goal: 1500, reward: 300 },
    { id: 'm11', text: 'Termina el bosque', stat: 'hive', goal: 20, reward: 320, once: true },
    { id: 'm12', text: 'Prueba la jalea real', stat: 'hive', goal: 25, reward: 600, once: true },
  ],
};
