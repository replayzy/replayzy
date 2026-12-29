import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El embarcadero',
  coin: { name: 'truchas', color: '#c8a890' },
  skinNoun: 'Remeros',
  skins: [
    { id: 'castor', name: 'Irene', hint: 'Canoa de cedro hecha a mano', price: 0, colors: ['#b87a44', '#b8402a'] },
    { id: 'rana', name: 'Nico', hint: 'Empezó en el canal de su pueblo', price: 120, colors: ['#a8b438', '#24282a'] },
    { id: 'alce', name: 'Bruno', hint: 'Tres semanas de río sin ver a nadie', price: 280, colors: ['#7c2a20', '#c8a878'] },
    { id: 'mapache', name: 'Vera', hint: 'Fibra de carbono y pocas palabras', price: 480, colors: ['#1c1e22', '#8c9094'] },
    { id: 'panda', name: 'Kenji', hint: 'Aprendió en los ríos de Shikoku', price: 800, colors: ['#e0dcd0', '#2c5c44'] },
    { id: 'cocodrilo', name: 'Rita', hint: 'Guía en los rápidos más bravos', price: 1200, colors: ['#c8682c', '#d0982c'] },
    { id: 'vikinga', name: 'Astrid', hint: 'Se equivocó de fiordo', price: 1800, colors: ['#8c5c34', '#34506c'] },
    { id: 'yeti', name: 'Pol', hint: 'Baja ríos helados en pleno invierno', price: 2800, colors: ['#3c84a4', '#e0e8ec'] },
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
