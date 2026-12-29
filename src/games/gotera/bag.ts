import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Caja de herramientas',
  coin: { name: 'tuercas', color: '#b89c68' },
  skinNoun: 'Materiales',
  skins: [
    { id: 'gorra', name: 'Cobre', hint: 'Lo de toda la vida', price: 0, colors: ['#c87c54', '#7c4830'] },
    { id: 'pato', name: 'Latón', hint: 'Brilla hasta con poca luz', price: 120, colors: ['#d0a850', '#7c602c'] },
    { id: 'buzo', name: 'Acero inoxidable', hint: 'Ni una mancha, ni con los años', price: 280, colors: ['#b8bcc0', '#646c70'] },
    { id: 'chef', name: 'Esmalte blanco', hint: 'Como en las cocinas de antes', price: 480, colors: ['#ece8dc', '#a8a498'] },
    { id: 'capitan', name: 'Bronce marino', hint: 'Aguanta la sal sin quejarse', price: 800, colors: ['#9c6c3c', '#583c20'] },
    { id: 'flor', name: 'Cobre viejo', hint: 'Verde por la lluvia y el tiempo', price: 1200, colors: ['#6ca490', '#3c6458'] },
    { id: 'lava', name: 'Acero templado', hint: 'Azulado por el soplete', price: 1800, colors: ['#587ca4', '#34485c'] },
    { id: 'hielo', name: 'Cromo', hint: 'Un espejo en cada junta', price: 2800, colors: ['#e8eef0', '#8c989c'] },
  ],
  upgrades: [
    { id: 'key', name: 'Llave maestra', hint: 'Arregla un tubo más por plano', prices: [150, 400, 850] },
    { id: 'torch', name: 'Soplete', hint: 'Un tubo ya viene soldado en su sitio', prices: [180, 460] },
    { id: 'care', name: 'Buen pulso', hint: 'Un giro más de margen para las tres estrellas', prices: [120, 300, 650] },
    { id: 'coin', name: 'Imán', hint: 'Más tuercas por plano', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Arregla 2 planos', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Lleva agua a 10 salidas', stat: 'guests', goal: 10, reward: 40 },
    { id: 'm3', text: 'Consigue 3 estrellas en 2 planos', stat: 'perfect', goal: 2, reward: 60 },
    { id: 'm4', text: 'Termina el cuarto de baño', stat: 'plan', goal: 6, reward: 100, once: true },
    { id: 'm5', text: 'Arregla un plano sin la llave maestra', stat: 'clean', goal: 1, reward: 50 },
    { id: 'm6', text: 'Gira 6 engranajes', stat: 'gears', goal: 6, reward: 70 },
    { id: 'm7', text: 'Termina la cocina', stat: 'plan', goal: 12, reward: 160, once: true },
    { id: 'm8', text: 'Consigue 3 estrellas en 8 planos', stat: 'perfect', goal: 8, reward: 200 },
    { id: 'm9', text: 'Termina el jardín', stat: 'plan', goal: 18, reward: 220, once: true },
    { id: 'm10', text: 'Lleva agua a 150 salidas', stat: 'guests', goal: 150, reward: 250 },
    { id: 'm11', text: 'Termina el barco', stat: 'plan', goal: 24, reward: 320, once: true },
    { id: 'm12', text: 'Arregla el Gran Depósito', stat: 'plan', goal: 30, reward: 600, once: true },
  ],
};
