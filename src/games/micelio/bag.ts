import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Cesta del rey',
  coin: { name: 'gotas de rocío', color: '#4ac0e8' },
  skinNoun: 'Setas',
  skins: [
    { id: 'roja', name: 'Matamoscas', hint: 'La de los cuentos', price: 0, colors: ['#f04a32', '#fff4e0'] },
    { id: 'fresa', name: 'Fresa', hint: 'Dulce, pero conquista', price: 120, colors: ['#ff5a8a', '#ffe88a'] },
    { id: 'mariquita', name: 'Mariquita', hint: 'Lunares negros', price: 280, colors: ['#e83a2a', '#2a2430'] },
    { id: 'azul', name: 'Del arroyo', hint: 'Recién llovida', price: 480, colors: ['#2a9ae8', '#dff6ff'] },
    { id: 'sandia', name: 'Sandía', hint: 'Fresquita', price: 800, colors: ['#3ab05a', '#1a5a34'] },
    { id: 'donut', name: 'Glaseada', hint: 'Con fideos de colores', price: 1200, colors: ['#ff9ad0', '#ffffff'] },
    { id: 'galaxia', name: 'Galaxia', hint: 'Esporas de otro mundo', price: 1800, colors: ['#3a3a9a', '#a8e8ff'] },
    { id: 'real', name: 'Real', hint: 'Oro de verdad', price: 2800, colors: ['#ffc83a', '#ffffff'] },
  ],
  upgrades: [
    { id: 'growth', name: 'Tierra fértil', hint: 'Tus setas producen más deprisa', prices: [140, 320, 640, 1100] },
    { id: 'speed', name: 'Viento a favor', hint: 'Tus esporas vuelan más rápido', prices: [130, 300, 600] },
    { id: 'energy', name: 'Rocío mágico', hint: 'Los poderes se cargan antes', prices: [150, 360, 720] },
    { id: 'coin', name: 'Cesta grande', hint: 'Más gotas por victoria', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Gana 2 bosques', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Conquista 15 setas', stat: 'captures', goal: 15, reward: 50 },
    { id: 'm3', text: 'Usa 3 poderes', stat: 'powers', goal: 3, reward: 60 },
    { id: 'm4', text: 'Completa la pradera', stat: 'wood', goal: 6, reward: 110, once: true },
    { id: 'm5', text: 'Gana un bosque con 3 estrellas', stat: 'clean', goal: 1, reward: 80 },
    { id: 'm6', text: 'Conquista 3 setas madre', stat: 'mothers', goal: 3, reward: 120 },
    { id: 'm7', text: 'Completa el otoño', stat: 'wood', goal: 12, reward: 200, once: true },
    { id: 'm8', text: 'Gana 3 bosques sin poderes', stat: 'plain', goal: 3, reward: 180 },
    { id: 'm9', text: 'Conquista 4 torres', stat: 'towers', goal: 4, reward: 200 },
    { id: 'm10', text: 'Completa el pantano', stat: 'wood', goal: 18, reward: 320, once: true },
    { id: 'm11', text: 'Gana 10 bosques con 3 estrellas', stat: 'clean', goal: 10, reward: 320 },
    { id: 'm12', text: 'Conquista la nevada', stat: 'wood', goal: 24, reward: 700, once: true },
  ],
};
