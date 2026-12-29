import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'La vitrina',
  coin: { name: 'conchas', color: '#f0d4c0' },
  skinNoun: 'Bolas',
  skins: [
    { id: 'acero', name: 'Acero', hint: 'La de toda la vida', price: 0, colors: ['#dce0e4', '#7c848c'] },
    { id: 'coco', name: 'Nogal', hint: 'Torneada y barnizada', price: 120, colors: ['#7c4c28', '#38200f'] },
    { id: 'playa', name: 'Billar', hint: 'Se escapó de la mesa de al lado', price: 260, colors: ['#a82420', '#ece4d0'] },
    { id: 'pina', name: 'Latón', hint: 'Pesa lo suyo', price: 450, colors: ['#d8a848', '#8c6420'] },
    { id: 'pez', name: 'Vidrio soplado', hint: 'Azul por dentro', price: 750, colors: ['#0c3c6c', '#a8dce8'] },
    { id: 'lava', name: 'Basalto', hint: 'Aún está caliente', price: 1100, colors: ['#e06020', '#181414'] },
    { id: 'perla', name: 'Perla negra', hint: 'La buscan tres piratas', price: 1700, colors: ['#1c2028', '#80a0b0'] },
    { id: 'tiki', name: 'Jade tallado', hint: 'Grabada a mano', price: 2600, colors: ['#1c6048', '#78b08c'] },
  ],
  upgrades: [
    { id: 'save', name: 'Bola a salvo', hint: 'La bola vuelve durante más tiempo', prices: [100, 220, 420, 750, 1200] },
    { id: 'torch', name: 'Mecha seca', hint: 'Empiezas con antorchas encendidas', prices: [250, 700] },
    { id: 'lava', name: 'Lava viva', hint: 'La erupción dura más', prices: [120, 260, 500, 850, 1400] },
    { id: 'ball', name: 'Bola de repuesto', hint: 'Una bola más por partida', prices: [900] },
    { id: 'shell', name: 'Marea alta', hint: 'Salen más conchas en la mesa', prices: [100, 240, 480, 850] },
  ],
  missions: [
    { id: 'm1', text: 'Golpea 40 máscaras', stat: 'masks', goal: 40, reward: 30 },
    { id: 'm2', text: 'Enciende 5 antorchas', stat: 'torches', goal: 5, reward: 40 },
    { id: 'm3', text: 'Provoca una erupción', stat: 'eruptions', goal: 1, reward: 60, once: true },
    { id: 'm4', text: 'Junta 15 conchas en la mesa', stat: 'shells', goal: 15, reward: 60 },
    { id: 'm5', text: 'Tumba los 4 tótems', stat: 'banks', goal: 1, reward: 70, once: true },
    { id: 'm6', text: 'Haz 5000 puntos', stat: 'points', goal: 5000, reward: 90, once: true },
    { id: 'm7', text: 'Consigue 3 premios gordos', stat: 'jackpots', goal: 3, reward: 120 },
    { id: 'm8', text: 'Provoca 10 erupciones', stat: 'eruptions', goal: 10, reward: 150 },
    { id: 'm9', text: '3 erupciones en una partida', stat: 'eruptions', goal: 3, reward: 200, once: true },
    { id: 'm10', text: 'Golpea 600 máscaras', stat: 'masks', goal: 600, reward: 250 },
    { id: 'm11', text: 'Haz 25 000 puntos', stat: 'points', goal: 25000, reward: 300, once: true },
    { id: 'm12', text: 'Tumba los tótems 15 veces', stat: 'banks', goal: 15, reward: 350 },
    { id: 'm13', text: 'Haz 80 000 puntos', stat: 'points', goal: 80000, reward: 600, once: true },
  ],
};
