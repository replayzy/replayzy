import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El dique',
  coin: { name: 'perlas', color: '#fff0f8' },
  skinNoun: 'Submarinos',
  skins: [
    { id: 'limon', name: 'Limón', hint: 'Amarillo, como mandan los clásicos', price: 0, colors: ['#ffc928', '#ff7a4a'] },
    { id: 'pezglobo', name: 'Pez globo', hint: 'Se hincha si le aprietas', price: 120, colors: ['#ff9a4a', '#fff0c8'] },
    { id: 'tiburon', name: 'Aleta', hint: 'Sonríe mucho para ser un tiburón', price: 280, colors: ['#6f8fb8', '#ffffff'] },
    { id: 'tortuga', name: 'Doña Calma', hint: 'Llega tarde, pero llega', price: 480, colors: ['#4fb86a', '#a8733a'] },
    { id: 'medusa', name: 'Farolillo', hint: 'Da luz y algún calambre', price: 800, colors: ['#ff7ad0', '#a8f0ff'] },
    { id: 'robot', name: 'Tuercas', hint: 'Resistente al agua, casi seguro', price: 1200, colors: ['#8a98a8', '#4affc8'] },
    { id: 'narval', name: 'Narval', hint: 'El unicornio que sabe nadar', price: 1800, colors: ['#8fd0f0', '#fff3c8'] },
    { id: 'dorado', name: 'Nemo de Oro', hint: 'Pesa muchísimo, no preguntes', price: 2800, colors: ['#ffd23f', '#a86a1f'] },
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
