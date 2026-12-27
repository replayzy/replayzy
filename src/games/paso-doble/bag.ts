import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Camerino de Camila',
  coin: { name: 'castañuelas', color: '#ffcf4a' },
  skinNoun: 'Vestuario',
  // El primer color es el del mundo azul y el segundo, el del rojo.
  skins: [
    { id: 'camila', name: 'Camila', hint: 'Azul y roja, según el mundo', price: 0, colors: ['#2bb8f0', '#ff5a52'] },
    { id: 'flor', name: 'Con flor', hint: 'Una flor detrás del ojo', price: 120, colors: ['#3ad0b0', '#ff7ab0'] },
    { id: 'chistera', name: 'De gala', hint: 'Chistera y pajarita', price: 280, colors: ['#5a7af0', '#f0903a'] },
    { id: 'ninja', name: 'Ninja', hint: 'Cambia de mundo sin ruido', price: 480, colors: ['#4a5a9a', '#c83a5a'] },
    { id: 'disco', name: 'Disco', hint: 'Gafas y muchas ganas', price: 800, colors: ['#9a6af8', '#ffb02a'] },
    { id: 'dragona', name: 'Dragona', hint: 'Hielo en un mundo, fuego en el otro', price: 1200, colors: ['#8ae8ff', '#ff4a1a'] },
    { id: 'reina', name: 'Reina', hint: 'De los dos reinos', price: 1800, colors: ['#4a5ae8', '#d82a7a'] },
    { id: 'dorada', name: 'Leyenda', hint: 'Plata de día, oro de noche', price: 2800, colors: ['#d8e8f8', '#ffc62a'] },
  ],
  upgrades: [
    { id: 'time', name: 'Metrónomo', hint: 'Medio segundo más para la estrella de tiempo', prices: [180, 420, 880] },
    { id: 'magnet', name: 'Imán', hint: 'Recoge castañuelas desde más lejos', prices: [140, 320] },
    { id: 'coin', name: 'Propinas', hint: 'Más castañuelas por nivel', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Supera 2 niveles', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Cambia de mundo 60 veces', stat: 'flips', goal: 60, reward: 60 },
    { id: 'm3', text: 'Consigue 3 cristales', stat: 'crystals', goal: 3, reward: 80 },
    { id: 'm4', text: 'Completa el primer acto', stat: 'level', goal: 6, reward: 120, once: true },
    { id: 'm5', text: 'Supera 3 niveles sin caerte', stat: 'clean', goal: 3, reward: 120 },
    { id: 'm6', text: 'Completa el segundo acto', stat: 'level', goal: 12, reward: 200, once: true },
    { id: 'm7', text: 'Rebota en 15 muelles', stat: 'springs', goal: 15, reward: 140 },
    { id: 'm8', text: 'Consigue 6 niveles perfectos', stat: 'perfect', goal: 6, reward: 220 },
    { id: 'm9', text: 'Completa el tercer acto', stat: 'level', goal: 18, reward: 300, once: true },
    { id: 'm10', text: 'Cambia de mundo 800 veces', stat: 'flips', goal: 800, reward: 300 },
    { id: 'm11', text: 'Consigue 18 niveles perfectos', stat: 'perfect', goal: 18, reward: 420 },
    { id: 'm12', text: 'Termina el gran baile', stat: 'level', goal: 24, reward: 700, once: true },
  ],
};
