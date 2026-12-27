import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Furgoneta de Berta',
  coin: { name: 'propinas', color: '#ffcc00' },
  skinNoun: 'Uniformes',
  skins: [
    { id: 'gorra', name: 'Gorra azul', hint: 'El uniforme de la empresa', price: 0, colors: ['#9ab0c8', '#0057a8'] },
    { id: 'casco', name: 'Casco', hint: 'Por si se cae la lámpara', price: 120, colors: ['#a8b8b0', '#ffcc00'] },
    { id: 'jardinera', name: 'Jardinera', hint: 'También traslada macetas', price: 280, colors: ['#8ac0a0', '#e8604a'] },
    { id: 'verano', name: 'Agosto', hint: 'Mudanza con chanclas', price: 480, colors: ['#ffb8c8', '#22a0b0'] },
    { id: 'detective', name: 'Detective', hint: '¿Dónde está el mando?', price: 800, colors: ['#b0a090', '#6a4a34'] },
    { id: 'chef', name: 'Chef', hint: 'La cocina, lo primero', price: 1200, colors: ['#d0c8e0', '#ffffff'] },
    { id: 'astronauta', name: 'Astronauta', hint: 'Mudanzas a la Luna', price: 1800, colors: ['#8a9ae8', '#f4f6fa'] },
    { id: 'dorada', name: 'Empleada del año', hint: 'Cien pisos sin un rasguño', price: 2800, colors: ['#ffd23f', '#b03a6a'] },
  ],
  upgrades: [
    { id: 'hint', name: 'Manual', hint: 'Una ayuda más en cada piso', prices: [150, 380, 800] },
    { id: 'back', name: 'Buena espalda', hint: 'Más pasos de margen para las estrellas', prices: [140, 320, 640] },
    { id: 'shoes', name: 'Zapatillas', hint: 'Berta anda más deprisa', prices: [90, 220] },
    { id: 'coin', name: 'Clientes majos', hint: 'Más propina por piso', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Amuebla 2 pisos', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Coloca 10 muebles', stat: 'placed', goal: 10, reward: 50 },
    { id: 'm3', text: 'Consigue 3 estrellas en un piso', stat: 'clean', goal: 1, reward: 60 },
    { id: 'm4', text: 'Completa el pisito', stat: 'house', goal: 6, reward: 100, once: true },
    { id: 'm5', text: 'Coloca 4 sofás', stat: 'sofas', goal: 4, reward: 110 },
    { id: 'm6', text: 'Completa el adosado', stat: 'house', goal: 12, reward: 160, once: true },
    { id: 'm7', text: 'Resbala 25 casillas con un mueble', stat: 'slides', goal: 25, reward: 160 },
    { id: 'm8', text: 'Completa la casa vieja', stat: 'house', goal: 18, reward: 200, once: true },
    { id: 'm9', text: 'Consigue 3 estrellas en 10 pisos', stat: 'clean', goal: 10, reward: 260 },
    { id: 'm10', text: 'Completa el hotel', stat: 'house', goal: 24, reward: 280, once: true },
    { id: 'm11', text: 'Completa el museo', stat: 'house', goal: 30, reward: 360, once: true },
    { id: 'm12', text: 'Amuebla el palacio', stat: 'house', goal: 36, reward: 700, once: true },
  ],
};
