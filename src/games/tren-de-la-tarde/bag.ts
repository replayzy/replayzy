import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taller ferroviario',
  coin: { name: 'billetes', color: '#e5a93b' },
  skinNoun: 'Locomotoras',
  skins: [
    { id: 'tarde', name: 'La Vespertina', hint: 'Sale siempre a las siete', price: 0, colors: ['#c8402e', '#13233a'] },
    { id: 'verde', name: 'Lechuga Exprés', hint: 'Huele a campo recién cortado', price: 120, colors: ['#4f8f45', '#f6e7c6'] },
    { id: 'bala', name: 'Bala Azul', hint: 'Llega antes de salir', price: 280, colors: ['#eef4fa', '#2f7fd8'] },
    { id: 'mina', name: 'Pico y Pala', hint: 'Criada bajo tierra', price: 480, colors: ['#8a6a4a', '#ffc82e'] },
    { id: 'circo', name: 'Gran Carromato', hint: 'Con león en segunda clase', price: 800, colors: ['#e84a8a', '#ffd23f'] },
    { id: 'gato', name: 'Miautren', hint: 'Ronronea en las curvas', price: 1200, colors: ['#ff9a3a', '#3a2a3a'] },
    { id: 'noche', name: 'Coche Cama', hint: 'Silencio, por favor', price: 1800, colors: ['#3a2f7a', '#c8b8ff'] },
    { id: 'oro', name: 'La Real', hint: 'Solo para reinas y ministros', price: 2800, colors: ['#ffc82e', '#8a1e3a'] },
  ],
  upgrades: [
    { id: 'whistle', name: 'Silbato de repuesto', hint: 'Un descarrilamiento más', prices: [400, 1200] },
    { id: 'clock', name: 'Reloj de bolsillo', hint: 'El tiempo lento dura más', prices: [100, 220, 420, 750] },
    { id: 'mail', name: 'Saca grande', hint: 'El correo espera más y paga más', prices: [110, 240, 460, 800] },
    { id: 'plow', name: 'Quitapiedras', hint: 'Empiezas cada línea con pala', prices: [500, 1300] },
    { id: 'fare', name: 'Revisor atento', hint: 'Más billetes por viajero', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Recoge 10 viajeros', stat: 'people', goal: 10, reward: 30 },
    { id: 'm2', text: 'Termina la primera línea', stat: 'lines', goal: 1, reward: 50 },
    { id: 'm3', text: 'Recoge 3 sacas de correo', stat: 'mail', goal: 3, reward: 60 },
    { id: 'm4', text: 'Cruza un túnel 5 veces', stat: 'tunnels', goal: 5, reward: 60 },
    { id: 'm5', text: 'Llega a la costa', stat: 'line', goal: 2, reward: 70, once: true },
    { id: 'm6', text: 'Llega con 12 vagones', stat: 'cars', goal: 12, reward: 120, once: true },
    { id: 'm7', text: 'Llega a la montaña', stat: 'line', goal: 3, reward: 140, once: true },
    { id: 'm8', text: 'Llega a la ciudad', stat: 'line', goal: 4, reward: 220, once: true },
    { id: 'm9', text: 'Una línea sin descarrilar', stat: 'clean', goal: 1, reward: 80 },
    { id: 'm10', text: 'Llega con 20 vagones', stat: 'cars', goal: 20, reward: 350, once: true },
    { id: 'm11', text: 'Recoge 1000 viajeros', stat: 'people', goal: 1000, reward: 600 },
    { id: 'm12', text: 'Termina 40 líneas', stat: 'lines', goal: 40, reward: 500 },
  ],
};
