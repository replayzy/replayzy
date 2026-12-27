import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Altar del sol',
  coin: { name: 'rayos', color: '#ffc82e' },
  skinNoun: 'Fichas',
  skins: [
    { id: 'sol', name: 'Sol', hint: 'Sale para todos', price: 0, colors: ['#ffc82e', '#e8743a'] },
    { id: 'girasol', name: 'Girasol', hint: 'Mira siempre a la línea', price: 120, colors: ['#ffd23f', '#6a3a1e'] },
    { id: 'galleta', name: 'Galleta', hint: 'No se come durante la partida', price: 280, colors: ['#d89a5a', '#6a3a24'] },
    { id: 'leon', name: 'Leoncito', hint: 'Primo lejano de Leo', price: 480, colors: ['#ffb04a', '#c8602a'] },
    { id: 'naranja', name: 'Naranja', hint: 'Media y bien contenta', price: 800, colors: ['#ff9a2e', '#fff0c0'] },
    { id: 'cohete', name: 'Astronauta', hint: 'Viene a conocer a la Luna', price: 1200, colors: ['#ffffff', '#ff6a4a'] },
    { id: 'volcan', name: 'Magma', hint: 'Cae quemando', price: 1800, colors: ['#5a2a2a', '#ff6a2a'] },
    { id: 'corona', name: 'Rey Sol', hint: 'El cielo es él', price: 2800, colors: ['#fff0a0', '#e8404a'] },
  ],
  upgrades: [
    { id: 'charge', name: 'Estrella guardada', hint: 'Empiezas con una estrella más', prices: [400, 1200] },
    { id: 'undo', name: 'Reloj de arena', hint: 'Puedes deshacer una jugada más', prices: [150, 350, 700] },
    { id: 'eye', name: 'Tercer ojo', hint: 'Ves dónde ganaría tu rival', prices: [300] },
    { id: 'coin', name: 'Ofrendas', hint: 'Más rayos por partida', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Gana 2 partidas', stat: 'wins', goal: 2, reward: 40 },
    { id: 'm2', text: 'Suelta 40 fichas', stat: 'drops', goal: 40, reward: 30 },
    { id: 'm3', text: 'Recoge 3 estrellas', stat: 'gems', goal: 3, reward: 50 },
    { id: 'm4', text: 'Gana en diagonal', stat: 'diagonal', goal: 1, reward: 80 },
    { id: 'm5', text: 'Lanza 3 cometas', stat: 'comet', goal: 3, reward: 80 },
    { id: 'm6', text: 'Gana en 9 jugadas o menos', stat: 'quick', goal: 1, reward: 120 },
    { id: 'm7', text: 'Vence a Leo', stat: 'beaten', goal: 5, reward: 150, once: true },
    { id: 'm8', text: 'Provoca un eclipse', stat: 'eclipse', goal: 1, reward: 120 },
    { id: 'm9', text: 'Vence a Capricornio', stat: 'beaten', goal: 10, reward: 280, once: true },
    { id: 'm10', text: 'Gana 10 veces sin deshacer', stat: 'firm', goal: 10, reward: 220 },
    { id: 'm11', text: 'Vence a la Luna Llena', stat: 'beaten', goal: 16, reward: 600, once: true },
    { id: 'm12', text: 'Gana 60 partidas', stat: 'wins', goal: 60, reward: 600 },
  ],
};
