import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Barra del bar',
  coin: { name: 'aceitunas', color: '#7a9a3a' },
  skinNoun: 'Equipos',
  skins: [
    { id: 'estrella', name: 'Cereza F. C.', hint: 'Los del barrio de siempre', price: 0, colors: ['#e8392b', '#fff4dd'] },
    { id: 'mar', name: 'Real Boquerón', hint: 'Entrenan en la orilla', price: 120, colors: ['#2a8ad8', '#e8f6ff'] },
    { id: 'huerta', name: 'Pepinillo Club', hint: 'Muy ácidos en defensa', price: 280, colors: ['#3aa84a', '#f0ffd8'] },
    { id: 'tigre', name: 'Atigrados', hint: 'Rayas que corren más', price: 480, colors: ['#ff9a1f', '#2a1a10'] },
    { id: 'chicle', name: 'Dinamo Chicle', hint: 'Se pegan al garbanzo', price: 800, colors: ['#ff6ab4', '#fff0f8'] },
    { id: 'noche', name: 'Deportivo Luna', hint: 'Solo juegan de noche', price: 1200, colors: ['#4a3a9a', '#ffe27a'] },
    { id: 'robot', name: 'Lata Unida', hint: 'Hechos de la mejor hojalata', price: 1800, colors: ['#9aa8b8', '#4ae0ff'] },
    { id: 'oro', name: 'Atlético Dorado', hint: 'Una chapa por cada copa', price: 2800, colors: ['#ffc72c', '#8a4a10'] },
  ],
  upgrades: [
    { id: 'force', name: 'Dedo fuerte', hint: 'Tus chapas salen más rápido', prices: [140, 340, 700] },
    { id: 'aim', name: 'Buen ojo', hint: 'La guía del tiro llega más lejos', prices: [100, 260, 580] },
    { id: 'fizz', name: 'Más burbujas', hint: 'El tiro con gas se carga antes', prices: [130, 320, 680] },
    { id: 'coin', name: 'Tapa gratis', hint: 'Más aceitunas por partido', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Marca 3 goles', stat: 'goals', goal: 3, reward: 40 },
    { id: 'm2', text: 'Gana 2 partidos', stat: 'wins', goal: 2, reward: 50 },
    { id: 'm3', text: 'Coge 5 aceitunas de la mesa', stat: 'olives', goal: 5, reward: 50 },
    { id: 'm4', text: 'Marca con un tiro con gas', stat: 'fizz', goal: 1, reward: 80, once: true },
    { id: 'm5', text: 'Gana sin encajar ningún gol', stat: 'clean', goal: 1, reward: 80 },
    { id: 'm6', text: 'Marca dos tiros después de sacar', stat: 'quick', goal: 1, reward: 100 },
    { id: 'm7', text: 'Vence a Tónica', stat: 'beaten', goal: 5, reward: 150, once: true },
    { id: 'm8', text: 'Marca 25 goles', stat: 'goals', goal: 25, reward: 180 },
    { id: 'm9', text: 'Remonta un partido', stat: 'comeback', goal: 1, reward: 160 },
    { id: 'm10', text: 'Vence a Batido', stat: 'beaten', goal: 10, reward: 280, once: true },
    { id: 'm11', text: 'Vence a Chapa de Oro', stat: 'beaten', goal: 16, reward: 600, once: true },
    { id: 'm12', text: 'Marca 150 goles', stat: 'goals', goal: 150, reward: 600 },
  ],
};
