import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Atención al cliente',
  coin: { name: 'cupones', color: '#ffe100' },
  skinNoun: 'Clientes',
  skins: [
    { id: 'abuela', name: 'Abuela Pilar', hint: 'Ha venido a por ofertas', price: 0, colors: ['#b85aa8', '#e8e8f0'] },
    { id: 'peque', name: 'Nico', hint: 'Solo quería una chocolatina', price: 120, colors: ['#3f9fe8', '#ffd23f'] },
    { id: 'chef', name: 'Chef Bernardo', hint: 'Le falta un tomate', price: 280, colors: ['#ffffff', '#e8392f'] },
    { id: 'perro', name: 'Croqueta', hint: 'Los perros no pueden entrar', price: 480, colors: ['#d89a5a', '#4fb86a'] },
    { id: 'ninja', name: 'Cajera Ninja', hint: 'Nadie la ve reponer', price: 800, colors: ['#2a2f45', '#e8392f'] },
    { id: 'astronauta', name: 'Comandante Luna', hint: 'Allí arriba no hay pan', price: 1200, colors: ['#eef2ff', '#ff8a2e'] },
    { id: 'dino', name: 'Rexi', hint: 'No llega a los estantes', price: 1800, colors: ['#4fc06a', '#ffe04a'] },
    { id: 'rey', name: 'Rey Descuento', hint: 'Dueño de medio supermercado', price: 2800, colors: ['#c8302a', '#ffd23f'] },
  ],
  upgrades: [
    { id: 'wheels', name: 'Ruedas engrasadas', hint: 'Cambias de pasillo más rápido', prices: [90, 200, 400, 700] },
    { id: 'patience', name: 'Paciencia', hint: 'Aguantas un golpe más', prices: [400, 1200] },
    { id: 'magnet', name: 'Imán de nevera', hint: 'El imán dura más', prices: [100, 220, 420, 750] },
    { id: 'rocket', name: 'Refresco agitado', hint: 'El cohete dura más', prices: [110, 240, 460, 800] },
    { id: 'coupon', name: 'Tarjeta club', hint: 'Más cupones por lista', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Completa 1 lista', stat: 'lists', goal: 1, reward: 30 },
    { id: 'm2', text: 'Coge 20 productos de la lista', stat: 'goods', goal: 20, reward: 40 },
    { id: 'm3', text: 'Salta 8 obstáculos', stat: 'jumps', goal: 8, reward: 50 },
    { id: 'm4', text: 'Junta 60 cupones', stat: 'coupons', goal: 60, reward: 60 },
    { id: 'm5', text: 'Llega a los congelados', stat: 'place', goal: 1, reward: 80, once: true },
    { id: 'm6', text: 'Coge 4 refrescos cohete', stat: 'rockets', goal: 4, reward: 90 },
    { id: 'm7', text: '4 listas en una compra', stat: 'lists', goal: 4, reward: 130, once: true },
    { id: 'm8', text: 'Llega a la juguetería', stat: 'place', goal: 2, reward: 200, once: true },
    { id: 'm9', text: 'Completa una lista sin errores', stat: 'clean', goal: 1, reward: 120 },
    { id: 'm10', text: 'Llega al jardín', stat: 'place', goal: 3, reward: 350, once: true },
    { id: 'm11', text: 'Completa 60 listas', stat: 'lists', goal: 60, reward: 500 },
    { id: 'm12', text: 'Junta 2000 cupones', stat: 'coupons', goal: 2000, reward: 600 },
  ],
};
