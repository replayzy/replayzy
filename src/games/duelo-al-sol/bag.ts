import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Pastelería del pueblo',
  coin: { name: 'estrellas de sheriff', color: '#e0b058' },
  skinNoun: 'Personajes',
  skins: [
    { id: 'sheriff', name: 'Sheriff', hint: 'Chaleco de cuero y estrella', price: 0, colors: ['#9c7044', '#5c3820'] },
    { id: 'bandido', name: 'Bandido', hint: 'Guardapolvo negro y pocas palabras', price: 120, colors: ['#1c1a1e', '#54505c'] },
    { id: 'charro', name: 'Charro', hint: 'Ala ancha y botonadura de oro', price: 280, colors: ['#74241f', '#d0a850'] },
    { id: 'pastelero', name: 'Pastelero', hint: 'Las hace y las lanza', price: 480, colors: ['#dcd8cc', '#34608c'] },
    { id: 'minero', name: 'Minera', hint: 'Casco de latón con lámpara', price: 800, colors: ['#a87c34', '#8c4030'] },
    { id: 'vikingo', name: 'Trampero', hint: 'Baja de la montaña dos veces al año', price: 1200, colors: ['#7c6448', '#3c2c20'] },
    { id: 'fantasma', name: 'Jinete pálido', hint: 'Nadie lo ha visto llegar', price: 1800, colors: ['#a4b0ae', '#2c3438'] },
    { id: 'oro', name: 'Leyenda', hint: 'La mano más rápida del Oeste', price: 2800, colors: ['#dcd4c4', '#c09840'] },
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
