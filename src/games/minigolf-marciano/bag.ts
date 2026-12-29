import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Club espacial',
  coin: { name: 'cristales', color: '#5cc4b8' },
  skinNoun: 'Bolas',
  skins: [
    { id: 'clasica', name: 'Clásica', price: 0, colors: ['#eeece6', '#cfc8ba'] },
    { id: 'coral', name: 'Coral', price: 80, colors: ['#c4503c', '#ecdccb'] },
    { id: 'playa', name: 'De playa', price: 160, colors: ['#d9ac38', '#2f5f98'] },
    { id: 'sandia', name: 'Sandía', price: 260, colors: ['#23512c', '#7ea65a'] },
    { id: 'ojo', name: 'El ojo', price: 400, colors: ['#e8e2d8', '#5a4a86'] },
    { id: 'disco', name: 'Disco', price: 600, colors: ['#c8ccd2', '#8a9098'] },
    { id: 'saturno', name: 'Saturno', price: 900, colors: ['#9a7a48', '#e2cb98'] },
    { id: 'sol', name: 'Estrella', price: 1400, colors: ['#a8401a', '#ffc860'] },
  ],
  upgrades: [
    { id: 'aim', name: 'Mira láser', hint: 'Ves más trozo del camino, con rebotes', prices: [60, 140, 280, 500] },
    { id: 'cup', name: 'Hoyo imantado', hint: 'El hoyo atrapa desde un poco más lejos', prices: [100, 240, 480] },
    { id: 'extra', name: 'Golpe extra', hint: 'Un golpe más antes de quedarte sin tiros', prices: [80, 200, 400] },
  ],
  missions: [
    { id: 'm1', text: 'Mete la bola en 2 hoyos', stat: 'holes', goal: 2, reward: 20 },
    { id: 'm2', text: 'Junta 6 cristales', stat: 'gems', goal: 6, reward: 25 },
    { id: 'm3', text: 'Acaba un hoyo bajo par', stat: 'under', goal: 1, reward: 40 },
    { id: 'm4', text: 'Los 3 cristales en un hoyo', stat: 'gems', goal: 3, reward: 50, once: true },
    { id: 'm5', text: 'Llega a Europa', stat: 'europa', goal: 1, reward: 60 },
    { id: 'm6', text: 'Rebota 60 veces', stat: 'bounces', goal: 60, reward: 50 },
    { id: 'm7', text: 'Haz un hoyo en uno', stat: 'ace', goal: 1, reward: 150 },
    { id: 'm8', text: 'Mete la bola en 15 hoyos', stat: 'holes', goal: 15, reward: 100 },
    { id: 'm9', text: 'Llega a Venus', stat: 'venus', goal: 1, reward: 120 },
    { id: 'm10', text: 'Cruza 8 portales', stat: 'portals', goal: 8, reward: 80 },
    { id: 'm11', text: 'Bajo par en 10 hoyos', stat: 'under', goal: 10, reward: 250 },
    { id: 'm12', text: 'Termina el Gran final', stat: 'final', goal: 1, reward: 400 },
    { id: 'm13', text: 'Haz 5 hoyos en uno', stat: 'ace', goal: 5, reward: 600 },
  ],
};
