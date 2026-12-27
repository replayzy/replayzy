import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'La portería',
  coin: { name: 'llaves', color: '#ffcf4a' },
  skinNoun: 'Uniformes',
  skins: [
    { id: 'sereno', name: 'Sereno', hint: 'Gorra, farol y mucha calma', price: 0, colors: ['#3a4a8a', '#ffcf4a'] },
    { id: 'pijama', name: 'En pijama', hint: 'También tiene sueño', price: 120, colors: ['#8ac8f0', '#ffffff'] },
    { id: 'cartero', name: 'Cartero', hint: 'Llama siempre dos veces', price: 280, colors: ['#f0b82a', '#2a4a8a'] },
    { id: 'chef', name: 'Cocinero', hint: 'La cena era a las nueve', price: 480, colors: ['#ffffff', '#e84a4a'] },
    { id: 'pirata', name: 'Pirata', hint: 'Al abordaje del portal', price: 800, colors: ['#2a2438', '#e8e0d0'] },
    { id: 'mago', name: 'Mago', hint: 'Apaga las luces con un gesto', price: 1200, colors: ['#6a3ad0', '#ffe06a'] },
    { id: 'astro', name: 'Astronauta', hint: 'Silencio espacial', price: 1800, colors: ['#e8eef8', '#ff8a3a'] },
    { id: 'rey', name: 'Rey de la noche', hint: 'Presidente de todas las escaleras', price: 2800, colors: ['#c82a4a', '#ffd23f'] },
  ],
  upgrades: [
    { id: 'hint', name: 'Libreta del portero', hint: 'Una pista más en cada portal', prices: [150, 380, 760] },
    { id: 'coin', name: 'Aguinaldo', hint: 'Más llaves por portal', prices: [120, 280, 560, 950] },
    { id: 'slack', name: 'Zapatillas de felpa', hint: 'Una llamada más sin perder estrella', prices: [420, 980] },
  ],
  missions: [
    { id: 'm1', text: 'Duerme 2 portales', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Apaga 40 luces', stat: 'off', goal: 40, reward: 60 },
    { id: 'm3', text: 'Consigue 3 portales perfectos', stat: 'perfect', goal: 3, reward: 80 },
    { id: 'm4', text: 'Completa la corrala', stat: 'block', goal: 6, reward: 110, once: true },
    { id: 'm5', text: 'Termina 3 portales sin pistas', stat: 'solo', goal: 3, reward: 100 },
    { id: 'm6', text: 'Completa las azoteas', stat: 'block', goal: 12, reward: 170, once: true },
    { id: 'm7', text: 'Llama a 10 vecinos especiales', stat: 'odd', goal: 10, reward: 130 },
    { id: 'm8', text: 'Completa los tendederos', stat: 'block', goal: 18, reward: 220, once: true },
    { id: 'm9', text: 'Consigue 12 portales perfectos', stat: 'perfect', goal: 12, reward: 260 },
    { id: 'm10', text: 'Completa la torre', stat: 'block', goal: 24, reward: 300, once: true },
    { id: 'm11', text: 'Completa la nevada', stat: 'block', goal: 30, reward: 380, once: true },
    { id: 'm12', text: 'Duerme al vecindario entero', stat: 'block', goal: 36, reward: 700, once: true },
  ],
};
