import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Cesta del gato',
  coin: { name: 'raspas', color: '#8a94a8' },
  skinNoun: 'Accesorios',
  skins: [
    { id: 'collar', name: 'Cascabel', hint: 'Se le oye llegar', price: 0, colors: ['#ffc82e', '#0c0c0c'] },
    { id: 'pajarita', name: 'De gala', hint: 'Para noches de estreno', price: 120, colors: ['#e8404a', '#0c0c0c'] },
    { id: 'gafas', name: 'Gafas de sol', hint: 'De noche. Porque sí', price: 280, colors: ['#3a8ae0', '#0c0c0c'] },
    { id: 'gorro', name: 'Gorro de lana', hint: 'Se lo tejió la vecina', price: 480, colors: ['#4ab88a', '#0c0c0c'] },
    { id: 'capa', name: 'Justiciero', hint: 'Baja gatitos de los árboles', price: 800, colors: ['#8a5ae0', '#0c0c0c'] },
    { id: 'chistera', name: 'Mago', hint: 'Del sombrero saca ratones', price: 1200, colors: ['#ffffff', '#e8404a'] },
    { id: 'pirata', name: 'Parche', hint: 'Ve los dos ojos perfectamente', price: 1800, colors: ['#ff8a3a', '#0c0c0c'] },
    { id: 'rey', name: 'Rey del tejado', hint: 'Lo dice la corona', price: 2800, colors: ['#ffd23f', '#e8404a'] },
  ],
  upgrades: [
    { id: 'fish', name: 'Despensa', hint: 'Empiezas con una sardina más', prices: [300, 900] },
    { id: 'undo', name: 'Siete vidas', hint: 'Puedes deshacer una jugada más', prices: [150, 350, 700] },
    { id: 'eye', name: 'Ojos de gato', hint: 'Ves cuántos gatos ganas en cada teja', prices: [250] },
    { id: 'coin', name: 'Buen olfato', hint: 'Más raspas por partida', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Gana 2 partidas', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Cambia de bando a 40 gatos', stat: 'turned', goal: 40, reward: 40 },
    { id: 'm3', text: 'Ocupa 3 esquinas', stat: 'corners', goal: 3, reward: 50 },
    { id: 'm4', text: 'Cambia a 6 gatos de una vez', stat: 'biggest', goal: 6, reward: 80, once: true },
    { id: 'm5', text: 'Pesca 5 sardinas', stat: 'fish', goal: 5, reward: 70 },
    { id: 'm6', text: 'Suelta 3 ratones', stat: 'mouse', goal: 3, reward: 90 },
    { id: 'm7', text: 'Vence a Marquesa', stat: 'beaten', goal: 5, reward: 150, once: true },
    { id: 'm8', text: 'Mete 5 gatos en cajas', stat: 'box', goal: 5, reward: 120 },
    { id: 'm9', text: 'Gana por 20 gatos o más', stat: 'lead', goal: 20, reward: 200, once: true },
    { id: 'm10', text: 'Vence a Duquesa', stat: 'beaten', goal: 10, reward: 280, once: true },
    { id: 'm11', text: 'Vence al Gato de la Luna', stat: 'beaten', goal: 16, reward: 600, once: true },
    { id: 'm12', text: 'Cambia de bando a 3000 gatos', stat: 'turned', goal: 3000, reward: 600 },
  ],
};
