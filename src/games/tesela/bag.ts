import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Taller de Lina',
  coin: { name: 'sestercios', color: '#c8903a' },
  skinNoun: 'Disfraces',
  skins: [
    { id: 'aprendiz', name: 'Aprendiz', hint: 'Delantal y muchas ganas', price: 0, colors: ['#7ac04a', '#c8603a'] },
    { id: 'laurel', name: 'Laureada', hint: 'Primer premio de mosaicos', price: 120, colors: ['#e8b84a', '#4a8a3a'] },
    { id: 'gladiadora', name: 'Gladiadora', hint: 'Pelea contra los números', price: 280, colors: ['#4a9ac8', '#d8a03a'] },
    { id: 'pintora', name: 'Pintora', hint: 'Boina y manchas de color', price: 480, colors: ['#ff8a9a', '#3a3a6a'] },
    { id: 'legionaria', name: 'Legionaria', hint: 'Mil pasos y mil teselas', price: 800, colors: ['#5ab8a0', '#d8362a'] },
    { id: 'arqueologa', name: 'Arqueóloga', hint: 'Lo encontró todo enterrado', price: 1200, colors: ['#c89a5a', '#6a4a2a'] },
    { id: 'musa', name: 'Musa', hint: 'Los artistas la persiguen', price: 1800, colors: ['#c88aff', '#ffffff'] },
    { id: 'emperatriz', name: 'Emperatriz', hint: 'Toda Roma es su mosaico', price: 2800, colors: ['#ffd23f', '#8a2a8a'] },
  ],
  upgrades: [
    { id: 'hint', name: 'Buen consejo', hint: 'Una pista más en cada mosaico', prices: [150, 380, 800] },
    { id: 'start', name: 'Primera piedra', hint: 'Empiezas con una fila ya puesta', prices: [260] },
    { id: 'glue', name: 'Mortero fresco', hint: 'El primer fallo no cuenta', prices: [420] },
    { id: 'coin', name: 'Mecenas', hint: 'Más sestercios por mosaico', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Termina 2 mosaicos', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Coloca 100 teselas', stat: 'tiles', goal: 100, reward: 50 },
    { id: 'm3', text: 'Termina un mosaico sin fallos', stat: 'clean', goal: 1, reward: 60 },
    { id: 'm4', text: 'Completa el taller', stat: 'room', goal: 6, reward: 100, once: true },
    { id: 'm5', text: 'Termina 3 mosaicos sin pistas', stat: 'alone', goal: 3, reward: 100 },
    { id: 'm6', text: 'Completa el patio', stat: 'room', goal: 12, reward: 160, once: true },
    { id: 'm7', text: 'Termina 5 mosaicos de colores', stat: 'color', goal: 5, reward: 180 },
    { id: 'm8', text: 'Completa el huerto', stat: 'room', goal: 18, reward: 200, once: true },
    { id: 'm9', text: 'Termina 10 mosaicos sin fallos', stat: 'clean', goal: 10, reward: 250 },
    { id: 'm10', text: 'Completa las termas', stat: 'room', goal: 24, reward: 280, once: true },
    { id: 'm11', text: 'Completa el mirador', stat: 'room', goal: 30, reward: 360, once: true },
    { id: 'm12', text: 'Termina la villa entera', stat: 'room', goal: 36, reward: 700, once: true },
  ],
};
