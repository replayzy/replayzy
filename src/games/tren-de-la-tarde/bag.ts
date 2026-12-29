import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taller ferroviario',
  coin: { name: 'billetes', color: '#c89c44' },
  skinNoun: 'Locomotoras',
  skins: [
    { id: 'tarde', name: 'La Vespertina', hint: 'Sale siempre a las siete', price: 0, colors: ['#8c1c18', '#c89c44'] },
    { id: 'verde', name: 'La Campiña', hint: 'Para en todos los pueblos', price: 120, colors: ['#1c4c30', '#d8c890'] },
    { id: 'bala', name: 'Bala Azul', hint: 'Llega antes de salir', price: 280, colors: ['#2c5c94', '#d0d4d4'] },
    { id: 'mina', name: 'Pico y Pala', hint: 'Criada bajo tierra', price: 480, colors: ['#34363a', '#c8942c'] },
    { id: 'circo', name: 'Costa Norte', hint: 'Diésel de largo recorrido', price: 800, colors: ['#246870', '#e0d8c0'] },
    { id: 'gato', name: 'Cercanías 440', hint: 'Eléctrica y silenciosa', price: 1200, colors: ['#c0541c', '#e4e0d4'] },
    { id: 'noche', name: 'Coche Cama', hint: 'Silencio, por favor', price: 1800, colors: ['#1c2848', '#c0a058'] },
    { id: 'oro', name: 'La Real', hint: 'Solo para reinas y ministros', price: 2800, colors: ['#5c1424', '#c89c3c'] },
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
