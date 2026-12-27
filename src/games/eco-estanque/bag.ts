import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Sastrería del nenúfar',
  coin: { name: 'moscas', color: '#c8f06a' },
  skinNoun: 'Directores',
  skins: [
    { id: 'frac', name: 'Maestro Renato', hint: 'Frac, batuta y mucho oído', price: 0, colors: ['#2a2a44', '#ffffff'] },
    { id: 'jazz', name: 'Noche de jazz', hint: 'Boina y gafas oscuras', price: 120, colors: ['#8a3a5a', '#ffd23f'] },
    { id: 'gondola', name: 'Gondolero', hint: 'Canta mientras rema', price: 280, colors: ['#e8485a', '#ffffff'] },
    { id: 'hada', name: 'Hada madrina', hint: 'La batuta hace chispas', price: 480, colors: ['#c88af8', '#fff0a0'] },
    { id: 'rockero', name: 'Rockero', hint: 'El estanque, a tope', price: 800, colors: ['#33303c', '#ff4a3a'] },
    { id: 'faraon', name: 'Rana-Ra', hint: 'Del Nilo a tu charca', price: 1200, colors: ['#2a8ac8', '#ffc83a'] },
    { id: 'principe', name: 'Príncipe', hint: 'Esperando un beso', price: 1800, colors: ['#4a5ae8', '#ffd23f'] },
    { id: 'luna', name: 'Señor Luna', hint: 'Dirige las mareas', price: 2800, colors: ['#5a4ac8', '#fff4c8'] },
  ],
  upgrades: [
    { id: 'life', name: 'Una más en el coro', hint: 'Un fallo más por partida', prices: [340, 1100] },
    { id: 'repeat', name: 'Partitura', hint: 'Una repetición más con el botón', prices: [160, 420, 900] },
    { id: 'slow', name: 'Metrónomo', hint: 'Las ranas cantan más despacio', prices: [140, 320, 640] },
    { id: 'coin', name: 'Taquilla', hint: 'Más moscas por concierto', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Completa 4 rondas', stat: 'rounds', goal: 4, reward: 40 },
    { id: 'm2', text: 'Canta 40 notas', stat: 'notes', goal: 40, reward: 60 },
    { id: 'm3', text: 'Llega a los nenúfares', stat: 'best', goal: 5, reward: 80, once: true },
    { id: 'm4', text: 'Caza 15 moscas', stat: 'flies', goal: 15, reward: 100 },
    { id: 'm5', text: 'Llega a la niebla', stat: 'best', goal: 10, reward: 150, once: true },
    { id: 'm6', text: 'Pasa 2 estanques sin fallar', stat: 'clean', goal: 2, reward: 150 },
    { id: 'm7', text: 'Llega a la corriente', stat: 'best', goal: 15, reward: 210, once: true },
    { id: 'm8', text: 'Canta 500 notas', stat: 'notes', goal: 500, reward: 260 },
    { id: 'm9', text: 'Llega a la luna nueva', stat: 'best', goal: 20, reward: 300, once: true },
    { id: 'm10', text: 'Completa 80 rondas', stat: 'rounds', goal: 80, reward: 320 },
    { id: 'm11', text: 'Llega al gran concierto', stat: 'best', goal: 25, reward: 420, once: true },
    { id: 'm12', text: 'Termina el gran concierto', stat: 'best', goal: 30, reward: 700, once: true },
  ],
};
