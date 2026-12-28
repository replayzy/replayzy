import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Hangar',
  coin: { name: 'créditos', color: '#d9a441' },
  skinNoun: 'Naves',
  skins: [
    { id: 'aguila', name: 'Águila', hint: 'Aluminio y lámina dorada', price: 0, colors: ['#b4b2ac', '#d9a441'] },
    { id: 'platillo', name: 'Cóndor', hint: 'Blanco polar y cobre', price: 120, colors: ['#e6e4de', '#b8683a'] },
    { id: 'tetera', name: 'Halcón', hint: 'Rojo de rescate', price: 280, colors: ['#a8392b', '#c9c6be'] },
    { id: 'abeja', name: 'Milano', hint: 'Amarillo de obra y grafito', price: 480, colors: ['#d8a52a', '#4b4a48'] },
    { id: 'submarino', name: 'Albatros', hint: 'Azul de la primera tripulación', price: 800, colors: ['#2f557d', '#cfcdc6'] },
    { id: 'calabaza', name: 'Gavilán', hint: 'Naranja de alta visibilidad', price: 1200, colors: ['#cf6426', '#d9a441'] },
    { id: 'cohete', name: 'Cuervo', hint: 'Recubrimiento térmico negro', price: 1800, colors: ['#2b2c2f', '#9a6a3a'] },
    { id: 'corona', name: 'Fénix', hint: 'Chapada en oro, para comandantes', price: 2800, colors: ['#d6a848', '#e8bb52'] },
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
