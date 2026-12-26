import type { BagConfig } from '@/game-kit';

export const BAG: BagConfig = {
  title: 'El chiringuito',
  coin: { name: 'estrellas de mar', color: '#ff8a5c' },
  skinNoun: 'Castillos',
  skins: [
    { id: 'arena', name: 'De arena', hint: 'Con cubo, pala y paciencia', price: 0, colors: ['#f0c070', '#e8452f'] },
    { id: 'pirata', name: 'Pirata', hint: 'Madera de barco hundido', price: 150, colors: ['#8a5a36', '#22262f'] },
    { id: 'piedra', name: 'Medieval', hint: 'De los que duran siglos', price: 350, colors: ['#a9adb5', '#2f6fd0'] },
    { id: 'coral', name: 'De coral', hint: 'Lo hicieron los peces', price: 650, colors: ['#ff8fa3', '#1fb5c4'] },
    { id: 'chuche', name: 'De chuche', hint: 'No lamer las murallas', price: 1000, colors: ['#ffd1ea', '#9a56d8'] },
    { id: 'hielo', name: 'De hielo', hint: 'En la sombra aguanta', price: 1600, colors: ['#bfe9ff', '#4a7fe0'] },
    { id: 'volcan', name: 'De lava', hint: 'Los cangrejos, a la plancha', price: 2400, colors: ['#4a3038', '#ff6a1f'] },
    { id: 'oro', name: 'De oro', hint: 'Llama un poco la atención', price: 4000, colors: ['#ffc93a', '#c2263a'] },
  ],
  upgrades: [
    { id: 'shells', name: 'Bolsillos llenos', hint: 'Empiezas con más conchas', prices: [100, 220, 400, 700, 1100] },
    { id: 'power', name: 'Agua a presión', hint: 'Las torres pegan más fuerte', prices: [120, 260, 500, 850, 1400] },
    { id: 'range', name: 'Catalejo', hint: 'Las torres llegan más lejos', prices: [100, 240, 450, 800, 1200] },
    { id: 'tide', name: 'Amigo del mar', hint: 'Ola y helado, más a menudo', prices: [120, 260, 480, 800, 1300] },
    { id: 'lives', name: 'Más banderas', hint: 'Una bandera extra', prices: [150, 320, 600, 1000, 1500] },
  ],
  missions: [
    { id: 'm1', text: 'Echa a 30 cangrejos', stat: 'kills', goal: 30, reward: 30 },
    { id: 'm2', text: 'Construye 10 torres', stat: 'built', goal: 10, reward: 40 },
    { id: 'm3', text: 'Usa la ola 3 veces', stat: 'tides', goal: 3, reward: 40 },
    { id: 'm4', text: 'Defiende 3 playas', stat: 'wins', goal: 3, reward: 70 },
    { id: 'm5', text: 'Gana sin perder ni una bandera', stat: 'clean', goal: 1, reward: 80, once: true },
    { id: 'm6', text: 'Mejora 12 torres', stat: 'upgraded', goal: 12, reward: 80 },
    { id: 'm7', text: 'Echa a 15 gaviotas', stat: 'gulls', goal: 15, reward: 100 },
    { id: 'm8', text: 'Vence a un rey cangrejo', stat: 'kings', goal: 1, reward: 120 },
    { id: 'm9', text: 'Adelanta 10 oleadas', stat: 'calls', goal: 10, reward: 120 },
    { id: 'm10', text: 'Gana con 6 torres o menos', stat: 'few', goal: 1, reward: 200, once: true },
    { id: 'm11', text: 'Echa a 500 bichos', stat: 'kills', goal: 500, reward: 300 },
    { id: 'm12', text: 'Vence a 10 reyes cangrejo', stat: 'kings', goal: 10, reward: 400 },
    { id: 'm13', text: 'Defiende El Gran Castillo', stat: 'last', goal: 1, reward: 600, once: true },
  ],
};
