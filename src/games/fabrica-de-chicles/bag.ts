import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Oficina de pedidos',
  coin: { name: 'fichas', color: '#dcaa4c' },
  skinNoun: 'Plantilla',
  skins: [
    { id: 'goma', name: 'Maquinista', hint: 'Lleva la fábrica desde siempre', price: 0, colors: ['#284460', '#8c2420'] },
    { id: 'menta', name: 'Laboratorio', hint: 'Prueba cada sabor antes que nadie', price: 120, colors: ['#d0d0c8', '#2c5c50'] },
    { id: 'oso', name: 'Caldera', hint: 'Trabaja junto al cobre caliente', price: 280, colors: ['#8c5024', '#54504c'] },
    { id: 'payaso', name: 'Reparto', hint: 'Conoce todos los quioscos', price: 480, colors: ['#d0c8b8', '#8c2c28'] },
    { id: 'robot', name: 'Mantenimiento', hint: 'Escucha un engranaje y sabe qué le pasa', price: 800, colors: ['#6c7478', '#c07c24'] },
    { id: 'hada', name: 'Obrador', hint: 'Remueve el azúcar a mano', price: 1200, colors: ['#e0d8cc', '#94525c'] },
    { id: 'mago', name: 'Fórmulas', hint: 'Guarda la receta del regaliz', price: 1800, colors: ['#201c24', '#5c3c70'] },
    { id: 'magnate', name: 'Dirección', hint: 'Empezó vendiendo en la esquina', price: 2800, colors: ['#54182c', '#c8a04c'] },
  ],
  upgrades: [
    { id: 'aim', name: 'Mira láser', hint: 'La guía llega más lejos', prices: [90, 200, 400, 700] },
    { id: 'jam', name: 'Techo firme', hint: 'Un fallo más antes de que baje', prices: [400, 1200] },
    { id: 'bomb', name: 'Polvorín', hint: 'Las bombas llegan antes', prices: [250, 700] },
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
