import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'Cobertizo',
  coin: { name: 'semillas', color: '#f2bf33' },
  skinNoun: 'Espantapájaros',
  skins: [
    { id: 'paja', name: 'Don Pajo', hint: 'Lleva ahí desde siempre', price: 0, colors: ['#d9402b', '#f2bf33'] },
    { id: 'calabaza', name: 'Calabacín', hint: 'Cabeza hueca, buen corazón', price: 120, colors: ['#ff8a2e', '#3f7022'] },
    { id: 'vaquera', name: 'Rita la Rápida', hint: 'Desenfunda guisantes', price: 280, colors: ['#8a5a34', '#f7ecca'] },
    { id: 'pirata', name: 'Capitán Rábano', hint: 'Cambió el mar por la huerta', price: 480, colors: ['#2e2f45', '#e84a6a'] },
    { id: 'robot', name: 'Riego-3000', hint: 'Programado para regar', price: 800, colors: ['#8fb8c8', '#ffd23f'] },
    { id: 'bruja', name: 'Tía Ortiga', hint: 'Su sopa espanta sola', price: 1200, colors: ['#7a4ab8', '#7fc84a'] },
    { id: 'nieve', name: 'Señor Copo', hint: 'Se equivocó de estación', price: 1800, colors: ['#f4faff', '#4aa8e8'] },
    { id: 'oro', name: 'Espiga Dorada', hint: 'Primer premio de la feria', price: 2800, colors: ['#ffc82e', '#fff3b0'] },
  ],
  upgrades: [
    { id: 'power', name: 'Goma nueva', hint: 'Los guisantes pegan más', prices: [100, 220, 420, 750] },
    { id: 'rate', name: 'Muñeca suelta', hint: 'Disparas más deprisa', prices: [100, 220, 420, 750] },
    { id: 'fence', name: 'Vallas de serie', hint: 'Empiezas con hortalizas valladas', prices: [180, 500, 1100] },
    { id: 'cards', name: 'Ojo de hortelano', hint: 'Una carta más para elegir', prices: [600] },
    { id: 'seeds', name: 'Bolsillos hondos', hint: 'Más semillas por bicho', prices: [120, 280, 560, 950] },
  ],
  missions: [
    { id: 'm1', text: 'Espanta 20 bichos', stat: 'pests', goal: 20, reward: 30 },
    { id: 'm2', text: 'Supera 3 oleadas', stat: 'waves', goal: 3, reward: 40 },
    { id: 'm3', text: 'Espanta 8 cuervos', stat: 'crows', goal: 8, reward: 60 },
    { id: 'm4', text: 'Espanta a un jefe', stat: 'bosses', goal: 1, reward: 90 },
    { id: 'm5', text: 'Oleada perfecta: ni un mordisco', stat: 'perfect', goal: 1, reward: 60 },
    { id: 'm6', text: 'Llega a la oleada 6', stat: 'wave', goal: 6, reward: 120, once: true },
    { id: 'm7', text: 'Espanta 300 bichos', stat: 'pests', goal: 300, reward: 180 },
    { id: 'm8', text: 'Llega a la oleada 9', stat: 'wave', goal: 9, reward: 220, once: true },
    { id: 'm9', text: 'Espanta 5 jefes', stat: 'bosses', goal: 5, reward: 250 },
    { id: 'm10', text: 'Llega a la oleada 13', stat: 'wave', goal: 13, reward: 400, once: true },
    { id: 'm11', text: 'Espanta 2500 bichos', stat: 'pests', goal: 2500, reward: 600 },
    { id: 'm12', text: '20 oleadas perfectas', stat: 'perfect', goal: 20, reward: 500 },
  ],
};
