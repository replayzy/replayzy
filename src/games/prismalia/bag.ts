import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Farol de Lumi',
  coin: { name: 'destellos', color: '#d8b066' },
  skinNoun: 'Faroles',
  skins: [
    { id: 'farolero', name: 'Farolero', hint: 'Enciende la noche', price: 0, colors: ['#ffd27a', '#2c2a2a'] },
    { id: 'marinero', name: 'Marinero', hint: 'Guarda del faro', price: 120, colors: ['#a8e0f0', '#b8894a'] },
    { id: 'jardin', name: 'De jardín', hint: 'Vive en una maceta', price: 280, colors: ['#c8e890', '#5c7a68'] },
    { id: 'cristalero', name: 'Vidriero', hint: 'Un parche de cada color', price: 480, colors: ['#f0a0a8', '#8a5a44'] },
    { id: 'polar', name: 'Polar', hint: 'Brilla bajo la aurora', price: 800, colors: ['#d4ecf8', '#c4ccd2'] },
    { id: 'mago', name: 'Mago', hint: 'La luz es su mejor truco', price: 1200, colors: ['#b8b0f0', '#3a3d58'] },
    { id: 'faraon', name: 'Faraón', hint: 'Tres mil años encendido', price: 1800, colors: ['#ffbe4a', '#d0a040'] },
    { id: 'eclipse', name: 'Eclipse', hint: 'Oscuro por fuera, luz por dentro', price: 2800, colors: ['#fff0cc', '#17161a'] },
  ],
  upgrades: [
    { id: 'hint', name: 'Lente fina', hint: 'Una pista más en cada vidriera', prices: [150, 380, 800] },
    { id: 'slack', name: 'Pulso firme', hint: 'Un giro de más sin perder estrellas', prices: [240, 620] },
    { id: 'coin', name: 'Buen brillo', hint: 'Más destellos por vidriera', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Ilumina 3 vidrieras', stat: 'wins', goal: 3, reward: 40 },
    { id: 'm2', text: 'Enciende 10 cristales', stat: 'lit', goal: 10, reward: 50 },
    { id: 'm3', text: 'Resuelve una sin giros de sobra', stat: 'clean', goal: 1, reward: 60 },
    { id: 'm4', text: 'Completa la sala Amatista', stat: 'hall', goal: 8, reward: 100, once: true },
    { id: 'm5', text: 'Enciende 8 cristales de mezcla', stat: 'mixes', goal: 8, reward: 110 },
    { id: 'm6', text: 'Completa el Arrecife', stat: 'hall', goal: 16, reward: 160, once: true },
    { id: 'm7', text: 'Resuelve 6 vidrieras sin pistas', stat: 'alone', goal: 6, reward: 150 },
    { id: 'm8', text: 'Completa el Invernadero', stat: 'hall', goal: 24, reward: 200, once: true },
    { id: 'm9', text: 'Resuelve 12 sin giros de sobra', stat: 'clean', goal: 12, reward: 260 },
    { id: 'm10', text: 'Completa la Vidriera', stat: 'hall', goal: 32, reward: 280, once: true },
    { id: 'm11', text: 'Completa la Aurora', stat: 'hall', goal: 40, reward: 360, once: true },
    { id: 'm12', text: 'Ilumina todo el Templo', stat: 'hall', goal: 48, reward: 700, once: true },
  ],
};
