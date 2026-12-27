import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Oficina de pedidos',
  coin: { name: 'fichas', color: '#ffc928' },
  skinNoun: 'Maquinistas',
  skins: [
    { id: 'goma', name: 'Goma', hint: 'Lleva la fábrica desde siempre', price: 0, colors: ['#e6213a', '#ffc928'] },
    { id: 'menta', name: 'Doctora Menta', hint: 'Aliento de primera', price: 120, colors: ['#5fd6b0', '#ffffff'] },
    { id: 'oso', name: 'Oso Jefe', hint: 'Se escapó de una bolsa', price: 280, colors: ['#ff8a2a', '#ffd9a0'] },
    { id: 'payaso', name: 'Plop', hint: 'Hace globos con la nariz', price: 480, colors: ['#2bb3e6', '#ff4f8b'] },
    { id: 'robot', name: 'Masca-Tron', hint: 'Mastica a mil por hora', price: 800, colors: ['#a8b8cc', '#57c74a'] },
    { id: 'hada', name: 'Hada Fresa', hint: 'Azúcar en las alas', price: 1200, colors: ['#ff9ad0', '#fff0a0'] },
    { id: 'mago', name: 'Mago Regaliz', hint: 'Desaparece los sabores feos', price: 1800, colors: ['#2a2038', '#9a5be0'] },
    { id: 'magnate', name: 'Don Chicle', hint: 'Empezó vendiendo en la esquina', price: 2800, colors: ['#ffc82e', '#3b1431'] },
  ],
  upgrades: [
    { id: 'aim', name: 'Mira láser', hint: 'La guía llega más lejos', prices: [90, 200, 400, 700] },
    { id: 'jam', name: 'Techo firme', hint: 'Un fallo más antes de que baje', prices: [400, 1200] },
    { id: 'bomb', name: 'Polvorín dulce', hint: 'Las bombas llegan antes', prices: [250, 700] },
    { id: 'bear', name: 'Red de osos', hint: 'Cada oso rescatado vale más', prices: [100, 220, 420, 750] },
    { id: 'coin', name: 'Hucha de cristal', hint: 'Más fichas por pedido', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Rescata 3 osos', stat: 'bears', goal: 3, reward: 30 },
    { id: 'm2', text: 'Explota 60 chicles', stat: 'gums', goal: 60, reward: 40 },
    { id: 'm3', text: 'Completa 2 pedidos', stat: 'orders', goal: 2, reward: 60 },
    { id: 'm4', text: 'Haz caer 6 de golpe', stat: 'fall', goal: 6, reward: 60, once: true },
    { id: 'm5', text: 'Lanza 3 bombas', stat: 'bombs', goal: 3, reward: 70 },
    { id: 'm6', text: 'Racha de 6 aciertos', stat: 'streak', goal: 6, reward: 110, once: true },
    { id: 'm7', text: 'Llega al pedido 5', stat: 'order', goal: 5, reward: 150, once: true },
    { id: 'm8', text: 'Haz caer 15 de golpe', stat: 'fall', goal: 15, reward: 200, once: true },
    { id: 'm9', text: 'Pedido sin ningún fallo', stat: 'clean', goal: 1, reward: 160 },
    { id: 'm10', text: 'Llega al pedido 10', stat: 'order', goal: 10, reward: 400, once: true },
    { id: 'm11', text: 'Rescata 300 osos', stat: 'bears', goal: 300, reward: 500 },
    { id: 'm12', text: 'Explota 6000 chicles', stat: 'gums', goal: 6000, reward: 600 },
  ],
};
