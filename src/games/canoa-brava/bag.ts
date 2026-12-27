import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El embarcadero',
  coin: { name: 'truchas', color: '#ff9a6a' },
  skinNoun: 'Remeros',
  skins: [
    { id: 'castor', name: 'Dientón', hint: 'La canoa la ha hecho él, a bocados', price: 0, colors: ['#8a5430', '#c8402a'] },
    { id: 'rana', name: 'Croaqui', hint: 'Si vuelca, le da igual', price: 120, colors: ['#4fb84a', '#ffd23f'] },
    { id: 'alce', name: 'Alce Alfredo', hint: 'No cabe bajo los puentes', price: 280, colors: ['#9a6a42', '#2f7fb8'] },
    { id: 'mapache', name: 'Antifaz', hint: 'Esa canoa no es suya', price: 480, colors: ['#8a8f98', '#5a4a9a'] },
    { id: 'panda', name: 'Bambú', hint: 'Rema con la merienda', price: 800, colors: ['#ffffff', '#3f9a5a'] },
    { id: 'cocodrilo', name: 'Coco', hint: 'Los del río son primos suyos', price: 1200, colors: ['#3f8a4a', '#ff8a2e'] },
    { id: 'vikinga', name: 'Astrid', hint: 'Se equivocó de fiordo', price: 1800, colors: ['#ffd87a', '#c8402a'] },
    { id: 'yeti', name: 'Copito', hint: 'Baja a la playa cada verano', price: 2800, colors: ['#d8f0ff', '#2f9fd8'] },
  ],
  upgrades: [
    { id: 'paddle', name: 'Remo ligero', hint: 'Giras con más nervio', prices: [100, 220, 420, 750] },
    { id: 'hull', name: 'Canoa de roble', hint: 'Aguantas un golpe más', prices: [400, 1200] },
    { id: 'net', name: 'Salabre', hint: 'Pescas desde más lejos', prices: [90, 200, 400, 700] },
    { id: 'turbo', name: 'Corriente a favor', hint: 'El turbo dura más', prices: [110, 240, 460, 800] },
    { id: 'shield', name: 'Flotadores', hint: 'Más flotadores por el río', prices: [140, 300, 600, 1000] },
  ],
  missions: [
    { id: 'm1', text: 'Baja 150 metros', stat: 'metres', goal: 150, reward: 30, once: true },
    { id: 'm2', text: 'Pesca 20 truchas', stat: 'fish', goal: 20, reward: 40 },
    { id: 'm3', text: 'Salta 3 cascadas', stat: 'falls', goal: 3, reward: 50 },
    { id: 'm4', text: 'Pasa por 8 puertas', stat: 'gates', goal: 8, reward: 60 },
    { id: 'm5', text: 'Llega al cañón', stat: 'place', goal: 1, reward: 80, once: true },
    { id: 'm6', text: 'Coge 6 turbos', stat: 'turbos', goal: 6, reward: 90 },
    { id: 'm7', text: '40 truchas en una bajada', stat: 'fish', goal: 40, reward: 130, once: true },
    { id: 'm8', text: 'Encadena 5 puertas', stat: 'streak', goal: 5, reward: 150, once: true },
    { id: 'm9', text: 'Llega a la jungla', stat: 'place', goal: 2, reward: 200, once: true },
    { id: 'm10', text: 'Salta 40 cascadas', stat: 'falls', goal: 40, reward: 300 },
    { id: 'm11', text: 'Llega al glaciar', stat: 'place', goal: 3, reward: 400, once: true },
    { id: 'm12', text: 'Baja 2500 metros', stat: 'metres', goal: 2500, reward: 700, once: true },
  ],
};
