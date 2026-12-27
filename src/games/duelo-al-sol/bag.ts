import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Pastelería del pueblo',
  coin: { name: 'estrellas de sheriff', color: '#ffcf3a' },
  skinNoun: 'Sombreros',
  skins: [
    { id: 'sheriff', name: 'Sheriff', hint: 'La ley de la nata', price: 0, colors: ['#b8683a', '#e8483a'] },
    { id: 'bandido', name: 'Bandido', hint: 'Pañuelo negro y cara de malo', price: 120, colors: ['#33303c', '#5a5a6a'] },
    { id: 'charro', name: 'Mariachi', hint: 'Un sombrero como una plaza', price: 280, colors: ['#e8485a', '#ffd23f'] },
    { id: 'pastelero', name: 'Pastelero', hint: 'Las hace y las lanza', price: 480, colors: ['#ffffff', '#5ab8e8'] },
    { id: 'minero', name: 'Minera', hint: 'Lleva luz propia', price: 800, colors: ['#ffc02a', '#8a5a3a'] },
    { id: 'vikingo', name: 'Vikingo', hint: 'Se equivocó de película', price: 1200, colors: ['#a8b4c4', '#e8b04a'] },
    { id: 'fantasma', name: 'Jinete fantasma', hint: 'Da un poco de frío', price: 1800, colors: ['#7ae8d8', '#d8fff8'] },
    { id: 'oro', name: 'Leyenda', hint: 'La mano más rápida del Oeste', price: 2800, colors: ['#ffcc2a', '#ffffff'] },
  ],
  upgrades: [
    { id: 'life', name: 'Tarta de reserva', hint: 'Una vida más', prices: [360, 1200] },
    { id: 'slack', name: 'Café cargado', hint: 'Un poquito más de tiempo para reaccionar', prices: [160, 360, 720, 1150] },
    { id: 'coin', name: 'Recompensa', hint: 'Más estrellas por duelo', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Acierta 8 tartazos', stat: 'hits', goal: 8, reward: 40 },
    { id: 'm2', text: 'Gana 3 duelos', stat: 'wins', goal: 3, reward: 60 },
    { id: 'm3', text: 'Esquiva 8 tartas', stat: 'dodges', goal: 8, reward: 80 },
    { id: 'm4', text: 'Vence a El Merengue', stat: 'reach', goal: 5, reward: 120, once: true },
    { id: 'm5', text: 'Encadena 8 aciertos', stat: 'streak', goal: 8, reward: 110, once: true },
    { id: 'm6', text: 'No piques en 12 carteles falsos', stat: 'calm', goal: 12, reward: 130 },
    { id: 'm7', text: 'Lanza 4 tartas de oro', stat: 'golds', goal: 4, reward: 160 },
    { id: 'm8', text: 'Vence al Gran Merengue', stat: 'reach', goal: 10, reward: 280, once: true },
    { id: 'm9', text: 'Acierta 200 tartazos', stat: 'hits', goal: 200, reward: 300 },
    { id: 'm10', text: 'Encadena 25 aciertos', stat: 'streak', goal: 25, reward: 340, once: true },
    { id: 'm11', text: 'Gana 60 duelos', stat: 'wins', goal: 60, reward: 380 },
    { id: 'm12', text: 'Vence a 20 rivales en una partida', stat: 'reach', goal: 20, reward: 700, once: true },
  ],
};
