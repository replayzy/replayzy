import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Observatorio',
  coin: { name: 'polvo estelar', color: '#f0cc88' },
  skinNoun: 'Cometas',
  skins: [
    { id: 'chispa', name: 'Encke', hint: 'Vuelve cada tres años y pico', price: 0, colors: ['#ffe2b0', '#d98a3c'] },
    { id: 'hielo', name: 'Hale-Bopp', hint: 'Se vio a simple vista año y medio', price: 120, colors: ['#e8f4ff', '#5c9cd0'] },
    { id: 'gato', name: 'Halley', hint: 'Pasa una vez cada 76 años', price: 280, colors: ['#f4ead8', '#b8946c'] },
    { id: 'perro', name: 'Sputnik 2', hint: 'El que llevó a Laika', price: 480, colors: ['#e0e4e8', '#7ca0bc'] },
    { id: 'alien', name: 'Lovejoy', hint: 'Verde por el carbono', price: 800, colors: ['#d0ffd8', '#3ca870'] },
    { id: 'robot', name: 'Sonda', hint: 'Calcula cada salto', price: 1200, colors: ['#d8e4f0', '#4c98c8'] },
    { id: 'dragon', name: 'McNaught', hint: 'El de la cola en abanico', price: 1800, colors: ['#ffd8b8', '#d0583a'] },
    { id: 'nova', name: 'Supernova', hint: 'Todos los colores del cielo', price: 2800, colors: ['#ffd0a0', '#38b0ac'] },
  ],
  upgrades: [
    { id: 'shield', name: 'Escudo de salida', hint: 'Empieza con un segundo intento', prices: [320, 1100] },
    { id: 'life', name: 'Gravedad amable', hint: 'Los planetas tardan más en apagarse', prices: [150, 340, 680, 1100] },
    { id: 'magnet', name: 'Imán de polvo', hint: 'Recoge estrellas desde más lejos', prices: [140, 320, 640] },
    { id: 'coin', name: 'Telescopio', hint: 'Más polvo estelar por viaje', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Salta a 20 planetas', stat: 'jumps', goal: 20, reward: 40 },
    { id: 'm2', text: 'Recoge 30 estrellas', stat: 'dusts', goal: 30, reward: 60 },
    { id: 'm3', text: 'Llega a los Anillos', stat: 'far', goal: 15, reward: 80, once: true },
    { id: 'm4', text: 'Encadena 4 saltos rápidos', stat: 'streak', goal: 4, reward: 90, once: true },
    { id: 'm5', text: 'Visita 6 planetas de lava', stat: 'lavas', goal: 6, reward: 130 },
    { id: 'm6', text: 'Llega al Cinturón helado', stat: 'far', goal: 30, reward: 180, once: true },
    { id: 'm7', text: 'Recoge 5 regalos', stat: 'gifts', goal: 5, reward: 140 },
    { id: 'm8', text: 'Sáltate 5 planetas', stat: 'skips', goal: 5, reward: 190 },
    { id: 'm9', text: 'Llega a la Vía Láctea', stat: 'far', goal: 45, reward: 280, once: true },
    { id: 'm10', text: 'Salta a 400 planetas', stat: 'jumps', goal: 400, reward: 340 },
    { id: 'm11', text: 'Encadena 15 saltos rápidos', stat: 'streak', goal: 15, reward: 380, once: true },
    { id: 'm12', text: 'Llega a la Última Frontera', stat: 'far', goal: 75, reward: 700, once: true },
  ],
};
