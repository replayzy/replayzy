import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Estuche',
  coin: { name: 'gomets', color: '#ffd23e' },
  skinNoun: 'Personajes',
  skins: [
    { id: 'botarin', name: 'Botarín', hint: 'Nació en un margen', price: 0, colors: ['#ff9cc8', '#27336b'] },
    { id: 'rana', name: 'Croac', hint: 'De esto sabe un rato', price: 120, colors: ['#6ac85a', '#ffe27a'] },
    { id: 'pollo', name: 'Pío', hint: 'Volar, lo que se dice volar, no', price: 280, colors: ['#ffd23e', '#ff8a3a'] },
    { id: 'buho', name: 'Don Tinta', hint: 'Corrige con las alas', price: 480, colors: ['#8a6ac8', '#ffe8c0'] },
    { id: 'basket', name: 'Triple', hint: 'Solo entiende de aros', price: 800, colors: ['#ff8a3a', '#27336b'] },
    { id: 'astro', name: 'Capitana Goma', hint: 'Preparada para la última página', price: 1200, colors: ['#ffffff', '#ff5a4a'] },
    { id: 'unicornio', name: 'Purpurina', hint: 'Deja manchas en todo', price: 1800, colors: ['#ffffff', '#c88aff'] },
    { id: 'diez', name: 'Sobresaliente', hint: 'La nota más alta de la clase', price: 2800, colors: ['#ffc82e', '#e8404a'] },
  ],
  upgrades: [
    { id: 'pen', name: 'Rotulador gordo', hint: 'Tus rayas rebotan más', prices: [100, 220, 420, 750] },
    { id: 'bubble', name: 'Jabón especial', hint: 'La burbuja sube más rato', prices: [100, 220, 420, 750] },
    { id: 'gift', name: 'Estuche completo', hint: 'Salen más objetos', prices: [120, 280, 560, 950] },
    { id: 'patch', name: 'Tirita', hint: 'Aguantas un pinchazo por partida', prices: [900] },
    { id: 'start', name: 'Salto de página', hint: 'Empiezas con cohete', prices: [250, 700] },
  ],
  missions: [
    { id: 'm1', text: 'Rebota 15 veces', stat: 'bounces', goal: 15, reward: 30 },
    { id: 'm2', text: 'Coge 30 estrellas', stat: 'stars', goal: 30, reward: 40 },
    { id: 'm3', text: 'Sube a 150 m', stat: 'height', goal: 150, reward: 60, once: true },
    { id: 'm4', text: 'Infla 3 burbujas', stat: 'bubbles', goal: 3, reward: 60 },
    { id: 'm5', text: 'Coge 5 objetos', stat: 'gifts', goal: 5, reward: 70 },
    { id: 'm6', text: 'Llega a la pizarra: 250 m', stat: 'height', goal: 250, reward: 110, once: true },
    { id: 'm7', text: 'Revienta 5 erizos', stat: 'pops', goal: 5, reward: 120 },
    { id: 'm8', text: 'Llega a la cartulina: 600 m', stat: 'height', goal: 600, reward: 200, once: true },
    { id: 'm9', text: 'Llega a las estrellas: 1000 m', stat: 'height', goal: 1000, reward: 320, once: true },
    { id: 'm10', text: 'Sube a 1800 m', stat: 'height', goal: 1800, reward: 600, once: true },
    { id: 'm11', text: 'Rebota 1000 veces', stat: 'bounces', goal: 1000, reward: 400 },
    { id: 'm12', text: 'Coge 3000 estrellas', stat: 'stars', goal: 3000, reward: 600 },
  ],
};
