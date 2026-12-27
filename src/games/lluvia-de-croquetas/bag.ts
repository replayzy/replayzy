import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Despensa',
  coin: { name: 'migas', color: '#e8a83a' },
  skinNoun: 'Camareros',
  skins: [
    { id: 'pepe', name: 'Pepe', hint: 'El nieto con más hambre', price: 0, colors: ['#ef2b2d', '#1c9ad6'] },
    { id: 'lola', name: 'Lola', hint: 'Lunares y buen pulso', price: 120, colors: ['#e8307a', '#ffffff'] },
    { id: 'gato', name: 'Michi Mantel', hint: 'Quiere las de pescado', price: 280, colors: ['#ff9a3a', '#fff6df'] },
    { id: 'chef', name: 'Chef Bechamel', hint: 'La receta es secreta', price: 480, colors: ['#ffffff', '#2a2a30'] },
    { id: 'buzo', name: 'Buzo Bruno', hint: 'Viene directo de la playa', price: 800, colors: ['#ffd21f', '#1c7ab0'] },
    { id: 'luchador', name: 'El Empanado', hint: 'Invicto en sobremesas', price: 1200, colors: ['#3fae5a', '#ffd21f'] },
    { id: 'rey', name: 'Rey Mago', hint: 'Oro, incienso y croquetas', price: 1800, colors: ['#7a3fc0', '#ffd23f'] },
    { id: 'croqueta', name: 'Croquetón', hint: 'Nadie sabe de qué lado está', price: 2800, colors: ['#d08a34', '#ffe0a0'] },
  ],
  upgrades: [
    { id: 'legs', name: 'Zapatillas nuevas', hint: 'Corres más', prices: [90, 200, 400, 700] },
    { id: 'plate', name: 'Fuente grande', hint: 'Atrapas desde más lejos', prices: [120, 260, 500, 850] },
    { id: 'cloth', name: 'Mantel extra', hint: 'Aguantas una mancha más', prices: [350, 1000] },
    { id: 'power', name: 'Sobremesa larga', hint: 'Imán y café duran más', prices: [100, 220, 420, 750] },
    { id: 'tip', name: 'Bote de propinas', hint: 'Más migas por entrega', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Atrapa 25 croquetas', stat: 'caught', goal: 25, reward: 30 },
    { id: 'm2', text: 'Entrega una pila de 6', stat: 'tower', goal: 6, reward: 40, once: true },
    { id: 'm3', text: 'Atrapa 3 croquetas de oro', stat: 'golden', goal: 3, reward: 60 },
    { id: 'm4', text: 'Completa la primera tanda', stat: 'rounds', goal: 1, reward: 60 },
    { id: 'm5', text: 'Entrega una pila de 12', stat: 'tower', goal: 12, reward: 110, once: true },
    { id: 'm6', text: 'Esquiva 25 trastos', stat: 'dodged', goal: 25, reward: 80 },
    { id: 'm7', text: 'Llega a la verbena', stat: 'place', goal: 2, reward: 80, once: true },
    { id: 'm8', text: 'Llega a la playa', stat: 'place', goal: 3, reward: 150, once: true },
    { id: 'm9', text: 'Entrega una pila de 18', stat: 'tower', goal: 18, reward: 240, once: true },
    { id: 'm10', text: 'Llega a Nochebuena', stat: 'place', goal: 4, reward: 300, once: true },
    { id: 'm11', text: 'Atrapa 2000 croquetas', stat: 'caught', goal: 2000, reward: 600 },
    { id: 'm12', text: 'Completa 40 tandas', stat: 'rounds', goal: 40, reward: 500 },
  ],
};
