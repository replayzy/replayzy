import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El dique',
  coin: { name: 'perlas', color: '#ece4dc' },
  skinNoun: 'Submarinos',
  skins: [
    { id: 'limon', name: 'Explorador', hint: 'Amarillo, como mandan los clásicos', price: 0, colors: ['#d8a020', '#8c9498'] },
    { id: 'pezglobo', name: 'Esfera', hint: 'Se ve todo, hasta lo que no quieres', price: 120, colors: ['#c85424', '#a8ccd4'] },
    { id: 'tiburon', name: 'Aleta', hint: 'Casco fino y alas: vuela bajo el agua', price: 280, colors: ['#4c5c68', '#b0502c'] },
    { id: 'tortuga', name: 'Remolcador', hint: 'Llega tarde, pero llega', price: 480, colors: ['#34543c', '#8c6c34'] },
    { id: 'medusa', name: 'Farero', hint: 'Seis focos para lo más oscuro', price: 800, colors: ['#1f4c54', '#dcdcd4'] },
    { id: 'robot', name: 'Robot de trabajo', hint: 'Resistente al agua, casi seguro', price: 1200, colors: ['#d09424', '#3c4448'] },
    { id: 'narval', name: 'Narval', hint: 'Con sonda polar en la proa', price: 1800, colors: ['#d8dcd8', '#1c3c5c'] },
    { id: 'dorado', name: 'Latón', hint: 'Remachado a mano, como hace siglo y medio', price: 2800, colors: ['#a87c3c', '#c89c54'] },
  ],
  upgrades: [
    { id: 'tank', name: 'Bombona grande', hint: 'El aire dura más', prices: [120, 260, 500, 850, 1300] },
    { id: 'hull', name: 'Casco doble', hint: 'Aguantas un golpe más', prices: [400, 1100] },
    { id: 'magnet', name: 'Sonar', hint: 'Atrae perlas desde más lejos', prices: [100, 220, 420, 750] },
    { id: 'torpedo', name: 'Torpedos', hint: 'Cada caja trae más', prices: [90, 200, 400, 700] },
    { id: 'luck', name: 'Mapa del tesoro', hint: 'Más cofres por el camino', prices: [150, 320, 600] },
  ],
  missions: [
    { id: 'm1', text: 'Coge 25 perlas', stat: 'pearls', goal: 25, reward: 30 },
    { id: 'm2', text: 'Llega a 120 metros', stat: 'metres', goal: 120, reward: 40, once: true },
    { id: 'm3', text: 'Abre 2 cofres', stat: 'chests', goal: 2, reward: 50 },
    { id: 'm4', text: 'Lanza 12 torpedos', stat: 'shots', goal: 12, reward: 60 },
    { id: 'm5', text: 'Llega al naufragio', stat: 'place', goal: 1, reward: 80, once: true },
    { id: 'm6', text: 'Revienta 10 minas', stat: 'booms', goal: 10, reward: 90 },
    { id: 'm7', text: '60 perlas en una inmersión', stat: 'pearls', goal: 60, reward: 120, once: true },
    { id: 'm8', text: 'Llega al abismo', stat: 'place', goal: 2, reward: 180, once: true },
    { id: 'm9', text: 'Junta 600 perlas', stat: 'pearls', goal: 600, reward: 250 },
    { id: 'm10', text: 'Llega a la ciudad hundida', stat: 'place', goal: 3, reward: 350, once: true },
    { id: 'm11', text: 'Abre 40 cofres', stat: 'chests', goal: 40, reward: 400 },
    { id: 'm12', text: 'Llega a 1500 metros', stat: 'metres', goal: 1500, reward: 600, once: true },
  ],
};
