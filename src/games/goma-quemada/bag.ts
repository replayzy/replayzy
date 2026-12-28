import type { BagConfig } from '@/game-kit';
import { TRACKS } from './tracks';

export const BAG: BagConfig = {
  title: 'Garaje',
  coin: { name: 'tuercas', color: '#d0a24a' },
  skinNoun: 'Coches',
  skins: [
    { id: 'chispa', name: 'Chispa', price: 0, colors: ['#a3241b', '#ece4d2'] },
    { id: 'mini', name: 'Garbanzo', price: 300, colors: ['#2f6f73', '#ece6d8'] },
    { id: 'abuelo', name: 'El Abuelo', price: 500, colors: ['#c08a2e', '#4a2a1a'] },
    { id: 'taxi', name: 'Taxi 12', price: 750, colors: ['#d19a1a', '#1b1c1e'] },
    { id: 'muro', name: 'Muro', price: 1100, colors: ['#4b5836', '#d8d2c0'] },
    { id: 'cometa', name: 'Cometa', price: 1600, colors: ['#dcd8cc', '#1f4e80'] },
    { id: 'patrulla', name: 'Patrulla', price: 2200, colors: ['#1c3358', '#e4e4e0'] },
    { id: 'rayo', name: 'Rayo', price: 3200, colors: ['#c4521a', '#17191c'] },
    { id: 'oro', name: 'Quilates', price: 7000, colors: ['#b08228', '#1a1712'] },
  ],
  upgrades: [
    { id: 'engine', name: 'Motor', hint: 'Más velocidad punta', prices: [150, 300, 550, 900, 1500] },
    { id: 'accel', name: 'Arranque', hint: 'Recupera antes tras frenar o chocar', prices: [100, 220, 400, 700, 1200] },
    { id: 'turbo', name: 'Turbo', hint: 'Cada turbo dura más', prices: [120, 260, 480, 800, 1400] },
    { id: 'tyres', name: 'Neumáticos', hint: 'Giran mejor y corren fuera de pista', prices: [120, 260, 480, 800, 1400] },
  ],
  missions: [
    { id: 'm1', text: 'Termina 2 carreras', stat: 'races', goal: 2, reward: 80 },
    { id: 'm2', text: 'Derrapa 30 segundos', stat: 'drift', goal: 30, reward: 80 },
    { id: 'm3', text: 'Sube al podio', stat: 'podiums', goal: 1, reward: 100 },
    { id: 'm4', text: 'Recoge 40 tuercas', stat: 'coins', goal: 40, reward: 100 },
    ...TRACKS.map(({ id, name }, i) => ({ id: `w-${id}`, text: `Gana en ${name}`, stat: `win-${id}`, goal: 1, reward: 150 + i * 75 })),
    { id: 'm5', text: 'Adelanta a 40 rivales', stat: 'overtakes', goal: 40, reward: 250 },
    { id: 'm6', text: 'Suelta 60 turbos', stat: 'boosts', goal: 60, reward: 250 },
    { id: 'm7', text: '40 s de derrape en una carrera', stat: 'drift', goal: 40, reward: 350, once: true },
    { id: 'm8', text: 'Gana 25 carreras', stat: 'wins', goal: 25, reward: 1200 },
  ],
};
