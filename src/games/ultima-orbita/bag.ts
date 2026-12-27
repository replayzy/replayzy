import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Observatorio',
  coin: { name: 'polvo estelar', color: '#ffe08a' },
  skinNoun: 'Cometas',
  skins: [
    { id: 'chispa', name: 'Chispa', hint: 'Un cometa con muchas ganas', price: 0, colors: ['#ffd23f', '#ff8a3a'] },
    { id: 'hielo', name: 'Copo', hint: 'Deja un rastro de escarcha', price: 120, colors: ['#8ae8ff', '#ffffff'] },
    { id: 'gato', name: 'Gato cósmico', hint: 'Siempre cae en órbita', price: 280, colors: ['#ff9a5a', '#ffe0b0'] },
    { id: 'perro', name: 'Laika', hint: 'La primera en salir', price: 480, colors: ['#f4ecdc', '#b8784a'] },
    { id: 'alien', name: 'Marciano', hint: 'Juega en casa', price: 800, colors: ['#7ae05a', '#d0ff8a'] },
    { id: 'robot', name: 'Sonda', hint: 'Calcula cada salto', price: 1200, colors: ['#c8d4e8', '#5ad8ff'] },
    { id: 'dragon', name: 'Dragón', hint: 'Fuego de verdad en la cola', price: 1800, colors: ['#e8485a', '#ffb02a'] },
    { id: 'nova', name: 'Supernova', hint: 'Todos los colores del cielo', price: 2800, colors: ['#ff7af0', '#7af0ff'] },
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
