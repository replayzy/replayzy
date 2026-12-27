import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Caja de herramientas',
  coin: { name: 'tuercas', color: '#c8963a' },
  skinNoun: 'Uniformes',
  skins: [
    { id: 'gorra', name: 'De guardia', hint: 'Gorra roja y manos a la obra', price: 0, colors: ['#59c8ff', '#e5484d'] },
    { id: 'pato', name: 'Flotador', hint: 'Por si la cosa se inunda', price: 120, colors: ['#ffd84a', '#ff9a2a'] },
    { id: 'buzo', name: 'Buceo', hint: 'Baja hasta la última junta', price: 280, colors: ['#ff8a3a', '#2a4a7a'] },
    { id: 'chef', name: 'Cocina', hint: 'Para arreglar la sopa', price: 480, colors: ['#ffffff', '#e5484d'] },
    { id: 'capitan', name: 'Capitanía', hint: 'Ningún barco le hace agua', price: 800, colors: ['#2a5ab0', '#ffd84a'] },
    { id: 'flor', name: 'Rocío', hint: 'La gota de la mañana', price: 1200, colors: ['#ff8ac0', '#5ac86a'] },
    { id: 'lava', name: 'Agua hirviendo', hint: '¡Cuidado, que quema!', price: 1800, colors: ['#ff6a4a', '#ffd84a'] },
    { id: 'hielo', name: 'Bajo cero', hint: 'Una gota muy fría', price: 2800, colors: ['#d8f8ff', '#4ab8e8'] },
  ],
  upgrades: [
    { id: 'key', name: 'Llave maestra', hint: 'Arregla un tubo más por plano', prices: [150, 400, 850] },
    { id: 'torch', name: 'Soplete', hint: 'Un tubo ya viene soldado en su sitio', prices: [180, 460] },
    { id: 'care', name: 'Buen pulso', hint: 'Un giro más de margen para las tres estrellas', prices: [120, 300, 650] },
    { id: 'coin', name: 'Imán', hint: 'Más tuercas por plano', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Arregla 2 planos', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Sirve agua a 10 clientes', stat: 'guests', goal: 10, reward: 40 },
    { id: 'm3', text: 'Consigue 3 estrellas en 2 planos', stat: 'perfect', goal: 2, reward: 60 },
    { id: 'm4', text: 'Termina el cuarto de baño', stat: 'plan', goal: 6, reward: 100, once: true },
    { id: 'm5', text: 'Arregla un plano sin la llave maestra', stat: 'clean', goal: 1, reward: 50 },
    { id: 'm6', text: 'Gira 6 engranajes', stat: 'gears', goal: 6, reward: 70 },
    { id: 'm7', text: 'Termina la cocina', stat: 'plan', goal: 12, reward: 160, once: true },
    { id: 'm8', text: 'Consigue 3 estrellas en 8 planos', stat: 'perfect', goal: 8, reward: 200 },
    { id: 'm9', text: 'Termina el jardín', stat: 'plan', goal: 18, reward: 220, once: true },
    { id: 'm10', text: 'Sirve agua a 150 clientes', stat: 'guests', goal: 150, reward: 250 },
    { id: 'm11', text: 'Termina el barco', stat: 'plan', goal: 24, reward: 320, once: true },
    { id: 'm12', text: 'Arregla el Gran Depósito', stat: 'plan', goal: 30, reward: 600, once: true },
  ],
};
