import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Barra del chef',
  coin: { name: 'yenes', color: '#f0b52b' },
  skinNoun: 'Chefs',
  skins: [
    { id: 'maki', name: 'Maki', hint: 'Se come lo que sobra', price: 0, colors: ['#f4ecd8', '#ffffff'] },
    { id: 'panda', name: 'Bao', hint: 'Prefiere el bambú, pero cumple', price: 120, colors: ['#ffffff', '#2a2a38'] },
    { id: 'kappa', name: 'Kappa', hint: 'Lo que sea por un pepino', price: 280, colors: ['#5ab86a', '#c8f08a'] },
    { id: 'zorro', name: 'Inari', hint: 'Desaparece cuando hay que fregar', price: 480, colors: ['#ffffff', '#ff5a4a'] },
    { id: 'pulpo', name: 'Takoyaki', hint: 'Ocho brazos, un cuchillo', price: 800, colors: ['#e8607a', '#ff9ad0'] },
    { id: 'oni', name: 'Onigiro', hint: 'Más bueno que el arroz', price: 1200, colors: ['#4a7ae0', '#8ad8ff'] },
    { id: 'samurai', name: 'Doña Katana', hint: 'Corta antes de que salten', price: 1800, colors: ['#c23525', '#ffd23f'] },
    { id: 'dorado', name: 'Gato de la suerte', hint: 'Saluda a los clientes', price: 2800, colors: ['#ffc82e', '#fff0a0'] },
  ],
  upgrades: [
    { id: 'edge', name: 'Hoja ancha', hint: 'Cortas desde un poco más lejos', prices: [100, 220, 420, 750] },
    { id: 'lives', name: 'Cliente paciente', hint: 'Una vida más', prices: [400, 1200] },
    { id: 'gold', name: 'Buen cebo', hint: 'Salen más especiales', prices: [120, 280, 560, 950] },
    { id: 'tip', name: 'Bote de propinas', hint: 'Más yenes por comanda', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Corta 40 piezas', stat: 'cuts', goal: 40, reward: 30 },
    { id: 'm2', text: 'Sirve 3 comandas', stat: 'orders', goal: 3, reward: 40 },
    { id: 'm3', text: 'Corta 3 de un trazo', stat: 'stroke', goal: 3, reward: 50, once: true },
    { id: 'm4', text: 'Caza un koi dorado', stat: 'koi', goal: 1, reward: 60 },
    { id: 'm5', text: 'Corta 5 de un trazo', stat: 'stroke', goal: 5, reward: 110, once: true },
    { id: 'm6', text: 'Vence a un atún gigante', stat: 'tuna', goal: 1, reward: 100 },
    { id: 'm7', text: 'Sirve 8 comandas en una partida', stat: 'served', goal: 8, reward: 180, once: true },
    { id: 'm8', text: 'Corta 7 de un trazo', stat: 'stroke', goal: 7, reward: 250, once: true },
    { id: 'm9', text: 'Llega al lago nevado', stat: 'place', goal: 4, reward: 300, once: true },
    { id: 'm10', text: 'Vence a 10 atunes', stat: 'tuna', goal: 10, reward: 350 },
    { id: 'm11', text: 'Consigue 1500 puntos', stat: 'best', goal: 1500, reward: 500, once: true },
    { id: 'm12', text: 'Corta 4000 piezas', stat: 'cuts', goal: 4000, reward: 600 },
  ],
};
