import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Hangar',
  coin: { name: 'créditos', color: '#5dff8f' },
  skinNoun: 'Naves',
  skins: [
    { id: 'aguila', name: 'Águila', hint: 'La de los libros de historia', price: 0, colors: ['#f0ece0', '#f0b52b'] },
    { id: 'platillo', name: 'Platillo', hint: 'Prestado, no robado', price: 120, colors: ['#8ad8c8', '#7a4cf0'] },
    { id: 'tetera', name: 'La Tetera', hint: 'Silba al despegar', price: 280, colors: ['#e8606a', '#fff0e0'] },
    { id: 'abeja', name: 'Abejorro', hint: 'Zumba un poquito', price: 480, colors: ['#ffc82e', '#2a2430'] },
    { id: 'submarino', name: 'Amarillo 4', hint: 'Se equivocó de océano', price: 800, colors: ['#ffb02e', '#3a8ae0'] },
    { id: 'calabaza', name: 'Carroza', hint: 'Vuelve antes de medianoche', price: 1200, colors: ['#ff8a2a', '#4a9a4a'] },
    { id: 'cohete', name: 'Cohete Pepe', hint: 'Dibujado por un niño de seis años', price: 1800, colors: ['#e8404a', '#ffffff'] },
    { id: 'corona', name: 'Sol Naciente', hint: 'Solo para comandantes', price: 2800, colors: ['#ffc82e', '#fff3c0'] },
  ],
  upgrades: [
    { id: 'fuel', name: 'Depósito', hint: 'El combustible dura más', prices: [80, 180, 360, 650] },
    { id: 'power', name: 'Motor', hint: 'Frenas con más fuerza', prices: [100, 220, 420, 750] },
    { id: 'legs', name: 'Amortiguadores', hint: 'Aguantas tomas más bruscas', prices: [100, 220, 420, 750] },
    { id: 'hull', name: 'Blindaje', hint: 'Un golpe más de margen', prices: [300, 900] },
    { id: 'pay', name: 'Contrato', hint: 'Más créditos por rescate', prices: [120, 280, 560] },
  ],
  missions: [
    { id: 'm1', text: 'Rescata a 2 astronautas', stat: 'crew', goal: 2, reward: 30 },
    { id: 'm2', text: 'Coge 6 cristales', stat: 'gems', goal: 6, reward: 40 },
    { id: 'm3', text: 'Aterriza muy suave 3 veces', stat: 'soft', goal: 3, reward: 50 },
    { id: 'm4', text: 'Acaba una misión sin un rasguño', stat: 'clean', goal: 1, reward: 60 },
    { id: 'm5', text: 'Llega a Marte', stat: 'moon', goal: 2, reward: 80, once: true },
    { id: 'm6', text: 'Tres estrellas en 5 misiones', stat: 'perfect', goal: 5, reward: 150 },
    { id: 'm7', text: 'Llega a Europa', stat: 'moon', goal: 3, reward: 160, once: true },
    { id: 'm8', text: 'Esquiva 40 meteoritos', stat: 'dodged', goal: 40, reward: 140 },
    { id: 'm9', text: 'Llega a Titán', stat: 'moon', goal: 4, reward: 250, once: true },
    { id: 'm10', text: 'Termina El último rescate', stat: 'final', goal: 1, reward: 400 },
    { id: 'm11', text: 'Rescata a 100 astronautas', stat: 'crew', goal: 100, reward: 500 },
    { id: 'm12', text: 'Aterriza muy suave 60 veces', stat: 'soft', goal: 60, reward: 500 },
  ],
};
