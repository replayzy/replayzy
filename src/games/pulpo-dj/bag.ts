import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Camerino',
  coin: { name: 'perlas', color: '#f4e8ff' },
  skinNoun: 'Looks',
  skins: [
    { id: 'cascos', name: 'Residente', hint: 'Cascos grandes, ocho brazos', price: 0, colors: ['#ff4d9a', '#3de0c8'] },
    { id: 'gorra', name: 'Vieja escuela', hint: 'Gorra del revés y cadena', price: 120, colors: ['#ff8a3a', '#2a2f6a'] },
    { id: 'disco', name: 'Fiebre disco', hint: 'Un pelazo de los setenta', price: 280, colors: ['#8d6bff', '#5a3018'] },
    { id: 'punk', name: 'Punk', hint: 'Cresta de anémona', price: 480, colors: ['#5ad04a', '#ff3d6a'] },
    { id: 'marinero', name: 'Capitán', hint: 'Manda en la pista', price: 800, colors: ['#3a8af0', '#ffffff'] },
    { id: 'robot', name: 'Casco cromado', hint: 'Más rápido, más fuerte', price: 1200, colors: ['#c8d4e8', '#ff4a4a'] },
    { id: 'faraon', name: 'Faraón', hint: 'Hits de hace cuatro mil años', price: 1800, colors: ['#2ab8a8', '#ffc83a'] },
    { id: 'estrella', name: 'Superestrella', hint: 'Gafas de estrella y todo el brillo', price: 2800, colors: ['#ffc62a', '#ff4dc8'] },
  ],
  upgrades: [
    { id: 'window', name: 'Oído fino', hint: 'Es más fácil clavar un perfecto', prices: [160, 380, 760] },
    { id: 'energy', name: 'Generador', hint: 'Los fallos gastan menos luz', prices: [140, 320, 640, 1100] },
    { id: 'fever', name: 'Máquina de humo', hint: 'La fiebre dura más', prices: [180, 420, 820] },
    { id: 'coin', name: 'Caché', hint: 'Más perlas por sesión', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Acierta 60 notas', stat: 'hits', goal: 60, reward: 40 },
    { id: 'm2', text: 'Llega al segundo tema', stat: 'track', goal: 2, reward: 60, once: true },
    { id: 'm3', text: 'Desata la fiebre 2 veces', stat: 'fevers', goal: 2, reward: 80 },
    { id: 'm4', text: 'Consigue una racha de 40', stat: 'streak', goal: 40, reward: 100, once: true },
    { id: 'm5', text: 'Clava 150 perfectas', stat: 'perfects', goal: 150, reward: 130 },
    { id: 'm6', text: 'Llega a Medusa Disco', stat: 'track', goal: 3, reward: 150, once: true },
    { id: 'm7', text: 'Termina 10 notas largas', stat: 'holds', goal: 10, reward: 130 },
    { id: 'm8', text: 'Pincha 12 burbujas doradas', stat: 'golds', goal: 12, reward: 170 },
    { id: 'm9', text: 'Llega a Volcán techno', stat: 'track', goal: 5, reward: 260, once: true },
    { id: 'm10', text: 'Acierta 1000 notas', stat: 'hits', goal: 1000, reward: 320 },
    { id: 'm11', text: 'Consigue una racha de 150', stat: 'streak', goal: 150, reward: 380, once: true },
    { id: 'm12', text: 'Completa los seis temas', stat: 'track', goal: 7, reward: 700, once: true },
  ],
};
