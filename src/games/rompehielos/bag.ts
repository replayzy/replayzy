import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El astillero',
  coin: { name: 'sardinas', color: '#8fe0ff' },
  skinNoun: 'Barcos',
  skins: [
    { id: 'polar', name: 'El Terco', hint: 'Pequeño, rojo y cabezota', price: 0, colors: ['#e8392f', '#ffffff'] },
    { id: 'pesquero', name: 'La Merluza', hint: 'Huele a lo que huele', price: 120, colors: ['#2f7fd8', '#ffd23f'] },
    { id: 'vikingo', name: 'Barba Fría', hint: 'Remos, escudos y malas pulgas', price: 280, colors: ['#a8643a', '#ffd23f'] },
    { id: 'vapor', name: 'Doña Chimenea', hint: 'Va a todo vapor', price: 480, colors: ['#2a2f45', '#ff9a2e'] },
    { id: 'pato', name: 'Pato de baño', hint: 'Se ha escapado de la bañera', price: 800, colors: ['#ffd21f', '#ff7a1f'] },
    { id: 'orca', name: 'Orca', hint: 'Esto no es un barco', price: 1200, colors: ['#1f2738', '#ffffff'] },
    { id: 'submarino', name: 'Burbuja', hint: 'Sale solo a respirar', price: 1800, colors: ['#ffc21f', '#3fb8c8'] },
    { id: 'platillo', name: 'No Identificado', hint: 'Aparcó mal', price: 2700, colors: ['#a88aff', '#7affc8'] },
  ],
  upgrades: [
    { id: 'hull', name: 'Casco ancho', hint: 'El barco cubre más mar', prices: [150, 320, 600, 1000] },
    { id: 'spare', name: 'Bola de repuesto', hint: 'Empiezas con una vida más', prices: [400, 1200] },
    { id: 'gifts', name: 'Buena pesca', hint: 'Más regalos entre el hielo', prices: [100, 220, 420, 800] },
    { id: 'power', name: 'Mejoras largas', hint: 'Los poderes duran más', prices: [120, 260, 500, 900] },
    { id: 'magnet', name: 'Red de cerco', hint: 'Atrae sardinas y regalos', prices: [80, 200, 420] },
  ],
  missions: [
    { id: 'm1', text: 'Rompe 60 bloques', stat: 'bricks', goal: 60, reward: 30 },
    { id: 'm2', text: 'Coge 5 regalos', stat: 'gifts', goal: 5, reward: 40 },
    { id: 'm3', text: 'Haz estallar 6 cubos rojos', stat: 'blasts', goal: 6, reward: 50 },
    { id: 'm4', text: 'Encadena 8 bloques', stat: 'combo', goal: 8, reward: 70, once: true },
    { id: 'm5', text: 'Abre 3 mares', stat: 'wins', goal: 3, reward: 80 },
    { id: 'm6', text: 'Vence al Yeti', stat: 'boss', goal: 1, reward: 150 },
    { id: 'm7', text: 'Pesca 120 sardinas', stat: 'fish', goal: 120, reward: 130 },
    { id: 'm8', text: 'Abre un mar sin perder bola', stat: 'clean', goal: 1, reward: 140 },
    { id: 'm9', text: 'Rompe 1500 bloques', stat: 'bricks', goal: 1500, reward: 300 },
    { id: 'm10', text: 'Encadena 20 bloques', stat: 'combo', goal: 20, reward: 250, once: true },
    { id: 'm11', text: 'Coge 80 regalos', stat: 'gifts', goal: 80, reward: 300 },
    { id: 'm12', text: 'Abre 25 mares', stat: 'wins', goal: 25, reward: 500 },
  ],
};
