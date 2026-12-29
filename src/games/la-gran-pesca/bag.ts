import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'La lonja',
  coin: { name: 'conchas', color: '#d8b48c' },
  skinNoun: 'Pescadores',
  skins: [
    { id: 'abuelo', name: 'Patrón Anselmo', hint: 'Ha visto cosas ahí abajo', price: 0, colors: ['#c89428', '#24384c'] },
    { id: 'gato', name: 'Nerea', hint: 'Conoce cada caladero de la costa', price: 120, colors: ['#c45c28', '#e0dccc'] },
    { id: 'pirata', name: 'Contramaestre', hint: 'Busca otro tipo de pesca', price: 280, colors: ['#20303c', '#7c2c24'] },
    { id: 'oso', name: 'Tomás, de la ría', hint: 'Vino del monte y se quedó en el mar', price: 480, colors: ['#7c2c28', '#3c4430'] },
    { id: 'pinguino', name: 'Capitana Vidal', hint: 'Siempre impecable', price: 800, colors: ['#1c2838', '#e4e0d4'] },
    { id: 'pulpo', name: 'Marisquera', hint: 'Ocho cañas a la vez, si quisiera', price: 1200, colors: ['#5c3040', '#8c7c54'] },
    { id: 'robot', name: 'Turno de noche', hint: 'No se cansa de esperar', price: 1800, colors: ['#4c5458', '#d8dc7c'] },
    { id: 'rey', name: 'Veterano del Gran Sol', hint: 'Cuarenta campañas a la espalda', price: 2800, colors: ['#2c4c40', '#c0a45c'] },
  ],
  upgrades: [
    { id: 'basket', name: 'Cesta', hint: 'Caben más peces por lance', prices: [80, 160, 300, 520, 850, 1300] },
    { id: 'line', name: 'Sedal fuerte', hint: 'Bajando, aguantas un toque más', prices: [250, 700, 1600] },
    { id: 'hook', name: 'Anzuelo ancho', hint: 'Enganchas desde más lejos', prices: [120, 260, 500, 850] },
    { id: 'reel', name: 'Lastre', hint: 'Empiezas a más profundidad', prices: [150, 320, 600, 1000] },
    { id: 'market', name: 'Buen precio', hint: 'Más conchas por el botín', prices: [100, 240, 480, 900] },
  ],
  missions: [
    { id: 'm1', text: 'Pesca 20 peces', stat: 'fish', goal: 20, reward: 30 },
    { id: 'm2', text: 'Baja a 40 brazas', stat: 'fathoms', goal: 40, reward: 40, once: true },
    { id: 'm3', text: 'Llena la cesta una vez', stat: 'full', goal: 1, reward: 60 },
    { id: 'm4', text: 'Saca un cofre', stat: 'chests', goal: 1, reward: 70 },
    { id: 'm5', text: 'Pesca 6 especies en una partida', stat: 'species', goal: 6, reward: 90, once: true },
    { id: 'm6', text: 'Pesca 150 peces', stat: 'fish', goal: 150, reward: 120 },
    { id: 'm7', text: 'Baja a 100 brazas', stat: 'fathoms', goal: 100, reward: 160, once: true },
    { id: 'm8', text: 'Saca 3 peces dorados', stat: 'gold', goal: 3, reward: 200 },
    { id: 'm9', text: 'Pesca 10 especies en una partida', stat: 'species', goal: 10, reward: 300, once: true },
    { id: 'm10', text: 'Atrapa al Leviatán', stat: 'leviathan', goal: 1, reward: 500 },
    { id: 'm11', text: 'Pesca 1200 peces', stat: 'fish', goal: 1200, reward: 500 },
    { id: 'm12', text: 'Botín de 2000 en una partida', stat: 'best', goal: 2000, reward: 700, once: true },
  ],
};
