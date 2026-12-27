import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El campamento',
  coin: { name: 'mangos', color: '#ffb02e' },
  skinNoun: 'Trepadores',
  skins: [
    { id: 'perezosa', name: 'Siesta', hint: 'Perezosa con muchísima prisa', price: 0, colors: ['#9a7650', '#efd9b6'] },
    { id: 'mono', name: 'Tito', hint: 'Nació colgado', price: 120, colors: ['#7a4526', '#ffcf9a'] },
    { id: 'rana', name: 'Chapa', hint: 'Dedos con ventosa', price: 260, colors: ['#3fc05a', '#ff5a3a'] },
    { id: 'koala', name: 'Euca', hint: 'Abraza lo que pilla', price: 450, colors: ['#9aa6b5', '#ffffff'] },
    { id: 'lemur', name: 'Rayo', hint: 'Cola a rayas, cabeza a pájaros', price: 750, colors: ['#8a8f98', '#22262f'] },
    { id: 'tucan', name: 'Pico', hint: 'Tiene alas, pero le da pereza', price: 1100, colors: ['#22262f', '#ff9a1f'] },
    { id: 'tigre', name: 'Zarpa', hint: 'Hace como que caza', price: 1700, colors: ['#ff9a2e', '#ffffff'] },
    { id: 'explorador', name: 'Doctor Lupa', hint: 'Sigue un mapa al revés', price: 2600, colors: ['#d9b27a', '#8a4b2a'] },
  ],
  upgrades: [
    { id: 'grip', name: 'Buenas manos', hint: 'Coges lianas desde más lejos', prices: [120, 260, 500, 850] },
    { id: 'leaf', name: 'Hoja gigante', hint: 'Planeas más tiempo', prices: [100, 220, 420, 750, 1200] },
    { id: 'magnet', name: 'Olor a mango', hint: 'El imán dura más', prices: [80, 180, 360, 650, 1000] },
    { id: 'log', name: 'Tronco amigo', hint: 'Te salva de un chapuzón', prices: [500, 1400] },
    { id: 'gold', name: 'Temporada alta', hint: 'Más mangos de oro', prices: [120, 280, 550, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Coge 20 lianas', stat: 'vines', goal: 20, reward: 30 },
    { id: 'm2', text: 'Junta 30 mangos', stat: 'mangos', goal: 30, reward: 40 },
    { id: 'm3', text: 'Llega a 60 metros', stat: 'metres', goal: 60, reward: 50, once: true },
    { id: 'm4', text: 'Sal disparado de 3 barriles', stat: 'barrels', goal: 3, reward: 60 },
    { id: 'm5', text: 'Rebota en 3 hipopótamos', stat: 'hippos', goal: 3, reward: 70 },
    { id: 'm6', text: 'Llega a las ruinas', stat: 'place', goal: 1, reward: 90, once: true },
    { id: 'm7', text: '30 mangos en un viaje', stat: 'mangos', goal: 30, reward: 120, once: true },
    { id: 'm8', text: 'Suelta perfecto 25 veces', stat: 'perfect', goal: 25, reward: 150 },
    { id: 'm9', text: 'Llega a las cascadas', stat: 'place', goal: 2, reward: 200, once: true },
    { id: 'm10', text: 'Coge 400 lianas', stat: 'vines', goal: 400, reward: 250 },
    { id: 'm11', text: 'Llega a la selva de noche', stat: 'place', goal: 3, reward: 350, once: true },
    { id: 'm12', text: 'Junta 800 mangos', stat: 'mangos', goal: 800, reward: 400 },
    { id: 'm13', text: 'Llega a 500 metros', stat: 'metres', goal: 500, reward: 600, once: true },
  ],
};
